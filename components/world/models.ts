// The props that stand on the islands. Everything is built from rounded
// shapes with an ink outline, and most of it is shared between worlds.

import {
  BufferAttribute,
  BufferGeometry,
  CapsuleGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  Path,
  PlaneGeometry,
  Quaternion,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import type { Material, Object3D } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { C, Kit } from "./kit";
import type { Spot } from "./kit";

type P3 = [number, number, number];

/** a box with soft edges */
export function rbox(w: number, h: number, d: number, r = Math.min(w, h, d) * 0.24) {
  return new RoundedBoxGeometry(w, h, d, 2, Math.min(r, 0.08));
}

/** a rod from one point to another */
export function stick(a: P3, b: P3, r0: number, r1 = r0, seg = 10) {
  const from = new Vector3(...a);
  const dir = new Vector3(...b).sub(from);
  const g = new CylinderGeometry(r1, r0, dir.length(), seg);
  g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir.clone().normalize()));
  g.translate(from.x + dir.x / 2, from.y + dir.y / 2, from.z + dir.z / 2);
  return g;
}

/** a shape turned on a lathe, from [radius, height] pairs */
export const lathe = (pts: [number, number][], seg = 28) => new LatheGeometry(pts.map(([x, y]) => new Vector2(x, y)), seg);

/** a box that narrows toward the top; the building block of roofs */
function frustum(w0: number, d0: number, w1: number, d1: number, h: number) {
  const a = [[-w0, 0, -d0], [w0, 0, -d0], [w0, 0, d0], [-w0, 0, d0]].map((p) => [p[0] / 2, p[1], p[2] / 2]);
  const b = [[-w1, h, -d1], [w1, h, -d1], [w1, h, d1], [-w1, h, d1]].map((p) => [p[0] / 2, p[1], p[2] / 2]);
  const pos: number[] = [];
  const quad = (p: number[], q: number[], r: number[], s: number[]) => pos.push(...p, ...q, ...r, ...p, ...r, ...s);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    quad(a[j], a[i], b[i], b[j]);
  }
  quad(b[3], b[2], b[1], b[0]);
  quad(a[0], a[1], a[2], a[3]);
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.computeVertexNormals();
  return g;
}

/** adds an outlined part; with a spot, the part is clickable and lights up with it */
export function add(kit: Kit, parent: Object3D, s: Spot | null, geo: BufferGeometry, m: number | Material | Material[], at: P3 = [0, 0, 0], rot: P3 = [0, 0, 0]) {
  const g = kit.outlined(geo, typeof m === "number" ? kit.mat(m) : m, s?.outline);
  g.position.set(...at);
  g.rotation.set(...rot);
  parent.add(g);
  if (s) kit.hit(s, g.children[0]);
  return g;
}

/** adds a small detail without an outline */
export function detail(kit: Kit, parent: Object3D, geo: BufferGeometry, m: number | Material, at: P3 = [0, 0, 0], rot: P3 = [0, 0, 0]) {
  const mesh = new Mesh(geo, typeof m === "number" ? kit.mat(m) : m);
  mesh.position.set(...at);
  mesh.rotation.set(...rot);
  parent.add(mesh);
  return mesh;
}

/** a hipped roof laid in courses, with a ridge on top */
export function roof(kit: Kit, s: Spot | null, w: number, d: number, h: number, color: number, courses = 5) {
  const g = new Group();
  const ridge = Math.max(0.12, w - d);
  for (let i = 0; i < courses; i++) {
    const k0 = i / courses;
    const k1 = (i + 1) / courses;
    const W = (k: number) => w + (ridge - w) * k;
    const D = (k: number) => d + (0.1 - d) * k;
    const lip = 1 + 0.05 * (1 - k0);
    add(kit, g, s, frustum(W(k0) * lip, D(k0) * lip, W(k1), D(k1), h / courses), color, [0, k0 * h, 0]);
  }
  add(kit, g, s, new CapsuleGeometry(0.06, ridge, 6, 14), C.woodDark, [0, h + 0.02, 0], [0, 0, Math.PI / 2]);
  return g;
}

