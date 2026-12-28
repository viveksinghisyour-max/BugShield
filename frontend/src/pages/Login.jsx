import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import BrandLogo from "../components/BrandLogo.jsx";
import ThemeSwitch from "../components/ThemeSwitch.jsx";
import Button from "../components/Button.jsx";

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const emailTrimmed = email.trim();
    if (!emailTrimmed) {
      setError("Please enter your email address.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);
    try {
      await login(emailTrimmed, password);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Failed to sign in. Please verify your credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex relative overflow-hidden">
      <div className="absolute top-5 right-5 z-20">
        <ThemeSwitch compact />
      </div>

      {/* Left Branding Panel */}
      <div className="hidden lg:flex flex-col flex-1 relative overflow-hidden p-12 border-r border-borderline bg-canvas-deep/50">
        <div className="absolute inset-0 bg-grid opacity-55 pointer-events-none" />
        <div
          className="pointer-events-none absolute top-1/4 -left-24 w-96 h-96 rounded-full opacity-25 blur-3xl"
          style={{ background: "radial-gradient(circle, var(--bs-glacier) 0%, transparent 70%)" }}
        />
        <div
          className="pointer-events-none absolute bottom-10 right-10 w-80 h-80 rounded-full opacity-20 blur-3xl"
          style={{ background: "radial-gradient(circle, var(--bs-violet) 0%, transparent 70%)" }}
        />

        <div className="relative z-10">
          <Link to="/" className="inline-block mb-16">
            <BrandLogo variant="full" size={44} />
          </Link>

          <h1 className="font-display text-5xl font-extrabold text-ink leading-[1.1] max-w-lg">
            Security scanning <span className="gradient-text">built for modern</span> builders.
          </h1>
          <p className="mt-6 text-ink-muted max-w-sm leading-relaxed">
            Sign in with JWT-secured credentials to monitor live fluid risk levels, inspect code findings, and apply AI fixes.
          </p>

          <div className="mt-10 space-y-3">
            {[
              { label: "JWT-secured RBAC sessions", dot: "bg-glacier" },
              { label: "Live pixel-intake file scanning", dot: "bg-violet" },
              { label: "Fluid risk cards & gate preview", dot: "bg-sky-300" },
              { label: "PDF, JSON & CSV audit exports", dot: "bg-coral" },
            ].map(({ label, dot }) => (
              <div key={label} className="flex items-center gap-3 text-sm text-ink-secondary">
                <span className={`w-2 h-2 rounded-full ${dot}`} />
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 mt-auto terminal-bg rounded-2xl p-4 max-w-sm">
          <div className="flex gap-1.5 mb-3">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FF5C67]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
          </div>
          <div className="font-mono text-xs space-y-1">
            <div className="flex gap-2"><span className="text-sky-500">›</span><span className="text-slate-400">Verifying HS256 JWT token…</span></div>
            <div className="flex gap-2"><span className="text-sky-500">›</span><span className="text-emerald-400">✓ Workspace signature valid</span></div>
            <div className="flex gap-2"><span className="text-sky-500">›</span><span className="text-sky-300">✓ BugShield-AI Console ready</span></div>
          </div>
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="flex-none w-full lg:w-[500px] flex items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-6 animate-fade-in">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-ink-muted hover:text-ink transition-colors"
          >
            <ArrowLeft size={14} /> Back to home
          </Link>

          <div className="lg:hidden">
            <BrandLogo variant="full" size={38} />
          </div>

          <div className="glass-embossed noise-overlay rounded-3xl p-7 space-y-5">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-ink">Sign In</h2>
              <p className="mt-1.5 text-sm text-ink-muted">
                Enter your credentials to access your security console.
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-[var(--bs-coral-soft)] border border-coral/35 flex items-start gap-2.5 text-xs text-coral">
                <AlertCircle size={15} className="flex-shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-mono font-bold text-ink-muted mb-1.5 uppercase tracking-wider">
                  Email Address
                </label>
                <div className="relative">
                  <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="developer@company.com"
                    autoComplete="email"
                    required
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl tactile-well text-ink placeholder:text-ink-muted/70 text-sm focus:outline-none focus:border-glacier/60"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold text-ink-muted mb-1.5 uppercase tracking-wider">
                  Password
                </label>
                <div className="relative">
                  <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    required
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl tactile-well text-ink placeholder:text-ink-muted/70 text-sm focus:outline-none focus:border-glacier/60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    tabIndex={-1}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full mt-2">
                Sign In <ArrowRight size={15} />
              </Button>
            </form>

            <p className="pt-4 border-t border-borderline text-center text-xs text-ink-muted">
              Don't have an account?{" "}
              <Link to="/register" className="text-glacier hover:underline font-semibold">
                Create one now
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
