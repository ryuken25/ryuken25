// How Logi gets around. These set the bar for the acting clips: something winds up before it moves, weight goes
// down before it goes up, hair and hands arrive late, and every drawing reads as a silhouette at 100 px.
// Times are frames at 24 a second, bodies are on twos, so nearly every key sits on an even frame.
// Side view: R is the near arm and leg, L the far one. Three quarter view: L is near (screen left), R is far.
import { blend, breathe, byVy, clamp, cycle, ease, keyed, keys, mix, newPose, reach, set, wave } from "./pose";
import type { Clip, Clips, Cue, Now, Pose, PosePatch, Prop, View } from "./types";
import { H } from "./types";

const sfx = (name: string, volume?: number): Cue => ({ type: "sfx", name, volume });
const fx = (name: string): Cue => ({ type: "fx", name });
const STEP: Cue = { type: "step" };
const make = (view: View, p: PosePatch) => set(newPose(view), p);
const world = (k: Prop["k"], v: number, x = 0, y = 0, s = 1, rot = 0): Prop => ({ k, at: "world", v, x, y, s, rot });

// ---------------------------------------------------------------- idle
const idleKeys = keys(
  [
    [0, { hip: [0, 0], lean: 0, headTilt: 0, headTurn: 0, look: [0, 0], armL: [101, 90], armR: [82, 76], brow: 0 }],
    [44, { look: [0, 0], headTurn: 0, headTilt: 0 }],
    [50, { look: [0.9, -0.2], headTurn: 0.5, headTilt: 3 }, "out"],
    [66, { hip: [0, 0], lean: 0 }],
    [80, { look: [0.9, -0.2], headTurn: 0.5, headTilt: 3, hip: [6, 3], lean: -2, armL: [106, 84], armR: [78, 82] }],
    [88, { look: [-0.7, 0.1], headTurn: -0.4, headTilt: -3 }, "out"],
    [118, { look: [-0.7, 0.1], headTurn: -0.4, headTilt: -3, hip: [6, 3], lean: -2, armL: [106, 84], armR: [78, 82] }],
    [128, { look: [0, 0], headTurn: 0, headTilt: 0 }],
    [140, { hip: [0, 0], lean: 0, armL: [101, 90], armR: [82, 76] }],
  ],
  156,
);
const idle: Clip = {
  dur: 156,
  loop: true,
  view: "threequarter",
  fps: 8,
  rest: true,
  pose(o, { f }) {
    idleKeys(o, f);
    breathe(o, f, 1.15, 52);
  },
};

// ---------------------------------------------------------------- walk: 20 frames, two steps of 130 units
const walkHalf = cycle(
  [
    // contact: the heel lands ahead, the back foot is on its toes
    [0, { footR: [65, 0], toeR: -20, footL: [-65, 0], toeL: 36, hip: [0, 9], armR: [124, 104], armL: [56, 20], headTilt: 1, lean: 5 }, "lin"],
    // down: the weight arrives
    [2, { footR: [39, 0], toeR: 0, footL: [-62, 15], toeL: 54, hip: [0, 17] }, "lin"],
    [3, { armR: [128, 112], armL: [52, 14], headTilt: 4 }],
    // passing
    [5, { footR: [0, 0], footL: [-4, 30], toeL: 32, hip: [0, 4], lean: 3 }, "lin"],
    // up: he rises over the straight leg
    [7, { footR: [-26, 0], toeR: 7, footL: [38, 24], toeL: 0, hip: [0, -1], armR: [84, 58], armL: [96, 72] }, "lin"],
  ],
  10,
);
const walk: Clip = {
  dur: 20,
  loop: true,
  view: "side",
  fps: 24,
  stride: 260,
  key: 0,
  pose(o, { f }) {
    walkHalf(o, f);
    o.brow = -1;
  },
  cues: [[0, STEP], [10, STEP]],
};

