import { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  BarChart3,
  FileArchive,
  History,
  LogOut,
  Settings,
  FileText,
  Upload,
  ChevronRight,
  ChevronDown,
  Menu,
  ArrowLeft,
  X,
  Users,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { getUser } from "../api/client.js";
import NotificationBell from "./NotificationBell.jsx";
import { ChatProvider } from "../context/ChatContext.jsx";
import AIChatPanel from "./AIChatPanel.jsx";
import BrandLogo from "./BrandLogo.jsx";
import ThemeSwitch from "./ThemeSwitch.jsx";
import CommandPalette from "./CommandPalette.jsx";
import LiquidGlassFooter from "./LiquidGlassFooter.jsx";
import { EqualizerBars } from "./Loaders.jsx";

const NAV_GROUPS = [
  {
    id: "overview",
    label: "Overview",
    items: [
      { to: "/dashboard", label: "Dashboard", icon: BarChart3, end: true },
      { to: "/dashboard/upload", label: "Upload & Scan", icon: Upload },
    ],
  },
  {
    id: "security",
    label: "Security Ops",
    items: [
      { to: "/dashboard/projects", label: "Projects", icon: FileArchive },
      { to: "/dashboard/history", label: "Scan History", icon: History },
      { to: "/dashboard/reports", label: "Reports", icon: FileText },
    ],
  },
  {
    id: "admin",
    label: "Administration",
    items: [
      { to: "/dashboard/users", label: "Users", icon: Users, adminOnly: true },
      { to: "/dashboard/settings", label: "Settings", icon: Settings },
    ],
  },
];

const ROUTE_TITLES = {
  "/dashboard": "Dashboard",
  "/dashboard/upload": "Upload & Scan",
  "/dashboard/projects": "Projects",
  "/dashboard/history": "Scan History",
  "/dashboard/reports": "Reports",
  "/dashboard/users": "User Management",
  "/dashboard/settings": "Settings",
};

export default function AppLayout({ onLogout }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(() => {
    try {
      return localStorage.getItem("bugshield_sidebar_collapsed") === "true";
    } catch {
      return false;
    }
  });
  const [openGroups, setOpenGroups] = useState({ overview: true, security: true, admin: true });
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [pillStyle, setPillStyle] = useState({ opacity: 0, top: 0, height: 40 });

  const navContainerRef = useRef(null);
  const itemRefs = useRef({});
  const navigate = useNavigate();
  const location = useLocation();
  const user = getUser();

  const initials = user?.name
    ? user.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()
    : "BS";

  const visibleGroups = useMemo(
    () =>
      NAV_GROUPS.map((g) => ({
        ...g,
        items: g.items.filter((item) => !item.adminOnly || user?.role === "admin"),
      })).filter((g) => g.items.length > 0),
    [user?.role]
  );

  // Persist collapsed state
  useEffect(() => {
    try {
      localStorage.setItem("bugshield_sidebar_collapsed", String(isCollapsed));
    } catch {
      // ignore
    }
  }, [isCollapsed]);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  // Ctrl+K / Cmd+K global shortcut
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Measure sliding active pill position (Ref #7)
  useEffect(() => {
    const updatePill = () => {
      const container = navContainerRef.current;
      if (!container) return;

      let activePath = "/dashboard";
      if (location.pathname !== "/dashboard") {
        const match = Object.keys(ROUTE_TITLES)
          .filter((k) => k !== "/dashboard")
          .find((k) => location.pathname.startsWith(k));
        activePath = match || location.pathname;
      }
      const activeEl = itemRefs.current[activePath];
      if (!activeEl || !container.contains(activeEl)) {
        setPillStyle((s) => ({ ...s, opacity: 0 }));
        return;
      }
      const containerRect = container.getBoundingClientRect();
      const elRect = activeEl.getBoundingClientRect();
      setPillStyle({
        opacity: 1,
        top: elRect.top - containerRect.top + container.scrollTop,
        height: elRect.height,
      });
    };

    const raf = requestAnimationFrame(updatePill);
    window.addEventListener("resize", updatePill);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", updatePill);
    };
  }, [location.pathname, isCollapsed, openGroups]);

  const toggleGroup = (id) => {
    if (isCollapsed) return;
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Dynamic breadcrumb label
  const currentBreadcrumb = (() => {
    if (location.pathname.startsWith("/dashboard/users/")) return "User Activity";
    return ROUTE_TITLES[location.pathname] || "Console";
  })();

  const roleBadgeClass =
    user?.role === "admin"
      ? "bg-[var(--bs-violet-soft)] text-violet border-violet/30"
      : user?.role === "developer"
      ? "bg-[var(--bs-glacier-soft)] text-glacier border-glacier/30"
      : "bg-safe/10 text-safe border-safe/25";

  return (
    <ChatProvider>
      <div className="min-h-screen bg-canvas text-ink flex flex-col">
        {/* Mobile Backdrop */}
        {isMobileMenuOpen && (
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-sm z-30 lg:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
          />
        )}

        {/* ── Curved Floating Glass Sidebar (Ref #5 & #7) ─────────────────── */}
        <aside
          className={`fixed z-40 flex flex-col glass-curved-sidebar noise-overlay transition-all duration-300 ease-out
            top-0 bottom-0 left-0 w-64 rounded-r-3xl
            lg:top-3 lg:bottom-3 lg:left-3 lg:rounded-3xl
            ${isCollapsed ? "lg:w-[78px]" : "lg:w-[260px]"}
            ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
        >
          {/* Mobile close */}
          <button
            onClick={() => setIsMobileMenuOpen(false)}
            className="absolute top-5 right-4 lg:hidden text-ink-muted hover:text-ink"
            aria-label="Close menu"
          >
            <X size={20} />
          </button>

          {/* Logo Header */}
          <div
            className={`flex items-center border-b border-borderline ${
              isCollapsed ? "justify-center px-3 py-5" : "justify-between px-4 py-5"
            }`}
          >
            <Link to="/dashboard" className="min-w-0">
              <BrandLogo variant={isCollapsed ? "compact" : "full"} size={36} />
            </Link>
            {!isCollapsed && (
              <button
                onClick={() => setIsCollapsed(true)}
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
                className="hidden lg:flex w-7 h-7 rounded-lg items-center justify-center text-ink-muted hover:text-ink hover:bg-[var(--bs-surface-hover)] transition-colors"
              >
                <PanelLeftClose size={15} />
              </button>
            )}
          </div>

          {/* Expand trigger when collapsed */}
          {isCollapsed && (
            <button
              onClick={() => setIsCollapsed(false)}
              title="Expand sidebar"
              aria-label="Expand sidebar"
              className="hidden lg:flex mx-auto mt-3 w-9 h-9 rounded-xl items-center justify-center text-ink-muted hover:text-glacier hover:bg-[var(--bs-surface-hover)] transition-colors"
            >
              <PanelLeftOpen size={16} />
            </button>
          )}

          {/* Status Indicator */}
          {!isCollapsed && (
            <div className="mx-3.5 mt-3.5 flex items-center justify-between gap-2 rounded-2xl bg-safe/10 border border-safe/20 px-3 py-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-safe shadow-[0_0_8px_rgba(16,185,129,0.75)] animate-pulse flex-shrink-0" />
                <span className="text-[11px] font-semibold text-safe truncate">System Operational</span>
              </div>
              <EqualizerBars bars={3} size="sm" tone="safe" />
            </div>
          )}

          {/* Nested Navigation with Sliding Active Pill */}
          <nav
            ref={navContainerRef}
            className="relative flex-1 overflow-y-auto overflow-x-visible px-2.5 py-4 space-y-4"
          >
            {/* Sliding Active Pill */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-2.5 right-2.5 rounded-xl border border-violet/35 transition-all duration-300 ease-out"
              style={{
                opacity: pillStyle.opacity,
                transform: `translateY(${pillStyle.top}px)`,
                top: 0,
                height: `${pillStyle.height}px`,
                background:
                  "linear-gradient(110deg, rgba(56,189,248,0.16) 0%, rgba(124,58,237,0.18) 100%)",
                boxShadow:
                  "0 0 20px rgba(124,58,237,0.20), inset 0 1px 0 rgba(255,255,255,0.16)",
              }}
            >
              <span
                className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full"
                style={{
                  background: "linear-gradient(180deg, var(--bs-glacier) 0%, var(--bs-violet) 100%)",
                }}
              />
            </div>

            {visibleGroups.map((group) => {
              const isOpen = isCollapsed ? true : openGroups[group.id];
              return (
                <div key={group.id} className="space-y-1 relative z-10">
                  {!isCollapsed && (
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.id)}
                      className="w-full flex items-center justify-between px-3 py-1 text-[10px] font-mono uppercase tracking-[0.14em] text-ink-muted hover:text-ink-secondary transition-colors"
                    >
                      <span>{group.label}</span>
                      <ChevronDown
                        size={12}
                        className={`transition-transform duration-200 ${isOpen ? "rotate-0" : "-rotate-90"}`}
                      />
                    </button>
                  )}
                  {isOpen && (
                    <div className="space-y-0.5">
                      {group.items.map(({ to, label, icon: Icon, end }) => (
                        <NavLink
                          key={to}
                          to={to}
                          end={end}
                          ref={(el) => {
                            if (el) itemRefs.current[to] = el;
                          }}
                          className={({ isActive }) =>
                            `relative group/item flex items-center rounded-xl text-sm font-semibold transition-colors
                            ${isCollapsed ? "justify-center h-10 w-10 mx-auto" : "gap-3 px-3 py-2.5"}
                            ${isActive ? "text-ink" : "text-ink-muted hover:text-ink hover:bg-[var(--bs-surface-hover)]"}`
                          }
                        >
                          {({ isActive }) => (
                            <>
                              <Icon
                                size={17}
                                className={`flex-shrink-0 transition-colors ${
                                  isActive ? "text-glacier" : "group-hover/item:text-glacier"
                                }`}
                              />
                              {!isCollapsed && (
                                <>
                                  <span className="flex-1 truncate">{label}</span>
                                  <ChevronRight
                                    size={12}
                                    className={`transition-opacity ${
                                      isActive ? "opacity-60 text-violet" : "opacity-0 group-hover/item:opacity-50"
                                    }`}
                                  />
                                </>
                              )}
                              {/* Collapsed hover tooltip (Ref #7) */}
                              {isCollapsed && (
                                <span
                                  className="pointer-events-none hidden lg:block fixed left-[96px] px-2.5 py-1.5 rounded-lg text-xs font-semibold text-ink glass-elevated opacity-0 translate-x-1 group-hover/item:opacity-100 group-hover/item:translate-x-0 transition-all whitespace-nowrap z-50"
                                >
                                  {label}
                                </span>
                              )}
                            </>
                          )}
                        </NavLink>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Theme Switch & Profile Footer */}
          <div className="p-3 border-t border-borderline space-y-2.5">
            {isCollapsed ? (
              <div className="flex justify-center">
                <ThemeSwitch compact />
              </div>
            ) : (
              <ThemeSwitch />
            )}

            <div
              className={`flex items-center rounded-2xl glass-panel ${
                isCollapsed ? "justify-center p-2" : "gap-3 p-2.5"
              }`}
            >
              <div
                className="w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black text-white flex-shrink-0 shadow-[0_4px_12px_rgba(124,58,237,0.35)]"
                style={{
                  background: "linear-gradient(135deg, var(--bs-glacier-deep), var(--bs-violet))",
                }}
                title={`${user?.name || "User"} (${user?.role || "developer"})`}
              >
                {initials}
              </div>
              {!isCollapsed && (
                <>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-ink truncate">{user?.name || "User"}</p>
                    <p className="text-[10px] font-mono text-ink-muted truncate capitalize">
                      {user?.role || "developer"}
                    </p>
                  </div>
                  <button
                    onClick={onLogout}
                    title="Sign out"
                    aria-label="Sign out"
                    className="w-7 h-7 rounded-lg hover:bg-[var(--bs-coral-soft)] hover:text-coral flex items-center justify-center text-ink-muted transition-colors"
                  >
                    <LogOut size={13} />
                  </button>
                </>
              )}
            </div>
          </div>
        </aside>

        {/* ── Main Content Shell ──────────────────────────────────────────── */}
        <div
          className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ease-out ${
            isCollapsed ? "lg:pl-[102px]" : "lg:pl-[284px]"
          }`}
        >
          {/* Sticky Glass Header */}
          <header
            className="sticky top-0 z-20 flex items-center justify-between border-b border-borderline px-4 md:px-6 py-3 backdrop-blur-xl"
            style={{ background: "var(--bs-header-bg)" }}
          >
            <div className="flex items-center gap-2.5 text-sm min-w-0">
              <button
                onClick={() => setIsMobileMenuOpen(true)}
                className="lg:hidden w-9 h-9 rounded-xl glass-panel flex items-center justify-center text-ink-secondary hover:text-ink"
                aria-label="Open menu"
              >
                <Menu size={17} />
              </button>

              {location.pathname !== "/dashboard" && (
                <button
                  onClick={() => navigate(-1)}
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-ink-muted hover:text-ink hover:bg-[var(--bs-surface-hover)] transition-colors"
                  title="Go back"
                  aria-label="Go back"
                >
                  <ArrowLeft size={16} />
                </button>
              )}

              <div className="hidden sm:flex items-center gap-2 text-xs min-w-0">
                <span className="font-display font-bold text-ink-muted">BugShield-AI</span>
                <ChevronRight size={12} className="text-ink-muted" />
                <span className="font-semibold text-ink truncate">{currentBreadcrumb}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Command Palette Trigger */}
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl glass-panel tactile-press text-xs text-ink-muted hover:text-ink hover:border-glacier/35"
              >
                <Search size={13} className="text-glacier" />
                <span>Quick jump…</span>
                <kbd className="ml-1 px-1.5 py-0.5 rounded bg-[var(--bs-canvas-deep)] border border-borderline text-[10px] font-mono">
                  Ctrl K
                </kbd>
              </button>

              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="md:hidden w-9 h-9 rounded-xl glass-panel flex items-center justify-center text-ink-muted hover:text-glacier"
                aria-label="Quick search"
              >
                <Search size={15} />
              </button>

              <ThemeSwitch compact className="lg:hidden" />

              <NotificationBell />

              {/* Profile Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setIsDropdownOpen((v) => !v)}
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-black text-white tactile-press focus:outline-none focus-visible:ring-2 focus-visible:ring-glacier/60"
                  style={{
                    background: "linear-gradient(135deg, var(--bs-glacier-deep), var(--bs-violet))",
                    boxShadow: "0 4px 14px rgba(124,58,237,0.32)",
                  }}
                  title="Account menu"
                >
                  {initials}
                </button>

                {isDropdownOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setIsDropdownOpen(false)} />
                    <div className="absolute right-0 mt-2 w-60 rounded-2xl glass-elevated py-1.5 z-50 animate-fade-in">
                      <div className="px-4 py-3 border-b border-borderline">
                        <p className="text-sm font-bold text-ink truncate">{user?.name || "User"}</p>
                        <p className="text-xs text-ink-muted truncate mt-0.5">{user?.email}</p>
                        <span
                          className={`inline-block mt-2 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider border ${roleBadgeClass}`}
                        >
                          {user?.role || "developer"}
                        </span>
                      </div>
                      <div className="p-1.5 space-y-0.5">
                        <Link
                          to="/dashboard/settings"
                          onClick={() => setIsDropdownOpen(false)}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-ink-secondary hover:text-ink hover:bg-[var(--bs-surface-hover)]"
                        >
                          <Settings size={14} /> Settings &amp; Preferences
                        </Link>
                        <button
                          onClick={() => {
                            setIsDropdownOpen(false);
                            onLogout();
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-coral hover:bg-[var(--bs-coral-soft)] transition-colors"
                        >
                          <LogOut size={14} /> Sign out
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </header>

          {/* Route Outlet */}
          <main className="flex-1 px-4 py-6 md:px-6 md:py-7">
            <Outlet />
          </main>

          {/* Compact Liquid Glass Footer */}
          <LiquidGlassFooter variant="compact" />
        </div>

        <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
        <AIChatPanel />
      </div>
    </ChatProvider>
  );
}
