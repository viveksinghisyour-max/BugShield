import { useEffect, useState } from "react";
import { Mail, Shield, User, Calendar, Scan, Bell, Palette } from "lucide-react";
import { api, getUser } from "../api/client.js";
import SecurityMeter from "../components/SecurityMeter.jsx";
import RotaryDial from "../components/RotaryDial.jsx";
import ThemeSwitch from "../components/ThemeSwitch.jsx";
import { usePreferences } from "../context/PreferencesContext.jsx";

export default function Settings() {
  const user = getUser();
  const { targetScore, setTargetScore, prefs, togglePref } = usePreferences();
  const [liveScore, setLiveScore] = useState(null);

  useEffect(() => {
    api("/dashboard")
      .then((res) => setLiveScore(res?.cards?.security_score ?? 100))
      .catch(() => setLiveScore(100));
  }, []);

  const initials = user?.name
    ? user.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()
    : "BS";

  const joinedLabel = user?.created_at
    ? new Date(user.created_at).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Active Member";

  const PREFERENCES = [
    {
      id: "criticalAlerts",
      label: "Critical Vulnerability Alerts",
      desc: "Notify immediately when Electric Coral critical issues appear",
      icon: Bell,
      active: prefs.criticalAlerts,
    },
    {
      id: "scanNotifications",
      label: "Scan Completion Notifications",
      desc: "Display toast alerts when live background scans finish",
      icon: Scan,
      active: prefs.scanNotifications,
    },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">
          Settings
        </h1>
        <p className="text-sm text-ink-muted mt-0.5">
          Manage your BugShield-AI profile, theme, and target security gate
        </p>
      </div>

      {/* Profile Hero Card */}
      <div className="glass-embossed noise-overlay rounded-3xl p-6">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
          <div className="relative">
            <div
              className="w-20 h-20 rounded-2xl flex items-center justify-center text-2xl font-black text-white shadow-glow-violet"
              style={{ background: "linear-gradient(135deg, var(--bs-glacier-deep), var(--bs-violet))" }}
            >
              {initials}
            </div>
            <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-safe border-2 border-canvas" />
          </div>

          <div className="flex-1 min-w-0 text-center sm:text-left">
            <h2 className="font-display text-xl font-extrabold text-ink truncate">
              {user?.name || "User"}
            </h2>
            <p className="text-sm text-ink-muted mt-0.5 truncate">{user?.email}</p>
            <div className="mt-3 flex items-center justify-center sm:justify-start gap-2 flex-wrap">
              <span className="px-2.5 py-1 rounded-full bg-[var(--bs-glacier-soft)] text-glacier text-[11px] font-mono font-bold uppercase border border-glacier/30">
                {user?.role || "developer"}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-safe/15 text-safe text-[11px] font-mono font-bold uppercase border border-safe/30">
                Active Session
              </span>
            </div>
          </div>

          <SecurityMeter score={liveScore ?? 0} size={108} animate />
        </div>
      </div>

      {/* Account Details */}
      <div className="glass-embossed noise-overlay rounded-3xl p-6">
        <h3 className="font-display text-sm font-bold text-ink mb-4">Account Details</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            { label: "Full Name", value: user?.name || "-", icon: User },
            { label: "Email Address", value: user?.email || "-", icon: Mail },
            { label: "Workspace Role", value: user?.role || "developer", icon: Shield },
            { label: "Member Since", value: joinedLabel, icon: Calendar },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="flex items-center gap-3 p-4 rounded-2xl glass-panel">
              <div className="w-9 h-9 rounded-xl bg-[var(--bs-glacier-soft)] border border-glacier/25 flex items-center justify-center flex-shrink-0 text-glacier">
                <Icon size={15} />
              </div>
              <div className="min-w-0">
                <p className="text-[10.5px] font-mono uppercase tracking-wider text-ink-muted">{label}</p>
                <p className="text-sm font-semibold text-ink mt-0.5 truncate capitalize">{value}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Theme & Tactile Target Gate */}
      <div className="grid gap-5 md:grid-cols-2">
        <div className="glass-embossed noise-overlay rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Palette size={16} className="text-violet" />
            <h3 className="font-display text-sm font-bold text-ink">Appearance Theme</h3>
          </div>
          <p className="text-xs text-ink-muted leading-relaxed">
            Switch instantaneously between <span className="text-ink font-semibold">Ink Navy</span> (dark default) and <span className="text-ink font-semibold">Pearl White</span> (light).
          </p>
          <ThemeSwitch />
        </div>

        <div className="glass-embossed noise-overlay rounded-3xl p-6 flex flex-col items-center justify-center gap-2">
          <RotaryDial
            value={targetScore}
            onChange={setTargetScore}
            size={132}
            label="Default Security Gate"
          />
          <p className="text-[11px] text-ink-muted text-center max-w-xs">
            Sets the dashed waterline shown on every fluid project card.
          </p>
        </div>
      </div>

      {/* Alert Preferences */}
      <div className="glass-embossed noise-overlay rounded-3xl p-6">
        <h3 className="font-display text-sm font-bold text-ink mb-4">Notification Preferences</h3>
        <div className="space-y-3">
          {PREFERENCES.map(({ id, label, desc, icon: Icon, active }) => (
            <button
              key={id}
              type="button"
              onClick={() => togglePref(id)}
              className="w-full flex items-center gap-4 p-4 rounded-2xl glass-panel hover:border-glacier/35 tactile-press text-left"
            >
              <div className="w-9 h-9 rounded-xl bg-[var(--bs-glacier-soft)] border border-glacier/25 flex items-center justify-center flex-shrink-0 text-glacier">
                <Icon size={15} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-ink">{label}</p>
                <p className="text-xs text-ink-muted">{desc}</p>
              </div>
              <span
                className={`relative w-11 h-6 rounded-full transition-colors border flex-shrink-0 ${
                  active
                    ? "bg-glacier/30 border-glacier/50"
                    : "bg-[var(--bs-canvas-deep)] border-borderline"
                }`}
              >
                <span
                  className={`absolute top-[3px] w-4 h-4 rounded-full shadow transition-transform ${
                    active ? "translate-x-[22px] bg-glacier" : "translate-x-[3px] bg-ink-muted"
                  }`}
                />
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
