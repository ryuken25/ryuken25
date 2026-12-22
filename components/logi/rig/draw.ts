// One pose of Logi on a canvas: a port of tools/logi/src/logi.py, shape by shape, with the same seeds.
// If you change a number here, change it there too (tools/logi/README.md).
import { C, Ctx, INK, L, M, Q, Z, begin, blob, fill, ink, limb, ln, oval, poly, rrect, shape, stroke } from "./ink";
import { drawProp } from "./props";
import { GROUND, Pose, V2 } from "./types";

const D = Math.PI / 180;
const SKIN = "#f6c9a8", SKIN_SH = "#e7a985", SKIN_FAR = "#e9b893";
const HAIR = "#1b1b22", SHINE = "#4a5872";
const SHIRT = "#6f8daa", SHIRT_SH = "#58748f", SHIRT_FAR = "#5f7a95";
const PANTS = "#2f3a4a", PANTS_FAR = "#252e3b", SHOE = "#22252c";
const EYE = "#5d7d99", EYE_D = "#2f4459", GLASS = "#26262f", WHITE = "#ffffff";

const HAIR_FRONT = [-58, 14, -66, -4, -80, -14, -68, -30, -84, -48, -66, -58, -74, -82, -50, -84, -44, -106, -24, -96, -8, -116, 8, -100, 30, -112, 40, -90, 66, -92, 64, -66, 84, -56, 68, -36, 80, -18, 64, -6, 58, 14, 48, 26, -48, 26];
const HAIR_BACK = [...HAIR_FRONT.slice(0, 42), 52, 30, 40, 26, 34, 46, 20, 34, 8, 50, -6, 34, -20, 48, -30, 28, -42, 40, -50, 24];
const HAIR_SIDE = [20, -8, 28, -18, 34, -4, 40, -20, 50, -10, 50, -26, 62, -32, 52, -44, 64, -58, 44, -66, 52, -84, 26, -88, 28, -114, 6, -102, -8, -124, -22, -104, -46, -116, -50, -92, -78, -98, -68, -72, -94, -62, -74, -44, -92, -28, -70, -18, -82, 2, -60, 0, -64, 24, -48, 12, -44, 36, -32, 16, -28, -6, -8, -14, -2, -8, 2, 18, 8, -4, 14, -14];
const FRINGE = [-60, -44, -58, 6, -50, -18, -43, -8, -35, -28, -23, -13, -14, -32, -3, -15, 8, -34, 18, -12, 28, -30, 38, -14, 47, -28, 59, 4, 62, -44, 50, -72, 24, -90, -2, -94, -28, -90, -52, -74];
const FACE = [-53, -44, -53, 6, -46, 32, -28, 52, -8, 64, 0, 66, 8, 64, 28, 52, 46, 32, 53, 6, 53, -44];
const TORSO_SIDE = [-16, 86, 14, 86, 32, 96, 46, 124, 44, 172, 40, 232, -36, 232, -40, 184, -42, 132, -32, 100];
const TORSO_BACK = [-20, 84, -52, 92, -66, 112, -60, 170, -56, 232, 56, 232, 60, 170, 66, 112, 52, 92, 20, 84];
const SKULL = [-56, -40, -56, 10, -40, 44, 0, 54, 40, 44, 56, 10, 56, -40];
const SHOE_SIDE = [-18, -6, -20, 14, 6, 18, 44, 18, 48, 8, 34, -2, 12, -8];
const tmp = new Float32Array(24);

let c: Ctx;
let P: Pose;
let sign = 1; // -1 while the canvas is mirrored, so writing in props stays readable
let time = 0;
let under = false; // the edge pass has no use for faces

export interface DrawOpts {
  /** canvas px per unit, and where the floor point is */
  u: number;
  x: number;
  y: number;
  facing: 1 | -1;
  boil: number;
  /** seconds, only turns the dizzy spirals; default follows the boil */
  t?: number;
  /** extra ink width, units */
  extra?: number;
  /** second pass: only a paper coloured edge of this many units, laid under the drawing that is already there.
   *  Like a figure cut out of a notebook: he stays readable on black type, on the bands and at night */
  edge?: number;
  /** head and neck only (expression sheets) */
  head?: boolean;
  exact?: boolean;
}

