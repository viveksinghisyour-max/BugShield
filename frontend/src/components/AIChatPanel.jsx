import { useState, useEffect, useRef } from "react";
import { MessageSquare, X, Send, User, Sparkles, Copy, Check } from "lucide-react";
import { useChat } from "../context/ChatContext.jsx";
import { api } from "../api/client.js";
import { BouncingDots } from "./Loaders.jsx";
import BrandLogo from "./BrandLogo.jsx";

const STARTER_PROMPTS = [
  "Explain OWASP SQL injection",
  "How to store API keys safely?",
  "Fix weak JWT verification",
];

/**
 * Lightweight safe markdown renderer for code blocks, inline code, and bold text.
 */
function FormattedReply({ text }) {
  const [copiedIdx, setCopiedIdx] = useState(null);
  const parts = String(text || "").split(/(```[\s\S]*?```)/g);

  const copyBlock = async (code, idx) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-2 text-[13px] leading-relaxed">
      {parts.map((part, idx) => {
        if (part.startsWith("```") && part.endsWith("```")) {
          const inner = part.slice(3, -3).replace(/^[a-zA-Z0-9_-]*\n/, "");
          return (
            <div key={idx} className="relative rounded-xl terminal-bg overflow-hidden">
              <button
                type="button"
                onClick={() => copyBlock(inner, idx)}
                className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/20 text-[10px] font-mono text-slate-200 inline-flex items-center gap-1"
              >
                {copiedIdx === idx ? <Check size={10} className="text-emerald-400" /> : <Copy size={10} />}
                {copiedIdx === idx ? "Copied" : "Copy"}
              </button>
              <pre className="p-3 pr-14 overflow-x-auto font-mono text-[11.5px] text-sky-200 whitespace-pre">
                {inner}
              </pre>
            </div>
          );
        }

        // Inline bold + inline code
        const segments = part.split(/(\*\*.*?\*\*|`[^`]+`)/g);
        return (
          <p key={idx} className="whitespace-pre-wrap">
            {segments.map((seg, i) => {
              if (seg.startsWith("**") && seg.endsWith("**")) {
                return (
                  <strong key={i} className="font-bold text-ink">
                    {seg.slice(2, -2)}
                  </strong>
                );
              }
              if (seg.startsWith("`") && seg.endsWith("`")) {
                return (
                  <code
                    key={i}
                    className="px-1.5 py-0.5 rounded-md font-mono text-[11.5px] bg-[var(--bs-glacier-soft)] text-glacier"
                  >
                    {seg.slice(1, -1)}
                  </code>
                );
              }
              return <span key={i}>{seg}</span>;
            })}
          </p>
        );
      })}
    </div>
  );
}

export default function AIChatPanel() {
  const { isChatOpen, closeChat, toggleChat, activeVulnId, initialPrompt, setInitialPrompt } = useChat();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    if (isChatOpen && initialPrompt) {
      handleSend(initialPrompt);
      setInitialPrompt("");
    }
  }, [isChatOpen, initialPrompt]);

  // Auto-resize input
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 110)}px`;
  }, [input]);

  const handleSend = async (textOverride) => {
    const textToSend = textOverride || input;
    if (!textToSend.trim() || loading) return;

    const userMsg = { role: "user", content: textToSend.trim() };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const response = await api("/chat", {
        method: "POST",
        body: JSON.stringify({
          messages: [...messages, userMsg],
          vulnerability_id: activeVulnId,
        }),
      });
      setMessages((prev) => [...prev, { role: "assistant", content: response.reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Unable to connect to **BugShield-AI** right now. Please try again." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      {!isChatOpen && (
        <button
          onClick={toggleChat}
          aria-label="Open BugShield-AI Assistant"
          className="fixed bottom-6 right-6 w-14 h-14 rounded-2xl text-white flex items-center justify-center tactile-press z-50 border border-glacier/40"
          style={{
            background: "linear-gradient(135deg, var(--bs-glacier-deep) 0%, var(--bs-violet) 100%)",
            boxShadow: "0 10px 30px rgba(37,99,235,0.42), 0 0 24px var(--bs-violet-glow), inset 0 1px 0 rgba(255,255,255,0.35)",
          }}
        >
          <MessageSquare size={22} />
          <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-coral border-2 border-canvas" />
        </button>
      )}

      {isChatOpen && (
        <div className="fixed bottom-6 right-6 w-[390px] max-w-[calc(100vw-2rem)] h-[600px] max-h-[82vh] glass-elevated rounded-3xl flex flex-col z-50 overflow-hidden animate-fade-in">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-borderline bg-[var(--bs-canvas-deep)]/60">
            <BrandLogo variant="compact" size={32} animated={loading} />
            <div className="flex-1 ml-2.5 min-w-0">
              <h3 className="text-sm font-display font-bold text-ink truncate">BugShield-AI</h3>
              <p className="text-[10px] font-mono text-glacier uppercase tracking-wider">
                Security Specialist
              </p>
            </div>
            <button
              onClick={closeChat}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-ink-muted hover:text-ink hover:bg-[var(--bs-surface-hover)] transition-colors"
              aria-label="Close AI chat"
            >
              <X size={17} />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-center space-y-4 px-2">
                <BrandLogo variant="compact" size={48} />
                <p className="text-xs text-ink-muted leading-relaxed max-w-xs">
                  Ask about vulnerabilities, remediation patterns, or paste a suspicious code snippet.
                </p>
                <div className="flex flex-wrap justify-center gap-2 pt-1">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => handleSend(prompt)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full glass-panel text-[11px] font-medium text-ink-secondary hover:text-glacier hover:border-glacier/40 tactile-press"
                    >
                      <Sparkles size={11} className="text-coral" />
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex gap-2.5 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}
              >
                <div
                  className={`w-7 h-7 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${
                    msg.role === "user"
                      ? "bg-[var(--bs-violet-soft)] text-violet border border-violet/30"
                      : "bg-[var(--bs-glacier-soft)] text-glacier border border-glacier/30"
                  }`}
                >
                  {msg.role === "user" ? <User size={13} /> : <Sparkles size={13} />}
                </div>
                <div
                  className={`px-3.5 py-2.5 rounded-2xl max-w-[82%] ${
                    msg.role === "user"
                      ? "text-white rounded-tr-sm text-[13px] shadow-[0_6px_18px_rgba(37,99,235,0.28)]"
                      : "glass-panel text-ink-secondary rounded-tl-sm"
                  }`}
                  style={
                    msg.role === "user"
                      ? {
                          background:
                            "linear-gradient(135deg, var(--bs-glacier-deep) 0%, var(--bs-violet) 100%)",
                        }
                      : undefined
                  }
                >
                  {msg.role === "assistant" ? (
                    <FormattedReply text={msg.content} />
                  ) : (
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex gap-2.5">
                <div className="w-7 h-7 rounded-xl bg-[var(--bs-glacier-soft)] text-glacier border border-glacier/30 flex items-center justify-center flex-shrink-0">
                  <Sparkles size={13} />
                </div>
                <div className="px-4 py-3 rounded-2xl rounded-tl-sm glass-panel flex items-center">
                  <BouncingDots size="sm" tone="glacier" label="Analyzing" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-3 border-t border-borderline bg-[var(--bs-canvas-deep)]/60">
            {activeVulnId && (
              <div className="mb-2 px-2 text-[10px] font-mono text-glacier flex items-center gap-1">
                <Sparkles size={10} /> Context attached: Vulnerability #{activeVulnId}
              </div>
            )}
            <div className="relative flex items-end gap-2">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask BugShield-AI about security…"
                rows={1}
                className="flex-1 tactile-well rounded-2xl px-4 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-glacier/50 resize-none"
              />
              <button
                onClick={() => handleSend()}
                disabled={!input.trim() || loading}
                aria-label="Send message"
                className="w-10 h-10 rounded-xl bg-gradient-to-b from-glacier to-glacier-deep text-white flex items-center justify-center tactile-press disabled:opacity-40 flex-shrink-0"
              >
                <Send size={15} />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
