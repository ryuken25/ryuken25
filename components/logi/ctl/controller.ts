// Where Logi is and what he does next. One loop, awake only while something moves. The visitor is in charge:
// nothing here reads or writes the scroll position except to know where the page is.

import { cast, type Say, type Who } from "@/lib/cast";
import type { Cue, Facing, LogiActor, LogiAudio } from "../contract";
import { line, type LineId } from "../dialogue";
import { Anchors, type Anchor, type Room, type Slot } from "./anchors";
import { Bubble, type BubbleRoom } from "./bubble";
import { prefs } from "./prefs";
import { moveSfx, tour, type Beat } from "./tour";
import { EXTREME, NORMAL, SLOW, Velocity } from "./velocity";

export type State =
  | "IDLE" | "INTRO" | "WALK" | "RUN" | "ANTICIPATE" | "JUMP" | "FALL" | "PANIC" | "LAND" | "RECOVER"
  | "CLIMB" | "HELD" | "EXPLAIN" | "INTERACT" | "REST" | "FAST_TRAVEL" | "HIDDEN";

/** A piece of behaviour: advances by dt each frame, can be dropped at any frame. */
type Act = Generator<void, void, number>;
// what may interrupt what
const CALM = 0; // explaining, idling
const REACT = 1; // tap, theme, waking
const MOVE = 2; // on the way to another surface
const FORCED = 3; // panic, fast travel, riding

const GRAVITY = 27; // body heights / s²: a small hop takes 0.35 s, a long drop 0.85 s
const WALK_V = 1.5; // body heights / s
const RUN_V = 4.2;
const DEG = { sheet: 440, wide: "(min-width: 1100px), (min-width: 760px) and (orientation: landscape)" };

interface Goal {
  a: Anchor;
  s: Slot;
  then?: number; // expected window y on arrival
}
interface Deps {
  actor: LogiActor;
  loadAudio(): Promise<LogiAudio>;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const store = {
  get: (k: string): string[] => {
    try {
      return JSON.parse(sessionStorage.getItem(k) || "[]");
    } catch {
      return [];
    }
  },
  set: (k: string, v: Iterable<string>) => {
    try {
      sessionStorage.setItem(k, JSON.stringify([...v]));
    } catch {}
  },
};

export class Controller {
  state: State = "HIDDEN";
  // tracked
  cur: Anchor | null = null; // under his feet
  destId: string | null = null; // on the way to
  history: string[] = []; // surfaces, newest last
  x = 0; // feet, window px
  y = 0;
  face: Facing = 1;
  prio = CALM;

  private H = 130;
  private room: Room = { vw: 0, vh: 0, floor: 0, H: 130, right: 0 };
  private vel: Velocity;
  private anchors: Anchors;
  private bubbles: Record<Who, Bubble>;
  private body = document.createElement("div");
  private hit = document.createElement("div");
  private actor: LogiActor;
  private audio: LogiAudio | null = null;
  private act: Act | null = null;
  private grounded = false;
  private flying = false; // in the air on purpose, also for a hop between two letters
  private turned = 0; // seconds in which a change of direction may still be shown
  private lift = 0; // px he hangs below his surface
  private g: number | null = null; // smoothed height of the surface under the element's top
  private vx = 0; // of his own legs or flight, px/s
  private vy = 0;
  private raf = 0;
  private timer = 0;
  private last = 0;
  private alive = true; // the drawing still changes
  private asleep = false;
  private hiddenTab = document.hidden;
  private shown = true;
  private visible = false;
  private seen = new Set(store.get("logi-seen"));
  private cool: Record<string, number> = {};
  private lastInput = performance.now();
  private pointer: { x: number; y: number; t: number } | null = null;
  private rush = 0; // fast gestures lately, decays
  private rushing = false;
  private travel: { to: string | null; t: number; calm: number } | null = null;
  private play = { x: 0, fast: 0, on: false }; // the playhead being dragged
  private overlay: { sheet: string | null; motion: boolean; low: boolean; cleared: boolean } = { sheet: null, motion: false, low: false, cleared: false };
  private tirta = false;
  private taps = { n: 0, t: 0, i: 0 };
  private fidget = 0;
  private sheets = 0;
  private reduced = false;
  private off: (() => void)[] = [];
  private measureTimer = 0;
  private idleAfter = 40;
  private dead = false;
  /** time spent per frame, only with ?logi in the address */
  stats: { ms: number[]; frames: number; log: string[]; cast: typeof cast } | null = null;

  constructor(private layer: HTMLElement, private page: HTMLElement, private deps: Deps) {
    const q = new URLSearchParams(location.search);
    if (q.has("logi")) {
      this.stats = { ms: [], frames: 0, log: [], cast };
      (window as unknown as { __logi: Controller }).__logi = this;
      if (q.get("logi")) this.idleAfter = Number(q.get("logi")) || 40;
    }
    this.vel = new Velocity(window.scrollY);
    this.anchors = new Anchors(page);
    this.actor = deps.actor;
    this.body.className = "logi-body";
    this.hit.className = "logi-hit";
    this.body.append(this.actor.el, this.hit);
    layer.append(this.body);
    const still = () => this.reduced;
    this.bubbles = { logi: new Bubble("logi", layer, still), tirta: new Bubble("tirta", layer, still) };
    this.actor.onCue((c) => this.cue(c));
    this.shown = prefs.get().show;
    this.show(false);

    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    this.calm(mq.matches);
    const onMq = () => this.calm(mq.matches);
    mq.addEventListener("change", onMq);
    this.off.push(() => mq.removeEventListener("change", onMq));

    const on = <K extends keyof WindowEventMap>(t: K, f: (e: WindowEventMap[K]) => void) => {
      window.addEventListener(t, f, { passive: true });
      this.off.push(() => window.removeEventListener(t, f));
    };
    on("scroll", () => this.input());
    on("wheel", () => this.input());
    on("touchstart", () => this.input());
    on("keydown", () => this.input());
    on("pointerdown", () => this.input());
    on("pointermove", (e) => {
      if (e.pointerType === "mouse") this.pointer = { x: e.clientX, y: e.clientY, t: performance.now() };
      this.input(false);
    });
    on("resize", () => this.remeasure(60));
    on("hashchange", () => this.nav(location.hash.slice(1)));
    const vis = () => {
      this.hiddenTab = document.hidden;
      if (this.hiddenTab) return this.stop();
      this.vel.rebase(window.scrollY);
      this.last = 0;
      this.lastInput = performance.now();
      this.kick();
    };
    document.addEventListener("visibilitychange", vis);
    this.off.push(() => document.removeEventListener("visibilitychange", vis));

    this.off.push(
      cast.on("say", (s) => this.say(s)),
      cast.on("hush", (w) => {
        if (w !== "tirta") this.bubbles.logi.hide();
        if (w !== "logi") this.bubbles.tirta.hide();
      }),
      cast.on("nav", (id) => this.nav(id)),
      cast.on("lap", () => this.lap()),
      cast.on("theme", (night) => this.theme(night)),
      cast.on("sheet:open", (id) => this.sheet(id)),
      cast.on("sheet:close", () => this.sheet(null)),
      cast.on("clip:scrub", (p) => this.scrub(p)),
      cast.on("clip:release", () => {
        this.play.on = false;
        this.kick();
      }),
      cast.on("video:playing", (v) => this.audio?.duck(v)),
      cast.on("tirta:visible", (v) => {
        this.tirta = v;
        this.kick();
      }),
      prefs.on((p) => {
        this.sound(p.sound);
        if (p.show !== this.shown) this.toggle(p.show);
      })
    );
    if (prefs.get().sound) this.soundOnGesture();

    this.grab();
    this.fit();
    this.anchors.measure(this.room);
    const ro = new ResizeObserver((es) => {
      if (es.some((e) => e.target === page)) return this.remeasure(150);
      for (const e of es) this.anchors.measure(this.room, e.target), this.rebind();
      this.kick();
    });
    ro.observe(page);
    page.querySelectorAll(".panel, .tl, .lead").forEach((el) => ro.observe(el));
    this.off.push(() => ro.disconnect());
    document.fonts?.ready.then(() => this.remeasure(0));
    this.kick();
  }