export function drawLogi(ctx: Ctx, pose: Pose, o: DrawOpts) {
  c = ctx;
  P = pose;
  under = !!o.edge;
  time = o.t ?? o.boil / 8;
  ink.set(ctx, o.boil, o.extra, o.exact, o.edge);
  c.save();
  if (o.edge) c.globalCompositeOperation = "destination-over";
  c.lineCap = c.lineJoin = "round";
  c.translate(o.x, o.y);
  c.scale(o.u, o.u);
  const f = o.facing * P.flip;
  // straight front and back are never mirrored: the cowlick and the fringe have a side
  const mirror = f < 0 && (P.view === "side" || P.view === "threequarter");
  sign = mirror ? -1 : 1;
  if (mirror) c.scale(-1, 1);
  world(-1);
  c.save();
  if (P.squash !== 1) c.scale(1 / Math.sqrt(P.squash), P.squash);
  c.translate(P.x, P.y);
  if (P.rot) {
    c.translate(0, -P.pivot);
    c.rotate(P.rot * D);
    c.translate(0, P.pivot);
  }
  c.translate(0, -GROUND);
  if (P.hidden) held("body", 1);
  else if (P.view === "side") side(!o.head);
  else front(!o.head, P.view === "back");
  c.restore();
  world(1);
  c.restore();
}

function world(z: number) {
  for (const p of P.props) if (p.at === "world" && (p.z ?? 1) === z) drawProp(c, p, p.x ?? 0, p.y ?? 0, sign);
}
/** props that ride on a body part */
function held(at: string, z: number, x = 0, y = 0, a?: number) {
  for (const p of P.props) if (p.at === at && (p.z ?? (a === undefined ? 1 : -1)) === z) drawProp(c, p, x + (p.x ?? 0), y + (p.y ?? 0), sign, a);
}
/** everything above the belt moves with the hips and leans about them */
function upper() {
  c.save();
  c.translate(P.hip[0], P.hip[1] + 226);
  c.rotate(P.lean * D);
  c.translate(0, -226);
}

// ---------------------------------------------------------------- limbs
function arm(sx: number, sy: number, a: V2, sd: number, slot: "L" | "R", far = false) {
  sy -= P.shrug;
  const skin = far ? SKIN_FAR : SKIN;
  const cx = Math.cos(a[0] * D), cy = Math.sin(a[0] * D);
  const ex = sx + cx * 74, ey = sy + cy * 74;
  const hx = ex + Math.cos(a[1] * D) * 66, hy = ey + Math.sin(a[1] * D) * 66;
  ln(sx, sy, ex, ey, hx, hy);
  limb(skin, 24, sd);
  ln(sx, sy, sx + cx * 40, sy + cy * 40);
  limb(far ? SHIRT_FAR : SHIRT, 36, sd + 2, 4);
  held(slot, -1, hx, hy, a[1]);
  oval(hx, hy, 15);
  shape(skin, 4.5, sd + 4, 0, 0);
  held(slot, 1, hx, hy, a[1]);
}

let kx = 0, ky = 0, fx = 0, fy = 0; // what leg() found
/** knee and ankle: by angles, by a planted foot, or anything in between. `bend` = side the knee goes to */
function leg(hx: number, hy: number, a: V2, ik: number, ft: V2, toe: number, l1: number, l2: number, bend: number) {
  const prof = P.view === "side";
  kx = hx + Math.cos(a[0] * D) * l1;
  ky = hy + Math.sin(a[0] * D) * l1;
  fx = kx + Math.cos(a[1] * D) * l2;
  fy = ky + Math.sin(a[1] * D) * l2;
  if (ik <= 0) return;
  let tx = ft[0], ty = GROUND - (prof ? 25 : 23.6) - ft[1];
  if (toe && prof) {
    // roll over the ball of the foot, or back on the heel
    const px = toe > 0 ? 30 : -16, py = 20, s = Math.sin(toe * D), k = Math.cos(toe * D);
    tx += px - (px * k - py * s);
    ty += py - (px * s + py * k);
  }
  tx = fx + (tx - fx) * ik;
  ty = fy + (ty - fy) * ik;
  const dx = tx - hx, dy = ty - hy, d = Math.hypot(dx, dy) || 1;
  if (!prof && d < l1 + l2) {
    // from the front a small bend is all depth (the leg just gets shorter), a deep one shows the knees
    const r = l1 + l2, b = r - d, k = (d + (b * b) / (b + 70)) / r;
    l1 *= k;
    l2 *= k;
  }
  const base = Math.atan2(dy, dx);
  const q = d >= l1 + l2 ? 0 : Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const s = d > l1 + l2 ? d / (l1 + l2) : 1;
  kx = hx + Math.cos(base - q * bend) * l1 * s;
  ky = hy + Math.sin(base - q * bend) * l1 * s;
  fx = tx;
  fy = ty;
}

