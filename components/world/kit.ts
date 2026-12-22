// Shared building blocks for every world: toon materials, ink outlines,
// text textures, a seeded random, and a floating-island base.

import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DataTexture,
  IcosahedronGeometry,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  DoubleSide,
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
  Vector2,
  Vector3,
} from "three";
import type { Material, Object3D, PerspectiveCamera } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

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
  onPick?(): void;
  onHover?(on: boolean): void;
}

/** What the engine tells the worlds about the picture, in viewport px. */
export interface View {
  camera: PerspectiveCamera;
  width: number;
  height: number;
  pointer: { x: number; y: number; on: boolean };
}

export class Kit {
  // set by the engine
  view: View | null = null;
  wake: (ms?: number) => void = () => {};
  prepare: (o: Object3D) => Promise<unknown> = () => Promise.resolve();
  rand: () => number;
  ramp: DataTexture;
  private mats = new Map<number, MeshToonMaterial>();
  outlineMats: ShaderMaterial[] = [];
  sharedOutline: ShaderMaterial;
  private hullCache = new WeakMap<BufferGeometry, BufferGeometry>();
  glowMats: MeshBasicMaterial[] = [];
  spots: Spot[] = [];
  trees: Group[] = []; // the engine tucks one away when it stands in front of a picked object
  hitTargets: Object3D[] = [];
  loader = new TextureLoader();
  // next/font renames the family, so read the real name for text drawn on signs
  private face = getComputedStyle(document.documentElement).getPropertyValue("--font-display").trim() || "sans-serif";
  textures: Texture[] = [];
  shadows: boolean;

  constructor(seed: number, shadows: boolean, public fine: boolean) {
    this.rand = rng(seed);
    this.shadows = shadows;
    const data = new Uint8Array([104, 170, 226, 255].flatMap((v) => [v, v, v, 255]));
    this.ramp = new DataTexture(data, 4, 1, RGBAFormat);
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
      og = weld(geo, 1e-3);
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

  // A soft round dot, so points are not drawn as squares.
  private dotTex: CanvasTexture | null = null;
  dot() {
    if (this.dotTex) return this.dotTex;
    const c = document.createElement("canvas");
    c.width = c.height = 32;
    const x = c.getContext("2d")!;
    const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, "#fff");
    g.addColorStop(0.45, "#fff");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 32, 32);
    this.dotTex = new CanvasTexture(c);
    this.textures.push(this.dotTex);
    return this.dotTex;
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
    if (opts.bg !== "none") x.fillRect(0, 0, w, h);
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

