import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { Filter, Clock, Shield, X, FolderOpen, Play, Search } from "lucide-react";
import VulnerabilityCard from "../components/VulnerabilityCard.jsx";
import SecurityMeter from "../components/SecurityMeter.jsx";
import ScanProgressBar from "../components/ScanProgressBar.jsx";
import Button from "../components/Button.jsx";
import { BouncingDots, EqualizerBars } from "../components/Loaders.jsx";
import { api } from "../api/client.js";

const FILTERS = ["ALL", "CRITICAL", "HIGH", "MEDIUM", "LOW"];

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export default function ScanHistory() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const projectId = searchParams.get("projectId");
  const scanIdParam = searchParams.get("scanId");
  const stateProject = location.state?.project;

  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(() =>
    scanIdParam && stateProject
      ? {
          id: Number(scanIdParam),
          project_id: stateProject.id,
          project_name: stateProject.project_name,
          security_score: stateProject.security_score || 0,
          status: stateProject.latest_scan_status || stateProject.status || "completed",
          scan_date: stateProject.latest_scan_date || stateProject.upload_date,
        }
      : null
  );
  const [vulns, setVulns] = useState([]);
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(false);
  const [liveProgress, setLiveProgress] = useState(null);
  const pollRef = useRef(null);

  const open = useCallback(async (scan) => {
    setSelected(scan);
    setFilter("ALL");
    setLoading(true);
    try {
      const result = await api(`/scan/${scan.id}`);
      if (result.scan) {
        setSelected((prev) => ({ ...(prev || {}), ...result.scan }));
      }
      setVulns(result.vulnerabilities || []);
    } catch {
      setVulns([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const url = projectId ? `/scan-history?project_id=${projectId}` : "/scan-history";
      const list = await api(url);
      setHistory(list);
      return list;
    } catch (err) {
      console.error(err);
      return [];
    } finally {
      setHistoryLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    if (scanIdParam) {
      setLoading(true);
      api(`/scan/${scanIdParam}`)
        .then((result) => {
          if (result.scan) setSelected(result.scan);
          setVulns(result.vulnerabilities || []);
        })
        .catch(() => setVulns([]))
        .finally(() => setLoading(false));
    } else {
      setSelected(null);
      setVulns([]);
    }

    loadHistory().then((list) => {
      if (scanIdParam) {
        const match = list.find((s) => String(s.id) === scanIdParam);
        if (match) setSelected((prev) => ({ ...(prev || {}), ...match }));
      } else if (projectId && list.length > 0) {
        open(list[0]);
      }
    });
  }, [projectId, scanIdParam, loadHistory, open]);

  useEffect(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }

    if (!selected || (selected.status !== "queued" && selected.status !== "running")) {
      setLiveProgress(null);
      return;
    }

    const check = async () => {
      try {
        const prog = await api(`/scan/${selected.id}/progress`);
        setLiveProgress(prog);

        if (prog.status === "completed") {
          clearInterval(pollRef.current);
          pollRef.current = null;
          setLiveProgress(null);
          await open({ ...selected, status: "completed", security_score: prog.security_score ?? 100 });
          loadHistory();
        } else if (prog.status === "failed") {
          clearInterval(pollRef.current);
          pollRef.current = null;
          setLiveProgress(null);
          setSelected((prev) => (prev ? { ...prev, status: "failed" } : prev));
          loadHistory();
        }
      } catch {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };

    check();
    pollRef.current = setInterval(check, 450);

    return () => {
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };
  }, [selected?.id, selected?.status, open, loadHistory]);

  const visibleHistory = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return history;
    return history.filter(
      (s) => s.project_name.toLowerCase().includes(q) || String(s.id).includes(q)
    );
  }, [history, search]);

  const filtered = filter === "ALL" ? vulns : vulns.filter((v) => v.severity === filter);

  const severityCounts = vulns.reduce((acc, v) => {
    acc[v.severity] = (acc[v.severity] || 0) + 1;
    return acc;
  }, {});

  const activeProjectName =
    stateProject?.project_name || history[0]?.project_name || selected?.project_name;

  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">
            Scan History
          </h1>
          <p className="text-sm text-ink-muted mt-0.5">
            Browse historical runs, inspect vulnerabilities, and copy AI fixes
          </p>
        </div>

        {projectId && (
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[var(--bs-glacier-soft)] border border-glacier/30 text-xs text-glacier">
            <FolderOpen size={13} />
            <span className="font-semibold">
              {activeProjectName ? `Project: ${activeProjectName}` : `Project #${projectId}`}
            </span>
            <button
              onClick={() => setSearchParams({})}
              title="Show all scans"
              className="ml-1 hover:text-ink inline-flex items-center gap-1 font-semibold"
            >
              <X size={13} />
              <span>All Scans</span>
            </button>
          </div>
        )}
      </div>

      <div className="grid gap-5 xl:grid-cols-[340px_1fr]">
        {/* Left: Scan List */}
        <section className="space-y-3">
          <div className="relative">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search project or scan #…"
              className="w-full pl-9 pr-4 py-2.5 rounded-2xl tactile-well text-xs text-ink placeholder:text-ink-muted/70 outline-none focus:border-glacier/50"
            />
          </div>

          <div className="space-y-2.5">
            {historyLoading && history.length === 0 ? (
              <div className="glass-panel rounded-2xl p-8 flex justify-center">
                <BouncingDots size="md" tone="glacier" label="Loading scans" />
              </div>
            ) : visibleHistory.length === 0 ? (
              <div className="glass-embossed rounded-3xl p-6 text-center space-y-3">
                <p className="text-ink-muted text-sm">
                  {projectId ? "No scans recorded for this project yet." : "No matching scans found."}
                </p>
                <Link to="/dashboard/projects">
                  <Button variant="primary" size="sm">
                    <Play size={11} /> Go to Projects
                  </Button>
                </Link>
              </div>
            ) : (
              visibleHistory.map((scan) => {
                const scoreColor =
                  scan.security_score >= 70 ? "text-safe" : scan.security_score >= 40 ? "text-warn" : "text-coral";
                const accentClass =
                  scan.security_score >= 70
                    ? "border-l-safe"
                    : scan.security_score >= 40
                    ? "border-l-warn"
                    : "border-l-coral";
                const isActive = selected?.id === scan.id;
                const isRunning = scan.status === "queued" || scan.status === "running";

                return (
                  <button
                    key={scan.id}
                    onClick={() => {
                      const nextParams = new URLSearchParams(searchParams);
                      nextParams.set("scanId", String(scan.id));
                      setSearchParams(nextParams);
                      open(scan);
                    }}
                    className={`w-full text-left rounded-2xl border-l-4 ${accentClass} p-4 transition-all card-hover glass-panel ${
                      isActive ? "border-glacier/45 bg-[var(--bs-glacier-soft)]" : "hover:border-glacier/30"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="font-display font-bold text-ink text-sm truncate">
                          {scan.project_name}
                        </p>
                        <div className="flex items-center gap-2 text-xs font-mono text-ink-muted mt-1">
                          <span>#{scan.id}</span>
                          <span>·</span>
                          {isRunning ? (
                            <EqualizerBars bars={3} size="sm" tone="glacier" label="Scanning" />
                          ) : (
                            <span className="capitalize">{scan.status}</span>
                          )}
                        </div>
                        <p className="text-[11px] font-mono text-ink-muted mt-1 flex items-center gap-1">
                          <Clock size={10} />
                          {timeAgo(scan.scan_date)}
                        </p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <span className={`font-mono text-lg font-bold tabular-nums ${scoreColor}`}>
                          {scan.security_score}
                        </span>
                        <p className="text-[10px] font-mono text-ink-muted">/100</p>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Right: Findings Inspector */}
        <section className="glass-embossed noise-overlay rounded-3xl overflow-hidden">
          {!selected ? (
            <div className="flex flex-col items-center justify-center h-72 gap-3 text-ink-muted">
              <Shield size={34} className="opacity-35 text-glacier" />
              <p className="text-sm font-medium">Select a scan to inspect vulnerabilities</p>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-4 p-5 border-b border-borderline flex-wrap gap-y-3">
                <div className="flex-1 min-w-0">
                  <h2 className="font-display text-lg font-bold text-ink">{selected.project_name}</h2>
                  <p className="text-xs font-mono text-ink-muted mt-0.5">
                    Scan #{selected.id} · {selected.scan_date ? timeAgo(selected.scan_date) : "active"}
                  </p>
                </div>
                <SecurityMeter score={selected.security_score} size={86} animate={false} />
              </div>

              {(selected.status === "queued" || selected.status === "running") && liveProgress && (
                <div className="p-4 border-b border-borderline bg-[var(--bs-glacier-soft)]/50">
                  <ScanProgressBar
                    progress={liveProgress.progress ?? 0}
                    status={liveProgress.status ?? "running"}
                    label={liveProgress.stage || "Scanning in progress…"}
                    sublabel={liveProgress.current_file ? `Current: ${liveProgress.current_file}` : ""}
                  />
                </div>
              )}

              <div className="grid grid-cols-4 border-b border-borderline">
                {["CRITICAL", "HIGH", "MEDIUM", "LOW"].map((s) => (
                  <div key={s} className="py-3 px-4 text-center border-r border-borderline last:border-r-0">
                    <p className="font-mono text-lg font-bold text-ink tabular-nums">
                      {severityCounts[s] || 0}
                    </p>
                    <p className="text-[10px] font-mono text-ink-muted uppercase tracking-wider">{s}</p>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-1.5 p-3.5 border-b border-borderline flex-wrap">
                <Filter size={13} className="text-ink-muted mr-1" />
                {FILTERS.map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`px-3 py-1 rounded-xl text-[11px] font-mono font-bold tactile-press border ${
                      filter === f
                        ? "bg-[var(--bs-glacier-soft)] text-glacier border-glacier/35"
                        : "text-ink-muted border-transparent hover:text-ink hover:bg-[var(--bs-surface-hover)]"
                    }`}
                  >
                    {f} {f !== "ALL" && severityCounts[f] ? `(${severityCounts[f]})` : ""}
                  </button>
                ))}
              </div>

              <div className="p-4 space-y-3 overflow-y-auto max-h-[calc(100vh-320px)]">
                {loading ? (
                  <div className="flex justify-center py-12">
                    <EqualizerBars bars={5} size="md" tone="glacier" label="Loading findings…" />
                  </div>
                ) : filtered.length === 0 ? (
                  <div className="text-center py-12 text-ink-muted text-sm">
                    {selected.status === "queued" || selected.status === "running"
                      ? "Scan is currently running — findings will stream in automatically."
                      : filter === "ALL"
                      ? "No vulnerabilities found in this scan."
                      : `No ${filter} severity issues found.`}
                  </div>
                ) : (
                  filtered.map((vuln) => <VulnerabilityCard key={vuln.id} vuln={vuln} />)
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
