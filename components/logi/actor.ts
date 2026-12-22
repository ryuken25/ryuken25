// Plays clips on a canvas the size of the character. It knows nothing about the page: the controller moves `el`,
// tells it how fast he travels and where the pointer is, and calls update() from its own frame loop.
import type { Cue, Facing, LogiActor, PlayOpts } from "./contract";
import { drawLogi } from "./rig/draw";
import { blend, clamp, copy, newPose, rest, same } from "./rig/pose";
import { Clip, Clips, GROUND, H, Now, Pose } from "./rig/types";

// room around him, in units: raised arms, a sign held up, things above his head, a tumble about his middle
const WIDE = 320, UP = 770, DOWN = 130;
const REST_AFTER = 8; // seconds of idling before he stops costing anything
const D = Math.PI / 180;

export interface ActorOptions {
  /** paper coloured edge around the silhouette, CSS px at 100 px tall. 0 turns it off */
  edge?: number;
}
/** The contract plus what the lab needs. */
export interface LabActor extends LogiActor {
  /** put a clip at a frame and draw it, for scrubbing. Overlap is simulated from the start of the clip */
  seek(clip: string, frame: number, opts?: PlayOpts): void;
  readonly frame: number;
  readonly pose: Pose;
  draws: number;
  /** milliseconds spent in the last drawing */
  cost: number;
  /** draw any pose, without a clip */
  show(p: Pose, facing?: Facing, boil?: number): void;
}

