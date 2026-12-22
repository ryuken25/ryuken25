// World 2: Works. Two islands joined by a rope bridge.
// West: a gallery of every app, each frame clickable.
// East: a small film set with one vertical screen per channel I edit for.

import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  SphereGeometry,
  Vector3,
} from "three";
import { projects, edits, statusLabel } from "@/data/content";
import { C, Kit } from "./kit";
import type { Spot } from "./kit";
import type { Pose, WorldPart } from "./types";

export const CODE_AT = new Vector3(-6.5, 0, 0);
export const FILM_AT = new Vector3(6.5, 0.8, -1.2);

export function worksPoses(origin: Vector3): { code: Pose; edits: Pose } {
  const c = origin.clone().add(CODE_AT);
  const f = origin.clone().add(FILM_AT);
  return {
    code: { pos: c.clone().add(new Vector3(0, 4.6, 12.8)), look: c.clone().add(new Vector3(0, 1.2, -1.4)) },
    edits: { pos: f.clone().add(new Vector3(-0.6, 3.6, 10.4)), look: f.clone().add(new Vector3(0, 1.2, -0.6)) },
  };
}

const SCREEN_W = 90;
const SCREEN_H = 160;

export function buildWorks(kit: Kit, reduced: boolean, light: boolean): WorldPart {
  const rand = kit.rand;
  const root = new Group();
  const spin = new Group();
  root.add(spin);

  // ---------- code island ----------
  const code = new Group();
  code.position.copy(CODE_AT);
  spin.add(code);
  code.add(kit.island(5.6, 4.6, 0xb7c48a));
  // wooden deck in front of the gallery
  const deck = new Mesh(new CylinderGeometry(2.4, 2.4, 0.06, 24), kit.mat(0xcfa77a));
  deck.position.set(0, 0.38, 1.6);
  deck.receiveShadow = kit.shadows;
  code.add(deck);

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
    const desk = kit.outlined(new BoxGeometry(1.2, 0.08, 0.6), kit.mat(C.wood));
    desk.position.set(-2.6, 0.95, 2.6);
    code.add(desk);
    for (const [x, z] of [[-0.52, -0.24], [0.52, -0.24], [-0.52, 0.24], [0.52, 0.24]]) {
      const leg = new Mesh(new BoxGeometry(0.06, 0.6, 0.06), kit.mat(C.woodDark));
      leg.position.set(-2.6 + x, 0.65, 2.6 + z);
      code.add(leg);
    }
    const base = kit.outlined(new BoxGeometry(0.5, 0.03, 0.34), kit.mat(0x3a3835));
    base.position.set(-2.6, 1.005, 2.62);
    code.add(base);
    const lid = kit.outlined(new BoxGeometry(0.5, 0.32, 0.02), kit.mat(0x3a3835));
    lid.position.set(-2.6, 1.17, 2.45);
    lid.rotation.x = -0.25;
    code.add(lid);
    const scr = new Mesh(
      new PlaneGeometry(0.44, 0.27),
      new MeshBasicMaterial({ map: kit.textTexture(["$ npm run build", "✓ ready"], { w: 256, h: 160, bg: "#191815", fg: "#9fd28b", size: 26, align: "left", font: "500" }) })
    );
    scr.position.set(-2.6, 1.17, 2.462);
    scr.rotation.x = -0.25;
    code.add(scr);
    const mug = kit.outlined(new CylinderGeometry(0.06, 0.06, 0.12, 10), kit.mat(C.roof));
    mug.position.set(-2.2, 1.05, 2.7);
    code.add(mug);
  }

  // little bots walking a loop: "50+ bots since 2023"
  const botSpot = kit.spot("p:bots~walk", code, 0.9);
  botSpot.baseY = 0;
  const bots: Group[] = [];
  for (let i = 0; i < (light ? 3 : 5); i++) {
    const b = new Group();
    const body = kit.spotPart(botSpot, new BoxGeometry(0.26, 0.22, 0.22), kit.mat(i % 2 ? C.cream : 0xd9e3f0));
    body.position.y = 0.2;
    b.add(body);
    const head = kit.spotPart(botSpot, new BoxGeometry(0.2, 0.15, 0.17), kit.mat(C.black));
    head.position.y = 0.4;
    b.add(head);
    const eye = new Mesh(new PlaneGeometry(0.12, 0.04), new MeshBasicMaterial({ color: 0x9fd28b }));
    eye.position.set(0, 0.41, 0.087);
    b.add(eye);
    const ant = new Mesh(new CylinderGeometry(0.01, 0.01, 0.12, 4), kit.mat(C.ink));
    ant.position.y = 0.53;
    b.add(ant);
    const bulb = new Mesh(new SphereGeometry(0.03, 8, 6), new MeshBasicMaterial({ color: 0xff3b30 }));
    bulb.position.y = 0.6;
    b.add(bulb);
    b.userData.k = i / (light ? 3 : 5);
    botSpot.group.add(b);
    bots.push(b);
  }

  // ---------- rope bridge ----------
  {
    const from = new Vector3(-6.5 + 5.3, 0.3, 0.2);
    const to = new Vector3(6.5 - 4.4, 1.1, -0.9);
    const n = 12;
    const plank = new BoxGeometry(0.3, 0.05, 0.8);
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      const p = from.clone().lerp(to, k);
      p.y -= Math.sin(k * Math.PI) * 0.45;
      const m = new Mesh(plank, kit.mat(i % 2 ? C.wood : C.woodDark));
      m.position.copy(p);
      m.rotation.y = Math.atan2(to.z - from.z, to.x - from.x) * -1;
      spin.add(m);
    }
  }

  // ---------- film island ----------
  const film = new Group();
  film.position.copy(FILM_AT);
  spin.add(film);
  film.add(kit.island(4.6, 3.8, 0xc9b48f));
  const floor = new Mesh(new CircleGeometry(2.6, 28), kit.mat(0x3a3835));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.36, 0.2);
  floor.receiveShadow = kit.shadows;
  film.add(floor);

  // one tall screen per channel
  let lastDraw = -1;
  let clipAt = 0; // where the playhead is inside the active clip, 0..1
  const paint = (s: { canvas: HTMLCanvasElement; tex: CanvasTexture }, src: CanvasImageSource) => {
    s.canvas.getContext("2d")!.drawImage(src, 0, 0, s.canvas.width, s.canvas.height);
    s.tex.needsUpdate = true;
  };
  const screens: { id: string; spot: Spot; canvas: HTMLCanvasElement; tex: CanvasTexture; look: string; glow: MeshBasicMaterial; video?: HTMLVideoElement; poster?: HTMLImageElement; src?: string }[] = [];
  edits.forEach((e, i) => {
    const s = kit.spot(`e:${e.id}`, film, 2.4);
    const a = (i - 1.5) * 0.42;
    s.group.position.set(Math.sin(a) * 2.6, 0.36, 0.9 - Math.cos(a) * 2.6);
    s.group.rotation.y = -a;
    s.baseY = 0.36;
    const canvas = document.createElement("canvas");
    const res = e.video ? 4 : 1; // real footage needs real pixels
    canvas.width = SCREEN_W * res;
    canvas.height = SCREEN_H * res;
    const tex = new CanvasTexture(canvas);
    tex.colorSpace = SRGBColorSpace;
    kit.textures.push(tex);
    const sw = 0.86;
    const sh = sw * (16 / 9);
    const frame = kit.spotPart(s, new BoxGeometry(sw + 0.1, sh + 0.1, 0.07), kit.mat(C.black));
    frame.position.y = 0.55 + sh / 2;
    const pic = new Mesh(new PlaneGeometry(sw, sh), new MeshBasicMaterial({ map: tex }));
    pic.position.set(0, 0.55 + sh / 2, 0.04);
    s.group.add(pic);
    kit.hit(s, pic);
    // colored label strip, like an After Effects layer color
    const strip = new Mesh(new PlaneGeometry(sw + 0.1, 0.08), new MeshBasicMaterial({ color: e.color }));
    strip.position.set(0, 0.55 - 0.08, 0.04);
    s.group.add(strip);
    const stand = kit.outlined(new CylinderGeometry(0.03, 0.03, 0.6, 6), kit.mat(C.black));
    stand.position.y = 0.3;
    s.group.add(stand);
    const foot = kit.outlined(new CylinderGeometry(0.22, 0.25, 0.05, 12), kit.mat(C.black));
    foot.position.y = 0.03;
    s.group.add(foot);
    const glowMat = new MeshBasicMaterial({ color: e.color, transparent: true, opacity: 0 });
    const halo = new Mesh(new PlaneGeometry(sw + 0.3, sh + 0.3), glowMat);
    halo.position.set(0, 0.55 + sh / 2, -0.06);
    s.group.add(halo);
    const scr: (typeof screens)[number] = { id: e.id, spot: s, canvas, tex, look: e.look, glow: glowMat, src: e.video };
    if (e.poster) {
      const img = new Image();
      img.onload = () => {
        paint(scr, img);
        lastDraw = -1;
      };
      img.src = e.poster;
      scr.poster = img;
    } else {
      drawLook(scr.canvas, scr.look, 0.6);
      tex.needsUpdate = true;
    }
    screens.push(scr);
  });

  const reels: Group[] = [];
  // set dressing: clapperboard, director chair, a spotlight, a film reel
  {
    const clap = new Group();
    const board = kit.outlined(new BoxGeometry(0.5, 0.36, 0.04), kit.mat(C.black));
    clap.add(board);
    const stick = kit.outlined(new BoxGeometry(0.52, 0.08, 0.045), kit.mat(C.white));
    stick.position.y = 0.23;
    stick.rotation.z = 0.25;
    clap.add(stick);
    const label = new Mesh(
      new PlaneGeometry(0.44, 0.26),
      new MeshBasicMaterial({ map: kit.textTexture(["WYNA EDITS", "SCENE 4  TAKE 25"], { w: 256, h: 150, bg: "#2a2826", fg: "#f2eee4", size: 26 }) })
    );
    label.position.z = 0.022;
    clap.add(label);
    clap.position.set(1.9, 0.62, 2.3);
    clap.rotation.set(-0.3, -0.5, 0.05);
    film.add(clap);

    const chair = new Group();
    const seat = kit.outlined(new BoxGeometry(0.5, 0.05, 0.42), kit.mat(C.roof));
    seat.position.y = 0.55;
    chair.add(seat);
    const back = kit.outlined(new BoxGeometry(0.5, 0.26, 0.04), kit.mat(C.roof));
    back.position.set(0, 0.86, -0.2);
    chair.add(back);
    for (const x of [-0.22, 0.22])
      for (const z of [-0.18, 0.18]) {
        const l = new Mesh(new BoxGeometry(0.04, 0.6, 0.04), kit.mat(C.woodDark));
        l.position.set(x, 0.3, z);
        l.rotation.x = z > 0 ? 0.15 : -0.15;
        chair.add(l);
      }
    chair.position.set(-2.1, 0.36, 2.2);
    chair.rotation.y = 0.6;
    film.add(chair);

    const lamp = new Group();
    const pole = kit.outlined(new CylinderGeometry(0.03, 0.03, 1.8, 6), kit.mat(C.black));
    pole.position.y = 0.9;
    lamp.add(pole);
    const head = kit.outlined(new CylinderGeometry(0.22, 0.34, 0.4, 12), kit.mat(C.black));
    head.position.set(0, 1.85, 0.08);
    head.rotation.x = 1.0;
    lamp.add(head);
    const bulb = new Mesh(new CircleGeometry(0.28, 16), kit.glow(0xfff3d6));
    bulb.position.set(0, 1.74, 0.26);
    bulb.rotation.x = 1.0 - Math.PI / 2;
    lamp.add(bulb);
    lamp.position.set(-2.9, 0.36, 0.2);
    lamp.rotation.y = 0.7;
    film.add(lamp);

    const reel = kit.outlined(new CylinderGeometry(0.34, 0.34, 0.08, 18), kit.mat(0x9a7cf0));
    reel.rotation.x = Math.PI / 2;
    reel.position.set(2.7, 0.75, 0.6);
    film.add(reel);
    reel.userData.reel = true;
    const reel2 = kit.outlined(new CylinderGeometry(0.26, 0.26, 0.08, 18), kit.mat(0x4cc2c4));
    reel2.rotation.x = Math.PI / 2;
    reel2.position.set(2.65, 1.25, 0.55);
    film.add(reel2);
    const arm = new Mesh(new BoxGeometry(0.05, 0.9, 0.05), kit.mat(C.black));
    arm.position.set(2.7, 0.8, 0.5);
    film.add(arm);
    reels.push(reel, reel2);
  }

  // trees for both islands
  const trees: Group[] = [];
  for (const [g, pts] of [
    [code, [[-4.4, -1.6, 1], [4.6, -1.0, 0.85], [-3.9, 2.9, 0.75], [4.2, 2.6, 0.9]]],
    [film, [[-3.4, -1.6, 0.8], [3.3, -1.9, 0.9], [3.6, 2.0, 0.7]]],
  ] as [Group, number[][]][]) {
    for (const [x, z, s] of pts) {
      const t = kit.tree(s);
      t.position.set(x, 0.35, z);
      g.add(t);
      trees.push(t);
    }
  }

  // confetti of floating keyframe diamonds around the film island
  const diamonds: Mesh[] = [];
  if (!light) {
    const dg = new BufferGeometry();
    dg.setAttribute("position", new BufferAttribute(new Float32Array([0, 0.12, 0, 0.08, 0, 0, 0, -0.12, 0, -0.08, 0, 0]), 3));
    dg.setIndex([0, 1, 2, 0, 2, 3]);
    dg.computeVertexNormals();
    edits.forEach((e) => {
      for (let i = 0; i < 3; i++) {
        const m = new Mesh(dg, new MeshBasicMaterial({ color: e.color, side: 2 }));
        m.position.set((rand() - 0.5) * 7, 1.8 + rand() * 2.2, -2 + (rand() - 0.5) * 3);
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
        s.glow.opacity += ((on ? 0.32 : 0) - s.glow.opacity) * Math.min(1, dt * 6);
        const sc = s.spot.group.scale.x + ((on ? 1.08 : 1) - s.spot.group.scale.x) * Math.min(1, dt * 6);
        s.spot.group.scale.setScalar(sc);
      }
      const q = Math.floor(t * 30);
      if (q !== lastDraw) {
        lastDraw = q;
        const s = screens.find((x) => x.id === active);
        if (s?.src) follow(s);
        else if (s) {
          drawLook(s.canvas, s.look, reduced ? 0.6 : (t * 0.35) % 1);
          s.tex.needsUpdate = true;
        }
      }
      if (reduced) return;
      bots.forEach((b, i) => {
        const k = (b.userData.k + t * 0.035) % 1;
        const a = k * Math.PI * 2;
        b.position.set(Math.cos(a) * 1.5, 0.37 + Math.abs(Math.sin(t * 8 + i)) * 0.04, 1.7 + Math.sin(a) * 0.9);
        b.rotation.y = -a + Math.PI;
      });
      reels.forEach((r, i) => (r.rotation.y = t * (i ? -2 : 1.5)));
      diamonds.forEach((d) => {
        d.rotation.y = t * 1.5 + d.userData.ph;
        d.position.y = d.userData.base + Math.sin(t + d.userData.ph) * 0.15;
      });
      trees.forEach((tr) => (tr.rotation.z = Math.sin(t * 1.1 + tr.userData.phase) * 0.025));
      void night;
    },
  };
}

