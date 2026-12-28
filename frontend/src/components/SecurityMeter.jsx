import { useEffect, useId, useState } from "react";

/**
 * Tactile circular SVG security score gauge inside a recessed dial well.
 */
export default function SecurityMeter({ score = 0, size = 152, animate = true }) {
  const [displayed, setDisplayed] = useState(animate ? 0 : score);
  const uid = useId().replace(/:/g, "");
  const gradId = `bs-meter-${uid}`;
  const radius = (size - 28) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(100, displayed)) / 100;
  const offset = circumference * (1 - pct);

  const tone =
    displayed >= 70
      ? { color: "var(--bs-safe)", start: "#38BDF8", end: "#10B981", label: "SECURE", glow: "rgba(16,185,129,0.34)" }
      : displayed >= 40
      ? { color: "var(--bs-warn)", start: "#FBBF24", end: "#FB923C", label: "AT RISK", glow: "rgba(245,158,11,0.34)" }
      : { color: "var(--bs-coral)", start: "#FF7B84", end: "#E13C4B", label: "CRITICAL", glow: "var(--bs-coral-glow)" };

  useEffect(() => {
    if (!animate) {
      setDisplayed(score);
      return;
    }
    const duration = 900;
    const startTime = performance.now();
    let raf;
    const tick = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayed(Math.round(eased * score));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [score, animate]);

  return (
    <div className="flex flex-col items-center gap-2.5">
      <div
        className="relative flex items-center justify-center rounded-full tactile-well"
        style={{ width: size, height: size }}
      >
        <svg
          width={size}
          height={size}
          className="-rotate-90"
          style={{ filter: `drop-shadow(0 0 10px ${tone.glow})` }}
        >
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={tone.start} />
              <stop offset="100%" stopColor={tone.end} />
            </linearGradient>
          </defs>
          {/* Background track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--bs-border-strong)"
            strokeWidth={9}
            strokeOpacity={0.55}
          />
          {/* Segmented score arc */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth={9}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: "stroke-dashoffset 60ms linear" }}
          />
        </svg>

        <div className="absolute flex flex-col items-center">
          <span
            className="font-mono font-bold leading-none tabular-nums"
            style={{ fontSize: size * 0.24, color: tone.color }}
          >
            {displayed}
          </span>
          <span className="text-[9.5px] font-mono font-bold text-ink-muted tracking-[0.14em] mt-1">
            / 100
          </span>
        </div>
      </div>

      <span
        className="text-[10px] font-mono font-bold tracking-[0.16em] px-3 py-1 rounded-full border"
        style={{
          color: tone.color,
          borderColor: tone.color,
          background: "var(--bs-surface-elevated)",
        }}
      >
        {tone.label}
      </span>
    </div>
  );
}
