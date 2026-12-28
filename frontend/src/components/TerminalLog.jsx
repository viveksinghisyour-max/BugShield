import { useEffect, useRef } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { EqualizerBars } from "./Loaders.jsx";

export default function TerminalLog({ lines = [], status = "running", progress = 0 }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [lines.length]);

  const isRunning = status === "running" || status === "queued";

  return (
    <div className="terminal-bg rounded-3xl overflow-hidden">
      {/* Terminal Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-white/10 bg-black/25">
        <span className="w-2.5 h-2.5 rounded-full bg-[#FF5C67]" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
        <span className="ml-2 text-xs text-slate-400 font-mono">bugshield-ai — live scan stream</span>
        <div className="ml-auto flex items-center gap-2 text-[11px] font-mono">
          {isRunning ? (
            <EqualizerBars bars={4} size="sm" tone="glacier" />
          ) : status === "completed" ? (
            <CheckCircle2 size={14} className="text-emerald-400" />
          ) : (
            <XCircle size={14} className="text-rose-400" />
          )}
          <span className="text-slate-300 uppercase tracking-wider">{status}</span>
        </div>
      </div>

      {/* Hairline progress rail */}
      {isRunning && (
        <div className="h-[2px] bg-slate-900 relative overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-glacier-deep via-glacier to-violet transition-all duration-300 relative scan-bar"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {/* Log Stream */}
      <div className="p-4 h-56 overflow-y-auto font-mono text-xs sm:text-[13px] space-y-1.5 text-slate-200">
        {lines.map((line, i) => (
          <div key={i} className="animate-fade-in flex items-start gap-2">
            <span className="text-sky-400 select-none shrink-0">›</span>
            <span
              className={
                line.startsWith("✓")
                  ? "text-emerald-400"
                  : line.startsWith("✗") || line.includes("Error")
                  ? "text-rose-400"
                  : line.startsWith("⚠")
                  ? "text-amber-300"
                  : line.startsWith("⚡")
                  ? "text-violet-300"
                  : "text-slate-300"
              }
            >
              {line}
            </span>
          </div>
        ))}
        {isRunning && (
          <div className="flex items-center gap-2 text-sky-400">
            <span className="text-sky-500">›</span>
            <span className="typing-cursor font-mono text-sm"> </span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
