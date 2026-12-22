"use client";

// Logi, the guide. This file and everything it imports is one lazy chunk; Site loads it when the page has settled.

import { useEffect, useRef } from "react";
// The drawing and the sound plug in here.
import { createActor } from "./actor";
import { clips } from "./rig";
import "./clips/hero";
const loadAudio = () => import("./audio").then((m) => m.createAudio());

import { Controller } from "./ctl/controller";

export default function Logi({ motion }: { motion: boolean }) {
  const layer = useRef<HTMLDivElement>(null);
  const ctl = useRef<Controller | null>(null);
  const open = useRef(motion);

  useEffect(() => {
    const page = layer.current?.closest<HTMLElement>(".site");
    if (!layer.current || !page) return;
    if ("FontFace" in window && ![...document.fonts].some((f) => f.family === "Logi Hand"))
      new FontFace("Logi Hand", "url(/logi/hand.woff2) format('woff2')").load().then((f) => document.fonts.add(f), () => {});
    // measuring the page and the first drawing get a quiet moment of their own
    let c: Controller | null = null;
    const boot = () => {
      if (!layer.current) return;
      ctl.current = c = new Controller(layer.current, page, { actor: createActor(clips), loadAudio });
      if (open.current) c.motion(true);
      import("./clips/more").catch(() => {}); // without it he skips those scenes
    };
    const idle = "requestIdleCallback" in window ? window.requestIdleCallback(boot, { timeout: 500 }) : setTimeout(boot, 30);
    return () => {
      if ("cancelIdleCallback" in window) window.cancelIdleCallback(idle as number);
      else clearTimeout(idle as number);
      ctl.current = null;
      c?.dispose();
    };
  }, []);

  useEffect(() => {
    open.current = motion;
    ctl.current?.motion(motion);
  }, [motion]);

  return <div className="logi" ref={layer} aria-hidden="true" />;
}
