"use client";

// The switch for Logi in the dock: come or go, sound on or off.

import { useEffect, useRef, useState } from "react";
import { prefs, type Prefs } from "./prefs";

export default function LogiMenu() {
  const [open, setOpen] = useState(false);
  const [p, setP] = useState<Prefs>({ show: true, sound: false });
  const box = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setP(prefs.get());
    return prefs.on(setP);
  }, []);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      btn.current?.focus({ preventScroll: true });
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div
      className="logi-menu"
      ref={box}
      onBlur={(e) => {
        if (e.relatedTarget && !box.current?.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <button type="button" className="motion-btn" ref={btn} onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="logi-opts" aria-label="Logi, the guide">
        {/* his fringe, his glasses */}
        <svg viewBox="0 0 26 24" width="26" height="24" aria-hidden="true" className={p.show ? undefined : "away"}>
          <path d="M3 13C2 5 7 2 13 2c1-1 3-2 4-1-1 0-1 1-1 1 5 1 8 4 7 11l-2-4-2 3-2-4-3 4-3-4-3 4-2-3z" fill="currentColor" />
          <path d="M5 14h7v3a3.5 3.5 0 0 1-7 0zM14 14h7v3a3.5 3.5 0 0 1-7 0zM12 15h2" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
        <span aria-hidden="true">Logi</span>
      </button>
      <div className="logi-opts" id="logi-opts" role="group" aria-label="Logi" hidden={!open}>
        <button type="button" role="switch" aria-checked={p.show} onClick={() => prefs.set({ show: !p.show })}>
          Show Logi
          <i aria-hidden="true" />
        </button>
        <button type="button" role="switch" aria-checked={p.sound && p.show} disabled={!p.show} onClick={() => prefs.set({ sound: !p.sound })}>
          Sound
          <i aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