  dispose() {
    this.dead = true;
    this.stop();
    clearTimeout(this.measureTimer);
    this.off.forEach((f) => f());
    this.bubbles.logi.dispose();
    this.bubbles.tirta.dispose();
    this.actor.dispose();
    this.audio?.dispose();
    this.body.remove();
  }

  // ---------- layout ----------
  private fit() {
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const dock = this.page.querySelector<HTMLElement>(".dock")?.offsetHeight ?? 58;
    this.H = vw >= 1100 ? Math.round(clamp(vh * 0.145, 104, 140)) : vw >= 760 ? 100 : 76;
    this.room = { vw, vh, floor: vh - dock, H: this.H, right: vw };
    this.layer.style.height = `${this.page.offsetHeight}px`;
    this.actor.setHeight(this.H);
    const b = this.actor.layout(this.H);
    this.actor.el.style.translate = `${-b.footX}px ${-b.footY}px`;
    Object.assign(this.hit.style, { width: `${this.H * 0.5}px`, height: `${this.H}px`, left: `${-this.H * 0.25}px`, top: `${-this.H}px` });
    this.cover();
  }
  private remeasure(wait: number) {
    clearTimeout(this.measureTimer);
    this.measureTimer = window.setTimeout(() => {
      if (this.dead) return;
      const vw = this.room.vw;
      this.fit();
      if (vw && vw !== this.room.vw) this.x *= this.room.vw / vw;
      this.anchors.measure(this.room);
      this.rebind();
      // the surface may have moved from under him sideways
      if (this.cur) this.x = this.anchors.slot(this.cur, this.room, { near: this.x })?.x ?? this.x;
      this.g = null;
      this.kick();
    }, wait);
  }
  private rebind() {
    if (this.cur && this.cur.kind !== "dock") this.cur = this.find(this.cur.id);
    if (!this.cur && this.grounded) {
      this.grounded = false;
      this.start(null);
    }
  }
  private find = (id: string | null) => (id === "dock" ? this.anchors.dock : this.anchors.list.find((a) => a.id === id) ?? null);

  /** what an open card or the motion editor leaves free */
  private cover() {
    const r = this.room;
    r.right = r.vw;
    r.floor = r.vh - (this.page.querySelector<HTMLElement>(".dock")?.offsetHeight ?? 58);
    this.overlay.low = false;
    const els = [this.overlay.sheet && this.page.querySelector<HTMLElement>(".sheet"), this.overlay.motion && this.page.querySelector<HTMLElement>(".ce")];
    for (const el of els) {
      if (!el) continue;
      if (el.offsetWidth > r.vw * 0.7) {
        r.floor = Math.min(r.floor, r.floor - el.offsetHeight);
        this.overlay.low = true;
      } else r.right = Math.min(r.right, r.vw - el.offsetWidth);
    }
    this.overlay.cleared = !!this.overlay.sheet && matchMedia(DEG.wide).matches;
  }

  // ---------- inputs ----------
  private input(all = true) {
    this.lastInput = performance.now();
    if (this.asleep) {
      this.asleep = false;
      if (this.grounded) this.start(this.wake(), REACT);
      this.kick();
    } else if (/^(sit|sleep)$/.test(this.actor.clip) && this.prio === CALM && this.act) this.start(this.wake(), REACT);
    if (all) this.kick();
  }

  private nav(id: string) {
    const to = id === "work" ? "nihongoin" : id.replace(/^work-/, "");
    const f = this.anchors.frames.find((f) => f.station === to);
    if (!f || !this.shown) return;
    const far = Math.abs(f.top - window.scrollY) > this.room.vh * 0.4 || this.travel;
    if (!far) return;
    this.hush();
    this.travel = { to, t: 0, calm: 0 };
    // from the last stop the way home is up in the air
    const home = to === "island" && (this.cur?.station === "contact" || this.cur?.station === "again");
    if (this.reduced) this.vanish();
    else if (this.visible) this.start(home ? this.flyOff() : this.poofOut(), FORCED);
    else this.start(null, FORCED);
    this.log(`nav ${to}`);
    this.kick();
  }

  private lap() {
    this.vel.rebase(window.scrollY);
    if (this.cur?.station === "again" || this.destId?.startsWith("again")) {
      // the copy and the real first screen are the same place
      const to = this.anchors.list.find((a) => a.station === "island") ?? null;
      if (this.cur) this.cur = to;
      if (this.destId) this.destId = to?.id ?? null;
    }
    this.kick();
  }

  private theme(night: boolean) {
    if (!this.canReact() || this.wait("theme", 4)) return;
    this.start(this.themeAct(night), REACT);
    this.kick();
  }

  private sheet(id: string | null) {
    this.overlay.sheet = id;
    // the card slides in; its box is known at once
    requestAnimationFrame(() => {
      if (this.dead) return;
      this.cover();
      if (id && this.canReact()) {
        if (id === "e:sketsa" && !this.wait("me", 60)) this.start(this.clipAct("thatsMe", "me3"), REACT);
        else if (!this.overlay.cleared && ++this.sheets % 4 === 1) this.start(this.clipAct("celebrate"), REACT);
      }
      this.kick();
    });
  }
  motion(on: boolean) {
    this.overlay.motion = on;
    this.cover();
    this.kick();
  }

  private scrub(p: { x: number; fast: boolean }) {
    this.lastInput = performance.now();
    this.play.x = p.x;
    if (p.fast) this.play.fast++;
    if (!this.play.on) {
      this.play.on = true;
      this.play.fast = 0;
      const k = this.cur?.kind;
      const here = this.cur?.station === "edits" || this.cur?.station === "experience";
      if (here && this.actor.has("ride") && (k === "tl" || k === "panel") && this.grounded && !this.reduced && this.prio < FORCED) this.start(this.ride(), FORCED);
    }
    this.kick();
  }

