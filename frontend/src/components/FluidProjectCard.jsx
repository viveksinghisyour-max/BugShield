import { FolderOpen, Play, Trash2, Clock, ChevronRight } from "lucide-react";
import ScanProgressBar from "./ScanProgressBar.jsx";
import { EqualizerBars } from "./Loaders.jsx";

const STATUS_META = {
  scanning: { label: "Scanning", dot: "bg-glacier animate-pulse", text: "text-glacier" },
  completed: { label: "Completed", dot: "bg-safe", text: "text-safe" },
  failed: { label: "Failed", dot: "bg-coral", text: "text-coral" },
  pending: { label: "Pending", dot: "bg-ink-muted", text: "text-ink-muted" },
  uploaded: { label: "Ready", dot: "bg-warn", text: "text-warn" },
};

/**
 * Tidewren-Inspired Fluid Security Card
 * - Liquid water level = Project Security Score (0–100%)
 * - Dashed horizontal waterline = Target Security Gate preview
 */
export default function FluidProjectCard({
  project,
  targetScore = 80,
  activeProgress = null,
  starting = false,
  onOpenHistory,
  onScan,
  onDelete,
  demo = false,
}) {
  const isScanning =
    project.status === "scanning" ||
    Boolean(activeProgress && activeProgress.status !== "completed");

  const score = Math.max(
    0,
    Math.min(100, Number(isScanning && activeProgress ? activeProgress.progress : project.security_score) || 0)
  );
  const displayScore = Math.max(0, Math.min(100, Number(project.security_score) || 0));
  const target = Math.max(10, Math.min(100, Number(targetScore) || 80));
  const deltaToTarget = target - displayScore;

  const waveColors = isScanning
    ? { back: "rgba(124,58,237,0.34)", front: "rgba(56,189,248,0.42)", accent: "text-glacier" }
    : displayScore >= 70
    ? { back: "rgba(16,185,129,0.22)", front: "rgba(56,189,248,0.32)", accent: "text-safe" }
    : displayScore >= 40
    ? { back: "rgba(245,158,11,0.24)", front: "rgba(56,189,248,0.26)", accent: "text-warn" }
    : { back: "rgba(255,92,103,0.28)", front: "rgba(255,92,103,0.40)", accent: "text-coral" };

  const statusKey = isScanning ? "scanning" : project.status;
  const sm = STATUS_META[statusKey] || STATUS_META.pending;

  const fillPct = Math.max(6, Math.min(96, score));
  const targetBottomPct = Math.max(8, Math.min(94, target));

  return (
    <div
      onClick={() => onOpenHistory?.(project)}
      role={onOpenHistory ? "button" : undefined}
      tabIndex={onOpenHistory ? 0 : undefined}
      onKeyDown={(e) => {
        if (onOpenHistory && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onOpenHistory(project);
        }
      }}
      className={`relative overflow-hidden rounded-3xl glass-embossed noise-overlay card-hover group transition-all ${
        onOpenHistory ? "cursor-pointer" : ""
      } ${isScanning ? "border-glacier/40 shadow-glow-glacier" : "hover:border-glacier/35"}`}
      style={{ minHeight: demo ? 240 : 250 }}
    >
      {/* Animated Dual-Wave Fluid Layer */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 transition-all duration-700 ease-out"
        style={{ height: `${fillPct}%` }}
        aria-hidden="true"
      >
        <svg
          className="absolute -top-5 left-0 w-[200%] h-6 animate-wave-slow"
          viewBox="0 0 1200 60"
          preserveAspectRatio="none"
        >
          <path
            d="M0,30 C150,0 350,60 600,30 C850,0 1050,60 1200,30 L1200,60 L0,60 Z"
            fill={waveColors.back}
          />
        </svg>
        <svg
          className="absolute -top-4 left-0 w-[200%] h-5 animate-wave-fast"
          viewBox="0 0 1200 60"
          preserveAspectRatio="none"
        >
          <path
            d="M0,35 C200,60 400,0 600,30 C800,60 1000,0 1200,35 L1200,60 L0,60 Z"
            fill={waveColors.front}
          />
        </svg>
        <div
          className="absolute inset-0 top-[2px]"
          style={{
            background: `linear-gradient(180deg, ${waveColors.front} 0%, ${waveColors.back} 100%)`,
          }}
        />
      </div>

      {/* Dashed Target Waterline Preview */}
      <div
        className="pointer-events-none absolute inset-x-0 z-10 border-t border-dashed border-ink/35 flex justify-end px-4 transition-all duration-300"
        style={{ bottom: `${targetBottomPct}%` }}
        aria-hidden="true"
      >
        <span className="-mt-2.5 px-2 py-0.5 rounded-full text-[9.5px] font-mono font-bold bg-[var(--bs-surface-elevated)] text-ink-secondary border border-borderline shadow-sm">
          GATE {target}
        </span>
      </div>

      {/* Foreground Content */}
      <div className="relative z-20 p-5 flex flex-col justify-between h-full min-h-[250px] gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 border bg-[var(--bs-glacier-soft)] border-glacier/30 text-glacier">
            <FolderOpen size={17} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="font-display font-bold text-ink text-sm truncate group-hover:text-glacier transition-colors">
                {project.project_name}
              </p>
              {onOpenHistory && (
                <ChevronRight
                  size={13}
                  className="text-ink-muted group-hover:text-glacier group-hover:translate-x-0.5 transition-all flex-shrink-0"
                />
              )}
            </div>
            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
              <span className={`w-1.5 h-1.5 rounded-full ${sm.dot}`} />
              <span className={`text-xs font-semibold ${sm.text}`}>{sm.label}</span>
              {!isScanning && project.latest_scan_id && (
                <span className="text-[11px] font-mono text-ink-muted">
                  · {project.vulnerabilities_count ?? 0} issue{project.vulnerabilities_count === 1 ? "" : "s"}
                </span>
              )}
            </div>
          </div>
        </div>

        {activeProgress ? (
          <div className="rounded-2xl glass-elevated p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <EqualizerBars bars={4} size="sm" tone="glacier" />
              <span className="text-[11px] font-mono font-semibold text-glacier">
                LIVE SCAN
              </span>
            </div>
            <ScanProgressBar
              progress={activeProgress.progress}
              status={activeProgress.status}
              label={activeProgress.stage}
              sublabel={activeProgress.currentFile}
            />
          </div>
        ) : (
          <div className="flex items-end justify-between gap-2">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-ink-muted">
                Security Level
              </p>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className={`font-display text-3xl font-extrabold tabular-nums ${waveColors.accent}`}>
                  {displayScore}
                </span>
                <span className="text-xs font-mono text-ink-muted">/100</span>
              </div>
            </div>
            <div className="text-right">
              {deltaToTarget <= 0 ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-safe/15 text-safe border border-safe/30">
                  PASSES GATE
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-[var(--bs-coral-soft)] text-coral border border-coral/30 tabular-nums">
                  -{deltaToTarget} PTS
                </span>
              )}
            </div>
          </div>
        )}

        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-[11px] font-mono text-ink-muted">
            <span className="inline-flex items-center gap-1">
              <Clock size={10} />
              {project.upload_date ? new Date(project.upload_date).toLocaleDateString() : "Demo"}
            </span>
            {onOpenHistory && (
              <span className="text-ink-secondary group-hover:text-glacier transition-colors font-sans font-semibold">
                History →
              </span>
            )}
          </div>

          {!demo && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onScan?.(project);
                }}
                disabled={starting || isScanning}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold tactile-press border text-white bg-gradient-to-b from-glacier to-glacier-deep border-glacier/40 shadow-[0_6px_16px_rgba(37,99,235,0.28),inset_0_1px_0_rgba(255,255,255,0.32)] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isScanning ? (
                  <>
                    <EqualizerBars bars={3} size="sm" tone="current" />
                    <span className="tabular-nums">{activeProgress?.progress ?? 0}%</span>
                  </>
                ) : starting ? (
                  "Starting…"
                ) : (
                  <>
                    <Play size={11} /> Scan Now
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete?.(project);
                }}
                title="Delete project"
                aria-label="Delete project"
                className="w-9 h-9 rounded-xl border border-coral/30 bg-[var(--bs-coral-soft)] text-coral hover:bg-coral hover:text-white flex items-center justify-center tactile-press"
              >
                <Trash2 size={13} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
