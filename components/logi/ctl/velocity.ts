// How fast the visitor scrolls, in viewport heights a second. Time based, so it means the same at 30 and 144 Hz.

// Tuned on a wheel (one notch every 100 ms is about 1.1), trackpad flicks and touch flings.
export const SLOW = 0.4; // below this he strolls and talks
export const NORMAL = 2.2; // up to here he keeps up by running and jumping
export const EXTREME = 5.2; // from here he is falling, not travelling

export type Pace = "still" | "slow" | "normal" | "fast" | "extreme";

export class Velocity {
  v = 0; // smoothed, + = down the page
  dir: 1 | -1 = 1; // last clear direction
  run = 0; // viewport heights covered since the last pause or turn
  flipped = false; // true for the one frame a real change of direction is noticed
  jumped = 0; // px of a cut (hash link, restored position), for one frame
  still = 9; // seconds since the last movement
  private y = 0;
  private peak = 0;

  constructor(y: number) {
    this.y = y;
  }
  /** the page moved without the visitor scrolling (loop, tab return) */
  rebase(y: number) {
    this.y = y;
  }
  rest() {
    this.v = this.run = this.peak = 0;
  }
  update(y: number, vh: number, dt: number) {
    const d = y - this.y;
    this.y = y;
    this.flipped = false;
    this.jumped = 0;
    if (Math.abs(d) > vh * 1.6 && this.still > 0.1) {
      this.jumped = d;
      this.dir = d > 0 ? 1 : -1;
      this.v = 0;
      this.still = 0;
      return;
    }
    const raw = d / vh / dt;
    this.v += (raw - this.v) * (1 - Math.exp(-dt / 0.085));
    if (Math.abs(this.v) < 0.012) this.v = 0;
    if (Math.abs(d) < 0.5) {
      this.still += dt;
      if (this.still > 0.35) this.run = this.peak = 0;
      return;
    }
    if (this.still > 0.35) this.run = 0;
    this.still = 0;
    const s = d > 0 ? 1 : -1;
    if (s !== this.dir && Math.abs(this.v) > 0.05 && this.v > 0 === s > 0) {
      this.flipped = this.peak > 0.6;
      this.peak = 0;
      this.dir = s;
      this.run = 0;
    }
    this.run += Math.abs(d) / vh;
    this.peak = Math.max(this.peak * Math.exp(-dt / 0.5), Math.abs(this.v));
  }
  get speed() {
    return Math.abs(this.v);
  }
  get pace(): Pace {
    const s = this.speed;
    return s < 0.03 ? "still" : s < SLOW ? "slow" : s < NORMAL ? "normal" : s < EXTREME ? "fast" : "extreme";
  }
}