function turned(x: number, y: number, deg: number, fn: () => void) {
  c.save();
  c.translate(x, y);
  if (deg) c.rotate(deg * D);
  fn();
  c.restore();
}

function legsFront(back: boolean, tz: number) {
  const m = P.legs;
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1;
    const hx = s * (m === "sit" ? 26 : m === "fly" ? 22 : 24) + P.hip[0], hy = 226 + P.hip[1];
    const toe = i ? P.toeR : P.toeL;
    leg(hx, hy, i ? P.legR : P.legL, m === "sit" ? 0 : i ? P.ikR : P.ikL, i ? P.footR : P.footL, toe, m === "sit" ? 36.8 : 80, m === "sit" ? 68 : m === "fly" ? 70 : 76, tz > 0.2 && !back ? 1 : s);
    ln(hx, hy, kx, ky, fx, fy);
    limb(PANTS, m === "sit" ? 40 : m === "fly" ? 36 : 38, 50 + i);
    turned(fx, fy, toe, () => {
      if (m === "fly") oval(0, 0, 18);
      else if (m === "sit") oval(0, 12, 26, 13);
      else if (back) oval(0, 8, 24, 14);
      else oval(s * 8, 10, 30, 14);
      shape(SHOE, 4, 60 + i);
    });
  }
}

const shoeInk = (sd: number) => () => {
  blob(SHOE_SIDE);
  shape(SHOE, 4.5, sd, 0, 0);
  ln(-18, 12, 46, 13);
  stroke("#55606f", 3, sd + 1, 0.4);
};

// ---------------------------------------------------------------- shared head parts
/** the hair shears and stretches about the forehead, so it lags behind the head */
function hairFrame(dx = 0) {
  const k = -P.hair[0] / 100, l = P.hair[1];
  c.save();
  c.transform(1, 0, k, 1 + l, 20 * k + dx, 20 * l);
}
function cowlick(dx: number) {
  c.save();
  c.translate(dx, -98);
  c.rotate(P.cowlick * D);
  begin();
  M(-4, 2); C(0, -34, 34, -38, 26, -14); C(22, -4, 12, -8, 14, -16);
  stroke(INK, 9, 27, 0.6);
  stroke(HAIR, 5, 28, 0.4);
  c.restore();
}
function neck(dx: number) {
  poly([-15, 50, 15, 50, 18, 92, 0, 104, -18, 92], dx);
  fill(SKIN);
  poly([-15, 52, 15, 52, 16, 70, 0, 74, -16, 70], dx);
  fill(SKIN_SH);
  ln(-15 + dx, 54, -18 + dx, 92);
  stroke(INK, 4.5, 9);
  ln(15 + dx, 54, 18 + dx, 92);
  stroke(INK, 4.5, 10);
}
function shines(list: number[], dx: number) {
  for (let i = 0; i < list.length; i += 4) {
    ln(list[i] + dx, list[i + 1], list[i + 2] + dx, list[i + 3]);
    stroke(SHINE, 3, 24 + i / 4, 0.8);
  }
}
function sweat(x: number, y: number) {
  begin();
  M(x, y); C(x - 10, y + 18, x - 6, y + 30, x + 1, y + 30); C(x + 8, y + 30, x + 12, y + 18, x, y); Z();
  shape("#9ad3ff", 3, 36, 0, 0);
}
function headFrame(nodDeg: number) {
  c.save();
  c.translate(0, 40);
  c.rotate((P.headTilt + nodDeg) * D);
  c.translate(0, -40);
}
const eyesNow = () => (P.blink && (P.eyes === "normal" || P.eyes === "squint") ? "closed" : P.eyes);

