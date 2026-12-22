// Shared building blocks for every world: toon materials, ink outlines,
// text textures, a seeded random, and a floating-island base.

import {
  BackSide,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DataTexture,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  DodecahedronGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshToonMaterial,
  NearestFilter,
  PlaneGeometry,
  RGBAFormat,
  SRGBColorSpace,
  ShaderMaterial,
  Texture,
  TextureLoader,
  UniformsLib,
  UniformsUtils,
  Vector3,
} from "three";
import type { Material, Object3D } from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const C = {
  ink: 0x191815,
  grass: 0x93ad6b,
  grassDeep: 0x6f8c4c,
  earth: 0xb8875e,
  rock: 0x8f7f70,
  rockDeep: 0x6c5f55,
  water: 0x7d9be0,
  wood: 0xa8714a,
  woodDark: 0x7a5034,
  roof: 0xc4553a,
  cream: 0xf1e6d2,
  white: 0xf7f3ea,
  clay: 0xe99f8f,
  clayYellow: 0xf0c96a,
  cat: 0x9e978b,
  catDark: 0x6b655b,
  blue: 0x1f3fb4,
  black: 0x2a2826,
  leaf: 0x7f9d57,
  leafDeep: 0x5f7d41,
  flower: 0xfbf3e2,
  paper: 0xf2eee4,
};

export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export interface Spot {
  id: string;
  group: Group; // what lifts on hover
  outline: ShaderMaterial;
  hover: number;
  baseY: number;
  labelAt: Vector3; // local offset for the hover label
}

export class Kit {
  rand: () => number;
  ramp: DataTexture;
  private mats = new Map<number, MeshToonMaterial>();
  outlineMats: ShaderMaterial[] = [];
  sharedOutline: ShaderMaterial;
  private hullCache = new WeakMap<BufferGeometry, BufferGeometry>();
  glowMats: MeshBasicMaterial[] = [];
  spots: Spot[] = [];
  hitTargets: Object3D[] = [];
  loader = new TextureLoader();
  // next/font renames the family, so read the real name for text drawn on signs
  private face = getComputedStyle(document.documentElement).getPropertyValue("--font-display").trim() || "sans-serif";
  textures: Texture[] = [];
  shadows: boolean;

  constructor(seed: number, shadows: boolean) {
    this.rand = rng(seed);
    this.shadows = shadows;
    const data = new Uint8Array([70, 70, 70, 255, 160, 160, 160, 255, 255, 255, 255, 255]);
    this.ramp = new DataTexture(data, 3, 1, RGBAFormat);
    this.ramp.minFilter = NearestFilter;
    this.ramp.magFilter = NearestFilter;
    this.ramp.generateMipmaps = false;
    this.ramp.needsUpdate = true;
    this.sharedOutline = this.outlineMat(0.028);
  }

  mat(color: number) {
    let m = this.mats.get(color);
    if (!m) {
      m = new MeshToonMaterial({ color, gradientMap: this.ramp });
      this.mats.set(color, m);
    }
    return m;
  }

  toon(color: number, extra: Partial<{ transparent: boolean; opacity: number; map: Texture }> = {}) {
    return new MeshToonMaterial({ color, gradientMap: this.ramp, ...extra });
  }

  glow(color: number) {
    const m = new MeshBasicMaterial({ color, transparent: true, opacity: 0 });
    this.glowMats.push(m);
    return m;
  }

