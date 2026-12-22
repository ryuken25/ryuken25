// Pose arithmetic and the authoring helpers clips are written with. No DOM in here.
import type { Clip, Now, Pose, PosePatch, Prop, V2, View } from "./types";

const D = Math.PI / 180;
export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const wave = (f: number, period: number, amp = 1, phase = 0) => Math.sin((f / period + phase) * 6.28319) * amp;

// ---------------------------------------------------------------- fields
type Num = Exclude<{ [K in keyof Pose]: Pose[K] extends number ? K : never }[keyof Pose], "flip">;
type Pair = { [K in keyof Pose]: Pose[K] extends V2 ? K : never }[keyof Pose];
const NUM = ("turn brow mouthOpen headTilt headTurn nod cowlick glassesTilt shrug lean ikL ikR toeL toeR x y rot pivot squash").split(" ") as Num[];
const PAIR = "look hair glassesOff hip footL footR".split(" ") as Pair[];
const ANG = "armL armR legL legR".split(" ") as Pair[];
const FLAG = "view eyes mouth legs sweat blush blink flip hidden".split(" ") as (keyof Pose)[];
const PNUM = ["x", "y", "rot", "s", "v"] as const;

/** the resting pose of a view; writes into `o` */
export function rest(o: Pose, view: View = "front"): Pose {
  const side = view === "side";
  for (const k of NUM) o[k] = 0;
  for (const k of PAIR) two(o[k], 0, 0);
  o.view = view;
  o.flip = 1;
  o.eyes = "normal";
  o.mouth = "smile";
  o.legs = "stand";
  o.sweat = o.blush = o.blink = o.hidden = false;
  o.turn = view === "threequarter" ? 0.55 : 0;
  o.ikL = o.ikR = o.squash = 1;
  o.pivot = 190;
  two(o.armL, 100, side ? 104 : 95);
  two(o.armR, side ? 94 : 80, side ? 84 : 85);
  two(o.legL, side ? 93 : 95, side ? 91 : 95);
  two(o.legR, side ? 88 : 85, side ? 92 : 85);
  o.footL[0] = side ? -11.5 : -37.6;
  o.footR[0] = side ? 2.2 : 37.6;
  o.props.length = 0;
  return o;
}
const two = (v: V2, a: number, b: number) => {
  v[0] = a;
  v[1] = b;
};
export function newPose(view?: View): Pose {
  const o = { props: [] as Prop[] } as unknown as Pose;
  for (const k of PAIR) o[k] = [0, 0];
  for (const k of ANG) o[k] = [0, 0];
  return rest(o, view);
}

/** writes a patch over a pose */
export function set(o: Pose, p: PosePatch): Pose {
  for (const k in p) {
    const v = p[k as keyof Pose] as unknown;
    if (k === "props") {
      o.props.length = 0;
      o.props.push(...(v as Prop[]));
    } else if (Array.isArray(v)) two(o[k as Pair], v[0], v[1]);
    else (o as unknown as Record<string, unknown>)[k] = v;
  }
  return o;
}
export const copy = (o: Pose, a: Pose) => set(o, a);

const near = (a: number, b: number) => ((((b - a) % 360) + 540) % 360) - 180;
export const angle = (a: number, b: number, t: number) => a + near(a, b) * t;

/** o = a..b at t. Angles take the short way, everything that cannot be mixed switches at `sw`. o may be a or b */
export function blend(o: Pose, a: Pose, b: Pose, t: number, sw = 0.5): Pose {
  const d = t < sw ? a : b;
  for (const k of NUM) o[k] = k === "rot" ? angle(a.rot, b.rot, t) : mix(a[k], b[k], t);
  for (const k of PAIR) two(o[k], mix(a[k][0], b[k][0], t), mix(a[k][1], b[k][1], t));
  for (const k of ANG) two(o[k], angle(a[k][0], b[k][0], t), angle(a[k][1], b[k][1], t));
  // the feet belong to the view: a stance from the front makes no sense from the side
  if (a.view !== b.view && (a.view === "side" || b.view === "side"))
    for (const k of ["footL", "footR", "legL", "legR", "armL", "armR"] as const) two(o[k], d[k][0], d[k][1]);
  for (const k of FLAG) (o as unknown as Record<string, unknown>)[k] = d[k];
  if (o.props !== d.props) {
    o.props.length = 0;
    o.props.push(...d.props);
  }
  return o;
}

