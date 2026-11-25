import json
from threading import Lock

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException

from database import get_db, json_dump, row_to_dict, rows_to_dicts, utc_now
from scanner.ai_analyzer import enrich_findings
from scanner.engine import scan_project
from utils.security import current_user, require_permission


router = APIRouter(tags=["scans"])
scan_progress: dict[int, dict] = {}
progress_lock = Lock()


def is_scan_active(scan_id: int | None) -> bool:
    if not scan_id:
        return False
    with progress_lock:
        info = scan_progress.get(scan_id)
        return bool(info and info.get("status") in ("queued", "running"))


@router.post("/scan")
def start_scan(payload: dict, background_tasks: BackgroundTasks, user=Depends(require_permission("run_scan"))):
    project_id = int(payload.get("project_id", 0))
    with get_db() as db:
        project = row_to_dict(db.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone())
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
        if user["role"] != "admin" and project["user_id"] != user["id"]:
            raise HTTPException(status_code=403, detail="Permission denied")
        cursor = db.execute(
            "INSERT INTO scans (project_id, scan_date, security_score, status, summary_json) VALUES (?, ?, ?, ?, ?)",
            (project_id, utc_now(), 0, "queued", "{}"),
        )
        scan_id = cursor.lastrowid
        db.execute("UPDATE projects SET status = ? WHERE id = ?", ("scanning", project_id))

    _set_progress(
        scan_id,
        {
            "scan_id": scan_id,
            "project_id": project_id,
            "status": "queued",
            "stage": "Queued for scanning",
            "progress": 2,
            "current_file": "",
            "scanned_files": 0,
            "total_files": 0,
            "findings_count": 0,
        },
    )
    background_tasks.add_task(_run_scan, scan_id, project)
    return {"scan_id": scan_id, "project_id": project_id, "status": "queued"}


@router.get("/scan/{scan_id}/progress")
def get_progress(scan_id: int, user=Depends(current_user)):
    _authorize_scan(scan_id, user)
    with progress_lock:
        cached = scan_progress.get(scan_id)
        if cached:
            return cached

    with get_db() as db:
        scan = row_to_dict(db.execute("SELECT * FROM scans WHERE id = ?", (scan_id,)).fetchone())
        if not scan:
            raise HTTPException(status_code=404, detail="Scan not found")

        summary = {}
        try:
            summary = json.loads(scan.get("summary_json") or "{}")
        except Exception:
            summary = {}

        if scan["status"] == "completed":
            return {
                "scan_id": scan_id,
                "project_id": scan["project_id"],
                "status": "completed",
                "stage": "Scan completed",
                "progress": 100,
                "current_file": "",
                "security_score": scan["security_score"],
                "findings_count": summary.get("findings_count", summary.get("total", 0)),
                "scanned_files": summary.get("files_scanned", 0),
                "total_files": summary.get("files_scanned", 0),
                "summary": summary,
            }

        if scan["status"] in ("queued", "running"):
            # Orphaned scan from a prior server restart
            db.execute("UPDATE scans SET status = ? WHERE id = ?", ("failed", scan_id))
            prev = db.execute(
                "SELECT id FROM scans WHERE project_id = ? AND status = 'completed' LIMIT 1",
                (scan["project_id"],),
            ).fetchone()
            db.execute(
                "UPDATE projects SET status = ? WHERE id = ?",
                ("completed" if prev else "uploaded", scan["project_id"]),
            )
            return {
                "scan_id": scan_id,
                "project_id": scan["project_id"],
                "status": "failed",
                "stage": "Scan interrupted",
                "progress": 100,
                "current_file": "",
                "error": "Previous scan was interrupted. Please start a new scan.",
            }

        return {
            "scan_id": scan_id,
            "project_id": scan["project_id"],
            "status": scan["status"],
            "stage": "Scan failed",
            "progress": 100,
            "current_file": "",
        }