export function createActor(clips: Clips, opt: ActorOptions = {}): LabActor {
  const el = document.createElement("canvas");
  const ctx = el.getContext("2d")!;
  let u = 100 / H, dpr = 1, edge = 0;

  let id = "", clip: Clip | null = null;
  let f = 0, tick = -1, done = false, opts: PlayOpts = {}, power = 1, facing: Facing = 1;
  let clock = 0, boil = 0, boilTick = 0, awake = 0, blinkAt = 2, dirty = true, reduced = false, idle = false;
  let cueFn: (c: Cue) => void = () => {};
  let look: { x: number; y: number } | null = null;
  const m = { vx: 0, vy: 0, grounded: true };
  const now: Now = { f: 0, p: 0, vx: 0, vy: 0, grounded: true, facing: 1, power: 1 };

  const cur = newPose(), drawn = newPose(), from = newPose();
  let fade = 0, fadeLen = 0;
  let lx = 0, ly = 0; // eased look
  // hair spring: position and speed of the lag, and where the head was
  let hx = 0, hvx = 0, hy = 0, hvy = 0, px = NaN, py = 0;

  const step = () => (clip?.fps === 24 ? 1 : clip?.fps === 8 ? 3 : 2);
  const loops = () => !!(opts.loop ?? clip?.loop);

  function size(h: number) {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    u = h / H;
    edge = ((opt.edge ?? 1.7) * clamp(h / 100, 0.8, 2)) / u;
    const w = Math.ceil(WIDE * 2 * u), t = Math.ceil((UP + DOWN) * u);
    el.style.width = w + "px";
    el.style.height = t + "px";
    el.width = w * dpr;
    el.height = t * dpr;
    dirty = true;
  }

  function sample(at: number) {
    if (!clip) return;
    const dir = facing;
    now.f = at;
    now.p = clamp(at / clip.dur);
    now.vx = m.vx * dir;
    now.vy = m.vy;
    now.grounded = m.grounded;
    now.facing = facing;
    now.power = power;
    rest(cur, clip.view);
    clip.pose(cur, now);
  }

  /** layers every clip gets for free: blink, pointer, hair that arrives late */
  function layers(dt: number) {
    if (!clip || clip.auto === false) return;
    if (clock > blinkAt) {
      cur.blink = true;
      if (clock > blinkAt + 0.13) blinkAt = clock + (Math.random() < 0.2 ? 0.16 : 2.2 + Math.random() * 3);
    }
    const k = 1 - Math.exp(-dt * 9);
    const tx = look ? clamp(look.x / 1.6, -1, 1) : 0, ty = look ? clamp(look.y / 1.6, -1, 1) : 0;
    lx += (tx - lx) * k;
    ly += (ty - ly) * k;
    if (Math.abs(lx) + Math.abs(ly) > 0.02) {
      const mirrored = facing * cur.flip < 0 && cur.view !== "front" && cur.view !== "back";
      const x = mirrored ? -lx : lx;
      cur.look[0] = clamp(cur.look[0] + x, -1, 1);
      cur.look[1] = clamp(cur.look[1] + ly, -1, 1);
      cur.headTurn = clamp(cur.headTurn + x * 0.7, -1, 1);
      cur.nod = clamp(cur.nod + ly * 0.5, -1, 1);
      if (cur.view === "side" || cur.view === "back") cur.headTilt += (cur.view === "side" ? ly * 5 : x * 4);
    }
    // where the head is; the hair follows it on a soft spring
    const a = cur.lean * D;
    const qx = cur.x + cur.hip[0] + Math.sin(a + cur.headTilt * D * 0.5) * 230, qy = cur.y + cur.hip[1] - (cur.squash - 1) * H;
    let sx = m.vx * facing * H, sy = m.vy * H; // units a second
    if (px === px && dt > 0) {
      sx += clamp((qx - px) / dt, -900, 900);
      sy += clamp((qy - py) / dt, -900, 900);
    }
    px = qx;
    py = qy;
    for (let left = Math.min(dt, 0.2); left > 0; left -= 1 / 60) {
      const h = Math.min(left, 1 / 60);
      hvx += ((clamp(-sx * 0.032, -26, 26) - hx) * 170 - hvx * 11) * h;
      hx += hvx * h;
      hvy += ((clamp(sy * 0.00034, -0.1, 0.3) - hy) * 170 - hvy * 11) * h;
      hy += hvy * h;
    }
    cur.hair[0] += hx;
    cur.hair[1] += hy;
    cur.cowlick += clamp(hvx * 0.09 + hx * 0.7, -48, 48) + clamp(-hvy * 9, -20, 20);
  }

  function paint(p: Pose) {
    const t0 = performance.now(), w = el.width, h = el.height;
    ctx.clearRect(0, 0, w, h);
    const s = u * dpr;
    const at = { u: s, x: w / 2, y: UP * s, facing, boil, extra: clamp((1.25 / u - 5) * 0.6, 0, 3) };
    drawLogi(ctx, p, at);
    if (edge > 0) drawLogi(ctx, p, { ...at, edge });
    api.draws++;
    api.cost = performance.now() - t0;
    copy(drawn, p);
    dirty = false;
  }

  /** make the drawing for clip frame `at`, `dt` seconds after the previous one */
  function pose(at: number, dt: number) {
    sample(at);
    if (fade < fadeLen) {
      fade += step();
      const w = clamp(fade / (fadeLen + step()));
      if (w < 1) blend(cur, from, cur, w * w * (3 - 2 * w), 0.4);
    }
    layers(dt);
  }

  function start(name: string, o: PlayOpts, keepPose: boolean) {
    const c = clips[name];
    if (!c) {
      if (process.env.NODE_ENV !== "production") console.warn("[logi] no clip", name);
      return false;
    }
    const f0 = facing;
    if (clip && keepPose) {
      copy(from, drawn);
      fade = 0;
      fadeLen = c.fade ?? 4;
    } else fade = fadeLen = 0;
    id = name;
    clip = c;
    opts = { ...o };
    facing = o.facing ?? facing;
    if (facing !== f0 && fadeLen) from.flip = -from.flip as 1 | -1; // blend from where he was looking
    power = now.power = o.power ?? 1;
    f = 0;
    tick = -1;
    done = false;
    awake = clock;
    idle = false;
    return true;
  }

  function fire(a: number, b: number) {
    for (const [at, cue, when] of clip!.cues ?? []) if (at >= a && at < b && (!when || when(now))) cueFn(cue);
  }

  const api: LabActor = {
    el,
    draws: 0,
    cost: 0,
    get frame() {
      return f;
    },
    get pose() {
      return drawn;
    },
    layout: (h) => ({ w: Math.ceil((WIDE * 2 * h) / H), h: Math.ceil(((UP + DOWN) * h) / H), footX: Math.ceil((WIDE * 2 * h) / H) / 2, footY: (UP * h) / H }),
    setHeight: size,
    get clip() {
      return id;
    },
    get busy() {
      if (!clip || done) return false;
      return clip.cut !== undefined ? f < clip.cut : !loops();
    },
    has: (name) => !!clips[name],
    get clips() {
      return Object.keys(clips);
    },
    play(name, o = {}) {
      if (!start(name, o, true)) o.onDone?.(); // nobody waits for a scene that is not there
    },
    setMotion(v) {
      if (Math.abs(v.vx - m.vx) + Math.abs(v.vy - m.vy) > 0.05) awake = clock;
      m.vx = v.vx;
      m.vy = v.vy;
      m.grounded = v.grounded;
    },
    lookAt(p) {
      if ((!p && look) || (p && (!look || Math.abs(p.x - look.x) + Math.abs(p.y - look.y) > 0.15))) awake = clock;
      if (p && look) {
        look.x = p.x;
        look.y = p.y;
      } else look = p && { x: p.x, y: p.y };
    },
    onCue(fn) {
      cueFn = fn;
    },
    setReduced(on) {
      reduced = on;
      dirty = true;
      tick = -1;
    },
    update(dt) {
      if (!clip) return false;
      dt = Math.min(dt, 0.1);
      if (idle && clock === awake) idle = false;
      if (idle) return false;
      clock += dt;

      // time, or distance for clips whose feet have to stay planted
      let rate = opts.speed ?? 1;
      if (clip.stride) {
        const v = Math.abs(clip.axis === "y" ? m.vy : m.vx) * H;
        if (v > 1) rate *= clamp(((v / clip.stride) * clip.dur) / 24, 0.35, 2.4);
      }
      const f0 = f;
      f += dt * 24 * rate;
      let ended = false;
      if (f0 === 0 && tick < 0) fire(-1, 0);
      if (f < clip.dur) fire(f0, f);
      else if (loops()) {
        fire(f0, clip.dur);
        const back = clip.loopFrom ?? 0;
        f = back + ((f - back) % (clip.dur - back));
        fire(back, f);
      } else if (!done) {
        fire(f0, clip.dur + 1);
        ended = done = true;
      }
      if (done) f = clip.dur;

      const st = step(), t = Math.floor(f / st + 1e-4);
      if (reduced) {
        if (tick !== 0) {
          tick = 0;
          rest(cur, clip.view);
          fadeLen = 0;
          sample(clip.key ?? (loops() ? 0 : clip.dur));
          for (const p of cur.props) if (p.at === "world") p.v = 0.5;
          paint(cur);
        }
      } else {
        const beat = Math.floor(clock * 8), fresh = t !== tick;
        // the boil waits for the next drawing instead of forcing one of its own: 8, 12 or 24 redraws, never the sum
        const still = done && fade >= fadeLen;
        const turn = st === 3 ? fresh : (fresh || still) && beat !== boilTick;
        if (turn) {
          boil++;
          boilTick = beat;
        }
        if (fresh || (still && turn)) {
          const gap = tick < 0 ? st / 24 : still && !fresh ? 0.125 : st / 24 / Math.max(0.2, rate);
          tick = t;
          pose(t * st, gap);
        }
        if (turn || dirty || (fresh && !same(cur, drawn))) paint(cur);
      }

      if (ended) {
        const cb = opts.onDone, n = clip.next, was = clip;
        opts.onDone = undefined;
        cb?.();
        if (clip === was && done && n) start(n, { facing }, true);
      }
      if (reduced) return !done && !loops();
      idle = !!(clip.rest || done) && !drawn.blink && clock - awake > REST_AFTER;
      return !idle;
    },
    dispose() {
      el.width = el.height = 0;
      el.remove();
      clip = null;
      cueFn = () => {};
    },
    seek: undefined as never,
    show: undefined as never,
  };
  if (process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_LAB === "1") {
    api.seek = (name, frame, o = {}) => {
      if (name !== id || o !== opts || frame < f) {
        start(name, o, false);
        px = NaN;
        hx = hvx = hy = hvy = 0;
        f = 0;
        blinkAt = clock + 99;
        for (let i = 0; i <= frame; i += step()) {
          boil = Math.floor((i / 24) * 8);
          pose(i, step() / 24);
        }
        blinkAt = clock + 2;
      } else
        for (let i = (Math.floor(f / step()) + 1) * step(); i <= frame; i += step()) {
          boil = Math.floor((i / 24) * 8);
          pose(i, step() / 24);
        }
      f = frame;
      tick = Math.floor(frame / step());
      done = false;
      paint(cur);
    };
    api.show = (p, fc = 1, b = 1) => {
      facing = fc;
      boil = b;
      paint(p);
    };
  }
  size(100);
  return api;
}
