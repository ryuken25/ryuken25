// A small floating island above Tabanan, built from primitives.
// Every project object on it can be hovered and clicked. The island turns
// slowly and the sky runs a day/night loop.

import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CapsuleGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  Clock,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DataTexture,
  DirectionalLight,
  DodecahedronGeometry,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshToonMaterial,
  NearestFilter,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  PointsMaterial,
  RGBAFormat,
  Raycaster,
  RingGeometry,
  SRGBColorSpace,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import type { Material, Object3D } from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { SpotId } from "@/data/world";

export interface WorldApi {
  focus(id: SpotId | null): void;
  setPaused(paused: boolean): void;
  skipTime(): void;
  dispose(): void;
}

interface Callbacks {
  onSelect(id: SpotId | null): void;
  onPhase(label: string): void;
}

const C = {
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
};

// Seeded random so the island looks the same every visit.
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function toonRamp() {
  const data = new Uint8Array([70, 70, 70, 255, 160, 160, 160, 255, 255, 255, 255, 255]);
  const tex = new DataTexture(data, 3, 1, RGBAFormat);
  tex.minFilter = NearestFilter;
  tex.magFilter = NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function lerpColor(a: Color, b: Color, t: number, out: Color) {
  out.r = a.r + (b.r - a.r) * t;
  out.g = a.g + (b.g - a.g) * t;
  out.b = a.b + (b.b - a.b) * t;
  return out;
}

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

// Sky keys around the loop: [phase, top, bottom, sunColor, sunIntensity, hemi, night]
const SKY: [number, string, string, string, number, number, number][] = [
  [0.0, "#f3c9b0", "#f6e7d6", "#ffd2a8", 1.6, 0.9, 0.15],
  [0.22, "#bcd6ee", "#f2eee4", "#fff6e6", 2.4, 1.25, 0],
  [0.48, "#f0a88a", "#f3d6c2", "#ffb27c", 1.7, 0.9, 0.1],
  [0.62, "#4b4f7a", "#c98f86", "#ff9a72", 0.7, 0.55, 0.6],
  [0.78, "#141a33", "#2b2f4a", "#9fb2ff", 0.45, 0.4, 1],
  [0.92, "#2b3157", "#c9a49a", "#ffc9a0", 0.8, 0.55, 0.55],
  [1.0, "#f3c9b0", "#f6e7d6", "#ffd2a8", 1.6, 0.9, 0.15],
];

function phaseLabel(p: number) {
  if (p < 0.12 || p >= 0.94) return "Morning";
  if (p < 0.42) return "Midday";
  if (p < 0.58) return "Late afternoon";
  if (p < 0.7) return "Dusk";
  if (p < 0.9) return "Night";
  return "Before dawn";
}

export function createWorld(
  host: HTMLElement,
  tip: HTMLElement,
  cb: Callbacks,
  opts: { reduced: boolean }
): WorldApi {
  const reduced = opts.reduced;
  const rand = rng(25);

  // ---------- renderer / camera ----------
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.domElement.className = "world-canvas";
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 120);
  const HOME_POS = new Vector3(0, 6.4, 16.8);
  const HOME_LOOK = new Vector3(0, 0.2, 0);
  camera.position.copy(HOME_POS);
  const look = HOME_LOOK.clone();
  camera.lookAt(look);

  // ---------- lights ----------
  const hemi = new HemisphereLight(0xffffff, 0xb8a58e, 1.1);
  scene.add(hemi);
  const sun = new DirectionalLight(0xffffff, 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -7;
  sun.shadow.camera.right = 7;
  sun.shadow.camera.top = 7;
  sun.shadow.camera.bottom = -7;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 40;
  sun.shadow.bias = -0.0015;
  sun.shadow.radius = 4;
  scene.add(sun);
  scene.add(sun.target);

  // ---------- materials ----------
  const ramp = toonRamp();
  const mats = new Map<number, MeshToonMaterial>();
  const mat = (color: number) => {
    let m = mats.get(color);
    if (!m) {
      m = new MeshToonMaterial({ color, gradientMap: ramp });
      mats.set(color, m);
    }
    return m;
  };
  const glowMats: MeshBasicMaterial[] = [];
  const glow = (color: number) => {
    const m = new MeshBasicMaterial({ color, transparent: true, opacity: 0 });
    glowMats.push(m);
    return m;
  };

  // Ink outline: an inverted hull pushed out along smoothed normals.
  const outlineMats: ShaderMaterial[] = [];
  const makeOutlineMat = (thickness: number) => {
    const m = new ShaderMaterial({
      uniforms: {
        color: { value: new Color(C.ink) },
        thickness: { value: thickness },
      },
      vertexShader: `
        uniform float thickness;
        void main() {
          vec3 p = position + normal * thickness;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 color;
        void main() { gl_FragColor = vec4(color, 1.0); }`,
      side: BackSide,
    });
    outlineMats.push(m);
    return m;
  };
  const sharedOutline = makeOutlineMat(0.028);
  const outlineGeoCache = new WeakMap<BufferGeometry, BufferGeometry>();

  function outlined(
    geo: BufferGeometry,
    material: Material | Material[],
    outlineMat: ShaderMaterial = sharedOutline
  ) {
    const g = new Group();
    const mesh = new Mesh(geo, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
    let og = outlineGeoCache.get(geo);
    if (!og) {
      const clone = geo.clone();
      clone.deleteAttribute("uv");
      clone.deleteAttribute("normal");
      og = mergeVertices(clone, 1e-3);
      og.computeVertexNormals();
      outlineGeoCache.set(geo, og);
    }
    const hull = new Mesh(og, outlineMat);
    hull.raycast = () => {};
    g.add(hull);
    return g;
  }

  // ---------- world root ----------
  const world = new Group();
  scene.add(world);
  const island = new Group();
  world.add(island);

  // Island top
  const topGeo = new CylinderGeometry(5, 4.75, 0.7, 30, 1);
  island.add(outlined(topGeo, [mat(C.earth), mat(C.grass), mat(C.earth)]));
  // grass lip
  const lip = new Mesh(new CylinderGeometry(5.04, 5.04, 0.12, 30, 1, true), mat(C.grassDeep));
  lip.position.y = 0.3;
  island.add(lip);

  // Rocky underside, jittered
  const under = new ConeGeometry(4.75, 4.4, 16, 5);
  under.rotateX(Math.PI);
  {
    const pos = under.attributes.position as BufferAttribute;
    const v = new Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      if (v.y < 2.15) {
        const k = 0.35 * (1 - (v.y + 2.2) / 4.4);
        v.x += (rand() - 0.5) * k * 1.6;
        v.z += (rand() - 0.5) * k * 1.6;
        v.y += (rand() - 0.5) * 0.25;
      }
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    under.computeVertexNormals();
  }
  const underG = outlined(under.toNonIndexed(), mat(C.rock));
  underG.position.y = -0.35 - 2.2;
  island.add(underG);
  // darker band
  const band = new Mesh(new CylinderGeometry(4.78, 4.3, 0.5, 30, 1, true), mat(C.rockDeep));
  band.position.y = -0.6;
  island.add(band);

  // Little floating rocks below
  const floaters: Object3D[] = [];
  for (let i = 0; i < 6; i++) {
    const g = outlined(new DodecahedronGeometry(0.25 + rand() * 0.3, 0), mat(i % 2 ? C.rock : C.rockDeep));
    const a = rand() * Math.PI * 2;
    const r = 3 + rand() * 3;
    g.position.set(Math.cos(a) * r, -2.8 - rand() * 2.5, Math.sin(a) * r);
    g.userData.base = g.position.y;
    g.userData.speed = 0.4 + rand() * 0.6;
    world.add(g);
    floaters.push(g);
  }

  // Polar placement on the island top (y = 0.35)
  const TOP = 0.35;
  const place = (o: Object3D, angle: number, r: number, y = TOP) => {
    o.position.set(Math.sin(angle) * r, y, Math.cos(angle) * r);
    return o;
  };

  // ---------- spots ----------
  interface Spot {
    id: SpotId;
    group: Group;
    angle: number;
    r: number;
    height: number;
    outline: ShaderMaterial;
    lift: number;
    hover: number;
  }
  const spots: Spot[] = [];
  const hitTargets: Object3D[] = [];

  function spot(id: SpotId, angle: number, r: number, height: number) {
    const group = new Group();
    group.userData.spot = id;
    place(group, angle, r);
    group.rotation.y = angle;
    island.add(group);
    const s: Spot = { id, group, angle, r, height, outline: makeOutlineMat(0.03), lift: 0, hover: 0 };
    spots.push(s);
    return s;
  }
  // Helper: outlined mesh tied to a spot's outline material.
  const part = (s: Spot, geo: BufferGeometry, m: Material | Material[]) => {
    const g = outlined(geo, m, s.outline);
    s.group.add(g);
    hitTargets.push(g.children[0]);
    g.children[0].userData.spot = s.id;
    return g;
  };

  // --- Farm: round stepped terraces (subak) with water on each step ---
  const farm = spot("farm", -2.35, 2.35, 1.6);
  {
    const radii = [1.75, 1.38, 1.0, 0.62];
    const h = 0.26;
    radii.forEach((r, i) => {
      const step = part(farm, new CylinderGeometry(r, r + 0.06, h, 22, 1), [mat(C.earth), mat(i % 2 ? C.grass : C.grassDeep), mat(C.earth)]);
      step.position.y = h / 2 + i * h;
      // a ring of water on the step's ledge
      const next = radii[i + 1] ?? 0;
      const water = new Mesh(
        new RingGeometry(next + 0.05, r - 0.08, 28, 1),
        new MeshToonMaterial({ color: C.water, gradientMap: ramp, transparent: true, opacity: 0.85 })
      );
      water.rotation.x = -Math.PI / 2;
      water.position.y = h + i * h + 0.006;
      farm.group.add(water);
      // rice tufts
      const count = Math.floor(r * 10);
      for (let k = 0; k < count; k++) {
        const a = (k / count) * Math.PI * 2 + rand() * 0.2;
        const rr = (next + r) / 2 + (rand() - 0.5) * 0.12;
        const tuft = new Mesh(new ConeGeometry(0.045, 0.2, 4), mat(i % 2 ? C.grassDeep : 0xa9c27a));
        tuft.position.set(Math.cos(a) * rr, h + i * h + 0.1, Math.sin(a) * rr);
        farm.group.add(tuft);
      }
    });
    // little shrine on top
    const shrine = part(farm, new BoxGeometry(0.26, 0.26, 0.26), mat(C.cream));
    shrine.position.y = 4 * h + 0.13;
    const sroof = part(farm, new ConeGeometry(0.26, 0.24, 4), mat(C.roof));
    sroof.position.y = 4 * h + 0.38;
    sroof.rotation.y = Math.PI / 4;
  }

  // Water falling off the island edge, behind the terraces (looping)
  const fallCount = reduced ? 0 : 70;
  const fallGeo = new BufferGeometry();
  const fallPos = new Float32Array(fallCount * 3);
  const fallSeed = new Float32Array(fallCount);
  for (let i = 0; i < fallCount; i++) fallSeed[i] = rand();
  fallGeo.setAttribute("position", new BufferAttribute(fallPos, 3));
  const fall = new Points(
    fallGeo,
    new PointsMaterial({ color: 0xa9bff0, size: 0.09, sizeAttenuation: true, transparent: true, opacity: 0.9 })
  );
  const fallOrigin = new Vector3(Math.sin(-2.6) * 4.95, 0.3, Math.cos(-2.6) * 4.95);
  island.add(fall);
  const fallSheet = new Mesh(
    new PlaneGeometry(0.5, 0.05),
    new MeshToonMaterial({ color: C.water, gradientMap: ramp })
  );
  fallSheet.position.copy(fallOrigin).setY(0.36);
  fallSheet.rotation.set(-Math.PI / 2, 0, -2.6);
  island.add(fallSheet);

  // --- Warkop: small warung with a smoker ---
  const warkop = spot("warkop", 0.18, 2.4, 1.6);
  const smokeOrigin = new Vector3();
  const windowGlow = glow(0xffc46b);
  {
    const body = part(warkop, new BoxGeometry(1.5, 0.8, 1.05), mat(C.cream));
    body.position.y = 0.4;
    const roof = part(warkop, new ConeGeometry(1.2, 0.62, 4, 1), mat(C.roof));
    roof.position.y = 1.11;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.25, 1, 0.95);
    // open counter
    const hole = new Mesh(new BoxGeometry(0.9, 0.36, 0.02), mat(C.woodDark));
    hole.position.set(0, 0.46, 0.53);
    warkop.group.add(hole);
    const lit = new Mesh(new PlaneGeometry(0.86, 0.32), windowGlow);
    lit.position.set(0, 0.46, 0.545);
    warkop.group.add(lit);
    const counter = part(warkop, new BoxGeometry(1.1, 0.06, 0.22), mat(C.wood));
    counter.position.set(0, 0.27, 0.62);
    // sign
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#191815";
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = "#f2eee4";
    ctx.font = "bold 34px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("mangsiko", 128, 34);
    const signTex = new CanvasTexture(canvas);
    signTex.colorSpace = SRGBColorSpace;
    const sign = new Mesh(new PlaneGeometry(0.9, 0.22), new MeshBasicMaterial({ map: signTex }));
    sign.position.set(0, 0.74, 0.535);
    warkop.group.add(sign);
    // bench
    const bench = part(warkop, new BoxGeometry(0.9, 0.08, 0.22), mat(C.wood));
    bench.position.set(0, 0.22, 1.0);
    for (const x of [-0.36, 0.36]) {
      const leg = new Mesh(new BoxGeometry(0.06, 0.2, 0.18), mat(C.woodDark));
      leg.position.set(x, 0.1, 1.0);
      warkop.group.add(leg);
    }
    // smoker barrel + chimney
    const barrel = part(warkop, new CylinderGeometry(0.22, 0.22, 0.55, 14), mat(C.black));
    barrel.rotation.z = Math.PI / 2;
    barrel.position.set(1.05, 0.3, 0.2);
    const chim = part(warkop, new CylinderGeometry(0.06, 0.06, 0.35, 8), mat(C.black));
    chim.position.set(1.2, 0.62, 0.2);
    smokeOrigin.set(1.2, 0.85, 0.2);
  }
  const puffs: Mesh[] = [];
  for (let i = 0; i < (reduced ? 0 : 7); i++) {
    const m = new Mesh(
      new IcosahedronGeometry(0.12, 0),
      new MeshToonMaterial({ color: 0xe9e4da, gradientMap: ramp, transparent: true, opacity: 0.8 })
    );
    m.userData.offset = i / 7;
    warkop.group.add(m);
    puffs.push(m);
  }

  // --- Clay figure (Emang Sengaja) being filmed ---
  const clay = spot("clay", 2.4, 2.5, 1.3);
  const clayBody = new Group();
  {
    const body = outlined(new CapsuleGeometry(0.3, 0.32, 6, 14), mat(C.clay), clay.outline);
    body.position.y = 0.46;
    clayBody.add(body);
    hitTargets.push(body.children[0]);
    body.children[0].userData.spot = "clay";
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
    const rig = new Group();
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
    cam.group.add(rig);
  }
  // aim the camera group at the clay figure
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
    const ringGlowMesh = new Mesh(new TorusGeometry(0.5, 0.03, 6, 32), glow(0xfff3d6));
    ringGlowMesh.position.set(0, 1.08, -0.1);
    phone.group.add(ringGlowMesh);
  }
  function drawScreen(t: number) {
    sctx.fillStyle = "#111";
    sctx.fillRect(0, 0, 64, 128);
    // a vertical clip: a bright frame with a cut line that scrolls
    const k = (t * 0.5) % 1;
    sctx.fillStyle = k < 0.5 ? "#f0a88a" : "#93ad6b";
    sctx.fillRect(4, 10, 56, 84);
    sctx.fillStyle = "#191815";
    sctx.beginPath();
    sctx.moveTo(26, 40);
    sctx.lineTo(26, 64);
    sctx.lineTo(44, 52);
    sctx.fill();
    // progress bar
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
    const tailG = outlined(new TubeGeometry(curve, 16, 0.045, 6), mat(C.catDark), cat.outline);
    hitTargets.push(tailG.children[0]);
    tailG.children[0].userData.spot = "cat";
    tail.add(tailG);
    tail.position.set(0.05, 0.12, -0.22);
    cat.group.add(tail);
    // easel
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
    const c2 = document.createElement("canvas");
    c2.width = 128;
    c2.height = 128;
    const x2 = c2.getContext("2d")!;
    x2.fillStyle = "#fbf7ee";
    x2.fillRect(0, 0, 128, 128);
    x2.strokeStyle = "#191815";
    x2.lineWidth = 4;
    x2.lineCap = "round";
    // a quick doodle of Logi: round head, two dot eyes, antenna, smile
    x2.beginPath();
    x2.arc(64, 70, 32, 0, Math.PI * 2);
    x2.stroke();
    x2.beginPath();
    x2.moveTo(64, 38);
    x2.lineTo(64, 20);
    x2.stroke();
    x2.fillStyle = "#1f3fb4";
    x2.beginPath();
    x2.arc(64, 17, 6, 0, Math.PI * 2);
    x2.fill();
    x2.fillStyle = "#191815";
    x2.beginPath();
    x2.arc(52, 66, 4, 0, Math.PI * 2);
    x2.arc(76, 66, 4, 0, Math.PI * 2);
    x2.fill();
    x2.beginPath();
    x2.arc(64, 78, 11, 0.2, Math.PI - 0.2);
    x2.stroke();
    const sketchTex = new CanvasTexture(c2);
    sketchTex.colorSpace = SRGBColorSpace;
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
  const lanternGlow = glow(0xffcf7a);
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
    const f1 = part(mail, new BoxGeometry(0.03, 0.3, 0.03), mat(C.ink));
    f1.position.y = 0.15;
    const f2 = part(mail, new BoxGeometry(0.03, 0.1, 0.14), mat(C.clayYellow));
    f2.position.set(0, 0.25, 0.07);
    flag.add(f1, f2); // re-parent into the flag pivot
    flag.position.set(0.2, 0.75, -0.1);
    flag.rotation.x = Math.PI / 2;
    mail.group.add(flag);
  }

  // ---------- decor: trees ----------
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
  treeSpots.forEach(([a, r, s]) => {
    const t = new Group();
    const trunk = outlined(new CylinderGeometry(0.06, 0.09, 0.6, 6), mat(C.woodDark));
    trunk.position.y = 0.3;
    t.add(trunk);
    const crown = outlined(new IcosahedronGeometry(0.42, 0), mat(rand() > 0.5 ? C.leaf : C.leafDeep));
    crown.position.y = 0.85;
    crown.rotation.set(rand(), rand(), rand());
    t.add(crown);
    const crown2 = outlined(new IcosahedronGeometry(0.28, 0), mat(C.leaf));
    crown2.position.set(0.22, 0.65, 0.1);
    t.add(crown2);
    for (let i = 0; i < 3; i++) {
      const f = new Mesh(new SphereGeometry(0.05, 6, 4), mat(C.flower));
      f.position.set((rand() - 0.5) * 0.6, 0.8 + rand() * 0.4, 0.3 + rand() * 0.1);
      t.add(f);
    }
    t.scale.setScalar(s);
    place(t, a, r);
    t.userData.phase = rand() * 6;
    island.add(t);
    trees.push(t);
  });

  // stepping stones
  for (let i = 0; i < 9; i++) {
    const a = -0.4 + i * 0.32;
    const st = new Mesh(new CylinderGeometry(0.16, 0.18, 0.05, 7), mat(0xd8cdb8));
    place(st, a, 1.45 + Math.sin(i) * 0.15, TOP + 0.02);
    st.receiveShadow = true;
    island.add(st);
  }

  // ---------- clouds ----------
  const clouds: Group[] = [];
  for (let i = 0; i < 5; i++) {
    const g = new Group();
    const n = 3 + Math.floor(rand() * 3);
    for (let k = 0; k < n; k++) {
      const puff = outlined(new IcosahedronGeometry(0.45 + rand() * 0.35, 1), mat(C.white));
      puff.position.set(k * 0.6 - n * 0.3, rand() * 0.25, (rand() - 0.5) * 0.4);
      g.add(puff);
    }
    g.userData.k = i / 5 + rand() * 0.1;
    g.userData.z = -5 - rand() * 6;
    g.userData.y = -2.5 + rand() * 6.5;
    g.userData.speed = 0.008 + rand() * 0.008;
    g.userData.s = 0.8 + rand() * 0.6;
    scene.add(g);
    clouds.push(g);
  }

  // Clouds drift left to right behind the island and puff in and out at the edges.
  function placeCloud(c: Group) {
    const k = c.userData.k as number;
    c.position.set(-16 + k * 32, c.userData.y, c.userData.z);
    const edge = Math.min(1, k * 6, (1 - k) * 6);
    c.scale.setScalar(c.userData.s * edge);
  }

  // ---------- night: stars + fireflies ----------
  const starGeo = new BufferGeometry();
  const starPos = new Float32Array(260 * 3);
  for (let i = 0; i < 260; i++) {
    const a = rand() * Math.PI * 2;
    const y = rand() * 18 - 2;
    const r = 30 + rand() * 10;
    starPos.set([Math.cos(a) * r, y, Math.sin(a) * r - 10], i * 3);
  }
  starGeo.setAttribute("position", new BufferAttribute(starPos, 3));
  const starMat = new PointsMaterial({ color: 0xffffff, size: 0.12, transparent: true, opacity: 0 });
  const stars = new Points(starGeo, starMat);
  scene.add(stars);

  const flyCount = reduced ? 0 : 36;
  const flyGeo = new BufferGeometry();
  const flyPos = new Float32Array(flyCount * 3);
  const flySeed = Array.from({ length: flyCount }, () => [rand() * 6.28, 1 + rand() * 3.6, 0.5 + rand() * 1.4, rand() * 6.28]);
  flyGeo.setAttribute("position", new BufferAttribute(flyPos, 3));
  const flyMat = new PointsMaterial({
    color: 0xffe08a,
    size: 0.09,
    transparent: true,
    opacity: 0,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  island.add(new Points(flyGeo, flyMat));

  // ---------- sun / moon (click to skip time) ----------
  const orb = new Mesh(new SphereGeometry(0.7, 20, 16), new MeshBasicMaterial({ color: 0xfff1d0 }));
  orb.userData.orb = true;
  scene.add(orb);

  // ---------- state ----------
  let width = 1;
  let height = 1;
  let phase = 0.08; // start in the morning
  let phaseTarget: number | null = null;
  let rotY = -0.35;
  let rotVel = 0;
  let paused = false;
  let disposed = false;
  let focused: Spot | null = null;
  let hovered: Spot | null = null;
  let focusT = 0; // 0 = home, 1 = focused
  let lastPhaseLabel = "";
  let rotTarget: number | null = null;
  const camFrom = new Vector3();
  const camTo = new Vector3();
  const lookFrom = new Vector3();
  const lookTo = new Vector3();
  let flyT = 1;
  const mouse = new Vector2(0, 0);
  const parallax = new Vector2(0, 0);

  function resize() {
    width = host.clientWidth || 1;
    height = host.clientHeight || 1;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // pull back a little on narrow screens so the whole island fits
    camera.fov = width < 480 ? 50 : width < 640 ? 44 : width < 900 ? 36 : 30;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  // ---------- pointer ----------
  const raycaster = new Raycaster();
  const ndc = new Vector2();
  let down: { x: number; y: number; t: number; moved: boolean } | null = null;
  let lastX = 0;

  function pick(clientX: number, clientY: number): Spot | "orb" | null {
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects([...hitTargets, orb], false);
    if (!hits.length) return null;
    const o = hits[0].object;
    if (o.userData.orb) return "orb";
    const id = o.userData.spot as SpotId | undefined;
    return spots.find((s) => s.id === id) ?? null;
  }

  function setHover(s: Spot | null, orbHover = false) {
    hovered = s;
    renderer.domElement.style.cursor = s || orbHover ? "pointer" : down ? "grabbing" : "grab";
    if (!s) tip.classList.remove("on");
  }

  const onPointerDown = (e: PointerEvent) => {
    down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
    lastX = e.clientX;
    renderer.domElement.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent) => {
    const rect = renderer.domElement.getBoundingClientRect();
    mouse.set(((e.clientX - rect.left) / rect.width) * 2 - 1, ((e.clientY - rect.top) / rect.height) * 2 - 1);
    if (down) {
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      if (Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y) > 6) down.moved = true;
      if (down.moved && !focused) {
        rotY += dx * 0.006;
        rotVel = dx * 0.006;
        rotTarget = null;
        tip.classList.remove("on");
      }
      return;
    }
    if (e.pointerType === "mouse") {
      const p = pick(e.clientX, e.clientY);
      setHover(p && p !== "orb" ? p : null, p === "orb");
    }
  };
  const onPointerUp = (e: PointerEvent) => {
    if (!down) return;
    const wasClick = !down.moved && performance.now() - down.t < 600;
    down = null;
    if (!wasClick) return;
    const p = pick(e.clientX, e.clientY);
    if (p === "orb") {
      skipTime();
      return;
    }
    if (p) {
      focus(p.id);
      cb.onSelect(p.id);
    } else if (focused) {
      focus(null);
      cb.onSelect(null);
    }
  };
  const onLeave = () => {
    setHover(null);
    mouse.set(0, 0);
  };
  const el = renderer.domElement;
  el.style.cursor = "grab";
  el.style.touchAction = "pan-y";
  el.addEventListener("pointerdown", onPointerDown);
  el.addEventListener("pointermove", onPointerMove);
  el.addEventListener("pointerup", onPointerUp);
  el.addEventListener("pointercancel", () => (down = null));
  el.addEventListener("pointerleave", onLeave);

  // ---------- focus ----------
  const tmp = new Vector3();
  function shortestAngle(from: number, to: number) {
    let d = (to - from) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return from + d;
  }
  function focus(id: SpotId | null) {
    const s = id ? spots.find((x) => x.id === id) ?? null : null;
    focused = s;
    camFrom.copy(camera.position);
    lookFrom.copy(look);
    if (s) {
      rotTarget = shortestAngle(rotY, -s.angle);
      const wide = width < 640;
      // On wide screens the card sits on the right, so frame the spot left of center.
      // On phones the card is a bottom sheet, so frame the spot high.
      camTo.set(wide ? 0 : -1.2, s.height + (wide ? 4.2 : 3.6), s.r + (wide ? 9.5 : 9.4));
      lookTo.set(wide ? 0 : 1.6, wide ? s.height * 0.3 - 2.6 : s.height * 0.45, s.r);
      tip.classList.remove("on");
    } else {
      rotTarget = null;
      camTo.copy(HOME_POS);
      lookTo.copy(HOME_LOOK);
    }
    flyT = reduced ? 1 : 0;
    if (reduced) {
      camera.position.copy(camTo);
      look.copy(lookTo);
      if (rotTarget !== null) rotY = rotTarget;
    }
  }

  function skipTime() {
    // jump to the next named part of the day
    const marks = [0.08, 0.3, 0.52, 0.66, 0.8];
    const next = marks.find((m) => m > phase + 0.02) ?? marks[0] + 1;
    phaseTarget = next;
  }

  // ---------- frame loop ----------
  const clock = new Clock();
  const cTop = new Color();
  const cBot = new Color();
  const cSun = new Color();
  const keyCache = SKY.map((k) => ({
    p: k[0],
    top: new Color(k[1]),
    bot: new Color(k[2]),
    sun: new Color(k[3]),
    si: k[4],
    hi: k[5],
    night: k[6],
  }));
  let t = 0;
  let raf = 0;

  function sky(p: number) {
    let i = 0;
    while (i < keyCache.length - 2 && p > keyCache[i + 1].p) i++;
    const a = keyCache[i];
    const b = keyCache[i + 1];
    const k = ease((p - a.p) / (b.p - a.p));
    lerpColor(a.top, b.top, k, cTop);
    lerpColor(a.bot, b.bot, k, cBot);
    lerpColor(a.sun, b.sun, k, cSun);
    return { si: a.si + (b.si - a.si) * k, hi: a.hi + (b.hi - a.hi) * k, night: a.night + (b.night - a.night) * k };
  }

  function frame() {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    if (paused) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    t += dt;

    // day/night loop (about 70 seconds), or a quick run to a target phase
    if (phaseTarget !== null) {
      phase += dt * 0.35;
      if (phase >= phaseTarget) {
        phase = phaseTarget % 1;
        phaseTarget = null;
      }
    } else if (!reduced) {
      phase += dt / 70;
    }
    phase %= 1;
    const s = sky(phase);
    host.style.setProperty("--sky-top", `#${cTop.getHexString()}`);
    host.style.setProperty("--sky-bot", `#${cBot.getHexString()}`);
    host.dataset.night = s.night > 0.5 ? "1" : "0";
    const label = phaseLabel(phase);
    if (label !== lastPhaseLabel) {
      lastPhaseLabel = label;
      cb.onPhase(label);
    }

    // sun / moon arc across the back of the scene
    const arc = phase * Math.PI * 2;
    const isDay = phase < 0.62 || phase > 0.95;
    orb.position.set(Math.cos(arc + Math.PI) * -9, 3 + Math.sin(arc) * 4.2 + 2.5, -12);
    (orb.material as MeshBasicMaterial).color.set(isDay ? 0xfff1d0 : 0xe8ecff);
    sun.color.copy(cSun);
    sun.intensity = s.si;
    sun.position.set(orb.position.x * 0.6 + 4, Math.max(orb.position.y, 3) + 4, 8);
    hemi.intensity = s.hi;
    hemi.color.copy(cTop).lerp(new Color(0xffffff), 0.5);
    starMat.opacity = s.night * 0.9;
    flyMat.opacity = s.night;
    for (const g of glowMats) g.opacity = Math.min(1, s.night * 1.3) * 0.85;
    windowGlow.opacity = Math.max(0.12, Math.min(1, s.night * 1.4));

    // spin: drag inertia, auto-turn when idle, ease to a focused spot
    if (rotTarget !== null) {
      rotY += (rotTarget - rotY) * Math.min(1, dt * 3.2);
    } else if (!down) {
      rotY += rotVel;
      rotVel *= 0.93;
      if (!reduced && Math.abs(rotVel) < 0.0005) rotY += dt * 0.07;
    }
    parallax.lerp(mouse, 0.05);
    world.rotation.y = rotY;
    world.rotation.x = focused ? 0 : parallax.y * 0.04;
    world.position.y = reduced ? 0 : Math.sin(t * 0.6) * 0.08;

    // camera flight
    if (flyT < 1) {
      flyT = Math.min(1, flyT + dt / 1.1);
      const k = ease(flyT);
      camera.position.lerpVectors(camFrom, camTo, k);
      look.lerpVectors(lookFrom, lookTo, k);
    } else if (!focused) {
      camera.position.x = HOME_POS.x + parallax.x * 0.6;
    }
    camera.lookAt(look);

    // hover lift + outline color
    for (const sp of spots) {
      const target = sp === hovered || sp === focused ? 1 : 0;
      sp.hover += (target - sp.hover) * Math.min(1, dt * 10);
      sp.group.position.y = TOP + sp.hover * 0.16;
      sp.outline.uniforms.color.value.setHex(sp.hover > 0.5 ? C.blue : C.ink);
      sp.outline.uniforms.thickness.value = 0.03 + sp.hover * 0.02;
    }

    // tooltip follows the hovered spot
    if (hovered && !focused) {
      hovered.group.getWorldPosition(tmp);
      tmp.y += hovered.height + 0.3;
      tmp.project(camera);
      tip.style.transform = `translate(${((tmp.x + 1) / 2) * width}px, ${((1 - tmp.y) / 2) * height}px)`;
      tip.textContent = tip.dataset[hovered.id] || hovered.id;
      tip.classList.add("on");
    }

    if (!reduced) {
      // little loops everywhere
      const sq = Math.sin(t * 3.2);
      clayBody.scale.set(1 - sq * 0.05, 1 + sq * 0.08, 1 - sq * 0.05);
      clayBody.rotation.y = Math.sin(t * 0.9) * 0.4;
      tail.rotation.y = Math.sin(t * 2.1) * 0.35;
      recLight.color.setHex(Math.sin(t * 5) > 0 ? 0xff3b30 : 0x5a1a17);
      flag.rotation.x = hovered?.id === "mail" || focused?.id === "mail" ? 0 : Math.PI / 2;
      drawScreen(t);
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
      fallGeo.attributes.position.needsUpdate = true;
      for (let i = 0; i < flyCount; i++) {
        const [a, r, y, ph] = flySeed[i];
        const aa = a + t * 0.15 + Math.sin(t + ph) * 0.2;
        flyPos[i * 3] = Math.cos(aa) * r;
        flyPos[i * 3 + 1] = TOP + y + Math.sin(t * 1.3 + ph) * 0.2;
        flyPos[i * 3 + 2] = Math.sin(aa) * r;
      }
      if (flyCount) flyGeo.attributes.position.needsUpdate = true;
      trees.forEach((tr) => (tr.rotation.z = Math.sin(t * 1.1 + tr.userData.phase) * 0.025));
      floaters.forEach((f) => (f.position.y = f.userData.base + Math.sin(t * f.userData.speed + f.userData.base) * 0.2));
      clouds.forEach(placeCloud);
      clouds.forEach((c) => (c.userData.k = (c.userData.k + dt * c.userData.speed) % 1));
    } else {
      drawScreen(0);
    }

    renderer.render(scene, camera);
  }

  // place clouds once for the reduced-motion still frame
  clouds.forEach(placeCloud);
  frame();

  return {
    focus,
    skipTime,
    setPaused(p: boolean) {
      paused = p;
      if (!p) clock.getDelta();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerup", onPointerUp);
      el.removeEventListener("pointerleave", onLeave);
      scene.traverse((o) => {
        const m = o as Mesh;
        if (m.geometry) m.geometry.dispose();
        const mm = m.material as Material | Material[] | undefined;
        if (Array.isArray(mm)) mm.forEach((x) => x.dispose());
        else mm?.dispose();
      });
      renderer.dispose();
      el.remove();
    },
  };
}
