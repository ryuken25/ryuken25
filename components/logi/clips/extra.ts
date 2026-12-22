// The extras: light and dark, friends, surprises, and small reactions. Frames at 24 a second, bodies on twos.
// Three quarter view: R is the far arm (drawn behind him), L the near one. Front: both are in front of the face.
import { ease, keyed, reach, register, registerChains, wave } from "../rig";
import type { Clip, Cue, PosePatch, Prop } from "../rig";

const sfx = (name: string, volume?: number): Cue => ({ type: "sfx", name, volume });
const STEP: Cue = { type: "step" };
const prop = (k: Prop["k"], at: Prop["at"], v = 0, x = 0, y = 0, s = 1, rot = 0): Prop => ({ k, at, v, x, y, s, rot });

const FEET: PosePatch = { footL: [-37.6, 0], footR: [37.6, 0], toeL: 0, toeR: 0 };
/** where idle picks up */
const STAND: PosePatch = {
  ...FEET, hip: [0, 0], lean: 0, headTilt: 0, headTurn: 0, nod: 0, look: [0, 0], brow: 0, shrug: 0, squash: 1, y: 0,
  armL: [101, 90], armR: [82, 76], eyes: "normal", mouth: "smile", blush: false, sweat: false,
};
const STAND_SIDE: PosePatch = { ...STAND, footL: [-11.5, 0], footR: [2.2, 0], armL: [100, 104], armR: [94, 84] };

// ---------------------------------------------------------------- night
const LIT = [prop("torch", "R", 1)];
const flashKeys = keyed(
  [
    [0, STAND],
    // it got dark: small, shoulders up, feeling for the torch in his back pocket
    [6, { hip: [-6, 34], lean: 8, shrug: 14, headTilt: -5, headTurn: -0.5, look: [-1, -0.2], eyes: "wide", mouth: "wavy", brow: -5, armL: [70, -40], armR: [112, 130] }, "out"],
    [12, { armR: [112, 130], props: [] }],
    [16, { armR: [30, -30], props: [prop("torch", "R", 0)], headTurn: 0.3, look: [0.4, 0.8], hip: [-2, 26], eyes: "squint", mouth: "flat" }, "out"],
    // click
    [20, { props: LIT, armR: [34, -22], nod: 0.3 }],
    [22, { eyes: "wide", look: [1, 0], nod: 0, mouth: "o", armR: [26, -40], hip: [-10, 38] }, "out"],
    [28, { flip: 1, armR: [30, -28], lean: 10, headTurn: 0.4, headTilt: 2, look: [1, -0.4], brow: -5, armL: [64, -46], hip: [4, 42], shrug: 14 }],
    [38, { armR: [62, 24], look: [1, 0.8], headTilt: 9, lean: 17, hip: [12, 58] }],
    [46, { armR: [62, 20], look: [1, 0.8] }],
    // something behind him?
    [50, { look: [-1, 0], headTurn: -0.8, headTilt: -4, lean: 5, armR: [66, 14], hip: [0, 50] }, "out"],
    [54, { flip: -1, headTurn: 0.4, look: [1, -0.2], armR: [40, -10], lean: 12, hip: [6, 34], mouth: "wavy" }, "out"],
    [64, { armR: [12, -44], look: [0.9, -1], headTilt: -8, lean: 2, hip: [-6, 24], mouth: "o" }],
    [74, { armR: [50, 10], look: [1, 0.3], headTilt: 4, lean: 14, hip: [8, 46] }],
    [82, { armR: [50, 10], look: [1, 0.3], headTurn: 0.4 }],
    [86, { look: [-1, 0], headTurn: -0.8, lean: 6, hip: [0, 50] }, "out"],
    [90, { flip: 1, armR: [30, -28], lean: 10, headTurn: 0.4, headTilt: 2, look: [1, -0.4], armL: [64, -46], hip: [4, 42], shrug: 14, brow: -5, mouth: "o", eyes: "wide" }, "out"],
    // nobody. Relief, click, away with it
    [100, { props: LIT, armR: [54, 20], hip: [0, 10], lean: -2, shrug: 0, headTurn: 0, look: [0, 0.4], brow: 0, eyes: "closed", mouth: "smile" }],
    [104, { props: [prop("torch", "R", 0)] }],
    [108, { armR: [112, 130], hip: [0, 14], headTilt: 0 }],
    [110, { props: [], eyes: "normal" }],
    [118, STAND],
  ],
  { view: "threequarter", key: 38, cues: [[4, sfx("voxEh", 0.4)], [20, sfx("pop", 0.5)], [50, STEP], [86, STEP], [104, sfx("pop", 0.35)]] },
  (o, { f }) => {
    // the beam and the knees shake a little
    if (f > 22 && f < 92) {
      o.armR[1] += wave(f, 5, 2.5);
      o.hip[0] += wave(f, 4, 1.2);
    }
  },
);
/** the same, but keeps sweeping until something else is played */
const flashlightHold: Clip = { ...flashKeys, dur: 90, loop: true, loopFrom: 28, cut: 28 };

