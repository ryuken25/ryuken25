"use client";

import { useEffect, useState } from "react";
import { cast } from "@/lib/cast";

export const THEME_EVENT = "wyna-theme";

// The head script always resolves data-theme before paint, so it is the only
// source of truth here. The 3D scene listens for THEME_EVENT to turn day into night.
export default function ThemeToggle({ id }: { id: string }) {
  const [dark, setDark] = useState<boolean | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    setDark(root.dataset.theme === "dark");
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const follow = () => {
      let saved: string | null = null;
      try {
        saved = localStorage.getItem("wyna-theme");
      } catch {}
      if (saved) return;
      root.dataset.theme = mq.matches ? "dark" : "light";
      setDark(mq.matches);
      window.dispatchEvent(new Event(THEME_EVENT));
    };
    // there is one toggle in the header and one in the dock
    const sync = () => setDark(root.dataset.theme === "dark");
    mq.addEventListener("change", follow);
    window.addEventListener(THEME_EVENT, sync);
    return () => {
      mq.removeEventListener("change", follow);
      window.removeEventListener(THEME_EVENT, sync);
    };
  }, []);

  function flip() {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("wyna-theme", next);
    } catch {}
    setDark(next === "dark");
    window.dispatchEvent(new Event(THEME_EVENT));
    cast.emit("theme", next === "dark");
  }

  return (
    <button type="button" className="theme-toggle" onClick={flip} aria-label={dark ? "Switch to day" : "Switch to night"}>
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <mask id={`moon-${id}`}>
          <rect width="24" height="24" fill="#fff" />
          <circle className="moon-bite" cx="17" cy="8" r="7.5" fill="#000" />
        </mask>
        <circle className="orb" cx="12" cy="12" r="8.5" fill="currentColor" mask={`url(#moon-${id})`} />
        <path className="rays" d="M12 1v3M12 20v3M1 12h3M20 12h3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M19.8 4.2l-2.1 2.1M6.3 17.7l-2.1 2.1" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    </button>
  );
}
