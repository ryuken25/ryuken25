// Where he can stand. Surfaces come from the real page (data-logi-ground); everything that has to stay readable is
// an obstacle. All of it is measured relative to its frame: the sticky screen of a scene or a project band. Things
// inside one frame never move against each other, so scrolling only needs the top of each frame, and that is
// arithmetic (sticky included). Only the surface under his feet and the one he flies to are read back each frame.

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** pictures may sit behind a bubble if nothing else is free, text may not */
  soft?: boolean;
  el?: Element;
}
interface Frame {
  el: HTMLElement;
  station: string;
  sticky: boolean;
  fades: boolean; // its text is gone once the camera takes off
  top: number; // of the section, in the document
  span: number; // section height
  h: number;
  boxes: Box[];
}
/** line: the first words under a picture, the last resort on phones; there he may cover the edge of the picture */
export type Kind = "text" | "line" | "box" | "lead" | "panel" | "shot" | "tl" | "dock";
export interface Slot {
  x: number;
  rough: number; // px between what the left and the right foot stand on
}
export interface Anchor {
  id: string;
  station: string;
  kind: Kind;
  el: HTMLElement | null;
  frame: Frame | null;
  y: number; // of the element, in its frame
  x0: number;
  x1: number;
  side: number;
  edge: boolean; // a ledge he can climb
  flat: number; // surface below the element's top, when it is one height
  ink: { x0: number; x1: number; y: number }[] | null; // letters, for big type
  slots: Slot[];
}
export interface Room {
  vw: number;
  vh: number;
  floor: number; // top of the dock
  H: number; // his height
  /** right edge of the free part of the window, when something is open on the right */
  right: number;
}

const HALF = 0.3; // half his width, in heights
const FOOT = 0.13; // half his stance
const TEXT = "h1 .name-line,.name .name-line,h2,h3,p,li,dt,dd,figcaption,[data-logi-safe-zone]";

let pen: CanvasRenderingContext2D | null | undefined;

/** tops of the letters on the first line, relative to the element's top; what is hidden by a reveal still counts */
function letters(el: HTMLElement) {
  const host = el.firstElementChild instanceof HTMLSpanElement ? el.firstElementChild : el;
  const cs = getComputedStyle(el);
  const size = parseFloat(cs.fontSize);
  pen ??= document.createElement("canvas").getContext("2d");
  if (!pen) return null;
  pen.font = `${cs.fontWeight} ${size}px ${cs.fontFamily}`;
  const asc = pen.measureText("H").fontBoundingBoxAscent;
  const base = host.getBoundingClientRect();
  const inset = host === el ? 0 : parseFloat(cs.paddingTop);
  const out: { x0: number; x1: number; y: number }[] = [];
  const range = document.createRange();
  let first: number | null = null;
  const walk = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n && out.length < 60; n = walk.nextNode()) {
    const text = n.nodeValue ?? "";
    for (let i = 0; i < text.length; i++) {
      range.setStart(n, i);
      range.setEnd(n, i + 1);
      const r = range.getBoundingClientRect();
      if (!r.width) continue;
      first ??= r.top;
      if (r.top > first + size * 0.4) return out;
      if (text[i].trim()) out.push({ x0: r.left, x1: r.right, y: r.top - base.top + inset + asc - pen.measureText(text[i]).actualBoundingBoxAscent });
    }
  }
  return out;
}

export class Anchors {
  frames: Frame[] = [];
  list: Anchor[] = [];
  /** the top edge of the dock: only used when an open card has cleared the page */
  dock: Anchor = { id: "dock", station: "dock", kind: "dock", el: null, frame: null, y: 0, x0: 0, x1: 0, side: 0.06, edge: false, flat: 0, ink: null, slots: [] };

  constructor(private root: HTMLElement) {}