// ---------------------------------------------------------------- front, three quarter, back
function front(body: boolean, back: boolean) {
  const tz = back ? 0 : P.view === "threequarter" ? P.turn || 0.55 : P.turn;
  const xL = -58 + 4 * tz, xR = 58 - 8 * tz;
  if (body) legsFront(back, tz);
  upper();
  if (body) {
    held("body", -1);
    if (tz > 0.2) arm(xR, 106, P.armR, 41, "R", true);
    if (back) blob(TORSO_BACK);
    else {
      let i = 0;
      const p = (x: number, y: number) => {
        tmp[i++] = x;
        tmp[i++] = y;
      };
      p(-20 + 8 * tz, 84); p(-52 + 4 * tz, 92); p(-66 + 4 * tz, 112); p(-60 + 4 * tz, 170); p(-56 + 4 * tz, 232);
      p(56 - 10 * tz, 232); p(60 - 10 * tz, 170); p(66 - 12 * tz, 112); p(52 - 12 * tz, 92); p(20 + 6 * tz, 84);
      blob(tmp, i);
    }
    shape(SHIRT, 5, 1);
    if (back) {
      begin(); M(-20, 86); Q(0, 96, 20, 86);
      stroke(INK, 4.5, 5);
      ln(0, 120, 0, 140);
      stroke(SHIRT_SH, 3.5, 2, 0.8);
      ln(-34, 190, -26, 224);
      stroke(SHIRT_SH, 4, 3, 0.8);
      ln(30, 170, 24, 204);
      stroke(SHIRT_SH, 4, 4, 0.8);
    } else {
      ln(-30, 200, -22, 224);
      stroke(SHIRT_SH, 4, 2, 0.8);
      ln(34 - 10 * tz, 150, 28 - 10 * tz, 182);
      stroke(SHIRT_SH, 4, 3, 0.8);
      const v = 14 * tz, w = v * 0.7;
      ln(-21 + v, 84, v, 122, 21 + w, 84);
      fill(SKIN, 4, 0.5);
      ln(-23 + v, 84, v, 124, 23 + w, 84);
      stroke(INK, 5, 5);
      ln(-17 + v, 86, v, 116, 17 + w, 86);
      stroke(SHIRT_SH, 3, 6, 0.5);
    }
  }
  neck(6 * tz);
  headFrame(0);
  if (back) headBack();
  else headFront(tz);
  held("head", 1);
  c.restore();
  if (body) {
    arm(xL, 106, P.armL, 40, "L");
    if (tz <= 0.2) arm(xR, 106, P.armR, 41, "R");
    held("body", 1);
  }
  c.restore();
}

function headBack() {
  blob(SKULL);
  shape(SKIN, 5, 15, 0, 0);
  hairFrame();
  poly(HAIR_BACK);
  shape(HAIR, 5, 11, 0, 0, 0.6, 1.2);
  shines([-40, -70, -30, -20, 0, -88, 4, -30, 36, -72, 30, -20, -20, -40, -14, 10, 22, -40, 18, 14], 0);
  cowlick(0);
  c.restore();
  for (let s = -1; s < 2; s += 2) {
    oval(s * 62, 10, 10, 17);
    shape(SKIN, 4.5, 12 + s, 0, 0);
    ln(s * 54, 8, s * 64, 2, s * 68, 14);
    stroke(GLASS, 4, 33 + s, 0.3);
  }
}