  outlineMat(thickness: number) {
    const m = new ShaderMaterial({
      uniforms: UniformsUtils.merge([UniformsLib.fog, { color: { value: new Color(C.ink) }, thickness: { value: thickness } }]),
      vertexShader: `
        uniform float thickness;
        #include <fog_pars_vertex>
        void main() {
          vec3 p = position + normal * thickness;
          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `
        uniform vec3 color;
        #include <fog_pars_fragment>
        void main() {
          gl_FragColor = vec4(color, 1.0);
          #include <fog_fragment>
        }`,
      side: BackSide,
      fog: true,
    });
    this.outlineMats.push(m);
    return m;
  }

  // Mesh plus an inverted-hull ink outline.
  outlined(geo: BufferGeometry, material: Material | Material[], outline: ShaderMaterial = this.sharedOutline) {
    const g = new Group();
    const mesh = new Mesh(geo, material);
    mesh.castShadow = this.shadows;
    mesh.receiveShadow = this.shadows;
    g.add(mesh);
    let og = this.hullCache.get(geo);
    if (!og) {
      const clone = geo.clone();
      clone.deleteAttribute("uv");
      clone.deleteAttribute("normal");
      og = mergeVertices(clone, 1e-3);
      og.computeVertexNormals();
      this.hullCache.set(geo, og);
    }
    const hull = new Mesh(og, outline);
    hull.raycast = () => {};
    g.add(hull);
    return g;
  }

  // Register a clickable thing. Parts added with spotPart() light up together.
  spot(id: string, parent: Object3D, labelY = 1.2) {
    const group = new Group();
    parent.add(group);
    const s: Spot = { id, group, outline: this.outlineMat(0.03), hover: 0, baseY: 0, labelAt: new Vector3(0, labelY, 0) };
    this.spots.push(s);
    return s;
  }

  spotPart(s: Spot, geo: BufferGeometry, m: Material | Material[]) {
    const g = this.outlined(geo, m, s.outline);
    s.group.add(g);
    g.children[0].userData.spot = s;
    this.hitTargets.push(g.children[0]);
    return g;
  }

  // Any mesh can be made clickable for a spot (no outline).
  hit(s: Spot, o: Object3D) {
    o.userData.spot = s;
    this.hitTargets.push(o);
  }

  texture(url: string) {
    const t = this.loader.load(url);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 4;
    this.textures.push(t);
    return t;
  }

  // Canvas texture with text, for signs and labels.
  textTexture(
    lines: string[],
    opts: { w?: number; h?: number; bg?: string; fg?: string; font?: string; size?: number; align?: CanvasTextAlign } = {}
  ) {
    const w = opts.w ?? 512;
    const h = opts.h ?? 256;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const x = c.getContext("2d")!;
    x.fillStyle = opts.bg ?? "#f2eee4";
    x.fillRect(0, 0, w, h);
    x.fillStyle = opts.fg ?? "#191815";
    const size = opts.size ?? 56;
    x.font = `${opts.font ?? "700"} ${size}px ${this.face}, "Helvetica Neue", Arial, sans-serif`;
    x.textAlign = opts.align ?? "center";
    x.textBaseline = "middle";
    const lh = size * 1.15;
    const startY = h / 2 - ((lines.length - 1) * lh) / 2;
    const tx = x.textAlign === "left" ? size * 0.6 : w / 2;
    lines.forEach((l, i) => x.fillText(l, tx, startY + i * lh, w - size));
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 4;
    this.textures.push(t);
    return t;
  }

  // A floating island: a soft grassy top with a rounded lip, layered soil,
  // a craggy rock underside with hanging stones, and grass, pebbles and
  // flowers scattered on top (instanced, so they stay cheap).
  island(radius: number, depth = radius * 0.9, top = C.grass) {
    const g = new Group();
    const r = this.rand;
    const seg = 64;
    g.add(this.outlined(new CylinderGeometry(radius, radius * 0.97, 0.7, seg, 1), [this.mat(C.earth), this.mat(top), this.mat(C.earth)]));
    // rounded grass lip
    const lipCol = new Color(top).multiplyScalar(0.8).getHex();
    const lip = new Mesh(new TorusGeometry(radius - 0.02, 0.11, 8, seg), this.mat(lipCol));
    lip.rotation.x = Math.PI / 2;
    lip.position.y = 0.3;
    lip.receiveShadow = this.shadows;
    g.add(lip);
    // drips of grass over the edge
    const dripGeo = new SphereGeometry(0.11, 8, 6);
    const drips = new InstancedMesh(dripGeo, this.mat(lipCol), Math.floor(radius * 3.5));
    const m = new Matrix4();
    const q = new Quaternion();
    const sc = new Vector3();
    const v = new Vector3();
    for (let i = 0; i < drips.count; i++) {
      const a = (i / drips.count) * Math.PI * 2 + r() * 0.2;
      v.set(Math.cos(a) * (radius + 0.02), 0.18 - r() * 0.12, Math.sin(a) * (radius + 0.02));
      sc.set(0.7 + r() * 0.6, 1 + r() * 0.9, 0.7 + r() * 0.5);
      m.compose(v, q.identity(), sc);
      drips.setMatrixAt(i, m);
    }
    g.add(drips);
    // soil strata
    const s1 = new Mesh(new CylinderGeometry(radius * 0.975, radius * 0.95, 0.18, seg, 1, true), this.mat(0xc99a6c));
    s1.position.y = -0.12;
    g.add(s1);
    const band = new Mesh(new CylinderGeometry(radius * 0.965, radius * 0.86, 0.5, seg, 1, true), this.mat(C.rockDeep));
    band.position.y = -0.6;
    g.add(band);
    // craggy underside: many segments, layered noise for ledges
    const under = new ConeGeometry(radius * 0.93, depth, 36, 12);
    under.rotateX(Math.PI);
    const pos = under.attributes.position;
    const ph = r() * 10;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      if (y < depth / 2 - 0.05) {
        const t = 1 - (y + depth / 2) / depth;
        const ang = Math.atan2(z, x);
        const ledge = Math.sin(t * 22 + ph) * 0.035 + Math.sin(ang * 5 + t * 6 + ph) * 0.04 + Math.sin(ang * 11 - ph) * 0.02;
        const k = Math.min(1.04, 1 + ledge * t + (r() - 0.5) * 0.12 * t);
        pos.setXYZ(i, x * k, y + (r() - 0.5) * 0.12, z * k);
      }
    }
    under.computeVertexNormals();
    const ug = this.outlined(under.toNonIndexed(), this.mat(C.rock));
    ug.position.y = -0.35 - depth / 2;
    g.add(ug);
    // hanging stones and roots
    for (let i = 0; i < Math.round(radius * 1.4); i++) {
      const a = r() * Math.PI * 2;
      const rr = radius * (0.35 + r() * 0.4);
      const st = this.outlined(new DodecahedronGeometry(0.12 + r() * 0.18, 0), this.mat(i % 2 ? C.rock : C.rockDeep));
      st.position.set(Math.cos(a) * rr, -0.35 - depth * (0.35 + r() * 0.35) * (1 - rr / radius) - 0.4, Math.sin(a) * rr);
      g.add(st);
    }
    const rootGeo = new CylinderGeometry(0.02, 0.006, 1, 4);
    const roots = new InstancedMesh(rootGeo, this.mat(C.woodDark), Math.round(radius * 3));
    for (let i = 0; i < roots.count; i++) {
      const a = r() * Math.PI * 2;
      const len = 0.4 + r() * 0.8;
      v.set(Math.cos(a) * radius * 0.9, -0.75 - len / 2, Math.sin(a) * radius * 0.9);
      m.compose(v, q.setFromAxisAngle(new Vector3(Math.sin(a), 0, -Math.cos(a)), (r() - 0.5) * 0.4), sc.set(1, len, 1));
      roots.setMatrixAt(i, m);
    }
    g.add(roots);
    // grass, pebbles and flowers on top
    const scatter = (geo: BufferGeometry, color: number, n: number, y: number, s0: number, s1: number) => {
      const im = new InstancedMesh(geo, this.mat(color), n);
      for (let i = 0; i < n; i++) {
        const a = r() * Math.PI * 2;
        const rr = Math.sqrt(r()) * radius * 0.94;
        const s = s0 + r() * (s1 - s0);
        v.set(Math.cos(a) * rr, y, Math.sin(a) * rr);
        m.compose(v, q.setFromAxisAngle(new Vector3(0, 1, 0), r() * 6), sc.set(s, s * (0.8 + r() * 0.6), s));
        im.setMatrixAt(i, m);
      }
      im.receiveShadow = this.shadows;
      g.add(im);
    };
    const tuftCol = new Color(top).multiplyScalar(0.72).getHex();
    scatter(new ConeGeometry(0.05, 0.22, 4), tuftCol, Math.round(radius * radius * 3.2), 0.44, 0.7, 1.3);
    scatter(new DodecahedronGeometry(0.07, 0), 0xd8cdb8, Math.round(radius * 2.2), 0.37, 0.6, 1.4);
    scatter(new SphereGeometry(0.035, 6, 4), C.flower, Math.round(radius * radius * 0.8), 0.4, 0.8, 1.2);
    scatter(new SphereGeometry(0.03, 6, 4), C.clayYellow, Math.round(radius * radius * 0.4), 0.4, 0.8, 1.2);
    return g;
  }

  tree(scale = 1) {
    const t = new Group();
    const trunk = this.outlined(new CylinderGeometry(0.06, 0.09, 0.6, 6), this.mat(C.woodDark));
    trunk.position.y = 0.3;
    t.add(trunk);
    const c1 = this.outlined(icosa(0.42), this.mat(this.rand() > 0.5 ? C.leaf : C.leafDeep));
    c1.position.y = 0.85;
    c1.rotation.set(this.rand(), this.rand(), this.rand());
    t.add(c1);
    const c2 = this.outlined(icosa(0.28), this.mat(C.leaf));
    c2.position.set(0.22, 0.65, 0.1);
    t.add(c2);
    t.scale.setScalar(scale);
    t.userData.phase = this.rand() * 6;
    return t;
  }

  // A picture frame on two posts, with an image or text texture.
  frame(tex: Texture, w: number, h: number, s?: Spot, postH = 0.8, color = C.black) {
    const g = new Group();
    const border = 0.08;
    const box = new BoxGeometry(w + border * 2, h + border * 2, 0.08);
    const fr = this.outlined(box, this.mat(color), s ? s.outline : this.sharedOutline);
    if (s) this.hit(s, fr.children[0]);
    fr.position.y = postH + h / 2;
    g.add(fr);
    const pic = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: tex }));
    pic.position.set(0, postH + h / 2, 0.045);
    g.add(pic);
    if (s) this.hit(s, pic);
    for (const x of [-w / 2 + 0.15, w / 2 - 0.15]) {
      const post = this.outlined(new BoxGeometry(0.06, postH + 0.05, 0.06), this.mat(C.woodDark));
      post.position.set(x, postH / 2, -0.06);
      g.add(post);
    }
    return g;
  }
}

const icoCache = new Map<number, IcosahedronGeometry>();
export function icosa(r: number) {
  let g = icoCache.get(r);
  if (!g) {
    g = new IcosahedronGeometry(r, 0);
    icoCache.set(r, g);
  }
  return g;
}
