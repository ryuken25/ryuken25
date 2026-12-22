// Acting for the second half of the page: studying at Kaigo, eating at Warkop, scanning at Kodemeja, filming at
// Mellogang, finding himself in the timeline, a rest, the contact section and the way home.
// Frames at 24 a second, bodies on twos. Three quarter view: L is the near arm, R the far one, in front of him.
import type { Cue } from "../contract";
import { clamp, ease, keyed, orbit, reach, register, registerChains, wave } from "../rig";
import type { Clip, Key, Now, Pose, PosePatch, Prop, V2, View } from "../rig";

const sfx = (name: string, volume = 0.6): Cue => ({ type: "sfx", name, volume });
const fx = (name: string): Cue => ({ type: "fx", name });
const STEP: Cue = { type: "step" };
/** hand to a point, from the chest of that view */
const to = (v: View, h: "L" | "R") => (x: number, y: number, bend?: 1 | -1) => reach(v, h, x, y, bend);
const L = to("threequarter", "L"), R = to("threequarter", "R"), fL = to("front", "L"), fR = to("front", "R"), sL = to("side", "L"), sR = to("side", "R");
const hold = (k: Prop["k"], at: Prop["at"], v = 0, s = 1, rot = 0, x = 0, y = 0): Prop => ({ k, at, v, s, rot, x, y });
const within = (f: number, a: number, b: number) => f >= a && f < b;

/** keys, where a bare number is a held pose: everything stays put until then, only sinking in a little */
function act(list: (Key | number)[], clip: Parameters<typeof keyed>[1], extra?: (o: Pose, n: Now) => void): Clip {
  let at: PosePatch = {};
  return keyed(
    list.map((k) => {
      const held = typeof k === "number";
      const p = held ? { ...at } : k[1];
      if (held) {
        if (p.lean) p.lean *= 1.07;
        if (p.hip) p.hip = [p.hip[0], p.hip[1] + 2];
      }
      at = { ...at, ...p };
      return held ? [k, p] : k;
    }),
    clip,
    extra,
  );
}

const CALM: PosePatch = {
  hip: [0, 0], lean: 0, headTilt: 0, headTurn: 0, look: [0, 0], nod: 0, brow: 0, shrug: 0, squash: 1, x: 0, y: 0, rot: 0,
  eyes: "normal", mouth: "smile", blush: false, sweat: false, toeL: 0, toeR: 0,
};
const END_ARMS: PosePatch = { armL: [101, 90], armR: [82, 76] };
/** where idle picks him up */
const END: PosePatch = { ...CALM, ...END_ARMS, footL: [-37.6, 0], footR: [37.6, 0], props: [] };
const FRONT: PosePatch = { ...END, armL: [100, 95], armR: [80, 85] };
/** both feet stay where they are until the next key */
const PLANT: PosePatch = { y: 0, footL: [-37.6, 0], footR: [37.6, 0], toeL: 0, toeR: 0 };
const HIP: V2 = [132, 22]; // near hand on the hip

// ---------------------------------------------------------------- Kaigo
const SIT: PosePatch = { hip: [-30, 149], lean: 6, footR: [84, 0], footL: [66, 0], headTilt: 8, nod: 0.3, squash: 1 };
const BOOK = sL(100, 158), PEN = sR(84, 150);
const study = act(
  [
    [0, { hip: [0, 0], lean: 0, armR: [94, 84], armL: [100, 104], footR: [10, 0], footL: [-12, 0], headTilt: 0 }],
    [4, { hip: [-26, 44], lean: 28, headTilt: 8, armR: [128, 112], armL: [80, 60] }],
    [10, { ...SIT, hip: [-34, 154], lean: -6, squash: 0.94, headTilt: 14, armR: [112, 80], armL: [70, 40], footR: [60, 8], footL: [44, 4] }, "in"],
    // the notebook comes out and falls open on his knees
    [14, { ...SIT, armL: sL(50, 120), props: [hold("notebook", "L", 0, 0.7)] }],
    [18, { armL: sL(92, 118), headTilt: -2, props: [hold("notebook", "L", 0, 1, -14)] }, "out"],
    [20, { props: [hold("notebook", "L", 1, 1.05, 8), hold("pencil", "R", 0, 0.5)] }],
    [24, { armL: BOOK, armR: PEN, headTilt: 14, eyes: "squint", mouth: "flat", look: [0.6, 1], props: [hold("notebook", "L", 1, 1.15, 0), hold("pencil", "R", 0, 0.9)] }],
    44,
    // stuck: up goes the head, the pencil taps the chin
    [50, { armR: sR(44, 62), headTilt: -14, lean: -6, eyes: "normal", mouth: "o", look: [0.4, -1], brow: -2 }, "out"],
    64,
    // got it, faster
    [68, { armR: PEN, headTilt: 18, lean: 13, eyes: "squint", mouth: "grin", look: [0.6, 1], brow: 3 }, "out"],
    82,
    [84, { props: [hold("notebook", "L", 0, 1)], eyes: "happy" }],
    [88, { hip: [-30, 112], lean: 40, headTilt: -12, armR: [96, 60], armL: sL(20, 170), footR: [26, 0], footL: [2, 0], props: [] }],
    [94, { hip: [2, -5], lean: -6, headTilt: 5, squash: 1.03, armR: [112, 96], armL: [104, 90], eyes: "normal", mouth: "smile", props: [], look: [0, 0], brow: 0, nod: 0 }],
    [100, { hip: [0, 0], lean: 0, headTilt: 0, squash: 1, footR: [10, 0], footL: [-12, 0], armR: [94, 84], armL: [100, 100] }],
  ],
  { view: "side", key: 34, cues: [[10, sfx("landSoft", 0.35)], [20, fx("notebook")], [26, sfx("pencil", 0.5)], [70, sfx("pencil", 0.5)], [88, STEP]] },
  (o, { f }) => {
    const q = within(f, 26, 46) ? 6 : within(f, 68, 82) ? 4 : 0;
    if (q) {
      // the line runs across the page, then jumps back
      o.armR[1] += wave(f, q, 7);
      o.armR[0] -= ((f % 12) / 12) * 10 - 5;
      o.headTilt += wave(f, q * 2, 1.5);
    }
    if (within(f, 52, 64)) o.armR[1] += f % 6 < 2 ? 9 : 0;
  },
);