function headFront(tz: number) {
  const ht = P.headTurn, nod = P.nod;
  const feat = 14 * tz + ht * 9; // the face slides toward where he looks
  const wide = (s: number) => 1 - 0.38 * tz * (s > 0 ? 1 : -0.25) - Math.max(0, s * ht) * 0.1;

  hairFrame(-9 * tz - ht * 4);
  if (nod) c.translate(0, -nod * 3);
  poly(HAIR_FRONT);
  shape(HAIR, 5, 11, 0, 0, 0.6, 1.2);
  c.restore();

  for (let s = -1; s < 2; s += 2) {
    if (s > 0 && tz > 0.35) continue;
    const ex = s * 54 - 10 * tz - ht * 4;
    oval(ex, 10 - nod * 5, 10, 17);
    shape(SKIN, 4.5, 12 + s, 0, 0);
    ln(ex - s * 2, 4 - nod * 5, ex + s * 2, 12 - nod * 5, ex - s * 2, 18 - nod * 5);
    stroke(SKIN_SH, 3, 14, 0.5);
  }

  let i = 0;
  for (let j = 0; j < 22; j += 2) {
    if (j === 16 && tz > 0.2) {
      // nose bump on the silhouette
      tmp[i++] = 52 - 6 * tz;
      tmp[i++] = 36;
    }
    let x = FACE[j];
    const y = FACE[j + 1];
    x *= x > 0 ? 1 - 0.18 * tz : 1 + 0.02 * tz;
    if (y > 20) x += ((16 * tz + ht * 5) * (y - 20)) / 46;
    tmp[i++] = x;
    tmp[i++] = y + (y > 20 ? nod * 3 : 0);
  }
  blob(tmp, i);
  shape(SKIN, 5, 15, 0, 0);

  c.save();
  c.translate(0, nod * 7);
  const eyes = eyesNow();
  if (!under) for (let s = -1; s < 2; s += 2) {
    c.save();
    c.translate(s * 23 + feat, 5);
    c.scale(wide(s), 1);
    c.translate(-s * 23, 0);
    eye(eyes, s, P.look[0] + tz * 0.6, P.look[1]);
    c.restore();
  }
  const nx = 22 * tz + ht * 12;
  ln(3 + nx, 33, 6 + nx + 4 * tz, 41, 1 + nx, 43);
  stroke(SKIN_SH, 3.2, 21, 0.3);
  c.save();
  c.translate(feat, 0);
  c.scale(1 - 0.2 * tz, 1);
  mouth();
  c.restore();
  if (P.blush)
    for (let s = -1; s < 2; s += 2) {
      oval(s * 34 * (1 - (s > 0 ? 0.3 * tz : 0)) + feat, 40, 10, 5);
      fill("rgba(255,138,138,.45)");
    }
  c.restore();

  hairFrame(ht * 4);
  if (nod) c.translate(0, nod * 4);
  poly(FRINGE, 10 * tz, 1 - 0.12 * tz);
  shape(HAIR, 5, 23, 0, 0, 0.5, 1.2);
  shines([-30, -70, -22, -40, 10, -78, 14, -46, 36, -66, 40, -40], 8 * tz);
  cowlick(4 * tz);
  c.restore();

  c.save();
  c.translate(0, nod * 7);
  const b = P.brow;
  for (let s = -1; s < 2; s += 2) {
    const w = wide(s), x = (v: number) => s * v * w + s * 23 * (1 - w) + feat;
    ln(x(8), -3 + b, x(40), -10 - b * 0.2, x(43), -5 - b * 0.2, x(9), 3 + b);
    fill(HAIR, 29, 0.4);
  }
  c.translate(P.glassesOff[0], P.glassesOff[1] + 25);
  c.rotate(P.glassesTilt * D);
  c.translate(0, -25);
  for (let s = -1; s < 2; s += 2) {
    c.save();
    c.translate(s * 23 + feat, 0);
    c.scale(wide(s), 1);
    c.translate(-s * 23, 0);
    const x0 = s > 0 ? 5 : -46, x1 = x0 + 41, g = (x0 + x1) / 2;
    rrect(x0, 9, x1, 41, 10);
    fill("rgba(223,240,255,.14)");
    stroke("rgba(42,42,53,.28)", 1.5, 30, 0.2);
    begin(); M(x0 + 1, 13); Q(g, 5, x1 - 1, 11);
    stroke(GLASS, 4, 31, 0.3);
    ln(g + 6, 34, g + 15, 23);
    stroke("rgba(255,255,255,.6)", 2.2, 32, 0.2);
    if (!(s > 0 && tz > 0.35)) {
      ln(s * 46, 12, s * 55, 8);
      stroke(GLASS, 4, 33, 0.3);
    }
    c.restore();
  }
  begin(); M(-6 + feat, 15); Q(feat, 11, 6 + feat, 15);
  stroke(GLASS, 4, 34, 0.3);
  if (tz > 0.35) {
    ln(-46 + feat * 0.6, 12, -58 - 4 * tz, 8);
    stroke(GLASS, 4, 35, 0.3);
  }
  for (const p of P.props)
    if (p.k === "shades") {
      c.translate(p.x ?? 0, p.y ?? 0);
      for (let s = -1; s < 2; s += 2) {
        const w = wide(s), x = (v: number) => s * v * w + s * 23 * (1 - w) + feat;
        begin();
        M(x(2), 6); L(x(50), 4); C(x(52), 30, x(44), 44, x(26), 44); C(x(10), 44, x(3), 30, x(2), 6); Z();
        shape("#14141a", 4, 90 + s, 0, 0, 0.5);
        ln(x(18), 32, x(30), 14);
        stroke("rgba(255,255,255,.55)", 4, 92, 0.3);
      }
      ln(-52 + feat, 6, 52 * wide(1) + feat, 6);
      stroke(INK, 6, 94, 0.4);
    }
  c.restore();
  if (P.sweat) sweat(62, -28);
}

