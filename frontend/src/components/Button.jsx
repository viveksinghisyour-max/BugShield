import { BouncingDots } from "./Loaders.jsx";

const VARIANTS = {
  primary:
    "text-white bg-gradient-to-b from-glacier to-glacier-deep border border-glacier/40 shadow-[0_8px_22px_rgba(37,99,235,0.34),inset_0_1px_0_rgba(255,255,255,0.38)] hover:brightness-110",
  coral:
    "text-white bg-gradient-to-b from-[#FF7079] to-coral border border-coral/40 shadow-[0_8px_22px_var(--bs-coral-glow),inset_0_1px_0_rgba(255,255,255,0.35)] hover:brightness-110",
  glass:
    "text-ink glass-panel hover:border-glacier/40 hover:bg-[var(--bs-surface-hover)]",
  tactile:
    "text-ink glass-embossed noise-overlay hover:border-glacier/35",
  danger:
    "text-coral bg-[var(--bs-coral-soft)] border border-coral/30 hover:bg-coral hover:text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]",
  safe:
    "text-white bg-gradient-to-b from-emerald-500 to-emerald-600 border border-emerald-400/40 shadow-[0_8px_20px_rgba(16,185,129,0.28),inset_0_1px_0_rgba(255,255,255,0.3)] hover:brightness-110",
  ghost:
    "text-ink-muted hover:text-ink hover:bg-[var(--bs-surface-hover)] border border-transparent",
};

const SIZES = {
  sm: "px-3 py-1.5 text-xs rounded-xl gap-1.5",
  md: "px-4 py-2.5 text-sm rounded-xl gap-2",
  lg: "px-6 py-3.5 text-sm rounded-2xl gap-2",
  icon: "w-9 h-9 p-0 rounded-xl",
};

/**
 * Tactile embossed Button primitive for BugShield-AI.
 */
export default function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  className = "",
  children,
  type = "button",
  ...props
}) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center font-semibold tactile-press focus:outline-none focus-visible:ring-2 focus-visible:ring-glacier/60 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading ? (
        <BouncingDots
          size="sm"
          tone={variant === "glass" || variant === "tactile" || variant === "ghost" ? "glacier" : "white"}
        />
      ) : (
        children
      )}
    </button>
  );
}