// ---------------------------------------------------------------- run: 12 frames, a push and a flight per step
const runHalf = cycle(
  [
    [0, { footR: [60, 0], toeR: -8, footL: [-104, 72], toeL: 84, hip: [0, 14], y: 0, armR: [146, 62], armL: [34, -52], lean: 16, headTilt: -8 }, "lin"],
    [2, { footR: [-14, 0], toeR: 4, footL: [-22, 86], toeL: 58, hip: [0, 27], y: 0, headTilt: -5 }, "lin"],
    [3, { footR: [-54, 0], toeR: 44, footL: [40, 74], toeL: 24, hip: [0, 10], y: -4, armR: [90, 6], armL: [92, 4], lean: 19 }, "lin"],
    [4, { footR: [-92, 20], toeR: 62, footL: [84, 50], toeL: 4, hip: [0, 2], y: -20 }, "lin"],
    [5, { y: -20, headTilt: -10 }, "lin"],
  ],
  6,
);
const run: Clip = {
  dur: 12,
  loop: true,
  view: "side",
  fps: 24,
  stride: 460,
  key: 4,
  pose(o, { f }) {
    runHalf(o, f);
    o.mouth = "open";
    o.mouthOpen = -0.6;
    o.brow = 3;
    if (f % 6 < 4) o.props.push(world("dust", (f % 6) / 5, -10, 0, 0.7));
  },
  cues: [[0, STEP], [6, STEP]],
};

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

// ---------------------------------------------------------------- stop, turn
const brake = keyed(
  [
    [0, { lean: -4, hip: [-14, 20], footR: [58, 0], toeR: -14, footL: [18, 4], toeL: -10, armR: [70, 20], armL: [40, 0], eyes: "wide", mouth: "flat", headTilt: 6 }],
    // heels in, body thrown back, arms thrown forward
    [2, { lean: -22, hip: [-46, 44], footR: [66, 0], toeR: -24, footL: [30, 0], toeL: -20, armR: [28, -16], armL: [14, -30], headTilt: 16, brow: -5 }, "out"],
    [8, { lean: -24, hip: [-44, 50], footR: [62, 0], toeR: -24, footL: [28, 0], armR: [2, -34], armL: [-12, -48], headTilt: 13 }, "lin"],
    // the stop: everything that was held back swings through
    [12, { lean: 17, hip: [2, 34], footR: [36, 0], toeR: 0, footL: [-16, 0], toeL: 0, armR: [52, 40], armL: [30, 24], headTilt: -4, mouth: "o" }],
    [16, { lean: -4, hip: [0, 5], armR: [102, 92], armL: [96, 80], headTilt: 3, footR: [20, 0], footL: [-24, 0], brow: 0, eyes: "normal", mouth: "flat" }],
    [20, { lean: 0, hip: [0, 0], headTilt: 0, armR: [94, 84], armL: [100, 96], mouth: "smile" }],
  ],
  { view: "side", fade: 2, cut: 12, key: 6, cues: [[0, sfx("skid")]] },
  (o, { f }) => {
    if (f < 14) o.props.push(world("dust", (f % 7) / 7, 84, 0, 1.1), world("dust", ((f + 3) % 7) / 7, 40, 0, 0.8));
  },
);

/** from the old side, through the front, to the new one. The controller plays it with the NEW facing */
const turn = keyed(
  [
    [0, { view: "side", flip: -1, hip: [0, 8], armR: [84, 70], armL: [100, 84], headTilt: 0, lean: 0, footR: [20, 0], footL: [-22, 0] }],
    [2, { view: "threequarter", flip: -1, hip: [0, 24], lean: 4, headTurn: -0.2, armL: [112, 96], armR: [66, 40], blink: true, footR: [38, 0], footL: [-38, 0] }],
    [4, { view: "front", flip: 1, hip: [0, 28], lean: 0, headTurn: 0.6, armL: [124, 104], armR: [58, 74], blink: false }],
    [6, { view: "threequarter", hip: [0, 10], lean: 4, headTurn: 0.4, armL: [80, 62], armR: [96, 84] }],
    [8, { view: "side", hip: [0, -2], lean: 5, headTurn: 0, armL: [82, 60], armR: [120, 100], headTilt: -2, footR: [20, 0], footL: [-22, 0] }],
    [12, { hip: [0, 0], lean: 0, headTilt: 0, armL: [100, 96], armR: [94, 84] }],
  ],
  { view: "side", fade: 0, cut: 8, key: 4 },
);

