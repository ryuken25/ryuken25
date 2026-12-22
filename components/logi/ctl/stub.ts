// Stand-ins for the drawing (LogiActor) and the sound (LogiAudio), so the controller can be built and tested alone.
// Not shipped: components/logi/Logi.tsx picks the real ones.

import type { Cue, Facing, LogiActor, LogiAudio, PlayOpts } from "../contract";

const T: Record<string, number> = {
  anticipate: 0.13, land: 0.2, recover: 0.26, slip: 0.36, splat: 0.7, getUp: 0.6, brake: 0.28, turn: 0.2, climb: 0.5, hang: 0.25, pullUp: 0.38,
  wake: 0.7, poofOut: 0.32, poofIn: 0.36, dizzy: 1.3, glasses: 0.9, wave: 1.4, intro: 1.8, balance: 1.5, lookDown: 0.9, cautious: 0.9, runUp: 0.3,
  envelope: 1.8, throw: 0.9, pointL: 1.4, pointR: 1.4, planned: 1.2, study: 2, kanji: 1.8, eureka: 1.2, hungry: 1.8, eat: 2, scan: 1.6, ordered: 1.4,
  clapper: 1.3, cameraOp: 2, thatsMe: 1.8, rest: 2.4, present: 1.8, returnGrab: 0.7, returnArrive: 0.6, flashlight: 2.4, coverEyes: 0.9, shades: 1.3,
  waveTirta: 1.4, benReact: 1.4, embarrassed: 1.2, celebrate: 1.3, please: 2.2, peek: 1, duck: 0.5, tapped: 0.8, shrug: 1.1,
};
const LOOPS = ["idle", "walk", "run", "runBack", "air", "panic", "sit", "sleep", "ride"];
const CUES: Record<string, [number, Cue][]> = {
  glasses: [[0.4, { type: "sfx", name: "glasses" }]],
  envelope: [[0.7, { type: "fx", name: "envelope:open" }]],
  scan: [[0.8, { type: "fx", name: "scan" }]],
};

