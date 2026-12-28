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
      {/* the island under its own sky: the disc comes up by day, night bites a crescent out of it */}
      <svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
        <mask id={`moon-${id}`}>
          <rect width="28" height="28" fill="#fff" />
          <circle className="moon-bite" cx="21.6" cy="4.8" r="4.4" fill="#000" />
        </mask>
        <circle cx="19" cy="7.2" r="4.8" fill="currentColor" mask={`url(#moon-${id})`} />
        <path d="M8.2 6.2a4 4 0 0 1 3.4 6a3.6 3.6 0 0 1-2.4 1.4V16.2C15 16 23 16.4 27 17.8C24 21 19.5 21.2 17.4 23.2C16.2 24.6 15 26.4 14 26.4C13 26.4 12.2 24.8 10.6 23.2C8.6 21.2 4 21 1 17.8C2.8 17 4.8 16.5 7.2 16.3V13.6A3.6 3.6 0 0 1 4.8 12.2a4 4 0 0 1 3.4-6Z" fill="currentColor" />
      </svg>
    </button>
  );
}