// ---------------------------------------------------------------- day
const SHADE: PosePatch = {
  hip: [-10, 14], lean: -6, headTilt: -6, headTurn: 0.3, nod: 0.3, look: [0.5, 0], eyes: "squint", mouth: "wavy", brow: 4, shrug: 4,
  armL: [104, 92], armR: reach("front", "R", 34, -22),
};
const HIDE: PosePatch = {
  hip: [-26, 52], lean: -17, headTilt: -13, headTurn: -0.7, nod: 0.6, eyes: "closed", mouth: "wavy", brow: 6, shrug: 16,
  armL: reach("front", "L", 34, 14), armR: reach("front", "R", -34, 24), footR: [58, 0], toeR: -14,
};
const coverEyes = keyed(
  [
    [0, STAND],
    [2, { eyes: "wide", mouth: "o", look: [0.8, -1], squash: 1.05, headTilt: 5, brow: -6 }, "out"],
    [6, { ...HIDE, squash: 0.96 }, "out"],
    [10, { ...HIDE, squash: 1, hip: [-22, 46] }],
    // is it still there? One arm comes down. It is
    [22, HIDE],
    [27, { armR: reach("front", "R", 74, 10), eyes: "squint", headTurn: 0.1, headTilt: -5, lean: -10, look: [0.8, -0.6], hip: [-18, 32] }],
    [31, { armR: reach("front", "R", 74, 10), eyes: "squint" }],
    [34, { ...HIDE, hip: [-24, 44] }, "out"],
    [40, { ...HIDE, hip: [-22, 42] }],
    [48, { ...SHADE, ...FEET }],
  ],
  { view: "front", fade: 2, cut: 44, key: 12, cues: [[2, sfx("voxWah", 0.6)], [6, STEP], [34, sfx("voxOof", 0.4)]] },
  (o, { f }) => {
    if (f > 8 && f < 24) o.lean += wave(f, 5, 1.2);
  },
);
const cool = (y: number) => [prop("shades", "head", 0, 0, y)];
const COOL: PosePatch = {
  hip: [18, 6], lean: -9, headTilt: 9, headTurn: 0.35, nod: -0.5, mouth: "grin", brow: 0, eyes: "normal", shrug: 0,
  footL: [-62, 0], footR: [44, 0], toeR: -16, armL: [138, 34],
};
const shades = keyed(
  [
    [0, SHADE],
    // an idea: one finger up, and down they come
    [6, { hip: [0, 24], armL: [120, 70], armR: [50, 0], eyes: "squint", mouth: "smile", nod: 0.4, headTurn: 0, headTilt: 0, lean: 2, props: [] }],
    [10, { hip: [4, -4], armR: [-52, -86], nod: -0.5, look: [0.2, -1], squash: 1.03, mouth: "grin", brow: -2, props: cool(-330), ...FEET }, "out"],
    [20, { props: cool(-46), armR: [-52, -86], look: [0, -0.8] }],
    [22, { props: cool(0), nod: 0.7, hip: [4, 16], squash: 0.98, look: [0, 0] }, "in"],
    [23, { armR: [-40, -86] }],
    // settles them with two fingers
    [27, { armR: reach("front", "R", 52, 26), nod: 0.2, hip: [6, 8], armL: [110, 90], props: cool(4) }],
    [30, { props: cool(-2), nod: -0.4 }, "out"],
    // and there it is
    [36, { ...COOL, squash: 1, armR: [40, -52] }, "out"],
    [58, { ...COOL, hip: [22, 9], lean: -11, armR: [38, -56] }],
    [59, { props: cool(-2) }],
    // flicks them back where they came from
    [62, { armR: reach("front", "R", 54, 22), nod: 0.3, hip: [8, 14], lean: 0, headTilt: 0 }],
    [65, { armR: [-50, -84], props: cool(-330), nod: -0.4 }, "in"],
    [66, { props: [] }],
    [74, { ...STAND, headTurn: 0 }],
  ],
  { view: "front", cut: 58, key: 44, cues: [[10, sfx("voxAha", 0.5)], [22, sfx("glasses")], [36, STEP], [62, sfx("glasses", 0.5)]] },
  (o, { f }) => {
    // nods along to a song only he hears
    if (f > 38 && f < 58) o.nod += Math.max(0, wave(f - 38, 10, 0.7));
  },
);