  // A floating island: a grassy top with an uneven coast and a rounded lip,
  // layered soil, a ledged rock underside with hanging stones, and grass,
  // pebbles and flowers scattered on top (instanced, so they stay cheap).
  // Nothing grows inside the `clear` circles ([x, z, radius]).
  island(radius: number, depth = radius * 0.9, top = C.grass, clear: [number, number, number][] = []) {
    const g = new Group();
    const r = this.rand;
    const seg = this.fine ? 112 : 72;
    const ph = r() * 10;
    // the coast only bulges outward, so props near the edge keep their ground
    const coast = (a: number) => 1.022 + 0.014 * Math.sin(3 * a + ph) + 0.01 * Math.sin(5 * a - ph * 2) + 0.005 * Math.sin(11 * a + ph);
    const bend = (geo: BufferGeometry) => {
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const k = coast(Math.atan2(p.getZ(i), p.getX(i)));
        p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
      }
      return geo;
    };
    g.add(this.outlined(bend(new CylinderGeometry(radius, radius * 0.97, 0.7, seg, 1)), [this.mat(C.earth), this.mat(top), this.mat(C.earth)]));
    const lipCol = new Color(top).multiplyScalar(0.86).getHex();
    const torus = new TorusGeometry(radius - 0.02, 0.12, 14, seg);
    torus.rotateX(Math.PI / 2);
    const lip = new Mesh(bend(torus), this.mat(lipCol));
    lip.position.y = 0.29;
    lip.receiveShadow = this.shadows;
    g.add(lip);
    const m = new Matrix4();
    const q = new Quaternion();
    const sc = new Vector3();
    const v = new Vector3();
    const Y = new Vector3(0, 1, 0);
    // grass hanging over the edge: one skirt whose hem runs long and short
    const skirtGeo = new CylinderGeometry(radius + 0.075, radius + 0.03, 0.3, seg * 3, 4, true);
    const sp = skirtGeo.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      const a = Math.atan2(sp.getZ(i), sp.getX(i));
      const down = (0.15 - sp.getY(i)) / 0.3; // 0 at the lip, 1 at the hem
      const n = Math.round(radius * 5);
      const wave = Math.pow(Math.abs(Math.sin(a * n * 0.5 + ph)), 0.7) * (0.55 + 0.45 * Math.sin(a * 5 - ph) * Math.sin(a * 3 + ph));
      const k = 1 + (0.02 * Math.sin(down * Math.PI)) / radius;
      sp.setXYZ(i, sp.getX(i) * k, 0.28 - down * (0.12 + 0.34 * Math.max(0, wave)), sp.getZ(i) * k);
    }
    bend(skirtGeo);
    skirtGeo.computeVertexNormals();
    const skirt = new Mesh(skirtGeo, this.mat(lipCol));
    g.add(skirt);
    // soil strata
    const s1 = new Mesh(bend(new CylinderGeometry(radius * 0.99, radius * 0.965, 0.14, seg, 1, true)), this.mat(0xc99a6c));
    s1.position.y = -0.14;
    g.add(s1);
    const band = new Mesh(bend(new CylinderGeometry(radius * 0.97, radius * 0.9, 0.5, seg, 1, true)), this.mat(0x94694a));
    band.position.y = -0.55;
    g.add(band);
    // rock underside: terraces that step inward, with vertical ribs
    let under: BufferGeometry = new ConeGeometry(radius * 0.94, depth, seg, this.fine ? 34 : 20, true);
    under.rotateX(Math.PI);
    const pos = under.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const t = 1 - (y + depth / 2) / depth; // 0 at the rim, 1 at the tip
      const ang = Math.atan2(pos.getZ(i), pos.getX(i));
      const steps = 6;
      const u = t * steps;
      const stepped = (Math.floor(u) + Math.pow(u - Math.floor(u), 3)) / steps;
      const k0 = Math.max(0.0001, 1 - t);
      const ledge = (1 - (t * 0.5 + stepped * 0.5)) / k0;
      const rib = 1 + (0.05 * Math.sin(ang * 7 + ph + t * 2) + 0.03 * Math.sin(ang * 13 - ph) + 0.05 * Math.sin(ang * 3 + ph * 2)) * Math.min(1, t * 3);
      const bulge = 1 + 0.16 * Math.sin(Math.min(1, t) * Math.PI);
      const k = Math.min(3, ledge) * rib * bulge * (t > 0.995 ? 0 : 1);
      pos.setXYZ(i, pos.getX(i) * k + Math.sin(ph) * 0.35 * t * t, y, pos.getZ(i) * k + Math.cos(ph) * 0.35 * t * t);
    }
    under.deleteAttribute("uv");
    under.deleteAttribute("normal");
    under = weld(under, 1e-3, false);
    under.computeVertexNormals();
    const ug = this.outlined(under, this.mat(C.rock));
    ug.position.y = -0.4 - depth / 2;
    g.add(ug);
    // hanging stones and roots
    for (let i = 0; i < Math.round(radius * 1.2); i++) {
      const a = r() * Math.PI * 2;
      const rr = radius * (0.45 + r() * 0.4);
      const st = this.outlined(this.stone(0.12 + r() * 0.16), this.mat(i % 2 ? C.rock : C.rockDeep));
      st.position.set(Math.cos(a) * rr, -0.9 - depth * (1 - rr / radius) - r() * 0.7, Math.sin(a) * rr);
      g.add(st);
    }
    const roots = new InstancedMesh(new CylinderGeometry(0.022, 0.005, 1, 8), this.mat(C.woodDark), Math.round(radius * 3));
    for (let i = 0; i < roots.count; i++) {
      const a = r() * Math.PI * 2;
      const len = 0.35 + r() * 0.7;
      v.set(Math.cos(a) * radius * 0.92, -0.7 - len / 2, Math.sin(a) * radius * 0.92);
      m.compose(v, q.setFromAxisAngle(new Vector3(Math.sin(a), 0, -Math.cos(a)), (r() - 0.5) * 0.4), sc.set(1, len, 1));
      roots.setMatrixAt(i, m);
    }
    g.add(roots);
    // grass, pebbles and flowers on top
    const free = (x: number, z: number, pad: number) => clear.every(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) > cr + pad);
    const spots = (n: number, pad: number) => {
      const out: [number, number][] = [];
      for (let tries = 0; out.length < n && tries < n * 6; tries++) {
        const a = r() * Math.PI * 2;
        const rr = Math.sqrt(r()) * radius * 0.94;
        const x = Math.cos(a) * rr;
        const z = Math.sin(a) * rr;
        if (free(x, z, pad)) out.push([x, z]);
      }
      return out;
    };
    const scatter = (geo: BufferGeometry, mat: Material, at: [number, number][], y: number, s0: number, s1: number) => {
      const im = new InstancedMesh(geo, mat, at.length);
      at.forEach(([x, z], i) => {
        const s = s0 + r() * (s1 - s0);
        m.compose(v.set(x, y, z), q.setFromAxisAngle(Y, r() * 6), sc.set(s, s * (0.8 + r() * 0.5), s));
        im.setMatrixAt(i, m);
      });
      im.receiveShadow = this.shadows;
      g.add(im);
    };
    const tone = (k: number) => {
      const mat = this.toon(new Color(top).multiplyScalar(k).getHex());
      mat.side = DoubleSide;
      return mat;
    };
    const many = radius * radius * (this.fine ? 1 : 0.6);
    scatter(this.tuft(), tone(0.8), spots(Math.round(many * 2.2), 0.12), 0.35, 0.7, 1.25);
    scatter(this.tuft(), tone(1.12), spots(Math.round(many * 1.4), 0.12), 0.35, 0.55, 1);
    scatter(this.stone(0.075), this.mat(0xd8cdb8), spots(Math.round(radius * 1.8), 0.1), 0.365, 0.6, 1.4);
    // flowers grow in small groups, each on a stem
    const beds = spots(Math.round(radius * 2.4), 0.25);
    const heads: [number, number][] = beds.flatMap(([x, z]) => Array.from({ length: 3 }, () => [x + (r() - 0.5) * 0.34, z + (r() - 0.5) * 0.34] as [number, number]));
    const half = Math.ceil(heads.length * 0.6);
    scatter(this.bloom(), this.mat(C.flower), heads.slice(0, half), 0.35, 0.8, 1.2);
    scatter(this.bloom(), this.mat(C.clayYellow), heads.slice(half), 0.35, 0.8, 1.1);
    return g;
  }

  // five blades that lean outward
  private tuftGeo: BufferGeometry | null = null;
  private tuft() {
    if (this.tuftGeo) return this.tuftGeo;
    const pos: number[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + (i % 2) * 0.4;
      const h = 0.15 + (i % 3) * 0.045;
      const lean = 0.05 + (i % 2) * 0.035;
      const [dx, dz] = [Math.cos(a), Math.sin(a)];
      const w = 0.02;
      const p = (t: number, side: number) => {
        const out = 0.02 + lean * t * t * 1.6;
        return [dx * out - dz * w * side * (1 - t), h * t, dz * out + dx * w * side * (1 - t)];
      };
      for (const [t0, t1] of [[0, 0.5], [0.5, 1]]) {
        pos.push(...p(t0, -1), ...p(t0, 1), ...p(t1, 1));
        if (t1 < 1) pos.push(...p(t0, -1), ...p(t1, 1), ...p(t1, -1));
      }
    }
    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
    // light grass like the ground it stands on, or half the blades turn black
    geo.setAttribute("normal", new BufferAttribute(new Float32Array(pos.map((_, i) => (i % 3 === 1 ? 1 : 0))), 3));
    return (this.tuftGeo = geo);
  }

  private bloomGeo: BufferGeometry | null = null;
  private bloom() {
    if (this.bloomGeo) return this.bloomGeo;
    const parts: BufferGeometry[] = [];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      parts.push(new SphereGeometry(0.024, 10, 8).scale(1.1, 0.45, 1.1).translate(Math.cos(a) * 0.03, 0.12, Math.sin(a) * 0.03));
    }
    parts.push(new SphereGeometry(0.018, 10, 8).translate(0, 0.13, 0), new CylinderGeometry(0.006, 0.006, 0.12, 6).translate(0, 0.06, 0));
    return (this.bloomGeo = mergeGeometries(parts));
  }

  // a pebble: a sphere pushed out of round, flat enough to lie down
  stone(size: number) {
    const geo = new IcosahedronGeometry(size, this.fine ? 3 : 2);
    const p = geo.attributes.position;
    const k = this.rand() * 9;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i) / size, p.getY(i) / size, p.getZ(i) / size];
      const f = 1 + 0.16 * Math.sin(x * 2.3 + k) * Math.cos(z * 2.1 - k) + 0.1 * Math.sin(y * 3 + k);
      p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 0.78, p.getZ(i) * f);
    }
    return smooth(geo);
  }

  // Three crowns, drawn once and shared: round leaf masses with an uneven skin.
  private crowns: BufferGeometry[][] = [];
  private crown(i: number) {
    if (this.crowns[i]) return this.crowns[i];
    const sets = [
      [[0, 0.98, 0, 0.42], [0.3, 0.78, 0.1, 0.3], [-0.29, 0.82, 0.04, 0.31], [0.04, 0.76, -0.28, 0.3], [-0.05, 0.74, 0.27, 0.28]],
      [[0, 0.88, 0, 0.4], [0.06, 1.24, 0, 0.31], [-0.26, 0.74, 0.12, 0.27], [0.27, 0.78, -0.08, 0.28]],
      [[0.05, 1.0, 0, 0.38], [0.36, 0.9, 0.05, 0.27], [-0.32, 0.92, -0.05, 0.3], [0, 0.78, 0.26, 0.27], [0.02, 0.84, -0.27, 0.27]],
    ];
    const blob = ([x, y, z, size]: number[], n: number) => {
      const geo = new IcosahedronGeometry(size, this.fine ? 7 : 3);
      const p = geo.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const [a, b, c] = [p.getX(k) / size, p.getY(k) / size, p.getZ(k) / size];
        const f = 1 + 0.05 * Math.sin(a * 7 + n) * Math.sin(b * 6 - n) + 0.04 * Math.sin(c * 8 + n * 2);
        p.setXYZ(k, p.getX(k) * f, p.getY(k) * f * 0.92, p.getZ(k) * f);
      }
      return smooth(geo).translate(x, y, z);
    };
    // the first mass is the darker heart, the rest catch the light
    this.crowns[i] = [blob(sets[i][0], i), mergeGeometries(sets[i].slice(1).map((b, n) => blob(b, n + 3)))];
    return this.crowns[i];
  }

  tree(scale = 1) {
    const t = new Group();
    const trunk = this.outlined(this.trunk(), this.mat(C.woodDark));
    t.add(trunk);
    const [heart, leaves] = this.crown(Math.floor(this.rand() * 3));
    const deep = this.rand() > 0.5;
    const crown = new Group();
    crown.add(this.outlined(heart, this.mat(deep ? C.leafDeep : C.leaf)), this.outlined(leaves, this.mat(deep ? C.leaf : 0x93b169)));
    crown.rotation.y = this.rand() * 6;
    t.add(crown);
    t.scale.setScalar(scale);
    t.userData.phase = this.rand() * 6;
    t.userData.size = scale;
    this.trees.push(t);
    return t;
  }

  // a trunk with a flared foot and two branches that disappear into the leaves
  private trunkGeo: BufferGeometry | null = null;
  private trunk() {
    if (this.trunkGeo) return this.trunkGeo;
    const main = new LatheGeometry([[0.13, 0], [0.095, 0.05], [0.075, 0.16], [0.065, 0.4], [0.055, 0.75], [0, 0.76]].map(([x, y]) => new Vector2(x, y)), 16);
    const branch = (side: number) => new CylinderGeometry(0.022, 0.034, 0.36, 10).rotateZ(-side * 0.8).translate(side * 0.13, 0.55, 0);
    return (this.trunkGeo = mergeGeometries([main, branch(1), branch(-1)]));
  }

  // A picture frame on two posts, with an image or text texture.
  frame(tex: Texture, w: number, h: number, s?: Spot, postH = 0.8, color = C.black) {
    const g = new Group();
    const border = 0.08;
    const box = new RoundedBoxGeometry(w + border * 2, h + border * 2, 0.08, 2, 0.025);
    const fr = this.outlined(box, this.mat(color), s ? s.outline : this.sharedOutline);
    if (s) this.hit(s, fr.children[0]);
    fr.position.y = postH + h / 2;
    g.add(fr);
    const pic = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: tex }));
    pic.position.set(0, postH + h / 2, 0.045);
    g.add(pic);
    if (s) this.hit(s, pic);
    for (const x of [-w / 2 + 0.15, w / 2 - 0.15]) {
      const post = this.outlined(new CylinderGeometry(0.036, 0.042, postH + 0.05, 12), this.mat(C.woodDark));
      post.position.set(x, postH / 2, -0.06);
      g.add(post);
    }
    return g;
  }
}

