// The first half of the tour: the name, the letters, the edge, the invitation. Same rules as rig/clips-move.ts.
// Front view: L is screen left, R screen right, never mirrored. Three quarter: L near, R far. Side: R near, L far.
import { cycle, ease, keyed, keys, mix, reach, register, registerChains, wave } from "../rig";
import type { Clip, Cue, Key, Pose, PosePatch, Prop } from "../rig";

const sfx = (name: string, volume?: number): Cue => ({ type: "sfx", name, volume });
const fx = (name: string): Cue => ({ type: "fx", name });
const STEP: Cue = { type: "step" };
const Q = "threequarter" as const;
const near = (x: number, y: number, b?: 1 | -1) => reach(Q, "L", x, y, b);
const front = (h: "L" | "R", x: number, y: number, b?: 1 | -1) => reach("front", h, x, y, b);

/** hands on hips, elbows out */
const HIPL = near(-50, 208), HIPR = reach(Q, "R", 46, 208);

/** how `idle` starts, so every clip ends where it begins */
const REST: PosePatch = {
  hip: [0, 0], lean: 0, headTilt: 0, headTurn: 0, nod: 0, look: [0, 0], armL: [101, 90], armR: [82, 76], shrug: 0, squash: 1,
  footL: [-37.6, 0], footR: [37.6, 0], toeL: 0, toeR: 0, brow: 0, eyes: "normal", mouth: "smile", blush: false, sweat: false,
};
const REST_SIDE: PosePatch = { ...REST, armR: [94, 84], armL: [100, 104], footR: [2.2, 0], footL: [-11.5, 0], x: 0 };

// ---------------------------------------------------------------- glasses
const DOWN: PosePatch = { glassesTilt: 9, glassesOff: [3, 8] };
const glasses = keyed(
  [
    [0, { ...REST, glassesTilt: 0, glassesOff: [0, 0] }],
    // they slide down his nose; he looks over them
    [6, { ...DOWN, nod: 0.9, headTilt: 7, lean: 6, hip: [0, 10], look: [0.4, 1], mouth: "flat", brow: 3, armL: [112, 84] }],
    [10, { ...DOWN, hip: [0, 18], armL: [124, 70] }],
    [14, { ...DOWN, armL: near(-8, 50), nod: 0.8, hip: [0, 16] }],
    // push: he grows with it
    [16, { glassesTilt: 0, glassesOff: [0, -4], armL: near(0, 24), nod: -0.8, headTilt: -8, lean: -7, hip: [-8, -5], squash: 1.04, shrug: 10, eyes: "closed", toeL: 0, armR: HIPR }, "out"],
    [22, { glassesOff: [0, 0], armL: near(-2, 26), squash: 1, shrug: 4 }],
    // and he knows it looked good
    [28, { armL: near(-2, 26), nod: -0.5, eyes: "closed", mouth: "smile" }],
    [32, { armL: HIPL, eyes: "squint", mouth: "grin", brow: 4, look: [-0.4, 0], headTurn: -0.4, headTilt: -10, hip: [-12, 0], armR: HIPR }, "back"],
    [44, { armL: HIPL, armR: HIPR, headTilt: -8, headTurn: -0.4, hip: [-12, 0], lean: -6, nod: -0.4, brow: 4, look: [-0.4, 0] }],
    [52, REST],
  ],
  { view: Q, cut: 46, key: 18, cues: [[16, sfx("glasses")]] },
);