const petal = (w: number, h: number) => {
  // a mailbox profile: straight sides, half a circle on top
  const sh = new Shape();
  const r = w / 2;
  sh.moveTo(-r, 0);
  sh.lineTo(r, 0);
  sh.lineTo(r, h - r);
  sh.absarc(0, h - r, r, 0, Math.PI, false);
  sh.lineTo(-r, 0);
  return sh;
};

/** Mailbox on a post. The door opens and a letter comes out. `open` runs 0 to 1. */
export function mailbox(kit: Kit, s: Spot, label?: string) {
  const g = new Group();
  add(kit, g, s, rbox(0.2, 1.3, 0.2), C.wood, [0, 0.65, 0]);
  add(kit, g, s, rbox(0.62, 0.09, 0.8), C.woodDark, [0, 1.3, 0]);
  for (const z of [-0.09, 0.09]) add(kit, g, s, stick([0, 0.95, z], [0, 1.27, z * 3.4], 0.035), C.woodDark);
  const w = 0.74;
  const h = 0.86;
  const depth = 1.1;
  const body = new ExtrudeGeometry(petal(w, h), { depth, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3, curveSegments: 24 });
  body.translate(0, 1.37, -depth / 2);
  add(kit, g, s, body, C.roof);
  // two raised bands and a dark mouth
  for (const z of [-0.36, 0.3]) {
    const band = new ExtrudeGeometry(petal(w + 0.07, h + 0.05), { depth: 0.05, bevelEnabled: false, curveSegments: 24 });
    band.translate(0, 1.355, z);
    detail(kit, g, band, 0xa8442e);
  }
  detail(kit, g, new ShapeGeometry(petal(w * 0.88, h * 0.92), 24), 0x3a1c16, [0, 1.4, depth / 2 + 0.028]);

  const door = new Group();
  const leaf = new ExtrudeGeometry(petal(w * 0.96, h * 0.97), { depth: 0.04, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 24 });
  add(kit, door, s, leaf, 0xd2664a);
  add(kit, door, s, new SphereGeometry(0.045, 14, 10), C.clayYellow, [0, 0.66, 0.08]);
  if (label) {
    const tex = kit.textTexture([label], { w: 512, h: 128, size: 66, bg: "#f2eee4" });
    add(kit, door, s, rbox(0.62, 0.17, 0.02, 0.008), C.white, [0, 0.36, 0.06]);
    const name = new Mesh(new PlaneGeometry(0.58, 0.145), new MeshBasicMaterial({ map: tex }));
    name.position.set(0, 0.36, 0.074);
    door.add(name);
  }
  door.position.set(0, 1.38, depth / 2 + 0.04);
  g.add(door);

  const flag = new Group();
  add(kit, flag, s, rbox(0.045, 0.52, 0.06), C.ink, [0, 0.24, 0]);
  add(kit, flag, s, rbox(0.05, 0.2, 0.3), C.clayYellow, [0, 0.43, 0.13]);
  flag.position.set(w / 2 + 0.06, 1.72, -0.12);
  g.add(flag);

  const letter = new Group();
  add(kit, letter, null, rbox(0.52, 0.34, 0.025, 0.01), C.white);
  const fold = new BufferGeometry();
  fold.setAttribute("position", new BufferAttribute(new Float32Array([-0.25, 0.16, 0, 0, -0.02, 0, 0.25, 0.16, 0]), 3));
  fold.computeVertexNormals();
  detail(kit, letter, fold, 0xe2d8c4, [0, 0, 0.0145]);
  detail(kit, letter, new CircleGeometry(0.045, 20), C.roof, [0, -0.01, 0.017]);
  letter.scale.setScalar(0.9);
  g.add(letter);

  const pose = (open: number) => {
    door.rotation.x = open * 1.75;
    flag.rotation.x = -Math.PI / 2 + open * (Math.PI / 2);
    letter.visible = open > 0.12;
    const k = Math.max(0, (open - 0.15) / 0.85);
    letter.position.set(0, 1.72 + k * 0.16, 0.2 + k * 0.72);
    letter.rotation.x = -k * 0.18;
  };
  pose(0);
  return { group: g, pose };
}

