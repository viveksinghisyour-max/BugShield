import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FolderOpen, Plus, Search, SlidersHorizontal } from "lucide-react";
import { api } from "../api/client.js";
import FluidProjectCard from "../components/FluidProjectCard.jsx";
import ConfirmModal from "../components/ConfirmModal.jsx";
import Button from "../components/Button.jsx";
import { PageLoader } from "../components/Loaders.jsx";
import { usePreferences } from "../context/PreferencesContext.jsx";
import { useToast } from "../components/ToastProvider.jsx";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "scanning", label: "Scanning" },
  { id: "completed", label: "Completed" },
  { id: "below", label: "Below Gate" },
];

export default function Projects() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { targetScore, setTargetScore } = usePreferences();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [startingId, setStartingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [progressMap, setProgressMap] = useState({});
  const pollersRef = useRef({});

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
      toast(err.message || "Failed to load projects", "error");
      return [];
    } finally {
      setLoading(false);
    }
  }, [toast]);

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

            toast(
              `Scan #${scanId} done for "${projectName}" — ${score}/100 (${findings} issue${findings !== 1 ? "s" : ""})`,
              "success"
            );

            setTimeout(() => {
              setProgressMap((prev) => {
                const next = { ...prev };
                delete next[projectId];
                return next;
              });
            }, 1500);

            load();
          } else if (prog.status === "failed") {
            stopPolling(projectId);
            toast(prog.error || `Scan #${scanId} failed for "${projectName}".`, "error");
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
    [load, stopPolling, toast]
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

  const handleScan = async (project) => {
    setStartingId(project.id);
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
      toast(`Scan #${scanId} started for "${project.project_name}"`, "info");
      startPolling(project.id, scanId, project.project_name);
    } catch (err) {
      toast(err.message || "Failed to start scan", "error");
    } finally {
      setStartingId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      stopPolling(deleteTarget.id);
      await api(`/projects/${deleteTarget.id}`, { method: "DELETE" });
      toast(`Deleted "${deleteTarget.project_name}"`, "success");
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast(err.message || "Delete failed", "error");
    } finally {
      setDeleting(false);
    }
  };

  const openHistory = (project) => {
    const params = new URLSearchParams({ projectId: String(project.id) });
    if (project.latest_scan_id) {
      params.set("scanId", String(project.latest_scan_id));
    }
    navigate(`/dashboard/history?${params.toString()}`, { state: { project } });
  };

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (q && !p.project_name.toLowerCase().includes(q)) return false;
      if (statusFilter === "scanning") return p.status === "scanning" || Boolean(progressMap[p.id]);
      if (statusFilter === "completed") return p.status === "completed";
      if (statusFilter === "below") return (p.security_score || 0) < targetScore;
      return true;
    });
  }, [projects, search, statusFilter, progressMap, targetScore]);

  if (loading) {
    return <PageLoader message="Loading fluid workspace" />;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">
            Fluid Projects
          </h1>
          <p className="text-sm text-ink-muted mt-0.5">
            {projects.length} project{projects.length !== 1 ? "s" : ""} · Liquid height shows score, dashed line previews gate, click opens history
          </p>
        </div>
        <Link to="/dashboard/upload">
          <Button variant="primary" size="md">
            <Plus size={15} /> New Project
          </Button>
        </Link>
      </div>

      {/* Controls Bar: Search + Filter Chips + Live Dashed Waterline Slider */}
      <div className="glass-panel rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center gap-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter projects…"
            className="w-full pl-9 pr-4 py-2 rounded-xl tactile-well text-sm text-ink placeholder:text-ink-muted/70 outline-none focus:border-glacier/50"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold tactile-press border ${
                statusFilter === f.id
                  ? "bg-[var(--bs-glacier-soft)] text-glacier border-glacier/35"
                  : "text-ink-muted border-transparent hover:text-ink hover:bg-[var(--bs-surface-hover)]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Dashed Waterline Gate Slider */}
        <div className="flex items-center gap-3 lg:pl-4 lg:border-l border-borderline min-w-[210px]">
          <SlidersHorizontal size={14} className="text-glacier flex-shrink-0" />
          <div className="flex-1">
            <div className="flex justify-between text-[10px] font-mono text-ink-muted mb-1">
              <span>TARGET GATE</span>
              <span className="text-ink font-bold tabular-nums">{targetScore}</span>
            </div>
            <input
              type="range"
              min="10"
              max="100"
              value={targetScore}
              onChange={(e) => setTargetScore(Number(e.target.value))}
              className="w-full accent-[#38BDF8] cursor-pointer"
              aria-label="Preview target security gate waterline"
            />
          </div>
        </div>
      </div>

      {/* Grid */}
      {filteredProjects.length === 0 ? (
        <div className="glass-embossed rounded-3xl p-16 flex flex-col items-center gap-4 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[var(--bs-glacier-soft)] border border-glacier/30 flex items-center justify-center text-glacier">
            <FolderOpen size={26} />
          </div>
          <div>
            <p className="font-display font-bold text-ink">
              {projects.length === 0 ? "No projects yet" : "No matching projects"}
            </p>
            <p className="text-xs text-ink-muted mt-1">
              {projects.length === 0
                ? "Upload a source file or archive to populate your first fluid security card."
                : "Try clearing your search or status filter."}
            </p>
          </div>
          {projects.length === 0 && (
            <Link to="/dashboard/upload">
              <Button variant="coral" size="sm">Upload First Project</Button>
            </Link>
          )}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filteredProjects.map((project) => (
            <FluidProjectCard
              key={project.id}
              project={project}
              targetScore={targetScore}
              activeProgress={progressMap[project.id] || null}
              starting={startingId === project.id}
              onOpenHistory={openHistory}
              onScan={handleScan}
              onDelete={(p) => setDeleteTarget(p)}
            />
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Project"
        message={`Permanently delete "${deleteTarget?.project_name}" along with all scan history and vulnerability records?`}
        confirmLabel="Delete Project"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