// ---------------------------------------------------------------- wave
const waveClip = keyed(
  [
    [0, { ...REST, armL: [100, 95], armR: [80, 85] }],
    // down and in
    [4, { hip: [-6, 40], squash: 0.95, lean: -5, headTilt: -6, armR: [70, 140], armL: [112, 70], nod: 0.4 }, "out"],
    // up on his toes, all of him goes with the arm
    [9, { hip: [14, -8], squash: 1.07, lean: 9, headTilt: 9, armR: [-54, -70], armL: [128, 108], nod: -0.4, eyes: "happy", mouth: "grin", shrug: 8, footL: [-44, 14], toeL: 18 }, "back"],
    [14, { hip: [16, 4], squash: 1, shrug: 2, footL: [-46, 0], toeL: 12 }],
    [20, { hip: [4, 8], lean: 2, headTilt: 3 }],
    [26, { hip: [16, 3], lean: 9, headTilt: 9 }],
    [32, { hip: [4, 8], lean: 2, headTilt: 3 }],
    [38, { hip: [14, 2], lean: 8, headTilt: 8, armR: [-54, -68], armL: [126, 104], eyes: "happy", nod: 0 }],
    [46, { ...REST, hip: [0, 6], armR: [62, 40], armL: [104, 96] }],
    [50, { hip: [0, 0], armL: [100, 95], armR: [80, 85] }],
  ],
  { view: "front", cut: 42, key: 14, cues: [[4, sfx("voxYosh", 0.5)]] },
  (o, { f }) => {
    const a = ease("io", (f - 8) / 4) * ease("io", (42 - f) / 5);
    o.armR[1] += wave(f - 9, 12, 34 * a);
    o.armR[0] += wave(f - 9, 12, 8 * a, -0.15);
  },
);

// ---------------------------------------------------------------- intro: that name, up there
const UP: PosePatch = { armR: [-52, -60], armL: HIPL, lean: -10, hip: [10, -6], headTilt: -10, look: [0.7, -1], nod: -1 };
const intro = keyed(
  [
    [0, { ...REST }],
    [6, { hip: [-12, 46], lean: 14, headTilt: 4, squash: 0.95, armR: [104, 126], armL: [118, 66], look: [0.4, -0.7], mouth: "flat", brow: 3, toeL: 0, toeR: 0 }, "out"],
    // shoots up with the arm
    [10, { ...UP, armR: [-60, -66], squash: 1.09, hip: [12, -12], y: -14, toeL: 16, toeR: 16, mouth: "open", brow: -2 }, "in"],
    [13, { y: 0, squash: 0.98, hip: [10, 8], toeL: 0, toeR: 0 }],
    [16, { ...UP, squash: 1 }],
    // "that one."
    [20, { armR: [-46, -40], lean: -6 }],
    [24, { ...UP, armR: [-56, -66], mouth: "grin" }, "out"],
    // checks that the visitor is looking
    [32, { ...UP }],
    [37, { headTurn: -0.8, headTilt: 4, look: [-0.8, 0.1], nod: 0, eyes: "happy", hip: [4, 4], lean: -4, armR: [-52, -60] }],
    [46, { armR: [-48, -54], headTurn: -0.8, headTilt: 7, hip: [4, 2] }],
    // a thumb at his own chest: works here too
    [51, { hip: [0, 24], lean: 4, armR: [40, -30], headTilt: 0, armL: HIPL, eyes: "normal", look: [-0.5, 0], headTurn: -0.4 }],
    [55, { hip: [-4, -4], lean: -8, armL: near(4, 146), armR: [66, 60], nod: -0.4, headTilt: -5, mouth: "grin" }, "back"],
    [64, { armL: near(4, 142), lean: -8, armR: [66, 60], nod: -0.4, headTilt: -5 }],
    // apparently
    [68, { armL: [136, 190], armR: [36, -18], shrug: 18, lean: 0, hip: [0, 6], headTilt: 10, mouth: "flat", brow: -4, nod: 0, look: [-0.5, 0], headTurn: -0.4 }, "back"],
    [76, { armL: [136, 186], armR: [36, -14], shrug: 16, headTilt: 10, brow: -4 }],
    [84, REST],
  ],
  { view: Q, cut: 78, key: 26, cues: [[8, sfx("voxAha", 0.6)]] },
);

