// The marker. A port of the parts of tools/logi/src/lib.py that Logi needs, on Canvas 2D.
// A path is built into one shared scratch buffer (curves are flattened), then stroked or filled through an
// emulation of skia's DiscretePathEffect (cut the line, push each cut along its normal) followed by its
// CornerPathEffect (round what comes out). Nothing is allocated while drawing.

export type Ctx = CanvasRenderingContext2D;

const SEG = 11;
const P = new Float32Array(8192); // built points, x y x y
const D = new Float32Array(4096); // distance along the contour at each point
const O = new Float32Array(4096); // the wobbled line
const start = new Int16Array(64);
const shut = new Uint8Array(64);
let n = 0;
let m = 0;

let c: Ctx;
let boil = 0;
let extra = 0; // added to every ink line, so the marker still reads as a marker when he is small
let edge = 0; // > 0: this pass only lays the paper edge under what is already drawn
let exact = false; // use skia's own seed (it depends on the path length); only for comparing with the Python

export const ink = {
  set(ctx: Ctx, boilIndex: number, extraWidth = 0, skiaSeeds = false, edgeWidth = 0) {
    c = ctx;
    boil = boilIndex;
    extra = extraWidth;
    exact = skiaSeeds;
    edge = edgeWidth;
  },
};

// ---------------------------------------------------------------- building
const pt = (x: number, y: number) => {
  P[n * 2] = x;
  P[n * 2 + 1] = y;
  n++;
};

/** start a new path */
export function begin() {
  n = m = 0;
}
export function M(x: number, y: number) {
  start[m] = n;
  shut[m++] = 0;
  pt(x, y);
}
export const L = pt;
export function Q(ax: number, ay: number, x: number, y: number) {
  const x0 = P[n * 2 - 2], y0 = P[n * 2 - 1];
  const k = steps(Math.abs(ax - x0) + Math.abs(ay - y0) + Math.abs(x - ax) + Math.abs(y - ay));
  for (let i = 1; i <= k; i++) {
    const t = i / k, u = 1 - t;
    pt(u * u * x0 + 2 * u * t * ax + t * t * x, u * u * y0 + 2 * u * t * ay + t * t * y);
  }
}
export function C(ax: number, ay: number, bx: number, by: number, x: number, y: number) {
  const x0 = P[n * 2 - 2], y0 = P[n * 2 - 1];
  const k = steps(Math.abs(ax - x0) + Math.abs(ay - y0) + Math.abs(bx - ax) + Math.abs(by - ay) + Math.abs(x - bx) + Math.abs(y - by));
  for (let i = 1; i <= k; i++) {
    const t = i / k, u = 1 - t;
    const a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t;
    pt(a * x0 + b * ax + d * bx + e * x, a * y0 + b * ay + d * by + e * y);
  }
}
const steps = (len: number) => Math.max(3, Math.min(20, Math.ceil(len / 5)));
export function Z() {
  shut[m - 1] = 1;
}

/** an open line through up to 5 points */
export function ln(...a: number[]) {
  begin();
  M(a[0], a[1]);
  for (let i = 2; i < a.length; i += 2) pt(a[i], a[i + 1]);
}
/** a closed polygon from flat x, y pairs; every x becomes x * sx + dx */
export function poly(a: readonly number[], dx = 0, sx = 1) {
  begin();
  M(a[0] * sx + dx, a[1]);
  for (let i = 2; i < a.length; i += 2) pt(a[i] * sx + dx, a[i + 1]);
  Z();
}
/** a closed Catmull-Rom curve through flat x, y pairs */
export function blob(a: readonly number[] | Float32Array, len = a.length) {
  const k = len / 2;
  begin();
  M(a[0], a[1]);
  for (let i = 0; i < k; i++) {
    const p = ((i + k - 1) % k) * 2, q = i * 2, r = ((i + 1) % k) * 2, s = ((i + 2) % k) * 2;
    C(
      a[q] + (a[r] - a[p]) / 6, a[q + 1] + (a[r + 1] - a[p + 1]) / 6,
      a[r] - (a[s] - a[q]) / 6, a[r + 1] - (a[s + 1] - a[q + 1]) / 6,
      a[r], a[r + 1],
    );
  }
  Z();
}
export function oval(x: number, y: number, rx: number, ry = rx) {
  begin();
  addOval(x, y, rx, ry);
}
export function addOval(x: number, y: number, rx: number, ry = rx) {
  const k = steps((rx + ry) * 5) + 8;
  M(x + rx, y);
  for (let i = 1; i < k; i++) pt(x + Math.cos((i / k) * 6.28319) * rx, y + Math.sin((i / k) * 6.28319) * ry);
  Z();
}
export function rrect(x0: number, y0: number, x1: number, y1: number, r: number) {
  begin();
  M(x0, y1 - r);
  L(x0, y0 + r); Q(x0, y0, x0 + r, y0);
  L(x1 - r, y0); Q(x1, y0, x1, y0 + r);
  L(x1, y1 - r); Q(x1, y1, x1 - r, y1);
  L(x0 + r, y1); Q(x0, y1, x0, y1 - r);
  Z();
}

