const STYLES = {
  CRITICAL: "bg-[var(--bs-coral-soft)] text-coral border-coral/40 shadow-[0_0_12px_var(--bs-coral-glow)]",
  HIGH: "bg-high/15 text-high border-high/35",
  MEDIUM: "bg-warn/15 text-warn border-warn/35",
  LOW: "bg-safe/15 text-safe border-safe/30",
};

const DOTS = {
  CRITICAL: "bg-coral",
  HIGH: "bg-high",
  MEDIUM: "bg-warn",
  LOW: "bg-safe",
};

export default function SeverityBadge({ severity }) {
  const sev = (severity || "LOW").toUpperCase();
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10.5px] font-mono font-bold border tracking-wider ${
        STYLES[sev] || STYLES.LOW
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${DOTS[sev] || DOTS.LOW}`} />
      {sev}
    </span>
  );
}