const SCRATCH: V2 = [222, 306];
const card = (rot: number, s = 1.1) => [hold("kanji", "R", 0, s, rot)];
const kanji = act(
  [
    [0, { ...END, armR: [96, 100] }],
    [3, { props: card(20, 0.7) }],
    [4, { hip: [-6, 14], lean: -4, look: [1, 0.4], armR: [60, 40], props: card(20, 0.8) }],
    [8, { hip: [4, 4], armR: R(150, 66), props: card(0), headTilt: -3 }, "back"],
    // nose to the paper
    [16, { hip: [16, 22], lean: 15, headTilt: 5, eyes: "squint", mouth: "flat", brow: 3, look: [1, 0.2], armL: [124, 116], armR: R(142, 74) }],
    24,
    // maybe from this side. or this side
    [28, { headTilt: 24, lean: 8, hip: [22, 14], props: card(18), armR: R(146, 70), eyes: "normal" }, "back"],
    36,
    [41, { headTilt: -22, lean: -4, hip: [-20, 14], props: card(-20), armR: R(150, 56) }, "back"],
    48,
    // no
    [52, { headTilt: -10, hip: [-8, 6], lean: -8, look: [0.3, -0.9], mouth: "wavy", brow: -5, armL: SCRATCH, armR: R(120, 150), props: [...card(4), hold("question", "head", 0, 0.2, 0, 30, -178)] }, "out"],
    [55, { props: [...card(4), hold("question", "head", 0, 1.35, 10, 30, -186)] }, "back"],
    72,
    [74, { props: card(8) }],
    [77, { hip: [0, 22], lean: 13, headTilt: 8, nod: 0.8, shrug: -8, look: [0, 0.6], mouth: "frown", armL: [106, 92], armR: [84, 78], props: card(14, 0.9) }],
    82,
    [83, { props: card(20, 0.6) }],
    [84, { props: [] }],
    [88, END],
  ],
  { view: "threequarter", key: 60, cues: [[16, sfx("voxHmm", 0.6)], [52, sfx("confused", 0.6)], [77, sfx("sigh", 0.3)]] },
  (o, { f }) => {
    if (within(f, 54, 72)) {
      o.armL[1] += wave(f, 4, 13);
      o.hair[0] += wave(f, 4, 4);
    }
  },
);

const UP: V2 = [-58, -84];
const bulb = (v: number, s: number, y = -196) => [hold("bulb", "head", v, s, 0, 4, y)];
const eureka = act(
  [
    [0, { ...END }],
    // chewing on it
    [5, { hip: [-6, 12], lean: 12, headTilt: 9, nod: 0.6, look: [0.2, 0.9], eyes: "squint", mouth: "flat", brow: 3, armL: L(6, 74), armR: [128, 164] }],
    15,
    // everything stops
    [17, { eyes: "wide", mouth: "o", brow: -6, nod: -0.1, headTilt: 0, look: [0, 0], lean: 4, armL: L(-30, 110) }, "out"],
    21,
    [25, { hip: [-8, 84], lean: 20, headTilt: -8, armL: [160, 176], armR: [118, 124], squash: 0.94, look: [0, -0.7], props: [], ...PLANT }],
    [29, { y: -62, hip: [0, -2], lean: -7, headTilt: -5, squash: 1.1, armR: UP, armL: [128, 62], eyes: "wide", mouth: "open", footL: [-30, 34], footR: [54, 52], toeL: 30, toeR: 20, props: bulb(0, 0.3, -160) }, "out"],
    [32, { y: -56, props: bulb(1, 1.45) }, "back"],
    [36, { y: 0, squash: 1.04, footL: [-46, 0], footR: [46, 0], toeL: 0, toeR: 0, hip: [0, 10] }, "in"],
    [38, { squash: 0.88, hip: [0, 46], lean: 3, armR: [-50, -76] }, "out"],
    [43, { squash: 1.02, hip: [0, -4], lean: -8, headTilt: -6, armR: UP, armL: HIP, eyes: "happy", mouth: "grin", brow: 0 }],
    [47, { squash: 1, hip: [0, 0] }],
    58,
    [62, { props: bulb(0, 0.2) }, "in"],
    [66, END],
  ],
  { view: "threequarter", key: 48, cues: [[25, sfx("prep", 0.4)], [31, fx("idea")], [32, sfx("voxAha", 0.8)], [36, STEP]] },
  (o, { f }) => {
    if (within(f, 43, 58)) {
      o.armR[1] += wave(f, 8, 7); // the finger insists
      const b = o.props[0];
      if (b) b.v = 0.8 + wave(f, 6, 0.2);
    }
  },
);

