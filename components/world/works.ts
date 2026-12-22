// World 2: Works. Two islands joined by a rope bridge.
// West: a gallery of every app, each frame clickable.
// East: a small film set with one vertical screen per channel I edit for.

import {
  CanvasTexture,
  CatmullRomCurve3,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  OctahedronGeometry,
  PlaneGeometry,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { projects, edits, statusLabel } from "@/data/content";
import { C, Kit } from "./kit";
import type { Spot } from "./kit";
import { add, clapper, detail, directorChair, laptop, lathe, projector, rbox, robot, stick, studioLight } from "./models";
import type { Pose, WorldPart } from "./types";

export const CODE_AT = new Vector3(-6.5, 0, 0);
export const FILM_AT = new Vector3(6.5, 0.8, -1.2);

export function worksPoses(origin: Vector3): { code: Pose; edits: Pose } {
  const c = origin.clone().add(CODE_AT);
  const f = origin.clone().add(FILM_AT);
  return {
    code: { pos: c.clone().add(new Vector3(0, 4.6, 12.8)), look: c.clone().add(new Vector3(0, 1.2, -1.4)) },
    edits: { pos: f.clone().add(new Vector3(-0.6, 4.2, 12.4)), look: f.clone().add(new Vector3(0, 1.2, -0.6)) },
  };
}

const SCREEN_W = 360;
const SCREEN_H = 640;

export function buildWorks(kit: Kit, reduced: boolean, light: boolean): WorldPart {
  const rand = kit.rand;
  const root = new Group();
  const spin = new Group();
  root.add(spin);

  // ---------- code island ----------
  const code = new Group();
  code.position.copy(CODE_AT);
  spin.add(code);
  code.add(kit.island(5.6, 4.6, 0xb7c48a, [[0, 1.6, 2.5], [-2.6, 2.6, 0.8]]));
  // wooden deck in front of the gallery
  const deck = kit.outlined(new CylinderGeometry(2.4, 2.4, 0.07, 72), kit.mat(0xcfa77a));
  deck.position.set(0, 0.37, 1.6);
  code.add(deck);
  for (let i = -5; i <= 5; i++) {
    // the gaps between the boards
    const x = i * 0.4;
    const half = Math.sqrt(2.36 * 2.36 - x * x);
    detail(kit, code, rbox(0.018, 0.006, half * 2, 0.002), 0xa8804f, [x, 0.407, 1.6]);
  }

  const gallery = projects.filter((p) => !p.band);
  const viewer = new Vector3(0, 0, 2.2);
  const rows = [
    { items: gallery.slice(0, 6), r: 4.1, post: 0.32, step: 0.33 },
    { items: gallery.slice(6), r: 5.15, post: 1.48, step: 0.27 },
  ];
  // the two with the best screens go in the middle of the lower row
  rows[0].items = [gallery[4], gallery[2], gallery[0], gallery[1], gallery[5], gallery[3]].filter(Boolean);
  const frames: { slug: string; spot: Spot }[] = [];
  const W = 1.12;
  const H = 0.7;
  rows.forEach((row) => {
    const n = row.items.length;
    row.items.forEach((p, i) => {
      const a = (i - (n - 1) / 2) * row.step;
      const s = kit.spot(`p:${p.slug}`, code, row.post + H + 0.35);
      const tex = p.shot
        ? kit.texture(p.shot)
        : kit.textTexture([p.name, statusLabel[p.status]], { w: 512, h: 320, size: 58, bg: "#f2eee4" });
      const f = kit.frame(tex, W, H, s, row.post, C.black);
      s.group.add(f);
      s.group.position.set(viewer.x + Math.sin(a) * row.r, 0.35, viewer.z - Math.cos(a) * row.r);
      s.group.rotation.y = -a;
      s.baseY = 0.35;
      frames.push({ slug: p.slug, spot: s });
    });
  });

  // a desk with a laptop, where the code gets written
  {
    const g = new Group();
    g.position.set(-2.6, 0.35, 2.6);
    add(kit, g, null, rbox(1.4, 0.08, 0.72), C.wood, [0, 0.62, 0]);
    for (const x of [-0.58, 0.58]) for (const z of [-0.26, 0.26]) add(kit, g, null, stick([x * 1.05, 0, z * 1.1], [x, 0.59, z], 0.032, 0.04), C.woodDark);
    const pc = laptop(kit, null, kit.textTexture(["$ npm run build", "✓ ready"], { w: 512, h: 310, bg: "#191815", fg: "#9fd28b", size: 50, align: "left", font: "500" }));
    pc.position.set(-0.08, 0.66, 0);
    g.add(pc);
    add(kit, g, null, lathe([[0, 0], [0.06, 0], [0.066, 0.13], [0.054, 0.13], [0.05, 0.03], [0, 0.03]], 22), C.roof, [0.52, 0.66, 0.14]);
    add(kit, g, null, new TorusGeometry(0.036, 0.011, 8, 18), C.roof, [0.592, 0.725, 0.14]);
    code.add(g);
  }

  // little bots walking a loop: "50+ bots since 2023"
  const botSpot = kit.spot("p:bots~walk", code, 0.9);
  botSpot.baseY = 0;
  const bots: Group[] = [];
  for (let i = 0; i < (light ? 3 : 5); i++) {
    const b = new Group();
    b.add(robot(kit, botSpot, i % 2 ? C.cream : 0xd9e3f0));
    b.userData.k = i / (light ? 3 : 5);
    botSpot.group.add(b);
    bots.push(b);
  }

  // ---------- rope bridge ----------
  {
    const from = new Vector3(-6.5 + 5.3, 0.3, 0.2);
    const to = new Vector3(6.5 - 4.4, 1.1, -0.9);
    const n = 12;
    const plank = rbox(0.42, 0.05, 0.9);
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      const p = from.clone().lerp(to, k);
      p.y -= Math.sin(k * Math.PI) * 0.45;
      const m = kit.outlined(plank, kit.mat(i % 2 ? C.wood : 0x94613f));
      m.position.copy(p);
      m.rotation.y = Math.atan2(to.z - from.z, to.x - from.x) * -1;
      spin.add(m);
    }
    // rope rails, hung from a post at each corner
    const yaw = Math.atan2(to.z - from.z, to.x - from.x);
    for (const side of [-1, 1]) {
      const off = new Vector3(-Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(0.42 * side);
      const pts = Array.from({ length: 13 }, (_, i) => {
        const p = from.clone().lerp(to, i / 12).add(off);
        p.y += 0.6 - Math.sin((i / 12) * Math.PI) * 0.55;
        return p;
      });
      detail(kit, spin, new TubeGeometry(new CatmullRomCurve3(pts), 48, 0.02, 8), 0xd8c39a);
      for (const i of [2, 4, 6, 8, 10]) detail(kit, spin, stick([pts[i].x, pts[i].y, pts[i].z], [pts[i].x, pts[i].y - 0.52, pts[i].z], 0.01, 0.01, 6), 0xd8c39a);
      for (const p of [pts[0], pts[12]]) add(kit, spin, null, stick([p.x, p.y - 0.75, p.z], [p.x, p.y + 0.08, p.z], 0.05, 0.045, 12), C.woodDark);
    }
  }

  // ---------- film island ----------
  const film = new Group();
  film.position.copy(FILM_AT);
  spin.add(film);
  film.add(kit.island(4.6, 3.8, 0xb9bd8c, [[0, 0.2, 2.75], [-1.75, 2.55, 0.6], [2.35, 1.95, 0.55], [-2.85, -0.5, 0.5], [2.9, 0.4, 0.75]]));
  // the studio floor: a low round stage with a light rim
  const floor = kit.outlined(new CylinderGeometry(2.6, 2.66, 0.1, 80), kit.mat(0x5a5560));
  floor.position.set(0, 0.38, 0.2);
  film.add(floor);
  detail(kit, film, new TorusGeometry(2.42, 0.018, 8, 90), 0xc9c0b4, [0, 0.434, 0.2], [Math.PI / 2, 0, 0]);

  // one tall screen per channel
  let lastDraw = -1;
  let clipAt = 0; // where the playhead is inside the active clip, 0..1
  const paint = (s: { canvas: HTMLCanvasElement; tex: CanvasTexture }, src: CanvasImageSource) => {
    s.canvas.getContext("2d")!.drawImage(src, 0, 0, s.canvas.width, s.canvas.height);
    s.tex.needsUpdate = true;
  };
  const screens: { id: string; spot: Spot; canvas: HTMLCanvasElement; tex: CanvasTexture;  glow: MeshBasicMaterial; video?: HTMLVideoElement; poster?: HTMLImageElement; src?: string }[] = [];
  edits.forEach((e, i) => {
    const s = kit.spot(`e:${e.id}`, film, 2.4);
    const a = (i - 1.5) * 0.42;
    s.group.position.set(Math.sin(a) * 2.6, 0.43, 0.9 - Math.cos(a) * 2.6);
    s.group.rotation.y = -a;
    s.baseY = 0.43;
    const canvas = document.createElement("canvas");
    canvas.width = SCREEN_W;
    canvas.height = SCREEN_H;
    const tex = new CanvasTexture(canvas);
    tex.colorSpace = SRGBColorSpace;
    kit.textures.push(tex);
    const sw = 0.86;
    const sh = sw * (16 / 9);
    add(kit, s.group, s, rbox(sw + 0.1, sh + 0.1, 0.08, 0.03), C.black, [0, 0.55 + sh / 2, 0]);
    const pic = new Mesh(new PlaneGeometry(sw, sh), new MeshBasicMaterial({ map: tex }));
    pic.position.set(0, 0.55 + sh / 2, 0.0415);
    s.group.add(pic);
    kit.hit(s, pic);
    // colored label strip, like an After Effects layer color
    detail(kit, s.group, rbox(sw + 0.1, 0.075, 0.085, 0.02), new MeshBasicMaterial({ color: e.color }), [0, 0.445, 0]);
    add(kit, s.group, null, stick([0, 0.06, -0.02], [0, 0.56, -0.02], 0.045, 0.04, 18), C.black);
    add(kit, s.group, null, lathe([[0, 0], [0.3, 0], [0.29, 0.035], [0.1, 0.07], [0, 0.07]], 40), C.black);
    // the clip under the playhead gets a rim in its layer color
    const glowMat = new MeshBasicMaterial({ color: e.color, transparent: true, opacity: 0 });
    detail(kit, s.group, rbox(sw + 0.22, sh + 0.22, 0.05, 0.02), glowMat, [0, 0.55 + sh / 2, -0.012]);
    const scr: (typeof screens)[number] = { id: e.id, spot: s, canvas, tex, glow: glowMat, src: e.video };
    if (e.poster) {
      const img = new Image();
      img.onload = () => {
        paint(scr, img);
        lastDraw = -1;
      };
      img.src = e.poster;
      scr.poster = img;
    } else {
      drawCard(canvas, e.name, e.kind, e.color);
      tex.needsUpdate = true;
    }
    screens.push(scr);
  });

  const reels: Group[] = [];
  // set dressing: clapperboard, director chair, a spotlight, a film reel
  {
    const clap = clapper(kit, ["WYNA EDITS", "SCENE 4  TAKE 25"]);
    clap.position.set(2.05, 0.35, 2.35);
    clap.rotation.set(-0.16, -0.35, 0);
    film.add(clap);
    const chair = directorChair(kit);
    chair.position.set(-1.75, 0.35, 2.55);
    chair.rotation.y = 2.5;
    film.add(chair);
    const lamp = studioLight(kit);
    lamp.position.set(-2.85, 0.35, -0.5);
    lamp.rotation.y = 0.95;
    film.add(lamp);
    const pro = projector(kit);
    pro.group.position.set(3.05, 0.35, 0.5);
    pro.group.rotation.y = 0.45;
    film.add(pro.group);
    reels.push(...pro.reels);
  }

  // trees for both islands
  const trees: Group[] = [];
  for (const [g, pts] of [
    [code, [[-4.4, -1.6, 1], [4.6, -1.0, 0.85], [-3.9, 2.9, 0.75], [4.2, 2.6, 0.9]]],
    [film, [[-1.9, -3.2, 0.9], [3.3, -1.9, 0.9], [3.6, 2.0, 0.7]]],
  ] as [Group, number[][]][]) {
    for (const [x, z, s] of pts) {
      const t = kit.tree(s);
      t.position.set(x, 0.35, z);
      g.add(t);
      trees.push(t);
    }
  }

  // confetti of floating keyframe diamonds around the film island
  const diamonds: Group[] = [];
  if (!light) {
    const dg = new OctahedronGeometry(0.1).scale(0.8, 1.2, 0.5);
    edits.forEach((e) => {
      for (let i = 0; i < 3; i++) {
        const m = kit.outlined(dg, kit.mat(parseInt(e.color.slice(1), 16)));
        m.position.set((rand() - 0.5) * 7, 2.9 + rand() * 1.2, -2.4 - rand() * 1.4);
        m.userData.base = m.position.y;
        m.userData.ph = rand() * 6;
        film.add(m);
        diamonds.push(m);
      }
    });
  }

  let active: string | null = edits[0].id;

  // The timeline's playhead owns the clock. The video only follows it, so
  // scrubbing the timeline scrubs the footage.
  function follow(s: (typeof screens)[number]) {
    if (!s.video) {
      const v = document.createElement("video");
      v.muted = true;
      v.playsInline = true;
      v.preload = "auto";
      v.src = s.src!;
      s.video = v;
    }
    const v = s.video;
    if (v.readyState < 1) return;
    const want = clipAt * v.duration;
    const off = want - v.currentTime;
    const moving = !reduced && performance.now() - movedAt < 160;
    if (Math.abs(off) > (moving ? 0.25 : 0.04) && !v.seeking) v.currentTime = Math.min(want, v.duration - 0.05);
    if (moving && v.paused) v.play().catch(() => {});
    else if (!moving && !v.paused) v.pause();
    if (v.readyState >= 2) paint(s, v);
  }
  let movedAt = 0;

  return {
    root,
    spin,
    setActive(key, at = 0) {
      if (key !== active) {
        const old = screens.find((s) => s.id === active);
        old?.video?.pause();
        lastDraw = -1;
      }
      if (at !== clipAt) movedAt = performance.now();
      active = key;
      clipAt = at;
    },
    update(t, dt, night, near) {
      if (!near) {
        for (const s of screens) s.video?.pause();
        return;
      }
      for (const s of screens) {
        const on = s.id === active;
        s.glow.opacity += ((on ? 1 : 0) - s.glow.opacity) * Math.min(1, dt * 6);
        const sc = s.spot.group.scale.x + ((on ? 1.08 : 1) - s.spot.group.scale.x) * Math.min(1, dt * 6);
        s.spot.group.scale.setScalar(sc);
      }
      const q = Math.floor(t * 30);
      if (q !== lastDraw) {
        lastDraw = q;
        const s = screens.find((x) => x.id === active);
        if (s?.src) follow(s);
      }
      if (reduced) return;
      bots.forEach((b, i) => {
        const k = (b.userData.k + t * 0.035) % 1;
        const a = k * Math.PI * 2;
        b.position.set(Math.cos(a) * 1.5, 0.37 + Math.abs(Math.sin(t * 8 + i)) * 0.04, 1.7 + Math.sin(a) * 0.9);
        b.rotation.y = -a + Math.PI;
      });
      reels.forEach((r, i) => (r.rotation.z = t * (i ? -2 : 1.5)));
      diamonds.forEach((d) => {
        d.rotation.y = t * 1.5 + d.userData.ph;
        d.position.y = d.userData.base + Math.sin(t + d.userData.ph) * 0.15;
      });
      trees.forEach((tr) => (tr.rotation.z = Math.sin(t * 1.1 + tr.userData.phase) * 0.025));
      void night;
    },
  };
}

// A title card for a channel whose footage is not on the site.
function drawCard(c: HTMLCanvasElement, name: string, kind: string, color: string) {
  const x = c.getContext("2d")!;
  const w = c.width;
  const h = c.height;
  const family = getComputedStyle(document.body).fontFamily;
  x.fillStyle = color;
  x.fillRect(0, 0, w, h);
  x.fillStyle = "#191815";
  x.fontStretch = "condensed";
  x.font = `800 ${w * 0.165}px ${family}`;
  name.split(" ").forEach((word, n) => x.fillText(word, w * 0.08, h * 0.17 + n * w * 0.16));
  x.fontStretch = "normal";
  x.font = `500 ${w * 0.09}px ${family}`;
  x.fillText(kind, w * 0.08, h * 0.94);
}