  // ---------- picked up with the pointer ----------
  private hold: { x: number; y: number; vx: number; vy: number; t: number } | null = null;
  private dragged = false;
  private grab() {
    const h = this.hit;
    let from: { x: number; y: number; id: number } | null = null;
    h.onpointerdown = (e) => {
      if (e.button || this.reduced) return;
      from = { x: e.clientX, y: e.clientY, id: e.pointerId };
      this.dragged = false;
      h.setPointerCapture(e.pointerId);
    };
    h.onpointermove = (e) => {
      if (!from || e.pointerId !== from.id) return;
      const now = performance.now();
      if (!this.hold) {
        if (Math.hypot(e.clientX - from.x, e.clientY - from.y) < 7) return;
        this.dragged = true;
        this.hold = { x: e.clientX, y: e.clientY, vx: 0, vy: 0, t: now };
        h.classList.add("held");
        this.start(this.held(), FORCED);
      }
      const o = this.hold;
      const dt = Math.max(0.008, (now - o.t) / 1000);
      o.vx += ((e.clientX - o.x) / dt - o.vx) * 0.4;
      o.vy += ((e.clientY - o.y) / dt - o.vy) * 0.4;
      o.x = e.clientX;
      o.y = e.clientY;
      o.t = now;
      this.lastInput = now;
      this.kick();
    };
    const up = (e: PointerEvent) => {
      if (!from || e.pointerId !== from.id) return;
      from = null;
      h.classList.remove("held");
      if (this.hold && performance.now() - this.hold.t > 90) this.hold.vx = this.hold.vy = 0; // held still, then let go
      this.letGo = true;
      this.kick();
    };
    h.onpointerup = up;
    h.onpointercancel = up;
  }
  private letGo = false;
  /** He dangles from the pointer by his hands, then drops to the nearest place to stand. */
  private *held(): Act {
    this.set("HELD");
    this.hush();
    this.grounded = false;
    this.cur = null;
    this.letGo = false;
    const H = this.H;
    const { vw, vh } = this.room;
    this.clip(this.actor.has("hang") ? "hang" : "panic", undefined, true);
    this.sfx("voxEh");
    if (!this.wait("held", 6)) this.speak((["held1", "held2", "held3"] as const)[this.taps.i++ % 3]);
    let t = 0;
    while (!this.letGo && this.hold) {
      const dt = yield;
      t += dt;
      const o = this.hold;
      const k = 1 - Math.exp(-dt / 0.05);
      const tx = clamp(o.x, H * 0.3, vw - H * 0.3);
      const ty = clamp(o.y + H * 0.86, H * 0.9, vh + H * 0.4);
      this.vx = ((tx - this.x) * k) / dt;
      this.vy = ((ty - this.y) * k) / dt;
      this.x += (tx - this.x) * k;
      this.y += (ty - this.y) * k;
      if (Math.abs(this.vx) > H * 0.6) this.face = this.vx > 0 ? 1 : -1;
    }
    const o = this.hold;
    this.hold = null;
    this.letGo = false;
    // thrown: he keeps the pointer's speed for a moment
    let vx = clamp(o?.vx ?? 0, -9 * H, 9 * H);
    let vy = clamp(o?.vy ?? 0, -9 * H, 6 * H);
    const thrown = Math.hypot(vx, vy) > 3 * H;
    this.clip("panic");
    if (thrown) this.sfx(moveSfx.panic);
    for (let f = 0; f < 0.9; ) {
      const dt = yield;
      f += dt;
      vy += GRAVITY * H * dt;
      this.x += vx * dt;
      this.y += vy * dt;
      if (this.x < H * 0.3 || this.x > vw - H * 0.3) vx = -vx * 0.5;
      this.x = clamp(this.x, H * 0.3, vw - H * 0.3);
      this.vx = vx;
      this.vy = vy;
      if (vy > 0 && f > (thrown ? 0.18 : 0.04)) break;
    }
    const g = this.choose();
    if (g) {
      const fall = this.screenY(g.a, g.s.x) - this.y;
      this.vy = Math.max(vy, 2 * H);
      yield* this.flight(g, { drop: fall > H * 0.2, clip: "panic", quiet: !thrown });
      if (t > 4 || thrown) {
        if (this.actor.has("dizzy") && t > 4) yield* this.done("dizzy", undefined, 2.2);
        else yield* this.after(true);
      }
      return;
    }
    let v = Math.max(vy, 2 * H);
    while (this.y < this.room.floor + H * 1.2) {
      const dt = yield;
      v += GRAVITY * H * dt;
      this.y += v * dt;
    }
    this.vanish();
  }

  private tap = () => {
    if (!this.grounded || this.prio >= MOVE) return;
    const now = performance.now();
    this.taps.n = now - this.taps.t < 2500 ? this.taps.n + 1 : 1;
    this.taps.t = now;
    if (this.taps.n > 1 && this.actor.clip === "tapped" && this.actor.busy) return;
    this.bubbles.logi.hide();
    if (this.taps.n === 4) return this.start(this.clipAct("embarrassed"), REACT);
    if (this.taps.n > 5) return this.start(this.clipAct("dizzy", "please", 2.6), REACT);
    const l = tour[this.cur!.station]?.tap ?? ["fine"];
    this.start(this.clipAct("tapped", l[this.taps.i++ % l.length]), REACT);
    this.kick();
  };

  private toggle(on: boolean) {
    this.shown = on;
    this.lastInput = performance.now();
    this.travel = null;
    if (!on) {
      this.hush();
      if (this.visible && !this.reduced) this.start(this.poofOut(), FORCED);
      else this.vanish();
    } else {
      this.asleep = false;
      this.start(null);
    }
    this.kick();
  }

  private calm(on: boolean) {
    this.reduced = on;
    this.actor.setReduced(on);
    this.hit.onclick = () => (this.dragged ? (this.dragged = false) : this.tap());
    if (this.act) this.vanish();
    this.kick();
  }

  // ---------- sound and speech ----------
  private soundOnGesture() {
    const go = () => {
      window.removeEventListener("pointerdown", go);
      window.removeEventListener("keydown", go);
      if (prefs.get().sound) this.sound(true);
    };
    window.addEventListener("pointerdown", go);
    window.addEventListener("keydown", go);
    this.off.push(go);
  }
  private loading = false;
  private sound(on: boolean) {
    if (this.dead) return;
    if (this.audio) {
      if (this.audio.enabled !== on) this.audio.setEnabled(on);
      return;
    }
    if (!on || this.loading) return;
    this.loading = true;
    this.deps.loadAudio().then(
      (a) => {
        this.loading = false;
        if (this.dead) return a.dispose();
        this.audio = a;
        if (!prefs.get().sound) return;
        a.setEnabled(true);
        // strict browsers forget the click while the file loads; the next one unlocks it
        const again = () => {
          window.removeEventListener("pointerdown", again);
          if (this.audio && prefs.get().sound) this.audio.setEnabled(true);
        };
        window.addEventListener("pointerdown", again);
        this.off.push(() => window.removeEventListener("pointerdown", again));
      },
      () => (this.loading = false)
    );
  }
  private sfx(name: string, volume?: number) {
    if (!this.audio?.enabled || !this.shown) return;
    const gap = name === "step" || name === "stepRun" ? 0.09 : name === "panic" || name === "whistle" ? 2.5 : 0.3;
    if (this.wait(`s:${name}`, gap)) return;
    this.audio.play(name, volume === undefined ? undefined : { volume });
  }
  private cue(c: Cue) {
    if (!this.visible) return;
    if (c.type === "step") this.sfx(this.actor.clip === "walk" ? "step" : "stepRun", 0.5);
    else if (c.type === "sfx") this.sfx(c.name, c.volume);
    else if (c.type === "say") this.speak(c.line as LineId);
    else {
      const s = tour[this.cur?.station ?? ""]?.fx?.[c.name];
      if (s) this.sfx(s);
    }
  }
  private headAt = () => (this.visible && this.y > this.H * 0.4 && this.y < this.room.floor + this.H * 0.5 ? { x: this.x, y: this.y - this.H * 0.79 } : null);
  private speak(id: LineId) {
    const text = line(id, document.documentElement.lang);
    if (text) cast.emit("say", { who: "logi", text, anchor: this.headAt });
  }
  private say(s: Say) {
    this.bubbles[s.who].show(s);
    if (s.who === "logi") this.sfx(moveSfx.pop, 0.5);
    this.kick();
  }
  private hush() {
    this.bubbles.logi.hide();
  }

