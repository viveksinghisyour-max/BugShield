import { Moon, Sun } from "lucide-react";
import { useTheme } from "../context/ThemeContext.jsx";

/**
 * Tactile sliding Light/Dark theme switch (Ref #7).
 * compact: icon-only pill button for collapsed sidebar or navbar.
 */
export default function ThemeSwitch({ compact = false, className = "" }) {
  const { isDark, toggleTheme } = useTheme();

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        title={isDark ? "Switch to Pearl White (Light)" : "Switch to Ink Navy (Dark)"}
        aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
        className={`w-9 h-9 rounded-xl glass-panel tactile-press flex items-center justify-center text-ink-secondary hover:text-glacier hover:border-glacier/40 ${className}`}
      >
        {isDark ? <Sun size={16} /> : <Moon size={16} />}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      role="switch"
      aria-checked={!isDark}
      aria-label="Toggle dark and light theme"
      className={`group flex items-center justify-between gap-2.5 w-full px-2.5 py-2 rounded-xl tactile-well tactile-press ${className}`}
    >
      <span className="flex items-center gap-2 text-xs font-semibold text-ink-secondary">
        {isDark ? (
          <Moon size={14} className="text-violet" />
        ) : (
          <Sun size={14} className="text-amber-500" />
        )}
        <span>{isDark ? "Ink Navy" : "Pearl White"}</span>
      </span>
      <span
        className={`relative w-10 h-5 rounded-full transition-colors duration-200 border ${
          isDark
            ? "bg-violet/25 border-violet/40"
            : "bg-glacier/25 border-glacier/40"
        }`}
      >
        <span
          className={`absolute top-[2px] w-3.5 h-3.5 rounded-full shadow-md transition-transform duration-200 flex items-center justify-center ${
            isDark
              ? "translate-x-[2px] bg-glacier"
              : "translate-x-[22px] bg-amber-400"
          }`}
        />
      </span>
    </button>
  );
}