@router.get("/scan/{scan_id}")
def get_scan(scan_id: int, user=Depends(current_user)):
    _authorize_scan(scan_id, user)
    with get_db() as db:
        scan = row_to_dict(db.execute(
            "SELECT s.*, p.project_name FROM scans s JOIN projects p ON p.id = s.project_id WHERE s.id = ?",
            (scan_id,),
        ).fetchone())
        vulns = rows_to_dicts(
            db.execute("SELECT * FROM vulnerabilities WHERE scan_id = ? ORDER BY risk_score DESC", (scan_id,)).fetchall()
        )
    return {"scan": scan, "vulnerabilities": vulns}


@router.get("/scan-history")
def scan_history(project_id: int | None = None, user=Depends(current_user)):
    query = """
        SELECT s.*, p.project_name
        FROM scans s
        JOIN projects p ON p.id = s.project_id
    """
    conditions: list[str] = []
    params: list = []

    if user["role"] != "admin":
        conditions.append("p.user_id = ?")
        params.append(user["id"])

    if project_id is not None:
        conditions.append("s.project_id = ?")
        params.append(project_id)

    if conditions:
        query += " WHERE " + " AND ".join(conditions)

    query += " ORDER BY s.scan_date DESC"
    with get_db() as db:
        return rows_to_dicts(db.execute(query, tuple(params)).fetchall())


@router.get("/dashboard")
def dashboard(user=Depends(current_user)):
    owner_filter = "" if user["role"] == "admin" else " WHERE p.user_id = ?"
    params = () if user["role"] == "admin" else (user["id"],)
    with get_db() as db:
        total_projects = db.execute(f"SELECT COUNT(*) AS c FROM projects p{owner_filter}", params).fetchone()["c"]
        total_scans = db.execute(
            f"SELECT COUNT(*) AS c FROM scans s JOIN projects p ON p.id = s.project_id{owner_filter}", params
        ).fetchone()["c"]
        vulns = rows_to_dicts(
            db.execute(
                f"SELECT v.* FROM vulnerabilities v JOIN scans s ON s.id = v.scan_id JOIN projects p ON p.id = s.project_id{owner_filter}",
                params,
            ).fetchall()
        )
        trend = rows_to_dicts(
            db.execute(
                f"SELECT s.scan_date, s.security_score FROM scans s JOIN projects p ON p.id = s.project_id{owner_filter} ORDER BY s.scan_date ASC LIMIT 20",
                params,
            ).fetchall()
        )
    severity = {"CRITICAL": 0, "HIGH": 0, "MEDIUM": 0, "LOW": 0}
    types = {}
    for vuln in vulns:
        severity[vuln["severity"]] = severity.get(vuln["severity"], 0) + 1
        types[vuln["issue"]] = types.get(vuln["issue"], 0) + 1
    latest_score = trend[-1]["security_score"] if trend else 100
    return {
        "cards": {
            "total_projects": total_projects,
            "total_scans": total_scans,
            "total_vulnerabilities": len(vulns),
            "critical_issues": severity.get("CRITICAL", 0),
            "security_score": latest_score,
        },
        "severity_distribution": severity,
        "vulnerability_types": types,
        "security_trend": trend,
    }


