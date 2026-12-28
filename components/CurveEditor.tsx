"use client";

// The graph editor for the site's own motion. Drag a handle and everything on
// the page starts moving on that curve.

import CloseMark from "./CloseMark";
import { useEffect, useRef, useState } from "react";
import { DEFAULT_CURVE, PRESETS, Y_MAX, Y_MIN, getCurve, onCurve, setCurve, type Curve } from "@/lib/curve";

const W = 240; // px for x 0..1
const U = 96; // px for y 0..1
const PAD = 14;
const H = (Y_MAX - Y_MIN) * U;
const X = (x: number) => PAD + x * W;
const Y = (y: number) => PAD + (Y_MAX - y) * U;

export function useCurve() {
  const [c, set] = useState<Curve>(DEFAULT_CURVE);
  useEffect(() => {
    set(getCurve());
    return onCurve(set);
  }, []);
  return c;
}

/** The current curve as a tiny icon. */
export function CurveGlyph() {
  const c = useCurve();
  const y = (v: number) => 17 - v * 14;
  return (
    <svg viewBox="0 0 26 20" width="26" height="20" aria-hidden="true" overflow="visible">
      <path d={`M3 17C${3 + c[0] * 20} ${y(c[1])} ${3 + c[2] * 20} ${y(c[3])} 23 3`} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M3 13.6L6.4 17L3 20.4L-.4 17ZM23-.4L26.4 3L23 6.4L19.6 3Z" fill="currentColor" />
    </svg>
  );
}

export default function CurveEditor({ onCommit, onClose }: { onCommit(): void; onClose(): void }) {
  const c = useCurve();
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<0 | 1 | null>(null);
  const first = useRef<HTMLButtonElement>(null);
  const keyTimer = useRef(0);

  useEffect(() => {
    first.current?.focus({ preventScroll: true });
    return () => clearTimeout(keyTimer.current);
  }, []);

  function put(i: 0 | 1, x: number, y: number) {
    const n = [...getCurve()] as Curve;
    n[i * 2] = x;
    n[i * 2 + 1] = y;
    setCurve(n);
  }
  function move(e: React.PointerEvent) {
    if (drag.current === null || !svg.current) return;
    const r = svg.current.getBoundingClientRect();
    const k = (W + PAD * 2) / r.width;
    put(drag.current, ((e.clientX - r.left) * k - PAD) / W, Y_MAX - ((e.clientY - r.top) * k - PAD) / U);
  }
  function key(e: React.KeyboardEvent, i: 0 | 1) {
    const d: Record<string, [number, number]> = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, 0.05], ArrowDown: [0, -0.05] };
    const m = d[e.key];
    if (!m) return;
    e.preventDefault();
    put(i, c[i * 2] + m[0], c[i * 2 + 1] + m[1]);
    clearTimeout(keyTimer.current);
    keyTimer.current = window.setTimeout(onCommit, 350);
  }

  const handle = (i: 0 | 1) => (
    <g
      role="slider"
      tabIndex={0}
      className="ce-handle"
      aria-label={i ? "End handle, use the arrow keys" : "Start handle, use the arrow keys"}
      aria-valuenow={Math.round(c[i * 2 + 1] * 100)}
      aria-valuemin={Y_MIN * 100}
      aria-valuemax={Y_MAX * 100}
      aria-valuetext={`x ${c[i * 2].toFixed(2)}, y ${c[i * 2 + 1].toFixed(2)}`}
      onKeyDown={(e) => key(e, i)}
      onPointerDown={(e) => {
        drag.current = i;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={move}
      onPointerUp={() => {
        drag.current = null;
        onCommit();
      }}
      onPointerCancel={() => (drag.current = null)}
    >
      <circle cx={X(c[i * 2])} cy={Y(c[i * 2 + 1])} r="22" fill="transparent" />
      <circle className="ce-dot" cx={X(c[i * 2])} cy={Y(c[i * 2 + 1])} r="7" />
    </g>
  );

  return (
    <div className="ce" role="dialog" aria-label="Motion curve">
      <div className="ce-head">
        <h2>Motion curve</h2>
        <button type="button" className="x" onClick={onClose} aria-label="Close">
          <CloseMark />
        </button>
      </div>
      <p>Pull a handle and let go. The text, the camera and the jumps between sections all move on this curve.</p>
      <svg ref={svg} viewBox={`0 0 ${W + PAD * 2} ${H + PAD * 2}`} className="ce-graph">
        <path className="ce-grid" d={`M${X(0)} ${Y(0)}H${X(1)}M${X(0)} ${Y(1)}H${X(1)}M${X(0)} ${PAD}V${PAD + H}M${X(1)} ${PAD}V${PAD + H}`} />
        <path className="ce-arm" d={`M${X(0)} ${Y(0)}L${X(c[0])} ${Y(c[1])}M${X(1)} ${Y(1)}L${X(c[2])} ${Y(c[3])}`} />
        <path className="ce-line" d={`M${X(0)} ${Y(0)}C${X(c[0])} ${Y(c[1])} ${X(c[2])} ${Y(c[3])} ${X(1)} ${Y(1)}`} />
        {[0, 1].map((v) => (
          <path key={v} className="ce-key" d={`M${X(v)} ${Y(v) - 9}l9 9l-9 9l-9-9Z`} />
        ))}
        {handle(0)}
        {handle(1)}
      </svg>
      <div className="ce-run" aria-hidden="true">
        <i />
      </div>
      <div className="ce-presets" role="group" aria-label="Presets">
        {PRESETS.map((p, i) => (
          <button
            key={p.name}
            type="button"
            ref={i ? undefined : first}
            aria-pressed={String(p.c) === String(c)}
            onClick={() => {
              setCurve([...p.c]);
              onCommit();
            }}
          >
            {p.name}
          </button>
        ))}
      </div>
    </div>
  );
}
