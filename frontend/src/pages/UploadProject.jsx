import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  CloudUpload,
  CheckCircle2,
  AlertTriangle,
  Play,
  ArrowRight,
  Shield,
  FileCode2,
  Zap,
} from "lucide-react";
import { api } from "../api/client.js";
import TerminalLog from "../components/TerminalLog.jsx";
import ScanProgressBar from "../components/ScanProgressBar.jsx";
import SeverityBadge from "../components/SeverityBadge.jsx";
import UploadDropzoneV3 from "../components/UploadDropzoneV3.jsx";
import Button from "../components/Button.jsx";
import { useToast } from "../components/ToastProvider.jsx";

export default function UploadProject() {
  const { toast } = useToast();
  const [projectName, setProjectName] = useState("");
  const [file, setFile] = useState(null);
  const [repoUrl, setRepoUrl] = useState("");
  const [autoScan, setAutoScan] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [stage, setStage] = useState("idle"); // idle | uploaded | scanning | done | error
  const [uploadedProjectId, setUploadedProjectId] = useState(null);
  const [scanId, setScanId] = useState(null);
  const [scanResult, setScanResult] = useState(null);
  const [progress, setProgress] = useState(0);
  const [scanStageLabel, setScanStageLabel] = useState("Initializing scanner…");
  const [currentFile, setCurrentFile] = useState("");
  const [terminalLines, setTerminalLines] = useState([]);
  const [message, setMessage] = useState("");
  const pollRef = useRef(null);
  const lastLogRef = useRef("");

  const appendLog = useCallback((line) => {
    if (!line || line === lastLogRef.current) return;
    lastLogRef.current = line;
    setTerminalLines((prev) => [...prev, line]);
  }, []);

  const pollScan = useCallback(
    (id) => {
      if (pollRef.current) clearInterval(pollRef.current);

      const check = async () => {
        try {
          const prog = await api(`/scan/${id}/progress`);
          const pct = typeof prog.progress === "number" ? prog.progress : 0;
          setProgress(pct);

          if (prog.stage) setScanStageLabel(prog.stage);
          if (prog.current_file !== undefined) setCurrentFile(prog.current_file || "");

          if (prog.current_file) {
            appendLog(
              prog.stage?.startsWith("AI")
                ? `⚡ ${prog.stage}: ${prog.current_file}`
                : `Scanning ${prog.current_file} (${prog.scanned_files ?? 0}/${prog.total_files ?? 0})…`
            );
          } else if (prog.stage && prog.status === "running") {
            appendLog(`${prog.stage}…`);
          }

          if (prog.status === "completed") {
            clearInterval(pollRef.current);
            pollRef.current = null;
            setProgress(100);
            setScanStageLabel("Scan complete");
            setCurrentFile("");

            try {
              const fullResult = await api(`/scan/${id}`);
              setScanResult(fullResult);
              const count = fullResult.vulnerabilities?.length ?? prog.findings_count ?? 0;
              const score = fullResult.scan?.security_score ?? prog.security_score ?? 100;
              appendLog(
                `✓ Scan complete! Security Score: ${score}/100 · ${count} issue${count !== 1 ? "s" : ""} detected.`
              );
              toast(`Scan #${id} finished — Score ${score}/100`, "success");
            } catch {
              appendLog("✓ Scan complete! Open Scan History to view full findings.");
            }
            setStage("done");
          } else if (prog.status === "failed") {
            clearInterval(pollRef.current);
            pollRef.current = null;
            setMessage(prog.error || "Scan failed");
            appendLog(`✗ Scan failed: ${prog.error || "Unknown error"}`);
            toast(prog.error || "Scan failed", "error");
            setStage("error");
          }
        } catch (err) {
          clearInterval(pollRef.current);
          pollRef.current = null;
          setMessage(err.message || "Lost connection while checking scan progress");
          setStage("error");
        }
      };

      check();
      pollRef.current = setInterval(check, 450);
    },
    [appendLog, toast]
  );

  const startScan = useCallback(
    async (overrideProjId = null, overrideName = null) => {
      try {
        let projId = overrideProjId || uploadedProjectId;
        const nameLabel = (overrideName || projectName).trim();
        if (!projId) {
          const projects = await api("/projects");
          const proj = projects.find((p) => p.project_name === nameLabel);
          if (proj) projId = proj.id;
        }
        if (!projId) return;

        setUploadedProjectId(projId);
        setStage("scanning");
        setProgress(2);
        setScanStageLabel("Starting scan engine…");
        setCurrentFile("");
        setScanResult(null);
        lastLogRef.current = "";
        setTerminalLines([`Initializing BugShield-AI scanner for "${nameLabel}"…`]);

        const started = await api("/scan", {
          method: "POST",
          body: JSON.stringify({ project_id: projId }),
        });

        setScanId(started.scan_id);
        appendLog(`Scan #${started.scan_id} queued — inspecting workspace files…`);
        pollScan(started.scan_id);
      } catch (err) {
        setStage("error");
        setMessage(err.message);
        toast(err.message, "error");
      }
    },
    [uploadedProjectId, projectName, appendLog, pollScan, toast]
  );

  const submit = async (e) => {
    e.preventDefault();
    if (!projectName.trim() || uploading) return;
    if (!file && !repoUrl.trim()) {
      toast("Please drop a file or provide a repository URL.", "error");
      return;
    }

    setUploading(true);
    setMessage("");

    const form = new FormData();
    form.append("project_name", projectName.trim());
    if (file) form.append("file", file);
    if (repoUrl.trim()) form.append("repo_url", repoUrl.trim());

    try {
      const result = await api("/upload", { method: "POST", body: form });
      setUploadedProjectId(result.id);
      setMessage(`Project "${result.project_name}" uploaded successfully.`);
      setScanId(null);
      setScanResult(null);

      if (autoScan) {
        await startScan(result.id, result.project_name);
      } else {
        setStage("uploaded");
        toast(`Uploaded "${result.project_name}"`, "success");
      }
    } catch (err) {
      setStage("error");
      setMessage(err.message);
      toast(err.message, "error");
    } finally {
      setUploading(false);
    }
  };

  useEffect(() => () => {
    if (pollRef.current) clearInterval(pollRef.current);
  }, []);

  const reset = () => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
    setProjectName("");
    setFile(null);
    setRepoUrl("");
    setStage("idle");
    setUploadedProjectId(null);
    setScanId(null);
    setScanResult(null);
    setProgress(0);
    setScanStageLabel("Initializing scanner…");
    setCurrentFile("");
    setTerminalLines([]);
    setMessage("");
    lastLogRef.current = "";
  };

  const vulns = scanResult?.vulnerabilities || [];
  const score = scanResult?.scan?.security_score ?? 100;
  const severityCounts = vulns.reduce((acc, v) => {
    acc[v.severity] = (acc[v.severity] || 0) + 1;
    return acc;
  }, {});
  const scoreColor = score >= 70 ? "text-safe" : score >= 40 ? "text-warn" : "text-coral";

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">
          Upload &amp; Live Scan
        </h1>
        <p className="text-sm text-ink-muted mt-0.5">
          Stream files through BugShield-AI pixel intake for instant static &amp; AI analysis
        </p>
      </div>

      {/* Upload Form */}
      {stage === "idle" && (
        <form onSubmit={submit} className="glass-embossed noise-overlay rounded-3xl p-6 space-y-5">
          <div>
            <label className="block text-[11px] font-mono font-bold text-ink-muted uppercase tracking-wider mb-2">
              Project Name
            </label>
            <input
              required
              value={projectName}
              placeholder="e.g. billing-service v2.4"
              onChange={(e) => setProjectName(e.target.value)}
              className="w-full rounded-xl tactile-well px-4 py-3 text-sm text-ink placeholder:text-ink-muted/70 outline-none focus:border-glacier/60"
            />
          </div>

          {/* Upload Animation V3 — Flying Pixels Dropzone (Ref #1) */}
          <div>
            <label className="block text-[11px] font-mono font-bold text-ink-muted uppercase tracking-wider mb-2">
              Project Archive or Source File
            </label>
            <UploadDropzoneV3 file={file} onFileChange={setFile} />
          </div>

          <div>
            <label className="block text-[11px] font-mono font-bold text-ink-muted uppercase tracking-wider mb-2">
              Repository URL <span className="normal-case font-sans font-normal opacity-75">(optional)</span>
            </label>
            <input
              value={repoUrl}
              placeholder="https://github.com/org/repo"
              onChange={(e) => setRepoUrl(e.target.value)}
              className="w-full rounded-xl tactile-well px-4 py-3 text-sm text-ink placeholder:text-ink-muted/70 outline-none focus:border-glacier/60"
            />
          </div>

          {/* Auto-scan toggle */}
          <button
            type="button"
            onClick={() => setAutoScan((v) => !v)}
            className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl glass-panel tactile-press text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-[var(--bs-glacier-soft)] border border-glacier/30 flex items-center justify-center text-glacier">
                <Zap size={15} />
              </div>
              <div>
                <p className="text-xs font-bold text-ink">Start AI Scan Immediately</p>
                <p className="text-[11px] text-ink-muted">Skip the extra click and stream live results right after upload</p>
              </div>
            </div>
            <span
              className={`relative w-10 h-5 rounded-full transition-colors border flex-shrink-0 ${
                autoScan ? "bg-glacier/30 border-glacier/50" : "bg-[var(--bs-canvas-deep)] border-borderline"
              }`}
            >
              <span
                className={`absolute top-[2px] w-3.5 h-3.5 rounded-full transition-transform ${
                  autoScan ? "translate-x-[21px] bg-glacier" : "translate-x-[2px] bg-ink-muted"
                }`}
              />
            </span>
          </button>

          <div className="pt-1">
            <Button type="submit" variant={autoScan ? "coral" : "primary"} size="lg" loading={uploading}>
              <CloudUpload size={16} />
              {autoScan ? "Upload & Start AI Scan" : "Upload Project"}
            </Button>
          </div>
        </form>
      )}

      {/* Uploaded Ready State */}
      {stage === "uploaded" && (
        <div className="glass-embossed noise-overlay rounded-3xl p-6 space-y-5 animate-fade-in">
          <div className="flex items-center gap-3 p-4 rounded-2xl bg-safe/10 border border-safe/25">
            <CheckCircle2 size={20} className="text-safe flex-shrink-0" />
            <div>
              <p className="text-sm font-bold text-safe">Upload Successful</p>
              <p className="text-xs text-ink-muted mt-0.5">{message}</p>
            </div>
          </div>
          <div className="flex gap-3 flex-wrap">
            <Button variant="primary" size="md" onClick={() => startScan()}>
              <Play size={14} /> Start AI Scan
            </Button>
            <Button variant="glass" size="md" onClick={reset}>
              Upload Another
            </Button>
          </div>
        </div>
      )}

      {/* Live Scanning Progress & Response */}
      {(stage === "scanning" || stage === "done") && (
        <div className="space-y-4 animate-fade-in">
          <div className="glass-embossed noise-overlay rounded-3xl p-5">
            <ScanProgressBar
              progress={progress}
              status={stage === "done" ? "completed" : "running"}
              label={scanStageLabel}
              sublabel={currentFile ? `Current: ${currentFile}` : ""}
            />
          </div>

          <TerminalLog
            lines={terminalLines}
            status={stage === "done" ? "completed" : "running"}
            progress={progress}
          />

          {stage === "done" && (
            <div className="glass-elevated rounded-3xl p-6 border border-safe/30 space-y-5 animate-fade-in">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-safe/15 border border-safe/30 flex items-center justify-center">
                    <Shield size={19} className="text-safe" />
                  </div>
                  <div>
                    <p className="font-display text-base font-bold text-ink">Live Scan Response</p>
                    <p className="text-xs font-mono text-ink-muted">
                      Scan #{scanId} · {vulns.length} vulnerabilit{vulns.length === 1 ? "y" : "ies"} detected
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className={`font-display text-3xl font-extrabold tabular-nums ${scoreColor}`}>
                    {score}
                  </span>
                  <span className="text-xs font-mono text-ink-muted">/100</span>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2.5">
                {["CRITICAL", "HIGH", "MEDIUM", "LOW"].map((sev) => (
                  <div key={sev} className="rounded-2xl tactile-well py-2.5 px-3 text-center">
                    <p className="font-mono text-lg font-bold text-ink tabular-nums">
                      {severityCounts[sev] || 0}
                    </p>
                    <p className="text-[10px] font-mono text-ink-muted uppercase tracking-wider">{sev}</p>
                  </div>
                ))}
              </div>

              {vulns.length > 0 && (
                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {vulns.slice(0, 4).map((v, i) => (
                    <div
                      key={v.id || i}
                      className="flex items-center justify-between gap-3 rounded-2xl glass-panel px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileCode2 size={14} className="text-glacier flex-shrink-0" />
                        <span className="text-ink font-semibold truncate">{v.issue}</span>
                        <span className="text-ink-muted font-mono truncate">
                          {v.file}:{v.line}
                        </span>
                      </div>
                      <SeverityBadge severity={v.severity} />
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-3 pt-1">
                <Link to={`/dashboard/history?projectId=${uploadedProjectId}&scanId=${scanId}`}>
                  <Button variant="safe" size="md">
                    <CheckCircle2 size={14} /> Open Scan History <ArrowRight size={14} />
                  </Button>
                </Link>
                <Link to="/dashboard/projects">
                  <Button variant="glass" size="md">View Fluid Projects</Button>
                </Link>
                <Button variant="ghost" size="md" onClick={reset}>
                  Scan Another
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Error State */}
      {stage === "error" && (
        <div className="animate-fade-in space-y-3">
          <div className="flex items-start gap-3 p-4 rounded-2xl bg-[var(--bs-coral-soft)] border border-coral/35">
            <AlertTriangle size={18} className="text-coral flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-coral">Upload or Scan Error</p>
              <p className="text-xs text-ink-secondary mt-0.5">{message}</p>
            </div>
          </div>
          <Button variant="glass" size="md" onClick={reset}>
            Try Again
          </Button>
        </div>
      )}
    </div>
  );
}