  measure(room: Room, only?: Element | null) {
    const sy = window.scrollY;
    if (!only) {
      this.frames = [];
      this.list = [];
      this.root.querySelectorAll<HTMLElement>("[data-logi-ground]").forEach((el) => this.frame(el, sy));
    }
    for (const f of this.frames) {
      if (only && !f.el.contains(only)) continue;
      const sec = f.sticky ? f.el.parentElement! : f.el;
      const r = sec.getBoundingClientRect();
      f.top = r.top + sy;
      f.span = r.height;
      const box = f.el.getBoundingClientRect();
      f.h = box.height;
      f.boxes = this.obstacles(f, box.top);
      this.list = this.list.filter((a) => a.frame !== f);
      f.el.querySelectorAll<HTMLElement>("[data-logi-ground]").forEach((el) => {
        const a = this.surface(el, f, box.top, room);
        if (a?.slots.length) this.list.push(a);
      });
    }
    this.dock.x1 = room.vw;
    this.dock.slots = [];
    for (let x = room.H * 0.5; x < room.vw - room.H * 0.5; x += 6) this.dock.slots.push({ x, rough: 0 });
  }

  private frame(el: HTMLElement, sy: number) {
    const host = el.closest<HTMLElement>(".pin, .band");
    if (!host || this.frames.some((f) => f.el === host)) return;
    const sec = host.closest<HTMLElement>("section[id], article[id], .again")!;
    const sticky = getComputedStyle(host).position === "sticky";
    const station = sec.id.replace("work-", "") || "again";
    this.frames.push({ el: host, station, sticky, fades: sticky && station !== "now" && station !== "again", top: sy, span: 0, h: 0, boxes: [] });
  }