// ---------------------------------------------------------------- Warkop
const BELLY = L(24, 196);
const hungry = act(
  [
    [0, END],
    [5, { eyes: "wide", mouth: "flat", brow: -3, headTilt: 0 }, "hold"],
    // it growls: he folds over it
    [9, { hip: [-18, 44], lean: 27, headTilt: 12, nod: 1, look: [0, 1], armL: BELLY, armR: R(74, 216), mouth: "wavy", brow: -7, squash: 0.97 }, "out"],
    26,
    [31, { hip: [-4, 12], lean: 8, headTilt: -7, nod: 0, look: [-0.9, 0], headTurn: -0.5, blush: true, squash: 1, brow: -5 }],
    [36, { look: [-0.9, 0], headTurn: -0.5, armR: [84, 90] }],
    // something smells good over there
    [39, { eyes: "wide", mouth: "o", look: [1, -0.3], headTurn: 0.5, headTilt: -8, lean: 0, hip: [0, 4], blush: false }, "out"],
    [44, { eyes: "closed", mouth: "smile", brow: -2, nod: -0.8, headTilt: -14, lean: 10, hip: [16, 4], armL: BELLY, armR: [70, 50], ...PLANT }],
    [58, { lean: 29, hip: [54, 14], headTilt: -26, nod: -1, footL: [-50, 20], toeL: 34, armR: [-12, -36], mouth: "grin" }],
    [66, { lean: 32, hip: [58, 18], headTilt: -26, nod: -1, footL: [-52, 34], toeL: 40, armR: [-14, -40], eyes: "happy", blush: true, armL: BELLY }],
    [72, { lean: -4, hip: [-4, 12], headTilt: 4, nod: 0, footL: [-37.6, 0], toeL: 0, armR: [92, 90], armL: BELLY, look: [0, 0], headTurn: 0, eyes: "normal", mouth: "wavy", brow: -5 }],
    78,
    [86, END],
  ],
  { view: "threequarter", key: 16, cues: [[7, fx("growl")], [40, sfx("voxEh", 0.4)], [72, STEP]] },
  (o, { f }) => {
    if (within(f, 9, 25)) {
      const k = (25 - f) / 16;
      o.x += (f % 4 < 2 ? 7 : -7) * k;
      o.squash += (f % 4 < 2 ? 0.025 : -0.02) * k;
      o.armL[1] += wave(f, 8, 8);
    }
    // sniff, sniff, sniff
    if (within(f, 42, 60)) {
      const s = f % 6 < 2 ? 1 : 0;
      o.headTilt -= s * 7;
      o.shrug += s * 9;
    }
  },
);

const PLATE = fL(-46, 172), dish = (v: number, rot = 0, s = 1.15) => [hold("plate", "L", v, s, rot)];
const BITE = fR(12, 64), PICK = fR(-22, 142);
const eat = act(
  [
    [0, { ...FRONT, armL: [104, 110] }],
    [3, { props: dish(0, -10, 0.7) }],
    [4, { hip: [0, 14], armL: [150, 150], props: dish(0, -10, 0.8) }],
    [9, { hip: [0, -3], armL: fL(-60, 150), eyes: "wide", mouth: "open", look: [-0.6, 1], headTilt: -6, props: dish(0, 6) }, "back"],
    [14, { hip: [0, 0], armL: PLATE, armR: PICK, nod: 0.8, props: dish(0) }],
    // head meets hand
    [18, { armR: BITE, nod: 0.6, headTilt: -8, mouth: "open", lean: -4, eyes: "closed", props: dish(0.35) }, "out"],
    [20, { armR: BITE, mouth: "wavy", nod: 0.2 }],
    [26, { armR: fR(40, 130), headTilt: 5, lean: 0, nod: 0 }],
    [32, { armR: fR(40, 130), mouth: "flat", eyes: "normal", look: [0, 0] }],
    // oh. OH
    [35, { eyes: "wide", mouth: "o", hip: [0, 10], squash: 0.97, brow: -5, headTilt: 0 }, "hold"],
    [41, { squash: 1.07, hip: [0, -6], shrug: 14, eyes: "happy", mouth: "grin", blush: true, armR: fR(74, 60, 1), headTilt: 8, y: 0 }, "back"],
    [48, { squash: 1, shrug: 6, armR: fR(74, 60, 1), headTilt: -8, props: dish(0.35) }],
    [52, { armR: PICK, nod: 0.8, hip: [0, 6], headTilt: 0, armL: PLATE, shrug: 0 }],
    // forget manners: the plate goes to the face
    [56, { armR: fR(38, 92, 1), armL: fL(-32, 98, -1), nod: 0.3, props: dish(0.4, 14), lean: 0 }, "out"],
    [58, { eyes: "closed", mouth: "open" }],
    [68, { armR: fR(38, 86, 1), armL: fL(-32, 92, -1), nod: -0.7, lean: -6, hip: [0, 10], props: dish(1, 30) }],
    [71, { armL: fL(-32, 96, -1), nod: -0.7, props: dish(1, 24) }],
    [76, { armL: [206, 244], armR: [40, 164], nod: -0.3, lean: 6, hip: [10, -3], headTilt: 9, eyes: "happy", mouth: "grin", squash: 1.03, props: dish(1, -8) }, "back"],
    90,
    [93, { props: dish(1, 0, 0.6) }],
    [94, { props: [], armL: [140, 130] }, "in"],
    [98, FRONT],
  ],
  { view: "front", key: 80, cues: [[9, sfx("voxWah", 0.4)], [41, sfx("voxHmm", 0.6)], [76, sfx("voxYosh", 0.6)]] },
  (o, { f }) => {
    if (within(f, 20, 34)) {
      o.nod += wave(f, 6, 0.35); // chewing
      o.mouth = f % 6 < 2 ? "wavy" : "flat";
    }
    if (within(f, 41, 50)) o.hip[0] += wave(f, 8, 12);
    if (within(f, 57, 69)) o.nod += wave(f, 4, 0.25);
    if (within(f, 78, 90)) o.armR[1] += wave(f, 8, 10); // pats the belly
  },
);

