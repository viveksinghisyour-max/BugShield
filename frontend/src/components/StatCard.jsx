import { useEffect, useState } from "react";

const TONES = {
  glacier: {
    bar: "from-glacier-deep via-glacier to-violet",
    iconBg: "bg-[var(--bs-glacier-soft)] border-glacier/30 text-glacier",
    accentText: "text-glacier",
    ring: "hover:border-glacier/40",
  },
  blue: {
    bar: "from-glacier-deep via-glacier to-violet",
    iconBg: "bg-[var(--bs-glacier-soft)] border-glacier/30 text-glacier",
    accentText: "text-glacier",
    ring: "hover:border-glacier/40",
  },
  green: {
    bar: "from-safe to-glacier",
    iconBg: "bg-safe/15 border-safe/30 text-safe",
    accentText: "text-safe",
    ring: "hover:border-safe/40",
  },
  amber: {
    bar: "from-warn to-high",
    iconBg: "bg-warn/15 border-warn/30 text-warn",
    accentText: "text-warn",
    ring: "hover:border-warn/40",
  },
  red: {
    bar: "from-coral to-high",
    iconBg: "bg-[var(--bs-coral-soft)] border-coral/35 text-coral",
    accentText: "text-coral",
    ring: "hover:border-coral/50",
  },
};

/**
 * Embossed Glass KPI Stat Card (Glassy Dashboard V43 + Skeuomorphic bevels).
 */
export default function StatCard({ label, value, tone = "glacier", icon: Icon, suffix = "", trend = null }) {
  const [displayed, setDisplayed] = useState(0);
  const numericValue = parseFloat(String(value).replace(/[^0-9.]/g, "")) || 0;

  useEffect(() => {
    if (numericValue <= 0) {
      setDisplayed(0);
      return;
    }
    const duration = 700;
    const startTime = performance.now();
    let raf;
    const tick = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayed(Math.round(eased * numericValue));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [numericValue]);

  const t = TONES[tone] || TONES.glacier;
  const isCriticalPulse = tone === "red" && numericValue > 0;

  return (
    <div
      className={`relative overflow-hidden rounded-3xl glass-embossed noise-overlay p-5 card-hover ${t.ring} ${
        isCriticalPulse ? "border-coral/40 animate-pulse-coral" : ""
      }`}
    >
      {/* Top gradient hairline accent */}
      <span
        aria-hidden="true"
        className={`absolute top-0 inset-x-5 h-[2px] rounded-b-full bg-gradient-to-r ${t.bar} opacity-75`}
      />

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-mono font-semibold text-ink-muted uppercase tracking-[0.12em] truncate">
            {label}
          </p>
          <p className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink tabular-nums">
            {displayed}
            {suffix}
          </p>
          {trend !== null && (
            <p className={`mt-1.5 text-xs font-mono font-semibold ${trend >= 0 ? "text-safe" : "text-coral"}`}>
              {trend >= 0 ? "↑" : "↓"} {Math.abs(trend)}% vs last week
            </p>
          )}
        </div>
        {Icon && (
          <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center flex-shrink-0 ${t.iconBg}`}>
            <Icon size={19} />
          </div>
        )}
      </div>
    </div>
  );
}