// joins the corners of a geometry and gives it one smooth skin
function smooth(geo: BufferGeometry) {
  return weld(geo, 1e-4);
}

// Positions only, vertices that share a place become one, normals are smooth
// across them. Much cheaper than three's mergeVertices, which builds a string
// per vertex: this runs for every outline, while the opening screen is up.
export function weld(geo: BufferGeometry, tol: number, normals = true) {
  const pos = geo.attributes.position;
  const n = pos.count;
  const src = pos.array as ArrayLike<number>;
  const step = pos instanceof BufferAttribute && !(pos as unknown as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute ? pos.itemSize : 0;
  const inv = 1 / tol;
  const remap = new Uint32Array(n);
  const out = new Float32Array(n * 3);
  let size = 1;
  while (size < n * 2) size <<= 1;
  const head = new Int32Array(size).fill(-1);
  const next = new Int32Array(n);
  const qx = new Int32Array(n);
  const qy = new Int32Array(n);
  const qz = new Int32Array(n);
  let m = 0;
  for (let i = 0; i < n; i++) {
    const x = step ? src[i * step] : pos.getX(i);
    const y = step ? src[i * step + 1] : pos.getY(i);
    const z = step ? src[i * step + 2] : pos.getZ(i);
    const a = Math.round(x * inv);
    const b = Math.round(y * inv);
    const c = Math.round(z * inv);
    const h = ((Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791)) >>> 0) & (size - 1);
    let j = head[h];
    while (j !== -1 && (qx[j] !== a || qy[j] !== b || qz[j] !== c)) j = next[j];
    if (j === -1) {
      j = m++;
      qx[j] = a;
      qy[j] = b;
      qz[j] = c;
      out[j * 3] = x;
      out[j * 3 + 1] = y;
      out[j * 3 + 2] = z;
      next[j] = head[h];
      head[h] = j;
    }
    remap[i] = j;
  }
  const old = geo.index;
  const count = old ? old.count : n;
  const index = m > 65535 ? new Uint32Array(count) : new Uint16Array(count);
  for (let i = 0; i < count; i++) index[i] = remap[old ? old.getX(i) : i];
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(out.subarray(0, m * 3), 3));
  g.setIndex(new BufferAttribute(index, 1));
  for (const gr of geo.groups) g.addGroup(gr.start, gr.count, gr.materialIndex);
  if (normals) g.computeVertexNormals();
  return g;
}