// ---------------------------------------------------------------- point
const OUT: PosePatch = { armR: [-6, -6], lean: 13, hip: [22, 14], footR: [70, 0], footL: [-46, 0], toeL: 14, armL: [146, 122], look: [1, -0.1], headTilt: -6 };
const pointKeys: Key[] = [
  [0, { ...REST }],
  // loads the arm across the body, weight back
  [5, { hip: [-22, 24], lean: -12, headTilt: 5, armR: [96, 190], armL: [116, 78], footR: [40, 10], toeR: -8, look: [0.8, 0], mouth: "flat", brow: 3, squash: 0.97 }, "out"],
  [8, { ...OUT, armR: [-14, -14], hip: [30, 20], lean: 18, squash: 1.02, toeR: 0, mouth: "open", brow: 0 }, "in"],
  [12, { ...OUT, squash: 1 }],
  [18, { ...OUT, mouth: "grin" }],
  // "see?" to the visitor, the arm stays
  [23, { headTurn: -0.8, look: [-0.8, 0], headTilt: 5, lean: 8, hip: [14, 10], armR: [-2, 6] }],
  [32, { headTurn: -0.8, look: [-0.8, 0], headTilt: 7, lean: 8, armR: [-2, 4] }],
  // and once more at the thing itself
  [35, { armR: [14, -30], hip: [10, 16] }],
  [38, { ...OUT, headTurn: 0.3 }, "out"],
  [46, { ...OUT, headTurn: 0.3 }],
  [55, REST],
];
const pointAt = (side: 0 | 1 | -1): Clip =>
  keyed(pointKeys, { view: Q, cut: 48, key: 14, cues: [[8, STEP]] }, (o, n) => {
    // left and right are the visitor's, whichever way he was facing
    if (side) o.flip = (side * n.facing) as 1 | -1;
  });

// ---------------------------------------------------------------- balance
/** the letters are narrow. Loops; one round is a whole little drama */
const balance = keyed(
  [
    [0, { hip: [0, 6], lean: 0, headTilt: 0, armL: [182, 186], armR: [-2, -6], footL: [-16, 0], footR: [18, 0], toeL: 0, toeR: 0, mouth: "flat", eyes: "normal", look: [0.3, 0.9], nod: 0.4, brow: -3, sweat: false }],
    [6, { hip: [12, 8], lean: 8, headTilt: -5 }],
    // over to the front
    [12, { hip: [24, 14], lean: 24, headTilt: -16, armL: [160, 138], armR: [-26, -52], footL: [-74, 46], toeL: 20, footR: [18, 0], toeR: 5, eyes: "wide", mouth: "o", brow: -6 }, "out"],
    [16, { hip: [20, 18], lean: 20, headTilt: -12, armL: [150, 120], armR: [-40, -70] }],
    [18, { footL: [-16, 0], toeL: 0, footR: [18, 0], toeR: 0 }],
    // over to the back, further
    [24, { hip: [-26, 10], lean: -26, headTilt: 18, armL: [214, 240], armR: [22, 44], footL: [-16, 0], toeL: 0, footR: [78, 74], toeR: -16, mouth: "wavy", sweat: true }],
    [28, { hip: [-22, 16], lean: -22, headTilt: 12, armL: [204, 236], armR: [10, 48], footR: [86, 62] }],
    // finds the middle on one leg, does not breathe
    [36, { hip: [-14, 2], lean: 3, headTilt: -3, armL: [184, 190], armR: [-4, -10], footR: [32, 50], toeR: 8, mouth: "flat", look: [0, 0] }, "back"],
    [46, { hip: [-14, 2], lean: 1, headTilt: 0, armL: [184, 188], armR: [-4, -8], footR: [32, 46], toeR: 8, eyes: "normal", footL: [-16, 0] }],
    [52, { footR: [18, 0], toeR: 0, hip: [0, 12], sweat: false, look: [0, 0], mouth: "grin", nod: 0, armL: [178, 170], armR: [2, 10] }],
    [58, { hip: [0, 4], headTilt: 5, look: [0, 0], nod: 0 }],
  ],
  { view: Q, dur: 66, loop: true, cut: 62, key: 12, cues: [[10, sfx("voxWhoa", 0.6)], [51, STEP]] },
  (o, { f }) => {
    // the arms never quite rest
    const s = wave(f, 11, 7);
    o.armL[1] += s;
    o.armR[1] += s;
  },
);

