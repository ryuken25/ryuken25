"use client";

import { useEffect, useRef, useState } from "react";

export interface EditLayer {
  id: string;
  name: string;
  handle: string;
  href: string;
  kind: string;
  text: string;
  color: string; // label color, like After Effects layer labels
  start: number; // 0..1 along the timeline
  end: number;
  keys: number[]; // keyframe positions 0..1
  look: "clip" | "sketch" | "clay" | "film";
}

const LOOP_SECONDS = 20;

function timecode(p: number) {
  const total = p * LOOP_SECONDS;
  const s = Math.floor(total);
  const f = Math.floor((total - s) * 25);
  return `0:00:${String(s).padStart(2, "0")}:${String(f).padStart(2, "0")}`;
}

export default function EditTimeline({ layers }: { layers: EditLayer[] }) {
  const [playing, setPlaying] = useState(true);
  const [p, setP] = useState(0.02);
  const [solo, setSolo] = useState<string | null>(null);
  const raf = useRef(0);
  const root = useRef<HTMLDivElement>(null);
  const visible = useRef(true);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) setPlaying(false);
    const io = new IntersectionObserver((e) => (visible.current = e[0].isIntersecting));
    if (root.current) io.observe(root.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      if (visible.current) setP((x) => (x + dt / LOOP_SECONDS) % 1);
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [playing]);

  const active =
    layers.find((l) => l.id === solo) ?? layers.find((l) => p >= l.start && p < l.end) ?? layers[0];

  function jump(l: EditLayer) {
    setSolo(null);
    // when paused, land mid-layer so the viewer shows a finished frame
    setP(l.start + (playing ? 0.002 : (l.end - l.start) * 0.7));
  }

  function scrub(e: React.PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    setSolo(null);
    setP(x);
  }

  const local = Math.min(1, Math.max(0, (p - active.start) / (active.end - active.start)));

  return (
    <div className="ae" ref={root}>
      <div className="ae-bar">
        <span className="ae-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="ae-title">wyna_edits.aep</span>
        <span className="ae-menu" aria-hidden="true">
          Composition: {active.handle}
        </span>
      </div>

      <div className="ae-main">
        <div className="ae-viewer">
          <div className={`ae-frame look-${active.look}`} style={{ ["--lc" as string]: active.color, ["--k" as string]: local }}>
            <div className="ae-safe" aria-hidden="true" />
            <div className="ae-art" aria-hidden="true">
              {active.look === "clip" && (
                <>
                  <span className="clip-a" />
                  <span className="clip-b" />
                  <span className="clip-cut" />
                </>
              )}
              {active.look === "sketch" && (
                <svg viewBox="0 0 100 100" className="sketch-svg">
                  <circle cx="50" cy="56" r="20" pathLength="1" />
                  <path d="M50 36 V22" pathLength="1" />
                  <circle cx="50" cy="19" r="3.5" className="dotfill" />
                  <circle cx="43" cy="53" r="2.2" className="dotfill" />
                  <circle cx="57" cy="53" r="2.2" className="dotfill" />
                  <path d="M43 62 Q50 68 57 62" pathLength="1" />
                  <rect x="64" y="66" width="14" height="14" className="cube" />
                </svg>
              )}
              {active.look === "clay" && (
                <>
                  <span className="blob b1" />
                  <span className="blob b2" />
                  <span className="blob b3" />
                </>
              )}
              {active.look === "film" && (
                <>
                  <span className="film-sky" />
                  <span className="film-sun" />
                  <span className="film-hill" />
                </>
              )}
            </div>
            <div className="ae-caption">
              <span>{active.name}</span>
            </div>
          </div>
          <p className="ae-tc">
            {timecode(p)} <span>25 fps · 1080×1920</span>
          </p>
        </div>

        <div className="ae-panel">
          <p className="ae-panel-label">Layer</p>
          <h3>{active.name}</h3>
          <p className="ae-kind" style={{ color: active.color }}>
            {active.kind}
          </p>
          <p className="ae-text">{active.text}</p>
          <a className="ae-link" href={active.href} target="_blank" rel="noopener noreferrer">
            Open {active.handle} ↗
          </a>
        </div>
      </div>

      <div className="ae-timeline">
        <div className="ae-controls">
          <button type="button" onClick={() => setPlaying((x) => !x)} aria-label={playing ? "Pause" : "Play"}>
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
          <span className="ae-tc-small">{timecode(p)}</span>
        </div>
        <div className="ae-ruler" onPointerDown={scrub} role="presentation">
          {Array.from({ length: 11 }, (_, i) => (
            <span key={i} style={{ left: `${i * 10}%` }}>
              {i * 2}s
            </span>
          ))}
          <i className="ae-head" style={{ left: `${p * 100}%` }} />
        </div>

        <ol className="ae-layers">
          {layers.map((l, i) => {
            const on = l.id === active.id;
            return (
              <li key={l.id} className={on ? "on" : undefined}>
                <button type="button" className="ae-layer-name" onClick={() => jump(l)} aria-pressed={on}>
                  <span className="ae-eye" aria-hidden="true">
                    ◉
                  </span>
                  <span className="ae-label" style={{ background: l.color }} aria-hidden="true" />
                  <span className="ae-num">{i + 1}</span>
                  <span className="ae-lname">{l.handle}</span>
                </button>
                <div className="ae-track" onPointerDown={scrub}>
                  <span
                    className="ae-clip"
                    style={{ left: `${l.start * 100}%`, width: `${(l.end - l.start) * 100}%`, ["--lc" as string]: l.color }}
                  >
                    {l.keys.map((k) => (
                      <i key={k} className="ae-key" style={{ left: `${k * 100}%` }} />
                    ))}
                  </span>
                  <i className="ae-head" style={{ left: `${p * 100}%` }} />
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
