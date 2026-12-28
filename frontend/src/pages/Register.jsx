import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import BrandLogo from "../components/BrandLogo.jsx";
import ThemeSwitch from "../components/ThemeSwitch.jsx";
import Button from "../components/Button.jsx";

function getStrength(pw) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { pct: 25, label: "Weak", color: "bg-coral" };
  if (score === 2) return { pct: 50, label: "Fair", color: "bg-warn" };
  if (score === 3) return { pct: 75, label: "Strong", color: "bg-glacier" };
  return { pct: 100, label: "Excellent", color: "bg-safe" };
}

export default function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const strength = getStrength(password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const nameTrimmed = name.trim();
    if (!/^[a-zA-Z\s]{2,50}$/.test(nameTrimmed)) {
      setError("Name must be 2-50 characters and contain only letters and spaces.");
      return;
    }

    const emailTrimmed = email.trim();
    if (!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(emailTrimmed)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await register(nameTrimmed, emailTrimmed, password);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Registration failed. Please try again.");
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
          style={{ background: "radial-gradient(circle, var(--bs-violet) 0%, transparent 70%)" }}
        />
        <div
          className="pointer-events-none absolute bottom-10 right-10 w-80 h-80 rounded-full opacity-20 blur-3xl"
          style={{ background: "radial-gradient(circle, var(--bs-glacier) 0%, transparent 70%)" }}
        />

        <div className="relative z-10">
          <Link to="/" className="inline-block mb-16">
            <BrandLogo variant="full" size={44} />
          </Link>

          <h1 className="font-display text-5xl font-extrabold text-ink leading-[1.1] max-w-lg">
            Create your account <span className="gradient-text">and secure your code</span> in seconds.
          </h1>
          <p className="mt-6 text-ink-muted max-w-sm leading-relaxed">
            Build inside a calm, dual-theme cybersecurity console powered by live static analysis and AI remediation.
          </p>

          <div className="mt-10 space-y-3">
            {[
              { label: "Role-based developer workspace", dot: "bg-glacier" },
              { label: "Deep OWASP & secret scanning", dot: "bg-coral" },
              { label: "Interactive BugShield-AI assistant", dot: "bg-violet" },
              { label: "Instant PDF, JSON & CSV exports", dot: "bg-safe" },
            ].map(({ label, dot }) => (
              <div key={label} className="flex items-center gap-3 text-sm text-ink-secondary">
                <span className={`w-2 h-2 rounded-full ${dot}`} />
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 mt-auto glass-panel rounded-2xl p-4 max-w-sm flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[var(--bs-glacier-soft)] border border-glacier/30 flex items-center justify-center text-glacier flex-shrink-0">
            <Lock size={15} />
          </div>
          <div>
            <p className="text-xs font-bold text-ink">Standard Secure Auth</p>
            <p className="text-[11px] text-ink-muted mt-0.5">
              Passwords hashed with bcrypt + HS256 JWT sessions.
            </p>
          </div>
        </div>
      </div>

      {/* Right Register Form */}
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
              <h2 className="font-display text-2xl font-extrabold text-ink">Create Account</h2>
              <p className="mt-1.5 text-sm text-ink-muted">
                Get started with BugShield-AI vulnerability detection.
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
                  Full Name
                </label>
                <div className="relative">
                  <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Morgan"
                    autoComplete="name"
                    required
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl tactile-well text-ink placeholder:text-ink-muted/70 text-sm focus:outline-none focus:border-glacier/60"
                  />
                </div>
              </div>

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
                    placeholder="alex@company.com"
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
                    placeholder="At least 8 characters"
                    autoComplete="new-password"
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
                {password && (
                  <div className="mt-2 space-y-1">
                    <div className="h-1.5 rounded-full tactile-well overflow-hidden">
                      <div
                        className={`h-full rounded-full ${strength.color} transition-all duration-300`}
                        style={{ width: `${strength.pct}%` }}
                      />
                    </div>
                    <p className="text-[10px] font-mono text-ink-muted">
                      Strength: <span className="text-ink-secondary font-semibold">{strength.label}</span>
                    </p>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold text-ink-muted mb-1.5 uppercase tracking-wider">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat your password"
                    autoComplete="new-password"
                    required
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl tactile-well text-ink placeholder:text-ink-muted/70 text-sm focus:outline-none focus:border-glacier/60"
                  />
                </div>
              </div>

              <Button type="submit" variant="coral" size="lg" loading={loading} className="w-full mt-2">
                Create Account <ArrowRight size={15} />
              </Button>
            </form>

            <p className="pt-4 border-t border-borderline text-center text-xs text-ink-muted">
              Already have an account?{" "}
              <Link to="/login" className="text-glacier hover:underline font-semibold">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
