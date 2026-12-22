// The seams between the Logi modules. Owners:
//   rig/      draws one pose of Logi on a 2D canvas (a port of tools/logi/src/logi.py)
//   clips/    the acting: named clips that turn time into poses, cues and props
//   actor.ts  plays clips on the character-sized canvas (rig + clips)
//   ctl/      where Logi is, what he does next (scroll, anchors, physics, script)
//   audio/    sound effects
// The controller never draws and the actor never knows about the page.

export type Facing = 1 | -1; // 1 = looks to the right of the screen

/** One cue a clip fires while it plays. The controller turns cues into sound, bubbles and page effects. */
export type Cue =
  | { type: "sfx"; name: string; volume?: number }
  | { type: "say"; line: string } // key into the dialogue table, not the text itself
  | { type: "fx"; name: string; data?: unknown } // e.g. "envelope:throw", "shutter", "impact"
  | { type: "step" }; // a foot lands (walk and run)

export interface PlayOpts {
  loop?: boolean;
  facing?: Facing;
  speed?: number; // 1 = authored timing
  /** 0..1 strength for clips that scale, e.g. land (soft..heavy) */
  power?: number;
  onDone?: () => void;
}

/** What the controller needs from the thing that draws Logi. */
export interface LogiActor {
  /** character-sized canvas. The feet stand on FOOT inside it; the controller only moves it. */
  readonly el: HTMLCanvasElement;
  /** CSS px box of `el` for a body height of `h` px, and where the feet are inside it */
  layout(h: number): { w: number; h: number; footX: number; footY: number };
  setHeight(h: number): void;
  play(clip: string, opts?: PlayOpts): void;
  /** the clip that is playing, and whether it may be cut right now without a pop */
  readonly clip: string;
  readonly busy: boolean;
  /** continuous inputs for clips that are driven by motion, not time. Units: body heights a second, vx + = to the
   *  right of the screen, vy + = down. Walk and run take their pace from vx so the feet do not skate */
  setMotion(m: { vx: number; vy: number; grounded: boolean }): void;
  /** where the visitor's pointer is, relative to Logi's head, in body heights; null = no pointer */
  lookAt(p: { x: number; y: number } | null): void;
  onCue(fn: (c: Cue) => void): void;
  /** advance by dt seconds and redraw only if the drawing changed; returns false when fully at rest */
  update(dt: number): boolean;
  /** calm mode: clips collapse to their key pose */
  setReduced(on: boolean): void;
  dispose(): void;
  /** some acting arrives a moment after him */
  has(clip: string): boolean;
  /** every clip id, for the lab */
  readonly clips: string[];
}

/** What the controller needs from the sound module. All calls are safe before any user gesture. */
export interface LogiAudio {
  readonly enabled: boolean;
  setEnabled(on: boolean): void; // persisted by the caller; turning on must happen inside a user gesture
  play(name: string, opts?: { volume?: number; rate?: number }): void;
  /** quiet everything while a portfolio video with sound plays */
  duck(on: boolean): void;
  readonly names: string[];
  dispose(): void;
}
