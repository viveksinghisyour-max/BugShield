import { EqualizerBars } from "./Loaders.jsx";

/**
 * Animated liquid progress bar for scan operations, paired with EqualizerBars (Ref #2).
 */
export default function ScanProgressBar({
  progress = 0,
  status = "running",
  label = "",
  sublabel = "",
}) {
  const isComplete = status === "completed";
  const isFailed = status === "failed";
  const isActive = !isComplete && !isFailed;
  const clamped = Math.max(0, Math.min(100, Number(progress) || 0));

  const barGradient = isFailed
    ? "from-coral to-high"
    : isComplete
    ? "from-safe to-glacier"
    : "from-glacier-deep via-glacier to-violet";

  return (
    <div className="space-y-2">
      {(label || sublabel) && (
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {isActive && <EqualizerBars bars={3} size="sm" tone="glacier" className="flex-shrink-0" />}
            <div className="min-w-0 flex-1">
              {label && <span className="text-ink font-semibold truncate block">{label}</span>}
              {sublabel && (
                <span className="text-[11px] font-mono text-ink-muted truncate block mt-0.5">
                  {sublabel}
                </span>
              )}
            </div>
          </div>
          <span
            className={`flex-shrink-0 font-mono font-bold tabular-nums ${
              isComplete ? "text-safe" : isFailed ? "text-coral" : "text-glacier"
            }`}
          >
            {isComplete ? "100%" : isFailed ? "FAILED" : `${clamped}%`}
          </span>
        </div>
      )}

      <div className="h-2.5 rounded-full tactile-well overflow-hidden relative">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${barGradient} transition-all duration-300 ease-out relative overflow-hidden ${
            isActive ? "scan-bar" : ""
          }`}
          style={{ width: `${isComplete || isFailed ? 100 : Math.max(clamped, 4)}%` }}
        />
      </div>
    </div>
  );
}
