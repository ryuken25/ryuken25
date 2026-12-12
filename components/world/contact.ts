// World 4: Contact. A post office island at dawn: a big mailbox, a signpost
// with one arm per place you can find me, and paper planes looping overhead.

import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Vector3,
} from "three";
import { C, Kit } from "./kit";
import type { Pose, WorldPart } from "./types";
import { site } from "@/data/content";

export function contactPose(origin: Vector3): Pose {
  return {
    pos: origin.clone().add(new Vector3(0.4, 5.2, 14.5)),
    look: origin.clone().add(new Vector3(0, 1.4, 0)),
  };
}

export const SIGNS: { id: string; label: string; color: string }[] = [
  { id: "c:github", label: "GitHub", color: "#191815" },
  { id: "c:instagram", label: "Instagram", color: "#c13584" },
  { id: "c:tiktok", label: "TikTok", color: "#191815" },
  { id: "c:fiverr", label: "Fiverr", color: "#1dbf73" },
  { id: "c:resume", label: "Resume", color: "#1f3fb4" },
].filter((s) => s.id !== "c:fiverr" || site.fiverrHandle);

export function buildContact(kit: Kit, reduced: boolean, light: boolean): WorldPart {
  const root = new Group();
  const spin = new Group();
  root.add(spin);
  const rand = kit.rand;
  spin.add(kit.island(5.2, 4.6, 0xa9bd7c));

  // path of stones to the mailbox
  const stoneGeo = new CylinderGeometry(0.2, 0.22, 0.05, 7);
  for (let i = 0; i < 6; i++) {
    const st = new Mesh(stoneGeo, kit.mat(0xe6d6c3));
    st.position.set(Math.sin(i * 0.9) * 0.3 + 0.2, 0.37, 3.8 - i * 0.55);
    spin.add(st);
  }

  // the big mailbox: email
  const mail = kit.spot("c:email", spin, 2.9);
  mail.group.position.set(-1.3, 0.35, 0.4);
  mail.group.rotation.y = 0.35;
  mail.baseY = 0.35;
  const flag = new Group();
  const letter = new Group();
  {
    const post = kit.spotPart(mail, new BoxGeometry(0.18, 1.4, 0.18), kit.mat(C.wood));
    post.position.y = 0.7;
    const box = kit.spotPart(mail, new BoxGeometry(0.8, 0.6, 1.1), kit.mat(C.roof));
    box.position.y = 1.65;
    const lid = kit.spotPart(mail, new CylinderGeometry(0.4, 0.4, 1.1, 18, 1, false, 0, Math.PI), kit.mat(C.roof));
    lid.rotation.x = Math.PI / 2;
    lid.rotation.z = Math.PI / 2;
    lid.position.y = 1.95;
    const door = new Mesh(new PlaneGeometry(0.7, 0.8), kit.mat(0xa8442e));
    door.position.set(0, 1.8, 0.556);
    mail.group.add(door);
    const name = new Mesh(
      new PlaneGeometry(0.6, 0.18),
      new MeshBasicMaterial({ map: kit.textTexture(["atar@wyna.dev"], { w: 320, h: 96, size: 40, bg: "#f2eee4" }) })
    );
    name.position.set(0, 1.6, 0.56);
    mail.group.add(name);
    const f1 = kit.outlined(new BoxGeometry(0.06, 0.7, 0.06), kit.mat(C.ink), mail.outline);
    f1.position.y = 0.35;
    const f2 = kit.outlined(new BoxGeometry(0.05, 0.24, 0.32), kit.mat(C.clayYellow), mail.outline);
    f2.position.set(0, 0.6, 0.16);
    flag.add(f1, f2);
    flag.position.set(0.45, 1.5, -0.2);
    mail.group.add(flag);
    const env = kit.outlined(new BoxGeometry(0.5, 0.32, 0.02), kit.mat(C.white));
    letter.add(env);
    const seal = new Mesh(new PlaneGeometry(0.1, 0.1), new MeshBasicMaterial({ color: 0xc4553a }));
    seal.position.z = 0.012;
    letter.add(seal);
    letter.position.set(0, 1.75, 0.3);
    mail.group.add(letter);
  }

  // signpost: one arm per link
  const post = new Group();
  post.position.set(1.6, 0.35, 0.6);
  spin.add(post);
  const pole = kit.outlined(new CylinderGeometry(0.08, 0.1, 3.2, 8), kit.mat(C.woodDark));
  pole.position.y = 1.6;
  post.add(pole);
  const cap = kit.outlined(new ConeGeometry(0.14, 0.2, 8), kit.mat(C.roof));
  cap.position.y = 3.3;
  post.add(cap);
  const arms: Group[] = [];
  SIGNS.forEach((sg, i) => {
    const s = kit.spot(sg.id, post, 0.6);
    const right = i % 2 === 0;
    s.group.position.set(0, 2.85 - i * 0.55, 0.05);
    s.group.rotation.y = (right ? -0.18 : 0.18) + (i - 1.5) * 0.06;
    s.baseY = s.group.position.y;
    const w = 1.45;
    const shape = new BufferGeometry();
    // an arrow board: rectangle with a pointed end
    const d = right ? 1 : -1;
    const v = [
      [0, -0.2], [w * 0.82, -0.2], [w, 0], [w * 0.82, 0.2], [0, 0.2],
    ].map(([x, y]) => [x * d, y]);
    const pos: number[] = [];
    const tri = (a: number[], b: number[], c: number[]) => pos.push(a[0], a[1], 0.05, b[0], b[1], 0.05, c[0], c[1], 0.05);
    const triB = (a: number[], b: number[], c: number[]) => pos.push(a[0], a[1], -0.05, c[0], c[1], -0.05, b[0], b[1], -0.05);
    const faces = d > 0 ? [[0, 1, 3], [0, 3, 4], [1, 2, 3]] : [[0, 3, 1], [0, 4, 3], [1, 3, 2]];
    faces.forEach(([a, b, c]) => {
      tri(v[a], v[b], v[c]);
      triB(v[a], v[b], v[c]);
    });
    // sides
    for (let k = 0; k < 5; k++) {
      const a = v[k];
      const b = v[(k + 1) % 5];
      const quad = d > 0 ? [a, b] : [b, a];
      pos.push(quad[0][0], quad[0][1], 0.05, quad[0][0], quad[0][1], -0.05, quad[1][0], quad[1][1], 0.05);
      pos.push(quad[1][0], quad[1][1], 0.05, quad[0][0], quad[0][1], -0.05, quad[1][0], quad[1][1], -0.05);
    }
    shape.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
    shape.computeVertexNormals();
    kit.spotPart(s, shape, kit.mat(i % 2 ? C.wood : 0xc89a6a));
    const tex = kit.textTexture([sg.label], { w: 384, h: 96, size: 54, bg: "#f2eee4", fg: sg.color });
    const face = new Mesh(new PlaneGeometry(w * 0.74, 0.3), new MeshBasicMaterial({ map: tex }));
    face.position.set(d * (w * 0.42), 0, 0.056);
    s.group.add(face);
    kit.hit(s, face);
    const back = new Mesh(new PlaneGeometry(w * 0.74, 0.3), new MeshBasicMaterial({ map: tex }));
    back.position.set(d * (w * 0.42), 0, -0.056);
    back.rotation.y = Math.PI;
    s.group.add(back);
    arms.push(s.group);
  });

  // a tiny post office hut behind
  {
    const hut = new Group();
    const body = kit.outlined(new BoxGeometry(1.8, 1.1, 1.3), kit.mat(C.cream));
    body.position.y = 0.55;
    hut.add(body);
    const roof = kit.outlined(new ConeGeometry(1.45, 0.75, 4), kit.mat(C.blue));
    roof.position.y = 1.47;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.15, 1, 0.9);
    hut.add(roof);
    const sign = new Mesh(
      new PlaneGeometry(1.1, 0.26),
      new MeshBasicMaterial({ map: kit.textTexture(["POS · POST"], { w: 384, h: 96, size: 50, bg: "#191815", fg: "#f2eee4" }) })
    );
    sign.position.set(0, 0.92, 0.66);
    hut.add(sign);
    const door = new Mesh(new PlaneGeometry(0.42, 0.62), kit.mat(C.woodDark));
    door.position.set(0, 0.31, 0.655);
    hut.add(door);
    const win = new Mesh(new PlaneGeometry(0.34, 0.26), kit.glow(0xffc46b));
    win.position.set(-0.55, 0.55, 0.656);
    hut.add(win);
    hut.position.set(0.2, 0.35, -2.4);
    spin.add(hut);
  }

  const trees: Group[] = [];
  for (const [x, z, s] of [[-3.4, -1.4, 1], [3.6, -1.6, 0.9], [-3.2, 2.2, 0.75], [3.4, 2.4, 0.8], [-1.6, -3.2, 0.7]]) {
    const t = kit.tree(s);
    t.position.set(x, 0.35, z);
    spin.add(t);
    trees.push(t);
  }

  // paper planes looping around the island
  const planeGeo = new BufferGeometry();
  planeGeo.setAttribute(
    "position",
    new BufferAttribute(new Float32Array([0, 0, 0.45, -0.3, 0.02, -0.25, 0, 0.0, -0.18, 0, 0, 0.45, 0, 0.0, -0.18, 0.3, 0.02, -0.25, 0, 0, 0.45, 0, -0.1, -0.2, 0, 0, -0.18]), 3)
  );
  planeGeo.computeVertexNormals();
  const planeMat = new MeshBasicMaterial({ color: C.white, side: DoubleSide });
  const edgeMat = new MeshBasicMaterial({ color: C.ink, side: DoubleSide, wireframe: true });
  const planes: Group[] = [];
  for (let i = 0; i < (light ? 3 : 5); i++) {
    const g = new Group();
    g.add(new Mesh(planeGeo, planeMat));
    g.add(new Mesh(planeGeo, edgeMat));
    g.userData.r = 3.2 + rand() * 2.6;
    g.userData.h = 2.6 + rand() * 2.2;
    g.userData.sp = 0.25 + rand() * 0.2;
    g.userData.ph = rand() * Math.PI * 2;
    spin.add(g);
    planes.push(g);
  }

  const fwd = new Vector3();
  return {
    root,
    spin,
    update(t, dt, night, near) {
      if (!near || reduced) {
        planes.forEach((p, i) => p.position.set(Math.cos(i * 1.3) * p.userData.r, p.userData.h, Math.sin(i * 1.3) * p.userData.r));
        return;
      }
      planes.forEach((p) => {
        const a = t * p.userData.sp + p.userData.ph;
        const y = p.userData.h + Math.sin(a * 2) * 0.4;
        p.position.set(Math.cos(a) * p.userData.r, y, Math.sin(a) * p.userData.r);
        fwd.set(-Math.sin(a) * p.userData.r, Math.cos(a * 2) * 0.8, Math.cos(a) * p.userData.r).add(p.position);
        p.lookAt(fwd.applyMatrix4(spin.matrixWorld));
        p.rotateZ(-0.35);
      });
      const open = mail.hover > 0.5;
      flag.rotation.x += ((open ? 0 : -Math.PI / 2) - flag.rotation.x) * Math.min(1, dt * 8);
      letter.position.y += ((open ? 2.6 : 1.75) - letter.position.y) * Math.min(1, dt * 6);
      letter.rotation.z = open ? Math.sin(t * 6) * 0.08 : 0;
      arms.forEach((a, i) => (a.rotation.z = Math.sin(t * 1.4 + i) * 0.02));
      trees.forEach((tr) => (tr.rotation.z = Math.sin(t * 1.1 + tr.userData.phase) * 0.025));
      void night;
    },
  };
}
