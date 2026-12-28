import { useEffect, useState } from "react";
import { FileText, Code2, FileSpreadsheet, Download, CheckCircle2 } from "lucide-react";
import { api } from "../api/client.js";
import Button from "../components/Button.jsx";
import { EqualizerBars } from "../components/Loaders.jsx";
import { useToast } from "../components/ToastProvider.jsx";

const FORMAT_CARDS = [
  {
    type: "pdf",
    icon: FileText,
    label: "PDF Report",
    desc: "Executive report with vulnerability details, risk scores, and AI fix guidance.",
    activeBorder: "border-coral/50 ring-1 ring-inset ring-coral/30",
    iconBg: "bg-[var(--bs-coral-soft)] border-coral/30 text-coral",
  },
  {
    type: "json",
    icon: Code2,
    label: "JSON Export",
    desc: "Machine-readable structured payload for CI/CD gates and automation tooling.",
    activeBorder: "border-glacier/50 ring-1 ring-inset ring-glacier/30",
    iconBg: "bg-[var(--bs-glacier-soft)] border-glacier/30 text-glacier",
  },
  {
    type: "csv",
    icon: FileSpreadsheet,
    label: "CSV Spreadsheet",
    desc: "Clean tabular export ready for Excel, Google Sheets, and compliance audits.",
    activeBorder: "border-safe/50 ring-1 ring-inset ring-safe/30",
    iconBg: "bg-safe/15 border-safe/30 text-safe",
  },
];

export default function Reports() {
  const { toast } = useToast();
  const [history, setHistory] = useState([]);
  const [scanId, setScanId] = useState("");
  const [type, setType] = useState("pdf");
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  useEffect(() => {
    api("/scan-history").then(setHistory).catch(console.error);
  }, []);

  const selectedScan = history.find((s) => String(s.id) === String(scanId));

  const download = async () => {
    if (!scanId) return;
    setDownloading(true);
    setDownloaded(false);
    try {
      const blob = await api(`/report?scan_id=${scanId}&report_type=${type}`);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `bugshield-ai-scan-${scanId}.${type}`;
      link.click();
      URL.revokeObjectURL(url);
      setDownloaded(true);
      toast(`Exported ${type.toUpperCase()} report for Scan #${scanId}`, "success");
      setTimeout(() => setDownloaded(false), 2600);
    } catch (err) {
      toast(err.message || "Failed to generate report", "error");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">
          Reports &amp; Exports
        </h1>
        <p className="text-sm text-ink-muted mt-0.5">
          Generate audit-ready security deliverables for any completed scan
        </p>
      </div>

      {/* Format Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        {FORMAT_CARDS.map(({ type: t, icon: Icon, label, desc, activeBorder, iconBg }) => {
          const active = type === t;
          return (
            <button
              key={t}
              onClick={() => setType(t)}
              className={`text-left rounded-3xl p-5 glass-embossed noise-overlay card-hover tactile-press ${
                active ? activeBorder : "hover:border-glacier/30"
              }`}
            >
              <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center mb-4 ${iconBg}`}>
                <Icon size={19} />
              </div>
              <p className="font-display font-bold text-ink text-sm">{label}</p>
              <p className="text-xs text-ink-muted mt-1.5 leading-relaxed">{desc}</p>
              {active && (
                <div className="mt-3 inline-flex items-center gap-1 text-[11px] font-mono text-glacier font-bold">
                  <CheckCircle2 size={12} /> SELECTED
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Selector & Export Trigger */}
      <div className="glass-embossed noise-overlay rounded-3xl p-6 space-y-5">
        <div>
          <label className="block text-[11px] font-mono font-bold text-ink-muted uppercase tracking-wider mb-2">
            Select Scan Run
          </label>
          <select
            value={scanId}
            onChange={(e) => setScanId(e.target.value)}
            className="w-full rounded-xl tactile-well px-4 py-3 text-sm text-ink outline-none focus:border-glacier/60 cursor-pointer"
          >
            <option value="" className="bg-[var(--bs-surface-solid)] text-ink">
              Choose a completed scan…
            </option>
            {history.map((scan) => (
              <option key={scan.id} value={scan.id} className="bg-[var(--bs-surface-solid)] text-ink">
                #{scan.id} — {scan.project_name} (Score: {scan.security_score}/100)
              </option>
            ))}
          </select>
        </div>

        {selectedScan && (
          <div className="flex items-center gap-3 p-4 rounded-2xl glass-panel animate-fade-in">
            <div
              className={`w-1.5 h-9 rounded-full flex-shrink-0 ${
                selectedScan.security_score >= 70
                  ? "bg-safe"
                  : selectedScan.security_score >= 40
                  ? "bg-warn"
                  : "bg-coral"
              }`}
            />
            <div className="flex-1 min-w-0">
              <p className="font-display font-bold text-ink text-sm truncate">
                {selectedScan.project_name}
              </p>
              <p className="text-xs font-mono text-ink-muted">
                {new Date(selectedScan.scan_date).toLocaleDateString()} · Score:{" "}
                <span className="text-ink font-semibold tabular-nums">
                  {selectedScan.security_score}/100
                </span>
              </p>
            </div>
          </div>
        )}

        <div className="flex items-center gap-4 flex-wrap">
          <Button
            variant={downloaded ? "safe" : "primary"}
            size="lg"
            onClick={download}
            disabled={!scanId || downloading}
          >
            {downloading ? (
              <EqualizerBars bars={4} size="sm" tone="current" />
            ) : downloaded ? (
              <CheckCircle2 size={16} />
            ) : (
              <Download size={16} />
            )}
            {downloading
              ? `Generating ${type.toUpperCase()}…`
              : downloaded
              ? "Downloaded!"
              : `Export ${type.toUpperCase()} Report`}
          </Button>
        </div>
      </div>
    </div>
  );
}
