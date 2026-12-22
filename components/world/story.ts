// World 3: Experience and About. A chain of small islands at night, one per
// year, tied together by a string of paper lanterns. The timeline playhead
// moves the camera from island to island.

import {
  CanvasTexture,
  CatmullRomCurve3,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { C, Kit } from "./kit";
import { logiSketch } from "./home";
import { add, book, catModel, detail, easel, filmCamera, laptop, lathe, paperLantern, rbox, robot, stick, studioLight } from "./models";
import type { Pose, WorldPart } from "./types";

import { YEARS, yearIndex } from "./path";
export { yearIndex };

const SPACING = 7.2;
export function isletAt(i: number) {
  return new Vector3(i * SPACING, Math.sin(i * 0.8) * 0.9 + i * 0.35, -Math.sin(i * 1.1) * 2.2);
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
    g.add(kit.island(2.5, 2.6, tops[i], [[-1.25, 1, 0.3], [0.5, -0.2, 0.85], [1.75, -1.55, 0.2], [-1.75, -1.55, 0.2], [-1, -0.8, 0.5], [1.4, 0.4, 0.45]]));
    spin.add(g);
    islets.push(g);

    // year sign, clickable
    const s = kit.spot(`y:${y}`, g, 1.9);
    s.group.position.set(-1.25, 0.35, 1.0);
    s.group.rotation.y = 0.35;
    s.baseY = 0.35;
    const label = y === 2027 ? "Now" : String(y);
    const tex = kit.textTexture([label], { w: 256, h: 128, size: 82, bg: "#f2eee4", fg: "#191815" });
    add(kit, s.group, s, rbox(1.12, 0.56, 0.09), C.wood, [0, 1.1, 0]);
    const face = new Mesh(new PlaneGeometry(1.0, 0.47), new MeshBasicMaterial({ map: tex }));
    face.position.set(0, 1.1, 0.0465);
    s.group.add(face);
    kit.hit(s, face);
    add(kit, s.group, null, stick([0, 0, -0.01], [0, 0.86, -0.01], 0.055, 0.045, 14), C.woodDark);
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
    add(kit, s.group, s, rbox(1.06, 0.08, 0.64), C.wood, [0, 0.64, 0]);
    for (const x of [-0.42, 0.42]) for (const z of [-0.22, 0.22]) add(kit, s.group, s, stick([x * 1.08, 0, z * 1.1], [x, 0.61, z], 0.03, 0.038), C.woodDark);
    detail(kit, s.group, rbox(0.8, 0.12, 0.03), C.woodDark, [0, 0.54, -0.24]);
    add(kit, s.group, s, rbox(0.34, 0.12, 0.34), C.black, [0, 0.74, 0]);
    // the cup, turned in one piece
    add(kit, s.group, s, lathe([[0, 0], [0.12, 0], [0.1, 0.035], [0.035, 0.09], [0.04, 0.15], [0.12, 0.22], [0.2, 0.34], [0.225, 0.5], [0.205, 0.5], [0.17, 0.36], [0, 0.26]], 40), gold, [0, 0.8, 0]);
    for (const x of [-1, 1]) add(kit, s.group, s, new TorusGeometry(0.1, 0.022, 10, 26, Math.PI * 1.25), gold, [x * 0.215, 1.18, 0], [0, 0, x > 0 ? -Math.PI * 0.62 : Math.PI * 0.38]);
    const two = new Mesh(new PlaneGeometry(0.1, 0.1), new MeshBasicMaterial({ map: kit.textTexture(["2"], { w: 64, h: 64, size: 52, bg: "#e2b93b" }) }));
    two.position.set(0, 0.74, 0.172);
    s.group.add(two);
  }

  // 2023: a laptop and the first bots
  const bots2023: Group[] = [];
  {
    const s = prop(1, "y:2023", 0.5, -0.3, 1.4);
    const table = rbox(1.2, 0.12, 0.8);
    add(kit, s.group, s, table, C.wood, [0, 0.4, -0.05]);
    for (const x of [-0.48, 0.48]) for (const z of [-0.34, 0.24]) add(kit, s.group, s, stick([x, 0, z], [x, 0.36, z], 0.045), C.woodDark);
    const pc = laptop(kit, s, kit.textTexture(["client #1", "invoice sent"], { w: 512, h: 310, bg: "#191815", fg: "#9fd28b", size: 60, font: "500" }));
    pc.position.set(0, 0.46, -0.02);
    s.group.add(pc);
    for (let i = 0; i < 3; i++) {
      const b = new Group();
      const bot = robot(kit, s, i === 1 ? C.cream : 0xd9e3f0);
      bot.scale.setScalar(0.72);
      b.add(bot);
      b.position.set(-0.42 + i * 0.4, 0, 0.85);
      b.userData.ph = i;
      s.group.add(b);
      bots2023.push(b);
    }
  }

  // 2024: supply chain crates and a certificate
  {
    const s = prop(2, "y:2024", 0.5, -0.2, 1.4);
    const crate = rbox(0.42, 0.42, 0.42, 0.02);
    [
      [0, 0.21, 0],
      [0.46, 0.21, 0.05],
      [0.22, 0.63, 0.02],
      [-0.46, 0.21, 0.1],
    ].forEach(([x, y, z], i) => {
      const c = kit.spotPart(s, crate, kit.mat(i % 2 ? C.wood : 0xc89a6a));
      c.position.set(x, y, z);
      // slats and a paper label
      for (const e of [-0.17, 0.17]) {
        detail(kit, c, rbox(0.44, 0.06, 0.44, 0.012), i % 2 ? C.woodDark : C.wood, [0, e, 0]);
      }
      detail(kit, c, new PlaneGeometry(0.15, 0.11), C.white, [0.06, 0, 0.2115]);
      c.rotation.y = (rand() - 0.5) * 0.4;
    });
    const cert = kit.frame(kit.textTexture(["Certified", "Supply Chain", "Associate"], { w: 320, h: 240, size: 40 }), 0.7, 0.52, undefined, 0.5, gold);
    cert.position.set(-1.0, 0, -0.8);
    cert.rotation.y = 0.3;
    s.group.add(cert);
  }

  // 2025: Mellogang, a film camera and a softbox
  let rec: MeshBasicMaterial;
  {
    const s = prop(3, "y:2025", 0.4, -0.2, 1.7);
    const cam = filmCamera(kit, s);
    rec = cam.rec;
    s.group.add(cam.group);
    s.group.rotation.y = -0.5;
    const box = studioLight(kit);
    box.scale.setScalar(0.85);
    box.position.set(1.4, 0.35, -0.9);
    box.rotation.y = -0.5;
    islets[3].add(box);
  }

  // 2026: graduation cap on a stack of books, plus the web dev certificate
  const cap = new Group();
  {
    const s = prop(4, "y:2026", 0.5, -0.2, 1.4);
    [C.blue, C.roof, C.cream].forEach((c, i) => {
      const b = book(kit, s, 0.7 - i * 0.06, 0.5 - i * 0.04, 0.14, c);
      b.position.y = i * 0.142;
      b.rotation.y = (rand() - 0.5) * 0.4;
      s.group.add(b);
    });
    add(kit, cap, s, rbox(0.62, 0.035, 0.62, 0.012), C.black, [0, 0.17, 0], [0, Math.PI / 4, 0]);
    add(kit, cap, s, new CylinderGeometry(0.2, 0.225, 0.15, 32), C.black, [0, 0.085, 0]);
    detail(kit, cap, new SphereGeometry(0.028, 14, 10), gold, [0, 0.195, 0]);
    detail(kit, cap, stick([0, 0.192, 0], [0.3, 0.188, 0.0], 0.008), gold);
    detail(kit, cap, new CylinderGeometry(0.012, 0.03, 0.09, 12), gold, [0.3, 0.0, 0]);
    const tassel = new Mesh(new CylinderGeometry(0.008, 0.008, 0.17, 8), kit.mat(gold));
    tassel.position.set(0.3, 0.105, 0);
    cap.add(tassel);
    s.group.add(cap);
    cap.position.y = 0.43;
    const cert = kit.frame(kit.textTexture(["S.Kom", "Information", "Systems"], { w: 320, h: 240, size: 42 }), 0.7, 0.52, undefined, 0.5, gold);
    cert.position.set(-1.05, 0, -0.75);
    cert.rotation.y = 0.35;
    s.group.add(cert);
  }

  // Now: the about island. A desk where the work happens, Ben, and Logi on an
  // easel. The portrait only shows in the sheet, after a click.
  const ben = new Group();
  {
    const s = prop(5, "about", 0.35, -0.55, 1.7);
    const g = s.group;
    add(kit, g, s, rbox(1.7, 0.09, 0.76), C.wood, [0, 0.7, 0]);
    for (const x of [-0.72, 0.72]) for (const z of [-0.27, 0.27]) add(kit, g, s, stick([x * 1.04, 0, z * 1.1], [x, 0.67, z], 0.036, 0.044), C.woodDark);
    // monitor with the mark, and the laptop next to it
    const mark = new Mesh(new PlaneGeometry(0.86, 0.5), new MeshBasicMaterial({ map: markTexture(kit) }));
    add(kit, g, s, rbox(0.94, 0.58, 0.05, 0.02), C.black, [-0.28, 1.2, -0.14]);
    mark.position.set(-0.28, 1.2, -0.1145);
    g.add(mark);
    kit.hit(s, mark);
    add(kit, g, s, stick([-0.28, 0.76, -0.17], [-0.28, 1.0, -0.17], 0.035), C.black);
    add(kit, g, s, rbox(0.36, 0.03, 0.22, 0.012), C.black, [-0.28, 0.76, -0.14]);
    detail(kit, g, rbox(0.52, 0.025, 0.17, 0.01), 0xe9e4da, [-0.28, 0.757, 0.2]);
    const pc = laptop(kit, s, kit.textTexture(["$ npm run build", "✓ ready"], { w: 512, h: 310, bg: "#191815", fg: "#9fd28b", size: 50, align: "left", font: "500" }));
    pc.scale.setScalar(0.62);
    pc.position.set(0.5, 0.745, 0.05);
    pc.rotation.y = -0.35;
    g.add(pc);
    add(kit, g, s, lathe([[0, 0], [0.06, 0], [0.066, 0.13], [0.054, 0.13], [0.05, 0.03], [0, 0.03]], 22), C.roof, [0.13, 0.745, 0.24]);
    // a round stool
    add(kit, g, s, new CylinderGeometry(0.22, 0.22, 0.07, 30), C.roof, [-0.1, 0.42, 0.72]);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      add(kit, g, s, stick([-0.1 + Math.sin(a) * 0.2, 0, 0.72 + Math.cos(a) * 0.2], [-0.1 + Math.sin(a) * 0.12, 0.4, 0.72 + Math.cos(a) * 0.12], 0.024), C.woodDark);
    }
    g.rotation.y = -0.15;
    const sb = prop(5, "ben", 1.5, 0.65, 0.9);
    const model = catModel(kit, sb);
    model.group.scale.setScalar(0.86);
    sb.group.add(model.group);
    sb.group.rotation.y = -0.5;
    ben.add(sb.group);
    islets[5].add(ben);
    ben.position.copy(sb.group.position);
    sb.group.position.set(0, 0, 0);
    sb.baseY = 0;
    const stand = easel(kit, null, logiSketch(kit, 256));
    stand.position.set(-1.2, 0.35, -0.75);
    stand.rotation.y = 0.45;
    stand.scale.setScalar(0.9);
    islets[5].add(stand);
  }

  // trees, a couple per islet
  const trees: Group[] = [];
  islets.forEach((g, i) => {
    for (let k = 0; k < (light ? 1 : 2); k++) {
      const t = kit.tree(0.6 + rand() * 0.3);
      // behind the props, one on each side of them
      const a = -Math.PI * (k ? 0.36 : 0.62) + (rand() - 0.5) * 0.12;
      t.position.set(Math.cos(a) * 2, 0.35, Math.sin(a) * 2);
      g.add(t);
      trees.push(t);
    }
    void i;
  });

  // paper lanterns strung between posts planted on each island
  const lanterns: Group[] = [];
  const postAt = (i: number, side: number) => isletAt(i).add(new Vector3(side * 1.75, 0, -1.55));
  const POST_H = 2.3;
  const makePost = (at: Vector3) => {
    const post = new Group();
    add(kit, post, null, stick([0, 0.35, 0], [0, 0.35 + POST_H, 0], 0.065, 0.045, 16), C.woodDark);
    add(kit, post, null, kit.stone(0.2), C.rockDeep, [0, 0.4, 0]);
    add(kit, post, null, rbox(0.46, 0.06, 0.06), C.woodDark, [0, 0.35 + POST_H - 0.12, 0]);
    add(kit, post, null, new SphereGeometry(0.07, 18, 14), C.roof, [0, 0.35 + POST_H + 0.03, 0]);
    post.position.copy(at);
    spin.add(post);
  };
  const makeLantern = (p: Vector3) => {
    const l = paperLantern(kit);
    l.position.copy(p);
    l.userData.ph = rand() * 6;
    spin.add(l);
    lanterns.push(l);
  };
  for (let i = 0; i < YEARS.length; i++) {
    if (i > 0) makePost(postAt(i, -1));
    if (i < YEARS.length - 1) makePost(postAt(i, 1));
  }
  for (let i = 0; i < YEARS.length - 1; i++) {
    const top = new Vector3(0, 0.35 + POST_H - 0.12, 0);
    const a = postAt(i, 1).add(top);
    const b = postAt(i + 1, -1).add(top);
    const mid = a.clone().lerp(b, 0.5);
    mid.y -= 0.75;
    const curve = new CatmullRomCurve3([a, mid, b]);
    spin.add(new Mesh(new TubeGeometry(curve, 48, 0.014, 8), kit.mat(C.ink)));
    const n = light ? 3 : 5;
    for (let k = 1; k <= n; k++) makeLantern(curve.getPoint(k / (n + 1)));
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
      void active;
      void dt;
      if (reduced) return;
      rec.color.setHex(Math.sin(t * 5) > 0 ? 0xff3b30 : 0x5a1a17);
      bots2023.forEach((b) => (b.position.y = Math.abs(Math.sin(t * 6 + b.userData.ph)) * 0.08));
      cap.rotation.y = t * 0.6;
      cap.position.y = 0.43 + Math.sin(t * 1.5) * 0.04;
      ben.rotation.y = Math.sin(t * 0.5) * 0.3;
      lanterns.forEach((l) => (l.rotation.z = Math.sin(t * 1.3 + l.userData.ph) * 0.08));
      trees.forEach((tr) => (tr.rotation.z = Math.sin(t * 1.1 + tr.userData.phase) * 0.025));
      void night;
    },
  };
}

// The Wyna mark on a screen: the curve between two keyframes.
function markTexture(kit: Kit) {
  const c = document.createElement("canvas");
  c.width = 688;
  c.height = 400;
  const x = c.getContext("2d")!;
  x.fillStyle = "#f2c14e";
  x.fillRect(0, 0, 688, 400);
  x.translate(344 - 50 * 3.6, 200 - 50 * 3.6);
  x.scale(3.6, 3.6);
  x.strokeStyle = x.fillStyle = "#191815";
  x.lineWidth = 13;
  x.lineCap = "round";
  x.stroke(new Path2D("M12 26C20 26 22 78 31 78C40 78 43 42 50 42C57 42 60 78 69 78C78 78 80 26 88 26"));
  x.fill(new Path2D("M12 16L22 26L12 36L2 26ZM88 16L98 26L88 36L78 26Z"));
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  kit.textures.push(t);
  return t;
}
