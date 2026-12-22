"use client";

import { useEffect, useRef, useState } from "react";
import { createAudio } from "@/components/logi/audio";
import type { LogiAudio } from "@/components/logi/contract";

const box = { padding: "10px 14px", border: "1px solid currentColor", borderRadius: 8, background: "none", color: "inherit", font: "inherit", cursor: "pointer" };
const row = { display: "flex", flexWrap: "wrap", gap: 8, margin: "20px 0" } as const;

export default function Lab() {
  const audio = useRef<LogiAudio | null>(null);
  const [names, setNames] = useState<string[]>([]);
  const [on, setOn] = useState(false);
  const [ducked, setDucked] = useState(false);
  const [stress, setStress] = useState(false);

  useEffect(() => {
    const a = createAudio();
    audio.current = a;
    setNames(a.names);
    return () => a.dispose();
  }, []);

  useEffect(() => {
    if (!stress) return;
    const id = setInterval(() => {
      audio.current?.play("stepRun");
      audio.current?.play(names[Math.floor(Math.random() * names.length)], { volume: 0.4 + Math.random() * 0.6 });
    }, 16);
    const end = setTimeout(() => setStress(false), 5000);
    return () => {
      clearInterval(id);
      clearTimeout(end);
    };
  }, [stress, names]);

  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: "64px 20px" }}>
      <h1 style={{ fontSize: 32 }}>Logi sound lab</h1>
      <div style={row}>
        <button style={box} aria-pressed={on} onClick={() => { audio.current?.setEnabled(!on); setOn(!on); }}>
          {on ? "Disable" : "Enable"}
        </button>
        <button style={box} aria-pressed={ducked} onClick={() => { audio.current?.duck(!ducked); setDucked(!ducked); }}>
          {ducked ? "Unduck" : "Duck"}
        </button>
        <button style={box} aria-pressed={stress} onClick={() => setStress(!stress)}>
          {stress ? "Stop stress" : "Stress"}
        </button>
      </div>
      <div style={row}>
        {names.map((n) => (
          <button key={n} data-sound={n} style={box} onClick={() => audio.current?.play(n)}>
            {n}
          </button>
        ))}
      </div>
    </main>
  );
}
