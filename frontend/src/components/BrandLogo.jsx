import { useId } from "react";

/**
 * Custom geometric BrandLogo for BugShield-AI.
 * variants: 'full' | 'compact'
 * animated: adds subtle orbital AI ring pulse while scanning/loading
 */
export default function BrandLogo({ variant = "full", size = 38, animated = false, className = "" }) {
  const uid = useId().replace(/:/g, "");
  const edgeId = `bs-edge-${uid}`;
  const coreId = `bs-core-${uid}`;
  const fillId = `bs-fill-${uid}`;

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <div
        className="relative flex-shrink-0 flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        {animated && (
          <span
            className="absolute inset-[-3px] rounded-2xl border border-glacier/50 animate-ping opacity-40"
            style={{ animationDuration: "2.2s" }}
          />
        )}
        <svg
          width={size}
          height={size}
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
          className="drop-shadow-[0_4px_14px_rgba(56,189,248,0.28)]"
        >
          <defs>
            <linearGradient id={edgeId} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="55%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#7C3AED" />
            </linearGradient>
            <linearGradient id={coreId} x1="22" y1="18" x2="42" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FF7B84" />
              <stop offset="100%" stopColor="#FF5C67" />
            </linearGradient>
            <linearGradient id={fillId} x1="12" y1="8" x2="52" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#132245" />
              <stop offset="100%" stopColor="#091124" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" rx="18" fill={`url(#${fillId})`} />
          <path
            d="M32 7.5L51 15V30.5C51 42.5 42.9 51.4 32 56.8C21.1 51.4 13 42.5 13 30.5V15L32 7.5Z"
            fill="#0A1228"
            stroke={`url(#${edgeId})`}
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path
            d="M32 13L45.5 18.4V30.2C45.5 39 39.7 45.6 32 49.9V13Z"
            fill="#38BDF8"
            fillOpacity="0.11"
          />
          <path
            d="M32 20L34.9 27.9L42.8 30.8L34.9 33.7L32 41.6L29.1 33.7L21.2 30.8L29.1 27.9L32 20Z"
            fill={`url(#${coreId})`}
          />
          <circle cx="32" cy="30.8" r="2.2" fill="#F1F5F9" />
        </svg>
      </div>

      {variant === "full" && (
        <div className="flex flex-col leading-none min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-display font-extrabold tracking-tight text-[15px] text-ink">
              BugShield
            </span>
            <span
              className="px-1.5 py-0.5 rounded-md text-[9px] font-mono font-bold tracking-wider text-white"
              style={{
                background: "linear-gradient(125deg, var(--bs-coral) 0%, var(--bs-violet) 100%)",
              }}
            >
              AI
            </span>
          </div>
          <span className="text-[9.5px] font-mono uppercase tracking-[0.14em] text-ink-muted mt-1">
            Security Console
          </span>
        </div>
      )}
    </div>
  );
}