// ---------------------------------------------------------------- the wobble
/** O[0..k) with rounded corners -> canvas path. Same construction as SkCornerPathEffect. */
function rounded(k: number, closed: boolean, r: number) {
  const e = closed ? k : k - 1;
  let px = 0, py = 0, fx = 0, fy = 0;
  if (!closed) c.moveTo(O[0], O[1]);
  for (let i = 0; i < e; i++) {
    const a = i * 2, b = ((i + 1) % k) * 2;
    let sx = O[b] - O[a], sy = O[b + 1] - O[a + 1];
    const d = Math.sqrt(sx * sx + sy * sy);
    const whole = d > r * 2;
    const f = whole ? r / d : 0.5;
    sx *= f;
    sy *= f;
    const x = O[a] + sx, y = O[a + 1] + sy;
    if (i) c.quadraticCurveTo(px, py, x, y);
    else if (closed) c.moveTo((fx = x), (fy = y));
    px = O[b];
    py = O[b + 1];
    if (whole) c.lineTo(px - sx, py - sy);
  }
  if (closed) {
    c.quadraticCurveTo(px, py, fx, fy);
    c.closePath();
  } else c.lineTo(px, py);
}

/** sends the built path to the canvas */
export function trace(jit: number, seed: number, corner: number, fill: boolean) {
  c.beginPath();
  let r = 0;
  for (let j = 0; j < m; j++) {
    const i0 = start[j], i1 = j + 1 < m ? start[j + 1] : n, cnt = i1 - i0;
    const closed = !!shut[j] || fill;
    if (jit <= 0) {
      c.moveTo(P[i0 * 2], P[i0 * 2 + 1]);
      for (let i = i0 + 1; i < i1; i++) c.lineTo(P[i * 2], P[i * 2 + 1]);
      if (closed) c.closePath();
      continue;
    }
    // length, with the closing edge
    let len = 0;
    D[0] = 0;
    const last = closed ? cnt : cnt - 1;
    for (let i = 0; i < last; i++) {
      const a = (i0 + i) * 2, b = (i0 + ((i + 1) % cnt)) * 2;
      len += Math.hypot(P[b] - P[a], P[b + 1] - P[a + 1]);
      D[i + 1] = len;
    }
    if (!j) {
      r = (boil * 7919 + seed * 104729) & 0x7fffffff;
      if (exact) r ^= Math.round(len);
      r ^= (r << 16) | (r >>> 16);
    }
    if (len < SEG * (fill ? 3 : 2)) {
      let k = 0;
      for (let i = i0; i < i1; i++) {
        O[k * 2] = P[i * 2];
        O[k * 2 + 1] = P[i * 2 + 1];
        k++;
      }
      rounded(k, closed, corner);
      continue;
    }
    let count = Math.round(len / SEG);
    const step = len / count;
    let dist = closed ? step / 2 : 0;
    if (!closed) count++;
    let s = 0;
    for (let i = 0; i < count; i++, dist += step) {
      while (s < last - 1 && D[s + 1] < dist) s++;
      const a = (i0 + s) * 2, b = (i0 + ((s + 1) % cnt)) * 2;
      const l = D[s + 1] - D[s] || 1;
      const tx = (P[b] - P[a]) / l, ty = (P[b + 1] - P[a + 1]) / l, u = Math.min(l, dist - D[s]);
      r = (Math.imul(r, 1664525) + 1013904223) | 0;
      const w = ((r >> 15) / 65536) * jit;
      O[i * 2] = P[a] + tx * u + ty * w;
      O[i * 2 + 1] = P[a + 1] + ty * u - tx * w;
    }
    rounded(count, closed, corner);
  }
}

// ---------------------------------------------------------------- painting
export const INK = "#1d1d26";
const EDGE = "#fbf8ef";

export function stroke(color: string, w: number, seed = 0, jit = 1.3, corner = 5) {
  if (edge && (color !== INK || w < 3.9)) return;
  trace(jit, seed, corner, false);
  c.strokeStyle = edge ? EDGE : color;
  c.lineWidth = (color === INK ? w + extra : w) + edge * 2;
  c.stroke();
}
export function fill(color: string, seed = 0, jit = 0, corner = 5) {
  if (edge) return;
  trace(jit, seed, corner, true);
  c.fillStyle = color;
  c.fill();
}
/** cartoon shape: the fill sits slightly off its wobbly outline */
export function shape(color: string, w: number, seed: number, ox = 3, oy = 2, jit = 1.3, corner = 5) {
  if (ox || oy) c.translate(ox, oy);
  fill(color, seed, 0.6, corner);
  if (ox || oy) c.translate(-ox, -oy);
  stroke(INK, w, seed, jit, corner);
}
/** outlined thick limb along the built line */
export function limb(color: string, w: number, seed: number, ow = 5) {
  stroke(INK, w + ow * 2, seed, 0.9);
  stroke(color, w, seed + 1, 0.4);
}
