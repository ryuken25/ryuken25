"use client";

import { useEffect, useRef } from "react";

// On devices with a real mouse, hovering a project row that has a screenshot
// floats that screenshot next to the cursor. One image element, moved with
// transforms, so it never re-renders React while the mouse moves.
export default function HoverPreview({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    const b = box.current;
    const i = img.current;
    if (!el || !b || !i) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    let x = 0;
    let y = 0;
    let tx = 0;
    let ty = 0;
    let raf = 0;
    let visible = false;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const loop = () => {
      tx += (x - tx) * (still ? 1 : 0.2);
      ty += (y - ty) * (still ? 1 : 0.2);
      b.style.transform = `translate3d(${tx + 28}px, ${ty - 90}px, 0)`;
      if (visible) raf = requestAnimationFrame(loop);
    };

    const onMove = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      const row = (e.target as HTMLElement).closest<HTMLElement>("[data-shot]");
      const open = row?.closest("details")?.open;
      if (row && !open) {
        const src = row.dataset.shot!;
        if (i.getAttribute("src") !== src) i.setAttribute("src", src);
        if (!visible) {
          visible = true;
          tx = x;
          ty = y;
          b.classList.add("on");
          raf = requestAnimationFrame(loop);
        }
      } else if (visible) {
        visible = false;
        b.classList.remove("on");
        cancelAnimationFrame(raf);
      }
    };

    const onLeave = () => {
      visible = false;
      b.classList.remove("on");
      cancelAnimationFrame(raf);
    };

    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("click", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("click", onLeave);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={root}>
      {children}
      <div ref={box} className="hover-shot" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={img} alt="" width={1280} height={800} />
      </div>
    </div>
  );
}