// ---------------------------------------------------------------- the jump
/** wind-up. Holds the last drawing until the controller lets go; power = how big the jump will be */
const anticipate: Clip = {
  dur: 6,
  view: "threequarter",
  fade: 2,
  cut: 2,
  cues: [[0, sfx("prep", 0.5)]],
  pose(o, { f, power }) {
    const a = ease("out", (f + 2) / 6), k = 0.5 + 0.5 * power;
    set(o, {
      hip: [-10 * a * k, 92 * a * k],
      lean: 24 * a * k,
      headTilt: -14 * a * k,
      look: [0.8 * a, -0.6 * a],
      armL: [mix(101, 166, a * k), mix(90, 184, a * k)],
      armR: [mix(82, 140, a * k), mix(76, 152, a * k)],
      footL: [-44, 0],
      footR: [44, 0],
      brow: 3 * a,
      mouth: "flat",
      squash: 1 - 0.05 * a * k,
      shrug: 6 * a,
    });
  },
};

const RISE = make("threequarter", {
  squash: 1.1, lean: 9, headTilt: -8, look: [0.5, -1], mouth: "grin", brow: 2, nod: -0.5,
  armL: [128, 146], armR: [-58, -76], ikL: 0, ikR: 0, legL: [104, 128], legR: [38, 112], toeL: 34, toeR: 14, shrug: 6,
});
const APEX = make("threequarter", {
  squash: 0.98, lean: 4, headTilt: 0, look: [0.7, 0], mouth: "open", brow: -2, hip: [0, 10],
  armL: [186, 206], armR: [-4, -26], ikL: 0, ikR: 0, legL: [74, 150], legR: [28, 124], toeL: 24, toeR: 8,
});
const FALL = make("threequarter", {
  squash: 1.07, lean: -5, headTilt: 7, look: [0.5, 1], mouth: "o", eyes: "wide", brow: -5, nod: 0.6,
  armL: [226, 258], armR: [-46, -80], ikL: 0, ikR: 0, legL: [100, 114], legR: [66, 92], toeL: 10, toeR: -10, shrug: 10,
});
/** driven by vertical speed, not time: rising, the hang at the top, falling */
const air: Clip = {
  dur: 24,
  loop: true,
  view: "threequarter",
  fade: 2,
  key: 0,
  pose(o, { f, vy }) {
    const [r, , d] = byVy(vy, 1.5);
    blend(o, APEX, d > r ? FALL : RISE, ease("io", Math.max(r, d)), 0.45);
    // long falls get busy hands and feet
    const q = d * clamp(vy / 3);
    o.armL[1] += wave(f, 6, 16 * q);
    o.armR[1] -= wave(f, 6, 16 * q);
    o.legL[1] += wave(f, 12, 12 * q);
    o.legR[1] -= wave(f, 12, 12 * q);
    o.armL[0] += wave(f, 24, 4);
    o.armR[0] += wave(f, 24, 4, 0.3);
  },
};

