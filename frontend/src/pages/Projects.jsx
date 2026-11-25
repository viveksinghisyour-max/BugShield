import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FolderOpen,
  Play,
  Trash2,
  Clock,
  ShieldCheck,
  ChevronRight,
  AlertTriangle,
} from "lucide-react";
import { api } from "../api/client.js";
import ScanProgressBar from "../components/ScanProgressBar.jsx";

const STATUS_CONFIG = {
  scanning:  { label: "Scanning", dot: "bg-blue-400 animate-pulse", text: "text-blue-400" },
  completed: { label: "Completed", dot: "bg-green-400", text: "text-green-400" },
  failed:    { label: "Failed", dot: "bg-red-400", text: "text-red-400" },
  pending:   { label: "Pending", dot: "bg-slate-400", text: "text-slate-400" },
  uploaded:  { label: "Ready", dot: "bg-amber-400", text: "text-amber-400" },
};

export default function Projects() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [banner, setBanner] = useState(null); // { type: 'info' | 'success' | 'error', text, scanId?, projectId? }
  const [startingId, setStartingId] = useState(null);
  const [progressMap, setProgressMap] = useState({}); // { [projectId]: { scanId, progress, stage, currentFile, status } }
  const pollersRef = useRef({}); // { [projectId]: intervalId }

  const stopPolling = useCallback((projectId) => {
    if (pollersRef.current[projectId]) {
      clearInterval(pollersRef.current[projectId]);
      delete pollersRef.current[projectId];
    }
  }, []);

  const load = useCallback(async () => {
    try {
      const list = await api("/projects");
      setProjects(list);
      return list;
    } catch (err) {
      console.error(err);
      return [];
    }
  }, []);

  const startPolling = useCallback(
    (projectId, scanId, projectName) => {
      if (!scanId || pollersRef.current[projectId]) return;

      const pollOnce = async () => {
        try {
          const prog = await api(`/scan/${scanId}/progress`);
          const pct = typeof prog.progress === "number" ? prog.progress : 0;

          setProgressMap((prev) => ({
            ...prev,
            [projectId]: {
              scanId,
              progress: pct,
              stage: prog.stage || "Scanning files…",
              currentFile: prog.current_file || "",
              status: prog.status || "running",
            },
          }));

          if (prog.status === "completed") {
            stopPolling(projectId);
            const score = prog.security_score ?? 100;
            const findings = prog.findings_count ?? prog.summary?.findings_count ?? 0;

            setProjects((prev) =>
              prev.map((p) =>
                p.id === projectId
                  ? {
                      ...p,
                      status: "completed",
                      security_score: score,
                      latest_scan_id: scanId,
                      latest_scan_status: "completed",
                      vulnerabilities_count: findings,
                    }
                  : p
              )
            );

            setBanner({
              type: "success",
              text: `Scan #${scanId} completed for "${projectName}" — Security Score: ${score}/100 · ${findings} issue${findings !== 1 ? "s" : ""} found.`,
              scanId,
              projectId,
            });

            // Keep 100% completed bar visible briefly, then clear active progress overlay
            setTimeout(() => {
              setProgressMap((prev) => {
                const next = { ...prev };
                delete next[projectId];
                return next;
              });
            }, 1800);

            load();
          } else if (prog.status === "failed") {
            stopPolling(projectId);
            setBanner({
              type: "error",
              text: prog.error || `Scan #${scanId} failed for "${projectName}".`,
            });
            setProgressMap((prev) => {
              const next = { ...prev };
              delete next[projectId];
              return next;
            });
            load();
          }
        } catch (err) {
          console.error("Progress poll error:", err);
        }
      };

      pollOnce();
      pollersRef.current[projectId] = setInterval(pollOnce, 450);
    },
    [load, stopPolling]
  );

  useEffect(() => {
    load().then((list) => {
      list.forEach((p) => {
        if (p.status === "scanning" && p.latest_scan_id) {
          setProgressMap((prev) => ({
            ...prev,
            [p.id]: {
              scanId: p.latest_scan_id,
              progress: 10,
              stage: "Scanning in progress…",
              currentFile: "",
              status: "running",
            },
          }));
          startPolling(p.id, p.latest_scan_id, p.project_name);
        }
      });
    });

    return () => {
      Object.values(pollersRef.current).forEach(clearInterval);
      pollersRef.current = {};
    };
  }, [load, startPolling]);

  const scan = async (e, project) => {
    e.stopPropagation();
    setStartingId(project.id);
    setBanner(null);
    try {
      const result = await api("/scan", {
        method: "POST",
        body: JSON.stringify({ project_id: project.id }),
      });

      const scanId = result.scan_id;
      setProjects((prev) =>
        prev.map((p) =>
          p.id === project.id ? { ...p, status: "scanning", latest_scan_id: scanId } : p
        )
      );
      setProgressMap((prev) => ({
        ...prev,
        [project.id]: {
          scanId,
          progress: 2,
          stage: "Initializing scanner…",
          currentFile: "",
          status: "queued",
        },
      }));
      setBanner({
        type: "info",
        text: `Scan #${scanId} started for "${project.project_name}" — live updates active.`,
      });
      startPolling(project.id, scanId, project.project_name);
    } catch (err) {
      setBanner({ type: "error", text: `Error: ${err.message}` });
    } finally {
      setStartingId(null);
    }
  };

  const remove = async (e, projectId) => {
    e.stopPropagation();
    if (!window.confirm("Delete this project and all its scan data?")) return;
    stopPolling(projectId);
    await api(`/projects/${projectId}`, { method: "DELETE" });
    load();
  };

  const openHistory = (project) => {
    const params = new URLSearchParams({ projectId: String(project.id) });
    if (project.latest_scan_id) {
      params.set("scanId", String(project.latest_scan_id));
    }
    navigate(`/dashboard/history?${params.toString()}`, { state: { project } });
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white">Projects</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {projects.length} project{projects.length !== 1 ? "s" : ""} in your workspace · Click any project to view scan history
          </p>
        </div>
        <Link
          to="/dashboard/upload"
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-bold text-white transition-all glow-blue"
        >
          + New Project
        </Link>
      </div>

      {banner && (
        <div
          className={`px-4 py-3 rounded-xl border text-sm flex items-center justify-between gap-3 animate-fade-in ${
            banner.type === "error"
              ? "bg-red-500/10 border-red-500/20 text-red-300"
              : banner.type === "success"
              ? "bg-green-500/10 border-green-500/20 text-green-300"
              : "bg-blue-500/10 border-blue-500/20 text-blue-300"
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {banner.type === "error" ? (
              <AlertTriangle size={15} className="flex-shrink-0" />
            ) : (
              <ShieldCheck size={15} className="flex-shrink-0" />
            )}
            <span className="truncate">{banner.text}</span>
          </div>
          {banner.scanId && (
            <Link
              to={`/dashboard/history?projectId=${banner.projectId}&scanId=${banner.scanId}`}
              className="flex-shrink-0 text-xs font-bold underline underline-offset-2 hover:text-white"
            >
              View Results →
            </Link>
          )}
        </div>
      )}

      {projects.length === 0 ? (
        <div className="glass rounded-2xl p-16 flex flex-col items-center gap-4 text-slate-600">
          <FolderOpen size={40} className="opacity-30" />
          <p className="text-sm">No projects yet.</p>
          <Link to="/dashboard/upload" className="text-sm text-blue-400 hover:text-blue-300 font-semibold">
            Upload your first project →
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => {
            const activeProg = progressMap[project.id];
            const isScanning = project.status === "scanning" || Boolean(activeProg && activeProg.status !== "completed");
            const sc = STATUS_CONFIG[isScanning ? "scanning" : project.status] || STATUS_CONFIG.pending;

            const score = project.security_score || 0;
            const scoreColor =
              score >= 70 ? "bg-green-500" : score >= 40 ? "bg-amber-500" : "bg-red-500";
            const scoreText =
              score >= 70 ? "text-green-400" : score >= 40 ? "text-amber-400" : "text-red-400";

            return (
              <div
                key={project.id}
                onClick={() => openHistory(project)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openHistory(project);
                  }
                }}
                className="glass rounded-2xl p-5 card-hover space-y-4 border border-white/[0.06] hover:border-blue-500/30 cursor-pointer group transition-all"
              >
                {/* Header */}
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center flex-shrink-0">
                    <FolderOpen size={16} className="text-blue-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-white text-sm truncate group-hover:text-blue-300 transition-colors">
                        {project.project_name}
                      </p>
                      <ChevronRight
                        size={14}
                        className="text-slate-600 group-hover:text-blue-400 group-hover:translate-x-0.5 transition-all flex-shrink-0"
                      />
                    </div>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className={`w-1.5 h-1.5 rounded-full ${sc.dot} flex-shrink-0`} />
                      <span className={`text-xs font-semibold ${sc.text}`}>{sc.label}</span>
                      {!isScanning && project.latest_scan_id && (
                        <span className="text-[11px] text-slate-500 ml-1">
                          · {project.vulnerabilities_count ?? 0} issue{project.vulnerabilities_count === 1 ? "" : "s"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Live Scan Progress Bar OR Security Score Bar */}
                {activeProg ? (
                  <div className="p-3 rounded-xl bg-blue-500/[0.06] border border-blue-500/20">
                    <ScanProgressBar
                      progress={activeProg.progress}
                      status={activeProg.status}
                      label={activeProg.stage}
                      sublabel={activeProg.currentFile}
                    />
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-500">Security Score</span>
                      <span className={`font-black ${scoreText}`}>{score}/100</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${scoreColor} transition-all duration-700`}
                        style={{ width: `${score}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Meta */}
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <Clock size={10} />
                    <span>{new Date(project.upload_date).toLocaleDateString()}</span>
                  </div>
                  <span className="text-[11px] text-blue-400/70 group-hover:text-blue-400 font-semibold transition-colors">
                    Open History →
                  </span>
                </div>

                {/* Actions */}
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={(e) => scan(e, project)}
                    disabled={startingId === project.id || isScanning}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-blue-600/80 hover:bg-blue-600 text-xs font-bold text-white disabled:opacity-50 transition-all"
                  >
                    {startingId === project.id || isScanning ? (
                      <div className="w-3 h-3 rounded-full border border-white/40 border-t-white animate-spin" />
                    ) : (
                      <Play size={11} />
                    )}
                    {startingId === project.id
                      ? "Starting…"
                      : isScanning
                      ? `Scanning ${activeProg?.progress ?? 0}%`
                      : "Scan"}
                  </button>
                  <button
                    onClick={(e) => remove(e, project.id)}
                    title="Delete project"
                    className="flex items-center justify-center w-9 h-9 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-all"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
