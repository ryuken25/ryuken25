"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { worldSpots, type SpotId } from "@/data/world";
import type { WorldApi } from "./world/scene";

type Status = "idle" | "loading" | "ready" | "nogl";

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export default function World() {
  const frame = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const api = useRef<WorldApi | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [sel, setSel] = useState<SpotId | null>(null);
  const [phase, setPhase] = useState("Morning");

  // Load three.js only when the island is close to the viewport.
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    let started = false;
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.some((e) => e.isIntersecting);
        if (vis && !started) {
          started = true;
          if (!hasWebGL()) {
            setStatus("nogl");
            return;
          }
          setStatus("loading");
          import("./world/scene").then((m) => {
            if (!stage.current || !tip.current) return;
            const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            api.current = m.createWorld(
              stage.current,
              tip.current,
              { onSelect: (id) => setSel(id), onPhase: setPhase },
              { reduced }
            );
            setStatus("ready");
          });
        }
        api.current?.setPaused(!vis || document.hidden);
      },
      { rootMargin: "200px 0px" }
    );
    io.observe(el);
    const onVis = () => api.current?.setPaused(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      api.current?.dispose();
      api.current = null;
    };
  }, []);

  const choose = useCallback((id: SpotId | null) => {
    setSel(id);
    api.current?.focus(id);
  }, []);

  useEffect(() => {
    if (!sel) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && choose(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sel, choose]);

  const spot = worldSpots.find((s) => s.id === sel);
  const tipData = Object.fromEntries(worldSpots.map((s) => [s.id, s.name]));

  return (
    <div className="world" ref={frame}>
      <div className="world-stage" ref={stage} data-status={status}>
        <div
          className="world-tip"
          ref={tip}
          aria-hidden="true"
          {...Object.fromEntries(Object.entries(tipData).map(([k, v]) => [`data-${k}`, v]))}
        />

        <div className="world-top">
          <p className="world-hint">
            {status === "nogl"
              ? "Your browser can't draw the 3D island, but everything on it is listed below."
              : "Drag to turn the island. Tap anything on it."}
          </p>
          {status === "ready" && (
            <button type="button" className="world-time" onClick={() => api.current?.skipTime()}>
              <span className="dot" aria-hidden="true" />
              {phase}
              <span className="world-time-cta">Skip ahead</span>
            </button>
          )}
        </div>

        {status === "loading" && <p className="world-loading">Building the island…</p>}

        {spot && (
          <div className="world-card" role="dialog" aria-label={spot.name}>
            <button type="button" className="world-close" onClick={() => choose(null)} aria-label="Close">
              <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
                <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.6" />
              </svg>
            </button>
            <p className="wc-kind">{spot.kind}</p>
            <h3>{spot.name}</h3>
            <p className="wc-object">{spot.object}</p>
            <p className="wc-text">{spot.text}</p>
            <p className="wc-links">
              {spot.link && (
                <a
                  href={spot.link.href}
                  target={spot.link.href.startsWith("http") ? "_blank" : undefined}
                  rel="noopener noreferrer"
                  className="wc-primary"
                >
                  {spot.link.label} ↗
                </a>
              )}
              {spot.jump && (
                <a href={spot.jump.href} onClick={() => choose(null)}>
                  {spot.jump.label}
                </a>
              )}
            </p>
          </div>
        )}
      </div>

      <ul className="world-list" aria-label="Things on the island">
        {worldSpots.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              aria-pressed={sel === s.id}
              onClick={() => choose(sel === s.id ? null : s.id)}
            >
              {s.name}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