/** true when the two poses would draw the same picture */
export function same(a: Pose, b: Pose): boolean {
  for (const k of FLAG) if (a[k] !== b[k]) return false;
  for (const k of NUM) if (Math.abs(a[k] - b[k]) > 0.02) return false;
  for (const l of [PAIR, ANG]) for (const k of l) if (Math.abs(a[k][0] - b[k][0]) + Math.abs(a[k][1] - b[k][1]) > 0.1) return false;
  if (a.props.length !== b.props.length) return false;
  for (let i = 0; i < a.props.length; i++) {
    const p = a.props[i], q = b.props[i];
    if (p === q) continue;
    if (p.k !== q.k || p.at !== q.at || p.z !== q.z) return false;
    for (const k of PNUM) if (Math.abs((p[k] ?? 0) - (q[k] ?? 0)) > 0.005) return false;
  }
  return true;
}

// ---------------------------------------------------------------- keyframes
export type Ease = "io" | "in" | "out" | "lin" | "back" | "hold" | "fast";
const EASE: Record<Ease, (t: number) => number> = {
  io: (t) => t * t * (3 - 2 * t),
  in: (t) => t * t,
  out: (t) => 1 - (1 - t) * (1 - t),
  fast: (t) => 1 - (1 - t) ** 4, // snaps, then settles
  back: (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2, // a little past the mark
  lin: (t) => t,
  hold: (t) => (t < 1 ? 0 : 1), // stays on the last key until this one
};
export const ease = (e: Ease, t: number) => EASE[e](clamp(t));

/** [frame, what changes, how to get there]. A key only holds the fields it names: every field runs on its own
 *  track through the keys that mention it, so arms, eyes and hips can overlap freely. */
export type Key = [frame: number, pose: PosePatch, ease?: Ease];
const PASS: string[] = [...FLAG, "props"];

/** compiles keys into a function that writes the pose at frame f. With `loop` the last key runs into the first */
export function keys(list: Key[] | (() => Key[]), loop = 0): (o: Pose, f: number) => void {
  // compiled the first time the clip plays, so loading the acting costs next to nothing
  let run: ((o: Pose, f: number) => void) | undefined;
  return (o, f) => (run ??= compile(typeof list === "function" ? list() : list, loop))(o, f);
}
function compile(list: Key[], loop: number): (o: Pose, f: number) => void {
  const tracks = new Map<string, { f: number; v: unknown; e: Ease }[]>();
  for (const [f, p, e] of list)
    for (const k in p) {
      let t = tracks.get(k);
      if (!t) tracks.set(k, (t = []));
      t.push({ f, v: p[k as keyof Pose], e: e ?? "io" });
    }
  if (loop)
    tracks.forEach((t) => {
      const a = t[0], z = t[t.length - 1];
      t.push({ ...a, f: a.f + loop });
      t.unshift({ ...z, f: z.f - loop });
    });
  const pool: Prop[] = [];
  return (o, f) => {
    tracks.forEach((t, k) => {
      let i = 0;
      while (i < t.length - 1 && t[i + 1].f <= f + 1e-4) i++;
      const a = t[i], b = t[i + 1] as (typeof t)[0] | undefined;
      if (f < a.f && !loop) {
        // before a field's first key: leave the resting value for numbers, and for discrete fields too
        const w = a.f > 0 ? EASE[a.e](clamp(f / a.f)) : 1;
        if (!PASS.includes(k)) put(o, k, (o as never)[k], a.v, w);
        return;
      }
      const w = b ? EASE[b.e]((f - a.f) / (b.f - a.f)) : 0;
      if (k === "props") {
        o.props.length = 0;
        (a.v as Prop[]).forEach((p, j) => {
          const q = b && (b.v as Prop[])[j];
          if (!q || q.k !== p.k || q.at !== p.at) return void o.props.push(p);
          const r = (pool[j] ??= {} as Prop);
          r.k = p.k;
          r.at = p.at;
          r.z = p.z;
          for (const n of PNUM) r[n] = mix(p[n] ?? (n === "s" ? 1 : 0), q[n] ?? (n === "s" ? 1 : 0), w);
          o.props.push({ ...r });
        });
      } else if (!b || PASS.includes(k)) put(o, k, a.v, a.v, 0);
      else put(o, k, a.v, b.v, w);
    });
  };
}
function put(o: Pose, k: string, a: unknown, b: unknown, w: number) {
  if (Array.isArray(a)) {
    const v = o[k as Pair], d = b as V2;
    const g = (ANG as string[]).includes(k) ? angle : mix;
    two(v, g(a[0], d[0], w), g(a[1], d[1], w));
  } else (o as unknown as Record<string, unknown>)[k] = typeof a === "number" && k !== "flip" ? mix(a, b as number, w) : a;
}

/** a clip from keys; `extra` runs after them, for additive layers */
export function keyed(list: Key[], clip: Omit<Clip, "pose" | "dur"> & { dur?: number }, extra?: (o: Pose, now: Now) => void): Clip {
  const dur = clip.dur ?? list[list.length - 1][0];
  const k = keys(list, clip.loop ? dur : 0);
  return {
    ...clip,
    dur,
    pose(o, now) {
      k(o, now.f);
      extra?.(o, now);
    },
  };
}

/** swaps the left and right limbs: author half a cycle, mirror the rest */
export function swap(o: Pose): Pose {
  for (const [a, b] of [["armL", "armR"], ["legL", "legR"], ["footL", "footR"]] as const) {
    const t = o[a];
    o[a] = o[b];
    o[b] = t;
  }
  let t = o.toeL;
  o.toeL = o.toeR;
  o.toeR = t;
  t = o.ikL;
  o.ikL = o.ikR;
  o.ikR = t;
  return o;
}
/** a walk-like cycle: keys cover the first half (0..half), the second half is the same with the limbs swapped.
 *  `mirror` also flips it left to right, for cycles seen from the front or the back */
export function cycle(list: Key[], half: number, mirror = false): (o: Pose, f: number) => void {
  return keys(() => halves(list, half, mirror), half * 2);
}
function halves(list: Key[], half: number, mirror: boolean) {
  const PAIRS = ["arm", "leg", "foot", "toe", "ik"];
  // write the second half as real keys so every track wraps smoothly
  const all: Key[] = [...list];
  for (const [f, p, e] of list) {
    const q: Record<string, unknown> = {};
    for (const k in p) {
      const base = k.slice(0, -1), end = k.slice(-1), limb = PAIRS.includes(base);
      let v = p[k as keyof Pose] as unknown;
      if (mirror) {
        if (base === "arm" || base === "leg") v = (v as V2).map((a) => 180 - a);
        else if (base === "foot" || k === "hip" || k === "look") v = [-(v as V2)[0], (v as V2)[1]];
        else if (/^(x|rot|lean|headTilt|headTurn|cowlick)$/.test(k)) v = -(v as number);
      }
      q[limb ? base + (end === "L" ? "R" : "L") : k] = v;
    }
    all.push([f + half, q as PosePatch, e]);
  }
  return all;
}

// ---------------------------------------------------------------- additive layers
/** breathing: chest and arms, seconds-long */
export function breathe(o: Pose, f: number, amt = 1, period = 78) {
  const b = wave(f, period);
  o.hip[1] += (b + 1) * 1.6 * amt;
  o.nod += b * 0.1 * amt;
  o.shrug += -b * 1.6 * amt;
  o.armL[0] += b * 1.4 * amt;
  o.armL[1] += wave(f, period, 2 * amt, -0.1);
  o.armR[0] -= b * 1.4 * amt;
  o.armR[1] -= wave(f, period, 2 * amt, -0.1);
}
/** weights that follow vertical speed (body heights a second): rising, at the top, falling. They add up to 1 */
export function byVy(vy: number, span = 1.6): [rise: number, apex: number, fall: number] {
  const v = clamp(vy / span, -1, 1);
  return [Math.max(0, -v), 1 - Math.abs(v), Math.max(0, v)];
}
const SHOULDER: Record<View, [L: V2, R: V2]> = {
  front: [[-58, 106], [58, 106]],
  back: [[-58, 106], [58, 106]],
  threequarter: [[-55.8, 106], [53.6, 106]],
  side: [[6, 106], [-4, 108]],
};
/** arm angles that put a hand at x, y (chest space: 0,0 = middle of the head, glasses are at y 25, belt at y 226).
 *  `bend` 1 or -1 picks the side the elbow goes to */
export function reach(view: View, hand: "L" | "R", x: number, y: number, bend: 1 | -1 = hand === "L" ? 1 : -1): V2 {
  const [sx, sy] = SHOULDER[view][hand === "L" ? 0 : 1];
  const dx = x - sx, dy = y - sy, d = clamp(Math.hypot(dx, dy), 12, 139.9), base = Math.atan2(dy, dx);
  const a = base + bend * Math.acos((74 * 74 + d * d - 66 * 66) / (148 * d));
  const b = Math.atan2(dy * (d / (Math.hypot(dx, dy) || 1)) - Math.sin(a) * 74, dx * (d / (Math.hypot(dx, dy) || 1)) - Math.cos(a) * 74);
  return [a / D, b / D];
}
/** a point on a circle, for orbiting props and windmilling hands */
export const orbit = (deg: number, r: number): V2 => [Math.cos(deg * D) * r, Math.sin(deg * D) * r];