// ---------------------------------------------------------------- Kodemeja
const cell = (v: number, rot = 0, s = 1.25) => [hold("phone", "R", v, s, rot)];
const scan = act(
  [
    [0, { ...END, armR: [98, 120] }],
    [3, { props: cell(0, 20, 0.7) }],
    [4, { hip: [-8, 16], lean: -5, look: [1, 0], armR: [100, 40], props: cell(0, 20, 0.9), headTilt: 4 }],
    // out at arm's length, front foot forward
    [10, { hip: [18, 16], lean: 11, footR: [66, 0], footL: [-44, 0], armR: R(182, 62), armL: HIP, props: cell(0, 6), eyes: "squint", mouth: "flat", brow: 3, headTilt: -5 }, "back"],
    [16, { props: cell(0.5) }, "hold"],
    // too close, too far, there
    [20, { hip: [0, 8], lean: -7, armR: R(148, 78), props: cell(0.5, -9), headTilt: 7 }],
    [28, { hip: [24, 24], lean: 14, armR: R(184, 54), props: cell(0.5), headTilt: -7 }],
    35,
    [36, { props: cell(1) }, "hold"],
    [38, { hip: [6, 6], lean: -8, armR: R(162, 30), eyes: "wide", mouth: "o", brow: -5, headTilt: 3, props: cell(1, -8, 1.45) }, "out"],
    [44, { armR: R(136, 100), hip: [0, 6], lean: 4, headTilt: 6, look: [0.8, 0.7], props: cell(1, 0, 1.3) }],
    [48, { eyes: "happy", mouth: "grin", brow: 0 }],
    60,
    [65, { armR: [100, 70], hip: [0, 10], props: cell(1, 10, 0.7) }],
    [66, { props: [] }],
    [70, END],
  ],
  { view: "threequarter", key: 32, cues: [[10, STEP], [36, fx("scan")], [38, sfx("voxHmm", 0.4)]] },
  (o, { f }) => {
    if (within(f, 48, 58)) o.nod += wave(f, 8, 0.6);
    if (within(f, 28, 36)) o.armR[1] += wave(f, 4, 1.5); // holding his breath, not quite still
  },
);

const ordered = act(
  [
    [0, { ...END, armR: [96, 90] }],
    [2, { props: cell(0.5, 0, 0.7) }],
    // did it go through?
    [5, { armR: R(118, 112), armL: L(-8, 128), hip: [-4, 16], lean: 11, headTilt: 7, look: [0.9, 0.8], mouth: "wavy", brow: -5, shrug: 9, props: cell(0.5, 0, 1.2) }],
    13,
    [14, { props: cell(1, 0, 1.35), eyes: "wide", mouth: "o" }, "hold"],
    [17, { hip: [-4, 14], lean: 6, shrug: 9 }],
    [21, { hip: [-6, 88], lean: 18, headTilt: -8, squash: 0.94, armR: [112, 60], armL: [156, 150], eyes: "closed", mouth: "grin", shrug: 0, look: [0, 0], brow: 2, ...PLANT }],
    [26, { y: -84, hip: [0, 0], lean: -6, squash: 1.1, headTilt: -8, armR: [-56, -78], armL: [232, 262], eyes: "happy", footL: [-50, 52], footR: [48, 26], toeL: 34, toeR: 24, props: cell(1, 8, 1.45) }, "out"],
    [28, { y: -80 }],
    [32, { y: 0, squash: 1.04, footL: [-52, 0], footR: [50, 0], toeL: 0, toeR: 0, hip: [0, 14] }, "in"],
    [34, { squash: 0.87, hip: [0, 50], lean: 12, armR: [6, -30], armL: [206, 262] }, "out"],
    // and the fist: yes. yes
    [38, { squash: 1.02, hip: [0, 0], lean: -7, armR: [22, -52], armL: [212, 282], headTilt: -4 }],
    [41, { hip: [-6, 34], lean: 15, armL: [140, 306], headTilt: 8, eyes: "closed" }, "in"],
    [45, { hip: [0, 2], lean: -5, armL: [204, 282], headTilt: -4 }],
    [48, { hip: [-6, 36], lean: 15, armL: [138, 308], headTilt: 8 }, "in"],
    [54, { hip: [0, 2], lean: -4, armL: [130, 318], eyes: "happy", headTilt: -5, props: cell(1, 0, 1.3), armR: R(132, 84) }],
    62,
    [65, { armR: [96, 70], props: cell(1, 10, 0.7) }],
    [66, { props: [] }],
    [70, END],
  ],
  { view: "threequarter", key: 26, cues: [[14, fx("ordered")], [21, sfx("prep", 0.4)], [25, sfx("voxYosh", 0.8)], [32, sfx("landSoft", 0.5)]] },
);