function eye(kind: string, s: number, lx: number, ly: number) {
  const x = s * 23;
  begin();
  if (kind === "happy") {
    M(s * 9, 23); Q(x, 7, s * 37, 23);
    return stroke(INK, 5.5, 19, 0.4);
  }
  if (kind === "closed") {
    M(s * 9, 18); Q(x, 27, s * 37, 17);
    return stroke(INK, 5, 19, 0.4);
  }
  if (kind === "spiral") {
    for (let k = 0; k < 40; k++) {
      const a = k * 0.45 + time * 6 * s, r = 1 + k * 0.28;
      (k ? L : M)(x + Math.cos(a) * r, 19 + Math.sin(a) * r);
    }
    return stroke(INK, 2.5, 20, 0.2);
  }
  const w = kind === "wide", top = w ? 0 : kind === "squint" ? 13 : 6, bot = w ? 34 : kind === "squint" ? 27 : 30;
  M(s * 8, 20); Q(x, top, s * 39, 12); Q(s * 30, bot + 1, x, bot); Q(s * 13, bot - 1, s * 8, 20); Z();
  fill(WHITE);
  c.save();
  c.clip(); // the path that was just filled
  const r = w ? 8.5 : 11.5, ix = x + lx * 6, iy = 20 + ly * 4;
  oval(ix, iy, r);
  fill(EYE);
  oval(ix, iy - r * 0.45, r, r * 0.55);
  fill(EYE_D);
  oval(ix, iy + 0.5, r * 0.42);
  fill("#151519");
  oval(ix - 3, iy - 3.5, 2.8);
  fill(WHITE);
  oval(ix + 3, iy + 3, 1.4);
  fill("rgba(255,255,255,.8)");
  c.restore();
  begin();
  M(s * 7, 21); Q(x, top, s * 40, 11); L(s * 44, 8);
  stroke(INK, 6.5, 16 + s, 0.4);
  ln(s * 16, bot - 0.5, s * 32, bot - 2);
  stroke("rgba(29,29,38,.7)", 2.2, 18, 0.3);
}

function mouth() {
  const m = P.mouth;
  begin();
  if (m === "smile") {
    M(-11, 51); Q(0, 58, 12, 49);
    stroke(INK, 4, 22, 0.4);
  } else if (m === "grin") {
    M(-14, 49); Q(0, 50, 14, 48); Q(0, 66, -14, 49); Z();
    shape("#9b2b2b", 3.5, 22, 0, 0);
    poly([-12, 50, 12, 49, 10, 54, -10, 54]);
    fill(WHITE);
  } else if (m === "open" || m === "o") {
    const h = (m === "open" ? 9 : 6) * (1 + P.mouthOpen * 0.5);
    oval(0, 53, m === "o" ? h * 0.85 : 10, h);
    shape("#8a2424", 3.5, 22, 0, 0);
  } else if (m === "flat") {
    ln(-9, 53, 9, 52);
    stroke(INK, 4, 22, 0.4);
  } else if (m === "wavy") {
    ln(-14, 54, -7, 49, 0, 55, 7, 49, 14, 54);
    stroke(INK, 3.5, 22, 0.4);
  } else {
    M(-10, 55); Q(0, 48, 10, 55);
    stroke(INK, 4, 22, 0.4);
  }
}