const landSoft = keys([
  [0, { hip: [0, 16], lean: 2, squash: 1.06, armL: [206, 226], armR: [-30, -50], eyes: "wide", mouth: "o", nod: 0.3, footL: [-42, 0], footR: [42, 0] }],
  [2, { hip: [0, 46], squash: 0.93, lean: 9, armL: [160, 150], armR: [24, 20], nod: 0.7, eyes: "squint", mouth: "flat" }, "out"],
  [6, { hip: [0, 32], squash: 1, armL: [120, 96], armR: [64, 74], nod: 0.2 }],
  [10, { hip: [0, -3], squash: 1.025, lean: -3, armL: [92, 80], armR: [88, 84], nod: -0.2, eyes: "normal", mouth: "smile" }],
  [14, { hip: [0, 0], squash: 1, lean: 0, armL: [101, 90], armR: [82, 76], nod: 0, footL: [-37.6, 0], footR: [37.6, 0] }],
]);
const landHard = keys([
  [0, { hip: [0, 30], lean: 4, squash: 1.12, armL: [236, 256], armR: [-60, -80], eyes: "wide", mouth: "open", nod: 0.4, footL: [-60, 0], footR: [60, 0] }],
  // one drawing of real squash
  [2, { hip: [0, 104], squash: 0.72, lean: 20, armL: [152, 118], armR: [30, 58], nod: 1, eyes: "closed", mouth: "wavy", brow: 5, shrug: 22 }, "out"],
  [4, { hip: [0, 112], squash: 0.88, lean: 26, armL: [124, 84], armR: [58, 86], shrug: 16 }],
  [8, { hip: [0, 104], squash: 0.95, lean: 27, armL: [118, 82], armR: [62, 88], nod: 0.9, shrug: 8 }],
  // pushes himself up, arms trailing
  [14, { hip: [0, 30], squash: 1.03, lean: 10, armL: [128, 122], armR: [52, 64], nod: 0.2, eyes: "squint", mouth: "flat", brow: 2, shrug: 0 }],
  [18, { hip: [0, -4], squash: 1.02, lean: -5, armL: [92, 76], armR: [90, 86], nod: -0.4, eyes: "normal", brow: 0 }],
  [22, { hip: [0, 0], squash: 1, lean: 0, armL: [101, 90], armR: [82, 76], nod: 0, mouth: "smile", footL: [-37.6, 0], footR: [37.6, 0] }],
]);
const softP = newPose(), HEAVY = (n: Now) => n.power > 0.5;
/** power 0 = a hop, 1 = from high up. Above 0.5 it is a different, slower landing with an impact puff */
const land: Clip = {
  dur: 22,
  view: "threequarter",
  fade: 0,
  cut: 7,
  key: 2,
  pose(o, { f, power }) {
    landHard(o, f);
    const w = clamp((power - 0.25) * 1.6);
    if (w < 1) {
      set(softP, newPoseOf);
      landSoft(softP, f * (1 - 0.1 * w));
      const lo = 0.55 + power;
      softP.hip[1] *= lo;
      blend(o, softP, o, w);
    }
    if (f < 12 && power > 0.15) o.props.push(world("puff", f / 12, 0, 0, 0.55 + 0.55 * power));
  },
  cues: [
    [0, sfx("landSoft"), (n) => !HEAVY(n)],
    [0, sfx("landHeavy"), HEAVY],
    [0, fx("impact"), HEAVY],
  ],
};
const newPoseOf = newPose("threequarter");

/** after a heavy one: shakes it off, pushes the glasses back up */
const recover = keyed(
  [
    [0, { hip: [0, 26], lean: 12, nod: 0.8, armL: [112, 88], armR: [68, 86], eyes: "closed", mouth: "wavy", brow: 4, headTurn: 0, glassesTilt: 11, glassesOff: [3, 6] }],
    [4, { headTurn: -0.9, headTilt: -8 }],
    [7, { headTurn: 0.9, headTilt: 8 }],
    [10, { headTurn: -0.6, headTilt: -5, hip: [0, 12], lean: 5 }],
    [13, { headTurn: 0, headTilt: 0, eyes: "squint", mouth: "flat", nod: 0.3 }],
    // the hand comes up, then the push
    [14, { armL: [100, 60], armR: [82, 76] }],
    [17, { armL: reach("threequarter", "L", -14, 48), glassesTilt: 11, glassesOff: [3, 6], nod: 0.4, hip: [0, 6], lean: 1 }],
    [20, { armL: reach("threequarter", "L", -6, 26), glassesTilt: 0, glassesOff: [0, -2], nod: -0.4, eyes: "closed", mouth: "smile" }, "out"],
    [24, { armL: reach("threequarter", "L", -12, 32), glassesOff: [0, 0], nod: 0, eyes: "normal", brow: 2, hip: [0, 0], lean: -2 }],
    [30, { armL: [101, 90], lean: 0, brow: 0 }],
  ],
  { view: "threequarter", cut: 14, key: 20, cues: [[4, sfx("voxHmm", 0.4)], [20, sfx("glasses", 0.6)]] },
);

