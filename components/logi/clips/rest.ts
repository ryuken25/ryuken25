// Clips the page does not need in his first seconds: resting, riding the playhead, being dizzy, back-pedalling.
import { clamp, ease, keyed, keys, register, set, wave, runHalf } from "../rig";
import type { Clip, Cue, PosePatch } from "../rig";

const sfx = (name: string, volume?: number): Cue => ({ type: "sfx", name, volume });
const STEP: Cue = { type: "step" };

/** back-pedalling: he keeps facing what scares him */
const runBack: Clip = {
  dur: 12,
  loop: true,
  view: "side",
  fps: 24,
  stride: 330,
  key: 3,
  pose(o, { f }) {
    runHalf(o, (12 - f) % 12);
    for (const k of ["footL", "footR"] as const) {
      o[k][0] *= 0.72;
      o[k][1] *= 0.7;
    }
    o.lean = -11;
    o.headTilt = 6;
    set(o, { eyes: "wide", mouth: "wavy", brow: -6, sweat: true });
    set(o, { armR: [28 + wave(f, 12, 16), -58 + wave(f, 6, 14)], armL: [12 - wave(f, 12, 16), -70 - wave(f, 6, 14)] });
  },
  cues: [[0, STEP], [6, STEP]],
};

// ---------------------------------------------------------------- resting
const SIT: PosePatch = {
  hip: [-22, 149], lean: -13, footR: [104, 0], footL: [84, 0], toeR: 0, toeL: 0, armR: [116, 97], armL: [54, 14], headTilt: 5, nod: 0,
};
const sitDown = keys([
  [0, { hip: [0, 0], lean: 0, armR: [94, 84], armL: [100, 104], footR: [10, 0], footL: [-12, 0], headTilt: 0 }],
  // looks back at the floor, bends, drops
  [4, { hip: [-26, 40], lean: 30, headTilt: 8, armR: [128, 112], armL: [80, 60] }],
  [8, { hip: [-52, 104], lean: 26, armR: [138, 112], armL: [36, 14], footR: [22, 0], footL: [0, 0] }, "in"],
  [10, { hip: [-26, 153], lean: -4, armR: [122, 98], footR: [60, 14], footL: [40, 6], toeR: -22, toeL: -16, headTilt: 12, squash: 0.95 }, "in"],
  [14, { ...SIT, hip: [-22, 147], squash: 1.01, headTilt: 1 }],
  [18, { ...SIT, squash: 1 }],
]);
/** sits down on the floor and stays: leaning on one arm, looking about. One foot taps now and then */
const sit: Clip = {
  dur: 138,
  loop: true,
  loopFrom: 18,
  view: "side",
  fps: 12,
  rest: true,
  cut: 10,
  key: 18,
  cues: [[10, sfx("landSoft", 0.35)]],
  pose(o, { f }) {
    sitDown(o, f);
    const g = f - 18;
    if (g > 0) {
      const b = wave(g, 60, 1, -0.25) + 1;
      o.lean += b * 0.9;
      o.headTilt -= b * 0.8;
      if (g > 40 && g < 76) o.toeR = -Math.max(0, wave(g - 40, 12, 20));
      if (g > 84 && g < 112) {
        o.headTilt -= ease("io", Math.min((g - 84) / 6, (112 - g) / 6)) * 12;
        o.look[1] = -0.8;
      }
    }
  },
};