// ---------------------------------------------------------------- profile
function side(body: boolean) {
  const hx = P.hip[0], hy = 226 + P.hip[1];
  if (body) {
    upper();
    held("body", -1);
    arm(6, 106, P.armL, 70, "L", true);
    c.restore();
    leg(hx - 6, hy, P.legL, P.ikL, P.footL, P.toeL, 80, 74, 1);
    ln(hx - 6, hy, kx, ky, fx, fy);
    limb(PANTS_FAR, 38, 71);
    turned(fx, fy + 4, P.toeL, shoeInk(72));
  }
  upper();
  if (body) {
    blob(TORSO_SIDE);
    shape(SHIRT, 5, 1);
    ln(8, 86, 20, 86, 25, 106);
    fill(SKIN, 4, 0.4);
    ln(6, 86, 25, 108, 30, 98);
    stroke(INK, 4, 5, 0.4);
    ln(-16, 88, 6, 90);
    stroke(SHIRT_SH, 3, 6, 0.4);
    ln(22, 150, 28, 176);
    stroke(SHIRT_SH, 4, 2, 0.8);
    ln(-26, 196, -20, 226);
    stroke(SHIRT_SH, 4, 3, 0.8);
    ln(-20, 228, 36, 228);
    stroke(SHIRT_SH, 3, 7, 0.6);
    c.restore();
    leg(hx + 2, hy, P.legR, P.ikR, P.footR, P.toeR, 80, 74, 1);
    ln(hx + 2, hy, kx, ky, fx, fy);
    limb(PANTS, 40, 73);
    ln(kx - 2, ky - 6, kx + 10, ky + 4);
    stroke("#424e60", 3, 75, 0.5);
    turned(fx + 2, fy + 4, P.toeR, shoeInk(74));
    upper();
  }
  poly([-14, 44, 14, 60, 18, 94, -16, 96]);
  fill(SKIN);
  poly([-14, 46, 14, 62, 15, 76, -14, 68]);
  fill(SKIN_SH);
  ln(14, 62, 18, 94);
  stroke(INK, 4.5, 9);
  ln(-14, 48, -16, 96);
  stroke(INK, 4.5, 10);
  headFrame(P.nod * 12);
  headSide();
  held("head", 1);
  c.restore();
  if (body) {
    arm(-4, 108, P.armR, 41, "R");
    held("body", 1);
  }
  c.restore();
}

