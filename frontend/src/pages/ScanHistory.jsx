import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { Filter, Clock, Shield, X, FolderOpen, Play } from "lucide-react";
import VulnerabilityCard from "../components/VulnerabilityCard.jsx";
import SecurityMeter from "../components/SecurityMeter.jsx";
import ScanProgressBar from "../components/ScanProgressBar.jsx";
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
    // Run scan details fetch and history fetch in parallel for instant loading
    if (scanIdParam) {
      setLoading(true);
      api(`/scan/${scanIdParam}`)
        .then((result) => {
          if (result.scan) {
            setSelected(result.scan);
          }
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

  // Live poll if the selected scan is still queued or running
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

  const clearProjectFilter = () => {
    setSearchParams({});
  };

  const filtered = filter === "ALL" ? vulns : vulns.filter((v) => v.severity === filter);

  const severityCounts = vulns.reduce((acc, v) => {
    acc[v.severity] = (acc[v.severity] || 0) + 1;
    return acc;
  }, {});

  const activeProjectName =
    stateProject?.project_name || history[0]?.project_name || selected?.project_name;

  return (
    <div className="animate-fade-in">
      <div className="mb-6 flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-black text-white">Scan History</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Browse past scans and vulnerability findings
          </p>
        </div>

        {projectId && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-blue-500/10 border border-blue-500/25 text-xs text-blue-300">
            <FolderOpen size={13} />
            <span className="font-semibold">
              {activeProjectName ? `Project: ${activeProjectName}` : `Project #${projectId}`}
            </span>
            <button
              onClick={clearProjectFilter}
              title="Show all scans"
              className="ml-1 hover:text-white flex items-center gap-1 text-blue-400"
            >
              <X size={13} />
              <span>All Scans</span>
            </button>
          </div>
        )}
      </div>

      <div className="grid gap-5 xl:grid-cols-[340px_1fr]">
        {/* Left: Scan list */}
        <section className="space-y-2">
          {historyLoading && history.length === 0 ? (
            <div className="space-y-2">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-20 rounded-2xl bg-white/[0.03] animate-pulse border border-white/5" />
              ))}
            </div>
          ) : history.length === 0 ? (
            <div className="glass rounded-2xl p-6 text-center space-y-3">
              <p className="text-slate-500 text-sm">
                {projectId ? "No scans recorded for this project yet." : "No scans yet."}
              </p>
              <Link
                to="/dashboard/projects"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600/80 hover:bg-blue-600 text-xs font-bold text-white transition-all"
              >
                <Play size={11} /> Go to Projects
              </Link>
            </div>
          ) : (
            history.map((scan) => {
              const scoreColor =
                scan.security_score >= 70
                  ? "text-green-400"
                  : scan.security_score >= 40
                  ? "text-amber-400"
                  : "text-red-400";
              const borderColor =
                scan.security_score >= 70
                  ? "border-l-green-500/50"
                  : scan.security_score >= 40
                  ? "border-l-amber-500/50"
                  : "border-l-red-500/50";
              const isActive = selected?.id === scan.id;

              return (
                <button
                  key={scan.id}
                  onClick={() => {
                    const nextParams = new URLSearchParams(searchParams);
                    nextParams.set("scanId", String(scan.id));
                    setSearchParams(nextParams);
                    open(scan);
                  }}
                  className={`w-full text-left rounded-2xl border border-white/8 border-l-4 ${borderColor} p-4 transition-all card-hover
                    ${isActive ? "bg-blue-500/8 border-blue-500/20" : "bg-shield-card/60 hover:bg-white/[0.04]"}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-white text-sm truncate">{scan.project_name}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Scan #{scan.id} · <span className="capitalize">{scan.status}</span>
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5 flex items-center gap-1">
                        <Clock size={10} />
                        {timeAgo(scan.scan_date)}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <span className={`text-lg font-black ${scoreColor}`}>{scan.security_score}</span>
                      <p className="text-[10px] text-slate-600">/100</p>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </section>

        {/* Right: Vulnerability panel */}
        <section className="glass rounded-2xl overflow-hidden">
          {!selected ? (
            <div className="flex flex-col items-center justify-center h-64 gap-3 text-slate-600">
              <Shield size={32} className="opacity-30" />
              <p className="text-sm">Select a scan to view vulnerabilities</p>
            </div>
          ) : (
            <>
              {/* Scan summary bar */}
              <div className="flex items-center gap-4 p-5 border-b border-white/8 flex-wrap gap-y-3">
                <div className="flex-1 min-w-0">
                  <h2 className="font-black text-white">{selected.project_name}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Scan #{selected.id} · {selected.scan_date ? timeAgo(selected.scan_date) : "active"}
                  </p>
                </div>
                <SecurityMeter score={selected.security_score} size={80} animate={false} />
              </div>

              {/* Live scan progress bar if selected scan is currently active */}
              {(selected.status === "queued" || selected.status === "running") && liveProgress && (
                <div className="p-4 border-b border-white/5 bg-blue-500/[0.04]">
                  <ScanProgressBar
                    progress={liveProgress.progress ?? 0}
                    status={liveProgress.status ?? "running"}
                    label={liveProgress.stage || "Scanning in progress…"}
                    sublabel={liveProgress.current_file ? `Current: ${liveProgress.current_file}` : ""}
                  />
                </div>
              )}

              {/* Severity counts */}
              <div className="grid grid-cols-4 border-b border-white/5">
                {["CRITICAL", "HIGH", "MEDIUM", "LOW"].map((s) => (
                  <div key={s} className="py-3 px-4 text-center border-r border-white/5 last:border-r-0">
                    <p className="text-lg font-black text-white">{severityCounts[s] || 0}</p>
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider">{s}</p>
                  </div>
                ))}
              </div>

              {/* Filter tabs */}
              <div className="flex items-center gap-1 p-3 border-b border-white/5 flex-wrap">
                <Filter size={12} className="text-slate-600 mr-1" />
                {FILTERS.map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                      filter === f
                        ? "bg-blue-500/20 text-blue-300 border border-blue-500/30"
                        : "text-slate-500 hover:text-slate-300 hover:bg-white/5"
                    }`}
                  >
                    {f} {f !== "ALL" && severityCounts[f] ? `(${severityCounts[f]})` : ""}
                  </button>
                ))}
              </div>

              {/* Vulnerability cards */}
              <div className="p-4 space-y-3 overflow-y-auto max-h-[calc(100vh-320px)]">
                {loading ? (
                  <div className="flex justify-center py-10">
                    <div className="w-6 h-6 rounded-full border-2 border-blue-500/40 border-t-blue-500 animate-spin" />
                  </div>
                ) : filtered.length === 0 ? (
                  <div className="text-center py-10 text-slate-600 text-sm">
                    {selected.status === "queued" || selected.status === "running"
                      ? "Scan is currently running — findings will appear automatically when ready."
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
