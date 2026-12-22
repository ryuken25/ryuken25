"use client";

// An After Effects style timeline. Drag the playhead to scrub, drag a clip
// to move it in time, click a layer name to jump to it.

import { useEffect, useMemo, useRef, useState } from "react";
import { cast } from "@/lib/cast";

export interface TLayer {
  id: string;
  label: string;
  color: string;
  start: number; // 0..1
  end: number;
  keys: number[]; // 0..1 inside the clip
}

interface Props {
  title: string;
  layers: TLayer[];
  p: number;
  timecode: string;
  ticks: { at: number; label: string }[];
  onScrub(p: number): void;
  onLayer?(l: TLayer): void;
  onActive?(id: string | null, at: number): void;
  playing?: boolean;
  onPlay?(): void;
  /** clips stay where they are; only the playhead moves */
  locked?: boolean;
}

export default function Timeline({ title, layers, p, timecode, ticks, onScrub, onLayer, onActive, playing, onPlay, locked }: Props) {
  const [offs, setOffs] = useState<Record<string, number>>({});
  const drag = useRef<{ id: string; x: number; orig: number; w: number; moved: boolean } | null>(null);
  const scrubbing = useRef(false);
  const last = useRef({ x: 0, t: 0, v: 0 }); // how fast the playhead is dragged, for whoever is riding it

  const placed = useMemo(
    () => layers.map((l) => ({ ...l, start: l.start + (offs[l.id] ?? 0), end: l.end + (offs[l.id] ?? 0) })),
    [layers, offs]
  );
  const hit = placed.find((l) => p >= l.start && p < l.end);
  const active = hit?.id ?? null;
  const at01 = hit ? (p - hit.start) / (hit.end - hit.start) : 0;
  const moved = Object.values(offs).some((v) => Math.abs(v) > 0.001);

  useEffect(() => {
    onActive?.(active, at01);
  }, [active, at01, onActive]);

  function at(e: React.PointerEvent, el: HTMLElement) {
    const r = el.getBoundingClientRect();
    return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
  }

  /** tell the cast where the playhead is; the timeline itself does not depend on it */
  function report(e: React.PointerEvent, el: HTMLElement) {
    const r = el.getBoundingClientRect();
    const x = Math.min(r.right, Math.max(r.left, e.clientX));
    const l = last.current;
    const dt = Math.max(8, e.timeStamp - l.t);
    l.v = l.t ? l.v * 0.7 + (Math.abs(x - l.x) / r.width / dt) * 300 : 0; // widths a second
    l.x = x;
    l.t = e.timeStamp;
    cast.emit("clip:scrub", { x, y: r.top, fast: l.v > 1.4 });
  }

  function scrubDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    scrubbing.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    onScrub(at(e, e.currentTarget));
    last.current.t = 0;
    report(e, e.currentTarget);
  }
  function scrubMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!scrubbing.current) return;
    onScrub(at(e, e.currentTarget));
    report(e, e.currentTarget);
  }
  function scrubUp() {
    if (scrubbing.current) cast.emit("clip:release");
    scrubbing.current = false;
  }

  function clipDown(e: React.PointerEvent<HTMLSpanElement>, l: TLayer) {
    if (e.button !== 0 || locked) return; // a locked clip is just track, so the scrub handler takes it
    e.stopPropagation();
    const track = e.currentTarget.parentElement!;
    drag.current = { id: l.id, x: e.clientX, orig: offs[l.id] ?? 0, w: track.getBoundingClientRect().width, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function clipMove(e: React.PointerEvent<HTMLSpanElement>, l: TLayer) {
    const d = drag.current;
    if (!d || d.id !== l.id) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 3 && !locked) d.moved = true;
    if (!d.moved) return;
    const off = Math.min(1 - l.end, Math.max(-l.start, d.orig + dx / d.w));
    setOffs((o) => ({ ...o, [l.id]: off }));
  }
  function clipUp(l: TLayer) {
    const d = drag.current;
    drag.current = null;
    if (d && !d.moved) {
      const pl = placed.find((x) => x.id === l.id)!;
      onLayer ? onLayer(pl) : onScrub(pl.start + 0.002);
    }
  }

  function key(e: React.KeyboardEvent) {
    const step = e.shiftKey ? 0.1 : 0.02;
    if (e.key === "ArrowRight") onScrub(Math.min(1, p + step));
    else if (e.key === "ArrowLeft") onScrub(Math.max(0, p - step));
    else if (e.key === "Home") onScrub(0);
    else if (e.key === "End") onScrub(1);
    else return;
    e.preventDefault();
  }

  return (
    <div className={`tl${locked ? " locked" : ""}`} data-logi-ground="tl" data-logi-side="0.35" data-logi-clip={active ?? ""}>
      <div className="tl-bar">
        <span className="tl-title">{title}</span>
        <span className="tl-hint">{locked ? "Drag to move through the years" : "Drag the playhead, or move a clip"}</span>
        {moved && (
          <button type="button" className="tl-reset" onClick={() => setOffs({})}>
            Reset clips
          </button>
        )}
      </div>
      <div className="tl-head">
        <div className="tl-ctrl">
          {onPlay && (
            <button type="button" onClick={onPlay} aria-label={playing ? "Pause" : "Play"}>
              {playing ? (
                <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
                  <path d="M3 2h2v8H3zM7 2h2v8H7z" fill="currentColor" />
                </svg>
              ) : (
                <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
                  <path d="M3 2l7 4-7 4z" fill="currentColor" />
                </svg>
              )}
            </button>
          )}
          <span className="tl-tc">{timecode}</span>
        </div>
        <div
          className="tl-ruler"
          onPointerDown={scrubDown}
          onPointerMove={scrubMove}
          onPointerUp={scrubUp}
          onPointerCancel={scrubUp}
          onKeyDown={key}
          role="slider"
          tabIndex={0}
          aria-label="Playhead"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(p * 100)}
          aria-valuetext={timecode}
        >
          {ticks.map((t) => (
            <span key={t.label} style={{ left: `${t.at * 100}%` }}>
              {t.label}
            </span>
          ))}
          <i className="tl-head-mark" data-logi-target="playhead" style={{ left: `${p * 100}%` }} />
        </div>
      </div>
      <ol className="tl-layers">
        {placed.map((l, i) => {
          const on = p >= l.start && p < l.end;
          return (
            <li key={l.id} className={on ? "on" : undefined}>
              <button
                type="button"
                className="tl-name"
                onClick={() => (onLayer ? onLayer(l) : onScrub(l.start + 0.002))}
                aria-pressed={on}
              >
                <span className="tl-label" style={{ background: l.color }} aria-hidden="true" />
                <span className="tl-num">{i + 1}</span>
                <span className="tl-lname">{l.label}</span>
              </button>
              <div className="tl-track" onPointerDown={scrubDown} onPointerMove={scrubMove} onPointerUp={scrubUp} onPointerCancel={scrubUp}>
                <span
                  className="tl-clip"
                  style={{ left: `${l.start * 100}%`, width: `${(l.end - l.start) * 100}%`, ["--lc" as string]: l.color }}
                  onPointerDown={(e) => clipDown(e, l)}
                  onPointerMove={(e) => clipMove(e, l)}
                  onPointerUp={() => clipUp(l)}
                  onPointerCancel={() => (drag.current = null)}
                  title={locked ? undefined : "Drag to move this clip"}
                >
                  {l.keys.map((k) => (
                    <i key={k} className="ae-key" style={{ left: `${k * 100}%` }} />
                  ))}
                </span>
                <i className="tl-line" style={{ left: `${p * 100}%` }} />
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
