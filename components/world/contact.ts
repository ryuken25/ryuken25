// World 4: Contact. A post office at dawn: a big mailbox for email, a signpost
// with one painted arm per place you can find me, and paper planes overhead.

import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Group,
  MeshBasicMaterial,
  PlaneGeometry,
  SphereGeometry,
  Vector3,
} from "three";
import { C, Kit } from "./kit";
import { add, detail, lampPost, lathe, mailbox, paperLantern, rbox, roof, signArm, stick } from "./models";
import type { Pose, WorldPart } from "./types";
import { site } from "@/data/content";

export function contactPose(origin: Vector3): Pose {
  return {
    pos: origin.clone().add(new Vector3(0.6, 5.4, 18)),
    look: origin.clone().add(new Vector3(0, 1.5, 0)),
  };
}

export const SIGNS: { id: string; label: string; color: number }[] = [
  { id: "c:github", label: "GitHub", color: 0x3a3733 },
  { id: "c:linkedin", label: "LinkedIn", color: 0x2f6db5 },
  { id: "c:instagram", label: "Instagram", color: 0xc64d7f },
  { id: "c:tiktok", label: "TikTok", color: 0x23857f },
  { id: "c:fiverr", label: "Fiverr", color: 0x2f9a5b },
  { id: "c:resume", label: "Resume", color: 0xb9502f },
].filter((s) => s.id !== "c:fiverr" || site.fiverrHandle);

const TOP = 0.35;