// ---------------------------------------------------------------- losing it
const mill = (f: number, turnsPer: number) => (f / turnsPer) * 360;
/** the floor ends under his front foot. Ends falling forward: go on with `air` or `panic` */
const slip = keyed(
  [
    [0, { footR: [44, 0], footL: [-20, 0], lean: 4, hip: [6, 6], eyes: "normal", look: [1, 0], mouth: "smile", headTilt: 0 }],
    // the foot goes through
    [4, { footR: [62, -34], toeR: 30, lean: 20, hip: [22, 26], eyes: "wide", mouth: "o", headTilt: 6, look: [1, 1], brow: -6 }, "in"],
    // yanks back, one leg in the air
    [8, { footR: [84, 46], toeR: -18, lean: -20, hip: [-16, 10], headTilt: 10, mouth: "wavy", sweat: true, footL: [-14, 0], toeL: -8 }, "out"],
    [14, { footR: [78, 34], lean: 15, hip: [10, 16], headTilt: -6, toeL: 22, toeR: 4 }],
    [20, { footR: [90, 58], lean: -14, hip: [-8, 8], headTilt: 8, toeL: -5, x: 0 }],
    // the long second where he knows
    [24, { lean: 6, hip: [2, 0], headTilt: 0, look: [0, -0.2], mouth: "flat" }],
    [30, { lean: 9, hip: [4, 0], footR: [84, 50], toeL: 20 }],
    [34, { x: -34, lean: 46, hip: [44, 46], footR: [96, 6], toeR: 40, toeL: 52, rot: 12, headTilt: -16, mouth: "open", look: [1, 1] }, "in"],
  ],
  { view: "side", cut: 30, key: 8, cues: [[4, sfx("voxEh")], [8, sfx("voxWhoa")], [33, sfx("voxWah")]] },
  (o, { f }) => {
    if (f > 4 && f < 23) {
      // arms windmill in opposite phase, faster near the middle
      const a = mill(f - 4, 9);
      set(o, { armR: [a + 60, a + 34], armL: [a + 240, a + 214] });
    } else if (f >= 23) {
      const w = ease("in", (f - 30) / 4);
      set(o, { armR: [mix(8, -46, w), mix(-8, -62, w)], armL: [mix(172, 214, w), mix(184, 238, w)] });
    } else set(o, { armR: [mix(94, 40, f / 4), mix(84, 10, f / 4)], armL: [mix(100, 150, f / 4), mix(104, 140, f / 4)] });
    if (f > 7 && f < 34) o.props.push({ k: "drops", at: "head", v: (f % 12) / 12, y: -30 });
  },
);

/** freefall. Bigger with vy; never the same silhouette twice in a row */
const panic: Clip = {
  dur: 24,
  loop: true,
  view: "front",
  fps: 24,
  fade: 3,
  key: 4,
  pose(o, { f }) {
    const s = wave(f, 8), k = wave(f, 8, 1, 0.25);
    set(o, {
      eyes: "wide", mouth: "open", mouthOpen: 0.9 + k * 0.5, brow: -8, legs: "fly", ikL: 0, ikR: 0,
      armL: [206 + s * 30, 238 + k * 46], armR: [-26 + s * 30, -58 + k * 46],
      legL: [118 + k * 22, 96 + s * 38], legR: [62 + k * 22, 84 + s * 38],
      rot: wave(f, 24, 13), x: wave(f, 24, 14, 0.2), headTilt: wave(f, 12, 9, 0.1), nod: -0.4,
      hair: [wave(f, 8, 9), 0.22 + 0.05 * k], cowlick: wave(f, 6, 22), look: [wave(f, 24, 0.6), 0.9],
      glassesOff: [0, -5 + k * 3], glassesTilt: s * 5, shrug: 12,
    });
    o.props.push({ k: "drops", at: "head", v: (f % 12) / 12, y: -10 }, { k: "lines", at: "world", v: 0.8 + 0.2 * s, rot: -90, y: -430, x: 0, s: 1.1, z: -1 });
  },
};

