import { useState, useEffect } from "react";
import { Navigate, Link } from "react-router-dom";
import { Shield, User, AlertTriangle, CheckCircle2, Activity } from "lucide-react";
import { api, getUser } from "../api/client.js";
import { BouncingDots } from "../components/Loaders.jsx";

export default function UserManagement() {
  const currentUser = getUser();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  if (currentUser?.role !== "admin") {
    return <Navigate to="/dashboard" replace />;
  }

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const data = await api("/users");
      setUsers(data);
    } catch (err) {
      setError(err.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      setActionMessage("");
      setError("");
      await api(`/users/${userId}/role`, {
        method: "PUT",
        body: JSON.stringify({ role: newRole }),
      });
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u)));
      setActionMessage(`Role updated to ${newRole}`);
      setTimeout(() => setActionMessage(""), 3000);
    } catch (err) {
      setError(err.message || "Failed to update role");
      setTimeout(() => setError(""), 4000);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink tracking-tight flex items-center gap-2.5">
            <Shield className="text-glacier" size={24} />
            User Management
          </h1>
          <p className="text-ink-muted text-sm mt-1">
            Manage workspace access and role-based permissions across BugShield-AI.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl glass-panel text-glacier text-xs font-mono font-bold tabular-nums">
          <User size={14} />
          {users.length} Total Users
        </div>
      </div>

      {error && (
        <div className="px-4 py-3 rounded-2xl bg-[var(--bs-coral-soft)] border border-coral/35 text-sm text-coral animate-fade-in flex items-center gap-2">
          <AlertTriangle size={16} />
          {error}
        </div>
      )}
      {actionMessage && (
        <div className="px-4 py-3 rounded-2xl bg-safe/15 border border-safe/30 text-sm text-safe animate-fade-in flex items-center gap-2">
          <CheckCircle2 size={16} />
          {actionMessage}
        </div>
      )}

      <div className="glass-embossed noise-overlay rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-ink-secondary">
            <thead className="bg-[var(--bs-canvas-deep)]/60 border-b border-borderline text-[10.5px] font-mono uppercase tracking-[0.14em] text-ink-muted">
              <tr>
                <th className="px-6 py-4">User</th>
                <th className="px-6 py-4">Email</th>
                <th className="px-6 py-4">Joined</th>
                <th className="px-6 py-4">Role</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderline">
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center">
                    <div className="flex justify-center">
                      <BouncingDots size="md" tone="glacier" label="Loading members" />
                    </div>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center text-ink-muted">
                    No users found.
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id} className="hover:bg-[var(--bs-surface-hover)] transition-colors">
                    <td className="px-6 py-4 font-semibold text-ink flex items-center gap-3">
                      <div
                        className="w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black text-white flex-shrink-0"
                        style={{
                          background: "linear-gradient(135deg, var(--bs-glacier-deep), var(--bs-violet))",
                        }}
                      >
                        {user.name.charAt(0).toUpperCase()}
                      </div>
                      <span className="truncate">{user.name}</span>
                      {user.id === currentUser.id && (
                        <span className="text-[10px] font-mono bg-[var(--bs-glacier-soft)] text-glacier border border-glacier/30 px-2 py-0.5 rounded-md font-bold uppercase">
                          You
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-ink-muted">{user.email}</td>
                    <td className="px-6 py-4 font-mono text-xs text-ink-muted">
                      {new Date(user.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <select
                        value={user.role}
                        onChange={(e) => handleRoleChange(user.id, e.target.value)}
                        disabled={user.id === currentUser.id}
                        className={`appearance-none tactile-well rounded-xl px-3 py-1.5 text-xs font-mono font-bold outline-none cursor-pointer focus:border-glacier/50
                          ${user.role === "admin" ? "text-violet" : ""}
                          ${user.role === "developer" ? "text-glacier" : ""}
                          ${user.role === "viewer" ? "text-safe" : ""}
                          ${user.id === currentUser.id ? "opacity-50 cursor-not-allowed" : ""}`}
                      >
                        <option value="admin" className="bg-[var(--bs-surface-solid)] text-ink">Admin</option>
                        <option value="developer" className="bg-[var(--bs-surface-solid)] text-ink">Developer</option>
                        <option value="viewer" className="bg-[var(--bs-surface-solid)] text-ink">Viewer</option>
                      </select>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        to={`/dashboard/users/${user.id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bs-glacier-soft)] border border-glacier/25 text-glacier hover:bg-glacier hover:text-white text-xs font-semibold tactile-press"
                      >
                        <Activity size={13} />
                        Activity
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
