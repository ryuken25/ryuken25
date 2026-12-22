// What a drawing of Logi is (Pose) and what an animation of him is (Clip).
// Units are the drawing's own: he is H = 534 units tall, y grows down, 0,0 is the middle of the head and the
// floor is y = GROUND. Angles are degrees: 0 points forward (right), 90 down, 180 back, -90 up.
// Clip times are FRAMES at 24 a second. Bodies are drawn "on twos", so put your keys on even frames.
import type { Cue, Facing } from "../contract";

export type { Cue, Facing };
export type V2 = [number, number];
export type View = "front" | "threequarter" | "side" | "back";
export type Eyes = "normal" | "wide" | "squint" | "happy" | "closed" | "spiral";
export type Mouth = "smile" | "grin" | "open" | "o" | "flat" | "wavy" | "frown";

export const H = 534;
export const GROUND = 405;

export type PropKind =
  | "envelope" // v 0 closed .. 1 open
  | "flying" // the envelope on its way, v = wing beat phase (loops 0..1)
  | "notebook" // v 0 closed, 1 open
  | "pencil"
  | "phone" // v 0 dark, 0.5 QR code, 1 tick
  | "plate" // v = how much is eaten 0..1
  | "clapper" // v 0 shut .. 1 open
  | "camera" // v = flash 0..1
  | "torch" // v = beam strength 0..1
  | "sign" // PLEASE.
  | "shades" // sunglasses over the glasses; y < 0 while they come down
  | "bulb" // v = glow 0..1
  | "question"
  | "bang" // !
  | "drops" // sweat flying off, v = phase 0..1
  | "puff" // impact, v = phase 0..1
  | "dust" // small cloud trailing backwards, v = phase 0..1
  | "cloud" // the poof, v = phase 0..1
  | "lines" // speed lines, v = strength 0..1, rot = direction they trail to
  | "zzz" // v = phase 0..1
  | "stars" // dizzy, v = phase 0..1
  | "kanji" // a flash card
  | "balloon" // held by its string
  | "card" // a screenshot to hide behind, 0,0 = its lower right corner, v = fingers around the edge 0..1
  | "gleam"; // puppy eyes: big wet pupils, at the head over eyes "wide", front view

export interface Prop {
  k: PropKind;
  /** L / R: in that hand (side view: L is the far one). head: moves with the head. body: moves with the chest.
   *  world: stands on the floor point, not squashed or rotated */
  at: "L" | "R" | "head" | "body" | "world";
  x?: number;
  y?: number;
  rot?: number;
  s?: number;
  v?: number;
  /** drawn behind the body (world, body) or in front of the fingers (L, R) */
  z?: -1 | 1;
}

export interface Pose {
  view: View;
  /** -1 mirrors the drawing on top of the clip's facing (the turn clip uses it) */
  flip: 1 | -1;
  eyes: Eyes;
  mouth: Mouth;
  /** "sit": front view only, thighs point at the viewer. "fly": round little shoes, front views */
  legs: "stand" | "sit" | "fly";
  sweat: boolean;
  blush: boolean;
  /** normal eyes are shut for this drawing (the actor blinks for you) */
  blink: boolean;

  /** 0 = straight to camera, 0.55 = three quarter. Leave undefined to take it from the view */
  turn: number;
  look: V2; // -1..1
  brow: number; // + stern, - worried
  mouthOpen: number;
  headTilt: number; // degrees
  headTurn: number; // -1..1, slides the face sideways (front views)
  nod: number; // -1 up .. 1 down
  /** [px the top of the hair trails (+ = forward), extra height 0..0.3 when falling]. The actor adds its own */
  hair: V2;
  cowlick: number; // degrees of swing
  glassesTilt: number;
  glassesOff: V2;

  armL: V2; // [upper arm, forearm]; side view: L is the far arm
  armR: V2;
  shrug: number; // shoulders up, units

  /** hips moved from standing, + down. Feet stay planted while ik is 1 */
  hip: V2;
  lean: number; // torso and everything above, degrees, + forward
  legL: V2; // [thigh, shin], used as far as ik is below 1; side view: L is the far leg
  legR: V2;
  ikL: number; // 1 = the foot is held at footL, 0 = the leg follows its angles
  ikR: number;
  footL: V2; // [x, height above the floor]
  footR: V2;
  toeL: number; // + toes down (heel up, the ball stays put), - toes up (on the heel)
  toeR: number;

  x: number; // whole body
  y: number; // whole body, - up
  rot: number; // whole body, + = forward
  pivot: number; // height above the floor it rotates about
  squash: number; // about the floor, < 1 flat, > 1 stretched

  /** the body is not drawn, only the props (inside the poof) */
  hidden: boolean;
  props: Prop[];
}
export type PosePatch = Partial<Pose>;

/** What a clip knows while it runs. */
export interface Now {
  f: number; // frame in the clip (24 a second)
  p: number; // 0..1 through the clip
  /** body heights a second. vx + = the way he faces, vy + = down */
  vx: number;
  vy: number;
  grounded: boolean;
  facing: Facing;
  power: number; // 0..1
}

export interface Clip {
  dur: number; // frames
  loop?: boolean;
  /** which view the pose starts out in (sets sensible arms and legs) */
  view?: View;
  /** drawings a second: 12 = on twos (default), 24 = on ones, 8 = with the boil (idling) */
  fps?: 8 | 12 | 24;
  /** `o` arrives as the resting pose of `view`; change what you need */
  pose(o: Pose, now: Now): void;
  /** the optional test lets one clip sound different when soft and when heavy */
  cues?: [frame: number, cue: Cue, when?: (n: Now) => boolean][];
  /** a looping clip with a way in: after `dur` it goes back to this frame, not to 0 */
  loopFrom?: number;
  /** frame from which the clip may be cut. Default: loops any time, others when done */
  cut?: number;
  /** frames of blending from whatever came before (default 4) */
  fade?: number;
  /** the frame that tells the story in one drawing (reduced motion, contact sheets) */
  key?: number;
  /** loops driven by travel: units covered in one round, so the feet do not skate */
  stride?: number;
  /** which speed drives it */
  axis?: "x" | "y";
  /** played by itself when this one is done */
  next?: string;
  /** may freeze completely after a while (idle, sit, sleep) */
  rest?: boolean;
  /** false: no automatic blinking / hair follow-through / looking at the pointer */
  auto?: boolean;
}
export type Clips = Record<string, Clip>;