// ---------------------------------------------------------------- lookDown
const PEER: PosePatch = { lean: 40, hip: [-34, 24], headTilt: -8, armR: [152, 128], armL: [168, 146], footR: [30, 0], footL: [-18, 0], look: [1, 1], nod: 0.5 };
const lookDown = keyed(
  [
    [0, { ...REST_SIDE }],
    // one careful foot to the edge
    [5, { footR: [22, 16], toeR: 16, hip: [-8, 8], lean: -5, armR: [70, 40], armL: [120, 116], look: [1, 0.6], mouth: "flat" }],
    [9, { footR: [30, 0], toeR: 0, hip: [-4, 10], lean: 8 }],
    [16, { ...PEER }],
    [24, { ...PEER, lean: 45, headTilt: 0 }],
    // far. very far
    [27, { eyes: "wide", brow: -6, mouth: "o" }],
    [32, { ...PEER, lean: 45, headTilt: 0 }],
    // shoots back
    [35, { lean: -20, hip: [-34, 26], headTilt: 10, nod: 0, armR: [-10, -64], armL: [-28, -80], look: [1, 0.4], mouth: "wavy", sweat: true, toeR: -20, squash: 0.97 }, "out"],
    [40, { lean: -14, hip: [-28, 14], headTilt: 4, armR: [20, -50], armL: [6, -64], squash: 1 }],
    // gulp
    [43, { shrug: 18, nod: -0.7, mouth: "flat", hip: [-26, 8], eyes: "closed" }],
    [46, { shrug: -4, nod: 0.7, hip: [-26, 24], squash: 0.96 }, "in"],
    [49, { shrug: 0, nod: 0, squash: 1, eyes: "wide", hip: [-22, 10] }],
    [54, { lean: -8, hip: [-18, 6], armR: [60, 10], armL: [50, -6], headTilt: 0, toeR: 0 }],
    [62, REST_SIDE],
  ],
  { view: "side", cut: 56, key: 24, cues: [[9, STEP], [35, sfx("voxEh", 0.7)]] },
);

// ---------------------------------------------------------------- cautious: 28 frames, two steps of 90 units
const sneak = cycle(
  [
    [0, { footR: [45, 0], toeR: 24, footL: [-45, 0], toeL: 40, hip: [0, 26], lean: 24, headTilt: -14, armR: [66, -40], armL: [40, -62] }, "lin"],
    // the weight goes over, slowly
    [4, { footR: [19.3, 0], toeR: 18, footL: [-40, 34], toeL: 56, hip: [4, 38], lean: 28 }, "lin"],
    // knee high, everything hangs in the air
    [9, { footR: [-12.8, 0], toeR: 26, footL: [22, 78], toeL: 34, hip: [-4, 8], lean: 14, headTilt: -8, armR: [48, -62], armL: [60, -36] }, "lin"],
    [12, { footR: [-32, 0], footL: [50, 34], toeL: 26 }, "lin"],
  ],
  14,
);
const cautious: Clip = {
  dur: 28,
  loop: true,
  view: "side",
  stride: 180,
  key: 9,
  pose(o, { f }) {
    sneak(o, f);
    o.look[0] = f < 14 ? 1 : 0.2;
    o.look[1] = 0.7;
    o.mouth = "wavy";
    o.brow = -5;
  },
  cues: [[0, sfx("step", 0.25)], [14, sfx("step", 0.25)]],
};