  // ---------- helpers ----------
  /** true while `key` is cooling down; otherwise starts the wait */
  private wait(key: string, s: number) {
    const now = performance.now();
    if (now < (this.cool[key] ?? 0)) return true;
    this.cool[key] = now + s * 1000;
    return false;
  }
  private once(key: string) {
    if (this.seen.has(key)) return false;
    this.seen.add(key);
    store.set("logi-seen", this.seen);
    return true;
  }
  private canReact() {
    return this.shown && this.visible && this.grounded && this.prio <= REACT;
  }
  private log(s: string) {
    this.stats?.log.push(`${(performance.now() / 1000).toFixed(2)} ${s}`);
  }
  private set(s: State) {
    if (s !== this.state) this.log(`${s} ${this.cur?.id ?? "-"}${this.destId ? " > " + this.destId : ""}`);
    this.state = s;
  }
  private start(a: Act | null, prio = CALM) {
    this.act = a;
    this.prio = a || prio === FORCED ? prio : CALM;
    this.destId = null;
    this.vx = 0;
    this.lift = 0;
    this.flying = false;
  }
  private clip(name: string, power?: number, loop?: boolean) {
    this.actor.play(name, { facing: this.face, power, loop });
  }
  private show(on: boolean) {
    if (on === this.visible && this.body.style.visibility) return;
    this.visible = on;
    this.body.style.visibility = on ? "visible" : "hidden";
  }
  private vanish() {
    this.show(false);
    this.grounded = false;
    this.cur = null;
    this.start(null);
    this.set("HIDDEN");
  }

  // ---------- where to ----------
  /** window y of a surface at x, now or `ahead` px of scroll later */
  private screenY(a: Anchor, x: number, ahead = 0) {
    return this.anchors.topOf(a, window.scrollY + ahead, this.room.floor) + this.anchors.ground(a, x, this.H);
  }
  /** may he stay here */
  private stays(a: Anchor) {
    if (a.kind === "dock") return this.overlay.cleared || (this.x < this.room.right - this.H * 0.3 && this.clear(this.x));
    const { vh, floor } = this.room;
    if (a.frame && this.anchors.gone(a.frame, window.scrollY, vh)) return false;
    if (this.overlay.cleared && a.frame?.sticky) return false;
    if (this.x > this.room.right - this.H * 0.3) return false;
    // leaves a moment before the surface does
    const y = this.screenY(a, this.x, clamp(this.vel.v * 0.32, -0.45, 0.45) * vh);
    return y > this.H * 0.75 && y < floor + this.H * 0.3;
  }
  /** the top edge of the dock is free ground when no text is there, now or in a moment */
  private clear(x: number, boxes = this.dockBoxes()) {
    const half = this.H * 0.32;
    return !boxes.some((b) => b.x1 > x - half && b.x0 < x + half);
  }
  private dockBoxes() {
    const { vh, floor } = this.room;
    const top = floor - this.H * 1.08;
    const sy = window.scrollY;
    const ahead = clamp(this.vel.v * 0.45, -0.6, 0.6) * vh;
    const out = this.anchors.boxesOnScreen(sy, vh);
    if (ahead) out.push(...this.anchors.boxesOnScreen(sy + ahead, vh));
    return out.filter((b) => b.y1 > top && b.y0 < floor);
  }
  /** nothing else to stand on (a camera flight, a wall of text): the dock keeps him in the picture */
  private onDock(): Goal | null {
    const boxes = this.dockBoxes();
    const from = this.visible ? this.x : this.room.vw * 0.72;
    let best: Slot | null = null;
    for (const s of this.anchors.dock.slots)
      if (s.x < this.room.right - this.H * 0.6 && (!best || Math.abs(s.x - from) < Math.abs(best.x - from)) && this.clear(s.x, boxes)) best = s;
    return best && { a: this.anchors.dock, s: best };
  }
  private fits(a: Anchor, near?: number): Goal | null {
    const { vh, floor } = this.room;
    const ahead = clamp(this.vel.v * (this.airTime() + 0.1), -1, 1) * vh;
    if (a.frame && this.anchors.gone(a.frame, window.scrollY + ahead, vh)) return null;
    const s = this.anchors.slot(a, this.room, { near });
    if (!s) return null;
    const y = this.screenY(a, s.x);
    const then = this.screenY(a, s.x, ahead); // where it will be when he lands
    if (then < this.H * 1.05 + 4 || then > Math.min(floor - 4, vh * 0.88)) return null;
    // it may still be below the window (or above), but not far
    if (y < -vh * 0.5 || y > floor + vh * 0.6) return null;
    return { a, s, then };
  }
  /** the longest a jump may take: shorter when the page is moving */
  private airTime() {
    return 0.86 - 0.34 * clamp((this.vel.speed - SLOW) / 1.1, 0, 1);
  }
  private focus() {
    const { vh } = this.room;
    const k = this.vel.still > 0.5 ? 0.5 : this.vel.dir > 0 ? 0.6 : 0.4;
    // at speed he aims for the stop that will be there when he is
    const lead = this.vel.speed > SLOW ? clamp(this.vel.v * 0.55, -0.7, 0.7) : 0;
    return this.anchors.stationAt(window.scrollY + vh * (k + lead));
  }
  private choose(dock = true): Goal | null {
    if (this.overlay.cleared) {
      const pinned = this.anchors.frames.some((f) => f.sticky && Math.abs(this.anchors.frameTop(f, window.scrollY)) < this.room.vh * 0.5);
      if (pinned) {
        const s = this.anchors.slot(this.anchors.dock, this.room, {});
        return s && { a: this.anchors.dock, s };
      }
    }
    const st = this.focus();
    const ideal = this.vel.dir > 0 ? 0.62 + Math.min(0.16, this.vel.speed * 0.2) : 0.42;
    const kind = { panel: 0, tl: 0, lead: 0, shot: 0.06, text: 0.16, line: 0.7, box: 0.3, dock: 9 };
    let best: Goal | null = null;
    let cost = Infinity;
    for (const a of this.anchors.list) {
      const g = this.fits(a);
      if (!g) continue;
      const c = Math.abs(g.then! / this.room.vh - ideal) + kind[a.kind] + (a.station === st ? 0 : 2);
      if (c < cost) (cost = c), (best = g);
    }
    return best ?? (dock && !this.overlay.low ? this.onDock() : null);
  }

  // ---------- the decision, once a frame ----------
  private decide() {
    const v = this.vel;
    const pace = v.pace;
    if (!this.shown) return;

    // fast travel: gone until the page has arrived somewhere
    if (this.travel) return this.arriveWhenStill();

    const hurry = pace === "fast" || pace === "extreme";
    this.turned = v.flipped ? 0.6 : Math.max(0, this.turned - this.dt);
    if (hurry && !this.rushing && v.run > 0.8) {
      this.rushing = true;
      this.rush++;
    } else if (!hurry && v.speed < SLOW) this.rushing = false;

    if (this.reduced) return this.decideCalm();
    if (this.play.on && this.prio === FORCED) return;

    if (pace === "extreme" && v.run > 0.9 && this.visible && this.state !== "PANIC" && !this.hold && (this.prio < FORCED || !this.grounded)) {
      this.start(this.panic(), FORCED);
      return;
    }
    if (this.prio >= MOVE || this.flying) return;

    if (!this.cur || !this.grounded) {
      if (hurry) return;
      const g = this.choose();
      if (g) this.start(this.enter(g), MOVE);
      return;
    }

    const ok = this.stays(this.cur);
    if (this.turned > 0 && ok && this.prio < REACT && this.leaves() > 0.5 && !this.wait("flip", 2.5)) {
      this.turned = 0;
      this.start(this.brake(), REACT);
      return;
    }
    if (ok) {
      if (this.cur.station === this.focus()) return;
      // slow enough to let him finish the sentence
      if (v.speed < SLOW && this.bubbles.logi.time > 0) return;
    }
    const dock = this.cur.kind === "dock";
    const g = this.choose(!hurry);
    if (g && (g.a !== this.cur || (dock && !ok)) && (dock || !(ok && g.a.station !== this.focus()))) {
      const up = v.dir < 0 && g.a.kind !== "dock";
      if (up && !this.wait("up", 45)) this.speakLater = this.once("up") ? "forgot" : "back";
      this.start(this.go(g, hurry && !up), MOVE);
      return;
    }
    if (ok) return;
    if (hurry && v.dir > 0 && v.run > 0.5) this.start(this.panic(), FORCED);
    else if (this.overlay.low || this.x > this.room.right - this.H * 0.3) this.start(this.poofOut(), FORCED);
    else if (this.cur.frame && this.anchors.gone(this.cur.frame, window.scrollY, this.room.vh)) this.start(this.leap(), MOVE);
    // the page came to rest with no good place left for him: he steps out instead of standing in the way
    else if (v.still > 0.5 && this.prio < REACT) this.start(this.poofOut(), FORCED);
  }
  private speakLater: LineId | null = null;