// ---------------------------------------------------------------- friends
/** loops: keeps going until she answers */
const waveTirta = keyed(
  [
    [0, STAND],
    [4, { look: [1, -0.2], headTurn: 0.6, headTilt: 5, eyes: "wide", mouth: "o", hip: [5, 2], lean: 4 }, "out"],
    [8, { headTurn: 0.6, mouth: "open", eyes: "wide" }],
    // gathers himself
    [12, { hip: [-4, 62], lean: 16, armL: [150, 170], armR: [110, 130], squash: 0.95, eyes: "happy", mouth: "grin", headTilt: -8, y: 0, toeL: 0, toeR: 0 }, "out"],
    [16, { y: -46, hip: [0, -4], lean: 3, squash: 1.08, armL: [238, 258], armR: [-54, -76], toeL: 24, toeR: 24, headTilt: 2 }, "out"],
    [20, { y: 0, hip: [0, -16], squash: 0.98, headTurn: 0.4, blush: true, toeL: 14, toeR: 14, footL: [-34, 9], footR: [34, 9], look: [0.8, 0] }, "in"],
    [22, { squash: 1 }],
    [70, { hip: [0, -16] }],
  ],
  { view: "threequarter", dur: 70, cut: 22, key: 26, cues: [[2, sfx("voxAha", 0.5)], [20, STEP], [46, STEP]] },
  (o, { f }) => {
    const g = f - 22, k = ease("io", g / 4);
    if (g < 0) return;
    const s = wave(g, 12), b = wave(g, 24), hop = Math.max(0, wave(g, 48, 1, -0.25) - 0.72) / 0.28;
    // both arms cross and open over his head, the whole body leans with them
    o.armL[0] = 238 + 12 * s * k;
    o.armL[1] = 258 + 30 * s * k;
    o.armR[0] = -54 - 12 * s * k;
    o.armR[1] = -76 - 30 * s * k;
    o.hip[0] += b * 11 * k;
    o.lean += b * 6 * k;
    o.headTilt -= b * 6 * k;
    o.y -= hop * 26;
    o.mouth = "grin";
  },
);
waveTirta.loop = true;
waveTirta.loopFrom = 22;

