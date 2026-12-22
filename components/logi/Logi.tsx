"use client";

// Logi, the guide. This file and everything it imports is one lazy chunk; Site loads it when the page has settled.

import { useEffect, useRef } from "react";
// The drawing and the sound plug in here.
import { createActor } from "./actor";
import { clips } from "./rig";
import "./clips";
const loadAudio = () => import("./audio").then((m) => m.createAudio());

import { Controller } from "./ctl/controller";

export default function Logi({ motion }: { motion: boolean }) {
  const layer = useRef<HTMLDivElement>(null);
  const ctl = useRef<Controller | null>(null);

  useEffect(() => {
    const page = layer.current?.closest<HTMLElement>(".site");
    if (!layer.current || !page) return;
    if ("FontFace" in window && ![...document.fonts].some((f) => f.family === "Logi Hand"))
      new FontFace("Logi Hand", "url(/logi/hand.woff2) format('woff2')").load().then((f) => document.fonts.add(f), () => {});
    const c = new Controller(layer.current, page, { actor: createActor(clips), loadAudio });
    ctl.current = c;
    return () => {
      ctl.current = null;
      c.dispose();
    };
  }, []);
  useEffect(() => ctl.current?.motion(motion), [motion]);

  return <div className="logi" ref={layer} aria-hidden="true" />;
}
