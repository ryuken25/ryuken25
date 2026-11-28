// World 3: Experience and About. A chain of small islands at night, one per
// year, tied together by a string of paper lanterns. The timeline playhead
// moves the camera from island to island.

import {
  BoxGeometry,
  CatmullRomCurve3,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { C, Kit } from "./kit";
import { logiSketch } from "./home";
import type { Pose, WorldPart } from "./types";

import { YEARS } from "./path";

const SPACING = 7.2;
export function isletAt(i: number) {
  return new Vector3(i * SPACING, Math.sin(i * 0.8) * 0.9 + i * 0.35, -Math.sin(i * 1.1) * 2.2);
}

// Continuous island index for a year, with a pause on each island.
export function yearIndex(year: number) {
  const y = Math.min(YEARS[YEARS.length - 1], Math.max(YEARS[0], year));
  let i = 0;
  while (i < YEARS.length - 2 && y >= YEARS[i + 1]) i++;
  const f = (y - YEARS[i]) / (YEARS[i + 1] - YEARS[i]);
  const k = f < 0.35 ? 0 : f > 0.85 ? 1 : (f - 0.35) / 0.5;
  const s = k * k * (3 - 2 * k);
  return i + Math.min(1, s);
}

export function storyPose(origin: Vector3, year: number, mobile: boolean): Pose {
  const f = yearIndex(year);
  const i = Math.floor(f);
  const a = isletAt(i);
  const b = isletAt(Math.min(YEARS.length - 1, i + 1));
  const c = a.lerp(b, f - i).add(origin);
  return {
    pos: c.clone().add(new Vector3(-0.8, mobile ? 5.4 : 4.4, mobile ? 13.5 : 11.2)),
    look: c.clone().add(new Vector3(0, 1.1, 0)),
  };
}

export function buildStory(kit: Kit, reduced: boolean, light: boolean): WorldPart {
  const root = new Group();
  const spin = new Group();
  root.add(spin);
  const rand = kit.rand;
  const tops = [0x8fa6c9, 0x93ad6b, 0xa9b88a, 0xc4a3c9, 0x93ad6b, 0xb7c48a];
  const islets: Group[] = [];

  YEARS.forEach((y, i) => {
    const g = new Group();
    g.position.copy(isletAt(i));
    g.add(kit.island(2.5, 2.6, tops[i]));
    spin.add(g);
    islets.push(g);

    // year sign, clickable
    const s = kit.spot(`y:${y}`, g, 1.9);
    s.group.position.set(-1.25, 0.35, 1.0);
    s.group.rotation.y = 0.35;
    s.baseY = 0.35;
    const label = y === 2027 ? "Now" : String(y);
    const tex = kit.textTexture([label], { w: 256, h: 128, size: 82, bg: "#f2eee4", fg: "#191815" });
    const board = kit.spotPart(s, new BoxGeometry(1.1, 0.55, 0.08), kit.mat(C.wood));
    board.position.y = 1.1;
    const face = new Mesh(new PlaneGeometry(1.0, 0.47), new MeshBasicMaterial({ map: tex }));
    face.position.set(0, 1.1, 0.045);
    s.group.add(face);
    kit.hit(s, face);
    const post = kit.outlined(new BoxGeometry(0.08, 0.85, 0.08), kit.mat(C.woodDark));
    post.position.y = 0.42;
    s.group.add(post);
  });

  const prop = (i: number, id: string, x: number, z: number, h = 1.2) => {
    const s = kit.spot(id, islets[i], h);
    s.group.position.set(x, 0.35, z);
    s.baseY = 0.35;
    return s;
  };
  const gold = 0xe2b93b;

  // 2020: a trophy on a little school desk
  {
    const s = prop(0, "y:2020", 0.6, -0.2, 1.6);
    const desk = kit.spotPart(s, new BoxGeometry(1.0, 0.08, 0.6), kit.mat(C.wood));
    desk.position.y = 0.62;
    for (const x of [-0.42, 0.42]) {
      const leg = new Mesh(new BoxGeometry(0.06, 0.6, 0.5), kit.mat(C.woodDark));
      leg.position.set(x, 0.3, 0);
      s.group.add(leg);
    }
    const base = kit.spotPart(s, new BoxGeometry(0.3, 0.1, 0.3), kit.mat(C.black));
    base.position.y = 0.71;
    const stem = kit.spotPart(s, new CylinderGeometry(0.04, 0.06, 0.2, 8), kit.mat(gold));
    stem.position.y = 0.86;
    const cup = kit.spotPart(s, new CylinderGeometry(0.22, 0.1, 0.32, 14), kit.mat(gold));
    cup.position.y = 1.12;
    for (const x of [-0.24, 0.24]) {
      const h = new Mesh(new TorusGeometry(0.08, 0.02, 6, 12), kit.mat(gold));
      h.position.set(x, 1.14, 0);
      h.rotation.y = Math.PI / 2;
      s.group.add(h);
    }
    const two = new Mesh(new PlaneGeometry(0.2, 0.2), new MeshBasicMaterial({ map: kit.textTexture(["2"], { w: 64, h: 64, size: 48, bg: "#e2b93b" }) }));
    two.position.set(0, 1.12, 0.21);
    s.group.add(two);
  }

  // 2023: a laptop and the first bots
  const bots2023: Group[] = [];
  {
    const s = prop(1, "y:2023", 0.5, -0.3, 1.4);
    const base = kit.spotPart(s, new BoxGeometry(0.8, 0.05, 0.55), kit.mat(0x3a3835));
    base.position.y = 0.05;
    const lid = kit.spotPart(s, new BoxGeometry(0.8, 0.52, 0.04), kit.mat(0x3a3835));
    lid.position.set(0, 0.32, -0.27);
    lid.rotation.x = -0.2;
    const scr = new Mesh(
      new PlaneGeometry(0.72, 0.44),
      new MeshBasicMaterial({ map: kit.textTexture(["client #1", "invoice sent"], { w: 256, h: 160, bg: "#191815", fg: "#9fd28b", size: 28, font: "500" }) })
    );
    scr.position.set(0, 0.32, -0.245);
    scr.rotation.x = -0.2;
    s.group.add(scr);
    for (let i = 0; i < 3; i++) {
      const b = new Group();
      const body = kit.spotPart(s, new BoxGeometry(0.18, 0.16, 0.16), kit.mat(i === 1 ? C.cream : 0xd9e3f0));
      body.position.y = 0.08;
      b.add(body);
      const head = kit.spotPart(s, new BoxGeometry(0.14, 0.1, 0.12), kit.mat(C.black));
      head.position.y = 0.22;
      b.add(head);
      const eye = new Mesh(new PlaneGeometry(0.09, 0.03), new MeshBasicMaterial({ color: 0x9fd28b }));
      eye.position.set(0, 0.22, 0.062);
      b.add(eye);
      b.position.set(-0.7 + i * 0.35, 0, 0.55);
      b.userData.ph = i;
      s.group.add(b);
      bots2023.push(b);
    }
  }

  // 2024: supply chain crates and a certificate
  {
    const s = prop(2, "y:2024", 0.5, -0.2, 1.4);
    const crate = new BoxGeometry(0.42, 0.42, 0.42);
    [
      [0, 0.21, 0],
      [0.46, 0.21, 0.05],
      [0.22, 0.63, 0.02],
      [-0.46, 0.21, 0.1],
    ].forEach(([x, y, z], i) => {
      const c = kit.spotPart(s, crate, kit.mat(i % 2 ? C.wood : 0xc89a6a));
      c.position.set(x, y, z);
      c.rotation.y = (rand() - 0.5) * 0.4;
    });
    const cert = kit.frame(kit.textTexture(["Certified", "Supply Chain", "Associate"], { w: 320, h: 240, size: 40 }), 0.7, 0.52, undefined, 0.5, gold);
    cert.position.set(-1.0, 0, -0.8);
    cert.rotation.y = 0.3;
    s.group.add(cert);
  }

  // 2025: Mellogang, a film camera and a softbox
  const rec = new MeshBasicMaterial({ color: 0xff3b30 });
  {
    const s = prop(3, "y:2025", 0.4, -0.2, 1.7);
    const body = kit.spotPart(s, new BoxGeometry(0.5, 0.36, 0.3), kit.mat(C.black));
    body.position.y = 1.02;
    const lens = kit.spotPart(s, new CylinderGeometry(0.11, 0.13, 0.3, 14), kit.mat(0x3a3835));
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 1.0, 0.28);
    const r = new Mesh(new SphereGeometry(0.03, 8, 6), rec);
    r.position.set(0.18, 1.14, 0.16);
    s.group.add(r);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const leg = kit.spotPart(s, new CylinderGeometry(0.025, 0.025, 1.0, 6), kit.mat(C.woodDark));
      leg.position.set(Math.sin(a) * 0.22, 0.42, Math.cos(a) * 0.22);
      leg.rotation.set(Math.cos(a) * 0.32, 0, -Math.sin(a) * 0.32);
    }
    s.group.rotation.y = -0.5;
    const box = new Group();
    const pole = kit.outlined(new CylinderGeometry(0.025, 0.025, 1.4, 6), kit.mat(C.black));
    pole.position.y = 0.7;
    box.add(pole);
    const head = kit.outlined(new BoxGeometry(0.62, 0.5, 0.16), kit.mat(C.black));
    head.position.y = 1.55;
    head.rotation.x = 0.15;
    box.add(head);
    const diff = new Mesh(new PlaneGeometry(0.52, 0.4), kit.glow(0xfff3d6));
    diff.position.set(0, 1.56, 0.085);
    diff.rotation.x = 0.15;
    box.add(diff);
    const diffBase = new Mesh(new PlaneGeometry(0.52, 0.4), kit.mat(0xe9e4da));
    diffBase.position.set(0, 1.56, 0.082);
    diffBase.rotation.x = 0.15;
    box.add(diffBase);
    box.position.set(1.4, 0.35, -0.9);
    box.rotation.y = -0.5;
    islets[3].add(box);
  }

  // 2026: graduation cap on a stack of books, plus the web dev certificate
  const cap = new Group();
  {
    const s = prop(4, "y:2026", 0.5, -0.2, 1.4);
    [C.blue, C.roof, C.cream].forEach((c, i) => {
      const b = kit.spotPart(s, new BoxGeometry(0.7 - i * 0.06, 0.14, 0.5 - i * 0.04), kit.mat(c));
      b.position.y = 0.07 + i * 0.14;
      b.rotation.y = (rand() - 0.5) * 0.4;
    });
    const top = kit.spotPart(s, new BoxGeometry(0.6, 0.03, 0.6), kit.mat(C.black));
    top.position.y = 0.16;
    top.rotation.y = Math.PI / 4;
    cap.add(top);
    const crown = kit.spotPart(s, new CylinderGeometry(0.2, 0.22, 0.14, 12), kit.mat(C.black));
    crown.position.y = 0.08;
    cap.add(crown);
    const tassel = new Mesh(new CylinderGeometry(0.012, 0.012, 0.22, 4), kit.mat(gold));
    tassel.position.set(0.24, 0.07, 0.0);
    cap.add(tassel);
    s.group.add(cap);
    cap.position.y = 0.43;
    const cert = kit.frame(kit.textTexture(["S.Kom", "Information", "Systems"], { w: 320, h: 240, size: 42 }), 0.7, 0.52, undefined, 0.5, gold);
    cert.position.set(-1.05, 0, -0.75);
    cert.rotation.y = 0.35;
    s.group.add(cert);
  }

  // Now: the about island. Portrait, Ben the cat, and Logi on an easel.
  const ben = new Group();
  {
    const s = prop(5, "about", 0.35, -0.5, 2.2);
    const pic = kit.frame(kit.texture("/arya.jpg"), 0.9, 1.2, s, 0.5, C.black);
    s.group.add(pic);
    s.group.rotation.y = -0.15;
    const sb = prop(5, "ben", 1.45, 0.5, 0.9);
    const body = kit.spotPart(sb, new SphereGeometry(0.26, 14, 10), kit.mat(C.cat));
    body.scale.set(1, 1.15, 0.9);
    body.position.y = 0.28;
    const head = kit.spotPart(sb, new SphereGeometry(0.18, 14, 10), kit.mat(C.cat));
    head.position.set(0, 0.64, 0.07);
    for (const x of [-0.1, 0.1]) {
      const ear = kit.spotPart(sb, new ConeGeometry(0.06, 0.13, 4), kit.mat(C.catDark));
      ear.position.set(x, 0.81, 0.05);
      ear.rotation.z = -x * 2;
      const eye = new Mesh(new SphereGeometry(0.022, 8, 6), kit.mat(C.ink));
      eye.position.set(x * 0.7, 0.67, 0.23);
      sb.group.add(eye);
    }
    sb.group.rotation.y = -0.6;
    ben.add(sb.group);
    islets[5].add(ben);
    ben.position.copy(sb.group.position);
    sb.group.position.set(0, 0, 0);
    sb.baseY = 0;
    const easel = new Group();
    const board = kit.outlined(new BoxGeometry(0.62, 0.62, 0.03), kit.mat(C.white));
    board.position.y = 0.9;
    easel.add(board);
    const sk = new Mesh(new PlaneGeometry(0.56, 0.56), new MeshBasicMaterial({ map: logiSketch(kit) }));
    sk.position.set(0, 0.9, 0.02);
    easel.add(sk);
    for (const x of [-0.25, 0.25]) {
      const l = new Mesh(new BoxGeometry(0.04, 1.1, 0.04), kit.mat(C.wood));
      l.position.set(x, 0.5, -0.05);
      easel.add(l);
    }
    easel.position.set(-0.8, 0.35, -1.1);
    easel.rotation.y = 0.4;
    islets[5].add(easel);
  }

  // trees, a couple per islet
  const trees: Group[] = [];
  islets.forEach((g, i) => {
    for (let k = 0; k < (light ? 1 : 2); k++) {
      const t = kit.tree(0.6 + rand() * 0.3);
      const a = rand() * Math.PI - Math.PI;
      t.position.set(Math.cos(a) * 1.9, 0.35, Math.sin(a) * 1.7 - 0.3);
      g.add(t);
      trees.push(t);
    }
    void i;
  });

  // a string of paper lanterns between the islands
  const lanterns: Mesh[] = [];
  const glowMat = kit.glow(0xffcf7a);
  const lanternGeo = new SphereGeometry(0.16, 10, 8);
  const glowGeo = new SphereGeometry(0.3, 10, 8);
  const lanternMat = kit.mat(0xf6e7c8);
  for (let i = 0; i < YEARS.length - 1; i++) {
    const a = isletAt(i).add(new Vector3(1.8, 2.2, -1.6));
    const b = isletAt(i + 1).add(new Vector3(-1.8, 2.2, -1.6));
    const mid = a.clone().lerp(b, 0.5);
    mid.y -= 0.9;
    const curve = new CatmullRomCurve3([a, mid, b]);
    const rope = new Mesh(new TubeGeometry(curve, 16, 0.015, 4), kit.mat(C.ink));
    spin.add(rope);
    for (const end of [a, b]) {
      const pole = kit.outlined(new CylinderGeometry(0.04, 0.05, 2.0, 6), kit.mat(C.woodDark));
      pole.position.set(end.x, end.y - 1.0 - 0.85, end.z);
      spin.add(pole);
    }
    const n = light ? 3 : 5;
    for (let k = 1; k <= n; k++) {
      const p = curve.getPoint(k / (n + 1));
      const l = new Mesh(lanternGeo, lanternMat);
      l.position.copy(p).add(new Vector3(0, -0.22, 0));
      spin.add(l);
      const gl = new Mesh(glowGeo, glowMat);
      gl.position.copy(l.position);
      spin.add(gl);
      l.userData.base = l.position.y;
      l.userData.ph = rand() * 6;
      lanterns.push(l, gl);
    }
  }

  let active = -1;
  return {
    root,
    spin,
    setActive(key) {
      active = key ? YEARS.indexOf(Number(key) as (typeof YEARS)[number]) : -1;
    },
    update(t, dt, night, near) {
      if (!near) return;
      islets.forEach((g, i) => {
        const target = i === active ? 0.25 : 0;
        g.userData.lift = (g.userData.lift ?? 0) + (target - (g.userData.lift ?? 0)) * Math.min(1, dt * 4);
        g.position.y = isletAt(i).y + g.userData.lift + (reduced ? 0 : Math.sin(t * 0.7 + i) * 0.08);
      });
      if (reduced) return;
      rec.color.setHex(Math.sin(t * 5) > 0 ? 0xff3b30 : 0x5a1a17);
      bots2023.forEach((b) => (b.position.y = Math.abs(Math.sin(t * 6 + b.userData.ph)) * 0.08));
      cap.rotation.y = t * 0.6;
      cap.position.y = 0.43 + Math.sin(t * 1.5) * 0.04;
      ben.rotation.y = Math.sin(t * 0.5) * 0.3;
      lanterns.forEach((l, i) => (l.position.y = (l.userData.base ?? lanterns[i - 1].userData.base) + Math.sin(t * 1.2 + (l.userData.ph ?? lanterns[i - 1].userData.ph)) * 0.05));
      trees.forEach((tr) => (tr.rotation.z = Math.sin(t * 1.1 + tr.userData.phase) * 0.025));
      void night;
    },
  };
}
