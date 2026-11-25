import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  CloudUpload,
  X,
  CheckCircle2,
  AlertTriangle,
  Play,
  ArrowRight,
  Shield,
  FileCode2,
} from "lucide-react";
import { api } from "../api/client.js";
import TerminalLog from "../components/TerminalLog.jsx";
import ScanProgressBar from "../components/ScanProgressBar.jsx";
import SeverityBadge from "../components/SeverityBadge.jsx";

export default function UploadProject() {
  const [projectName, setProjectName] = useState("");
  const [file, setFile] = useState(null);
  const [repoUrl, setRepoUrl] = useState("");
  const [isDragOver, setIsDragOver] = useState(false);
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
  const fileInputRef = useRef(null);

  const appendLog = (line) => {
    if (!line || line === lastLogRef.current) return;
    lastLogRef.current = line;
    setTerminalLines((prev) => [...prev, line]);
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragOver(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) setFile(dropped);
  }, []);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!projectName.trim() || uploading) return;
    setUploading(true);
    setMessage("");

    const form = new FormData();
    form.append("project_name", projectName.trim());
    if (file) form.append("file", file);
    if (repoUrl.trim()) form.append("repo_url", repoUrl.trim());

    try {
      const result = await api("/upload", { method: "POST", body: form });
      setStage("uploaded");
      setUploadedProjectId(result.id);
      setMessage(`Project "${result.project_name}" uploaded successfully.`);
      setScanId(null);
      setScanResult(null);
    } catch (err) {
      setStage("error");
      setMessage(err.message);
    } finally {
      setUploading(false);
    }
  };

  const startScan = async () => {
    try {
      let projId = uploadedProjectId;
      if (!projId) {
        const projects = await api("/projects");
        const proj = projects.find((p) => p.project_name === projectName.trim());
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
      setTerminalLines([`Initializing BugShield AI scanner for "${projectName.trim()}"…`]);

      const started = await api("/scan", {
        method: "POST",
        body: JSON.stringify({ project_id: projId }),
      });

      setScanId(started.scan_id);
      appendLog(`Scan #${started.scan_id} queued — scanning workspace files…`);
      pollScan(started.scan_id);
    } catch (err) {
      setStage("error");
      setMessage(err.message);
    }
  };

  const pollScan = (id) => {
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
          } catch {
            appendLog("✓ Scan complete! Click below to view full results.");
          }
          setStage("done");
        } else if (prog.status === "failed") {
          clearInterval(pollRef.current);
          pollRef.current = null;
          setMessage(prog.error || "Scan failed");
          appendLog(`✗ Scan failed: ${prog.error || "Unknown error"}`);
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
  const scoreColor =
    score >= 70 ? "text-green-400" : score >= 40 ? "text-amber-400" : "text-red-400";

  return (
    <div className="max-w-3xl space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-white">Upload & Scan</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Upload your project and run real-time AI vulnerability detection
        </p>
      </div>

      {/* Upload form */}
      {stage === "idle" && (
        <form onSubmit={submit} className="glass rounded-2xl p-6 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Project Name
            </label>
            <input
              required
              value={projectName}
              placeholder="e.g. MyWebApp v2.0"
              onChange={(e) => setProjectName(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-white placeholder-slate-600 outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/30 transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Project File
            </label>
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={() => setIsDragOver(false)}
              onClick={() => fileInputRef.current?.click()}
              className={`relative cursor-pointer rounded-2xl border-2 border-dashed p-10 text-center transition-all ${
                isDragOver
                  ? "border-blue-400 bg-blue-500/10"
                  : file
                  ? "border-green-500/40 bg-green-500/5"
                  : "border-white/10 hover:border-blue-500/40 hover:bg-blue-500/5"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept=".py,.js,.ts,.java,.env,.json,.txt,.zip"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
              {file ? (
                <div className="flex flex-col items-center gap-2">
                  <CheckCircle2 size={36} className="text-green-400" />
                  <p className="font-bold text-green-300">{file.name}</p>
                  <p className="text-xs text-slate-500">{(file.size / 1024).toFixed(1)} KB</p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setFile(null);
                    }}
                    className="mt-1 flex items-center gap-1 text-xs text-red-400 hover:text-red-300"
                  >
                    <X size={12} /> Remove
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  <CloudUpload
                    size={42}
                    className={`transition-colors ${isDragOver ? "text-blue-400" : "text-slate-600"}`}
                  />
                  <div>
                    <p className="font-bold text-slate-300">
                      {isDragOver ? "Drop to upload" : "Drop your project here"}
                    </p>
                    <p className="text-sm text-slate-600 mt-1">or click to browse files</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 justify-center mt-1">
                    {[".py", ".js", ".ts", ".java", ".zip", ".env"].map((ext) => (
                      <span
                        key={ext}
                        className="text-[10px] font-mono bg-white/5 text-slate-500 px-2 py-0.5 rounded-md"
                      >
                        {ext}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Repository URL <span className="text-slate-600 normal-case font-normal">(optional)</span>
            </label>
            <input
              value={repoUrl}
              placeholder="https://github.com/org/repo"
              onChange={(e) => setRepoUrl(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-white placeholder-slate-600 outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/30 transition-all"
            />
          </div>

          <button
            type="submit"
            disabled={uploading}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-sm font-bold text-white transition-all glow-blue"
          >
            <CloudUpload size={15} />
            {uploading ? "Uploading…" : "Upload Project"}
          </button>
        </form>
      )}

      {/* After upload — ready to scan */}
      {stage === "uploaded" && (
        <div className="glass rounded-2xl p-6 space-y-5 animate-fade-in">
          <div className="flex items-center gap-3 p-4 rounded-xl bg-green-500/8 border border-green-500/20">
            <CheckCircle2 size={20} className="text-green-400 flex-shrink-0" />
            <div>
              <p className="text-sm font-bold text-green-300">Upload Successful</p>
              <p className="text-xs text-slate-500 mt-0.5">{message}</p>
            </div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={startScan}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-bold text-white glow-blue transition-all"
            >
              <Play size={14} /> Start AI Scan
            </button>
            <button
              onClick={reset}
              className="px-5 py-2.5 rounded-xl border border-white/10 hover:bg-white/[0.05] text-sm text-slate-400"
            >
              Upload Another
            </button>
          </div>
        </div>
      )}

      {/* Live scanning progress & response */}
      {(stage === "scanning" || stage === "done") && (
        <div className="space-y-4 animate-fade-in">
          <div className="glass rounded-2xl p-5 border border-white/8 space-y-4">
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
            <div className="glass rounded-2xl p-5 border border-green-500/20 space-y-4 animate-fade-in">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-green-500/15 border border-green-500/25 flex items-center justify-center">
                    <Shield size={18} className="text-green-400" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">Live Scan Response</p>
                    <p className="text-xs text-slate-400">
                      Scan #{scanId} · {vulns.length} vulnerabilit{vulns.length === 1 ? "y" : "ies"} detected
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className={`text-2xl font-black ${scoreColor}`}>{score}</span>
                  <span className="text-xs text-slate-500">/100</span>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {["CRITICAL", "HIGH", "MEDIUM", "LOW"].map((sev) => (
                  <div
                    key={sev}
                    className="rounded-xl bg-white/[0.03] border border-white/5 py-2.5 px-3 text-center"
                  >
                    <p className="text-base font-black text-white">{severityCounts[sev] || 0}</p>
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider">{sev}</p>
                  </div>
                ))}
              </div>

              {vulns.length > 0 && (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {vulns.slice(0, 4).map((v, i) => (
                    <div
                      key={v.id || i}
                      className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.02] border border-white/5 px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileCode2 size={14} className="text-blue-400 flex-shrink-0" />
                        <span className="text-white font-semibold truncate">{v.issue}</span>
                        <span className="text-slate-500 font-mono truncate">
                          {v.file}:{v.line}
                        </span>
                      </div>
                      <SeverityBadge severity={v.severity} />
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  to={`/dashboard/history?projectId=${uploadedProjectId}&scanId=${scanId}`}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-green-600 hover:bg-green-500 text-sm font-bold text-white glow-green transition-all"
                >
                  <CheckCircle2 size={14} /> Open Scan History <ArrowRight size={14} />
                </Link>
                <Link
                  to="/dashboard/projects"
                  className="px-5 py-2.5 rounded-xl border border-white/10 hover:bg-white/[0.05] text-sm text-slate-300 transition-all"
                >
                  View Projects
                </Link>
                <button
                  onClick={reset}
                  className="px-5 py-2.5 rounded-xl border border-white/10 hover:bg-white/[0.05] text-sm text-slate-400 transition-all"
                >
                  Scan Another
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Error state */}
      {stage === "error" && (
        <div className="animate-fade-in">
          <div className="flex items-start gap-3 p-4 rounded-xl bg-red-500/8 border border-red-500/20">
            <AlertTriangle size={18} className="text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-red-300">Error</p>
              <p className="text-xs text-slate-400 mt-0.5">{message}</p>
            </div>
          </div>
          <button
            onClick={reset}
            className="mt-3 px-5 py-2.5 rounded-xl border border-white/10 hover:bg-white/[0.05] text-sm text-slate-400"
          >
            Try Again
          </button>
        </div>
      )}
    </div>
  );
}