const legs = (kit: Kit, g: Group, s: Spot | null, top: number, spread: number, r: number, color: number) => {
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    add(kit, g, s, stick([Math.sin(a) * spread, 0, Math.cos(a) * spread], [Math.sin(a) * 0.05, top, Math.cos(a) * 0.05], r * 0.85, r), color);
  }
};

/** Cinema camera on a wooden tripod, lens along +z. Returns the record light's material. */
export function filmCamera(kit: Kit, s: Spot) {
  const g = new Group();
  const rec = new MeshBasicMaterial({ color: 0xff3b30 });
  legs(kit, g, s, 0.82, 0.42, 0.034, C.wood);
  add(kit, g, s, new CylinderGeometry(0.1, 0.12, 0.09, 20), C.black, [0, 0.85, 0]);
  add(kit, g, s, stick([0.06, 0.88, -0.05], [0.24, 0.74, -0.42], 0.02), C.black);
  add(kit, g, s, rbox(0.34, 0.36, 0.56), C.black, [0, 1.1, -0.04]);
  add(kit, g, s, rbox(0.3, 0.26, 0.2), 0x45423e, [0, 1.08, -0.4]);
  add(kit, g, s, lathe([[0, 0], [0.13, 0], [0.13, 0.12], [0.11, 0.14], [0.11, 0.24], [0.145, 0.28], [0.145, 0.38], [0.12, 0.38], [0.1, 0.34], [0, 0.34]]), 0x45423e, [0, 1.12, 0.23], [Math.PI / 2, 0, 0]);
  detail(kit, g, new CircleGeometry(0.1, 28), new MeshBasicMaterial({ color: 0x5b78d6 }), [0, 1.12, 0.575]);
  detail(kit, g, new CircleGeometry(0.03, 16), new MeshBasicMaterial({ color: 0xdfe8ff }), [-0.035, 1.155, 0.578]);
  // handle, viewfinder, film magazine
  add(kit, g, s, new TorusGeometry(0.13, 0.026, 8, 20, Math.PI), C.black, [0, 1.28, -0.02], [0, Math.PI / 2, 0]);
  add(kit, g, s, stick([-0.24, 1.2, -0.18], [-0.24, 1.2, 0.12], 0.055), C.black);
  detail(kit, g, rbox(0.012, 0.2, 0.3, 0.005), C.roof, [0.176, 1.1, -0.04]);
  detail(kit, g, new SphereGeometry(0.03, 14, 10), rec, [0.11, 1.3, 0.2]);
  return { group: g, rec };
}

