// Things Logi holds, or that happen around him. Same marker, same seeds rule. Drawn about 0,0 = the hand
// (or the point given), in the drawing's units. They are big on purpose: he is about 100 px tall on the page.
import { C, Ctx, INK, L, M, Q, Z, begin, blob, fill, limb, ln, oval, poly, rrect, shape, stroke } from "./ink";
import type { Prop, PropKind } from "./types";

const D = Math.PI / 180;
const PAPER = "#fffdf6", LINE = "#9db8d6", RED = "#e2453b", YELLOW = "#ffd52a", CLOUD = "#f2ede0";
const cos = Math.cos, sin = Math.sin;
/** v through a prop's life: grows fast, thins out */
const out = (t: number) => 1 - (1 - t) * (1 - t);

let c: Ctx;
let v = 0;

function envelope(open: number) {
  if (open > 0.05) {
    // the card peeking out
    const h = 34 * open;
    poly([-40, -20 - h, 40, -20 - h, 40, 10, -40, 10]);
    shape(PAPER, 4, 101);
    ln(-24, -8 - h, 24, -8 - h);
    stroke(RED, 4, 102, 0.6);
    poly([-52, -30, 0, -30 - 40 * open, 52, -30]);
    shape("#f3d9a4", 4.5, 103, 0, 0);
  }
  if (open > 0.05) {
    poly([-52, -30, 0, 6, 52, -30, 52, 36, -52, 36]);
    shape("#fbe9c3", 4.5, 104);
  } else {
    poly([-52, -32, 52, -32, 52, 36, -52, 36]);
    shape("#fbe9c3", 5, 104);
    ln(-50, -30, 0, 10, 50, -30);
    stroke(INK, 4.5, 105);
    // the wax seal is a heart
    begin(); M(0, 20); C(-20, 6, -10, -8, 0, 2); C(10, -8, 20, 6, 0, 20); Z();
    shape(RED, 3, 106, 0, 0, 0.6);
  }
}

const GRIP: { [K in PropKind]?: number } = { envelope: 28, notebook: 34, phone: 32, plate: 20, clapper: 34, camera: 24, bulb: 30 };

const LETTERS = [
  // PLEASE. on a 12 x 20 grid, one pen stroke per row
  [0, 20, 0, 0, 9, 1, 10, 8, 1, 11],
  [0, 0, 1, 20, 10, 19],
  [10, 0, 1, 1, 1, 10, 8, 10, 1, 10, 1, 20, 11, 19],
  [0, 20, 5, 0, 11, 20, 8, 13, 2, 13],
  [10, 2, 3, 0, 1, 7, 9, 12, 8, 19, 0, 18],
  [10, 0, 1, 1, 1, 10, 8, 10, 1, 10, 1, 20, 11, 19],
  [2, 18, 3, 20],
];