// ---------------------------------------------------------------- Mellogang
const slate = (v: number, rot = 0, s = 1.2) => [hold("clapper", "R", v, s, rot)];
const CALL = L(-24, 62);
const clapper = act(
  [
    [0, { ...END, armR: [98, 110] }],
    [3, { props: slate(0, 14, 0.7) }],
    [4, { hip: [-8, 18], lean: 8, armR: [96, 60], props: slate(0, 14, 0.8) }],
    [9, { hip: [-4, -3], lean: -9, armR: R(142, 134), props: slate(0.2, 0), armL: HIP, headTilt: -5, nod: -0.5, brow: 4 }, "back"],
    14,
    // hand to the mouth: okay, everybody
    [18, { hip: [8, 6], lean: 8, armL: CALL, headTilt: -9, eyes: "closed", mouth: "open", nod: -0.3 }, "out"],
    36,
    // open wide, wait for it
    [41, { hip: [-14, 12], lean: -13, eyes: "wide", mouth: "flat", headTilt: 5, armR: R(150, 98), armL: L(62, 34), props: slate(1.1, -6), look: [1, 0.2], brow: 4 }],
    46,
    [48, { hip: [8, 40], lean: 14, squash: 0.94, armL: L(80, 96), armR: R(150, 122), props: slate(0, 5), eyes: "closed", headTilt: 9, mouth: "wavy", shrug: 12 }, "in"],
    [52, { hip: [4, 24], lean: 7, squash: 1.02, props: slate(0.12, -3), shrug: 4, armL: L(58, 70) }],
    // action
    [58, { hip: [30, 32], lean: 14, squash: 1, armL: [-12, -20], armR: R(92, 206), props: slate(0, 14, 1.1), footR: [80, 0], footL: [-58, 0], toeL: 14, eyes: "normal", mouth: "open", headTilt: -8, brow: 5, shrug: 0, look: [1, 0] }, "back"],
    [68, { mouth: "grin" }],
    72,
    [76, { props: slate(0, 14, 0.7) }],
    [77, { props: [], hip: [4, 14], lean: 2, armL: [96, 80], armR: [90, 80], toeL: 0 }],
    [82, END],
  ],
  { view: "threequarter", key: 45, cues: [[48, fx("clap")], [58, STEP]] },
  (o, { f }) => {
    if (within(f, 18, 36)) {
      const s = f % 8 < 4 ? 1 : 0;
      o.mouthOpen = s ? 0.9 : -0.7;
      o.nod -= s * 0.35;
    }
  },
);

const cam = (y: number, rot = 0, v = 0, s = 1.25, x = 0) => [hold("camera", "body", v, s, rot, x, y)];
// elbows out, whether it is at the belt or at the eye
const grip = (y: number, t = 0, b: 1 | -1 = y < 90 ? -1 : 1): PosePatch => ({ armL: fL(-54, y + 4 + t, b), armR: fR(54, y + 4 - t, b < 0 ? 1 : -1) });
const EYE = 18;
const cameraOp = act(
  [
    [0, FRONT],
    [3, { props: cam(176, 0, 0, 0.8) }],
    [5, { ...grip(160), hip: [0, 14], nod: 0.8, look: [0, 1], props: cam(156) }],
    [11, { ...grip(140), hip: [0, 0], nod: 0.5, mouth: "grin", props: cam(136, 6) }],
    // up to the eye, knees apart
    [16, { ...grip(EYE), hip: [0, 38], nod: 0, mouth: "flat", footL: [-60, 0], footR: [60, 0], props: cam(EYE) }, "back"],
    22,
    // a bit left. a bit lower, crooked. there
    [27, { ...grip(EYE, 8), hip: [-34, 26], lean: -13, headTilt: -6, props: cam(EYE, -8), toeR: 10 }],
    33,
    [39, { ...grip(EYE, -9), hip: [28, 74], lean: 15, headTilt: 7, props: cam(EYE, 10), toeR: 0 }],
    46,
    [51, { ...grip(EYE), hip: [0, 52], lean: 0, headTilt: 0, props: cam(EYE) }],
    [57, { hip: [0, 56], shrug: 5, props: cam(EYE), squash: 1 }],
    [58, { ...grip(EYE), props: cam(EYE, 0, 1.7, 1.32), squash: 0.95, shrug: 0 }, "hold"],
    60,
    [64, { ...grip(EYE), squash: 1, hip: [0, 46], props: cam(EYE) }],
    // did you see that
    [69, { ...grip(148), hip: [0, -4], nod: 0.6, eyes: "wide", look: [0, 1], mouth: "o", props: cam(146) }, "out"],
    [74, { eyes: "happy", mouth: "grin", nod: 0, headTilt: 7, hip: [8, 0], lean: 3, blush: true }],
    84,
    [87, { props: cam(186, 0, 0, 0.8) }],
    [88, { props: [], hip: [0, 10] }],
    [92, FRONT],
  ],
  { view: "front", key: 58, cues: [[58, fx("shutter")]] },
);