// ---------------------------------------------------------------- runUp
const runUp = keyed(
  [
    [0, { ...REST_SIDE }],
    // measures the distance
    [4, { lean: 10, headTilt: -6, look: [1, 0], brow: 3, mouth: "flat", hip: [0, 8] }],
    // back, back
    [8, { x: -34, footR: [-26, 24], toeR: 10, footL: [22, 0], toeL: 0, lean: 8, hip: [0, 14], armR: [70, 20], armL: [112, 70] }, "lin"],
    [11, { x: -56, footR: [-48, 0], toeR: 0, footL: [44, 0], hip: [-4, 18] }, "lin"],
    [15, { x: -78, footR: [-26, 0], footL: [10, 26], toeL: 10, hip: [0, 10], armR: [118, 80], armL: [66, 10] }, "lin"],
    [18, { x: -92, footR: [36, 0], footL: [-52, 0], toeL: 26, hip: [-10, 30], lean: 12 }],
    // rocks into it twice
    [22, { x: -92, hip: [-34, 34], lean: 2, armR: [140, 90], armL: [40, -40], toeR: -16, headTilt: -2 }],
    [26, { hip: [4, 44], lean: 30, armR: [150, 80], armL: [30, -50], toeR: 0, headTilt: -20 }],
    [32, { x: -92, hip: [-52, 40], lean: -19, headTilt: 8, toeR: -24, footR: [36, 0], armR: [22, -54], armL: [158, 86], mouth: "wavy", brow: 6, squash: 0.95 }, "out"],
    [35, { hip: [-54, 46], lean: -21, squash: 0.94 }],
    // go. The last drawing is already falling forward
    [39, { x: -20, hip: [26, 34], lean: 30, headTilt: -16, toeR: 0, footR: [44, 0], footL: [-84, 0], toeL: 46, armR: [150, 84], armL: [32, -54], squash: 1.04, mouth: "open", mouthOpen: -0.6 }, "in"],
  ],
  { view: "side", dur: 40, cut: 39, key: 34, cues: [[11, STEP], [18, STEP], [30, sfx("prep")], [36, sfx("voxHup", 0.7)]] },
  (o, { f }) => {
    if (f > 35) o.props.push({ k: "dust", at: "world", v: (f - 36) / 6, x: -90, s: 0.9 });
  },
);

// ---------------------------------------------------------------- the invitation
const card = (at: "L" | "R", v = 0, rot = 0, s = 1.15): Prop => ({ k: "envelope", at, v, rot, s });
const envelope = keyed(
  [
    [0, { ...REST, armL: [100, 95], armR: [80, 85], props: [] }],
    // reaches behind his back, rummages
    [5, { hip: [-10, 18], lean: -9, headTilt: 9, headTurn: 0.6, look: [0.9, 0.7], armR: [46, 148], armL: [118, 80], mouth: "flat" }],
    [8, { armR: [38, 134], shrug: 8 }],
    [11, { armR: [48, 154], shrug: 0, eyes: "wide", mouth: "o", footL: [-37.6, 0], toeL: 0, props: [] }],
    // ta-da
    [16, { props: [card("R", 0, -14)], armR: [-44, -72], armL: [130, 112], hip: [14, -8], lean: 8, headTilt: 7, headTurn: 0.4, look: [0.7, -0.7], squash: 1.06, eyes: "normal", mouth: "grin", footL: [-46, 0], toeL: 14 }, "back"],
    [20, { props: [card("R", 0, 6)], squash: 1, hip: [14, 2] }],
    [26, { props: [card("R", 0, 0)], armR: [-40, -70], armL: [130, 112], lean: 8, hip: [14, 2] }],
    // into both hands
    [32, { props: [card("R", 0, 0)], armR: front("R", 32, 206), armL: front("L", -34, 200), hip: [0, 16], lean: 0, headTilt: 0, headTurn: 0, look: [0, 1], nod: 0.8, toeL: 0, footL: [-42, 0], footR: [42, 0], mouth: "flat" }],
    [36, { props: [card("R", 0, 0)], hip: [0, 24], shrug: 6 }],
    // open
    [40, { props: [card("R", 1, 0, 1.3)], armR: front("R", 32, 204), armL: front("L", -40, 194), hip: [0, -6], squash: 1.05, eyes: "wide", mouth: "open", nod: 0.3, brow: -4, shrug: 0 }, "back"],
    [46, { props: [card("R", 1, 0, 1.25)], squash: 1, hip: [0, 2] }],
    // for you
    [51, { props: [card("R", 1, -6, 1.45)], armR: front("R", 34, 206), armL: front("L", -46, 186), eyes: "happy", mouth: "grin", hip: [6, 12], lean: 5, headTilt: 8, look: [0, 0], nod: 0, brow: 0 }],
    [64, { props: [card("R", 1, 5, 1.45)], armR: front("R", 34, 210), armL: front("L", -46, 182), hip: [-6, 10], lean: -4, headTilt: -7 }],
    // and safely away again
    [69, { props: [card("R", 0, 0)], armR: front("R", 40, 204), armL: [110, 60], hip: [0, 10], lean: 0, headTilt: 0, eyes: "normal", mouth: "smile" }],
    [74, { props: [], armR: [46, 148], armL: [106, 90], hip: [-8, 10], lean: -7, headTilt: 5 }],
    [82, { ...REST, armL: [100, 95], armR: [80, 85] }],
  ],
  { view: "front", cut: 76, key: 54, cues: [[13, sfx("paper", 0.5)], [38, fx("envelope:open")]] },
);