const benReact = keyed(
  [
    [0, STAND_SIDE],
    [4, { headTilt: 14, look: [1, 1], eyes: "wide", mouth: "o", lean: 5, hip: [2, 5] }, "out"],
    [8, { headTilt: 15, eyes: "wide" }],
    // a cat! Hands to the chest, up on his toes
    [12, { hip: [-4, -8], lean: -9, headTilt: 9, toeL: 26, toeR: 26, armR: [62, -72], armL: [56, -66], eyes: "happy", mouth: "open", blush: true, shrug: 16, brow: -4 }, "out"],
    [17, { hip: [-4, -8], toeL: 26, toeR: 26, armR: [62, -72], armL: [56, -66], shrug: 16 }],
    // down to the cat's height, slowly, one hand out
    [25, { hip: [-40, 122], lean: 34, headTilt: -20, footR: [40, 0], footL: [-34, 0], toeR: 0, toeL: 30, armR: [40, 20], armL: [70, 96], mouth: "smile", shrug: 0, eyes: "normal", look: [1, 0.6], legR: [30, 110] }],
    [30, { armR: [-2, -18], lean: 36, hip: [-34, 116], headTilt: -22 }],
    [34, { eyes: "happy", mouth: "grin" }],
    [52, { armR: [2, -14], lean: 38, hip: [-32, 118], headTilt: -18, toeL: 30, footR: [40, 0], footL: [-34, 0], armL: [70, 96] }],
    [60, { hip: [-8, 34], lean: 22, armR: [80, 60], armL: [96, 90], toeL: 12, headTilt: -4 }],
    [64, { hip: [0, -4], lean: -5, headTilt: 5, armR: [104, 92], eyes: "normal", mouth: "grin", toeL: 0, blush: true }],
    [70, STAND_SIDE],
  ],
  { view: "side", cut: 60, key: 40, cues: [[4, sfx("voxEh", 0.4)], [12, sfx("voxAha", 0.6)], [25, STEP]] },
  (o, { f }) => {
    // "come here": the hand scratches the air
    if (f > 31 && f < 54) {
      const k = Math.min(1, (f - 31) / 3, (54 - f) / 3);
      o.armR[1] += wave(f, 8, 20 * k);
      o.headTilt += wave(f, 16, 5 * k);
    }
  },
);

// ---------------------------------------------------------------- feelings
const embarrassed = keyed(
  [
    [0, STAND],
    [4, { look: [0.3, 0.6], eyes: "wide", mouth: "flat", shrug: 12, hip: [0, 10], headTilt: 0 }, "out"],
    // the hand goes up behind the hair, the rest of him turns away
    [10, { armR: [-38, -148], armL: [112, 62], headTurn: -0.6, headTilt: -13, nod: 0.5, look: [-1, 0.5], eyes: "closed", mouth: "grin", blush: true, sweat: true, hip: [-16, 14], lean: -9, brow: -5, shrug: 12 }],
    [22, { headTurn: -0.6, eyes: "normal", look: [-1, 0.5], mouth: "wavy", hip: [-16, 14] }],
    [30, { headTurn: 0.2, look: [0.4, 0], headTilt: -8, nod: 0.2, hip: [-14, 10] }],
    [36, { armR: [-38, -148], armL: [112, 62], blush: true, eyes: "happy", mouth: "grin", lean: -7, headTurn: 0.2, headTilt: -10, shrug: 12 }],
    [44, { armR: [-38, -148], eyes: "happy", hip: [-14, 10], lean: -7, headTilt: -10, armL: [112, 62] }],
    [54, STAND],
  ],
  { view: "threequarter", cut: 44, key: 16, cues: [[8, sfx("voxHmm", 0.6)]] },
  (o, { f }) => {
    const k = Math.min(ease("io", (f - 9) / 3), ease("io", (46 - f) / 3));
    if (k <= 0) return;
    const s = wave(f, 6, k);
    o.armR[0] += s * 7;
    o.armR[1] -= s * 9;
    o.headTilt += s * 1.6;
    // one toe draws on the floor
    o.footR[0] = 52 + wave(f, 18, 9 * k);
    o.footR[1] = 10 * k;
    o.toeR = 22 * k;
  },
);