  private decideCalm() {
    if (this.prio >= MOVE) return;
    if (this.cur && this.stays(this.cur) && this.cur.station === this.focus()) return;
    const g = this.choose();
    if (g && g.a !== this.cur && this.vel.pace !== "extreme") this.start(this.fade(g), MOVE);
    else if (this.cur && !this.stays(this.cur)) this.vanish();
  }

  private arriveWhenStill() {
    const t = this.travel!;
    if (this.prio === FORCED && this.act) return; // still leaving
    this.show(false);
    this.grounded = false;
    this.cur = null;
    t.calm = this.vel.speed < 0.3 ? t.calm + this.dt : 0;
    t.t += this.dt;
    if (t.calm < 0.1 && t.t < 3.2) return;
    if (t.t < 0.15) return; // the jump has not begun
    const g = this.choose(t.calm > 0.5);
    if (!g && t.t < 3.5) return;
    this.travel = null;
    this.vel.run = 0;
    if (!g) return this.start(null);
    if (this.reduced) this.start(this.fade(g), MOVE);
    else this.start(t.to === "island" && this.wasHome ? this.comeHome(g) : this.poofIn(g), FORCED);
    this.wasHome = false;
  }
  private wasHome = false;
  private quiet = 0; // seconds of calm scrolling
  private inDoc = false;
  private onto = ""; // surface and scroll position of the last frame on the ground
  private lastY = 0;
  private moved = "";
  private dt = 0;

  // ---------- acts ----------
  private *sleepFor(s: number): Act {
    for (let t = 0; t < s; ) t += yield;
  }
  /** play a clip to its end */
  private *done(name: string, power?: number, cap = 6): Act {
    let over = false;
    this.actor.play(name, { facing: this.face, power, onDone: () => (over = true) });
    for (let t = 0; !over && t < cap; ) t += yield;
  }
  private *clipAct(name: string, l?: LineId, cap?: number): Act {
    this.set("INTERACT");
    if (l) this.speak(l);
    yield* this.done(name, undefined, cap);
    yield* this.reading();
  }
  private *reading(): Act {
    if (this.bubbles.logi.time > 0) this.clip("idle");
    while (this.bubbles.logi.time > 0) yield;
  }
  private *wake(): Act {
    this.set("RECOVER");
    this.sfx("wake");
    yield* this.done("wake");
  }
  private *themeAct(night: boolean): Act {
    this.set("INTERACT");
    if (night) return void (yield* this.done("flashlight"));
    yield* this.done("coverEyes");
    yield* this.done("shades");
  }
  private *brake(): Act {
    this.set("RUN");
    this.sfx(moveSfx.brake, 0.6);
    yield* this.done("brake");
    yield* this.done("turn");
    this.face = -this.face as Facing;
  }