/** where it goes: off the hand, up in an arc, smaller and smaller. The canvas ends 320 units from his middle */
const arc = keys([
  [22, { x: 178, y: -400, squash: 1, rot: -8 }],
  [25, { x: 226, y: -500, squash: 0.95, rot: -40 }, "lin"],
  [34, { x: 238, y: -560, squash: 0.85, rot: -16 }, "out"],
  [44, { x: 246, y: -596, squash: 0.62, rot: -34 }, "lin"],
  [56, { x: 186, y: -716, squash: 0.18, rot: -16 }, "lin"],
]);
const at = {} as Pose;
const throwClip = keyed(
  [
    [0, { ...REST_SIDE, props: [] }],
    [4, { armR: [120, 160], lean: 6, hip: [-4, 14], headTilt: 8, look: [-1, 0.6], props: [] }],
    // out of the back pocket, one look at it
    [8, { props: [card("R", 0, -6, 1)], armR: [40, -36], armL: [96, 40], lean: -2, hip: [0, 4], headTilt: 4, look: [1, 0.2], mouth: "grin" }, "out"],
    [11, { armR: [40, -36], armL: [96, 40], footR: [2.2, 0], footL: [-11.5, 0], toeR: 0, toeL: 0 }],
    // winds up like a pitcher: long line from the hand behind him to the front foot
    [17, { props: [card("R", 0, -50, 1)], armR: [196, 222], armL: [-14, -20], lean: -26, hip: [-36, 34], headTilt: 14, footR: [54, 30], toeR: -20, footL: [-34, 0], brow: 5, mouth: "flat" }],
    [20, { props: [card("R", 0, -60, 1)], armR: [190, 210], lean: -29, hip: [-40, 40] }],
    [22, { props: [], armR: [-52, -44], armL: [120, 96], lean: 14, hip: [22, 22], footR: [78, 0], toeR: 0, toeL: 34, headTilt: -14, look: [1, -1], mouth: "open" }, "in"],
    // follow through, right down to the shin
    [26, { armR: [58, 72], armL: [178, 206], lean: 30, hip: [24, 34], footL: [-40, 30], toeL: 56, headTilt: -32 }, "out"],
    // watches it go
    [33, { armR: [70, 60], armL: [104, 90], lean: 4, hip: [16, 8], footL: [-20, 0], toeL: 0, footR: [40, 0], headTilt: -20, brow: 0, mouth: "smile" }],
    // bye
    [38, { armR: [-38, -62], lean: -8, hip: [8, 0], headTilt: -16, eyes: "happy" }, "back"],
    [50, { armR: [-38, -62], lean: -10, hip: [6, 0], headTilt: -20, look: [1, -1], footR: [40, 0], footL: [-20, 0], armL: [104, 90] }],
    [53, { hip: [4, 26], armR: [50, 0], lean: 6, headTilt: -4, eyes: "happy", mouth: "grin" }],
    // yes
    [56, { hip: [4, -6], armR: [34, -92], squash: 1.05, lean: -8, armL: [110, 60] }, "back"],
    [62, { hip: [4, 0], armR: [40, -86], squash: 1, lean: -6, armL: [110, 60], headTilt: 0 }],
    [70, REST_SIDE],
  ],
  { view: "side", cut: 64, key: 19, cues: [[7, sfx("paper", 0.5)], [21, fx("envelope:throw")], [22, STEP]] },
  (o, { f }) => {
    if (f > 36 && f < 50) o.armR[1] += wave(f - 37, 8, 26);
    if (f < 22 || f > 56) return;
    arc(at, f);
    o.props.push({ k: "flying", at: "world", x: at.x, y: at.y, s: at.squash, rot: at.rot, v: (f / 8) % 1 });
  },
);

