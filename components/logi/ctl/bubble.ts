// Speech bubbles: marker outline, paper fill, a tail that finds the speaker. One per character.

import type { Say, Who } from "@/lib/cast";
import { readingTime } from "../dialogue";
import type { Box } from "./anchors";

const NS = "http://www.w3.org/2000/svg";
const PAD = 14; // room around the text box for the wobble
const TAIL = 13;

const noise = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
};

/** a wobbly rounded box w x h with a tail to (tx, ty), all in the svg's px */
function outline(w: number, h: number, tx: number, ty: number, seed: number) {
  const r = Math.min(16, h / 2);
  const pts: [number, number][] = [];
  const side = ty > h ? 2 : ty < 0 ? 0 : tx > w ? 1 : 3; // where the tail leaves
  const along = side % 2 ? Math.min(h - r - 7, Math.max(r + 7, ty)) : Math.min(w - r - 8, Math.max(r + 8, tx + (w / 2 - tx) * 0.25));
  const edge = (x0: number, y0: number, x1: number, y1: number, s: number) => {
    const len = Math.hypot(x1 - x0, y1 - y0) || 1;
    const n = Math.max(1, Math.round(len / 46));
    const nx = (y1 - y0) / len;
    const ny = -(x1 - x0) / len;
    const at = s === side ? (side === 0 || side === 1 ? along - r : (side === 2 ? w : h) - r - along) : -1;
    let done = at < 0;
    for (let i = 0; i <= n; i++) {
      const d = (i / n) * len;
      if (!done && d >= at - 6) {
        const p = (q: number): [number, number] => [x0 + ((x1 - x0) * q) / len, y0 + ((y1 - y0) * q) / len];
        pts.push(p(at - 6), [tx + noise(seed + 77) * 0.7, ty + noise(seed + 78) * 0.7], p(at + 7));
        done = true;
      }
      if (at >= 0 && Math.abs(d - at) < 16) continue;
      const k = noise(seed + s * 31 + i * 7) * 1.15;
      pts.push([x0 + ((x1 - x0) * i) / n + nx * k, y0 + ((y1 - y0) * i) / n + ny * k]);
    }
  };
  edge(r, 0, w - r, 0, 0);
  edge(w, r, w, h - r, 1);
  edge(w - r, h, r, h, 2);
  edge(0, h - r, 0, r, 3);
  // smooth through the points, sharp at the tail
  const tip = pts.findIndex((p) => Math.abs(p[0] - tx) < 1 && Math.abs(p[1] - ty) < 1);
  const f = (n: number) => n.toFixed(1);
  const n = pts.length;
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    if (i === tip || i + 1 === tip || i === tip + 1 || i + 1 === tip - 1) {
      d += `L${f(b[0])} ${f(b[1])}`;
      continue;
    }
    const p = pts[(i + n - 1) % n];
    const q = pts[(i + 2) % n];
    d += `C${f(a[0] + (b[0] - p[0]) / 6)} ${f(a[1] + (b[1] - p[1]) / 6)} ${f(b[0] - (q[0] - a[0]) / 6)} ${f(b[1] - (q[1] - a[1]) / 6)} ${f(b[0])} ${f(b[1])}`;
  }
  return d + "Z";
}

export interface BubbleRoom {
  w: number;
  floor: number;
  right: number;
  head: number; // radius to stay clear of the speaker's head
  boxes: Box[];
}

type Spot = { x: number; y: number; r?: number };

export class Bubble {
  el = document.createElement("div");
  up = false;
  private p = document.createElement("p");
  private paths: SVGPathElement[] = [];
  private svg = document.createElementNS(NS, "svg");
  private say: Say | null = null;
  private left = 0;
  private w = 0;
  private h = 0;
  private dx = 0; // of the box from the speaker's head
  private dy = 0;
  private placed = false;
  private tail = { x: 0, y: 0 };
  private at = { x: NaN, y: NaN, r: 0 };
  private lim = 1e4;
  private age = 0;
  private boil = -1;
  private lost = 0;
  private moved = "";

  constructor(who: Who, layer: HTMLElement, private still: () => boolean) {
    this.el.className = `logi-say by-${who}`;
    for (let i = 0; i < 2; i++) this.paths.push(this.svg.appendChild(document.createElementNS(NS, "path")));
    this.el.append(this.svg, this.p);
    // the tap that made her speak also ends as a click, on whatever is under the finger by then
    this.el.addEventListener("click", () => this.age > 0.4 && this.hide());
    layer.append(this.el);
  }

  show(say: Say) {
    this.say = say;
    this.p.textContent = say.text;
    this.left = (say.ms ?? readingTime(say.text)) / 1000;
    this.el.style.visibility = "hidden";
    this.el.classList.add("up");
    this.fold();
    this.placed = this.folded = false;
    this.up = true;
    this.age = this.lost = 0;
    this.boil = -1;
  }

  hide() {
    if (!this.up) return;
    this.up = false;
    this.el.classList.remove("up");
    this.el.style.visibility = "hidden";
    this.say = null;
  }

  /** seconds left to read */
  get time() {
    return this.up ? this.left : 0;
  }