/** Ben the cat, sitting. The tail is its own group, so it can sway. */
export function catModel(kit: Kit, s: Spot) {
  const g = new Group();
  const body = lathe([[0, 0], [0.24, 0.01], [0.3, 0.08], [0.315, 0.2], [0.27, 0.38], [0.2, 0.54], [0.14, 0.64], [0, 0.68]]);
  add(kit, g, s, body, C.cat).scale.z = 0.92;
  const bib = detail(kit, g, new SphereGeometry(0.19, 24, 18), 0xe8e1d3, [0, 0.33, 0.12]);
  bib.scale.set(0.8, 1.25, 0.95);
  for (const x of [-0.1, 0.1]) {
    add(kit, g, s, new CapsuleGeometry(0.062, 0.22, 6, 16), C.cat, [x, 0.17, 0.24]);
    add(kit, g, s, new SphereGeometry(0.075, 18, 12), 0xe8e1d3, [x, 0.055, 0.285]).scale.set(1, 0.7, 1.2);
  }
  const head = new Group();
  add(kit, head, s, new SphereGeometry(0.24, 30, 22), C.cat).scale.set(1.08, 0.92, 0.95);
  for (const x of [-0.13, 0.13]) {
    add(kit, head, s, new ConeGeometry(0.085, 0.18, 20), C.catDark, [x, 0.22, 0], [0, 0, -x * 2.2]);
    detail(kit, head, new ConeGeometry(0.05, 0.11, 16), 0xe3a294, [x * 0.98, 0.2, 0.042], [0.1, 0, -x * 2.2]);
    detail(kit, head, new SphereGeometry(0.036, 16, 12), C.ink, [x * 0.72, 0.035, 0.203]).scale.set(0.85, 1.15, 0.6);
    detail(kit, head, new SphereGeometry(0.011, 8, 6), new MeshBasicMaterial({ color: 0xffffff }), [x * 0.72 + 0.01, 0.055, 0.226]);
    detail(kit, head, new SphereGeometry(0.06, 18, 12), 0xe8e1d3, [x * 0.3, -0.055, 0.19]).scale.set(1, 0.8, 0.8);
    for (const y of [-0.045, -0.075]) detail(kit, head, stick([x * 0.6, y, 0.21], [x * 2.1, y * 1.6 + 0.035, 0.17], 0.004, 0.002, 5), C.ink);
  }
  detail(kit, head, new SphereGeometry(0.022, 14, 10), 0xd9766a, [0, -0.02, 0.24]).scale.set(1.3, 0.8, 0.8);
  // three stripes on the forehead
  for (const x of [-0.05, 0, 0.05]) detail(kit, head, new CapsuleGeometry(0.011, 0.07, 4, 8), C.catDark, [x, 0.155, 0.168], [-0.85, 0, 0]);
  head.position.set(0, 0.78, 0.08);
  g.add(head);
  const tail = new Group();
  const curve = new CatmullRomCurve3([[0, 0, 0], [0.16, 0.01, -0.12], [0.34, 0.12, -0.12], [0.4, 0.36, -0.04], [0.34, 0.52, 0.0]].map((p) => new Vector3(p[0], p[1], p[2])));
  add(kit, tail, s, new TubeGeometry(curve, 28, 0.05, 12), C.catDark);
  add(kit, tail, s, new SphereGeometry(0.056, 16, 12), 0xe8e1d3, [0.34, 0.53, 0]);
  tail.position.set(0.05, 0.08, -0.2);
  g.add(tail);
  return { group: g, tail, head };
}

/** Logi's sketch on an easel */
export function easel(kit: Kit, s: Spot | null, map: MeshBasicMaterial["map"]) {
  const g = new Group();
  add(kit, g, s, stick([-0.36, 0, 0.12], [-0.06, 1.32, -0.04], 0.026), C.wood);
  add(kit, g, s, stick([0.36, 0, 0.12], [0.06, 1.32, -0.04], 0.026), C.wood);
  add(kit, g, s, stick([0, 0, -0.46], [0, 1.24, -0.06], 0.024), C.woodDark);
  add(kit, g, s, rbox(0.74, 0.05, 0.12), C.wood, [0, 0.47, 0.1]);
  const board = new Group();
  add(kit, board, s, rbox(0.68, 0.68, 0.045, 0.01), C.white);
  const pic = new Mesh(new PlaneGeometry(0.62, 0.62), new MeshBasicMaterial({ map }));
  pic.position.z = 0.0245;
  board.add(pic);
  if (s) kit.hit(s, pic);
  board.position.set(0, 0.84, 0.085);
  board.rotation.x = -0.12;
  g.add(board);
  return g;
}

/** Open laptop with a picture on the screen, about 0.8 wide */
export function laptop(kit: Kit, s: Spot | null, map: MeshBasicMaterial["map"]) {
  const g = new Group();
  add(kit, g, s, rbox(0.84, 0.045, 0.56, 0.018), 0x4a4742, [0, 0.025, 0]);
  detail(kit, g, rbox(0.7, 0.01, 0.26, 0.004), C.black, [0, 0.05, -0.08]);
  detail(kit, g, rbox(0.24, 0.008, 0.14, 0.003), 0x5d5953, [0, 0.05, 0.17]);
  const lid = new Group();
  add(kit, lid, s, rbox(0.84, 0.55, 0.035, 0.014), 0x4a4742, [0, 0.275, 0]);
  const scr = new Mesh(new PlaneGeometry(0.76, 0.46), new MeshBasicMaterial({ map }));
  scr.position.set(0, 0.285, 0.0185);
  lid.add(scr);
  lid.position.set(0, 0.045, -0.27);
  lid.rotation.x = -0.24;
  g.add(lid);
  return g;
}

