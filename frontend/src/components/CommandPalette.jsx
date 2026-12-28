import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  BarChart3,
  Upload,
  FileArchive,
  History,
  FileText,
  Settings,
  Users,
  Sun,
  Moon,
  ArrowRight,
  FolderOpen,
} from "lucide-react";
import { api, getUser } from "../api/client.js";
import { useTheme } from "../context/ThemeContext.jsx";

export default function CommandPalette({ open, onClose }) {
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const user = getUser();
  const [query, setQuery] = useState("");
  const [projects, setProjects] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActiveIndex(0);
    setTimeout(() => inputRef.current?.focus(), 20);
    api("/projects").then(setProjects).catch(() => setProjects([]));
  }, [open]);

  const actions = useMemo(() => {
    const base = [
      { id: "dash", label: "Dashboard", group: "Navigate", icon: BarChart3, run: () => navigate("/dashboard") },
      { id: "upload", label: "Upload & Live Scan", group: "Navigate", icon: Upload, run: () => navigate("/dashboard/upload") },
      { id: "projects", label: "Projects", group: "Navigate", icon: FileArchive, run: () => navigate("/dashboard/projects") },
      { id: "history", label: "Scan History", group: "Navigate", icon: History, run: () => navigate("/dashboard/history") },
      { id: "reports", label: "Reports & Exports", group: "Navigate", icon: FileText, run: () => navigate("/dashboard/reports") },
      { id: "settings", label: "Settings & Target Gate", group: "Navigate", icon: Settings, run: () => navigate("/dashboard/settings") },
      {
        id: "theme",
        label: isDark ? "Switch to Pearl White (Light Mode)" : "Switch to Ink Navy (Dark Mode)",
        group: "Preferences",
        icon: isDark ? Sun : Moon,
        run: () => toggleTheme(),
      },
    ];

    if (user?.role === "admin") {
      base.splice(5, 0, {
        id: "users",
        label: "User Management",
        group: "Administration",
        icon: Users,
        run: () => navigate("/dashboard/users"),
      });
    }

    const projectItems = projects.map((p) => ({
      id: `proj-${p.id}`,
      label: `${p.project_name} (${p.security_score ?? 0}/100)`,
      group: "Projects",
      icon: FolderOpen,
      run: () => {
        const params = new URLSearchParams({ projectId: String(p.id) });
        if (p.latest_scan_id) params.set("scanId", String(p.latest_scan_id));
        navigate(`/dashboard/history?${params.toString()}`, { state: { project: p } });
      },
    }));

    const all = [...base, ...projectItems];
    const q = query.trim().toLowerCase();
    return q ? all.filter((item) => item.label.toLowerCase().includes(q) || item.group.toLowerCase().includes(q)) : all;
  }, [projects, query, isDark, navigate, toggleTheme, user?.role]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) => (actions.length ? (prev + 1) % actions.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) => (actions.length ? (prev - 1 + actions.length) % actions.length : 0));
      } else if (e.key === "Enter" && actions[activeIndex]) {
        e.preventDefault();
        actions[activeIndex].run();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, actions, activeIndex, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[95] flex items-start justify-center pt-[12vh] px-4 bg-black/55 backdrop-blur-md animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
    >
      <div
        className="w-full max-w-xl glass-elevated rounded-3xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-borderline">
          <Search size={17} className="text-glacier flex-shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to page, project, or toggle theme…"
            className="flex-1 bg-transparent text-sm text-ink placeholder:text-ink-muted outline-none"
          />
          <kbd className="px-2 py-0.5 rounded-md text-[10px] font-mono text-ink-muted bg-[var(--bs-canvas-deep)] border border-borderline">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {actions.length === 0 ? (
            <p className="py-10 text-center text-sm text-ink-muted">No matching commands found.</p>
          ) : (
            actions.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    item.run();
                    onClose();
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left transition-colors ${
                    active
                      ? "bg-[var(--bs-glacier-soft)] text-ink border border-glacier/30"
                      : "text-ink-secondary border border-transparent hover:bg-[var(--bs-surface-hover)]"
                  }`}
                >
                  <Icon size={15} className={active ? "text-glacier" : "text-ink-muted"} />
                  <span className="flex-1 text-sm font-medium truncate">{item.label}</span>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-ink-muted">
                    {item.group}
                  </span>
                  {active && <ArrowRight size={13} className="text-glacier" />}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