const draw: { [K in PropKind]?: () => void } = {
  envelope: () => envelope(v),
  flying() {
    const a = sin(v * 6.283) * 30;
    for (let s = -1; s < 2; s += 2) {
      c.save();
      c.translate(s * 46, -18);
      c.rotate(s * (a - 20) * D);
      c.scale(s, 1);
      begin(); M(0, 0); C(20, -34, 56, -36, 66, -26); Q(58, -14, 46, -12); Q(40, 0, 26, 0); Q(16, 8, 0, 6); Z();
      shape("#ffffff", 4, 110 + s, 0, 0);
      c.restore();
    }
    envelope(0);
  },
  notebook() {
    if (v < 0.5) {
      rrect(-30, -40, 30, 40, 5);
      shape("#4f9bff", 5, 112);
      rrect(-16, -26, 18, -8, 3);
      shape(PAPER, 3, 113, 0, 0);
    } else {
      poly([-62, -34, 0, -28, 62, -34, 62, 34, 0, 42, -62, 34]);
      shape("#4f9bff", 5, 112);
      poly([-56, -36, -4, -30, 0, -24, 4, -30, 56, -36, 56, 28, 4, 34, 0, 38, -4, 34, -56, 28]);
      shape(PAPER, 4, 113, 0, 0);
      for (let i = 0; i < 3; i++) {
        ln(-46, -18 + i * 14, -12, -14 + i * 14);
        stroke(LINE, 3.5, 114 + i, 0.6);
        ln(12, -14 + i * 14, i === 2 ? 30 : 46, -18 + i * 14);
        stroke(LINE, 3.5, 117 + i, 0.6);
      }
      ln(0, -24, 0, 38);
      stroke(INK, 4, 120);
    }
    for (let i = 0; i < 4; i++) {
      const x = v < 0.5 ? -30 : 0;
      ln(x - 6, -26 + i * 17, x + 6, -28 + i * 17);
      stroke(INK, 3.5, 121 + i, 0.4);
    }
  },
  pencil() {
    c.rotate(-55 * D);
    c.scale(1.5, 1.5);
    poly([-20, -6, 36, -6, 36, 6, -20, 6]);
    shape(YELLOW, 4, 125, 0, 0, 0.6);
    poly([36, -6, 52, 0, 36, 6]);
    shape("#f6dcb8", 4, 126, 0, 0, 0.4);
    ln(48, 0, 52, 0);
    stroke(INK, 6, 127, 0);
    poly([-30, -6, -20, -6, -20, 6, -30, 6]);
    shape("#ff8a8a", 4, 128, 0, 0, 0.4);
  },
  phone() {
    rrect(-25, -46, 25, 46, 9);
    shape("#2b2b36", 5, 130);
    rrect(-18, -36, 18, 32, 4);
    fill(v < 0.25 ? "#5b6b7e" : v < 0.75 ? PAPER : "#3fb27f", 131, 0.4);
    if (v >= 0.75) {
      ln(-10, -2, -3, 7, 11, -12);
      stroke("#ffffff", 7, 132, 0.4);
    } else if (v >= 0.25) {
      for (let i = 0; i < 3; i++) {
        const x = i === 1 ? 1 : -13, y = i === 2 ? -1 : -15;
        poly([x, y, x + 11, y, x + 11, y + 11, x, y + 11]);
        stroke(INK, 4, 133, 0);
      }
      ln(3, 4, 11, 2, 7, 11);
      stroke(INK, 4, 134, 0.3);
    }
  },
  plate() {
    const left = 1 - v;
    if (left > 0.03) {
      begin(); M(-40 * left - 6, 0); C(-40 * left, -44 * left - 6, 34 * left, -46 * left - 6, 38 * left + 4, 0); Z();
      shape("#fff6df", 4, 140, 0, 0);
      if (left > 0.35) {
        blob([4, -8, 14, -30, 34, -26, 44, -6, 30, 0]);
        shape("#e8a33d", 4, 141, 0, 0);
        oval(-14, -26 * left - 3, 13, 9);
        shape("#ffffff", 3.5, 142, 0, 0);
        oval(-13, -27 * left - 4, 5.5);
        fill(YELLOW, 143);
        ln(8, -34, 14, -46, 22, -36);
        stroke("#4f9a4a", 6, 144);
      }
    }
    begin(); M(-58, -4); Q(0, 8, 58, -4); Q(46, 18, 20, 20); L(-20, 20); Q(-46, 18, -58, -4); Z();
    shape("#8fc3e8", 5, 145);
  },
  clapper() {
    rrect(-50, -14, 50, 44, 4);
    shape("#2b2b36", 5, 150);
    ln(-38, 6, 38, 5);
    stroke("#ffffff", 4, 151, 0.8);
    ln(-38, 24, 4, 23);
    stroke("#ffffff", 4, 152, 0.8);
    c.translate(-48, -16);
    c.rotate(-34 * v * D);
    poly([-2, -18, 100, -18, 100, 0, -2, 0]);
    shape("#ffffff", 5, 153, 0, 0);
    for (let i = 0; i < 4; i++) {
      poly([8 + i * 25, -16, 20 + i * 25, -16, 12 + i * 25, -2, i * 25, -2]);
      fill(INK, 154 + i, 0.4);
    }
  },
  camera() {
    rrect(-20, -38, 14, -20, 4);
    shape("#2b2b36", 4, 160, 0, 0);
    rrect(-46, -24, 46, 34, 8);
    shape("#4a5872", 5, 161);
    oval(4, 6, 21);
    shape("#dfe8f2", 5, 162, 0, 0);
    oval(4, 6, 12);
    shape("#2f4459", 4, 163, 0, 0);
    oval(0, 1, 4);
    fill("#ffffff");
    oval(-34, -12, 5);
    fill(RED);
    if (v > 0.05)
      for (let i = 0; i < 8; i++) {
        const a = i * 0.785 + 0.3;
        ln(30 + cos(a) * 14, -34 + sin(a) * 14, 30 + cos(a) * (18 + 24 * v), -34 + sin(a) * (18 + 24 * v));
        stroke(YELLOW, 6, 164 + i, 0.6);
      }
  },
  torch() {
    if (v > 0.02) {
      const g = c.createLinearGradient(26, 0, 172, 0);
      g.addColorStop(0, `rgba(255,233,140,${0.75 * v})`);
      g.addColorStop(1, "rgba(255,233,140,0)");
      poly([26, -10, 176, -58, 176, 58, 26, 10]);
      fill(g as unknown as string, 170, 0.6);
    }
    rrect(-18, -9, 16, 9, 4);
    shape("#2b2b36", 4.5, 171, 0, 0, 0.6);
    poly([14, -10, 28, -15, 28, 15, 14, 10]);
    shape(RED, 4.5, 172, 0, 0, 0.6);
    if (v > 0.02) {
      oval(29, 0, 4, 12);
      fill("#fff3b0");
    }
  },
  sign() {
    ln(0, 34, 0, -70);
    limb("#c89a63", 9, 180, 4);
    c.translate(0, -106);
    c.rotate(-3 * D);
    poly([-94, -36, 92, -40, 96, 34, -92, 38]);
    shape(PAPER, 6, 182);
    c.translate(-80, -20);
    c.scale(1.62, 1.9);
    for (let i = 0; i < 7; i++) {
      const l = LETTERS[i];
      begin();
      M(l[0] + i * 14.4, l[1]);
      for (let j = 2; j < l.length; j += 2) L(l[j] + i * 14.4, l[j + 1]);
      stroke(i === 6 ? RED : INK, 5, 183 + i, 0.3, 2);
    }
  },
  bulb() {
    if (v > 0.05)
      for (let i = 0; i < 7; i++) {
        const a = (i / 6) * 3.6 - 1.8 - 1.57, r = 40 + 4 * (i % 2);
        ln(cos(a) * r, sin(a) * r, cos(a) * (r + 18 * v), sin(a) * (r + 18 * v));
        stroke(YELLOW, 7, 190 + i, 0.8);
      }
    begin(); M(-11, 24); C(-12, 12, -28, 8, -28, -8); C(-28, -42, 28, -42, 28, -8); C(28, 8, 12, 12, 11, 24); Z();
    shape(v > 0.05 ? "#ffe25c" : "#eef2f5", 5, 198, 0, 0);
    ln(-7, 2, -3, -8, 3, 0, 8, -9);
    stroke(INK, 3, 199, 0.4);
    rrect(-11, 24, 11, 40, 4);
    shape("#8b97a8", 4.5, 200, 0, 0);
  },
  question() {
    begin(); M(-20, -22); C(-20, -56, 26, -54, 22, -22); C(20, -6, 0, -6, 0, 12);
    mark(201);
    oval(0, 32, 3);
    mark(203);
  },
  bang() {
    ln(2, -46, 0, 8);
    mark(205);
    oval(0, 32, 3);
    mark(207);
  },
  drops() {
    for (let i = 0; i < 4; i++) {
      const a = [-150, -115, -65, -30][i], t = (v + i * 0.13) % 1, r = 108 + 50 * out(t), s = 1.7 - t;
      c.save();
      c.translate(cos(a * D) * r, sin(a * D) * r + 40 * t * t);
      c.rotate((a + 90) * D);
      c.scale(s, s);
      begin(); M(0, 14); C(-9, 4, -10, -10, 0, -13); C(10, -10, 9, 4, 0, 14); Z();
      shape("#9ad3ff", 4, 210 + i, 0, 0, 0.6);
      c.restore();
    }
  },
  puff() {
    // two clouds shot sideways along the floor, plus a crack of lines
    for (let s = -1; s < 2; s += 2)
      for (let i = 0; i < 3; i++) {
        const k = 38 * (1 - i * 0.2) * (1 - v * v);
        if (k < 3) continue;
        oval(s * (62 + (90 - i * 34) * out(v)), -k * 0.7 - i * 20 * out(v), k, k * 0.8);
        shape(CLOUD, 4, 220 + i + s * 3, 0, 0, 1.6);
      }
    if (v < 0.6)
      for (let i = 0; i < 6; i++) {
        const a = [-172, -158, -140, -40, -22, -8][i] * D, r = 110 + 90 * out(v);
        ln(cos(a) * r, sin(a) * r, cos(a) * (r + 44 * (1 - v)), sin(a) * (r + 44 * (1 - v)));
        stroke(INK, 7, 228 + i, 0.8);
      }
  },
  dust() {
    for (let i = 0; i < 3; i++) {
      const t = Math.min(1, v + i * 0.18), k = (34 - i * 5) * (1 - t * t);
      if (k < 3) continue;
      oval(-(20 + i * 36) - 50 * out(v), -k * 0.8 - 24 * t, k, k * 0.8);
      shape(CLOUD, 4, 235 + i, 0, 0, 1.4);
    }
  },
  cloud() {
    // tall enough to hide all of him: a heart that bursts, and a ring of puffs that thin out
    const k = 1 - v * v * v, g = 0.55 + 0.45 * out(Math.min(1, v * 3));
    if (v < 0.5) {
      oval(0, 0, 150 * g, 235 * g);
      shape(CLOUD, 6, 250, 0, 0, 2);
    }
    for (let i = 0; i < 10; i++) {
      const a = i * 0.628 + 0.2, s = (66 + 20 * ((i * 7) % 3)) * k * g * (v < 0.5 ? 1 : 0.85);
      if (s < 4) continue;
      oval(cos(a) * (96 + 74 * v) * g, sin(a) * (170 + 70 * v) * g, s, s * 0.88);
      shape(CLOUD, 6, 240 + i, 0, 0, 1.8);
    }
    if (v < 0.5) {
      oval(0, 0, 118 * g, 190 * g);
      fill(CLOUD, 252, 1);
    }
    if (v > 0.15 && v < 0.9)
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047 + 0.4, r = 215 + 60 * v;
        ln(cos(a) * r, sin(a) * r * 1.1, cos(a) * (r + 34 * (1 - v)), sin(a) * (r + 34 * (1 - v)) * 1.1);
        stroke(INK, 5, 251 + i, 0.8);
      }
  },
  lines() {
    for (let i = 0; i < 5; i++) {
      const y = [-96, -52, -6, 44, 92][i], l = [90, 150, 120, 160, 80][i] * v, x = [150, 128, 140, 120, 156][i];
      if (l < 8) continue;
      ln(x, y, x + l * 0.5, y + 2, x + l, y);
      stroke(PAPER, 11, 260 + i, 0.6);
      stroke(INK, 5, 260 + i, 0.6);
    }
  },
  zzz() {
    for (let i = 0; i < 3; i++) {
      const t = (v + i / 3) % 1, s = (0.5 + t * 0.9) * Math.min(1, t * 6, (1 - t) * 5);
      if (s < 0.1) continue;
      c.save();
      c.translate(16 + t * 46 + sin(t * 9) * 8, -t * 110);
      c.rotate(sin(t * 7) * 0.2);
      c.scale(s, s);
      ln(-15, -16, 14, -17, -14, 15, 16, 14);
      mark(270 + i);
      c.restore();
    }
  },
  stars() {
    for (let i = 0; i < 4; i++) {
      const a = (v + i / 4) * 6.283, z = sin(a), k = 1 + z * 0.25;
      c.save();
      c.translate(cos(a) * 92, z * 22);
      c.scale(k, k);
      begin();
      for (let j = 0; j < 10; j++) {
        const r = j % 2 ? 8 : 19, b = j * 0.628 - 1.57;
        (j ? L : M)(cos(b) * r, sin(b) * r);
      }
      Z();
      shape(YELLOW, 4, 280 + i, 0, 0, 0.5, 2);
      c.restore();
    }
  },
  kanji() {
    poly([-44, -108, 44, -108, 44, 10, -44, 10]);
    shape(PAPER, 5, 290);
    begin(); M(-30, -76); L(30, -78); M(0, -98); L(0, -18); M(-2, -74); L(-14, -52); L(-32, -36); M(2, -74); L(14, -52); L(32, -38); M(-13, -36); L(13, -37);
    stroke(INK, 7, 292, 0.5);
  },
  balloon() {
    ln(0, 34, 4, -40, 0, -128);
    stroke(INK, 5, 295);
    begin(); M(0, -128); C(-74, -166, -66, -262, 0, -262); C(66, -262, 74, -166, 0, -128); Z();
    shape(RED, 5, 296, 0, 0);
    ln(20, -238, 36, -214);
    stroke("#ffffff", 7, 298, 0.4);
  },
  card() {
    poly([-214, 0, -212, -506, 0, -510, 0, 0]);
    shape("#ffffff", 6, 290);
    ln(-210, -462, -3, -464);
    stroke(INK, 5, 291);
    for (let i = 0; i < 3; i++) {
      oval(-190 + i * 22, -484, 6);
      fill([RED, YELLOW, "#3fb27f"][i], 292 + i);
    }
    poly([-190, -436, -24, -438, -24, -276, -190, -274]);
    shape("#bfe0f5", 4, 296);
    ln(-188, -290, -130, -372, -96, -326, -70, -354, -26, -290);
    fill("#6fae7a", 297);
    for (let i = 0; i < 4; i++) {
      ln(-188, -236 + i * 40, i % 2 ? -80 : -30, -237 + i * 40);
      stroke(LINE, 9, 298 + i, 0.6);
    }
    if (v > 0.05)
      for (let i = 0; i < 4; i++) {
        oval(4 - 14 * v, -330 + i * 19, 16 * v, 10);
        shape("#f6c9a8", 4.5, 303 + i, 0, 0, 0.6);
      }
  },
  gleam() {
    for (let x = -23; x < 24; x += 46) {
      oval(x, 19, 13, 14);
      fill("#2f4459");
      oval(x, 25, 9, 7);
      fill("#7fb0d4");
      oval(x, 19, 6, 8);
      fill("#151519");
      oval(x - 4, 13, 5);
      fill("#ffffff");
      oval(x + 5, 24, 3);
      fill("#ffffff");
    }
  },
};
/** yellow marker writing with an ink edge, readable on any page */
function mark(seed: number) {
  stroke(INK, 19, seed, 0.8);
  stroke(YELLOW, 9, seed, 0.8);
}

/** `along` = forearm angle: pencil and torch point the way the arm does */
export function drawProp(ctx: Ctx, p: Prop, x: number, y: number, sign: number, along?: number) {
  const f = draw[p.k];
  if (!f) return; // shades are drawn with the glasses
  c = ctx;
  v = p.v ?? 0;
  c.save();
  c.translate(x, y);
  // a hand holds things by the edge, not through the middle
  if (along !== undefined) c.translate(0, -(GRIP[p.k] ?? 0));
  // writing and marks stay the right way round when he is mirrored
  if (sign < 0 && !/torch|pencil|dust|lines|puff|card/.test(p.k)) c.scale(-1, 1);
  const s = p.s ?? 1;
  if (s !== 1) c.scale(s, s);
  const r = (p.rot ?? 0) + (along !== undefined && (p.k === "torch" || p.k === "pencil") ? along : 0);
  if (r) c.rotate(r * D);
  f();
  c.restore();
}
