import { Link } from "react-router-dom";
import { ArrowUpRight, ShieldCheck, Github, BookOpen, Lock } from "lucide-react";
import BrandLogo from "./BrandLogo.jsx";

/**
 * Liquid Glass Footer UI (Ref #3)
 * Features translucent glassmorphism, Glacier Blue glowing top rim, subtle hover lift,
 * and responsive layout in both 'full' (Landing) and 'compact' (App Shell) variants.
 */
export default function LiquidGlassFooter({ variant = "full" }) {
  if (variant === "compact") {
    return (
      <footer className="mt-10 mx-4 mb-4 md:mx-6 md:mb-6">
        <div className="liquid-footer rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div
            className="pointer-events-none absolute -top-10 left-1/4 w-56 h-20 rounded-full opacity-25 blur-2xl"
            style={{ background: "radial-gradient(circle, var(--bs-glacier) 0%, transparent 70%)" }}
          />
          <div className="relative flex items-center gap-3">
            <span className="text-xs font-display font-bold text-ink">BugShield-AI</span>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold text-safe bg-safe/10 border border-safe/25">
              <span className="w-1.5 h-1.5 rounded-full bg-safe animate-pulse" />
              Engine Operational
            </span>
          </div>
          <div className="relative flex items-center gap-5 text-xs">
            <Link to="/dashboard" className="liquid-footer-link">Dashboard</Link>
            <Link to="/dashboard/projects" className="liquid-footer-link">Projects</Link>
            <Link to="/dashboard/reports" className="liquid-footer-link">Reports</Link>
            <span className="text-ink-muted font-mono text-[11px] hidden md:inline">
              © {new Date().getFullYear()} BugShield-AI
            </span>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="px-4 pb-8 pt-12 md:px-6">
      <div className="max-w-6xl mx-auto liquid-footer rounded-3xl p-8 md:p-10 noise-overlay">
        {/* Ambient liquid blue glow blooms */}
        <div
          className="pointer-events-none absolute -top-24 left-1/4 w-80 h-44 rounded-full opacity-30 blur-3xl"
          style={{ background: "radial-gradient(circle, var(--bs-glacier) 0%, transparent 70%)" }}
        />
        <div
          className="pointer-events-none absolute -bottom-24 right-1/5 w-72 h-44 rounded-full opacity-20 blur-3xl"
          style={{ background: "radial-gradient(circle, var(--bs-violet) 0%, transparent 70%)" }}
        />

        <div className="relative grid gap-10 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
          {/* Brand */}
          <div className="space-y-4">
            <BrandLogo variant="full" size={40} />
            <p className="text-sm text-ink-muted max-w-xs leading-relaxed">
              Precision AI vulnerability detection, live scan telemetry, and actionable remediation wrapped in a modern security console.
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full glass-panel text-[11px] font-mono text-safe border-safe/25">
              <span className="w-2 h-2 rounded-full bg-safe shadow-[0_0_8px_rgba(16,185,129,0.7)] animate-pulse" />
              AI Scanner Online · 99.9% Uptime
            </div>
          </div>

          {/* Product */}
          <div className="space-y-3">
            <h4 className="text-xs font-mono uppercase tracking-[0.14em] text-ink-secondary font-semibold">
              Platform
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/dashboard" className="liquid-footer-link">Security Dashboard</Link></li>
              <li><Link to="/dashboard/upload" className="liquid-footer-link">Upload &amp; Live Scan</Link></li>
              <li><Link to="/dashboard/projects" className="liquid-footer-link">Fluid Project Cards</Link></li>
              <li><Link to="/dashboard/history" className="liquid-footer-link">Scan History</Link></li>
            </ul>
          </div>

          {/* Capabilities */}
          <div className="space-y-3">
            <h4 className="text-xs font-mono uppercase tracking-[0.14em] text-ink-secondary font-semibold">
              Security Engine
            </h4>
            <ul className="space-y-2.5 text-sm text-ink-muted">
              <li className="flex items-center gap-1.5"><ShieldCheck size={13} className="text-glacier" /> OWASP Top 10 Rules</li>
              <li className="flex items-center gap-1.5"><Lock size={13} className="text-coral" /> Secret &amp; Entropy Scan</li>
              <li className="flex items-center gap-1.5"><BookOpen size={13} className="text-violet" /> AI Remediation Fixes</li>
              <li><Link to="/dashboard/reports" className="liquid-footer-link inline-flex items-center gap-1">PDF / JSON / CSV <ArrowUpRight size={12} /></Link></li>
            </ul>
          </div>

          {/* Account */}
          <div className="space-y-3">
            <h4 className="text-xs font-mono uppercase tracking-[0.14em] text-ink-secondary font-semibold">
              Workspace
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/login" className="liquid-footer-link">Sign In</Link></li>
              <li><Link to="/register" className="liquid-footer-link">Create Account</Link></li>
              <li><Link to="/dashboard/settings" className="liquid-footer-link">Preferences &amp; Gate</Link></li>
              <li>
                <a
                  href="https://github.com"
                  target="_blank"
                  rel="noreferrer"
                  className="liquid-footer-link inline-flex items-center gap-1.5"
                >
                  <Github size={13} /> Source &amp; Docs
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom hairline bar */}
        <div className="relative mt-10 pt-5 border-t border-borderline flex flex-wrap items-center justify-between gap-3 text-xs text-ink-muted">
          <p>© {new Date().getFullYear()} BugShield-AI. Built for modern application security.</p>
          <p className="font-mono text-[11px] text-ink-muted">
            Ink Navy · Pearl White · Electric Coral
          </p>
        </div>
      </div>
    </footer>
  );
}