/** One of the little bots. Feet at y = 0. */
export function robot(kit: Kit, s: Spot | null, color: number) {
  const g = new Group();
  for (const x of [-0.07, 0.07]) add(kit, g, s, new CapsuleGeometry(0.034, 0.05, 4, 12), C.black, [x, 0.05, 0.01]);
  add(kit, g, s, rbox(0.27, 0.22, 0.21, 0.06), color, [0, 0.2, 0]);
  for (const x of [-0.165, 0.165]) add(kit, g, s, new CapsuleGeometry(0.026, 0.08, 4, 12), C.black, [x, 0.19, 0], [0, 0, x * 1.6]);
  add(kit, g, s, rbox(0.25, 0.18, 0.2, 0.06), C.black, [0, 0.41, 0]);
  const eyes = new MeshBasicMaterial({ color: 0x9fd28b });
  for (const x of [-0.05, 0.05]) detail(kit, g, new CircleGeometry(0.024, 16), eyes, [x, 0.42, 0.103]);
  detail(kit, g, stick([0, 0.49, 0], [0, 0.58, 0], 0.009, 0.009, 6), C.ink);
  detail(kit, g, new SphereGeometry(0.03, 14, 10), new MeshBasicMaterial({ color: 0xff5a45 }), [0, 0.6, 0]);
  return g;
}

export function book(kit: Kit, s: Spot | null, w: number, d: number, h: number, color: number) {
  const g = new Group();
  add(kit, g, s, rbox(w, h, d, 0.02), color, [0, h / 2, 0]);
  // the pages sit just proud of the open sides
  detail(kit, g, rbox(w - 0.05, h * 0.66, d + 0.012, 0.006), 0xfaf5e8, [0.03, h / 2, 0]);
  return g;
}

/** A signpost arm: a painted arrow board with the name on both sides, pointing to +x or -x */
export function signArm(kit: Kit, s: Spot, label: string, color: number, dir: 1 | -1) {
  const w = 1.62;
  const h = 0.4;
  const sh = new Shape();
  sh.moveTo(-0.14, -h / 2);
  sh.lineTo(w - 0.24, -h / 2);
  sh.lineTo(w, 0);
  sh.lineTo(w - 0.24, h / 2);
  sh.lineTo(-0.14, h / 2);
  sh.lineTo(-0.06, 0);
  sh.closePath();
  const geo = new ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.022, bevelSegments: 3 });
  geo.translate(0, 0, -0.035);
  if (dir < 0) geo.rotateY(Math.PI);
  add(kit, s.group, s, geo, color);
  const tex = kit.textTexture([label], { w: 512, h: 128, size: 84, bg: "none", fg: "#fbf7ee" });
  const m = new MeshBasicMaterial({ map: tex, transparent: true });
  for (const side of [1, -1]) {
    const face = new Mesh(new PlaneGeometry(1.3, 0.325), m);
    face.position.set(dir * 0.72, 0, side * 0.0605);
    if (side < 0) face.rotation.y = Math.PI;
    s.group.add(face);
    // two nails, where the board meets the post
    for (const y of [-0.09, 0.09]) detail(kit, s.group, new SphereGeometry(0.02, 10, 8), 0xd8cdb8, [dir * 0.015, y, side * 0.06]);
  }
}

/** A film reel: a disc with five windows, facing +z */
export function reel(kit: Kit, r: number, color: number) {
  const sh = new Shape();
  sh.absarc(0, 0, r, 0, Math.PI * 2, false);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const hole = new Path();
    hole.absarc(Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58, r * 0.2, 0, Math.PI * 2, true);
    sh.holes.push(hole);
  }
  const g = new Group();
  const side = new ExtrudeGeometry(sh, { depth: 0.025, bevelEnabled: false, curveSegments: 24 });
  add(kit, g, null, side, color, [0, 0, 0.045]);
  add(kit, g, null, side, color, [0, 0, -0.07]);
  detail(kit, g, new CylinderGeometry(r * 0.82, r * 0.82, 0.09, 36), 0x2f2b28, [0, 0, 0], [Math.PI / 2, 0, 0]);
  add(kit, g, null, new CylinderGeometry(0.05, 0.05, 0.2, 18), C.white, [0, 0, 0], [Math.PI / 2, 0, 0]);
  return g;
}