// ---------------------------------------------------------------- finding himself in the timeline
const ME = L(6, 142);
const thatsMe = act(
  [
    [0, END],
    // a bored look at the video, and away
    [4, { look: [1, 0.1], headTurn: 0.5, headTilt: 3 }],
    10,
    [14, { mouth: "flat", look: [-0.8, 0], headTurn: -0.8, headTilt: -4, hip: [-10, 4], lean: -4 }],
    20,
    [22, { eyes: "wide", look: [0, 0], brow: -5 }, "hold"],
    // the second look
    [27, { headTurn: -0.8, headTilt: -4, hip: [-14, 22], lean: -8, footR: [37.6, 0] }],
    [30, { headTurn: 0.9, headTilt: 9, look: [1, 0], hip: [26, 18], lean: 20, mouth: "o", armL: [146, 160], armR: [120, 140], footR: [56, 0] }, "fast"],
    40,
    // that. is. me
    [43, { hip: [-10, 46], lean: 2, squash: 0.95, armR: [90, 50], ...PLANT }],
    [47, { y: -26, hip: [-16, 0], lean: -14, squash: 1.06, armR: R(182, 74), armL: [196, 226], mouth: "open", headTilt: -3, footL: [-40, 14], footR: [60, 22] }, "out"],
    [50, { y: 0, squash: 0.95, hip: [-10, 22], footL: [-44, 0], footR: [54, 0], lean: -8 }, "in"],
    [53, { squash: 1, hip: [-8, 6], armR: R(182, 74), armL: [160, 190] }],
    [58, { armL: ME, hip: [-12, 4], lean: -5, headTurn: -0.3, headTilt: -5, look: [-0.2, 0], mouth: "grin" }, "back"],
    70,
    // well. naturally
    [75, { armR: [44, 160], armL: ME, hip: [6, -4], lean: -9, squash: 1.03, eyes: "closed", mouth: "smile", blush: true, nod: -0.8, headTilt: -8, brow: 0, headTurn: 0 }, "back"],
    88,
    [95, END],
  ],
  { view: "threequarter", key: 62, cues: [[22, sfx("voxEh")], [45, sfx("voxWah")], [50, STEP], [75, sfx("voxHmm", 0.4)]] },
  (o, { f }) => {
    if (within(f, 28, 42)) o.props.push(hold("bang", "head", 0, 1.35 * ease("back", (f - 27) / 4), 0, -10, -190));
    // him. me. him. me
    if (within(f, 56, 72)) {
      const s = f % 8 < 4 ? 1 : 0;
      o.armL[1] += s * 12;
      o.armR[1] += (1 - s) * 9;
    }
    if (within(f, 76, 88)) o.armL[1] += wave(f, 6, 5);
  },
);

// ---------------------------------------------------------------- worn out
const KNEES: PosePatch = { hip: [-34, 46], lean: 46, headTilt: -10, armR: sR(79, 213), armL: sL(84, 208), footR: [26, 0], footL: [-10, 0], nod: 0.6 };
const FLOP: PosePatch = { hip: [-30, 150], lean: -17, footR: [104, 0], footL: [78, 0], toeR: -10, armL: [152, 118], headTilt: 6 };
const rest = act(
  [
    [0, { hip: [0, 0], lean: 0, armR: [94, 84], armL: [100, 104], footR: [10, 0], footL: [-12, 0], headTilt: 0 }],
    [8, { ...KNEES, headTilt: 18, eyes: "closed", mouth: "open", brow: -6, sweat: true }],
    28,
    // the legs give up
    [32, { hip: [-50, 100], lean: 24, armR: [70, 20], armL: [60, 10], headTilt: -12, eyes: "wide", mouth: "o" }, "in"],
    [35, { ...FLOP, hip: [-34, 156], squash: 0.9, lean: 0, footR: [92, 26], footL: [66, 18], headTilt: 20, armR: [60, 10] }, "in"],
    [40, { ...FLOP, footR: [104, 0], footL: [78, 0], squash: 1, armR: [112, 90], eyes: "closed", mouth: "wavy" }],
    [46, { ...FLOP, armR: sR(56, 0), headTilt: -4 }],
    [54, { armR: sR(4, -14, 1), headTilt: 8, mouth: "o" }],
    [57, { armR: [30, 40], headTilt: 4 }, "out"], // flicks it off
    [62, { armR: [126, 74], headTilt: -6, lean: -18, mouth: "open" }],
    // one long breath out
    [70, { ...FLOP, lean: -11, hip: [-34, 151], headTilt: 17, armR: [120, 72], eyes: "closed", mouth: "o", shrug: -7 }],
    [80, { ...FLOP, lean: -13, headTilt: 13, armR: [124, 72], mouth: "flat", eyes: "squint", shrug: 0, sweat: true }],
    [152, {}],
  ],
  { view: "side", loop: false, key: 90, cut: 104, cues: [[1, sfx("voxOof", 0.4)], [35, sfx("landSoft", 0.6)], [64, fx("sigh")]] },
  (o, { f }) => {
    const pant = within(f, 8, 29) ? wave(f - 8, 10) : 0;
    o.lean += pant * 4;
    o.hip[1] += pant * 5;
    o.mouthOpen = pant * 0.6;
    if (within(f, 56, 66)) o.props.push(hold("drops", "head", (f - 56) / 10, 0.8, 0, 40, 0));
    if (f > 80) {
      // chest up and down, slowly less of it
      const b = wave(f - 80, 36);
      o.lean -= b * 2.4;
      o.shrug += b * 5;
      o.headTilt += b * 2.5;
      o.armR[0] += b * 2;
    }
  },
);
rest.loop = true;
rest.loopFrom = 80;
rest.rest = true;