const FLAT = { rot: 90, pivot: 190, ikL: 0, ikR: 0 };
/** face first. Holds the last drawing */
const splat = keyed(
  [
    [0, { ...FLAT, x: -78, y: 190 - 74, squash: 1, armR: [-70, -78], armL: [-84, -92], legR: [120, 142], legL: [128, 152], eyes: "wide", mouth: "open", headTilt: -8, lean: 0 }],
    // the pancake: one drawing
    [2, { y: 190 - 52, squash: 0.72, armR: [-88, -92], armL: [-94, -86], legR: [94, 88], legL: [92, 90], eyes: "closed", mouth: "wavy", headTilt: 4, hair: [22, 0] }, "in"],
    // rebound: the legs keep going, over his back
    [4, { squash: 1.12, legR: [130, 196], legL: [138, 208], y: 190 - 62, headTilt: -10, armR: [-104, -128], armL: [-112, -140], hair: [-10, 0] }, "out"],
    [8, { squash: 1, legR: [128, 190], legL: [132, 206], y: 190 - 54, headTilt: 5, armR: [-84, -80], armL: [-94, -100], hair: [0, 0] }],
    // one leg drops, then the other
    [11, { legR: [92, 94] }, "in"],
    [13, { legR: [97, 106] }, "out"],
    [15, { legR: [92, 94] }, "in"],
    [18, { legL: [136, 200] }],
    [21, { legL: [94, 92] }, "in"],
    [23, { legL: [100, 110] }, "out"],
    [25, { legL: [94, 92] }, "in"],
    // still alive
    [40, { armR: [-84, -80] }],
    [42, { armR: [-86, -98] }, "out"],
    [44, { armR: [-84, -80] }],
  ],
  { view: "side", fade: 0, cut: 26, key: 2, cues: [[0, sfx("landHeavy")], [0, fx("impact")], [2, sfx("voxOof")]] },
  (o, { f }) => {
    if (f > 0 && f < 16) o.props.push(world("puff", (f - 1) / 15, 20, 0, 1.35));
    if (f > 24) o.props.push(world("stars", ((f - 24) / 40) % 1, 170, -140, 0.8));
  },
);

const getUp = keyed(
  [
    [0, { ...FLAT, x: -78, y: 138, armR: [-84, -80], armL: [-94, -100], legR: [92, 94], legL: [94, 92], eyes: "closed", mouth: "wavy", headTilt: 5, lean: 0, hip: [0, 0] }],
    // head up, glasses crooked
    [6, { headTilt: -30, eyes: "squint", glassesTilt: 14, glassesOff: [2, 5], lean: -7 }],
    [8, { armR: [-68, -60], armL: [-76, -66] }],
    // push up on straight arms
    [14, { armR: [12, 4], armL: [2, -6], lean: -28, y: 97, headTilt: -14, mouth: "flat", brow: 4 }],
    [17, { armR: [14, 6], lean: -29, legR: [92, 94], legL: [94, 92], rot: 90 }],
    // knees under him, seat in the air
    [22, { rot: 62, x: -50, y: 46, hip: [0, 0], lean: 18, legR: [14, 132], legL: [28, 140], armR: [22, 24], armL: [10, 16], headTilt: 10 }],
    [23, { ikR: 0, ikL: 0 }],
    [25, { y: -18 }],
    [27, { rot: 0, y: 0, x: 0, hip: [-34, 122], lean: 52, headTilt: -14, ikR: 1, ikL: 1, footR: [24, 0], footL: [-22, 0], legR: [40, 120], legL: [50, 128], armR: [80, 0], armL: [70, -6], toeL: 26, nod: 0.3 }],
    [31, { hip: [-28, 104], lean: 46, armR: [44, 40], toeL: 12, eyes: "closed", mouth: "frown" }],
    [38, { hip: [-6, 26], lean: 17, armR: [96, 92], armL: [90, 84], toeL: 0, headTilt: 2, glassesTilt: 14, glassesOff: [2, 5] }],
    [42, { hip: [2, -3], lean: -8, headTilt: 7, armR: [112, 96], armL: [106, 92], eyes: "squint", mouth: "flat", nod: 0 }],
    [48, { hip: [0, 0], lean: 0, headTilt: 0, armR: [94, 84], armL: [100, 104], glassesTilt: 5, glassesOff: [1, 2], eyes: "normal", footR: [10, 0], footL: [-14, 0] }],
  ],
  { view: "side", fade: 3, cut: 42, key: 27, cues: [[12, sfx("sigh", 0.5)], [31, STEP]] },
);

