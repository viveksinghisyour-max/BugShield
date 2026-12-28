import { AlertTriangle, X } from "lucide-react";
import Button from "./Button.jsx";

export default function ConfirmModal({
  open,
  title = "Confirm Action",
  message = "Are you sure you want to proceed?",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger",
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/55 backdrop-blur-md animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bs-confirm-title"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md glass-elevated noise-overlay rounded-3xl p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[var(--bs-coral-soft)] border border-coral/30 flex items-center justify-center text-coral flex-shrink-0">
              <AlertTriangle size={18} />
            </div>
            <div>
              <h3 id="bs-confirm-title" className="text-base font-bold text-ink">
                {title}
              </h3>
              <p className="text-xs text-ink-muted mt-0.5">This action cannot be undone</p>
            </div>
          </div>
          <button
            onClick={onCancel}
            className="w-8 h-8 rounded-xl flex items-center justify-center text-ink-muted hover:text-ink hover:bg-[var(--bs-surface-hover)]"
            aria-label="Close modal"
          >
            <X size={16} />
          </button>
        </div>

        <p className="text-sm text-ink-secondary leading-relaxed">{message}</p>

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <Button variant="glass" size="sm" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={variant === "danger" ? "coral" : "primary"}
            size="sm"
            loading={loading}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

