"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createActor, type LabActor } from "../../components/logi/actor";
import { chains, clips, newPose, onRegister, set, type Pose, type PosePatch, type Prop, type PropKind } from "../../components/logi/rig";
import { drawLogi } from "../../components/logi/rig/draw";
import { REFS } from "./refs";

// Every file in components/logi/clips/ that calls register() shows up here by itself.
type Ctx = { (k: string): unknown; keys(): string[] };
type Req = { context(dir: string, deep: boolean, re: RegExp): Ctx };
function discover() {
  const ctx = (require as unknown as Req).context("../../components/logi", true, /^\.\/clips\/.*\.ts$/);
  ctx.keys().forEach(ctx);
}
const png = () => (require as unknown as Req).context("../../tools/logi/ref", false, /\.png$/);

const BG: Record<string, string> = { paper: "#f7f4ec", white: "#ffffff", black: "#111114", red: "#e2453b", yellow: "#ffd52a", blue: "#2f6fe4", night: "#0f1733" };
const HEIGHTS = [76, 100, 130, 420];
const TYPE = "Aa Wyna designs";

const CSS = `
.lab{position:fixed;inset:0;z-index:9999;display:grid;grid-template-columns:210px 1fr 300px;background:#f4f4f2;color:#16161a;font:13px/1.45 ui-sans-serif,system-ui,sans-serif}
.lab aside{overflow:auto;padding:12px;background:#fff;border-right:1px solid #ddd}
.lab aside:last-child{border:0;border-left:1px solid #ddd}
.lab button{font:inherit;padding:4px 9px;border:1px solid #c9c9c4;border-radius:6px;background:#fff;color:inherit;cursor:pointer}
.lab button[aria-pressed=true]{background:#16161a;color:#fff;border-color:#16161a}
.lab .list{display:grid;gap:3px}.lab .list button{text-align:left;border-color:transparent}
.lab .bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:10px 14px;background:#fff;border-bottom:1px solid #ddd}
.lab main{display:grid;grid-template-rows:auto 1fr auto;min-width:0;min-height:0}
.lab .stage{position:relative;overflow:hidden;min-height:0}
.lab .floor{position:absolute;left:0;right:0;bottom:15%;border-top:1px solid #8888}
.lab .words{position:absolute;left:4%;bottom:calc(15% - 14px);font:800 96px/1 system-ui;letter-spacing:-.04em;white-space:nowrap;opacity:.9}
.lab .stage canvas{position:absolute;left:0;top:0;pointer-events:none}
.lab label{display:grid;grid-template-columns:86px 1fr 40px;gap:6px;align-items:center;margin:3px 0}
.lab input[type=range]{width:100%;min-width:0}.lab select{font:inherit}.lab h2{font-size:13px;margin:14px 0 6px;font-weight:700}
.lab .log{height:92px;overflow:auto;font:11px/1.5 ui-monospace,monospace;padding:6px 14px;background:#fff;border-top:1px solid #ddd}
.lab .cmp{position:absolute;inset:0;overflow:auto;background:#fff;color:#111;padding:14px;display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:12px}
.lab .cmp div{border:1px solid #ddd;padding:6px}.lab .cmp img,.lab .cmp canvas{display:inline-block;position:static;width:48%;height:auto;vertical-align:top}`;

type Mode = "clip" | "pose" | "compare";