def _run_scan(scan_id: int, project: dict) -> None:
    project_id = project["id"]
    total_files_ref = {"count": 0}

    def update_file_progress(progress: dict):
        total_files_ref["count"] = progress.get("total_files", total_files_ref["count"])
        _set_progress(
            scan_id,
            {
                "scan_id": scan_id,
                "project_id": project_id,
                **progress,
            },
        )

    def update_ai_progress(completed: int, total: int, finding: dict):
        pct = 60 + int((completed / max(total, 1)) * 35)
        _set_progress(
            scan_id,
            {
                "scan_id": scan_id,
                "project_id": project_id,
                "status": "running",
                "stage": f"AI analyzing vulnerabilities ({completed}/{total})",
                "current_file": f"{finding.get('issue', 'Finding')} — {finding.get('file', '')}",
                "scanned_files": total_files_ref["count"],
                "total_files": total_files_ref["count"],
                "findings_count": total,
                "progress": pct,
            },
        )

    try:
        with get_db() as db:
            db.execute("UPDATE scans SET status = ? WHERE id = ?", ("running", scan_id))

        result = scan_project(project["storage_path"], update_file_progress)
        raw_findings = result["findings"]

        if raw_findings:
            _set_progress(
                scan_id,
                {
                    "scan_id": scan_id,
                    "project_id": project_id,
                    "status": "running",
                    "stage": f"Starting AI analysis for {len(raw_findings)} finding(s)",
                    "current_file": "",
                    "scanned_files": total_files_ref["count"],
                    "total_files": total_files_ref["count"],
                    "findings_count": len(raw_findings),
                    "progress": 62,
                },
            )
            try:
                enriched_findings = enrich_findings(raw_findings, update_ai_progress)
            except Exception as ai_err:
                print(f"AI enrichment failed: {ai_err}")
                enriched_findings = raw_findings
        else:
            enriched_findings = []

        result["summary"]["findings_count"] = len(enriched_findings)

        _set_progress(
            scan_id,
            {
                "scan_id": scan_id,
                "project_id": project_id,
                "status": "running",
                "stage": "Saving security report",
                "current_file": "",
                "scanned_files": total_files_ref["count"],
                "total_files": total_files_ref["count"],
                "findings_count": len(enriched_findings),
                "progress": 97,
            },
        )

        with get_db() as db:
            db.execute(
                "UPDATE scans SET security_score = ?, status = ?, summary_json = ? WHERE id = ?",
                (result["security_score"], "completed", json_dump(result["summary"]), scan_id),
            )
            db.execute("UPDATE projects SET status = ? WHERE id = ?", ("completed", project_id))
            for finding in enriched_findings:
                db.execute(
                    """
                    INSERT INTO vulnerabilities
                    (scan_id, file, line, issue, severity, risk_score, status, explanation, recommendation, secure_example, category, cve)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        scan_id,
                        finding["file"],
                        finding["line"],
                        finding["issue"],
                        finding["severity"],
                        finding["risk_score"],
                        "open",
                        finding.get("explanation"),
                        finding.get("recommendation"),
                        finding.get("secure_example"),
                        finding.get("category"),
                        finding.get("cve"),
                    ),
                )
            if any(item["severity"] == "CRITICAL" for item in enriched_findings):
                db.execute(
                    "INSERT INTO notifications (user_id, title, message, level, created_at) VALUES (?, ?, ?, ?, ?)",
                    (project["user_id"], "Critical vulnerabilities found", f"Scan #{scan_id} found critical issues.", "critical", utc_now()),
                )

        _set_progress(
            scan_id,
            {
                "scan_id": scan_id,
                "project_id": project_id,
                "status": "completed",
                "stage": "Scan complete",
                "current_file": "",
                "scanned_files": result["summary"].get("files_scanned", total_files_ref["count"]),
                "total_files": result["summary"].get("files_scanned", total_files_ref["count"]),
                "findings_count": len(enriched_findings),
                "security_score": result["security_score"],
                "summary": result["summary"],
                "progress": 100,
            },
        )
    except Exception as exc:
        with get_db() as db:
            db.execute("UPDATE scans SET status = ? WHERE id = ?", ("failed", scan_id))
            db.execute("UPDATE projects SET status = ? WHERE id = ?", ("failed", project_id))
        _set_progress(
            scan_id,
            {
                "scan_id": scan_id,
                "project_id": project_id,
                "status": "failed",
                "stage": "Scan failed",
                "progress": 100,
                "current_file": "",
                "error": str(exc),
            },
        )


def _set_progress(scan_id: int, progress: dict) -> None:
    with progress_lock:
        scan_progress[scan_id] = progress


def _authorize_scan(scan_id: int, user: dict) -> None:
    with get_db() as db:
        row = db.execute(
            "SELECT p.user_id FROM scans s JOIN projects p ON p.id = s.project_id WHERE s.id = ?",
            (scan_id,),
        ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Scan not found")
    if user["role"] != "admin" and row["user_id"] != user["id"]:
        raise HTTPException(status_code=403, detail="Permission denied")
