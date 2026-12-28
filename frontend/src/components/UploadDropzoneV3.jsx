import { useCallback, useEffect, useRef, useState } from "react";
import { CloudUpload, CheckCircle2, X, FileCode2 } from "lucide-react";

const PIXEL_COLORS = ["#38BDF8", "#60A5FA", "#7C3AED", "#FF5C67", "#E0F2FE", "#FFFFFF"];

/**
 * Upload Animation V3 (Ref #1):
 * Canvas 2D overlay where glowing pixel particles burst from edges/cursor
 * and magnetize inward along curved paths into the glass dropzone card.
 */
export default function UploadDropzoneV3({
  file,
  onFileChange,
  accept = ".py,.js,.ts,.java,.env,.json,.txt,.zip",
  compact = false,
}) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [ripple, setRipple] = useState(false);
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const fileInputRef = useRef(null);
  const particlesRef = useRef([]);
  const rafRef = useRef(null);

  const runLoop = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const { width, height } = canvas;

    ctx.clearRect(0, 0, width, height);

    const alive = [];
    for (const p of particlesRef.current) {
      p.t += p.speed;
      if (p.t >= 1) continue;

      // Quadratic Bezier curve converging smoothly to card core
      const inv = 1 - p.t;
      const x = inv * inv * p.sx + 2 * inv * p.t * p.cx + p.t * p.t * p.tx;
      const y = inv * inv * p.sy + 2 * inv * p.t * p.cy + p.t * p.t * p.ty;
      const alpha = Math.sin(p.t * Math.PI);
      const sz = p.size * (0.4 + 0.8 * (1 - p.t * 0.55));

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 10;
      ctx.fillRect(x - sz / 2, y - sz / 2, sz, sz);
      ctx.restore();
      alive.push(p);
    }

    particlesRef.current = alive;
    if (alive.length > 0) {
      rafRef.current = requestAnimationFrame(runLoop);
    } else {
      rafRef.current = null;
    }
  }, []);

  const spawnPixels = useCallback(
    (count = 72, originX = null, originY = null) => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;

      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const tx = rect.width / 2;
      const ty = rect.height / 2;

      for (let i = 0; i < count; i++) {
        // Spawn either from a ring outside the card edges or from the cursor
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const radius = Math.max(rect.width, rect.height) * (0.48 + Math.random() * 0.25);
        const sx =
          originX !== null && Math.random() > 0.45
            ? originX + (Math.random() - 0.5) * 90
            : tx + Math.cos(angle) * radius;
        const sy =
          originY !== null && Math.random() > 0.45
            ? originY + (Math.random() - 0.5) * 70
            : ty + Math.sin(angle) * (radius * 0.65);

        const curveOffset = (Math.random() - 0.5) * 140;
        const cx = (sx + tx) / 2 + Math.cos(angle + Math.PI / 2) * curveOffset;
        const cy = (sy + ty) / 2 + Math.sin(angle + Math.PI / 2) * curveOffset;

        particlesRef.current.push({
          sx,
          sy,
          cx,
          cy,
          tx: tx + (Math.random() - 0.5) * 34,
          ty: ty + (Math.random() - 0.5) * 24,
          t: Math.random() * 0.12,
          speed: 0.016 + Math.random() * 0.018,
          size: 3 + Math.random() * 4.5,
          color: PIXEL_COLORS[Math.floor(Math.random() * PIXEL_COLORS.length)],
        });
      }

      if (!rafRef.current) {
        rafRef.current = requestAnimationFrame(runLoop);
      }
    },
    [runLoop]
  );

  // Trigger burst ripple when a file lands
  const triggerSuccessBurst = useCallback(
    (clientX = null, clientY = null) => {
      const rect = containerRef.current?.getBoundingClientRect();
      const ox = rect && clientX !== null ? clientX - rect.left : null;
      const oy = rect && clientY !== null ? clientY - rect.top : null;
      spawnPixels(88, ox, oy);
      setRipple(true);
      setTimeout(() => setRipple(false), 680);
    },
    [spawnPixels]
  );

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) {
      onFileChange(dropped);
      triggerSuccessBurst(e.clientX, e.clientY);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!isDragOver) {
      setIsDragOver(true);
      spawnPixels(32);
    } else if (particlesRef.current.length < 28) {
      spawnPixels(6);
    }
  };

  const handleSelect = (e) => {
    const selected = e.target.files?.[0] || null;
    onFileChange(selected);
    if (selected) triggerSuccessBurst();
  };

  const ext = file?.name ? file.name.split(".").pop().toUpperCase() : "";

  return (
    <div
      ref={containerRef}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={() => setIsDragOver(false)}
      onClick={() => fileInputRef.current?.click()}
      className={`relative cursor-pointer overflow-hidden rounded-3xl border-2 border-dashed text-center transition-all duration-200 select-none ${
        compact ? "p-7" : "p-11"
      } ${
        isDragOver
          ? "border-glacier bg-[var(--bs-glacier-soft)] shadow-glow-glacier scale-[1.01]"
          : file
          ? "border-safe/50 bg-safe/[0.06]"
          : "border-borderline tactile-well hover:border-glacier/50 hover:bg-[var(--bs-glacier-soft)]/50"
      }`}
    >
      {/* Canvas 2D Flying Pixels Overlay */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 w-full h-full z-10"
        aria-hidden="true"
      />

      {/* Expanding Shockwave Ripple */}
      {ripple && (
        <span
          className="pointer-events-none absolute inset-0 m-auto w-24 h-24 rounded-full border-2 border-glacier/70 animate-ping z-10"
          style={{ animationDuration: "650ms", animationIterationCount: 1 }}
        />
      )}

      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept={accept}
        onChange={handleSelect}
      />

      <div className="relative z-20 flex flex-col items-center">
        {file ? (
          <div className="flex flex-col items-center gap-2.5 animate-fade-in">
            <div className="w-14 h-14 rounded-2xl bg-safe/15 border border-safe/35 flex items-center justify-center shadow-[0_0_24px_rgba(16,185,129,0.22)]">
              <CheckCircle2 size={28} className="text-safe" />
            </div>
            <div className="flex items-center gap-2 flex-wrap justify-center">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl glass-panel text-sm font-bold text-ink">
                <FileCode2 size={14} className="text-glacier" />
                {file.name}
              </span>
              {ext && (
                <span className="px-2 py-0.5 rounded-lg bg-[var(--bs-violet-soft)] border border-violet/30 text-[10px] font-mono font-bold text-violet">
                  .{ext}
                </span>
              )}
            </div>
            <p className="text-xs font-mono text-ink-muted tabular-nums">
              {(file.size / 1024).toFixed(1)} KB · Ready for pixel-verified scan
            </p>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onFileChange(null);
              }}
              className="mt-1 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-coral bg-[var(--bs-coral-soft)] hover:bg-coral hover:text-white transition-colors"
            >
              <X size={12} /> Remove File
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3.5">
            <div
              className={`w-16 h-16 rounded-2xl glass-embossed flex items-center justify-center transition-all duration-200 ${
                isDragOver
                  ? "scale-110 border-glacier/60 shadow-glow-glacier text-glacier"
                  : "text-ink-muted"
              }`}
            >
              <CloudUpload size={30} className={isDragOver ? "animate-bounce" : ""} />
            </div>
            <div>
              <p className="font-display font-bold text-base text-ink">
                {isDragOver ? "Release to stream pixels into BugShield-AI" : "Drop your codebase here"}
              </p>
              <p className="text-xs text-ink-muted mt-1">
                or click to browse · triggers live particle upload intake
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 justify-center">
              {[".py", ".js", ".ts", ".java", ".zip", ".env", ".json"].map((e) => (
                <span
                  key={e}
                  className="text-[10px] font-mono px-2 py-0.5 rounded-md glass-panel text-ink-muted"
                >
                  {e}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