export function createActor(): LogiActor {
  const el = document.createElement("canvas");
  const g = el.getContext("2d")!;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  let H = 130;
  let clip = "idle";
  let t = 0;
  let dur = Infinity;
  let loop = true;
  let power = 1;
  let speed = 1;
  let face: Facing = 1;
  let done: (() => void) | undefined;
  let cue: (c: Cue) => void = () => {};
  let look: { x: number; y: number } | null = null;
  let vel = { vx: 0, vy: 0, grounded: true };
  let feet = 0;
  let drawn = "";
  let reduced = false;
  const box = (h: number) => ({ w: h * 1.6, h: h * 1.7, footX: h * 0.8, footY: h * 1.55 });

  function draw() {
    const b = box(H);
    const k = Math.floor(t * 12);
    const sig = [clip, reduced ? 0 : k, H, face, look?.x.toFixed(1), Math.round(vel.vy)].join();
    if (sig === drawn) return;
    drawn = sig;
    if (el.width !== Math.round(b.w * dpr)) {
      el.width = Math.round(b.w * dpr);
      el.height = Math.round(b.h * dpr);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, b.w, b.h);
    let sx = 1;
    let sy = 1;
    let rot = 0;
    const p = Math.min(1, t / dur);
    if (clip === "land") (sy = 1 - 0.35 * power * Math.sin(Math.PI * p)), (sx = 2 - sy);
    if (clip === "anticipate") (sy = 0.8), (sx = 1.15);
    if (clip === "splat") (sy = 0.3), (sx = 1.4);
    if (clip === "air") (sy = 1.06), (rot = vel.vx * 0.03);
    if (clip === "panic") rot = Math.sin(t * 14) * 0.5;
    if (clip === "slip") rot = -0.5 * p * face;
    if (clip === "sit" || clip === "sleep" || clip === "rest") sy = 0.7;
    if (clip === "poofOut") sx = sy = 1 - p;
    if (clip === "poofIn") sx = sy = p;
    if (clip === "pullUp") sy = 0.7 + 0.3 * p;
    const bob = clip === "walk" || clip === "run" ? Math.abs(Math.sin(feet * 5)) * H * 0.03 : 0;
    g.translate(b.footX, b.footY - bob);
    g.rotate(rot);
    g.scale(sx, sy);
    g.lineWidth = H * 0.025;
    g.strokeStyle = "#191815";
    g.lineJoin = "round";
    const step = clip === "walk" || clip === "run" ? Math.sin(feet * 5) * H * 0.12 : H * 0.1;
    g.beginPath();
    g.moveTo(0, -H * 0.3);
    g.lineTo(-step, 0);
    g.moveTo(0, -H * 0.3);
    g.lineTo(step, 0);
    g.stroke();
    g.fillStyle = "#6f8096";
    g.beginPath();
    g.roundRect(-H * 0.15, -H * 0.6, H * 0.3, H * 0.34, H * 0.08);
    g.fill();
    g.stroke();
    g.fillStyle = "#f6c9a5";
    g.beginPath();
    g.arc(0, -H * 0.79, H * 0.19, 0, 7);
    g.fill();
    g.stroke();
    g.beginPath(); // nose = facing
    g.moveTo(face * H * 0.17, -H * 0.84);
    g.lineTo(face * H * 0.27, -H * 0.78);
    g.lineTo(face * H * 0.17, -H * 0.73);
    g.stroke();
    g.fillStyle = "#191815";
    g.beginPath();
    g.arc(face * H * 0.06 + (look ? Math.max(-1, Math.min(1, look.x)) * H * 0.04 : 0), -H * 0.8, H * 0.03, 0, 7);
    g.fill();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.strokeStyle = "#e0312f"; // the foot line
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(b.footX - H * 0.2, b.footY);
    g.lineTo(b.footX + H * 0.2, b.footY);
    g.stroke();
    g.font = `600 ${Math.max(10, H * 0.1)}px sans-serif`;
    g.textAlign = "center";
    g.lineWidth = 3;
    g.strokeStyle = "#fff";
    g.strokeText(clip, b.footX, b.footY - H * 1.12);
    g.fillText(clip, b.footX, b.footY - H * 1.12);
  }

  const actor: LogiActor = {
    el,
    layout: box,
    setHeight(h) {
      H = h;
      const b = box(h);
      el.style.width = `${b.w}px`;
      el.style.height = `${b.h}px`;
      draw();
    },
    play(name, o: PlayOpts = {}) {
      if (o.facing) face = o.facing;
      if (name === clip && loop && (o.loop ?? LOOPS.includes(name))) return;
      clip = name;
      t = 0;
      loop = o.loop ?? LOOPS.includes(name);
      dur = T[name] ?? 0.8;
      power = o.power ?? 1;
      speed = o.speed ?? 1;
      done = o.onDone;
    },
    get clip() {
      return clip;
    },
    get busy() {
      return !loop && t < dur;
    },
    setMotion(m) {
      vel = m;
    },
    lookAt(p) {
      look = p;
    },
    onCue(fn) {
      cue = fn;
    },
    update(dt) {
      const t0 = t;
      t += dt * speed;
      for (const [at, c] of CUES[clip] ?? []) if (t0 < at && t >= at) cue(c);
      const f0 = Math.floor(feet * 1.6);
      feet += Math.abs(vel.vx) * dt;
      if ((clip === "walk" || clip === "run") && Math.floor(feet * 1.6) !== f0) cue({ type: "step" });
      if (!loop && t0 < dur && t >= dur) {
        const f = done;
        done = undefined;
        f?.();
      }
      draw();
      return !(loop && (clip === "idle" || clip === "sit" || clip === "sleep") && t > 6) && !(reduced && t > 0.5);
    },
    setReduced(on) {
      reduced = on;
    },
    dispose() {
      el.remove();
    },
    clips: [...Object.keys(T), ...LOOPS],
  };
  return actor;
}

export function createAudio(): LogiAudio {
  let on = false;
  const log: string[] = [];
  (window as unknown as { __sfx?: string[] }).__sfx = log;
  return {
    get enabled() {
      return on;
    },
    setEnabled(v) {
      on = v;
      log.push(v ? "ON" : "OFF");
    },
    play(name) {
      if (on) log.push(name);
    },
    duck(v) {
      log.push(v ? "duck" : "unduck");
    },
    names: [],
    dispose() {},
  };
}
