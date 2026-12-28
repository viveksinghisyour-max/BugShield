import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { api } from "../api/client.js";

const LEVEL_STYLES = {
  critical: { icon: AlertTriangle, color: "text-coral", dot: "bg-coral" },
  high: { icon: AlertTriangle, color: "text-high", dot: "bg-high" },
  info: { icon: Info, color: "text-glacier", dot: "bg-glacier" },
  success: { icon: CheckCircle2, color: "text-safe", dot: "bg-safe" },
};

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchNotifs = () =>
      api("/notifications").then(setNotifications).catch(() => setNotifications([]));
    fetchNotifs();
    const interval = setInterval(fetchNotifs, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const unread = notifications.filter((n) => !n.read).length;

  const handleOpen = () => {
    setOpen((p) => {
      const willOpen = !p;
      if (willOpen && unread > 0) {
        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
        notifications
          .filter((n) => !n.read)
          .forEach((n) => {
            api(`/notifications/${n.id}/read`, { method: "POST" }).catch(console.error);
          });
      }
      return willOpen;
    });
  };

  const onNotificationClick = (n) => {
    const match = n.message.match(/Scan #(\d+)/);
    if (match && match[1]) {
      setOpen(false);
      navigate(`/dashboard/history?scanId=${match[1]}`);
    }
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={handleOpen}
        className="relative flex items-center justify-center w-9 h-9 rounded-xl glass-panel tactile-press text-ink-secondary hover:text-glacier hover:border-glacier/35"
        aria-label="Notifications"
      >
        <Bell size={16} />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-coral text-[10px] font-bold flex items-center justify-center text-white shadow-[0_0_12px_var(--bs-coral-glow)] animate-pulse-coral tabular-nums">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-12 w-80 glass-elevated rounded-2xl z-50 overflow-hidden animate-fade-in">
          <div className="flex items-center justify-between px-4 py-3 border-b border-borderline">
            <h3 className="font-display font-bold text-sm text-ink">Notifications</h3>
            {unread > 0 && (
              <span className="text-[11px] font-mono text-coral font-semibold">
                {unread} unread
              </span>
            )}
          </div>
          <div className="max-h-72 overflow-y-auto divide-y divide-borderline">
            {notifications.length === 0 ? (
              <div className="px-4 py-10 text-center text-ink-muted text-xs">
                All clear — no alerts yet.
              </div>
            ) : (
              notifications.slice(0, 10).map((n) => {
                const style = LEVEL_STYLES[n.level] || LEVEL_STYLES.info;
                const Icon = style.icon;
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => onNotificationClick(n)}
                    className={`w-full text-left px-4 py-3 hover:bg-[var(--bs-surface-hover)] flex gap-3 transition-colors ${
                      !n.read ? "bg-[var(--bs-glacier-soft)]" : ""
                    }`}
                  >
                    <Icon size={14} className={`${style.color} mt-0.5 shrink-0`} />
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs font-semibold ${style.color}`}>{n.title}</p>
                      <p className="text-xs text-ink-muted mt-0.5 leading-relaxed">{n.message}</p>
                      <p className="text-[10px] font-mono text-ink-muted/80 mt-1">
                        {new Date(n.created_at).toLocaleString()}
                      </p>
                    </div>
                    {!n.read && <span className={`w-1.5 h-1.5 rounded-full ${style.dot} mt-1.5 shrink-0`} />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
