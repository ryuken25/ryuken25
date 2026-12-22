// One easing curve moves the whole site: reveals (through the --curve custom
// property), jumps between sections, and the camera flights in the 3D scene.
// Visitors can edit it, so everything reads it from here.

export type Curve = [x1: number, y1: number, x2: number, y2: number];

export const PRESETS: { name: string; c: Curve }[] = [
  { name: "Wyna", c: [0.3, 0, 0.1, 1] },
  { name: "Snap", c: [0.05, 0.9, 0.1, 1] },
  { name: "Bounce", c: [0.35, 1.5, 0.6, 1] },
  { name: "Linear", c: [0.33, 0.33, 0.67, 0.67] },
];
export const DEFAULT_CURVE = PRESETS[0].c;
export const Y_MIN = -0.5;
export const Y_MAX = 1.6;

const KEY = "wyna-curve";
let current: Curve = [...DEFAULT_CURVE];
const subs = new Set<(c: Curve) => void>();

const bez = (a: number, b: number, t: number) => {
  const u = 1 - t;
  return 3 * u * u * t * a + 3 * u * t * t * b + t * t * t;
};

/** Same maths as CSS cubic-bezier(): progress in, eased progress out. */
export function solve(c: Curve, x: number) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  let lo = 0;
  let hi = 1;
  let t = x;
  for (let i = 0; i < 22; i++) {
    const d = bez(c[0], c[2], t) - x;
    if (Math.abs(d) < 1e-4) break;
    if (d > 0) hi = t;
    else lo = t;
    t = (lo + hi) / 2;
  }
  return bez(c[1], c[3], t);
}

export const curveEase = (x: number) => solve(current, x);
export const getCurve = () => current;

export function setCurve(c: Curve) {
  const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
  current = [clamp(c[0], 0, 1), clamp(c[1], Y_MIN, Y_MAX), clamp(c[2], 0, 1), clamp(c[3], Y_MIN, Y_MAX)];
  document.documentElement.style.setProperty("--curve", `cubic-bezier(${current.map((v) => +v.toFixed(3)).join(",")})`);
  try {
    if (String(current) === String(DEFAULT_CURVE)) sessionStorage.removeItem(KEY);
    else sessionStorage.setItem(KEY, JSON.stringify(current));
  } catch {}
  subs.forEach((f) => f(current));
}

export function loadCurve() {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    if (Array.isArray(v) && v.length === 4 && v.every((n) => Number.isFinite(n))) setCurve(v as Curve);
  } catch {}
}

export function onCurve(f: (c: Curve) => void) {
  subs.add(f);
  return () => void subs.delete(f);
}