// ---------------------------------------------------------------- planned
const planned = keyed(
  [
    [0, { ...REST, glassesTilt: 7, glassesOff: [2, 4], hip: [0, 10], lean: 4, blush: true, eyes: "wide", mouth: "flat", brow: -4 }],
    // did anyone see that
    [4, { headTurn: 0.9, look: [1, 0], headTilt: 4, shrug: 8 }, "out"],
    [9, { headTurn: 0.9, look: [1, 0], headTilt: 4 }],
    [12, { headTurn: -0.8, look: [-1, 0], headTilt: -4 }, "out"],
    [16, { headTurn: -0.8, look: [-1, 0], shrug: 6, glassesTilt: 7, glassesOff: [2, 4], armL: [101, 90], armR: [82, 76], nod: 0, lean: 2 }],
    // dust off: chest, chest, knee
    [19, { headTurn: 0, look: [0.3, 1], nod: 0.7, headTilt: 5, shrug: 0, armL: near(28, 128), armR: [70, 60], eyes: "normal", brow: 2 }],
    [22, { armL: near(-34, 176), lean: 6 }, "in"],
    [25, { armL: near(28, 136) }],
    [28, { armL: near(-34, 188), lean: 8, hip: [0, 14] }, "in"],
    [32, { lean: 34, hip: [-18, 40], armL: [66, 74], armR: [96, 84], headTilt: -4, nod: 0.6 }],
    [35, { armL: [104, 118], hip: [-18, 36] }, "in"],
    [38, { armL: [66, 78], lean: 32, hip: [-14, 34] }],
    // glasses, one crisp push
    [43, { armL: near(-8, 48), lean: 2, hip: [0, 10], nod: 0.5, headTilt: 3, glassesTilt: 7, glassesOff: [2, 4], look: [0, 0], armR: [82, 76] }],
    [45, { armL: near(0, 25), glassesTilt: 0, glassesOff: [0, -3], nod: -0.6, lean: -6, hip: [0, -4], eyes: "closed", mouth: "smile" }, "out"],
    [49, { armL: near(-2, 27), glassesOff: [0, 0], blush: false, footR: [37.6, 0], footL: [-37.6, 0], toeR: 0 }],
    // hands on hips, ankles crossed, chin up. All according to plan
    [54, { armL: HIPL, armR: HIPR, lean: -11, hip: [-16, 0], headTilt: -9, nod: -0.9, footR: [-6, 6], toeR: 14, footL: [-40, 0], brow: 3, eyes: "closed", mouth: "grin" }, "back"],
    // one look to see if it worked
    [66, { eyes: "squint", look: [-0.9, 0.2], headTurn: -0.4, nod: -0.7, mouth: "flat" }],
    [70, { headTurn: -0.4, nod: -0.7 }],
    [74, { eyes: "closed", mouth: "smile", headTurn: 0.2, nod: -0.9, armL: HIPL, armR: HIPR, lean: -11, hip: [-16, 0], headTilt: -9, footR: [-6, 6], toeR: 14, footL: [-40, 0], brow: 3 }],
    [82, REST],
  ],
  { view: Q, cut: 76, key: 58, cues: [[45, sfx("glasses", 0.8)], [56, sfx("voxHmm", 0.5)]] },
  (o, { f }) => {
    for (const s of [21, 27, 34]) {
      const v = (f - s) / 9;
      if (v >= 0 && v < 1) o.props.push({ k: "dust", at: "world", v, x: s > 30 ? 0 : -46, y: s > 30 ? -90 : -190 - 40 * (s < 24 ? 1 : 0), s: 0.62 });
    }
  },
);