  private obstacles(f: Frame, top: number) {
    const out: Box[] = [];
    const range = document.createRange();
    // the name lives in the other half of the same sticky screen
    const scope = f.sticky ? f.el.parentElement! : f.el;
    scope.querySelectorAll<HTMLElement>(TEXT).forEach((el) => {
      if (el.closest(".years article:not(.on), .top")) return;
      // from the first letter to the last, so block wrappers do not count
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const first = walk.nextNode();
      if (!first) return;
      let end = first;
      for (let n = walk.nextNode(); n; n = walk.nextNode()) end = n;
      range.setStart(first, 0);
      range.setEnd(end, end.nodeValue!.length);
      const r = range.getBoundingClientRect();
      if (r.width > 1 && r.height > 1) out.push({ x0: r.left, y0: r.top - top, x1: r.right, y1: r.bottom - top, el });
    });
    // titles that have not risen yet are still in their place
    scope.querySelectorAll<HTMLElement>("[data-r=line]").forEach((el) => {
      const o = out.find((b) => b.el === el);
      const r = el.getBoundingClientRect();
      if (o) (o.y0 = r.top - top), (o.y1 = r.bottom - top);
    });
    scope.querySelectorAll<HTMLElement>("figure, .tl").forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width) out.push({ x0: r.left, y0: r.top - top, x1: r.right, y1: r.bottom - top, soft: el.tagName === "FIGURE", el });
    });
    return out;
  }

  private surface(el: HTMLElement, f: Frame, top: number, room: Room): Anchor | null {
    const kind = el.dataset.logiGround as Kind;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    // a panel is a floor only when it is painted (portrait screens)
    const painted = getComputedStyle(el).backgroundColor !== "rgba(0, 0, 0, 0)";
    if (kind === "panel" && !painted) return null;
    const a: Anchor = {
      id: `${f.station}:${kind}${kind === "shot" ? this.list.filter((o) => o.frame === f && o.kind === "shot").length : ""}`,
      station: f.station, kind, el, frame: f, y: r.top - top, x0: r.left, x1: r.right,
      side: Number(el.dataset.logiSide ?? 0.8), edge: "logiEdge" in el.dataset, flat: 0, ink: null, slots: [],
    };
    if (kind === "text" || kind === "line" || (kind === "lead" && !painted)) {
      const src = kind !== "lead" ? el : (el.querySelector("p") as HTMLElement);
      const ink = letters(src);
      if (!ink?.length) return null;
      const dy = kind !== "lead" ? 0 : src.getBoundingClientRect().top - r.top;
      const high = Math.min(...ink.map((c) => c.y));
      // on small type the bumps are smaller than his shoes
      if (parseFloat(getComputedStyle(src).fontSize) < room.H * 0.4) a.flat = high + dy - 2;
      else a.ink = ink;
      a.x0 = ink[0].x0;
      a.x1 = ink[ink.length - 1].x1;
    }
    const foot = room.H * FOOT;
    const half = room.H * HALF;
    const lo = Math.max(a.x0 + foot, half + 6);
    const hi = Math.min(a.x1 - foot, room.vw - half - 6);
    // on phones, where nothing better is left, he may stand closer under the picture
    const stand = (gap: number) => {
      for (let x = lo; x <= hi; x += 6) {
        const g = this.ground(a, x, room.H);
        const y1 = a.y + g - 3;
        const y0 = a.y + g - room.H * 1.04;
        // where the screen sticks, his head has to fit above the surface
        if (f.sticky && y0 < 0) continue;
        const hit = f.boxes.some((b) => b.el !== el && !b.el!.contains(el) && !(kind === "lead" && el.contains(b.el!)) && b.y1 > (kind === "line" && b.soft ? y1 - room.H * gap : y0) && b.y0 < y1 && b.x1 > x - half && b.x0 < x + half);
        if (!hit) a.slots.push({ x, rough: a.ink ? this.rough(a, x, foot) : 0 });
      }
    };
    stand(0.4);
    if (kind === "line" && room.H < 100 && !a.slots.length) stand(0.2);
    return a;
  }

  /** height of the surface under his feet, below the top of the element */
  ground(a: Anchor, x: number, H: number) {
    if (!a.ink) return a.flat;
    const f = H * FOOT;
    let y = Infinity;
    for (const c of a.ink) if (c.x1 > x - f && c.x0 < x + f && c.y < y) y = c.y;
    if (y < Infinity) return y;
    return a.ink.reduce((m, c) => (Math.abs(c.x0 - x) < Math.abs(m.x0 - x) ? c : m)).y;
  }
  private rough(a: Anchor, x: number, f: number) {
    const top = (p: number) => Math.min(...a.ink!.filter((c) => c.x1 > p - 4 && c.x0 < p + 4).map((c) => c.y), 9999);
    return Math.min(300, Math.abs(top(x - f) - top(x + f)));
  }

  /** where a frame is on screen when the page is scrolled to y */
  frameTop(f: Frame, y: number) {
    const t = f.top - y;
    if (!f.sticky || t > 0) return t;
    return Math.min(0, t + f.span - f.h);
  }
  /** the sticky screen has let go and its text is fading */
  gone(f: Frame, y: number, vh: number) {
    return f.fades && this.frameTop(f, y) < -0.14 * vh;
  }
  /** screen y of a surface's element, from the cache */
  topOf(a: Anchor, y: number, floor: number) {
    return a.frame ? this.frameTop(a.frame, y) + a.y : floor;
  }
  /** the same, read from the page */
  liveTop(a: Anchor, floor: number) {
    return a.el ? a.el.getBoundingClientRect().top : floor;
  }

  /** best place to stand on a surface; near = stay close to this x, otherwise the surface's own side */
  slot(a: Anchor, room: Room, want: { near?: number; at?: number }): Slot | null {
    const s = a.slots.filter((p) => p.x < room.right - room.H * HALF);
    if (!s.length) return null;
    const goal = want.near ?? s[0].x + (s[s.length - 1].x - s[0].x) * (want.at ?? a.side);
    let best = s[0];
    let cost = Infinity;
    for (const p of s) {
      const c = Math.abs(p.x - goal) + p.rough * 1.2;
      if (c < cost) (cost = c), (best = p);
    }
    return best;
  }

  /** the stop the visitor is reading: which section holds this line of the window */
  stationAt(docY: number) {
    let best: Frame | null = null;
    for (const f of this.frames) if (docY >= f.top && docY < f.top + f.span) best = f;
    return best?.station ?? null;
  }

  /** everything on screen that a bubble should stay off */
  boxesOnScreen(y: number, vh: number) {
    const out: Box[] = [];
    for (const f of this.frames) {
      const t = this.frameTop(f, y);
      if (t > vh || t + f.h < 0 || this.gone(f, y, vh)) continue;
      for (const b of f.boxes) out.push({ ...b, y0: b.y0 + t, y1: b.y1 + t });
    }
    return out;
  }
}