  private place(g: Goal) {
    this.cur = g.a;
    this.x = g.s.x;
    this.g = null;
    this.lift = 0;
    this.grounded = true;
    this.follow(0);
    this.arrived(g.a);
  }
  private arrived(a: Anchor) {
    this.history.push(a.id);
    if (this.history.length > 12) this.history.shift();
    this.fidget = 6;
    this.face = this.x < this.room.vw / 2 ? 1 : -1;
  }
  private *fade(g: Goal): Act {
    if (this.visible) {
      this.hush();
      this.body.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: "forwards" });
      yield* this.sleepFor(0.15);
    }
    this.place(g);
    this.show(true);
    this.set("IDLE");
    this.clip("idle");
    this.body.getAnimations().forEach((a) => a.cancel());
    this.body.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
    yield* this.sleepFor(0.25);
  }
  private *poofOut(): Act {
    this.set("FAST_TRAVEL");
    this.hush();
    this.sfx(moveSfx.poofOut);
    yield* this.done("poofOut", undefined, 1);
    this.vanish();
  }
  private *poofIn(g: Goal): Act {
    this.set("FAST_TRAVEL");
    this.place(g);
    this.clip("poofIn");
    this.show(true);
    this.sfx(moveSfx.poofIn);
    yield* this.done("poofIn", undefined, 1);
  }
  /** a30: grabs on and is pulled up and away */
  private *flyOff(): Act {
    this.set("FAST_TRAVEL");
    this.wasHome = true;
    this.hush();
    this.clip("returnGrab");
    yield* this.sleepFor(0.32);
    this.sfx(moveSfx.fly);
    this.grounded = false;
    this.cur = null;
    let v = -2 * this.H;
    while (this.y > -this.H * 0.4) {
      const dt = yield;
      v -= 34 * this.H * dt;
      this.y += v * dt;
      this.vy = v;
    }
    this.vanish();
  }
  private *comeHome(g: Goal): Act {
    this.x = g.s.x;
    this.y = -this.H * 0.3;
    this.show(true);
    this.set("FAST_TRAVEL");
    yield* this.flight(g, { clip: "returnArrive", quiet: true });
    // the clip lands by itself and ends in a wave
    this.prio = REACT;
    this.set("RECOVER");
    for (let t = 0; this.grounded && this.actor.busy && this.actor.clip === "returnArrive" && t < 4; ) t += yield;
  }
  /** his floor is about to fade: down behind the dock, back in at the next stop */
  private *leap(): Act {
    this.hush();
    this.set("ANTICIPATE");
    yield* this.done("anticipate");
    this.set("FALL");
    this.grounded = false;
    this.cur = null;
    this.clip("air");
    let v = -7 * this.H;
    while (this.y < this.room.floor + this.H * 1.2) {
      const dt = yield;
      v += GRAVITY * this.H * dt;
      this.y += v * dt;
      this.vy = v;
    }
    this.vanish();
  }

  /** from off stage: falls in when the page goes down, climbs in when it goes up */
  private *enter(g: Goal): Act {
    const from = this.vel.dir > 0 || this.vel.run === 0 || g.a.kind === "dock";
    this.x = clamp(g.s.x + (g.s.x < this.room.vw / 2 ? 0.7 : -0.7) * this.H, this.H * 0.4, this.room.right - this.H * 0.4);
    this.y = from ? -this.H * 0.15 : this.room.floor + this.H * 1.05;
    this.vy = 0;
    this.show(true);
    if (!from) this.set("CLIMB");
    yield* this.flight(g, { drop: from });
  }

  /** from one surface to the next: run up, spring, fly, land */
  private *go(g: Goal, late: boolean): Act {
    this.destId = g.a.id;
    // a sentence just begun may finish on the way, if nobody is in a hurry
    if (this.vel.speed > SLOW || g.a.station !== this.cur?.station) this.hush();
    const from = this.cur!;
    const dx = g.s.x - this.x;
    if (Math.abs(dx) > this.H * 0.2) this.face = dx > 0 ? 1 : -1;
    if (late) {
      this.set("FALL");
      this.sfx(moveSfx.slip);
      this.clip("slip");
      if (!this.wait("late", 14)) this.speak((["wait", "tooFast", "explaining"] as const)[this.taps.i++ % 3]);
      yield* this.sleepFor(0.24);
    } else {
      const quick = this.vel.speed > SLOW;
      if (this.vel.speed < 0.7) {
      const reach = this.H * (quick ? RUN_V * 0.2 : WALK_V * (this.vel.speed > 0.05 ? 0.25 : 0.6));
      const edge = this.anchors.slot(from, this.room, { near: this.x + clamp(dx, -reach, reach) });
      if (edge && Math.abs(edge.x - this.x) > this.H * 0.25) yield* this.walk(edge.x, quick, this.vel.speed < 0.05 && Math.abs(edge.x - this.x) < this.H * 0.7);
      }
    }
    // all the time in the world and a long way to go: a proper run-up
    if (!late && this.vel.speed < 0.05 && Math.abs(g.s.x - this.x) > this.H * 2.5 && !this.wait("runUp", 25)) {
      this.face = g.s.x > this.x ? 1 : -1;
      yield* this.done("runUp", undefined, 2);
    }
    const again = this.find(this.destId ?? g.a.id);
    const now = (again && again.kind !== "dock" && this.fits(again, this.x)) || this.choose();
    if (!now || (now.a === this.cur && now.a.kind !== "dock")) return;
    yield* this.flight(now, { prep: !late });
  }

  private *walk(to: number, run: boolean, sneak = false): Act {
    const a = this.cur!;
    const dir = to > this.x ? 1 : -1;
    // a gap in the free part of the surface (a title above it): jump it
    const inside = a.slots.filter((s) => s.x > Math.min(to, this.x) && s.x < Math.max(to, this.x));
    if (inside.length * 6 < Math.abs(to - this.x) - 14) return void (yield* this.flight({ a, s: { x: to, rough: 0 } }, { prep: true }));
    this.face = dir;
    const v = (run ? RUN_V : sneak ? 0.6 : WALK_V) * this.H;
    const gait = run ? "run" : sneak ? "cautious" : "walk";
    let now = 0;
    this.set(run ? "RUN" : "WALK");
    this.clip(gait);
    while (this.cur && (to - this.x) * dir > 1) {
      const dt = yield;
      if (!this.cur) return;
      now = Math.min(v, now + v * 7 * dt);
      const step = Math.min(now * dt, Math.abs(to - this.x));
      // letters are stepping stones: hop on a real change of height, shoes take the rest
      const ahead = this.x + dir * this.H * 0.16;
      const rise = this.anchors.ground(this.cur, ahead, this.H) - this.anchors.ground(this.cur, this.x, this.H);
      if (this.cur.ink && Math.abs(rise) > this.H * 0.1 && Math.abs(to - this.x) > this.H * 0.3) {
        const x = clamp(this.x + dir * this.H * 0.36, Math.min(to, this.x), Math.max(to, this.x));
        yield* this.flight({ a: this.cur, s: { x, rough: 0 } }, { hop: true });
        this.set(run ? "RUN" : "WALK");
        this.face = dir;
        this.clip(gait);
        continue;
      }
      this.x += dir * step;
      this.vx = dir * now;
    }
    this.vx = 0;
  }

  /** a ballistic arc to a surface that may itself be moving */
  private *flight(g: Goal, o: { prep?: boolean; hop?: boolean; drop?: boolean; clip?: string; quiet?: boolean } = {}): Act {
    const H = this.H;
    const { vh } = this.room;
    const grav = GRAVITY * H;
    if (o.prep && this.grounded) {
      this.set("ANTICIPATE");
      this.clip("anticipate");
      this.sfx(moveSfx.prep, 0.6);
      yield* this.sleepFor(this.vel.speed > SLOW ? 0.11 : 0.16);
    }
    for (;;) {
      let { a, s } = g;
      const id = a.id;
      this.destId = id;
      const x0 = this.x;
      const y0 = this.y;
      const aim = this.screenY(a, s.x);
      const up = y0 - aim;
      const face = s.x - x0;
      if (Math.abs(face) > H * 0.15) this.face = face > 0 ? 1 : -1;
      // too high for one jump: catch the edge, then pull up
      const climb = up > 3.2 * H && a.edge ? 1.3 * H : 0;
      const hang = up > 1.7 * H ? 0.95 * H + climb : 0;
      const y1 = aim + hang;
      let gy = grav;
      let v0: number;
      if (o.drop) v0 = Math.max(this.vy, 0);
      else {
        const apex = hang ? 0.06 * H : o.hop ? 0.16 * H : clamp(0.32 * H + Math.abs(face) * 0.1, 0.32 * H, 1.05 * H) * (this.vel.speed > NORMAL ? 0.6 : 1);
        const top = Math.min(y0, y1) - apex;
        v0 = -Math.sqrt(2 * gy * (y0 - top));
      }
      let T = (-v0 + Math.sqrt(Math.max(0, v0 * v0 + 2 * gy * (y1 - y0)))) / gy;
      const most = hang ? Math.min(0.62, this.airTime()) : this.airTime();
      if (T > most) {
        // same arc, played faster
        const k = T / most;
        gy *= k * k;
        v0 *= k;
        T = most;
      }
      T = Math.max(T, 0.16);
      this.grounded = false;
      this.flying = true;
      this.cur = null;
      this.set(hang ? "CLIMB" : o.drop || y1 > y0 + 1.5 * H ? "FALL" : "JUMP");
      if (!o.quiet) this.sfx(y1 - y0 > 3 * H ? moveSfx.fall : moveSfx.jump, o.hop ? 0.3 : 0.7);
      const clumsy = !o.hop && !hang && this.y < aim - 1.2 * H && tour[a.station]?.arrive === "splat" && !this.seen.has(`${a.station}:splat`);
      this.clip(o.clip ?? (clumsy || this.state === "PANIC" ? "panic" : "air"));
      let t = 0;
      let lost: Goal | null | undefined;
      while (t < T) {
        const dt = yield;
        t = Math.min(T, t + dt);
        const k = t / T;
        const live = this.find(this.destId);
        if (!live) {
          lost = this.choose();
          break;
        }
        a = live;
        const target = this.screenY(a, s.x) + hang;
        if (!o.hop && k < 0.7 && (target < H * 0.75 || target > this.room.floor + vh * 0.7)) {
          // the page has moved on: aim for what is there now
          lost = this.choose();
          break;
        }
        const y = y0 + v0 * t + (gy * t * t) / 2 + (target - y1) * k * k * (3 - 2 * k);
        this.vx = (s.x - x0) / T;
        this.vy = (y - this.y) / Math.max(dt, 0.001);
        this.y = y;
        this.x = x0 + (s.x - x0) * k;
      }
      if (lost !== undefined) {
        if (!lost) return void (yield* this.panic());
        g = lost;
        o = { drop: this.vy > 0 };
        continue;
      }
      // contact
      const impact = Math.max(0, v0 + gy * T) / H;
      this.vx = this.vy = 0;
      this.cur = a;
      this.grounded = true;
      this.flying = false;
      this.g = this.anchors.ground(a, this.x, H);
      this.lift = hang;
      this.destId = null;
      if (hang) return void (yield* this.pullUp(climb));
      if (o.hop) return;
      this.arrived(a);
      if (o.clip === "returnArrive") return;
      // flat on his face only when there is time to see it
      yield* this.landing(clamp((impact - 5) / 16, 0, 1), clumsy && this.vel.speed < SLOW * 0.7 && this.once(`${a.station}:splat`));
      return;
    }
  }
  private *pullUp(climb: number): Act {
    this.set("CLIMB");
    if (climb) {
      this.clip("climb");
      this.sfx(moveSfx.climb);
      while (this.lift > this.H * 0.95) {
        const dt = yield;
        this.vy = -5 * this.H;
        this.lift -= 5 * this.H * dt;
      }
    } else {
      this.clip("hang");
      yield* this.sleepFor(0.14);
    }
    this.vy = 0;
    const from = this.lift;
    this.clip("pullUp");
    for (let t = 0; t < 0.34; ) {
      t += yield;
      const k = Math.min(1, t / 0.34);
      this.lift = from * (1 - k * k * (3 - 2 * k));
    }
    this.lift = 0;
    if (this.cur) this.arrived(this.cur);
  }
  private *landing(power: number, splat: boolean): Act {
    this.set("LAND");
    this.sfx(power > 0.5 ? moveSfx.landHeavy : moveSfx.landSoft, 0.4 + power * 0.6);
    if (splat) {
      this.prio = REACT;
      yield* this.done("splat");
      yield* this.done("getUp");
      this.set("RECOVER");
      if (this.cur?.station === "kaigo") this.speak("planned");
      yield* this.done("planned");
      yield* this.reading();
      return;
    }
    this.clip("land", power);
    yield* this.sleepFor(0.08 + power * 0.1);
    this.prio = REACT; // from here the page may take him away again
    if (power > 0.45) {
      this.set("RECOVER");
      yield* this.done("recover", power, 1);
    } else yield* this.sleepFor(0.08);
    if (this.speakLater) this.speak(this.speakLater);
    this.speakLater = null;
  }

  /** the page is a blur: hold on to nothing until it slows down, then drop on whatever is there */
  private *panic(): Act {
    this.set("PANIC");
    this.hush();
    this.grounded = false;
    this.cur = null;
    this.clip("panic");
    this.sfx(moveSfx.panic);
    if (!this.wait("late", 10)) this.speak((["tooFast", "wait", "explaining"] as const)[this.taps.i++ % 3]);
    const { vh, vw } = this.room;
    const hy = Math.max(this.H * 1.3, vh * 0.27);
    const hx = clamp(this.x, vw * 0.2, Math.min(this.room.right, vw) * 0.8);
    let none = 0;
    for (let t = 0; ; ) {
      const dt = yield;
      t += dt;
      const k = 1 - Math.exp(-dt / 0.16);
      this.x += (hx + Math.sin(t * 3.1) * this.H * 0.25 - this.x) * k;
      const y = this.y + (hy + Math.sin(t * 5.3) * this.H * 0.16 - this.y) * k;
      this.y = y;
      this.vx = Math.cos(t * 3.1) * this.H * 0.8;
      this.vy = this.vel.v * vh * 0.5;
      if (t < 0.35 || this.vel.speed > 0.9) continue;
      const g = this.choose();
      if (g) {
        this.vy = 3 * this.H;
        const hard = this.screenY(g.a, g.s.x) - this.y > 1.5 * this.H;
        const below = this.screenY(g.a, g.s.x) > this.y + this.H * 0.2;
        yield* this.flight(g, { drop: below, clip: "panic" });
        yield* this.after(hard);
        return;
      }
      none += dt;
      if (none > 0.7) break;
    }
    // nowhere to stand: out at the bottom, back when there is
    let v = 2 * this.H;
    while (this.y < this.room.floor + this.H * 1.2) {
      const dt = yield;
      v += GRAVITY * this.H * dt;
      this.y += v * dt;
    }
    this.vanish();
  }
  private *after(hard: boolean): Act {
    if (this.rush >= 3 && this.vel.speed < SLOW && this.once("please")) {
      this.set("INTERACT");
      this.speak("please");
      yield* this.done("please");
      return;
    }
    if (hard && !this.wait("fine", 25)) {
      this.set("RECOVER");
      this.speak(this.taps.i % 2 ? "fine" : "intentional");
      yield* this.done("recover");
      yield* this.reading();
    }
  }

  private *ride(): Act {
    this.set("INTERACT");
    this.hush();
    const a = this.cur!;
    const lo = a.slots[0].x;
    const hi = Math.min(a.slots[a.slots.length - 1].x, this.room.right - this.H * 0.3);
    this.clip("ride");
    while (this.play.on && this.cur) {
      const dt = yield;
      const to = clamp(this.play.x, lo, hi);
      const x = this.x + (to - this.x) * (1 - Math.exp(-dt / 0.07));
      this.vx = (x - this.x) / Math.max(dt, 0.001);
      if (Math.abs(this.vx) > this.H * 0.6) this.face = this.vx > 0 ? 1 : -1;
      this.clip("ride");
      this.x = x;
    }
    this.vx = 0;
    this.vel.rest(); // the playhead moved the page, not the visitor
    this.prio = REACT;
    if (this.play.fast > 6) yield* this.done("dizzy", undefined, 2.6);
    else yield* this.done("recover");
  }

  // ---------- at a stop ----------
  private target(kind: string) {
    const f = this.cur?.frame;
    const host = f?.sticky ? f.el.parentElement : f?.el;
    return host?.querySelector<HTMLElement>(`[data-logi-target=${kind}]`)?.getBoundingClientRect() ?? null;
  }
  private open(b: Beat) {
    if (!this.actor.has(b.clip === "point" ? "pointL" : b.clip)) return false;
    if (b.when === "me") return !!this.cur?.frame?.el.querySelector("[data-logi-clip=sketsa]");
    return true;
  }
  private next(): [string, Beat] | null {
    const st = this.cur!.station;
    const beats = tour[st]?.beats ?? [];
    for (const [i, b] of beats.entries()) {
      const key = `${st}:${i}`;
      if (this.seen.has(key)) continue;
      return this.open(b) ? [key, b] : null;
    }
    return null;
  }
  private *station(): Act {
    for (;;) {
      if (!this.cur) return;
      if (this.state !== "IDLE" || this.actor.clip !== "idle") {
        this.set("IDLE");
        this.clip("idle");
      }
      const dt = yield;
      const v = this.vel;

      // the first scroll away from the name
      if (this.cur.station === "island" && v.run > 0.02 && v.dir > 0 && this.once("lookDown")) {
        yield* this.done("lookDown");
        continue;
      }
      // the playhead of the years is his path while the page scrolls
      if (this.cur.kind === "tl" && this.cur.station === "experience" && v.speed > 0.05 && !this.reduced) {
        const p = this.target("playhead");
        const s = p && this.anchors.slot(this.cur, this.room, { near: p.left });
        if (s && Math.abs(s.x - this.x) > this.H * 0.45) {
          yield* this.walk(s.x, Math.abs(s.x - this.x) > this.H * 1.5);
          continue;
        }
      }
      if (this.quiet < 0.35 || this.bubbles.logi.up || this.leaves() < 1.3) continue;

      if (this.tirta && this.cur.station === "island" && !this.next() && !this.seen.has("tirta")) {
        yield* this.meet();
        continue;
      }
      const n = this.next();
      if (n) {
        yield* this.beat(...n);
        continue;
      }
      if (this.idleFor() > this.idleAfter && !this.overlay.sheet) {
        yield* this.doze();
        return;
      }
      this.fidget -= dt;
      if (this.fidget < 0 && !this.reduced && this.idleFor() < this.idleAfter * 0.6) {
        this.fidget = 11 + Math.random() * 9;
        const n = Math.random();
        yield* this.done(n < 0.4 ? "glasses" : n < 0.8 ? "lookDown" : n < 0.9 ? "duck" : "peek");
      }
    }
  }
  /** seconds this surface stays useful at the present speed */
  private leaves() {
    const v = this.vel.v * this.room.vh;
    if (!v || !this.cur || (this.cur.frame?.sticky && Math.abs(this.anchors.frameTop(this.cur.frame, window.scrollY)) < 1)) return 9;
    return v > 0 ? (this.y - this.H * 0.75) / v : (this.room.floor - this.y) / -v;
  }
  private idleFor = () => (performance.now() - this.lastInput) / 1000;

  private *beat(key: string, b: Beat): Act {
    if (b.to !== undefined && !this.reduced) {
      const s = this.anchors.slot(this.cur!, this.room, { at: b.to });
      if (s && Math.abs(s.x - this.x) > this.H * 0.4) yield* this.walk(s.x, false);
      if (!this.cur) return;
    }
    const t = b.face ? this.target("content") : null;
    // the middle of the part he can see
    const tx = t ? (Math.max(0, t.left) + Math.min(this.room.vw, t.right)) / 2 : this.room.vw / 2;
    this.face = tx >= this.x ? 1 : -1;
    this.set(this.cur!.station === "island" ? "INTRO" : this.cur!.station === "experience" && b.clip === "rest" ? "REST" : "EXPLAIN");
    // pointL / pointR already say which side of the screen, so they are never mirrored
    if (b.clip === "point") this.actor.play(this.face > 0 ? "pointR" : "pointL", { facing: 1 });
    else this.actor.play(b.clip, { facing: this.face, loop: b.loop });
    if (b.line) this.speak(b.line);
    const total = b.line ? this.bubbles.logi.time : 0;
    let over = false;
    let kept = false;
    for (;;) {
      yield;
      const left = this.bubbles.logi.time;
      // heard enough of it not to say it again
      if (!kept && left <= total * 0.55) kept = this.once(key);
      if (!over && !this.actor.busy) {
        over = true;
        if (!b.loop && left > 0 && !this.reduced) this.clip("idle");
      }
      if (over && left <= 0) break;
    }
    this.once(key);
    yield* this.sleepFor(0.35 + (b.pause ?? 0));
  }

  private *meet(): Act {
    if (!this.once("tirta")) return;
    this.set("INTERACT");
    let back = false;
    const off = cast.on("tirta:waved", () => (back = true));
    try {
      this.face = 1;
      this.clip("waveTirta");
      cast.emit("tirta:wave");
      for (let t = 0; !back && t < 5; ) t += yield;
      if (!back) return;
      yield* this.clipAct("shrug", "dimension");
    } finally {
      off();
    }
  }

  private *doze(): Act {
    this.set("REST");
    this.clip("sit");
    yield* this.sleepFor(Math.min(6, this.idleAfter / 4));
    this.clip("sleep");
    this.sfx("snore", 0.5);
    yield* this.sleepFor(4);
    this.asleep = true; // the loop stops; the next input starts it
    for (;;) yield;
  }

  // ---------- the loop ----------
  private stop() {
    cancelAnimationFrame(this.raf);
    clearTimeout(this.timer);
    this.raf = this.timer = 0;
  }
  private kick() {
    if (this.dead || this.hiddenTab || this.raf) return;
    clearTimeout(this.timer);
    this.timer = 0;
    this.raf = requestAnimationFrame(this.tick);
  }

  /** stand on the live surface */
  private follow(dt: number) {
    const a = this.cur!;
    const top = this.anchors.liveTop(a, this.room.floor);
    const want = this.anchors.ground(a, this.x, this.H);
    this.g = this.g === null || dt === 0 ? want : this.g + (want - this.g) * (1 - Math.exp(-dt / 0.04));
    this.y = top + this.g + this.lift;
  }

  private tick = (now: number) => {
    this.raf = 0;
    const t0 = this.stats ? performance.now() : 0;
    const dt = this.last ? clamp((now - this.last) / 1000, 0.001, 0.1) : 0.016;
    const real = this.last ? clamp((now - this.last) / 1000, 0.004, 1) : 0.016; // a long frame is not a fast scroll
    this.last = now;
    this.dt = dt;
    const { vh } = this.room;
    this.vel.update(window.scrollY, vh, real);
    this.quiet = this.vel.speed < SLOW * 1.6 ? this.quiet + dt : 0;
    this.rush *= Math.exp(-dt / 25);
    if (this.vel.jumped && this.shown && !this.travel && !this.hold && !(this.play.on && this.prio === FORCED)) {
      // a hash link or a restored position: he was never on the way
      this.hush();
      this.vanish();
      this.travel = { to: null, t: 0.1, calm: 0 };
    }
    this.decide();
    if (this.act?.next(dt).done) {
      this.prio = CALM;
      this.act = null;
    }
    if (this.shown && !this.act && !this.travel && this.grounded && this.cur) this.start(this.station());
    if (this.grounded && this.cur) {
      const y0 = this.y;
      const on = this.cur;
      const sy = window.scrollY;
      this.follow(dt);
      // the floor itself moved (a panel got shorter with the next year): he drops or hops after it
      const own = this.y - y0 - (on.frame && this.onto === on.id ? this.anchors.frameTop(on.frame, sy) - this.anchors.frameTop(on.frame, this.lastY) : this.y - y0);
      if (Math.abs(own) > this.H * 0.45 && this.prio < MOVE && !this.lift && !this.reduced && this.vel.speed < NORMAL) {
        const a = on;
        this.y = y0;
        this.start(this.flight({ a, s: { x: this.x, rough: 0 } }, { drop: own > 0 }), MOVE);
      }
      this.onto = on.id;
      this.lastY = sy;
      if (this.prio < MOVE && (this.y < -this.H * 0.05 || this.y > this.room.floor + this.H * 1.05)) {
        this.hush();
        this.vanish();
      }
    }

    if (this.visible) {
      // On a surface that scrolls he belongs to the document, so the compositor carries both and his feet cannot
      // lag behind. On a stuck one, and in the air, he belongs to the window.
      const f = this.grounded ? this.cur?.frame : null;
      const doc = !!f && (!f.sticky || Math.abs(this.anchors.frameTop(f, window.scrollY)) > 1);
      if (doc !== this.inDoc) {
        this.inDoc = doc;
        this.body.style.position = doc ? "absolute" : "fixed";
      }
      const move = `translate3d(${this.x.toFixed(1)}px,${(this.y + (doc ? window.scrollY : 0)).toFixed(1)}px,0)`;
      if (move !== this.moved) this.body.style.transform = this.moved = move;
      this.actor.setMotion({ vx: this.vx / this.H, vy: this.grounded ? (this.lift ? this.vy / this.H : 0) : this.vy / this.H, grounded: this.grounded && !this.lift });
      const p = this.pointer;
      const near = p && now - p.t < 5000 && this.prio === CALM ? { x: (p.x - this.x) / this.H, y: (p.y - this.y) / this.H + 0.79 } : null;
      this.actor.lookAt(near && Math.hypot(near.x, near.y) < 7 ? near : null);
      this.alive = this.actor.update(dt);
    } else this.alive = false;

    const room = (): BubbleRoom => ({ w: this.room.vw, floor: this.room.floor, right: this.room.right, head: this.H * 0.3, boxes: this.anchors.boxesOnScreen(window.scrollY, vh) });
    const b1 = this.bubbles.logi.update(dt, room, this.inDoc, !this.grounded);
    const b2 = this.bubbles.tirta.update(dt, room);

    if (this.stats) {
      this.stats.ms.push(performance.now() - t0);
      this.stats.frames++;
    }
    if (this.hiddenTab || this.dead) return;
    // awake only as much as needed
    const moving = this.vel.still < 0.4 || this.vel.v !== 0 || this.prio >= REACT || !!this.travel || this.vx !== 0 || b2;
    if (moving) this.kick();
    else if (this.asleep) this.last = 0;
    else {
      const ms = b1 || this.actor.busy ? 34 : this.alive ? 80 : this.shown && this.visible ? 400 : 0;
      if (ms) this.timer = window.setTimeout(() => this.kick(), ms);
      else this.last = 0;
    }
  };
}
