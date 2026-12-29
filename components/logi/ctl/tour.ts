// The guided tour as data: what he does and says at each stop. The controller plays it, one beat at a time,
// and forgets the rest the moment the visitor moves on.

import type { LineId } from "../dialogue";

export interface Beat {
  clip: string;
  line?: LineId;
  /** walk along the surface first: 0 left end .. 1 right end of where he may stand */
  to?: number;
  /** look at the content of this stop, or at the visitor (default) */
  face?: "content";
  loop?: boolean; // keep the clip going while the line is read
  pause?: number; // seconds of nothing afterwards
  /** only while this is true; it is asked again later if not */
  when?: "me"; // the Sketsa Logika clip is under the playhead
}

export interface Station {
  beats: Beat[];
  /** first arrival, when he comes from above */
  arrive?: "splat";
  /** what a tap on him gets, in turn */
  tap: LineId[];
  /** page effects a clip may announce with an fx cue -> the sound they make */
  fx?: Record<string, string>;
}

export const tour: Record<string, Station> = {
  island: {
    beats: [
      { clip: "glasses", pause: 0.15 },
      { clip: "wave", line: "hello" },
      { clip: "intro", line: "intro", face: "content", pause: 0.3 },
      { clip: "pointR", line: "show" },
      { clip: "balance", to: 1, pause: 0.2 },
      { clip: "shrug", line: "slow" },
    ],
    tap: ["hello", "show", "slow"],
  },
  now: { beats: [{ clip: "benReact", pause: 0.4 }], tap: ["show"] },
  nihongoin: {
    beats: [
      { clip: "point", line: "nihon1", face: "content" },
      { clip: "shrug", line: "nihon2" },
    ],
    tap: ["nihon2", "nihon1"],
  },
  menaut: {
    beats: [
      { clip: "envelope", line: "menaut1" },
      { clip: "point", line: "menaut2", face: "content" },
      { clip: "throw" },
    ],
    tap: ["menaut2", "menaut1"],
    fx: { "envelope:open": "envelope", "envelope:throw": "whoosh" },
  },
  kaigo: {
    arrive: "splat",
    beats: [
      { clip: "study", line: "kaigo1" },
      { clip: "point", line: "kaigo2", face: "content" },
      { clip: "kanji", line: "kaigo3" },
      { clip: "eureka" },
    ],
    tap: ["kaigo3", "kaigo2"],
    fx: { notebook: "notebook", idea: "chime" },
  },
  warkop: {
    beats: [
      { clip: "point", line: "warkop1", face: "content" },
      { clip: "hungry", line: "warkop2" },
      { clip: "eat" },
    ],
    tap: ["warkop2"],
    fx: { growl: "growl" },
  },
  kodemeja: {
    beats: [
      { clip: "scan", line: "kodemeja1" },
      { clip: "ordered", line: "kodemeja2" },
    ],
    tap: ["kodemeja1"],
    fx: { scan: "scan", ordered: "ordered" },
  },
  momentnyelip: {
    beats: [
      { clip: "point", line: "nyelip1", face: "content" },
      { clip: "shrug", line: "nyelip2" },
    ],
    tap: ["nyelip2", "nyelip1"],
  },
  mellogang: {
    beats: [
      { clip: "cameraOp", line: "mello1" },
      { clip: "clapper", line: "mello2" },
    ],
    tap: ["mello2"],
    fx: { shutter: "shutter", clap: "clapper" },
  },
  code: {
    beats: [
      { clip: "point", line: "more1", face: "content" },
      { clip: "shrug", line: "more2" },
    ],
    tap: ["more2"],
  },
  edits: {
    beats: [
      { clip: "lookDown", line: "me0", when: "me" },
      { clip: "thatsMe", line: "me1", when: "me" },
      { clip: "point", line: "me2", face: "content" },
    ],
    tap: ["me3"],
  },
  experience: {
    beats: [
      { clip: "point", line: "exp1", face: "content", pause: 0.5 },
      { clip: "rest", line: "exp2" },
    ],
    tap: ["exp2", "exp1"],
    fx: { sigh: "sigh" },
  },
  contact: {
    beats: [
      { clip: "present", line: "contact1", face: "content" },
      { clip: "point", line: "contact2", face: "content" },
      { clip: "wave", line: "contact3", to: 1 },
    ],
    tap: ["contact2", "contact1"],
  },
  again: { beats: [], tap: ["back"] },
};

/** sounds of plain movement; anything a clip announces itself wins */
export const moveSfx = {
  prep: "prep",
  jump: "whoosh",
  fall: "whistle",
  panic: "panic",
  landSoft: "landSoft",
  landHeavy: "landHeavy",
  slip: "skid",
  brake: "skid",
  climb: "voxHup",
  poofOut: "poof",
  poofIn: "poof",
  fly: "fly",
  pop: "pop",
} as const;