const FISTS: PosePatch = { armL: [236, 262], armR: [-56, -82] };
const celebrate = keyed(
  [
    [0, STAND],
    // winds up with both fists low
    [6, { hip: [0, 96], lean: 0, squash: 0.94, armL: [146, 96], armR: [34, 84], nod: 0.7, eyes: "closed", mouth: "flat", brow: 5, shrug: 8, footL: [-46, 0], footR: [46, 0] }, "out"],
    [8, { hip: [0, 100], y: 0, ikL: 1, ikR: 1 }],
    [10, { hip: [0, -6], y: -30, squash: 1.14, ...FISTS, nod: -0.6, eyes: "happy", mouth: "open", brow: -2, shrug: 14, toeL: 40, toeR: 40, ikL: 0, ikR: 0, legL: [98, 98], legR: [82, 82] }, "in"],
    [15, { y: -128, squash: 1, legL: [128, 60], legR: [50, 118], armL: [226, 268], armR: [-46, -88], hip: [0, 0] }, "out"],
    [18, { y: -122, legL: [130, 56], legR: [48, 122] }],
    [22, { y: -6, squash: 1.08, ikL: 0.2, ikR: 0.2, legL: [100, 92], legR: [80, 88], armL: [246, 270], armR: [-66, -90], toeL: 16, toeR: 16 }, "in"],
    [24, { y: 0, ikL: 1, ikR: 1, hip: [0, 66], squash: 0.88, nod: 0.6, armL: [200, 262], armR: [-20, -82], toeL: 0, toeR: 0, shrug: 4, eyes: "closed" }, "out"],
    // one more for the audience
    [30, { hip: [6, -5], squash: 1.03, nod: -0.5, headTilt: 7, armR: [-66, -88], armL: [142, 40], eyes: "happy", mouth: "grin", lean: 5 }],
    [33, { armR: [-24, -96], hip: [4, 10], squash: 0.99 }],
    [36, { armR: [-68, -88], hip: [6, -4], squash: 1.02 }, "out"],
    [44, { armR: [-68, -88], armL: [142, 40], hip: [6, 0], headTilt: 7, squash: 1, lean: 5 }],
    [54, STAND],
  ],
  { view: "front", cut: 44, key: 15, cues: [[2, sfx("prep", 0.4)], [9, sfx("voxYosh")], [10, sfx("celebrate")], [23, sfx("landSoft", 0.6)], [23, STEP]] },
  (o, { f }) => {
    if (f > 23 && f < 34) o.props.push(prop("puff", "world", (f - 23) / 11, 0, 0, 0.6));
  },
);

const sign = (s: number, rot: number) => [prop("sign", "R", 0, 0, 0, s, rot)];
const HOPE: PosePatch = {
  armR: [-8, -84], armL: reach("front", "L", 6, 132), hip: [-14, 12], lean: -3, headTilt: -10, headTurn: 0, nod: -0.4, look: [0.2, -0.3],
  eyes: "wide", mouth: "frown", brow: -12, blush: true, shrug: 8, footL: [-24, 0], footR: [24, 0], toeL: 0, toeR: 0,
};
const please = keyed(
  [
    [0, STAND],
    // hold on. Digs behind his back
    [6, { hip: [0, 26], lean: 5, headTilt: 9, armR: [122, 150], armL: [96, 60], look: [0.9, 0.8], eyes: "squint", mouth: "flat", brow: 3, squash: 0.98 }],
    [10, { armR: [112, 120], hip: [3, 34], props: [] }],
    [11, { props: sign(0.5, 60) }],
    [16, { ...HOPE, props: sign(1.5, -14), armR: [-20, -96], hip: [-6, -10], squash: 1.05 }, "out"],
    [19, { ...HOPE, props: sign(1.45, 7), squash: 0.97 }],
    [22, { ...HOPE, props: sign(1.45, 0), squash: 1 }],
    [60, { ...HOPE, props: sign(1.45, 0) }],
    // thank you
    [66, { eyes: "happy", mouth: "grin", nod: 0.5, hip: [0, 20], armR: [30, 0], headTilt: 0, brow: 0, props: sign(1.2, 30) }],
    [70, { armR: [118, 140], props: sign(0.4, 80) }, "in"],
    [71, { props: [] }],
    [80, STAND],
  ],
  { view: "front", cut: 60, key: 30, cues: [[6, sfx("paper", 0.6)], [15, sfx("pop", 0.5)], [36, STEP], [66, sfx("voxYosh", 0.4)]] },
  (o, { f }) => {
    if (f < 22 || f > 60) return;
    // pumps the sign, begs with the knees, and the lip starts to go
    const k = Math.min(1, (f - 22) / 4, (60 - f) / 4), s = wave(f - 22, 12, k);
    o.armR[1] += s * 5;
    o.armR[0] -= s * 7;
    o.hip[1] += s * 6;
    o.headTilt += wave(f - 22, 24, 4 * k);
    o.look[1] -= 0.3 * k;
    if (f > 40 && f % 8 < 4) o.mouth = "wavy";
    o.blink = false;
    o.props.push(prop("gleam", "head", 0, wave(f, 5, 0.8), o.nod * 7));
  },
);

