import { useState, useEffect } from "react";
import { useParams, Link, Navigate } from "react-router-dom";
import {
  ArrowLeft,
  User,
  Calendar,
  Activity,
  Folder,
  Zap,
  Bell,
  AlertTriangle,
  CheckCircle2,
  Info,
} from "lucide-react";
import { api, getUser } from "../api/client.js";
import { PageLoader } from "../components/Loaders.jsx";

export default function UserActivity() {
  const { id } = useParams();
  const currentUser = getUser();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  if (currentUser?.role !== "admin") {
    return <Navigate to="/dashboard" replace />;
  }

  useEffect(() => {
    fetchActivity();
  }, [id]);

  const fetchActivity = async () => {
    try {
      setLoading(true);
      const res = await api(`/users/${id}/activity`);
      setData(res);
    } catch (err) {
      setError(err.message || "Failed to load user activity");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <PageLoader message="Loading activity profile" />;
  }

  if (error || !data) {
    return (
      <div className="max-w-4xl mx-auto space-y-5">
        <Link
          to="/dashboard/users"
          className="inline-flex items-center gap-2 text-xs font-semibold text-ink-muted hover:text-ink transition-colors"
        >
          <ArrowLeft size={15} /> Back to Users
        </Link>
        <div className="p-6 rounded-3xl bg-[var(--bs-coral-soft)] border border-coral/35 text-coral flex items-start gap-3">
          <AlertTriangle size={20} className="mt-0.5 shrink-0" />
          <div>
            <h3 className="font-display font-bold">Activity Profile Not Found</h3>
            <p className="text-sm mt-1 opacity-85">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  const { user, projects, notifications, stats } = data;
  const roleBadge =
    user.role === "admin"
      ? "bg-[var(--bs-violet-soft)] text-violet border-violet/30"
      : user.role === "developer"
      ? "bg-[var(--bs-glacier-soft)] text-glacier border-glacier/30"
      : "bg-safe/15 text-safe border-safe/30";

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fade-in">
      <div className="space-y-4">
        <Link
          to="/dashboard/users"
          className="inline-flex items-center gap-2 text-xs font-semibold text-ink-muted hover:text-ink transition-colors"
        >
          <ArrowLeft size={15} /> Back to User Management
        </Link>

        <div className="glass-embossed noise-overlay rounded-3xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-5 relative overflow-hidden">
          <div className="flex items-center gap-5 relative z-10 min-w-0">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-black text-white shadow-glow-violet flex-shrink-0"
              style={{
                background: "linear-gradient(135deg, var(--bs-glacier-deep), var(--bs-violet))",
              }}
            >
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink truncate">
                {user.name}
              </h1>
              <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <User size={13} /> {user.email}
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <Calendar size={13} /> Joined {new Date(user.created_at).toLocaleDateString()}
                </span>
                <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider border ${roleBadge}`}>
                  {user.role}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-embossed noise-overlay rounded-3xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[var(--bs-glacier-soft)] border border-glacier/30 flex items-center justify-center text-glacier">
            <Folder size={22} />
          </div>
          <div>
            <p className="font-display text-3xl font-extrabold text-ink tabular-nums">
              {stats.total_projects}
            </p>
            <p className="text-[10.5px] font-mono font-semibold text-ink-muted uppercase tracking-wider">
              Projects Uploaded
            </p>
          </div>
        </div>

        <div className="glass-embossed noise-overlay rounded-3xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[var(--bs-violet-soft)] border border-violet/30 flex items-center justify-center text-violet">
            <Zap size={22} />
          </div>
          <div>
            <p className="font-display text-3xl font-extrabold text-ink tabular-nums">
              {stats.total_scans}
            </p>
            <p className="text-[10.5px] font-mono font-semibold text-ink-muted uppercase tracking-wider">
              Total Scans Run
            </p>
          </div>
        </div>

        <div className="glass-embossed noise-overlay rounded-3xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-safe/15 border border-safe/30 flex items-center justify-center text-safe">
            <Activity size={22} />
          </div>
          <div>
            <p className="font-display text-3xl font-extrabold text-ink tabular-nums">
              {notifications.length}
            </p>
            <p className="text-[10.5px] font-mono font-semibold text-ink-muted uppercase tracking-wider">
              Recent Events
            </p>
          </div>
        </div>
      </div>

      {/* Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-embossed noise-overlay rounded-3xl overflow-hidden flex flex-col">
          <div className="p-5 border-b border-borderline">
            <h2 className="font-display text-base font-bold text-ink flex items-center gap-2">
              <Folder size={17} className="text-glacier" />
              Uploaded Projects
            </h2>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left text-sm text-ink-secondary">
              <thead className="bg-[var(--bs-canvas-deep)]/60 border-b border-borderline text-[10px] font-mono uppercase tracking-[0.14em] text-ink-muted">
                <tr>
                  <th className="px-5 py-3">Project Name</th>
                  <th className="px-5 py-3 text-center">Scans</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borderline">
                {projects.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="px-5 py-10 text-center text-ink-muted">
                      No projects uploaded yet.
                    </td>
                  </tr>
                ) : (
                  projects.map((p) => (
                    <tr key={p.id} className="hover:bg-[var(--bs-surface-hover)] transition-colors">
                      <td className="px-5 py-3 font-semibold text-ink">{p.project_name}</td>
                      <td className="px-5 py-3 text-center font-mono text-ink-muted tabular-nums">
                        {p.total_scans}
                      </td>
                      <td className="px-5 py-3 font-mono text-xs text-ink-muted">
                        {new Date(p.upload_date).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider border ${
                            p.status === "completed"
                              ? "bg-safe/15 text-safe border-safe/30"
                              : p.status === "scanning"
                              ? "bg-[var(--bs-glacier-soft)] text-glacier border-glacier/30"
                              : "bg-warn/15 text-warn border-warn/30"
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="glass-embossed noise-overlay rounded-3xl flex flex-col h-[480px] overflow-hidden">
          <div className="p-5 border-b border-borderline shrink-0">
            <h2 className="font-display text-base font-bold text-ink flex items-center gap-2">
              <Bell size={17} className="text-violet" />
              Activity Log
            </h2>
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            {notifications.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-ink-muted p-6 text-center">
                <Bell size={32} className="opacity-25 mb-3" />
                <p className="text-sm">No recent activity logs for this user.</p>
              </div>
            ) : (
              <ul className="space-y-1.5">
                {notifications.map((notif) => (
                  <li
                    key={notif.id}
                    className="p-3.5 rounded-2xl glass-panel hover:border-glacier/30 transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`mt-0.5 shrink-0 ${
                          notif.level === "success"
                            ? "text-safe"
                            : notif.level === "warning"
                            ? "text-warn"
                            : notif.level === "critical" || notif.level === "error"
                            ? "text-coral"
                            : "text-glacier"
                        }`}
                      >
                        {notif.level === "success" ? (
                          <CheckCircle2 size={15} />
                        ) : notif.level === "warning" || notif.level === "critical" || notif.level === "error" ? (
                          <AlertTriangle size={15} />
                        ) : (
                          <Info size={15} />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-ink">{notif.title}</p>
                        <p className="text-xs text-ink-muted mt-1">{notif.message}</p>
                        <p className="text-[10px] font-mono text-ink-muted/80 mt-2">
                          {new Date(notif.created_at).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
