import { Link } from "react-router-dom";
import {
  Zap,
  Eye,
  FileText,
  GitBranch,
  Lock,
  ArrowRight,
  ChevronRight,
  Star,
  Droplets,
} from "lucide-react";
import BrandLogo from "../components/BrandLogo.jsx";
import ThemeSwitch from "../components/ThemeSwitch.jsx";
import LiquidGlassFooter from "../components/LiquidGlassFooter.jsx";
import Button from "../components/Button.jsx";

const FEATURES = [
  {
    icon: Zap,
    title: "Real-Time AI Scan",
    desc: "Stream live file-by-file progress and detect OWASP Top 10 flaws across Python, JS, TS, Java, and manifests.",
    accent: "bg-[var(--bs-glacier-soft)] border-glacier/30 text-glacier",
  },
  {
    icon: Droplets,
    title: "Fluid Risk Cards",
    desc: "See project health as living liquid levels and preview your target security gate with a dashed waterline.",
    accent: "bg-sky-300/15 border-sky-300/35 text-sky-300",
  },
  {
    icon: Eye,
    title: "Code Preview + Copy Fix",
    desc: "Inspect exact vulnerable lines alongside AI-generated remediation guidance and one-click secure code copies.",
    accent: "bg-[var(--bs-violet-soft)] border-violet/30 text-violet",
  },
  {
    icon: Lock,
    title: "Secret & Entropy Scan",
    desc: "Automatically uncover leaked API keys, tokens, hardcoded passwords, and high-entropy credentials.",
    accent: "bg-[var(--bs-coral-soft)] border-coral/35 text-coral",
  },
  {
    icon: GitBranch,
    title: "Dependency Intelligence",
    desc: "Audit requirements.txt, package.json, and pom.xml manifests for vulnerable supply-chain packages.",
    accent: "bg-safe/15 border-safe/30 text-safe",
  },
  {
    icon: FileText,
    title: "Executive Export Reports",
    desc: "Generate clean PDF, JSON, and CSV audit reports ready for team reviews, CI/CD, and stakeholders.",
    accent: "bg-warn/15 border-warn/30 text-warn",
  },
];

const STEPS = [
  { step: "01", title: "Stream Your Code", desc: "Drag a ZIP or source file into the pixel-intake dropzone." },
  { step: "02", title: "Live AI Inspection", desc: "Watch equalizer telemetry as static + AI rules scan every file." },
  { step: "03", title: "Fix & Export", desc: "Apply secure AI patches and download audit-ready reports." },
];