const shrug = keyed(
  [
    [0, STAND],
    [4, { hip: [0, 22], shrug: -6, armL: [112, 116], armR: [68, 64], nod: 0.5, look: [0, 0.3], mouth: "flat", headTilt: -3 }, "out"],
    [9, { hip: [-6, 4], shrug: 30, armL: [128, 204], armR: [52, -24], headTilt: 15, nod: -0.2, brow: -6, eyes: "closed", mouth: "frown", lean: -3, look: [0.6, -0.5] }, "out"],
    [12, { shrug: 24, armL: [126, 194], armR: [54, -14], headTilt: 12, hip: [-6, 8] }],
    [16, { eyes: "normal" }],
    [28, { shrug: 25, armL: [127, 198], armR: [53, -18], headTilt: 14, hip: [-8, 8], lean: -3, brow: -6, mouth: "frown", look: [0.6, -0.5], nod: -0.2 }],
    // everything drops at once
    [32, { shrug: -5, armL: [108, 112], armR: [72, 68], hip: [0, 14], headTilt: 2, mouth: "smile", brow: 0 }, "in"],
    [40, STAND],
  ],
  { view: "front", cut: 28, key: 20, cues: [[8, sfx("voxHmm", 0.5)]] },
);

// ---------------------------------------------------------------- surprises
/** brings his own hand drawn screenshot to hide behind; its right edge is at x 65 */
const card = (s: number, fingers = 0) => [prop("card", "world", fingers, 65, 0, s)];
const BEHIND: PosePatch = { x: -46, hip: [0, 34], lean: 0, headTilt: 0, armL: [100, 90], armR: [125, 110], look: [1, 0], eyes: "wide", mouth: "flat", brow: -2 };
const peek = keyed(
  [
    [0, { ...STAND, x: 0, props: [] }],
    [2, { hip: [0, 30], props: card(0.3), eyes: "wide", mouth: "o", brow: -4 }],
    [6, { ...BEHIND, props: card(1.05) }, "out"],
    [8, { props: card(1) }],
    [13, { ...BEHIND, props: card(1, 0) }],
    [16, { props: card(1, 1) }],
    // the eyes, then nothing
    [18, { lean: 0, headTilt: 0, hip: [0, 34] }],
    [23, { lean: 40, headTilt: -34, hip: [-14, 38] }, "out"],
    [28, { look: [1, 0] }],
    [30, { look: [0.2, -0.5] }, "out"],
    [37, { lean: 41, headTilt: -33, hip: [-14, 38], look: [0.2, -0.5] }],
    [40, { lean: -2, headTilt: 0, hip: [-4, 40] }, "in"],
    [46, { lean: -2, headTilt: 0, hip: [-4, 40], armR: [125, 110], eyes: "wide", look: [0.5, 0] }],
    // well, hello
    [52, { lean: 50, headTilt: -30, hip: [18, 34], eyes: "happy", mouth: "grin", brow: 0, armR: [-22, -98], armL: [70, 40] }, "out"],
    [68, { lean: 47, headTilt: -26, hip: [18, 32], x: -46, armR: [-22, -98], armL: [70, 40], props: card(1, 1) }],
    [73, { lean: 8, headTilt: 2, hip: [4, 22], x: -24, armR: [60, 40], armL: [110, 100], props: card(1.04, 0) }],
    [78, { props: card(0.1), hip: [0, -3] }, "in"],
    [79, { props: [] }],
    [84, { ...STAND, x: 0 }],
  ],
  { view: "threequarter", cut: 73, key: 58, cues: [[2, sfx("paper", 0.5)], [23, sfx("voxHmm", 0.4)], [52, sfx("voxYosh", 0.4)], [73, STEP], [78, sfx("pop", 0.4)]] },
  (o, { f }) => {
    if (f > 54 && f < 68) o.armR[1] += wave(f - 54, 7, 24);
  },
);