// ---------------------------------------------------------------- up walls
/** where the hands are, in body heights above the floor point, while he hangs. Put the floor point this far
 *  under the ledge */
export const HANG = 0.835;
const climbHalf = cycle(
  [
    [0, { armR: [-74, -96], armL: [-160, -78], legR: [66, 128], legL: [100, 84], hip: [5, 6], lean: 4, headTilt: 5, y: 4 }],
    [4, { armR: [-74, -96], y: -6, hip: [2, 0] }],
    [6, { armR: [-50, -84], armL: [-118, -90], legR: [74, 104], legL: [112, 70], hip: [-3, 2], lean: -2, headTilt: -2 }],
  ],
  10,
  true,
);
/** hand over hand, seen from behind. Driven by vy */
const climb: Clip = {
  dur: 20,
  loop: true,
  view: "back",
  stride: 220,
  axis: "y",
  key: 0,
  pose(o, { f }) {
    o.ikL = o.ikR = 0;
    climbHalf(o, f);
  },
  cues: [[0, sfx("stepRun", 0.4)], [10, sfx("stepRun", 0.4)]],
};

const hangPose = (o: Pose, f: number) => {
  // a slow swing from the ledge; the legs trail it, and once a round they run for a foothold that is not there
  const s = wave(f, 48), t = wave(f, 48, 1, -0.12), k = ease("io", Math.min((f - 54) / 5, (88 - f) / 7)), r = wave(f, 8, k), q = wave(f, 8, k, 0.25);
  set(o, {
    armL: [-97 + r * 2, -87 - r * 2], armR: [-83 + r * 2, -93 - r * 2], legs: "fly", ikL: 0, ikR: 0, pivot: HANG * H, rot: s * 8 * (1 - 0.6 * k),
    legL: [96 - t * 9 + r * 26 + k * 8, 92 - t * 20 + q * 34], legR: [84 - t * 9 + r * 26 - k * 8, 88 - t * 20 + q * 34],
    hip: [-t * 5, k * -5 + r * 2], eyes: k > 0.5 ? "closed" : "wide", mouth: k > 0.5 ? "flat" : "wavy", brow: -6 + k * 11, sweat: true,
    look: [t * 0.9, 0.9], headTilt: -s * 5 - q * 3, nod: 0.4 - k * 0.7, shrug: 4 + k * 8,
  });
};
const hang: Clip = { dur: 96, loop: true, view: "front", key: 4, pose: (o, { f }) => hangPose(o, f) };