export function buildContact(kit: Kit, reduced: boolean, light: boolean): WorldPart {
  const root = new Group();
  const spin = new Group();
  root.add(spin);
  const rand = kit.rand;
  spin.add(kit.island(5.2, 4.6, 0xa3bd74, [[-1.7, -1.5, 1.75], [0.25, 1.75, 0.55], [2.5, 0.5, 0.4], [-3.2, 1.6, 0.8], [-0.7, 0.8, 0.5], [0, 3, 0.7], [-0.4, 2, 0.5]]));

  // stepping stones from the edge to the mailbox and on to the door
  const stone = kit.stone(0.27).scale(1, 0.26, 0.85);
  [[0.75, 4.3], [0.4, 3.75], [0.7, 3.2], [0.35, 2.65], [-0.35, 2.1], [-0.6, 1.5], [-0.95, 0.95], [-1.1, 0.4]].forEach(([x, z], i) => {
    const st = detail(kit, spin, stone, 0xe2d6c0, [x, TOP + 0.02, z], [0, i * 1.9, 0]);
    st.receiveShadow = kit.shadows;
  });

  // the big mailbox: email
  const mail = kit.spot("c:email", spin, 2.6);
  mail.group.position.set(0.25, TOP, 1.75);
  mail.group.rotation.y = -0.38;
  mail.baseY = TOP;
  const box = mailbox(kit, mail, site.email);
  mail.group.add(box.group);

  // signpost: one arm per link
  const post = new Group();
  post.position.set(2.75, TOP, 0.1);
  spin.add(post);
  add(kit, post, null, stick([0, 0, 0], [0, 3.55, 0], 0.1, 0.075, 18), C.woodDark);
  add(kit, post, null, kit.stone(0.3).scale(1, 0.8, 1), C.rock, [0, 0.06, 0]);
  add(kit, post, null, kit.stone(0.17), C.rockDeep, [0.27, 0.04, 0.16]);
  add(kit, post, null, lathe([[0, 0], [0.13, 0], [0.13, 0.05], [0.06, 0.09], [0.1, 0.17], [0.1, 0.23], [0.05, 0.31], [0, 0.33]], 26), C.clayYellow, [0, 3.52, 0]);
  const arms: Group[] = [];
  SIGNS.forEach((sg, i) => {
    post.userData.sign = true;
    const s = kit.spot(sg.id, post, 0.5);
    const dir = i % 2 ? -1 : 1;
    s.group.position.set(0, 3.24 - i * 0.47, 0.11);
    s.group.rotation.y = -dir * 0.2 + (i - 2) * 0.05;
    s.baseY = s.group.position.y;
    signArm(kit, s, sg.label, sg.color, dir);
    arms.push(s.group);
  });

  // the post office
  {
    const hut = new Group();
    add(kit, hut, null, rbox(2.5, 0.16, 1.9), C.rock, [0, 0.08, 0.05]);
    add(kit, hut, null, rbox(2.1, 1.3, 1.45, 0.03), C.cream, [0, 0.8, 0]);
    for (const x of [-1.02, 1.02]) for (const z of [-0.69, 0.69]) add(kit, hut, null, rbox(0.12, 1.32, 0.12), C.wood, [x, 0.81, z]);
    detail(kit, hut, rbox(2.02, 0.09, 0.03), C.wood, [0, 0.55, 0.735]);
    const top = roof(kit, null, 2.75, 2.15, 1.0, 0x3f62b8, 6);
    top.position.y = 1.44;
    hut.add(top);
    // door, half open to the light inside
    add(kit, hut, null, rbox(0.62, 1.02, 0.06), C.woodDark, [0.42, 0.66, 0.73]);
    detail(kit, hut, new PlaneGeometry(0.5, 0.92), 0x5a3a28, [0.42, 0.63, 0.7625]);
    for (const y of [0.4, 0.82]) detail(kit, hut, rbox(0.36, 0.3, 0.02, 0.008), C.wood, [0.42, y, 0.767]);
    detail(kit, hut, new SphereGeometry(0.03, 14, 10), C.clayYellow, [0.6, 0.62, 0.79]);
    add(kit, hut, null, rbox(0.74, 0.08, 0.34), C.rock, [0.42, 0.13, 1.06]);
    // window with a warm lamp behind it, shutters and a flower box
    add(kit, hut, null, rbox(0.62, 0.52, 0.05), C.woodDark, [-0.5, 0.94, 0.73]);
    detail(kit, hut, new PlaneGeometry(0.52, 0.42), 0x9fb6c9, [-0.5, 0.94, 0.757]);
    detail(kit, hut, new PlaneGeometry(0.52, 0.42), kit.glow(0xffc46b), [-0.5, 0.94, 0.759]);
    detail(kit, hut, rbox(0.025, 0.44, 0.02, 0.005), C.woodDark, [-0.5, 0.94, 0.765]);
    detail(kit, hut, rbox(0.54, 0.025, 0.02, 0.005), C.woodDark, [-0.5, 0.94, 0.765]);
    for (const x of [-0.93, -0.07]) add(kit, hut, null, rbox(0.2, 0.52, 0.035), 0x3f62b8, [x, 0.94, 0.75]);
    add(kit, hut, null, rbox(0.66, 0.13, 0.16), C.wood, [-0.5, 0.62, 0.82]);
    for (let i = 0; i < 6; i++) detail(kit, hut, new SphereGeometry(0.05, 14, 10), i % 2 ? C.roof : C.flower, [-0.75 + i * 0.1, 0.72 + (i % 3) * 0.02, 0.84]);
    // sign over the eaves
    add(kit, hut, null, rbox(1.34, 0.34, 0.06), C.black, [0, 1.72, 1.06]);
    detail(kit, hut, new PlaneGeometry(1.26, 0.29), new MeshBasicMaterial({ map: kit.textTexture(["Pos · Post"], { w: 512, h: 118, size: 78, bg: "#2a2826", fg: "#f2eee4" }) }), [0, 1.72, 1.093]);
    // chimney and a lantern by the door
    add(kit, hut, null, rbox(0.26, 0.6, 0.26), C.roof, [0.72, 2.1, -0.35]);
    add(kit, hut, null, rbox(0.34, 0.08, 0.34), C.rock, [0.72, 2.42, -0.35]);
    const l = paperLantern(kit);
    l.scale.setScalar(0.8);
    l.position.set(0.95, 1.36, 0.95);
    hut.add(l);
    // parcels waiting to go out
    const parcel = (x: number, y: number, z: number, w: number, h: number, turn: number, color: number) => {
      const g = add(kit, hut, null, rbox(w, h, w * 0.8, 0.02), color, [x, y + h / 2, z], [0, turn, 0]);
      detail(kit, g, rbox(w * 0.14, h + 0.012, w * 0.8 + 0.012, 0.004), C.white);
      detail(kit, g, rbox(w + 0.012, h + 0.012, w * 0.12, 0.004), C.white);
    };
    parcel(-1.05, 0, 1.35, 0.46, 0.32, 0.25, 0xc89a6a);
    parcel(-1.02, 0.32, 1.33, 0.3, 0.22, -0.3, 0xb5825a);
    parcel(-0.52, 0, 1.45, 0.32, 0.26, -0.15, 0xd2a878);
    hut.position.set(-1.7, TOP, -1.5);
    hut.rotation.y = 0.24;
    spin.add(hut);
  }

  // a bench under a lamp, for reading the mail
  {
    const g = new Group();
    for (const y of [0, 1, 2]) add(kit, g, null, rbox(1.2, 0.04, 0.12), C.wood, [0, 0.4, -0.13 + y * 0.14]);
    for (const y of [0.62, 0.78]) add(kit, g, null, rbox(1.2, 0.11, 0.04), C.wood, [0, y, -0.24], [-0.14, 0, 0]);
    for (const x of [-0.48, 0.48]) {
      add(kit, g, null, stick([x, 0, 0.18], [x, 0.39, 0.14], 0.03), C.black);
      add(kit, g, null, stick([x, 0, -0.2], [x, 0.86, -0.28], 0.03), C.black);
    }
    g.position.set(-3.2, TOP, 1.55);
    g.rotation.y = 0.7;
    spin.add(g);
    const lamp = lampPost(kit, 1.85);
    lamp.position.set(-2.3, TOP, 0.75);
    lamp.rotation.y = Math.PI;
    spin.add(lamp);
  }

  // a low fence along the back
  for (let i = 0; i < 7; i++) {
    const a0 = -1.28 + i * 0.17;
    const p = (a: number, y: number): [number, number, number] => [Math.cos(a) * 4.7, TOP + y, Math.sin(a) * 4.7];
    add(kit, spin, null, stick(p(a0, 0), p(a0, 0.52), 0.05, 0.042, 12), C.wood);
    detail(kit, spin, new SphereGeometry(0.052, 14, 10), C.wood, p(a0, 0.53));
    if (i < 6) for (const y of [0.2, 0.38]) detail(kit, spin, stick(p(a0, y), p(a0 + 0.17, y), 0.024), C.woodDark);
  }

  const trees: Group[] = [];
  for (const [x, z, s] of [[-4.0, -0.7, 1.15], [0.6, -3.7, 1.25], [4.0, 1.8, 0.95], [-3.6, -2.9, 0.95], [-3.0, 3.1, 0.8]]) {
    const t = kit.tree(s);
    t.position.set(x, TOP, z);
    spin.add(t);
    trees.push(t);
  }
  // round bushes at their feet
  for (const [x, z, s] of [[1.3, -3.5, 0.34], [4.3, 0.95, 0.28], [-4.4, 0.1, 0.3], [3.3, 2.7, 0.22]]) {
    add(kit, spin, null, kit.stone(s), C.leaf, [x, TOP + s * 0.5, z]);
    add(kit, spin, null, kit.stone(s * 0.7), C.leafDeep, [x + s, TOP + s * 0.3, z + s * 0.5]);
  }

  // paper planes circling the island: two wings and a folded keel
  const planeGeo = new BufferGeometry();
  const nose = [0, 0, 0.5];
  planeGeo.setAttribute(
    "position",
    new BufferAttribute(new Float32Array([...nose, -0.32, 0.07, -0.3, -0.045, 0.015, -0.26, ...nose, 0.045, 0.015, -0.26, 0.32, 0.07, -0.3, ...nose, -0.045, 0.015, -0.26, 0, -0.13, -0.24, ...nose, 0, -0.13, -0.24, 0.045, 0.015, -0.26]), 3)
  );
  planeGeo.computeVertexNormals();
  const paper = kit.toon(0xffffff);
  paper.side = DoubleSide;
  const shade = kit.toon(0xd9d2c4);
  shade.side = DoubleSide;
  planeGeo.addGroup(0, 6, 0);
  planeGeo.addGroup(6, 6, 1);
  const planes: Group[] = [];
  for (let i = 0; i < (light ? 3 : 5); i++) {
    const g = kit.outlined(planeGeo, [paper, shade]);
    g.userData.r = 3.4 + rand() * 2.4;
    g.userData.h = 4.3 + rand() * 1.5;
    g.userData.sp = 0.22 + rand() * 0.14;
    g.userData.ph = (i / 5) * Math.PI * 2 + rand() * 0.6;
    spin.add(g);
    planes.push(g);
  }

  const fwd = new Vector3();
  const fly = (p: Group, a: number) => {
    const { r, h } = p.userData;
    p.position.set(Math.cos(a) * r, h + Math.sin(a * 2) * 0.35, Math.sin(a) * r * 0.8);
    fwd.set(-Math.sin(a) * r, Math.cos(a * 2) * 0.7, Math.cos(a) * r * 0.8).add(p.position);
    p.lookAt(fwd.applyMatrix4(spin.matrixWorld));
    p.rotateZ(-0.35);
  };
  let k = 0; // how far the mailbox is open
  return {
    root,
    spin,
    update(t, dt, night, near) {
      if (reduced || !near) planes.forEach((p) => fly(p, p.userData.ph));
      if (!near) return;
      k += (mail.hover - k) * Math.min(1, dt * 6);
      box.pose(k);
      if (reduced) return;
      planes.forEach((p) => fly(p, t * p.userData.sp + p.userData.ph));
      arms.forEach((a, i) => (a.rotation.z = Math.sin(t * 1.4 + i) * 0.012));
      trees.forEach((tr) => (tr.rotation.z = Math.sin(t * 1.1 + tr.userData.phase) * 0.02));
      void night;
    },
  };
}