  private fold(width?: number) {
    this.el.style.maxWidth = width ? `${width}px` : "";
    this.w = this.el.offsetWidth;
    this.h = this.el.offsetHeight;
    this.svg.setAttribute("viewBox", `${-PAD} ${-PAD} ${this.w + PAD * 2} ${this.h + PAD * 2}`);
  }
  private place(a: Spot, room: BubbleRoom) {
    const wide = this.w;
    if (this.fit(a, room) < 0.9 || wide < 150 || this.folded) return;
    this.folded = true; // once for each line
    // something to read is in the way: try a narrower, taller one
    const { dx, dy } = this;
    const cost = this.cost;
    this.fold(Math.max(118, wide * 0.68));
    if (this.fit(a, room) < cost) return;
    this.fold();
    Object.assign(this, { dx, dy, cost });
  }
  private folded = false;
  private cost = 0;
  private fit(a: Spot, room: BubbleRoom) {
    const { w, h } = this;
    const hd = Math.max(room.head, a.r ?? 0);
    const tries: [number, number][] = [];
    for (const k of [0.5, 0.25, 0.75, 0.08, 0.92]) tries.push([-w * k, -hd - TAIL - h]);
    for (const y of [-0.75, -0.35, -1.1]) tries.push([hd + TAIL, h * y], [-hd - TAIL - w, h * y]);
    for (const y of [2, 0.55 * hd, 1.1 * hd, 1.7 * hd]) tries.push([-hd - TAIL - w, y], [hd + TAIL, y]);
    for (const k of [0.2, 0.8]) tries.push([-w * k, -hd - TAIL - h * 1.9]);
    let best = Infinity;
    for (const [i, [dx, dy]] of tries.entries()) {
      const x = Math.min(room.right - w - 10, Math.max(10, a.x + dx));
      const y = Math.min(room.floor - h - 10, Math.max(10, a.y + dy));
      let cost = i * 0.012 + (Math.abs(x - a.x - dx) + Math.abs(y - a.y - dy)) / 160;
      // not over the face
      const ox = Math.min(x + w, a.x + hd) - Math.max(x, a.x - hd);
      const oy = Math.min(y + h, a.y + hd) - Math.max(y, a.y - hd);
      if (ox > 0 && oy > 0) cost += 4;
      for (const b of room.boxes) {
        const ix = Math.min(x + w + 5, b.x1) - Math.max(x - 5, b.x0);
        const iy = Math.min(y + h + 5, b.y1) - Math.max(y - 5, b.y0);
        if (ix > 0 && iy > 0) cost += ((ix * iy) / (w * h)) * (b.soft ? 0.5 : 3) + (b.soft ? 0.04 : 1);
      }
      if (cost < best) {
        best = cost;
        this.dx = x - a.x;
        this.dy = y - a.y;
      }
    }
    return (this.cost = best);
  }

  /** returns true while there is something to draw */
  update(dt: number, room: () => BubbleRoom, inDoc = false, flying = false): boolean {
    if (!this.up || !this.say) return false;
    const a = this.say.anchor();
    if (!a) {
      // the speaker is off screen for a moment
      this.el.style.visibility = "hidden";
      this.lost += dt;
      if (this.lost > 0.6) this.hide();
      return this.up;
    }
    this.lost = 0;
    this.left -= dt;
    this.age += dt;
    if (this.left <= 0) {
      this.hide();
      return false;
    }
    let fresh = false;
    if (!this.placed || (!flying && (Math.hypot(a.x - this.at.x, a.y - this.at.y) > 40 || Math.abs((a.r ?? 0) - this.at.r) > 12))) {
      const r = room();
      this.place(a, r);
      this.at = { x: a.x, y: a.y, r: a.r ?? 0 };
      this.lim = r.right - this.w - 8;
      fresh = true;
    }
    // between two placings the speaker may drift; the words never leave the window
    const x = Math.max(8, Math.min(this.lim, a.x + this.dx));
    const y = a.y + this.dy;
    const move = `${x.toFixed(1)}px ${(y + (inDoc ? window.scrollY : 0)).toFixed(1)}px`;
    if (move !== this.moved) {
      this.el.style.position = inDoc ? "absolute" : "fixed";
      this.el.style.translate = this.moved = move; // the property, so the pop can scale on top of it
    }
    // tail tip: towards the head, stopping short of it
    const ox = a.x - x;
    const cx = Math.min(this.w, Math.max(0, ox));
    const cy = Math.min(this.h, Math.max(0, -this.dy));
    const vx = ox - cx;
    const vy = -this.dy - cy;
    const len = Math.hypot(vx, vy) || 1;
    const reach = Math.min(TAIL + 3, len);
    const tx = cx + (vx / len) * reach;
    const ty = cy + (vy / len) * reach;
    const boil = this.still() ? 0 : Math.floor(this.age * 6) % 3;
    if (fresh || boil !== this.boil || Math.hypot(tx - this.tail.x, ty - this.tail.y) > 3) {
      this.boil = boil;
      this.tail = { x: tx, y: ty };
      this.paths[0].setAttribute("d", outline(this.w, this.h, tx, ty, 3 + boil * 17));
      this.paths[1].setAttribute("d", outline(this.w, this.h, tx, ty, 9 + boil * 17));
    }
    if (!this.placed) {
      this.placed = true;
      this.el.style.visibility = "visible";
      const pop = this.still() ? [{ opacity: 0 }, { opacity: 1 }] : [{ scale: 0.7, opacity: 0 }, { scale: 1.05, opacity: 1, offset: 0.7 }, { scale: 1 }];
      this.p.parentElement!.style.transformOrigin = `${tx}px ${ty}px`;
      this.el.animate(pop as Keyframe[], { duration: 170, easing: "ease-out" });
    }
    return true;
  }

  dispose() {
    this.el.remove();
  }
}