const TESTIMONIALS = [
  {
    name: "Rahul Sharma",
    role: "Full Stack Engineer",
    quote: "BugShield-AI caught a SQL injection buried in an old route. The AI fix snippet dropped right in.",
    avatar: "RS",
  },
  {
    name: "Priya Mehta",
    role: "Security Researcher",
    quote: "The fluid project cards and dashed gate line make triaging five repositories genuinely effortless.",
    avatar: "PM",
  },
  {
    name: "Aditya Nair",
    role: "Engineering Lead",
    quote: "Clean executive reports, instant dark/light readability, and real-time scan progress our whole team trusts.",
    avatar: "AN",
  },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-canvas text-ink overflow-x-hidden">
      {/* Floating Liquid Glass Navbar */}
      <header className="fixed top-4 inset-x-4 z-50">
        <div className="max-w-6xl mx-auto glass-elevated rounded-2xl px-4 py-2.5 flex items-center justify-between gap-3">
          <Link to="/" className="flex-shrink-0">
            <BrandLogo variant="full" size={34} />
          </Link>

          <div className="flex items-center gap-2.5">
            <ThemeSwitch compact />
            <Link
              to="/login"
              className="hidden sm:inline-flex items-center px-3.5 py-2 rounded-xl text-sm font-semibold text-ink-secondary hover:text-ink hover:bg-[var(--bs-surface-hover)] transition-colors"
            >
              Sign In
            </Link>
            <Link to="/register">
              <Button variant="primary" size="sm">
                Get Started <ChevronRight size={14} />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 px-5 overflow-hidden">
        <div className="absolute inset-0 bg-grid opacity-55 pointer-events-none" />
        <div
          className="pointer-events-none absolute top-10 left-1/4 w-[520px] h-[360px] rounded-full blur-3xl opacity-25"
          style={{ background: "radial-gradient(circle, var(--bs-glacier) 0%, transparent 70%)" }}
        />
        <div
          className="pointer-events-none absolute top-28 right-1/6 w-[420px] h-[320px] rounded-full blur-3xl opacity-20"
          style={{ background: "radial-gradient(circle, var(--bs-violet) 0%, transparent 70%)" }}
        />

        <div className="relative max-w-4xl mx-auto text-center">
          <div className="flex flex-col items-center space-y-6 animate-fade-in">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-panel text-xs font-mono text-glacier">
              <span className="w-1.5 h-1.5 rounded-full bg-coral animate-pulse" />
              AI-Powered Code Security Console
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.08] tracking-tight text-ink">
              Detect bugs early.{" "}
              <span className="gradient-text">Ship fearless code</span>{" "}
              with BugShield-AI.
            </h1>

            <p className="text-base sm:text-lg text-ink-muted max-w-2xl leading-relaxed">
              Scan repositories in real time with streaming telemetry, visualize risk with living fluid cards, and patch faster with AI guidance.
            </p>

            <div className="flex flex-wrap justify-center gap-3 pt-1">
              <Link to="/register">
                <Button variant="coral" size="lg">
                  <Zap size={16} /> Start Free Scan
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="glass" size="lg">
                  Open Console <ArrowRight size={15} />
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-8 max-w-md w-full pt-6 border-t border-borderline">
              {[
                { value: "50+", label: "Security Rules" },
                { value: "<2s", label: "Live Telemetry" },
                { value: "3x", label: "Export Formats" },
              ].map(({ value, label }) => (
                <div key={label}>
                  <p className="font-display text-2xl font-extrabold gradient-text-glacier tabular-nums">
                    {value}
                  </p>
                  <p className="text-xs text-ink-muted mt-0.5">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Bento Grid */}
      <section className="px-5 py-20">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-xs font-mono font-bold uppercase tracking-[0.18em] text-glacier mb-2">
              Capabilities
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-ink">
              Engineered for calm, decisive security
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, desc, accent }) => (
              <div key={title} className="glass-embossed noise-overlay rounded-3xl p-6 card-hover hover:border-glacier/35">
                <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center mb-5 ${accent}`}>
                  <Icon size={20} />
                </div>
                <h3 className="font-display font-bold text-ink text-base">{title}</h3>
                <p className="mt-2 text-sm text-ink-muted leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Terminal Demo */}
      <section className="px-5 py-10">
        <div className="max-w-3xl mx-auto terminal-bg rounded-3xl overflow-hidden shadow-glow-glacier">
          <div className="flex items-center gap-2 px-4 py-3 border-b border-white/10 bg-black/25">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FF5C67]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
            <span className="ml-2 text-xs text-slate-400 font-mono">bugshield-ai — live scan demo</span>
          </div>
          <div className="p-6 font-mono text-xs sm:text-sm space-y-2">
            {[
              { t: "Initializing BugShield-AI scanner…", c: "text-slate-400" },
              { t: "Streaming 14 files via pixel intake…", c: "text-sky-300" },
              { t: "⚠ SQL Injection detected at auth.py:42 [CRITICAL]", c: "text-[#FF5C67]" },
              { t: "⚠ Hardcoded API key found in config.py:12 [HIGH]", c: "text-orange-400" },
              { t: "⚡ Generating AI remediation patches…", c: "text-violet-300" },
              { t: "✓ Scan complete · Score: 74/100 · Report exported", c: "text-emerald-400" },
            ].map((l, i) => (
              <div key={i} className="flex gap-3">
                <span className="text-sky-500 select-none">›</span>
                <span className={l.c}>{l.t}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Workflow */}
      <section className="px-5 py-20">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-xs font-mono font-bold uppercase tracking-[0.18em] text-coral mb-2">
              Workflow
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-ink">
              Three steps to verified code
            </h2>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {STEPS.map(({ step, title, desc }) => (
              <div key={step} className="glass-embossed noise-overlay rounded-3xl p-6 text-center card-hover">
                <span className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-[var(--bs-glacier-soft)] border border-glacier/30 font-mono text-sm font-bold text-glacier mb-4">
                  {step}
                </span>
                <h3 className="font-display text-lg font-bold text-ink">{title}</h3>
                <p className="mt-2 text-sm text-ink-muted leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="px-5 py-14">
        <div className="max-w-5xl mx-auto grid gap-5 md:grid-cols-3">
          {TESTIMONIALS.map(({ name, role, quote, avatar }) => (
            <div key={name} className="glass-panel rounded-3xl p-6 card-hover">
              <div className="flex gap-1 mb-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} size={12} className="text-warn fill-warn" />
                ))}
              </div>
              <p className="text-sm text-ink-secondary leading-relaxed">“{quote}”</p>
              <div className="mt-5 flex items-center gap-3">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-black text-white"
                  style={{ background: "linear-gradient(135deg, var(--bs-glacier-deep), var(--bs-violet))" }}
                >
                  {avatar}
                </div>
                <div>
                  <p className="text-sm font-bold text-ink">{name}</p>
                  <p className="text-xs text-ink-muted">{role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="px-5 py-14">
        <div className="max-w-3xl mx-auto text-center glass-elevated noise-overlay rounded-3xl p-10 sm:p-12 relative overflow-hidden">
          <div
            className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 w-80 h-32 rounded-full opacity-25 blur-3xl"
            style={{ background: "radial-gradient(circle, var(--bs-glacier) 0%, transparent 70%)" }}
          />
          <div className="relative space-y-5">
            <div className="flex justify-center">
              <BrandLogo variant="compact" size={54} animated />
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-ink">
              Ready to harden your next release?
            </h2>
            <p className="text-ink-muted max-w-md mx-auto text-sm sm:text-base">
              Spin up BugShield-AI in seconds with JWT-secured workspaces and instant AI fixes.
            </p>
            <div className="flex justify-center gap-3 flex-wrap pt-1">
              <Link to="/register">
                <Button variant="coral" size="lg">
                  <Zap size={16} /> Create Free Account
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="glass" size="lg">
                  Sign In <ArrowRight size={15} />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Full Liquid Glass Footer (Ref #3) */}
      <LiquidGlassFooter variant="full" />
    </div>
  );
}
