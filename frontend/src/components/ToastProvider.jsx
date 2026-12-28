import { createContext, useCallback, useContext, useState } from "react";
import { CheckCircle2, AlertTriangle, Info, X } from "lucide-react";

const ToastContext = createContext(null);

const TOAST_STYLES = {
  success: { icon: CheckCircle2, color: "text-safe", border: "border-safe/35", glow: "rgba(16,185,129,0.22)" },
  error: { icon: AlertTriangle, color: "text-coral", border: "border-coral/40", glow: "var(--bs-coral-glow)" },
  info: { icon: Info, color: "text-glacier", border: "border-glacier/35", glow: "var(--bs-glacier-glow)" },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (message, type = "info", duration = 3400) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => dismiss(id), duration);
      }
      return id;
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-5 left-5 z-[80] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
      >
        {toasts.map((t) => {
          const style = TOAST_STYLES[t.type] || TOAST_STYLES.info;
          const Icon = style.icon;
          return (
            <div
              key={t.id}
              className={`pointer-events-auto glass-elevated rounded-2xl border ${style.border} px-4 py-3 flex items-start gap-3 animate-fade-in`}
              style={{ boxShadow: `0 12px 32px rgba(2,6,18,0.42), 0 0 22px ${style.glow}` }}
            >
              <Icon size={16} className={`${style.color} flex-shrink-0 mt-0.5`} />
              <p className="text-xs font-medium text-ink leading-relaxed flex-1">{t.message}</p>
              <button
                onClick={() => dismiss(t.id)}
                className="text-ink-muted hover:text-ink transition-colors flex-shrink-0"
                aria-label="Dismiss notification"
              >
                <X size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}