const NAP: PosePatch = { hip: [-20, 151], lean: 9, footR: [70, 0], footL: [54, 0], armR: [66, 14], armL: [56, 2], headTilt: 20, nod: 0.35 };
const doze = keys([
  [0, { ...SIT, eyes: "normal" }],
  [6, { eyes: "squint", headTilt: 9 }],
  [12, { ...NAP, headTilt: 12, eyes: "squint", mouth: "flat" }],
  // nods off, catches himself, gives up
  [20, { headTilt: 26, eyes: "closed" }, "in"],
  [23, { headTilt: 6, eyes: "squint" }, "out"],
  [30, { headTilt: 9 }],
  [42, { ...NAP, eyes: "closed", mouth: "o" }],
]);
const sleep: Clip = {
  dur: 138,
  loop: true,
  loopFrom: 42,
  view: "side",
  fps: 8,
  rest: true,
  auto: false,
  key: 100,
  cues: [[54, sfx("snore", 0.4)]],
  pose(o, { f }) {
    doze(o, f);
    const g = f - 42;
    if (g > 0) {
      const b = (wave(g, 48, 1, -0.25) + 1) / 2;
      o.headTilt += b * 5 - 2;
      o.lean -= b * 2.5;
      o.squash = 1 + b * 0.012;
      o.mouthOpen = b * 0.8 - 0.4;
      o.cowlick = b * 14;
      o.props.push({ k: "zzz", at: "world", x: 70, y: -300, v: (g / 48) % 1, s: 1.15 });
    }
  },
};
const wake = keyed(
  [
    [0, { ...NAP, eyes: "closed", mouth: "o", squash: 1, sweat: false }],
    [2, { squash: 0.95, headTilt: 26 }, "out"],
    // startled: straight up off the floor
    [5, { eyes: "wide", squash: 1.1, lean: -8, headTilt: -8, y: -16, armR: [30, -30], armL: [16, -44], mouth: "open", brow: -8, nod: 0, footR: [70, 6], footL: [54, 10] }, "out"],
    [8, { y: 0, squash: 0.97, hip: [-22, 150], footR: [82, 0], footL: [62, 0] }, "in"],
    [10, { squash: 1, headTilt: 8, look: [1, 0] }],
    [14, { headTilt: 10, look: [1, 0], armR: [80, 26], armL: [60, 8], mouth: "o" }],
    [17, { headTilt: -4, look: [-1, -0.3] }],
    [22, { headTilt: 2, look: [0, 0], eyes: "normal", mouth: "flat", brow: 0, hip: [-22, 150], lean: 0 }],
    // and up
    [27, { hip: [-30, 112], lean: 42, headTilt: -14, footR: [26, 0], footL: [2, 0], armR: [96, 60], armL: [80, 40], mouth: "flat" }],
    [33, { hip: [2, -5], lean: -7, headTilt: 5, squash: 1.03, armR: [112, 96], armL: [104, 90], mouth: "smile" }],
    [38, { hip: [0, 0], lean: 0, headTilt: 0, squash: 1, footR: [10, 0], footL: [-12, 0], armR: [94, 84], armL: [100, 100] }],
  ],
  { view: "side", fade: 0, cut: 27, key: 5, cues: [[3, sfx("wake")], [4, sfx("voxEh", 0.6)]] },
  (o, { f }) => {
    if (f > 4 && f < 14) o.props.push({ k: "bang", at: "head", y: -190, s: ease("back", (f - 4) / 4) * 1.2 });
  },
);

// ---------------------------------------------------------------- the playhead ride, dizzy
/** surfing something that moves: low, wide, arms out. Leans against vx */
const ride: Clip = {
  dur: 32,
  loop: true,
  view: "threequarter",
  key: 0,
  fps: 12,
  pose(o, { f, vx }) {
    const v = clamp(vx / 2, -1, 1), s = wave(f, 32), q = wave(f, 16, 1, 0.1), w = 0.6 + Math.abs(v) * 0.6;
    set(o, {
      footL: [-76, 0], footR: [74, 0], hip: [s * 12 * w - v * 26, 48 + q * 7], lean: -s * 9 * w + v * 20 - 2,
      armL: [186 + s * 20 * w, 200 + wave(f, 32, 26 * w, -0.12)], armR: [-8 + s * 20 * w, -20 + wave(f, 32, 26 * w, -0.12)],
      headTilt: s * 7 * w - v * 10, look: [0.8, 0.2], brow: -3, toeL: s > 0.6 ? 8 * s : 0, toeR: s < -0.6 ? 8 * s : 0,
      eyes: Math.abs(v) > 0.7 ? "wide" : "normal", mouth: Math.abs(v) > 0.7 ? "open" : "grin", sweat: Math.abs(v) > 0.7,
    });
  },
};
const dizzy: Clip = {
  dur: 48,
  loop: true,
  view: "front",
  fps: 12,
  key: 6,
  pose(o, { f }) {
    const s = wave(f, 48), k = wave(f, 48, 1, 0.25);
    set(o, {
      eyes: "spiral", mouth: "wavy", brow: -4, sweat: true, hip: [s * 26, 20 + k * 9], lean: s * 9, headTilt: wave(f, 48, 16, -0.14), nod: wave(f, 48, 0.6, 0.12),
      armL: [104 + wave(f, 48, 16, -0.1), 92 + wave(f, 48, 24, -0.2)], armR: [76 + wave(f, 48, 16, -0.1), 88 + wave(f, 48, 24, -0.2)],
      footL: [-52, 0], footR: [52, 0], glassesTilt: 8, glassesOff: [1, 3],
    });
    o.props.push({ k: "stars", at: "head", y: -122, v: (f / 24) % 1, s: 1.15 });
  },
};

register({ runBack, sit, sleep, wake, ride, dizzy });