register({
  glasses, wave: waveClip, intro, point: pointAt(0), pointL: pointAt(-1), pointR: pointAt(1), balance, lookDown, cautious, runUp,
  envelope, throw: throwClip, planned,
});

// ---------------------------------------------------------------- the numbered scenes
const air = (vy: number, hold: number, vx = 0) => ({ clip: "air", vy, vx, hold });
const JUMP = (vx: number) => [air(-4, 0.2, vx), air(0, 0.14, vx), air(4, 0.24, vx)];
const land = (power: number, hold?: number) => ({ clip: "land", hold, opts: { power } });
const IDLE = { clip: "idle", hold: 0.8 };
if (process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_LAB === "1") // inline, so the build can drop it
  registerChains({
  a01: { title: "hero drop", steps: [air(3, 0.25), air(6, 0.35), land(1, 0.4), { clip: "recover" }, IDLE] },
  a02: { title: "adjust glasses", steps: [{ clip: "glasses" }, IDLE] },
  a03: { title: "friendly wave", steps: [{ clip: "wave" }, IDLE] },
  a04: { title: "introduction", steps: [{ clip: "intro" }, IDLE] },
  a05: { title: "letter balance", steps: [{ clip: "walk", vx: 0.6, hold: 0.8 }, { clip: "balance", hold: 5.4 }, IDLE] },
  a06: { title: "look down", steps: [{ clip: "lookDown" }, IDLE] },
  a07: { title: "cautious step", steps: [{ clip: "lookDown" }, { clip: "cautious", vx: 0.29, hold: 3.5 }, IDLE] },
  a08: { title: "running start", steps: [{ clip: "runUp" }, { clip: "run", vx: 1.7, hold: 1.2 }, { clip: "brake" }, IDLE] },
  a09: { title: "hero to Menaut jump", steps: [{ clip: "runUp" }, { clip: "run", vx: 1.7, hold: 0.5 }, { clip: "anticipate", hold: 0.17 }, ...JUMP(1.4), air(6, 0.3, 1), land(0.4), IDLE] },
  a10: { title: "Menaut landing", steps: [air(6, 0.35, 0.8), land(0.7, 0.45), { clip: "recover" }, IDLE] },
  a11: { title: "invitation presentation", steps: [{ clip: "envelope" }, { clip: "point" }, IDLE] },
  a12: { title: "envelope throw", steps: [{ clip: "throw" }, IDLE] },
  a13: { title: "project pointing (left and right)", steps: [{ clip: "pointL" }, { clip: "pointR" }, IDLE] },
  a14: { title: "edge slip", steps: [{ clip: "cautious", vx: 0.29, hold: 1.1 }, { clip: "slip" }, air(5, 0.35, 0.4), land(0.8, 0.45), { clip: "recover" }, IDLE] },
  a15: { title: "panic freefall", steps: [{ clip: "slip" }, { clip: "panic", vy: 7, hold: 2 }, land(1), IDLE] },
  a16: { title: "accidental Kaigo landing", steps: [{ clip: "panic", vy: 7, hold: 1.2 }, { clip: "splat" }, { clip: "getUp" }, { clip: "planned" }, IDLE] },
});
