import { useCallback, useRef, useState } from "react";

/**
 * Tactile Skeuomorphic Rotary Dial Control (Ref #4 Principle)
 * Reimagined in anodized Ink Navy / Pearl White with Glacier Blue & Electric Coral LED arc.
 * Supports pointer dragging, clicking arc ticks, and keyboard Left/Right arrows.
 */
export default function RotaryDial({
  value = 80,
  min = 10,
  max = 100,
  step = 1,
  size = 148,
  label = "Target Gate",
  onChange,
}) {
  const dialRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const clamped = Math.max(min, Math.min(max, Number(value) || min));
  const ratio = (clamped - min) / (max - min);
  // Sweep angle from -135 deg to +135 deg (270 deg range)
  const angle = -135 + ratio * 270;

  const radius = size / 2 - 14;
  const center = size / 2;
  const tickCount = 25;

  const accentColor =
    clamped >= 75 ? "var(--bs-safe)" : clamped >= 45 ? "var(--bs-glacier)" : "var(--bs-coral)";

  const updateFromPointer = useCallback(
    (clientX, clientY) => {
      const rect = dialRef.current?.getBoundingClientRect();
      if (!rect || !onChange) return;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      // Angle where 0 is straight up (12 o'clock)
      let deg = (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI + 90;
      if (deg > 180) deg -= 360;
      // Clamp to [-135, +135]
      const clampedDeg = Math.max(-135, Math.min(135, deg));
      const newRatio = (clampedDeg + 135) / 270;
      const rawVal = min + newRatio * (max - min);
      const stepped = Math.round(rawVal / step) * step;
      onChange(Math.max(min, Math.min(max, stepped)));
    },
    [min, max, step, onChange]
  );

  const onPointerDown = (e) => {
    e.preventDefault();
    setDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    updateFromPointer(e.clientX, e.clientY);
  };

  const onPointerMove = (e) => {
    if (!dragging) return;
    updateFromPointer(e.clientX, e.clientY);
  };

  const onPointerUp = (e) => {
    setDragging(false);
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  const onKeyDown = (e) => {
    if (!onChange) return;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      onChange(Math.min(max, clamped + step * (e.shiftKey ? 5 : 1)));
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      onChange(Math.max(min, clamped - step * (e.shiftKey ? 5 : 1)));
    }
  };

  return (
    <div className="flex flex-col items-center gap-2 select-none">
      <div
        ref={dialRef}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={clamped}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onKeyDown={onKeyDown}
        className={`relative rounded-full tactile-well flex items-center justify-center touch-none focus:outline-none focus-visible:ring-2 focus-visible:ring-glacier/60 ${
          dragging ? "cursor-grabbing" : "cursor-grab"
        }`}
        style={{ width: size, height: size }}
      >
        {/* LED Tick Ring */}
        <svg width={size} height={size} className="absolute inset-0 pointer-events-none">
          {Array.from({ length: tickCount }).map((_, i) => {
            const tickRatio = i / (tickCount - 1);
            const tickDeg = -135 + tickRatio * 270 - 90;
            const rad = (tickDeg * Math.PI) / 180;
            const active = tickRatio <= ratio + 0.001;
            const x1 = center + Math.cos(rad) * (radius + 2);
            const y1 = center + Math.sin(rad) * (radius + 2);
            const x2 = center + Math.cos(rad) * (radius + (i % 6 === 0 ? 10 : 7));
            const y2 = center + Math.sin(rad) * (radius + (i % 6 === 0 ? 10 : 7));
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={active ? accentColor : "var(--bs-border-strong)"}
                strokeWidth={i % 6 === 0 ? 2.6 : 1.6}
                strokeLinecap="round"
                style={{
                  filter: active ? `drop-shadow(0 0 4px ${accentColor})` : undefined,
                  transition: "stroke 180ms ease",
                }}
              />
            );
          })}
        </svg>

        {/* Tactile 3D Embossed Knob Body */}
        <div
          className="relative rounded-full glass-embossed noise-overlay flex items-center justify-center transition-shadow"
          style={{
            width: size * 0.66,
            height: size * 0.66,
            transform: `rotate(${angle}deg)`,
            boxShadow: dragging
              ? `0 6px 18px rgba(2,6,18,0.55), 0 0 22px ${accentColor}, inset 0 1px 0 var(--bs-bevel-top)`
              : "var(--bs-shadow-embossed)",
          }}
        >
          {/* Indicator Pip on Knob Rim */}
          <span
            className="absolute top-2.5 w-2 h-3.5 rounded-full"
            style={{
              background: accentColor,
              boxShadow: `0 0 10px ${accentColor}`,
            }}
          />
        </div>

        {/* Upright Center Readout */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span
            className="font-mono text-2xl font-bold leading-none tabular-nums"
            style={{ color: accentColor }}
          >
            {clamped}
          </span>
          <span className="text-[9px] font-mono uppercase tracking-[0.14em] text-ink-muted mt-1">
            GATE
          </span>
        </div>
      </div>

      {label && (
        <span className="text-[11px] font-semibold text-ink-muted tracking-wide">
          {label} <span className="font-mono text-[10px] opacity-70">(drag knob)</span>
        </span>
      )}
    </div>
  );
}