/** Projector with two reels on a crate */
export function projector(kit: Kit) {
  const g = new Group();
  add(kit, g, null, rbox(0.8, 0.5, 0.6), C.wood, [0, 0.25, 0]);
  for (const y of [0.13, 0.37]) detail(kit, g, rbox(0.81, 0.03, 0.61, 0.01), C.woodDark, [0, y, 0]);
  add(kit, g, null, rbox(0.66, 0.4, 0.34), 0x45423e, [0, 0.71, 0]);
  add(kit, g, null, new CylinderGeometry(0.09, 0.11, 0.22, 24), C.black, [-0.42, 0.72, 0], [0, 0, Math.PI / 2]);
  detail(kit, g, new CircleGeometry(0.075, 24), kit.glow(0xfff3d6), [-0.532, 0.72, 0], [0, -Math.PI / 2, 0]);
  add(kit, g, null, stick([-0.12, 0.9, 0.05], [-0.34, 1.22, 0.05], 0.03), C.black);
  add(kit, g, null, stick([0.12, 0.9, 0.05], [0.36, 1.12, 0.05], 0.03), C.black);
  const a = reel(kit, 0.32, 0x9a7cf0);
  a.position.set(-0.34, 1.24, 0.17);
  const b = reel(kit, 0.25, 0x4cc2c4);
  b.position.set(0.36, 1.14, 0.17);
  g.add(a, b);
  return { group: g, reels: [a, b] };
}

/** Folding director's chair, facing +z */
export function directorChair(kit: Kit) {
  const g = new Group();
  for (const z of [-0.24, 0.24]) {
    add(kit, g, null, stick([-0.3, 0.02, z], [0.28, 0.56, z], 0.028), C.wood);
    add(kit, g, null, stick([0.3, 0.02, z], [-0.28, 0.56, z], 0.028), C.wood);
  }
  for (const x of [-0.3, 0.3]) {
    add(kit, g, null, stick([x, 0.02, -0.28], [x, 0.02, 0.28], 0.028), C.wood);
    add(kit, g, null, stick([x, 0.55, -0.24], [x, 1.2, -0.27], 0.028), C.wood);
    add(kit, g, null, stick([x, 0.55, 0.22], [x, 0.82, 0.22], 0.026), C.wood);
    add(kit, g, null, rbox(0.075, 0.045, 0.58), C.woodDark, [x, 0.84, 0]);
  }
  add(kit, g, null, rbox(0.62, 0.05, 0.5), C.roof, [0, 0.57, 0]);
  add(kit, g, null, rbox(0.7, 0.28, 0.05), C.roof, [0, 1.04, -0.265]);
  return g;
}

/** Studio light with barn doors, aimed along +z and tilted down */
export function studioLight(kit: Kit) {
  const g = new Group();
  legs(kit, g, null, 0.55, 0.42, 0.026, C.black);
  add(kit, g, null, stick([0, 0.45, 0], [0, 1.72, 0], 0.03), C.black);
  const yoke = new TorusGeometry(0.31, 0.022, 8, 28, Math.PI);
  add(kit, g, null, yoke, C.black, [0, 2.02, 0], [0, 0, Math.PI]);
  const head = new Group();
  add(kit, head, null, lathe([[0, -0.3], [0.14, -0.29], [0.22, -0.2], [0.25, 0.0], [0.27, 0.16], [0.24, 0.16], [0, 0.12]]), 0x45423e, [0, 0, 0], [Math.PI / 2, 0, 0]);
  detail(kit, head, new CircleGeometry(0.235, 32), 0xe9e4da, [0, 0, 0.163]);
  detail(kit, head, new CircleGeometry(0.235, 32), kit.glow(0xfff3d6), [0, 0, 0.166]);
  for (let i = 0; i < 4; i++) {
    const arm = new Group();
    add(kit, arm, null, rbox(0.36, 0.24, 0.02, 0.008), C.black, [0, 0.12, 0]);
    const hinge = new Group();
    arm.rotation.x = 0.95;
    arm.position.set(0, 0.25, 0.17);
    hinge.add(arm);
    hinge.rotation.z = (i * Math.PI) / 2;
    head.add(hinge);
  }
  head.position.set(0, 2.02, 0);
  head.rotation.x = 0.42;
  g.add(head);
  return g;
}

