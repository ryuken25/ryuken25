"use client";

// The page as a timeline: five keyframes, one playhead. It is the navigation
// on every screen size, and it can be dragged to scrub through the site.

import { forwardRef, useImperativeHandle, useRef } from "react";
import { CurveGlyph } from "./CurveEditor";
import ThemeToggle from "./ThemeToggle";
import LogiMenu from "./logi/ctl/LogiMenu";

export interface DockKey {
  id: string;
  label: string;
}
export interface DockHandle {
  set(p: number): void;
}

interface Props {
  keys: readonly DockKey[];
  active: number;
  marks: number[]; // small ticks, 0..1
  onJump(i: number): void;
  onScrub(p: number): void;
  onMotion(): void;
  motionOpen: boolean;
}

export default forwardRef<DockHandle, Props>(function Dock({ keys, active, marks, onJump, onScrub, onMotion, motionOpen }, ref) {
  const rail = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLElement>(null);
  const drag = useRef<{ x: number; on: boolean } | null>(null);
  const swallow = useRef(false);
  useImperativeHandle(ref, () => ({
    set: (p) => rail.current?.style.setProperty("--p", String(p)),
  }));

  function move(e: React.PointerEvent) {
    const d = drag.current;
    if (!d || !rail.current) return;
    if (!d.on && Math.abs(e.clientX - d.x) > 5) {
      d.on = true;
      rail.current.setPointerCapture(e.pointerId);
      rail.current.classList.add("scrub");
    }
    if (!d.on) return;
    const r = rail.current.getBoundingClientRect();
    onScrub(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)));
  }
  function up() {
    swallow.current = !!drag.current?.on;
    drag.current = null;
    rail.current?.classList.remove("scrub");
    setTimeout(() => (swallow.current = false), 0);
  }

  return (
    <div className="dock">
      <nav aria-label="Sections">
        <div
          className="rail"
          ref={rail}
          onPointerDown={(e) => e.button === 0 && (drag.current = { x: e.clientX, on: false })}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onDragStart={(e) => e.preventDefault()}
        >
          {marks.map((m, i) => (
            <span key={i} className="tick" style={{ left: `${m * 100}%` }} aria-hidden="true" />
          ))}
          {keys.map((k, i) => (
            <a
              key={k.id}
              href={`#${k.id}`}
              style={{ left: `${(i / (keys.length - 1)) * 100}%` }}
              className={i === 0 ? "first" : i === keys.length - 1 ? "last" : undefined}
              aria-current={i === active ? "location" : undefined}
              onClick={(e) => {
                e.preventDefault();
                if (!swallow.current) onJump(i);
              }}
            >
              <i aria-hidden="true" />
              {k.label}
            </a>
          ))}
          <i className="playhead" ref={head} aria-hidden="true" />
        </div>
      </nav>
      <button type="button" className="motion-btn" onClick={onMotion} aria-expanded={motionOpen} aria-label="Edit the motion curve">
        <CurveGlyph />
        <span aria-hidden="true">Motion</span>
      </button>
      <LogiMenu />
      <ThemeToggle id="dock" />
    </div>
  );
});