// ---------------------------------------------------------------- contact
const OPEN: V2 = [2, -16];
const present = act(
  [
    [0, END],
    [5, { hip: [-14, 22], lean: -5, armR: [96, 170], armL: [106, 60], look: [1, 0], headTilt: 4, mouth: "flat" }],
    // the curtain goes up
    [12, { hip: [18, 2], lean: 9, armR: OPEN, armL: HIP, headTilt: -7, headTurn: 0.4, eyes: "happy", mouth: "grin", footR: [60, 0], footL: [-42, 0], squash: 1.02 }, "back"],
    28,
    // the bow: one hand on the belt, the other stays out
    [31, { hip: [10, -4], lean: -5, headTilt: -8, armL: [150, 90] }],
    [39, { hip: [-26, 24], lean: 45, headTilt: 15, nod: 1, armL: L(30, 188), armR: [-24, -50], eyes: "closed", mouth: "smile", headTurn: 0, footL: [-42, 0] }],
    49,
    [57, { hip: [8, -4], lean: -4, headTilt: -5, nod: -0.3, armL: L(20, 190), armR: [18, 0], look: [0, 0] }],
    [60, { eyes: "normal", mouth: "grin", hip: [6, 0], lean: 2 }],
    70,
    [78, END],
  ],
  { view: "threequarter", key: 18, cues: [[12, STEP]] },
  (o, { f }) => {
    if (within(f, 14, 28)) o.armR[1] += wave(f - 14, 14, 8);
  },
);

// ---------------------------------------------------------------- the way home: a balloon comes by
const GRAB: V2 = [-79, -87]; // the hand ends up beside his head, 438 units above his soles
const FREE: PosePatch = { ikL: 0, ikR: 0, legs: "fly" };
const returnGrab = act(
  [
    [0, { ...FRONT, look: [0.8, -1], nod: -0.7, headTilt: 4, mouth: "o" }],
    [3, { hip: [0, 80], squash: 0.93, armL: [148, 160], armR: [30, 50], nod: -0.5 }, "out"],
    [4, { ikL: 1, ikR: 1, legs: "stand", y: 0 }],
    // got it
    [7, { ...FREE, y: -46, hip: [0, 0], squash: 1.1, armR: GRAB, armL: [140, 130], legL: [104, 116], legR: [84, 110], eyes: "wide", mouth: "open", headTilt: -4 }, "out"],
    [10, { squash: 1.05, y: -40, mouth: "grin", nod: -0.2, look: [0.3, -0.6], armR: GRAB }],
    [16, { squash: 1, armL: [146, 160], eyes: "happy" }],
    44,
  ],
  { view: "front", key: 14, fade: 2, cues: [[1, sfx("prep", 0.4)], [6, sfx("voxHup", 0.7)]] },
  (o, { f }) => {
    if (f < 7) {
      const k = ease("out", f / 7);
      o.props.push(hold("balloon", "world", 0, 1, 0, 76 + 30 * (1 - k), -484 - 210 * (1 - k)));
    } else dangle(o, f - 7);
  },
);
/** hangs by one hand; the balloon stays upright and he swings under it */
function dangle(o: Pose, g: number) {
  const s = wave(g, 26, 1) * Math.max(0.35, 1 - g / 60);
  o.pivot = 438;
  o.rot = s * 9 + 3;
  o.armL[0] += s * 10;
  o.armL[1] += wave(g, 26, 16, -0.12);
  const [a, b] = orbit(g * 24, 13); // pedals a little
  o.legL = [102 - s * 8 + a, 100 - s * 16 + b];
  o.legR = [80 - s * 8 - a, 88 - s * 16 - b];
  o.props.push(hold("balloon", "R", 0, 1, -o.rot));
}