/** how far the controller lifts the floor point during pullUp, 0..1 of HANG body heights */
export const pullUpRise = keys([
  [0, { y: 0 }], [4, { y: -0.03 }], [10, { y: 0.56 }, "out"], [14, { y: 0.6 }], [20, { y: 1 }, "out"], [28, { y: 1 }],
]);
const pullUp = keyed(
  [
    [0, { armL: [-97, -87], armR: [-83, -93], legs: "stand", ikL: 0, ikR: 0, legL: [97, 92], legR: [83, 88], eyes: "wide", mouth: "wavy", brow: -5, squash: 1, nod: 0 }],
    [4, { legL: [72, 128], legR: [58, 112], eyes: "closed", mouth: "flat", brow: 6, nod: 0.6, armL: [-99, -85], armR: [-81, -95] }],
    // heave: chest over the edge, arms pressing down
    [10, { armL: [128, 74], armR: [52, 106], legL: [100, 108], legR: [84, 70], nod: -0.4, shrug: 20, squash: 1.05, mouth: "wavy" }, "out"],
    [14, { armL: [118, 78], armR: [62, 102], legR: [-8, 92], legL: [96, 98], squash: 1, lean: -7 }],
    [15, { ikR: 0, ikL: 0, hip: [0, 0] }],
    [20, { ikR: 1, ikL: 1, footR: [44, 0], footL: [-40, 0], hip: [0, 104], lean: 9, armL: [116, 80], armR: [64, 98], legL: [120, 60], legR: [40, 120], nod: 0.6, shrug: 8 }],
    [24, { hip: [0, 34], lean: 3, armL: [130, 118], armR: [50, 64], eyes: "squint" }],
    [28, { hip: [0, -4], lean: 0, nod: -0.4, shrug: 0, armL: [94, 84], armR: [86, 94], eyes: "normal", mouth: "grin", brow: 0 }],
    [32, { hip: [0, 0], nod: 0, armL: [100, 95], armR: [80, 85], footL: [-37.6, 0], footR: [37.6, 0] }],
  ],
  { view: "front", fade: 2, cut: 28, key: 10, cues: [[4, sfx("voxHup")], [20, STEP]] },
);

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

// ---------------------------------------------------------------- fast travel
const poofOut = keyed(
  [
    [0, { hip: [0, 0], squash: 1, armL: [100, 95], armR: [80, 85], brow: 2 }],
    [4, { hip: [0, 88], squash: 0.92, armL: [150, 128], armR: [30, 52], eyes: "squint", mouth: "flat", nod: 0.5, hidden: false }, "out"],
    [6, { hip: [0, 92], squash: 0.9 }],
    [8, { hip: [0, -10], squash: 1.32, y: -34, armL: [262, 268], armR: [-82, -88], eyes: "happy", mouth: "grin", nod: -0.5 }, "in"],
    [10, { hidden: true }],
  ],
  { view: "front", dur: 24, cut: 20, key: 8, auto: true, cues: [[2, sfx("prep", 0.4)], [8, sfx("poof")], [8, fx("poof")]] },
  (o, { f }) => {
    if (f >= 8 && f < 24) o.props.push(world("cloud", (f - 8) / 16, 0, -260));
  },
);
const poofIn = keyed(
  [
    [0, { hidden: true, squash: 1.2, y: -40, hip: [0, 0], armL: [250, 262], armR: [-70, -82], eyes: "closed", mouth: "flat" }],
    [4, { hidden: false }],
    [6, { y: 0, squash: 1.12 }, "in"],
    [8, { squash: 0.84, hip: [0, 66], armL: [170, 160], armR: [10, 20], nod: 0.8, eyes: "closed" }, "out"],
    // ta-da
    [13, { squash: 1.04, hip: [0, -5], armL: [206, 226], armR: [-26, -46], nod: -0.4, eyes: "happy", mouth: "grin" }],
    [22, { squash: 1, hip: [0, 0], armL: [202, 220], armR: [-22, -40], nod: 0, eyes: "happy" }],
    [28, { armL: [100, 95], armR: [80, 85], eyes: "normal", mouth: "smile" }],
  ],
  { view: "front", fade: 0, cut: 13, key: 14, cues: [[0, sfx("poof")], [0, fx("poof")], [6, STEP]] },
  (o, { f }) => {
    if (f < 16) o.props.push(world("cloud", (f + 2) / 18, 0, -260));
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

export const moveClips: Clips = {
  idle, walk, run, runBack, brake, turn, anticipate, air, land, recover, slip, panic, splat, getUp, climb, hang, pullUp,
  sit, sleep, wake, poofOut, poofIn, ride, dizzy,
};