// Tiny looping "renders" for each channel, drawn into a 9:16 canvas.
function drawLook(c: HTMLCanvasElement, look: string, k: number) {
  const x = c.getContext("2d")!;
  const w = c.width;
  const h = c.height;
  x.fillStyle = "#111";
  x.fillRect(0, 0, w, h);
  if (look === "clip") {
    const cut = k < 0.5;
    x.fillStyle = cut ? "#f0a88a" : "#93ad6b";
    x.fillRect(6, 18, w - 12, h - 52);
    x.fillStyle = "#191815";
    x.beginPath();
    x.arc(w / 2, 62, 14, 0, Math.PI * 2);
    x.fill();
    x.fillRect(w / 2 - 18, 80, 36, 40);
    x.fillStyle = "#f7f3ea";
    x.fillRect(10, h - 50, w - 20, 10);
    x.fillStyle = "#555";
    x.fillRect(8, h - 20, w - 16, 4);
    x.fillStyle = "#ff3b30";
    x.fillRect(8, h - 20, (w - 16) * k, 4);
  } else if (look === "sketch") {
    x.fillStyle = "#fbf7ee";
    x.fillRect(0, 0, w, h);
    x.strokeStyle = "#191815";
    x.lineWidth = 3;
    x.lineCap = "round";
    const p = Math.min(1, k * 1.6);
    x.beginPath();
    x.arc(w / 2, 86, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
    x.stroke();
    if (p > 0.5) {
      x.beginPath();
      x.moveTo(w / 2, 60);
      x.lineTo(w / 2, 44);
      x.stroke();
      x.fillStyle = "#1f3fb4";
      x.beginPath();
      x.arc(w / 2, 40, 5, 0, Math.PI * 2);
      x.fill();
      x.fillStyle = "#191815";
      x.beginPath();
      x.arc(w / 2 - 9, 82, 3, 0, Math.PI * 2);
      x.arc(w / 2 + 9, 82, 3, 0, Math.PI * 2);
      x.fill();
    }
    if (p > 0.8) {
      x.beginPath();
      x.arc(w / 2, 92, 9, 0.2, Math.PI - 0.2);
      x.stroke();
    }
    // a 3D cube next to the 2D drawing
    x.save();
    x.translate(w / 2 + 22, 128);
    x.rotate(k * Math.PI * 2);
    x.fillStyle = "#e2b93b";
    x.fillRect(-9, -9, 18, 18);
    x.strokeRect(-9, -9, 18, 18);
    x.restore();
  } else if (look === "clay") {
    x.fillStyle = "#f4d9c8";
    x.fillRect(0, 0, w, h);
    const sq = Math.sin(k * Math.PI * 4);
    const blobs: [number, number, number, string][] = [
      [w / 2, 95, 26, "#e99f8f"],
      [w / 2 - 22, 130, 12, "#f0c96a"],
      [w / 2 + 24, 128, 10, "#4cc2c4"],
    ];
    blobs.forEach(([bx, by, r, col], i) => {
      x.fillStyle = col;
      x.beginPath();
      const s = i === 0 ? sq * 0.12 : -sq * 0.1;
      x.ellipse(bx, by - (i === 0 ? sq * 4 : 0), r * (1 - s), r * (1 + s), 0, 0, Math.PI * 2);
      x.fill();
    });
    x.fillStyle = "#191815";
    x.beginPath();
    x.arc(w / 2 - 8, 90 - sq * 4, 3, 0, Math.PI * 2);
    x.arc(w / 2 + 8, 90 - sq * 4, 3, 0, Math.PI * 2);
    x.fill();
  } else {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#3d3a6b");
    g.addColorStop(0.6, "#e7a07f");
    x.fillStyle = g;
    x.fillRect(0, 20, w, h - 60);
    x.fillStyle = "#ffd9a8";
    x.beginPath();
    x.arc(w / 2, 100 - k * 18, 18, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = "#222";
    x.beginPath();
    x.ellipse(w / 2, 122, w * 0.7, 18, 0, Math.PI, 0);
    x.fill();
    x.fillRect(0, 120, w, h - 160);
    x.strokeStyle = "rgba(255,255,255,0.7)";
    x.lineWidth = 1;
    x.beginPath();
    x.moveTo(w / 2, 70 - k * 18);
    x.lineTo(w / 2, 82 - k * 18);
    x.moveTo(w / 2 - 6, 76 - k * 18);
    x.lineTo(w / 2 + 6, 76 - k * 18);
    x.stroke();
  }
  // title safe guide
  x.strokeStyle = "rgba(255,255,255,0.25)";
  x.setLineDash([3, 3]);
  x.strokeRect(8, 12, w - 16, h - 24);
  x.setLineDash([]);
}