const DUCK: PosePatch = {
  hip: [-4, 104], lean: 24, headTilt: 8, nod: 1, shrug: 22, armL: reach("threequarter", "L", 6, -62), armR: reach("threequarter", "R", 70, -58),
  footL: [-52, 0], footR: [48, 0], eyes: "closed", mouth: "wavy", brow: 7,
};
const duck = keyed(
  [
    [0, { ...STAND, look: [1, -0.6], eyes: "wide", mouth: "open", brow: -7, headTilt: -8, lean: -6 }],
    [2, { squash: 1.04, armL: [170, 200], armR: [10, -30], lean: -8 }, "out"],
    [5, { ...DUCK, squash: 0.86 }, "out"],
    [8, { ...DUCK, squash: 1 }],
    [18, DUCK],
    // comes back up to eye level only
    [24, { hip: [-4, 74], lean: 13, headTilt: -10, nod: -0.7, eyes: "wide", look: [-1, -1], headTurn: -0.7, mouth: "flat", brow: -5, armL: [120, 40], armR: [58, 120], shrug: 10 }],
    [30, { look: [-1, -1], headTurn: -0.7 }],
    [33, { look: [1, -1], headTurn: 0.6, hip: [-2, 60] }, "out"],
    [38, { look: [1, -1], headTurn: 0.6, hip: [-2, 56], lean: 11, headTilt: -8, nod: -0.7, eyes: "wide", mouth: "flat", shrug: 10, armL: [120, 40], armR: [58, 120] }],
    [44, { hip: [0, -4], lean: -5, headTilt: 5, eyes: "closed", mouth: "o", nod: 0, headTurn: 0, look: [0, 0], brow: 0 }],
    [52, STAND],
  ],
  { view: "threequarter", fade: 0, cut: 38, key: 10, cues: [[0, sfx("voxWah", 0.5)], [4, sfx("whoosh")], [44, sfx("sigh", 0.4)]] },
  (o, { f }) => {
    // his own post, special delivery
    if (f > 1 && f < 15) o.props.push(prop("lines", "world", 0.7, 400 - f * 50, -500, 0.7), prop("flying", "world", (f / 6) % 1, 390 - f * 50, -500 + Math.abs(f - 8) * 6, 1.1, -8));
    if (f > 6 && f < 18) o.hip[0] += wave(f, 4, 2);
  },
);