export default function Lab() {
  const stage = useRef<HTMLDivElement>(null);
  const actor = useRef<LabActor | null>(null);
  const [, bump] = useState(0);
  const [id, setId] = useState("idle");
  const [mode, setMode] = useState<Mode>("clip");
  const [playing, setPlaying] = useState(true);
  const [loop, setLoop] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [facing, setFacing] = useState<1 | -1>(1);
  const [power, setPower] = useState(1);
  const [vx, setVx] = useState(0);
  const [vy, setVy] = useState(0);
  const [bg, setBg] = useState("paper");
  const [h, setH] = useState(130);
  const [frame, setFrame] = useState(0);
  const [travel, setTravel] = useState(false);
  const [calm, setCalm] = useState(false);
  const [follow, setFollow] = useState(true);
  const [log, setLog] = useState<string[]>([]);
  const [stat, setStat] = useState("");
  const [pose, setPose] = useState<Pose>(() => newPose("front"));
  const chain = useRef<{ id: string; i: number; left: number } | null>(null);
  const live = useRef({ playing, vx, vy, speed, travel, mode, h, facing });
  live.current = { playing, vx, vy, speed, travel, mode, h, facing };
  const names = Object.keys(clips);

  useEffect(() => {
    const off = onRegister(() => bump((n) => n + 1));
    discover();
    bump((n) => n + 1);
    return () => void off();
  }, []);

  const place = useCallback(() => {
    const a = actor.current, s = stage.current;
    if (!a || !s) return;
    const L = a.layout(live.current.h), r = s.getBoundingClientRect();
    a.el.dataset.x ??= String(r.width * 0.5);
    a.el.style.transform = `translate(${+a.el.dataset.x! - L.footX}px,${r.height * 0.85 - L.footY}px)`;
  }, []);

  // one actor for the life of the lab
  useEffect(() => {
    const a = createActor(clips);
    actor.current = a;
    stage.current!.appendChild(a.el);
    (window as unknown as Record<string, unknown>).__logi = a;
    a.onCue((c) => setLog((l) => [`${a.clip} f${a.frame.toFixed(0)}  ${JSON.stringify(c)}`, ...l].slice(0, 60)));
    a.setHeight(live.current.h);
    a.play("idle");
    let raf = 0, last = performance.now(), n = 0, since = last, cost = 0, worst = 0, seen = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = (now - last) / 1000, o = live.current;
      last = now;
      if (o.mode !== "clip" || !o.playing) return;
      const c = chain.current, step = c && chains[c.id]?.steps[c.i];
      a.setMotion({ vx: step?.vx ?? o.vx, vy: step?.vy ?? o.vy, grounded: true });
      if (c && step) {
        c.left -= dt;
        if (c.left <= 0) nextStep(c.i + 1);
      }
      const moving = a.update(dt);
      if (o.travel) {
        const w = stage.current!.clientWidth, x = +a.el.dataset.x! + (step?.vx ?? o.vx) * o.h * dt;
        a.el.dataset.x = String(((x + 100) % (w + 200)) - 100);
        place();
      }
      if (a.draws !== seen) {
        n += a.draws - seen;
        seen = a.draws;
        cost += a.cost;
        worst = Math.max(worst, a.cost);
      }
      if (now - since > 1000) {
        setStat(`${n} drawings/s, ${(cost / Math.max(1, n)).toFixed(2)} ms each, worst ${worst.toFixed(2)}${moving ? "" : ", asleep"}`);
        setFrame(Math.round(a.frame));
        n = cost = worst = 0;
        since = now;
      }
    };
    raf = requestAnimationFrame(tick);
    place();
    window.addEventListener("resize", place);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", place);
      a.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const nextStep = (i: number) => {
    const c = chain.current;
    const s = c && chains[c.id]?.steps[i];
    if (!c || !s) return void (chain.current = null);
    c.i = i;
    c.left = s.hold ?? 1e9;
    setId(s.clip);
    actor.current!.play(s.clip, { facing: live.current.facing, ...s.opts, onDone: s.hold ? undefined : () => setTimeout(() => nextStep(i + 1)) });
  };

  const play = useCallback(
    (name: string) => {
      chain.current = null;
      setId(name);
      setMode("clip");
      setPlaying(true);
      const go = () => actor.current?.play(name, { facing, speed, power, loop: clips[name]?.loop ? undefined : false, onDone: () => live.current.playing && loopRef.current && setTimeout(go, 500) });
      go();
    },
    [facing, speed, power],
  );
  const loopRef = useRef(loop);
  loopRef.current = loop;

  useEffect(() => {
    if (mode === "clip" && !chain.current) play(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facing, speed, power]);
  useEffect(() => {
    actor.current?.setHeight(h);
    place();
  }, [h, place]);
  useEffect(() => actor.current?.setReduced(calm), [calm]);
  useEffect(() => {
    if (mode === "pose") actor.current?.show(pose, facing);
  }, [mode, pose, facing, h]);

  const scrub = (f: number) => {
    setPlaying(false);
    setMode("clip");
    const d = clips[id].dur, at = Math.max(0, Math.min(d, f));
    setFrame(at);
    actor.current!.setMotion({ vx, vy, grounded: true });
    actor.current!.seek(id, at, { facing, power });
  };

  const onMove = (e: React.PointerEvent) => {
    const a = actor.current, r = stage.current!.getBoundingClientRect();
    if (!a || !follow) return a?.lookAt(null);
    a.lookAt({ x: (e.clientX - r.left - +a.el.dataset.x!) / h, y: (e.clientY - r.top - (r.height * 0.85 - h * 0.75)) / h });
  };

  const dark = bg === "black" || bg === "night" || bg === "blue";
  const slide = (label: string, v: number, min: number, max: number, on: (n: number) => void, step = 0.01) => (
    <label key={label}>
      {label}
      <input type="range" min={min} max={max} step={step} value={v} onChange={(e) => on(+e.target.value)} />
      <span>{+v.toFixed(2)}</span>
    </label>
  );
  const picks = <T extends string>(list: readonly T[], v: T, on: (t: T) => void) => (
    <span style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
      {list.map((t) => (
        <button key={t} aria-pressed={t === v} onClick={() => on(t)}>
          {t}
        </button>
      ))}
    </span>
  );
  const up = (p: PosePatch) => {
    setMode("pose");
    setPose((o) => set(set(newPose(), o), p));
  };

  return (
    <div className="lab">
      <style>{CSS}</style>
      <aside>
        <b>Clips ({names.length})</b>
        <div className="list" data-clips>
          {names.map((n) => (
            <button key={n} aria-pressed={n === id && mode === "clip"} onClick={() => play(n)}>
              {n} <small style={{ opacity: 0.5 }}>{(clips[n].dur / 24).toFixed(1)}s{clips[n].loop ? " loop" : ""}</small>
            </button>
          ))}
        </div>
        {Object.keys(chains).length > 0 && <h2>Scenes</h2>}
        <div className="list" data-chains>
          {Object.keys(chains).map((n) => (
            <button
              key={n}
              onClick={() => {
                setMode("clip");
                setPlaying(true);
                chain.current = { id: n, i: 0, left: 0 };
                nextStep(0);
              }}
            >
              {n} {chains[n].title}
            </button>
          ))}
        </div>
      </aside>

      <main>
        <div className="bar">
          <button onClick={() => (playing ? setPlaying(false) : play(id))}>{playing ? "Pause" : "Play"}</button>
          <button aria-pressed={loop} onClick={() => setLoop(!loop)}>Repeat</button>
          <button onClick={() => scrub(Math.floor(frame) - 1)}>◀ frame</button>
          <button onClick={() => scrub(Math.floor(frame) + 1)}>frame ▶</button>
          <input aria-label="scrub" type="range" style={{ width: 220 }} min={0} max={clips[id]?.dur ?? 1} step={1} value={frame} onChange={(e) => scrub(+e.target.value)} />
          <span>f {Math.round(frame)} / {clips[id]?.dur}</span>
          <span style={{ marginLeft: "auto", opacity: 0.7 }} data-stat>{stat}</span>
        </div>
        <div className="stage" ref={stage} onPointerMove={onMove} onPointerLeave={() => actor.current?.lookAt(null)} style={{ background: BG[bg], color: dark ? "#fff" : "#16161a" }}>
          <div className="words" aria-hidden>{TYPE}</div>
          <div className="floor" />
          {mode === "compare" && <Compare />}
        </div>
        <div className="log" data-log>{log.map((l, i) => <div key={i}>{l}</div>)}</div>
      </main>

      <aside>
        <h2 style={{ marginTop: 0 }}>Playback</h2>
        {slide("speed", speed, 0.1, 2, setSpeed)}
        {slide("power", power, 0, 1, setPower)}
        {slide("vx (h/s)", vx, -4, 4, setVx)}
        {slide("vy (h/s)", vy, -5, 8, setVy)}
        {picks(["right", "left"] as const, facing > 0 ? "right" : "left", (t) => setFacing(t === "right" ? 1 : -1))}
        <p style={{ display: "flex", flexWrap: "wrap", gap: 4, margin: "8px 0" }}>
          <button aria-pressed={travel} onClick={() => { setTravel(!travel); if (!travel && !vx) setVx(id === "run" ? 1.7 : 0.6); }}>Travel with vx</button>
          <button aria-pressed={follow} onClick={() => setFollow(!follow)}>Look at pointer</button>
          <button aria-pressed={calm} onClick={() => setCalm(!calm)}>Reduced</button>
        </p>
        <h2>View</h2>
        {picks(Object.keys(BG), bg, setBg)}
        <p style={{ display: "flex", gap: 4, margin: "8px 0" }}>
          {HEIGHTS.map((n) => <button key={n} aria-pressed={h === n} onClick={() => setH(n)}>{n === 420 ? "large" : n + "px"}</button>)}
        </p>
        <button aria-pressed={mode === "compare"} onClick={() => setMode(mode === "compare" ? "clip" : "compare")}>Compare with the Python drawing</button>
        <Playground pose={pose} up={up} slide={slide} picks={picks} grab={() => up(actor.current!.pose)} />
      </aside>
    </div>
  );
}

const PROPS: PropKind[] = ["envelope", "flying", "notebook", "pencil", "phone", "plate", "clapper", "camera", "torch", "sign", "shades", "bulb", "question", "bang", "drops", "puff", "dust", "cloud", "lines", "zzz", "stars"];

function Playground({ pose: p, up, slide, picks, grab }: {
  pose: Pose;
  up: (p: PosePatch) => void;
  slide: (l: string, v: number, a: number, b: number, on: (n: number) => void, s?: number) => JSX.Element;
  picks: <T extends string>(l: readonly T[], v: T, on: (t: T) => void) => JSX.Element;
  grab: () => void;
}) {
  const num = (k: keyof Pose, a: number, b: number) => slide(k, p[k] as number, a, b, (n) => up({ [k]: n }));
  const pair = (k: keyof Pose, a: number, b: number) => {
    const v = p[k] as [number, number];
    return [slide(k + " 1", v[0], a, b, (n) => up({ [k]: [n, v[1]] })), slide(k + " 2", v[1], a, b, (n) => up({ [k]: [v[0], n] }))];
  };
  const prop: Prop | undefined = p.props[0];
  return (
    <>
      <h2>Pose playground</h2>
      <button onClick={grab}>Take the drawing on stage</button> <button onClick={() => up(newPose(p.view))}>Reset</button>
      <p />
      {picks(["front", "threequarter", "side", "back"] as const, p.view, (view) => up({ ...newPose(view), eyes: p.eyes, mouth: p.mouth }))}
      <h2>Face</h2>
      {picks(["normal", "wide", "squint", "happy", "closed", "spiral"] as const, p.eyes, (eyes) => up({ eyes }))}
      <p />
      {picks(["smile", "grin", "open", "o", "flat", "wavy", "frown"] as const, p.mouth, (mouth) => up({ mouth }))}
      <p style={{ display: "flex", gap: 4 }}>
        <button aria-pressed={p.sweat} onClick={() => up({ sweat: !p.sweat })}>sweat</button>
        <button aria-pressed={p.blush} onClick={() => up({ blush: !p.blush })}>blush</button>
      </p>
      {pair("look", -1, 1)}{num("brow", -10, 8)}{num("mouthOpen", -1, 2)}{num("headTilt", -40, 40)}{num("headTurn", -1, 1)}{num("nod", -1, 1)}
      {pair("hair", -30, 30)}{num("cowlick", -60, 60)}{num("glassesTilt", -25, 25)}{pair("glassesOff", -20, 20)}
      <h2>Body</h2>
      {num("turn", 0, 0.8)}{num("lean", -60, 80)}{pair("hip", -80, 160)}{num("shrug", -10, 30)}{num("squash", 0.5, 1.4)}{num("rot", -180, 180)}{num("x", -200, 200)}{num("y", -200, 200)}
      {pair("armL", -180, 360)}{pair("armR", -180, 360)}
      {picks(["stand", "sit", "fly"] as const, p.legs, (legs) => up({ legs }))}
      {num("ikL", 0, 1)}{num("ikR", 0, 1)}{pair("footL", -150, 150)}{pair("footR", -150, 150)}{num("toeL", -40, 90)}{num("toeR", -40, 90)}
      {pair("legL", -60, 240)}{pair("legR", -60, 240)}
      <h2>Prop</h2>
      <select aria-label="prop" value={prop?.k ?? ""} onChange={(e) => {
        const k = e.target.value as PropKind, near = ["bulb", "question", "bang", "zzz", "stars", "drops"].includes(k);
        up({ props: e.target.value ? [{ k, at: near || k === "shades" ? "head" : ["puff", "dust", "cloud", "lines"].includes(k) ? "world" : "R", y: near ? (k === "drops" ? 0 : -190) : k === "cloud" ? -260 : 0, v: 0.5 }] : [] });
      }}>
        <option value="">none</option>
        {PROPS.map((k) => <option key={k}>{k}</option>)}
      </select>
      {prop && (["v", "x", "y", "rot", "s"] as const).map((k) => slide(k, prop[k] ?? (k === "s" ? 1 : 0), k === "v" || k === "s" ? 0 : -300, k === "v" ? 1 : k === "s" ? 2 : 300, (n) => up({ props: [{ ...prop, [k]: n }] })))}
      {prop && picks(["L", "R", "head", "body", "world"] as const, prop.at, (at) => up({ props: [{ ...prop, at }] }))}
      <p><button onClick={() => navigator.clipboard?.writeText(JSON.stringify(diff(p)))}>Copy pose as a patch</button></p>
    </>
  );
}
/** only what differs from the resting pose of its view */
function diff(p: Pose): PosePatch {
  const b = newPose(p.view) as unknown as Record<string, unknown>, o: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(p)) if (k === "view" || JSON.stringify(v) !== JSON.stringify(b[k])) o[k] = v;
  return o as PosePatch;
}

/** left: tools/logi (Python, skia). right: this rig, same seeds */
function Compare() {
  const files = useMemo(() => png(), []);
  return (
    <div className="cmp">
      {Object.entries(REFS).map(([name, { left, aboutHead, ...patch }]) => {
        const m = files(`./${name}.png`) as { default?: { src: string } };
        const face = name.startsWith("expr"), w = face ? 480 : 600, hh = face ? 520 : 700, s = face ? 2 : 1;
        return (
          <div key={name}>
            {name.replace(/^\w+?_/, "")}
            <br />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img alt={name + ", Python"} src={m.default?.src} />
            <canvas
              width={w}
              height={hh}
              ref={(el) => {
                const g = el?.getContext("2d");
                if (!g) return;
                g.setTransform(1, 0, 0, 1, 0, 0);
                g.clearRect(0, 0, w, hh);
                const hx = face ? 240 : 300, hy = face ? 290 : 220;
                if (aboutHead) {
                  g.translate(380, 350);
                  g.rotate((aboutHead * Math.PI) / 180);
                  g.translate(-hx, -hy);
                }
                drawLogi(g, set(newPose(patch.view), { ikL: 0, ikR: 0, ...patch }), { u: s, x: hx, y: hy + 405 * s, facing: left ? -1 : 1, boil: 8, t: 1, exact: true, head: face });
              }}
            />
          </div>
        );
      })}
    </div>
  );
}