function headSide() {
  begin();
  M(-46, -40); C(-30, -60, 20, -62, 40, -36); C(46, -22, 48, -6, 48, 2); Q(46, 10, 50, 18);
  L(67, 38); Q(62, 42, 54, 41); Q(57, 45, 55, 48); L(51, 50); Q(56, 52, 53, 56); Q(49, 59, 51, 64); Q(52, 72, 40, 73);
  C(26, 72, 8, 66, -6, 54); C(-22, 42, -44, 30, -48, 6); Z();
  shape(SKIN, 5, 15, 0, 0);
  ln(-4, 54, 24, 68);
  stroke(SKIN_SH, 3, 16, 0.5);
  ln(54, 36, 58, 39);
  stroke(SKIN_SH, 3, 17, 0.3);

  hairFrame();
  poly(HAIR_SIDE);
  shape(HAIR, 5, 23, 0, 0, 0.5, 1.2);
  shines([-44, -88, -24, -54, -6, -90, 8, -56, 20, -76, 36, -46, -70, -54, -48, -28, -52, -14, -42, 12], 0);
  cowlick(-8);
  c.restore();

  oval(-14, 14, 11, 18);
  shape(SKIN, 4.5, 12, 0, 0);
  begin(); M(-10, 2); Q(-20, 8, -16, 18); Q(-12, 24, -10, 22);
  stroke(SKIN_SH, 3, 14, 0.4);

  const eyes = eyesNow();
  if (under) return;
  begin();
  if (eyes === "happy") {
    M(23, 22); Q(31, 8, 40, 20);
    stroke(INK, 5.5, 18, 0.4);
  } else if (eyes === "closed" || eyes === "spiral") {
    M(23, 17); Q(31, 25, 40, 16);
    stroke(INK, 5, 18, 0.4);
  } else {
    const top = eyes === "wide" ? 4 : eyes === "squint" ? 14 : 9;
    M(23, 15); Q(30, top, 40, 14); Q(41, 21, 38, 27); Q(30, 30, 25, 25); Z();
    fill(WHITE);
    c.save();
    c.clip();
    const ix = 35 + P.look[0] * 1.5, iy = 19 + P.look[1] * 2;
    oval(ix, iy, 6, 10);
    fill(EYE);
    oval(ix, iy - 5, 6, 5);
    fill(EYE_D);
    oval(ix + 1, iy, 2.6, 5);
    fill("#151519");
    oval(ix - 1.5, iy - 4, 2);
    fill(WHITE);
    c.restore();
    begin();
    M(41, 13); Q(30, top - 2, 21, 13); L(15, 8);
    stroke(INK, 6, 18, 0.4);
    ln(22, 12, 16, 14);
    stroke(INK, 3, 19, 0.3);
    ln(28, 28, 37, 27);
    stroke("rgba(29,29,38,.7)", 2.2, 20, 0.3);
  }
  const b = P.brow;
  poly([20, -2 + b * 0.3, 44, -6 + b * 0.6, 46, -1 + b * 0.6, 21, 4 + b * 0.3]);
  fill(HAIR, 29, 0.4);

  c.save();
  c.translate(P.glassesOff[0], P.glassesOff[1] + 10);
  c.rotate(P.glassesTilt * D);
  c.translate(0, -10);
  begin(); M(45, 9); Q(50, 24, 46, 39); Q(43, 24, 45, 9); Z();
  fill("rgba(223,240,255,.25)");
  stroke("rgba(42,42,53,.35)", 1.5, 30, 0.2);
  ln(40, 10, 49, 8);
  stroke(GLASS, 5, 31, 0.3);
  ln(41, 11, 0, 6, -12, -3);
  stroke(GLASS, 4, 33, 0.3);
  ln(-12, -3, -22, 4, -24, 14);
  stroke(GLASS, 3.5, 34, 0.3);
  ln(44, 32, 47, 22);
  stroke("rgba(255,255,255,.7)", 2, 32, 0.2);
  for (const p of P.props)
    if (p.k === "shades") {
      c.translate(p.x ?? 0, p.y ?? 0);
      begin(); M(20, 5); L(54, 4); C(54, 26, 48, 40, 36, 40); C(24, 40, 20, 26, 20, 5); Z();
      shape("#14141a", 4, 90, 0, 0, 0.5);
      ln(30, 28, 38, 13);
      stroke("rgba(255,255,255,.55)", 4, 92, 0.3);
      ln(22, 6, -14, 2);
      stroke(INK, 7, 94, 0.4);
    }
  c.restore();

  const m = P.mouth;
  if (m === "open" || m === "o") {
    const h = (m === "open" ? 6 : 4) * (1 + P.mouthOpen * 0.5);
    blob([44, 49, 54, 46, 55, 49 + h, 46, 50 + h]);
    shape("#8a2424", 3, 22, 0, 0);
  } else if (m === "grin") {
    blob([40, 47, 54, 47, 52, 55, 44, 54]);
    shape("#9b2b2b", 3, 22, 0, 0);
    poly([42, 48, 53, 48, 52, 51, 43, 51]);
    fill(WHITE);
  } else {
    begin();
    if (m === "smile") {
      M(42, 46); Q(46, 51, 52, 50);
    } else if (m === "frown") {
      M(42, 53); Q(46, 49, 52, 50);
    } else {
      M(44, 50); L(52, 50);
    }
    stroke(INK, 3.5, 22, 0.3);
  }
  if (P.blush) {
    oval(28, 40, 9, 5);
    fill("rgba(255,138,138,.45)");
  }
  if (P.sweat) sweat(-36, -34);
}
