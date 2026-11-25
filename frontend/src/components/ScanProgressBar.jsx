/**
 * Animated gradient progress bar for scan operations.
 * progress: 0–100
 * status: 'queued' | 'running' | 'completed' | 'failed'
 */
export default function ScanProgressBar({
  progress = 0,
  status = "running",
  label = "",
  sublabel = "",
}) {
  const isComplete = status === "completed";
  const isFailed = status === "failed";
  const clamped = Math.max(0, Math.min(100, Number(progress) || 0));

  const barColor = isFailed
    ? "from-red-600 to-red-400"
    : isComplete
    ? "from-green-600 to-emerald-400"
    : "from-blue-600 via-cyan-400 to-blue-600";

  return (
    <div className="space-y-1.5">
      {(label || sublabel) && (
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="min-w-0 flex-1">
            {label && <span className="text-slate-300 font-semibold truncate block">{label}</span>}
            {sublabel && (
              <span className="text-[11px] font-mono text-slate-500 truncate block mt-0.5">
                {sublabel}
              </span>
            )}
          </div>
          <span
            className={`flex-shrink-0 font-bold tabular-nums ${
              isComplete
                ? "text-green-400"
                : isFailed
                ? "text-red-400"
                : "text-blue-400"
            }`}
          >
            {isComplete ? "100% · Complete" : isFailed ? "Failed" : `${clamped}%`}
          </span>
        </div>
      )}
      <div className="h-2 rounded-full bg-white/5 overflow-hidden relative">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${barColor} transition-all duration-300 ease-out relative overflow-hidden ${
            !isComplete && !isFailed ? "scan-bar" : ""
          }`}
          style={{
            width: `${isComplete || isFailed ? 100 : Math.max(clamped, 3)}%`,
            backgroundSize: "200% 100%",
            animation:
              !isComplete && !isFailed && clamped > 0 && clamped < 100
                ? "shimmer 1.8s linear infinite"
                : undefined,
          }}
        />
      </div>
    </div>
  );
}