/** a finger from the sky just poked him */
const tapped = keyed(
  [
    [0, { ...STAND, squash: 0.93, hip: [0, 26], eyes: "wide", mouth: "o", brow: -6, shrug: 18 }],
    [3, { y: -62, squash: 1.1, hip: [0, 0], armL: [204, 232], armR: [-24, -52], eyes: "wide", mouth: "open", shrug: 20, ikL: 0, ikR: 0, legL: [122, 78], legR: [58, 102], toeL: 20, toeR: 20 }, "out"],
    [5, { y: -58 }],
    [8, { y: 0, squash: 0.88, hip: [0, 42], ikL: 1, ikR: 1, armL: [176, 172], armR: [4, 8], toeL: 0, toeR: 0, footL: [-50, 0], footR: [50, 0], shrug: 8 }, "in"],
    // looks left, then straight out at whoever did it
    [11, { squash: 1.02, hip: [0, 8], armL: [122, 78], armR: [58, 102], look: [-1, 0], headTurn: -0.8, mouth: "flat", nod: 0 }],
    [14, { look: [-1, 0], headTurn: -0.8, squash: 1 }],
    [17, { look: [0, 0], headTurn: 0, headTilt: 0, nod: 0.1, hip: [0, 4] }, "out"],
    [20, { eyes: "normal", brow: -2 }],
    [24, { headTilt: 11, hip: [8, 4], lean: 4, mouth: "smile", armL: [106, 88], armR: [70, 96], look: [0, 0] }],
    [32, { headTilt: 11, hip: [8, 4], lean: 4, brow: -2 }],
    [38, STAND],
  ],
  { view: "front", fade: 0, cut: 20, key: 3, cues: [[0, sfx("voxEh")], [8, sfx("landSoft", 0.4)], [8, STEP]] },
  (o, { f }) => {
    if (f < 9) o.props.push(prop("bang", "head", 0, 0, -176, ease("back", (f + 1) / 4) * 1.15));
    o.blink = (f >= 26 && f < 28) || (f >= 30 && f < 32);
  },
);

register({ flashlight: flashKeys, flashlightHold, coverEyes, shades, waveTirta, benReact, embarrassed, celebrate, please, peek, duck, tapped, shrug });

const idle = (hold = 0.8) => ({ clip: "idle", hold });
if (process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_LAB === "1") // inline, so the build can drop it
  registerChains({
  x01: { title: "sleep", steps: [idle(), { clip: "sit", hold: 2.5 }, { clip: "sleep", hold: 6 }] },
  x02: { title: "wake", steps: [{ clip: "sleep", hold: 4 }, { clip: "wake" }, idle()] },
  x03: { title: "run backward", steps: [idle(0.5), { clip: "runBack", hold: 2.5, vx: -1.2 }, idle()] },
  x04: { title: "brake", steps: [{ clip: "run", hold: 1.5, vx: 1.7 }, { clip: "brake" }, idle()] },
  x05: { title: "hang from edge", steps: [{ clip: "slip" }, { clip: "hang", hold: 7 }] },
  x06: { title: "pull up", steps: [{ clip: "hang", hold: 1.7 }, { clip: "pullUp" }, idle()] },
  x07: { title: "climb", steps: [{ clip: "climb", hold: 3, vy: -0.9 }, { clip: "pullUp" }, idle()] },
  x08: { title: "look at cursor (move the pointer)", steps: [idle(12)] },
  x09: { title: "peek from behind a screenshot", steps: [idle(0.5), { clip: "peek" }, idle()] },
  x10: { title: "duck", steps: [idle(0.5), { clip: "duck" }, idle()] },
  x11: { title: "flashlight", steps: [idle(0.5), { clip: "flashlight" }, idle()] },
  x12: { title: "cover eyes then sunglasses", steps: [idle(0.5), { clip: "coverEyes" }, { clip: "shades" }, idle()] },
  x13: { title: "wave to Tirta", steps: [idle(0.5), { clip: "waveTirta", hold: 4 }, idle()] },
  x14: { title: "react to Ben", steps: [idle(0.5), { clip: "benReact" }, idle()] },
  x15: { title: "embarrassed", steps: [{ clip: "tapped" }, { clip: "embarrassed" }, idle()] },
  x16: { title: "celebrate", steps: [idle(0.5), { clip: "celebrate" }, idle()] },
  x17: { title: "PLEASE. sign", steps: [idle(0.5), { clip: "please" }, idle()] },
  x18: { title: "dizzy", steps: [{ clip: "dizzy", hold: 3 }, { clip: "recover" }, idle()] },
  x19: { title: "tapped", steps: [idle(0.5), { clip: "tapped" }, idle()] },
  x20: { title: "shrug", steps: [idle(0.5), { clip: "shrug" }, idle()] },
});