const arriveKeys: (Key | number)[] = [
  [0, { ...FREE, y: -60, legL: [106, 116], legR: [84, 108], armR: GRAB, armL: [146, 160], look: [0.2, 1], nod: 0.6, eyes: "normal", mouth: "grin", squash: 1 }],
  [6, { y: -40, armR: GRAB }, "lin"],
  // lets go
  [8, { y: -46, armR: [-52, -70], armL: [206, 236], eyes: "wide", mouth: "o" }],
  [11, { y: -30, squash: 1.08, legL: [112, 122], legR: [78, 98], armR: [-46, -84], armL: [226, 262] }, "in"],
  [12, { legs: "stand", ikL: 1, ikR: 1, y: 0, footL: [-46, 0], footR: [46, 0] }, "hold"],
  [14, { squash: 0.84, hip: [0, 64], armR: [24, 30], armL: [156, 150], nod: 0.9, eyes: "closed", mouth: "wavy" }, "out"],
  [21, { squash: 1.02, hip: [0, -3], nod: 0, armL: [104, 96], armR: [40, 0] }],
  // phew
  [26, { squash: 1, hip: [-6, 6], lean: -5, headTilt: -8, armR: [-34, -150], eyes: "closed", mouth: "o", nod: -0.2, sweat: true }],
  [34, { hip: [-6, 12], lean: 3, headTilt: 7, armR: [-20, -138], shrug: -8, armL: [102, 94] }],
  // and hello again
  [39, { hip: [8, 0], lean: 6, headTilt: 8, armR: [-34, -72], shrug: 0, eyes: "happy", mouth: "grin", sweat: false, armL: fL(-52, 210) }, "back"],
  56,
  [64, FRONT],
];
const ground = (n: Now) => n.grounded;
/** in the page the controller flies him down, so until there is a floor the clip waits in the fall */
const returnArrive = act(arriveKeys, {
  view: "front", key: 44, fade: 0, cues: [[12, sfx("landSoft"), ground], [12, STEP, ground], [27, sfx("sigh", 0.4), ground], [7, sfx("voxHup", 0.4)]],
});
const play = returnArrive.pose;
returnArrive.pose = (o, n) => {
  const f = n.grounded ? n.f : Math.min(n.f, 11);
  play(o, { ...n, f });
  if (f < 7) dangle(o, f + 40);
  else if (n.f < 30) {
    const g = n.f - 7; // off it goes
    o.props.push(hold("balloon", "world", 0, clamp(1 - g / 22, 0.05), 6, 76 + g * 5, (n.grounded ? -480 : -440) - g * 14));
  }
  if (!n.grounded) {
    o.y = -14; // soles on the point the controller moves
    if (f > 8) {
      o.armL[1] += wave(n.f, 6, 18);
      o.armR[1] -= wave(n.f, 6, 18);
    }
  }
  if (within(f, 40, 57)) o.armR[1] += wave(f - 40, 8, 26);
};

register({ study, kanji, eureka, hungry, eat, scan, ordered, clapper, cameraOp, thatsMe, rest, present, returnGrab, returnArrive });

if (process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_LAB === "1") // inline, so the build can drop it
  registerChains({
  a17: { title: "study mode", steps: [{ clip: "walk", hold: 0.8, vx: 0.6 }, { clip: "study" }, { clip: "idle", hold: 1 }] },
  a18: { title: "kanji confusion", steps: [{ clip: "study" }, { clip: "kanji" }, { clip: "idle", hold: 1 }] },
  a19: { title: "realization", steps: [{ clip: "kanji" }, { clip: "eureka" }, { clip: "idle", hold: 1 }] },
  a20: { title: "Warkop hunger", steps: [{ clip: "walk", hold: 1.25, vx: 0.5 }, { clip: "hungry" }, { clip: "idle", hold: 1 }] },
  a21: { title: "food tasting", steps: [{ clip: "eat" }, { clip: "idle", hold: 1 }] },
  a22: { title: "Kodemeja QR scan", steps: [{ clip: "walk", hold: 0.8, vx: 0.6 }, { clip: "scan" }, { clip: "idle", hold: 1 }] },
  a23: { title: "order confirmation", steps: [{ clip: "scan" }, { clip: "ordered" }, { clip: "idle", hold: 1 }] },
  a24: { title: "cinematic director", steps: [{ clip: "clapper" }, { clip: "idle", hold: 1 }] },
  a25: { title: "camera operator", steps: [{ clip: "cameraOp" }, { clip: "idle", hold: 1 }] },
  a26: {
    title: "timeline ride",
    steps: [
      { clip: "anticipate", hold: 0.25, opts: { power: 0.6 } }, { clip: "air", hold: 0.2, vy: -1.4, vx: 0.6 }, { clip: "air", hold: 0.2, vy: 1.4, vx: 0.6 },
      { clip: "land", hold: 0.3, opts: { power: 0.2 } }, { clip: "ride", hold: 1.6, vx: 0.7 }, { clip: "ride", hold: 1.2, vx: 2 },
      { clip: "ride", hold: 0.8, vx: -1.4 }, { clip: "dizzy", hold: 1.6 }, { clip: "idle", hold: 1 },
    ],
  },
  a27: { title: "recognize himself", steps: [{ clip: "walk", hold: 0.8, vx: 0.6 }, { clip: "thatsMe" }, { clip: "idle", hold: 1 }] },
  a28: { title: "exhausted rest", steps: [{ clip: "run", hold: 1, vx: 1.7 }, { clip: "brake" }, { clip: "rest", hold: 6.5 }] },
  a29: { title: "contact presentation", steps: [{ clip: "walk", hold: 0.8, vx: 0.6 }, { clip: "present" }, { clip: "idle", hold: 1 }] },
  a30: { title: "return to island", steps: [{ clip: "returnGrab", hold: 1.8 }, { clip: "returnArrive" }, { clip: "idle", hold: 1 }] },
});
