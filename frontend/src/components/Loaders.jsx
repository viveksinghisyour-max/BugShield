import BrandLogo from "./BrandLogo.jsx";

const DOT_TONES = {
  glacier: "bg-glacier",
  coral: "bg-coral",
  violet: "bg-violet",
  safe: "bg-safe",
  white: "bg-white",
  current: "bg-current",
};

/**
 * Bouncing Dots loader (Ref #2) — ideal for buttons, auth submits, inline loads, and AI thinking.
 */
export function BouncingDots({ size = "md", tone = "glacier", label = "", className = "" }) {
  const dotSize = size === "sm" ? "w-1.5 h-1.5" : size === "lg" ? "w-2.5 h-2.5" : "w-2 h-2";
  const gap = size === "sm" ? "gap-1" : "gap-1.5";
  const colorClass = DOT_TONES[tone] || DOT_TONES.glacier;

  return (
    <span className={`inline-flex items-center gap-2 ${className}`} role="status" aria-live="polite">
      <span className={`inline-flex items-center ${gap}`}>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={`${dotSize} ${colorClass} rounded-full bs-bounce-dot`}
            style={{ animationDelay: `${i * 0.16}s` }}
          />
        ))}
      </span>
      {label && <span className="text-xs font-medium text-ink-muted">{label}</span>}
    </span>
  );
}

const BAR_TONES = {
  glacier: "bg-gradient-to-t from-glacier-deep via-glacier to-white/90",
  coral: "bg-gradient-to-t from-coral via-coral to-white/80",
  violet: "bg-gradient-to-t from-violet via-glacier to-white/80",
  safe: "bg-gradient-to-t from-safe to-emerald-200",
  current: "bg-current",
};

/**
 * Equalizer Bars loader (Ref #2) — ideal for scanning telemetry, dashboards, exports, and terminals.
 */
export function EqualizerBars({ bars = 5, size = "md", tone = "glacier", label = "", className = "" }) {
  const height = size === "sm" ? "h-3.5" : size === "lg" ? "h-8" : "h-5";
  const width = size === "sm" ? "w-[3px]" : size === "lg" ? "w-[4.5px]" : "w-[3.5px]";
  const colorClass = BAR_TONES[tone] || BAR_TONES.glacier;
  const delays = [0, 0.18, 0.34, 0.12, 0.28, 0.42, 0.22];

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`} role="status" aria-live="polite">
      <span className={`inline-flex items-end gap-[3px] ${height}`}>
        {Array.from({ length: bars }).map((_, i) => (
          <span
            key={i}
            className={`${width} ${height} ${colorClass} rounded-full bs-eq-bar`}
            style={{
              animationDelay: `${delays[i % delays.length]}s`,
              animationDuration: `${0.75 + (i % 3) * 0.16}s`,
            }}
          />
        ))}
      </span>
      {label && <span className="text-xs font-medium text-ink-muted">{label}</span>}
    </span>
  );
}

/**
 * Full-screen or section-level branded loader combining BrandLogo + EqualizerBars + BouncingDots.
 */
export function PageLoader({ message = "Initializing BugShield-AI", fullScreen = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-5 ${
        fullScreen ? "min-h-screen bg-canvas" : "min-h-[280px] w-full"
      }`}
    >
      <BrandLogo variant="compact" size={56} animated />
      <EqualizerBars bars={5} size="md" tone="glacier" />
      <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-ink-muted">
        <span>{message}</span>
        <BouncingDots size="sm" tone="coral" />
      </div>
    </div>
  );
}

