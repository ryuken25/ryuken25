// World 1: the home island above Tabanan. Every project object on it can be
// hovered and clicked. Ported from the single-island version of the site.

import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CapsuleGeometry,
  ConeGeometry,
  CylinderGeometry,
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
  Vector3,
  CanvasTexture,
  SRGBColorSpace,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Object3D } from "three";
import { C, Kit } from "./kit";
import { add, book, catModel, detail, easel, filmCamera, lathe, mailbox, paperLantern, rbox, roof, stick } from "./models";
import type { WorldPart } from "./types";

export function buildHome(kit: Kit, reduced: boolean, light: boolean): WorldPart {
  const rand = kit.rand;
  const root = new Group();
  const spin = new Group();
  root.add(spin);
  const island = new Group();
  spin.add(island);

  // nothing grows through the things that stand here
  const at = (angle: number, r: number, size: number): [number, number, number] => [Math.sin(angle) * r, Math.cos(angle) * r, size];
  island.add(
    kit.island(5, 4.4, C.grass, [at(-2.35, 2.35, 1.85), at(0.18, 2.4, 1.15), at(0.62, 2.6, 0.5), at(0.12, 3.5, 0.5), at(2.4, 2.5, 0.6), at(1.62, 3.3, 0.4), at(0.98, 3.45, 0.35), at(-1.25, 3.35, 0.7), at(3.15, 3.1, 0.65), at(-0.55, 3.75, 0.25)])
  );

  // little floating rocks below
  const floaters: Object3D[] = [];
  for (let i = 0; i < 6; i++) {
    const g = kit.outlined(kit.stone(0.25 + rand() * 0.3), kit.mat(i % 2 ? C.rock : C.rockDeep));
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
    const riceMat = kit.toon(0xb4d07c);
    riceMat.side = 2;
    const riceGeo = mergeGeometries([-0.5, 0, 0.5].map((l) => new ConeGeometry(0.016, 0.24, 5).translate(0, 0.12, 0).rotateZ(l).translate(l * 0.02, 0, 0)));
    radii.forEach((r, i) => {
      const step = part(farm, new CylinderGeometry(r, r + 0.06, h, 64, 1), [mat(C.earth), mat(i % 2 ? C.grass : C.grassDeep), mat(C.earth)]);
      step.position.y = h / 2 + i * h;
      const next = radii[i + 1] ?? 0;
      const water = new Mesh(new RingGeometry(next + 0.05, r - 0.08, 64, 1), waterMat);
      water.rotation.x = -Math.PI / 2;
      water.position.y = h + i * h + 0.006;
      farm.group.add(water);
      // a raised bund holds the water in
      detail(kit, farm.group, new TorusGeometry(r - 0.045, 0.045, 10, 64), i % 2 ? C.grass : C.grassDeep, [0, h + i * h, 0], [Math.PI / 2, 0, 0]);
      // young rice, planted in rows
      const row = (next + r) / 2 + 0.01;
      const count = Math.floor(r * (light ? 9 : 16));
      for (let k = 0; k < count; k++) {
        const a = (k / count) * Math.PI * 2;
        const plant = new Mesh(riceGeo, riceMat);
        plant.position.set(Math.cos(a) * row, h + i * h, Math.sin(a) * row);
        plant.rotation.y = rand() * 6;
        plant.scale.setScalar(0.85 + rand() * 0.4);
        farm.group.add(plant);
      }
    });
    // a small shrine on the top step
    const y = 4 * h;
    add(kit, farm.group, farm, rbox(0.4, 0.1, 0.4), C.rock, [0, y + 0.05, 0]);
    add(kit, farm.group, farm, rbox(0.26, 0.26, 0.26), C.cream, [0, y + 0.22, 0]);
    detail(kit, farm.group, rbox(0.12, 0.16, 0.02), C.woodDark, [0, y + 0.2, 0.128]);
    const top = roof(kit, farm, 0.5, 0.46, 0.26, C.roof, 3);
    top.position.y = y + 0.35;
    farm.group.add(top);
  }

  // water falling off the island edge behind the terraces
  const fallCount = reduced ? 0 : light ? 36 : 70;
  const fallGeo = new BufferGeometry();
  const fallPos = new Float32Array(fallCount * 3);
  const fallSeed = new Float32Array(fallCount);
  for (let i = 0; i < fallCount; i++) fallSeed[i] = rand();
  fallGeo.setAttribute("position", new BufferAttribute(fallPos, 3));
  const fall = new Points(fallGeo, new PointsMaterial({ color: 0xa9bff0, size: 0.12, map: kit.dot(), depthWrite: false, transparent: true, opacity: 0.9 }));
  fall.frustumCulled = false;
  const fallOrigin = new Vector3(Math.sin(-2.6) * 4.95, 0.3, Math.cos(-2.6) * 4.95);
  island.add(fall);
  const fallSheet = new Mesh(new PlaneGeometry(0.5, 0.05), mat(C.water));
  fallSheet.position.copy(fallOrigin).setY(0.36);
  fallSheet.rotation.set(-Math.PI / 2, 0, -2.6);
  island.add(fallSheet);

  // --- Warkop: small warung with a smoker ---
  const warkop = spot("warkop", 0.18, 2.4, 1.6);
  const smokeOrigin = new Vector3(1.34, 1.05, 0.3);
  const windowGlow = new MeshBasicMaterial({ color: 0xffc46b, transparent: true, opacity: 0.2 });
  {
    const g = warkop.group;
    add(kit, g, warkop, rbox(1.72, 0.1, 1.3), C.rock, [0, 0.05, 0.04]);
    add(kit, g, warkop, rbox(1.5, 0.78, 1.0, 0.03), C.cream, [0, 0.47, 0]);
    for (const x of [-0.72, 0.72]) add(kit, g, warkop, rbox(0.09, 0.8, 0.09), C.wood, [x, 0.48, 0.48]);
    const top = roof(kit, warkop, 1.95, 1.5, 0.62, C.roof, 5);
    top.position.y = 0.86;
    g.add(top);
    // the serving window, lit at night
    detail(kit, g, rbox(1.06, 0.4, 0.03), C.woodDark, [0, 0.5, 0.495]);
    detail(kit, g, new PlaneGeometry(0.98, 0.33), windowGlow, [0, 0.5, 0.512]);
    for (const [x, c] of [[-0.34, C.roof], [-0.2, C.clayYellow], [-0.06, 0x8fae7a]] as const) detail(kit, g, lathe([[0, 0], [0.035, 0], [0.035, 0.09], [0.014, 0.12], [0.014, 0.15], [0, 0.15]], 14), c, [x, 0.335, 0.53]);
    add(kit, g, warkop, rbox(1.2, 0.06, 0.26), C.wood, [0, 0.3, 0.62]);
    // striped awning
    for (let i = 0; i < 6; i++) detail(kit, g, rbox(0.18, 0.02, 0.36, 0.008), i % 2 ? C.cream : C.roof, [-0.45 + i * 0.18, 0.75, 0.66], [0.42, 0, 0]);
    const signTex = kit.textTexture(["mangsiko"], { w: 512, h: 128, bg: "#191815", fg: "#f2eee4", size: 74 });
    add(kit, g, warkop, rbox(0.86, 0.22, 0.04), C.black, [0, 1.06, 0.68]);
    detail(kit, g, new PlaneGeometry(0.8, 0.2), new MeshBasicMaterial({ map: signTex }), [0, 1.06, 0.702]);
    // bench and two stools
    add(kit, g, warkop, rbox(0.9, 0.06, 0.24), C.wood, [0, 0.24, 1.08]);
    for (const x of [-0.34, 0.34]) add(kit, g, warkop, rbox(0.06, 0.22, 0.2), C.woodDark, [x, 0.11, 1.08]);
    // the smoker: a drum on legs, with a chimney
    const drum = new CapsuleGeometry(0.2, 0.34, 10, 26);
    add(kit, g, warkop, drum, C.black, [1.14, 0.4, 0.3], [0, 0, Math.PI / 2]);
    detail(kit, g, new TorusGeometry(0.203, 0.012, 6, 32), 0x5d5953, [1.14, 0.4, 0.3], [0, Math.PI / 2, 0]);
    add(kit, g, warkop, stick([1.0, 0.44, 0.51], [1.28, 0.44, 0.51], 0.016), C.wood);
    for (const x of [0.96, 1.32]) for (const z of [0.18, 0.42]) detail(kit, g, stick([x, 0, z], [x, 0.3, z], 0.02), C.black);
    add(kit, g, warkop, stick([1.34, 0.5, 0.3], [1.34, 0.9, 0.3], 0.05, 0.05, 16), C.black);
    add(kit, g, warkop, new CylinderGeometry(0.02, 0.085, 0.06, 18), C.black, [1.34, 0.95, 0.3]);
  }
  const puffs: Mesh[] = [];
  for (let i = 0; i < (reduced ? 0 : 7); i++) {
    const m = new Mesh(new SphereGeometry(0.12, 18, 14), kit.toon(0xe9e4da, { transparent: true, opacity: 0.8 }));
    m.userData.offset = i / 7;
    warkop.group.add(m);
    puffs.push(m);
  }

  // --- Clay figure (Emang Sengaja) being filmed ---
  const clay = spot("clay", 2.4, 2.5, 1.3);
  const clayBody = new Group();
  {
    const body = kit.outlined(new CapsuleGeometry(0.3, 0.32, 14, 32), mat(C.clay), clay.outline);
    body.position.y = 0.46;
    clayBody.add(body);
    kit.hit(clay, body.children[0]);
    for (const x of [-0.11, 0.11]) {
      const eye = new Mesh(new SphereGeometry(0.045, 18, 14), mat(C.ink));
      eye.position.set(x, 0.62, 0.27);
      clayBody.add(eye);
    }
    // stubby arms and feet
    for (const x of [-1, 1]) {
      const arm = kit.outlined(new CapsuleGeometry(0.07, 0.16, 8, 18), mat(C.clay), clay.outline);
      arm.position.set(x * 0.33, 0.42, 0.06);
      arm.rotation.z = x * 0.7;
      clayBody.add(arm);
      const foot = kit.outlined(new SphereGeometry(0.11, 20, 14), mat(0xd98a7a), clay.outline);
      foot.scale.set(1, 0.6, 1.25);
      foot.position.set(x * 0.14, 0.05, 0.09);
      clayBody.add(foot);
    }
    const smile = new Mesh(new TorusGeometry(0.05, 0.011, 8, 18, Math.PI), mat(C.ink));
    smile.position.set(0, 0.555, 0.292);
    smile.rotation.z = Math.PI;
    clayBody.add(smile);
    clay.group.add(clayBody);
    const ball = part(clay, new SphereGeometry(0.17, 28, 20), mat(C.clayYellow));
    ball.position.set(0.52, 0.13, 0.18);
    ball.scale.y = 0.75;
    const ball2 = part(clay, new SphereGeometry(0.11, 24, 18), mat(0x9bc3a6));
    ball2.position.set(-0.45, 0.09, 0.3);
    ball2.scale.y = 0.75;
  }

  // --- Camera on a tripod, aimed at the clay figure (Mellogang) ---
  const cam = spot("camera", 1.62, 3.3, 1.5);
  const film = filmCamera(kit, cam);
  const recLight = film.rec;
  cam.group.add(film.group);
  {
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
    const g = phone.group;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      add(kit, g, phone, stick([Math.sin(a) * 0.3, 0.02, Math.cos(a) * 0.3], [0, 0.34, 0], 0.02, 0.024), C.black);
    }
    add(kit, g, phone, stick([0, 0.28, 0], [0, 0.78, -0.06], 0.022), C.black);
    add(kit, g, phone, new TorusGeometry(0.5, 0.05, 18, 64), C.white, [0, 1.2, -0.08]);
    detail(kit, g, new TorusGeometry(0.5, 0.036, 12, 64), ringGlow, [0, 1.2, -0.055]);
    add(kit, g, phone, stick([0, 0.7, -0.06], [0, 0.86, -0.04], 0.03), C.black);
    add(kit, g, phone, rbox(0.38, 0.74, 0.05, 0.02), C.black, [0, 1.2, 0]);
    const screen = new Mesh(new PlaneGeometry(0.33, 0.66), new MeshBasicMaterial({ map: screenTex }));
    screen.position.set(0, 1.2, 0.0265);
    g.add(screen);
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
  const ben = catModel(kit, cat);
  const tail = ben.tail;
  cat.group.add(ben.group);
  {
    const stand = easel(kit, cat, logiSketch(kit, 256));
    stand.position.set(-0.78, 0, 0.42);
    stand.rotation.y = 0.12;
    cat.group.add(stand);
  }

  // --- Books and a paper lantern (Kenshi Kaigo) ---
  const books = spot("books", 3.15, 3.1, 1.0);
  {
    const cols = [C.blue, C.roof, C.cream, 0x5f7d41];
    cols.forEach((c, i) => {
      const b = book(kit, books, 0.66 - i * 0.05, 0.46 - i * 0.03, 0.12, c);
      b.position.y = i * 0.122;
      b.rotation.y = (rand() - 0.5) * 0.5;
      books.group.add(b);
    });
    // a lantern on a bent pole
    add(kit, books.group, books, stick([0.62, 0, -0.1], [0.62, 0.92, -0.1], 0.026), C.woodDark);
    add(kit, books.group, books, stick([0.62, 0.9, -0.12], [0.62, 0.9, 0.16], 0.02), C.woodDark);
    const l = paperLantern(kit);
    l.position.set(0.62, 0.9, 0.12);
    books.group.add(l);
  }

  // --- Mailbox (contact) ---
  const mail = spot("mail", -0.55, 3.75, 1.1);
  const box = mailbox(kit, mail);
  box.group.scale.setScalar(0.48);
  mail.group.add(box.group);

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
  const flowerGeo = new SphereGeometry(0.045, 14, 10);
  treeSpots.forEach(([a, r, s]) => {
    const t = kit.tree(s);
    for (let i = 0; i < 6; i++) {
      // blossoms sit on the skin of the crown, facing out
      const b = rand() * Math.PI * 2;
      const f = new Mesh(flowerGeo, mat(C.flower));
      f.position.set(Math.cos(b) * 0.43, 0.8 + rand() * 0.3, Math.sin(b) * 0.43);
      t.add(f);
    }
    place(t, a, r);
    island.add(t);
    trees.push(t);
  });
  const stoneGeo = kit.stone(0.2).scale(1, 0.28, 1);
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
  const flyMat = new PointsMaterial({ color: 0xffe08a, size: 0.13, map: kit.dot(), transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false });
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
      box.pose(mail.hover);
      puffs.forEach((p) => {
        const k = (t * 0.25 + p.userData.offset) % 1;
        p.position.set(smokeOrigin.x + Math.sin(k * 6 + p.userData.offset * 9) * 0.12, smokeOrigin.y + k * 1.4, smokeOrigin.z);
        p.scale.setScalar(0.5 + k * 1.5);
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
