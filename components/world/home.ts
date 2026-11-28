// World 1: the home island above Tabanan. Every project object on it can be
// hovered and clicked. Ported from the single-island version of the site.

import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CapsuleGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshToonMaterial,
  PlaneGeometry,
  Points,
  PointsMaterial,
  RingGeometry,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  CanvasTexture,
  SRGBColorSpace,
} from "three";
import type { Object3D } from "three";
import { C, Kit, icosa } from "./kit";
import type { WorldPart } from "./types";

export function buildHome(kit: Kit, reduced: boolean, light: boolean): WorldPart {
  const rand = kit.rand;
  const root = new Group();
  const spin = new Group();
  root.add(spin);
  const island = new Group();
  spin.add(island);

  island.add(kit.island(5, 4.4));

  // little floating rocks below
  const floaters: Object3D[] = [];
  for (let i = 0; i < 6; i++) {
    const g = kit.outlined(new DodecahedronGeometry(0.25 + rand() * 0.3, 0), kit.mat(i % 2 ? C.rock : C.rockDeep));
    const a = rand() * Math.PI * 2;
    const r = 3 + rand() * 3;
    g.position.set(Math.cos(a) * r, -2.8 - rand() * 2.5, Math.sin(a) * r);
    g.userData.base = g.position.y;
    g.userData.speed = 0.4 + rand() * 0.6;
    spin.add(g);
    floaters.push(g);
  }

  const TOP = 0.35;
  const place = (o: Object3D, angle: number, r: number, y = TOP) => {
    o.position.set(Math.sin(angle) * r, y, Math.cos(angle) * r);
    return o;
  };
  const spot = (id: string, angle: number, r: number, height: number) => {
    const s = kit.spot(id, island, height + 0.3);
    place(s.group, angle, r);
    s.group.rotation.y = angle;
    s.baseY = TOP;
    return s;
  };
  const part = kit.spotPart.bind(kit);
  const mat = kit.mat.bind(kit);

  // --- Farm: round stepped terraces with water on each step ---
  const farm = spot("farm", -2.35, 2.35, 1.6);
  {
    const radii = [1.75, 1.38, 1.0, 0.62];
    const h = 0.26;
    const waterMat = kit.toon(C.water, { transparent: true, opacity: 0.85 });
    radii.forEach((r, i) => {
      const step = part(farm, new CylinderGeometry(r, r + 0.06, h, 22, 1), [mat(C.earth), mat(i % 2 ? C.grass : C.grassDeep), mat(C.earth)]);
      step.position.y = h / 2 + i * h;
      const next = radii[i + 1] ?? 0;
      const water = new Mesh(new RingGeometry(next + 0.05, r - 0.08, 28, 1), waterMat);
      water.rotation.x = -Math.PI / 2;
      water.position.y = h + i * h + 0.006;
      farm.group.add(water);
      if (!light) {
        const count = Math.floor(r * 10);
        const tuftGeo = new ConeGeometry(0.045, 0.2, 4);
        for (let k = 0; k < count; k++) {
          const a = (k / count) * Math.PI * 2 + rand() * 0.2;
          const rr = (next + r) / 2 + (rand() - 0.5) * 0.12;
          const tuft = new Mesh(tuftGeo, mat(i % 2 ? C.grassDeep : 0xa9c27a));
          tuft.position.set(Math.cos(a) * rr, h + i * h + 0.1, Math.sin(a) * rr);
          farm.group.add(tuft);
        }
      }
    });
    const shrine = part(farm, new BoxGeometry(0.26, 0.26, 0.26), mat(C.cream));
    shrine.position.y = 4 * h + 0.13;
    const sroof = part(farm, new ConeGeometry(0.26, 0.24, 4), mat(C.roof));
    sroof.position.y = 4 * h + 0.38;
    sroof.rotation.y = Math.PI / 4;
  }

  // water falling off the island edge behind the terraces
  const fallCount = reduced ? 0 : light ? 36 : 70;
  const fallGeo = new BufferGeometry();
  const fallPos = new Float32Array(fallCount * 3);
  const fallSeed = new Float32Array(fallCount);
  for (let i = 0; i < fallCount; i++) fallSeed[i] = rand();
  fallGeo.setAttribute("position", new BufferAttribute(fallPos, 3));
  const fall = new Points(fallGeo, new PointsMaterial({ color: 0xa9bff0, size: 0.09, transparent: true, opacity: 0.9 }));
  fall.frustumCulled = false;
  const fallOrigin = new Vector3(Math.sin(-2.6) * 4.95, 0.3, Math.cos(-2.6) * 4.95);
  island.add(fall);
  const fallSheet = new Mesh(new PlaneGeometry(0.5, 0.05), mat(C.water));
  fallSheet.position.copy(fallOrigin).setY(0.36);
  fallSheet.rotation.set(-Math.PI / 2, 0, -2.6);
  island.add(fallSheet);

  // --- Warkop: small warung with a smoker ---
  const warkop = spot("warkop", 0.18, 2.4, 1.6);
  const smokeOrigin = new Vector3(1.2, 0.85, 0.2);
  const windowGlow = new MeshBasicMaterial({ color: 0xffc46b, transparent: true, opacity: 0.2 });
  {
    const body = part(warkop, new BoxGeometry(1.5, 0.8, 1.05), mat(C.cream));
    body.position.y = 0.4;
    const roof = part(warkop, new ConeGeometry(1.2, 0.62, 4, 1), mat(C.roof));
    roof.position.y = 1.11;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.25, 1, 0.95);
    const hole = new Mesh(new BoxGeometry(0.9, 0.36, 0.02), mat(C.woodDark));
    hole.position.set(0, 0.46, 0.53);
    warkop.group.add(hole);
    const lit = new Mesh(new PlaneGeometry(0.86, 0.32), windowGlow);
    lit.position.set(0, 0.46, 0.545);
    warkop.group.add(lit);
    const counter = part(warkop, new BoxGeometry(1.1, 0.06, 0.22), mat(C.wood));
    counter.position.set(0, 0.27, 0.62);
    const signTex = kit.textTexture(["mangsiko"], { w: 256, h: 64, bg: "#191815", fg: "#f2eee4", size: 34 });
    const sign = new Mesh(new PlaneGeometry(0.9, 0.22), new MeshBasicMaterial({ map: signTex }));
    sign.position.set(0, 0.74, 0.535);
    warkop.group.add(sign);
    const bench = part(warkop, new BoxGeometry(0.9, 0.08, 0.22), mat(C.wood));
    bench.position.set(0, 0.22, 1.0);
    for (const x of [-0.36, 0.36]) {
      const leg = new Mesh(new BoxGeometry(0.06, 0.2, 0.18), mat(C.woodDark));
      leg.position.set(x, 0.1, 1.0);
      warkop.group.add(leg);
    }
    const barrel = part(warkop, new CylinderGeometry(0.22, 0.22, 0.55, 14), mat(C.black));
    barrel.rotation.z = Math.PI / 2;
    barrel.position.set(1.05, 0.3, 0.2);
    const chim = part(warkop, new CylinderGeometry(0.06, 0.06, 0.35, 8), mat(C.black));
    chim.position.set(1.2, 0.62, 0.2);
  }
  const puffs: Mesh[] = [];
  for (let i = 0; i < (reduced ? 0 : 7); i++) {
    const m = new Mesh(icosa(0.12), kit.toon(0xe9e4da, { transparent: true, opacity: 0.8 }));
    m.userData.offset = i / 7;
    warkop.group.add(m);
    puffs.push(m);
  }

  // --- Clay figure (Emang Sengaja) being filmed ---
  const clay = spot("clay", 2.4, 2.5, 1.3);
  const clayBody = new Group();
  {
    const body = kit.outlined(new CapsuleGeometry(0.3, 0.32, 6, 14), mat(C.clay), clay.outline);
    body.position.y = 0.46;
    clayBody.add(body);
    kit.hit(clay, body.children[0]);
    for (const x of [-0.11, 0.11]) {
      const eye = new Mesh(new SphereGeometry(0.045, 10, 8), mat(C.ink));
      eye.position.set(x, 0.62, 0.27);
      clayBody.add(eye);
    }
    const blush = new Mesh(new SphereGeometry(0.035, 8, 6), mat(0xd9766a));
    blush.position.set(0, 0.54, 0.29);
    blush.scale.set(1.8, 0.6, 0.5);
    clayBody.add(blush);
    clay.group.add(clayBody);
    const ball = part(clay, new SphereGeometry(0.17, 14, 10), mat(C.clayYellow));
    ball.position.set(0.52, 0.13, 0.18);
    ball.scale.y = 0.75;
    const ball2 = part(clay, new SphereGeometry(0.11, 12, 8), mat(0x9bc3a6));
    ball2.position.set(-0.45, 0.09, 0.3);
    ball2.scale.y = 0.75;
  }

  // --- Camera on a tripod, aimed at the clay figure (Mellogang) ---
  const cam = spot("camera", 1.62, 3.3, 1.5);
  const recLight = new MeshBasicMaterial({ color: 0xff3b30 });
  {
    const bodyG = part(cam, new BoxGeometry(0.5, 0.36, 0.3), mat(C.black));
    bodyG.position.y = 1.02;
    const lens = part(cam, new CylinderGeometry(0.11, 0.13, 0.3, 14), mat(0x3a3835));
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 1.0, 0.28);
    const glass = new Mesh(new CircleGeometry(0.09, 16), new MeshBasicMaterial({ color: 0x5b78d6 }));
    glass.position.set(0, 1.0, 0.432);
    cam.group.add(glass);
    const top = part(cam, new BoxGeometry(0.16, 0.08, 0.12), mat(C.black));
    top.position.set(-0.1, 1.24, -0.02);
    const rec = new Mesh(new SphereGeometry(0.03, 8, 6), recLight);
    rec.position.set(0.18, 1.14, 0.16);
    cam.group.add(rec);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const leg = part(cam, new CylinderGeometry(0.025, 0.025, 1.0, 6), mat(C.woodDark));
      leg.position.set(Math.sin(a) * 0.22, 0.42, Math.cos(a) * 0.22);
      leg.rotation.set(Math.cos(a) * 0.32, 0, -Math.sin(a) * 0.32);
    }
    const target = new Vector3(Math.sin(2.4) * 2.5, 0, Math.cos(2.4) * 2.5);
    const from = cam.group.position.clone();
    cam.group.rotation.y = Math.atan2(target.x - from.x, target.z - from.z);
  }

  // --- Phone on a stand with a ring light (Moment Nyelip) ---
  const phone = spot("phone", 0.98, 3.45, 1.3);
  const screenCanvas = document.createElement("canvas");
  screenCanvas.width = 64;
  screenCanvas.height = 128;
  const sctx = screenCanvas.getContext("2d")!;
  const screenTex = new CanvasTexture(screenCanvas);
  screenTex.colorSpace = SRGBColorSpace;
  const ringGlow = kit.glow(0xfff3d6);
  {
    const stand = part(phone, new CylinderGeometry(0.02, 0.02, 0.75, 6), mat(C.black));
    stand.position.y = 0.37;
    const foot = part(phone, new CylinderGeometry(0.2, 0.22, 0.05, 14), mat(C.black));
    foot.position.y = 0.03;
    const body = part(phone, new BoxGeometry(0.36, 0.7, 0.05), mat(C.black));
    body.position.y = 1.08;
    const screen = new Mesh(new PlaneGeometry(0.31, 0.62), new MeshBasicMaterial({ map: screenTex }));
    screen.position.set(0, 1.08, 0.027);
    phone.group.add(screen);
    const ring = part(phone, new TorusGeometry(0.5, 0.045, 8, 32), mat(C.white));
    ring.position.set(0, 1.08, -0.12);
    const rg = new Mesh(new TorusGeometry(0.5, 0.03, 6, 32), ringGlow);
    rg.position.set(0, 1.08, -0.1);
    phone.group.add(rg);
  }
  let lastScreen = -1;
  function drawScreen(t: number) {
    const k = (t * 0.5) % 1;
    const q = Math.floor(k * 30);
    if (q === lastScreen) return;
    lastScreen = q;
    sctx.fillStyle = "#111";
    sctx.fillRect(0, 0, 64, 128);
    sctx.fillStyle = k < 0.5 ? "#f0a88a" : "#93ad6b";
    sctx.fillRect(4, 10, 56, 84);
    sctx.fillStyle = "#191815";
    sctx.beginPath();
    sctx.moveTo(26, 40);
    sctx.lineTo(26, 64);
    sctx.lineTo(44, 52);
    sctx.fill();
    sctx.fillStyle = "#555";
    sctx.fillRect(4, 104, 56, 4);
    sctx.fillStyle = "#ff3b30";
    sctx.fillRect(4, 104, 56 * k, 4);
    screenTex.needsUpdate = true;
  }

  // --- Ben the cat with an easel sketch of Logi (Sketsa Logika) ---
  const cat = spot("cat", -1.25, 3.35, 1.2);
  const tail = new Group();
  {
    const body = part(cat, new SphereGeometry(0.3, 14, 10), mat(C.cat));
    body.scale.set(1, 1.15, 0.9);
    body.position.y = 0.32;
    const head = part(cat, new SphereGeometry(0.21, 14, 10), mat(C.cat));
    head.position.set(0, 0.74, 0.08);
    for (const x of [-0.11, 0.11]) {
      const ear = part(cat, new ConeGeometry(0.07, 0.15, 4), mat(C.catDark));
      ear.position.set(x, 0.93, 0.06);
      ear.rotation.z = -x * 2;
      const eye = new Mesh(new SphereGeometry(0.026, 8, 6), mat(C.ink));
      eye.position.set(x * 0.7, 0.77, 0.27);
      cat.group.add(eye);
    }
    const nose = new Mesh(new SphereGeometry(0.02, 6, 4), mat(0xd9766a));
    nose.position.set(0, 0.71, 0.29);
    cat.group.add(nose);
    const curve = new CatmullRomCurve3([
      new Vector3(0, 0, 0),
      new Vector3(0.12, 0.05, -0.18),
      new Vector3(0.28, 0.25, -0.22),
      new Vector3(0.32, 0.5, -0.1),
    ]);
    const tailG = kit.outlined(new TubeGeometry(curve, 16, 0.045, 6), mat(C.catDark), cat.outline);
    kit.hit(cat, tailG.children[0]);
    tail.add(tailG);
    tail.position.set(0.05, 0.12, -0.22);
    cat.group.add(tail);
    const legs: [number, number, number][] = [
      [-0.28, 0.55, 0.55],
      [0.28, 0.55, 0.55],
      [0, 0.5, 0.25],
    ];
    legs.forEach(([x, y, z], i) => {
      const l = part(cat, new BoxGeometry(0.04, 1.1, 0.04), mat(C.wood));
      l.position.set(x - 0.75, y, z);
      l.rotation.x = i === 2 ? -0.35 : 0.12;
      l.rotation.z = x * 0.2;
    });
    const sketchTex = logiSketch(kit);
    const board = part(cat, new BoxGeometry(0.62, 0.62, 0.03), mat(C.white));
    board.position.set(-0.75, 0.86, 0.6);
    board.rotation.x = -0.12;
    const sketch = new Mesh(new PlaneGeometry(0.56, 0.56), new MeshBasicMaterial({ map: sketchTex }));
    sketch.position.set(-0.75, 0.865, 0.62);
    sketch.rotation.x = -0.12;
    cat.group.add(sketch);
  }

  // --- Books and a paper lantern (Kenshi Kaigo) ---
  const books = spot("books", 3.15, 3.1, 1.0);
  const lanternGlow = kit.glow(0xffcf7a);
  {
    const cols = [C.blue, C.roof, C.cream, 0x5f7d41];
    cols.forEach((c, i) => {
      const b = part(books, new BoxGeometry(0.62 - i * 0.05, 0.12, 0.44 - i * 0.03), mat(c));
      b.position.y = 0.06 + i * 0.12;
      b.rotation.y = (rand() - 0.5) * 0.5;
    });
    const lantern = part(books, new CylinderGeometry(0.17, 0.17, 0.42, 12), mat(C.white));
    lantern.position.set(0.62, 0.36, 0.05);
    const cap = part(books, new CylinderGeometry(0.1, 0.1, 0.05, 10), mat(C.black));
    cap.position.set(0.62, 0.6, 0.05);
    const lg = new Mesh(new SphereGeometry(0.25, 12, 10), lanternGlow);
    lg.position.set(0.62, 0.36, 0.05);
    books.group.add(lg);
    for (const y of [0.22, 0.36, 0.5]) {
      const rib = new Mesh(new TorusGeometry(0.172, 0.008, 4, 20), mat(C.roof));
      rib.rotation.x = Math.PI / 2;
      rib.position.set(0.62, y, 0.05);
      books.group.add(rib);
    }
  }

  // --- Mailbox (contact) ---
  const mail = spot("mail", -0.55, 3.75, 1.1);
  const flag = new Group();
  {
    const post = part(mail, new BoxGeometry(0.08, 0.7, 0.08), mat(C.wood));
    post.position.y = 0.35;
    const box = part(mail, new BoxGeometry(0.34, 0.26, 0.5), mat(C.roof));
    box.position.y = 0.8;
    const lid = part(mail, new CylinderGeometry(0.17, 0.17, 0.5, 14, 1, false, 0, Math.PI), mat(C.roof));
    lid.rotation.x = Math.PI / 2;
    lid.rotation.z = Math.PI / 2;
    lid.position.y = 0.93;
    const f1 = kit.outlined(new BoxGeometry(0.03, 0.3, 0.03), mat(C.ink), mail.outline);
    f1.position.y = 0.15;
    const f2 = kit.outlined(new BoxGeometry(0.03, 0.1, 0.14), mat(C.clayYellow), mail.outline);
    f2.position.set(0, 0.25, 0.07);
    flag.add(f1, f2);
    flag.position.set(0.2, 0.75, -0.1);
    flag.rotation.x = Math.PI / 2;
    mail.group.add(flag);
  }

  // --- decor: trees and stepping stones ---
  const treeSpots: [number, number, number][] = [
    [-0.05, 4.2, 0.9],
    [1.25, 1.2, 1.1],
    [-1.7, 1.4, 0.85],
    [2.0, 4.3, 0.8],
    [-2.9, 4.0, 1.0],
    [2.8, 1.45, 0.75],
    [-0.9, 2.0, 0.7],
  ];
  const trees: Object3D[] = [];
  const flowerGeo = new SphereGeometry(0.05, 6, 4);
  treeSpots.forEach(([a, r, s]) => {
    const t = kit.tree(s);
    for (let i = 0; i < 3; i++) {
      const f = new Mesh(flowerGeo, mat(C.flower));
      f.position.set((rand() - 0.5) * 0.6, 0.8 + rand() * 0.4, 0.3 + rand() * 0.1);
      t.add(f);
    }
    place(t, a, r);
    island.add(t);
    trees.push(t);
  });
  const stoneGeo = new CylinderGeometry(0.16, 0.18, 0.05, 7);
  for (let i = 0; i < 9; i++) {
    const a = -0.4 + i * 0.32;
    const st = new Mesh(stoneGeo, mat(0xd8cdb8));
    place(st, a, 1.45 + Math.sin(i) * 0.15, TOP + 0.02);
    st.receiveShadow = kit.shadows;
    island.add(st);
  }

  // fireflies at night
  const flyCount = reduced ? 0 : light ? 18 : 36;
  const flyGeo = new BufferGeometry();
  const flyPos = new Float32Array(flyCount * 3);
  const flySeed = Array.from({ length: flyCount }, () => [rand() * 6.28, 1 + rand() * 3.6, 0.5 + rand() * 1.4, rand() * 6.28]);
  flyGeo.setAttribute("position", new BufferAttribute(flyPos, 3));
  const flyMat = new PointsMaterial({ color: 0xffe08a, size: 0.09, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false });
  const flies = new Points(flyGeo, flyMat);
  flies.frustumCulled = false;
  island.add(flies);

  return {
    root,
    spin,
    autoSpin: true,
    update(t, dt, night, near) {
      windowGlow.opacity = Math.max(0.12, Math.min(1, night * 1.4));
      flyMat.opacity = night;
      if (!near) return;
      drawScreen(reduced ? 0 : t);
      if (reduced) return;
      const sq = Math.sin(t * 3.2);
      clayBody.scale.set(1 - sq * 0.05, 1 + sq * 0.08, 1 - sq * 0.05);
      clayBody.rotation.y = Math.sin(t * 0.9) * 0.4;
      tail.rotation.y = Math.sin(t * 2.1) * 0.35;
      recLight.color.setHex(Math.sin(t * 5) > 0 ? 0xff3b30 : 0x5a1a17);
      flag.rotation.x = mail.hover > 0.5 ? 0 : Math.PI / 2;
      puffs.forEach((p) => {
        const k = (t * 0.25 + p.userData.offset) % 1;
        p.position.set(smokeOrigin.x + Math.sin(k * 6 + p.userData.offset * 9) * 0.12, smokeOrigin.y + k * 1.4, smokeOrigin.z);
        p.scale.setScalar(0.5 + k * 1.6);
        (p.material as MeshToonMaterial).opacity = 0.75 * (1 - k);
      });
      for (let i = 0; i < fallCount; i++) {
        const k = (t * 0.35 + fallSeed[i]) % 1;
        const spread = (fallSeed[(i * 7) % fallCount] - 0.5) * 0.45;
        fallPos[i * 3] = fallOrigin.x * (1 + k * 0.06) + Math.cos(-2.6) * spread;
        fallPos[i * 3 + 1] = fallOrigin.y - k * k * 6;
        fallPos[i * 3 + 2] = fallOrigin.z * (1 + k * 0.06) - Math.sin(-2.6) * spread;
      }
      if (fallCount) fallGeo.attributes.position.needsUpdate = true;
      for (let i = 0; i < flyCount; i++) {
        const [a, r, y, ph] = flySeed[i];
        const aa = a + t * 0.15 + Math.sin(t + ph) * 0.2;
        flyPos[i * 3] = Math.cos(aa) * r;
        flyPos[i * 3 + 1] = TOP + y + Math.sin(t * 1.3 + ph) * 0.2;
        flyPos[i * 3 + 2] = Math.sin(aa) * r;
      }
      if (flyCount && night > 0.05) flyGeo.attributes.position.needsUpdate = true;
      trees.forEach((tr) => (tr.rotation.z = Math.sin(t * 1.1 + tr.userData.phase) * 0.025));
      floaters.forEach((f) => (f.position.y = f.userData.base + Math.sin(t * f.userData.speed + f.userData.base) * 0.2));
    },
  };
}

// A quick doodle of Logi: round head, antenna, dot eyes, a smile.
export function logiSketch(kit: Kit, size = 128) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const x = c.getContext("2d")!;
  const s = size / 128;
  x.scale(s, s);
  x.fillStyle = "#fbf7ee";
  x.fillRect(0, 0, 128, 128);
  x.strokeStyle = "#191815";
  x.lineWidth = 4;
  x.lineCap = "round";
  x.beginPath();
  x.arc(64, 70, 32, 0, Math.PI * 2);
  x.stroke();
  x.beginPath();
  x.moveTo(64, 38);
  x.lineTo(64, 20);
  x.stroke();
  x.fillStyle = "#1f3fb4";
  x.beginPath();
  x.arc(64, 17, 6, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = "#191815";
  x.beginPath();
  x.arc(52, 66, 4, 0, Math.PI * 2);
  x.arc(76, 66, 4, 0, Math.PI * 2);
  x.fill();
  x.beginPath();
  x.arc(64, 78, 11, 0.2, Math.PI - 0.2);
  x.stroke();
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  kit.textures.push(t);
  return t;
}