/** Clapperboard, standing on its lower edge */
export function clapper(kit: Kit, lines: string[]) {
  const g = new Group();
  add(kit, g, null, rbox(0.66, 0.46, 0.05, 0.015), C.black, [0, 0.23, 0]);
  const label = new Mesh(new PlaneGeometry(0.58, 0.36), new MeshBasicMaterial({ map: kit.textTexture(lines, { w: 512, h: 318, bg: "#2a2826", fg: "#f2eee4", size: 56 }) }));
  label.position.set(0, 0.21, 0.0265);
  g.add(label);
  // both sticks carry the same stripes; the upper one is hinged at the left end
  const stripes = (parent: Object3D, y: number) => {
    add(kit, parent, null, rbox(0.66, 0.085, 0.055, 0.012), C.white, [0.33, y, 0]);
    for (let i = 0; i < 5; i++) {
      const p = new Shape();
      p.moveTo(0.05 + i * 0.125, -0.036);
      p.lineTo(0.11 + i * 0.125, -0.036);
      p.lineTo(0.085 + i * 0.125, 0.036);
      p.lineTo(0.025 + i * 0.125, 0.036);
      detail(kit, parent, new ShapeGeometry(p), C.black, [0, y, 0.0285]);
    }
  };
  const low = new Group();
  low.position.set(-0.33, 0.46, 0);
  stripes(low, 0.045);
  g.add(low);
  const up = new Group();
  up.position.set(-0.33, 0.55, 0);
  up.rotation.z = 0.36;
  stripes(up, 0.045);
  g.add(up);
  return g;
}

/** A paper lantern on a short post, for paths and doorways */
export function lampPost(kit: Kit, h = 1.5) {
  const g = new Group();
  add(kit, g, null, stick([0, 0, 0], [0, h, 0], 0.055, 0.042, 12), C.woodDark);
  add(kit, g, null, lathe([[0, 0], [0.13, 0], [0.12, 0.06], [0.07, 0.1], [0, 0.1]]), C.rockDeep);
  add(kit, g, null, stick([-0.05, h - 0.06, 0], [0.38, h - 0.06, 0], 0.028), C.woodDark);
  add(kit, g, null, new SphereGeometry(0.06, 16, 12), C.roof, [0, h + 0.03, 0]);
  const l = paperLantern(kit);
  l.position.set(0.32, h - 0.1, 0);
  g.add(l);
  return g;
}

/** hangs from its origin */
export function paperLantern(kit: Kit) {
  const l = new Group();
  detail(kit, l, stick([0, 0, 0], [0, -0.09, 0], 0.007, 0.007, 5), C.ink);
  const body = lathe([[0.075, -0.4], [0.14, -0.35], [0.165, -0.25], [0.14, -0.15], [0.075, -0.1]], 24);
  add(kit, l, null, body, 0xf6e7c8);
  const lit = detail(kit, l, body.clone().scale(1.012, 1, 1.012), kit.glow(0xffc86e));
  lit.renderOrder = 1;
  for (const [y, r] of [[-0.18, 0.153], [-0.25, 0.168], [-0.32, 0.153]]) detail(kit, l, new TorusGeometry(r, 0.006, 5, 28), C.roof, [0, y, 0], [Math.PI / 2, 0, 0]);
  for (const y of [-0.095, -0.405]) detail(kit, l, new CylinderGeometry(0.078, 0.078, 0.03, 20), C.black, [0, y, 0]);
  return l;
}
