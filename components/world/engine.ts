// One renderer, four worlds. Scroll position picks a point on the route; the
// camera holds at each stop, then flies to the next world on the site's
// easing curve. The canvas is transparent: the sky is painted by CSS behind
// it, which lets the page put type between the sky and the islands.

import {
  Box3,
  BufferAttribute,
  BufferGeometry,
  Clock,
  Color,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  PCFSoftShadowMap,
  PerspectiveCamera,
  Quaternion,
  Points,
  PointsMaterial,
  Raycaster,
  SRGBColorSpace,
  Scene,
  SphereGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import type { Material, Object3D } from "three";
import { C, Kit } from "./kit";
import type { Spot, View } from "./kit";
import { buildHome } from "./home";
import { buildWorks, worksPoses } from "./works";
import { buildStory, storyPose } from "./story";
import { buildContact, contactPose } from "./contact";
import { CUT_AFTER, STOPS, storyYear } from "./path";
import { SOFTWARE_GL } from "@/lib/gl";
import { ease } from "./kit";
import { curveEase } from "@/lib/curve";
import type { Pose, WorldPart } from "./types";

export interface JourneyApi {
  setPos(p: number): void;
  lap(): void; // the page is about to jump from its end to its top
  setNight(on: boolean): void;
  nudge(): void; // a small dolly, so an edited curve can be felt right away
  focus(id: string | null, panX?: number): void; // panX: -1..1, where the object lands on wide screens
  setActive(world: "works" | "story", key: string | null, at?: number): void;
  setPaused(paused: boolean): void;
  dispose(): void;
  screenOf(id: string): { x: number; y: number } | null; // for automated QA
}

interface Opts {
  reduced: boolean;
  labels: Record<string, string>;
  sky: HTMLElement; // gets the sky colors; sits behind the type, the canvas sits in front
  night: boolean;
  intro: boolean;
  onPick(id: string | null): void;
}

const ORIGINS = [new Vector3(0, 0, 0), new Vector3(48, 7, -36), new Vector3(96, -3, -12), new Vector3(172, 1, -16)];
// The route closes: past the last world the first one comes around again, this
// far along. Clouds repeat over the same distance, so the seam cannot be seen.
const LAP = 224;

// [phase, top, bottom, sun, sunIntensity, hemi, night]
const SKY: [number, string, string, string, number, number, number][] = [
  [0.0, "#f3c9b0", "#f6e7d6", "#ffd2a8", 1.6, 0.9, 0.15],
  [0.22, "#bcd6ee", "#f2eee4", "#fff6e6", 2.4, 1.25, 0],
  [0.45, "#f0a88a", "#f3d6c2", "#ffb27c", 1.7, 0.95, 0.1],
  [0.6, "#4b4f7a", "#c98f86", "#ff9a72", 1.0, 0.85, 0.55],
  [0.78, "#141a33", "#2b2f4a", "#aebcff", 1.15, 0.95, 1],
  [0.92, "#3a3a66", "#e0a99a", "#ffc9a0", 1.2, 0.85, 0.45],
  [1.0, "#f3c9b0", "#f6e7d6", "#ffd2a8", 1.6, 0.9, 0.15],
];

// Lets the browser handle input between two heavy steps.
const breathe = () => new Promise<void>((r) => setTimeout(r));

function drawsInSoftware(gl: WebGLRenderingContext | WebGL2RenderingContext) {
  const ext = gl.getExtension("WEBGL_debug_renderer_info");
  const name = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  return SOFTWARE_GL.test(name);
}

// A world that failed to build is left out. Its text is on the page anyway.
function emptyWorld(): WorldPart {
  const root = new Group();
  const spin = new Group();
  root.add(spin);
  return { root, spin, update() {} };
}

// Never waits longer than this for something that may not answer.
const atMost = (ms: number, p: Promise<unknown>) => Promise.race([p.catch(() => {}), new Promise((r) => setTimeout(r, ms))]);

/** Rejects, with nothing left behind on the page, when the scene cannot start. */
export async function createJourney(host: HTMLElement, tip: HTMLElement, opts: Opts): Promise<JourneyApi> {
  const undo: (() => void)[] = [];
  try {
    return await start(host, tip, opts, undo);
  } catch (e) {
    console.warn("The 3D scene did not start:", e);
    for (const f of undo.reverse()) {
      try {
        f();
      } catch {}
    }
    throw e;
  }
}

async function start(host: HTMLElement, tip: HTMLElement, opts: Opts, undo: (() => void)[]): Promise<JourneyApi> {
  const { reduced } = opts;
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const light = small || (navigator.hardwareConcurrency || 8) <= 4;
  const shadows = !light;

  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.domElement.className = "j-canvas";
  host.appendChild(renderer.domElement);
  undo.push(() => {
    renderer.dispose();
    renderer.domElement.remove();
  });

  const scene = new Scene();
  scene.fog = new Fog(0xf6e7d6, 38, 130);
  const camera = new PerspectiveCamera(32, 1, 0.1, 400);

  const hemi = new HemisphereLight(0xffffff, 0xb8a58e, 1.1);
  scene.add(hemi);
  const sun = new DirectionalLight(0xffffff, 2.2);
  sun.castShadow = shadows;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 60 });
  sun.shadow.bias = -0.0015;
  sun.shadow.radius = 4;
  scene.add(sun, sun.target);

  // Without a GPU, or on one that cannot keep up, the scene stops moving by
  // itself. It draws only while something changes: scroll, pointer, a picked object.
  // ?qa keeps full quality on slow machines, for screenshots and recordings.
  const full = window.location.search.includes("qa");
  let calm = !full && drawsInSoftware(renderer.getContext());
  let awakeUntil = 0;
  const wake = (ms = 900) => {
    awakeUntil = Math.max(awakeUntil, performance.now() + ms);
  };

  const kit = new Kit(25, shadows, !light);
  kit.loader.manager.onProgress = () => wake(300);
  const view: View = { camera, width: 1, height: 1, pointer: { x: 0, y: 0, on: false } };
  kit.view = view;
  kit.wake = wake;
  kit.prepare = (o) => atMost(4000, renderer.compileAsync(o, camera, scene));
  const parts: WorldPart[] = [];
  for (const build of [buildHome, buildWorks, buildStory, buildContact]) {
    try {
      parts.push(build(kit, reduced, light));
    } catch (e) {
      if (build === buildHome) throw e; // no island, no scene
      console.warn("One world is missing:", e);
      parts.push(emptyWorld());
    }
    await breathe();
  }
  parts.forEach((p, i) => {
    p.root.position.copy(ORIGINS[i]);
    scene.add(p.root);
  });
  for (const s of kit.spots) s.baseY = s.baseY || s.group.position.y;

  // ---------- clouds, stars, sun ----------
  const clouds: Group[] = [];
  const puffGeos = [0.5, 0.7, 0.9].map((r) => new IcosahedronGeometry(r, light ? 3 : 5).scale(1, 0.82, 1));
  const cloudMat = kit.mat(C.white);
  for (let i = 0; i < (light ? 18 : 36); i++) {
    const g = new Group();
    const n = 3 + Math.floor(kit.rand() * 3);
    for (let k = 0; k < n; k++) {
      const puff = kit.outlined(puffGeos[Math.floor(kit.rand() * 3)], cloudMat);
      puff.children[0].castShadow = false;
      puff.position.set(k * 0.75 - n * 0.37, kit.rand() * 0.3, (kit.rand() - 0.5) * 0.5);
      g.add(puff);
    }
    g.position.set(-30 + kit.rand() * LAP, -10 + kit.rand() * 22, -50 + kit.rand() * 100);
    // keep clouds out of the islands
    for (const o of ORIGINS) if (g.position.distanceTo(o) < 14) g.position.y -= 18;
    // around the first island they stay low and far back, clear of the name
    // and to the right, clear of the intro text
    if (g.position.x < 36) g.position.set(Math.max(g.position.x, 3 + kit.rand() * 33), -19 + kit.rand() * 8, Math.min(g.position.z, -14 - kit.rand() * 34));
    g.userData.x = g.position.x;
    g.userData.size = 0.9 + kit.rand() * 1.2;
    g.userData.sp = 0.15 + kit.rand() * 0.25;
    scene.add(g);
    clouds.push(g);
  }

  const starGeo = new BufferGeometry();
  const starPos = new Float32Array(400 * 3);
  for (let i = 0; i < 400; i++) {
    const a = kit.rand() * Math.PI * 2;
    const y = kit.rand() * 0.9 - 0.05;
    const r = Math.sqrt(1 - y * y);
    starPos.set([Math.cos(a) * r * 150, y * 150, Math.sin(a) * r * 150], i * 3);
  }
  starGeo.setAttribute("position", new BufferAttribute(starPos, 3));
  const starMat = new PointsMaterial({ color: 0xffffff, size: 0.7, map: kit.dot(), depthWrite: false, transparent: true, opacity: 0, fog: false });
  const stars = new Points(starGeo, starMat);
  stars.frustumCulled = false;
  scene.add(stars);

  const orbMat = new MeshBasicMaterial({ color: 0xfff1d0, fog: false });
  const orb = new Mesh(new SphereGeometry(4, 48, 32), orbMat);
  scene.add(orb);

  // ---------- poses ----------
  // phones and upright tablets: text at the bottom, scene on top (same rule as globals.css)
  const isPhone = () => width < 760 || (width < 1100 && height > width);
  const W = worksPoses(ORIGINS[1]);
  const basePoses: Pose[] = [
    { pos: new Vector3(0, 5.2, 17.5), look: new Vector3(0, 0.2, 0) },
    { pos: new Vector3(0, 5.4, 14.4), look: new Vector3(0, 0.7, 0.3) },
    W.code,
    W.edits,
    storyPose(ORIGINS[2], 2020, false),
    contactPose(ORIGINS[3]),
  ];
  // the "now" stop turns the island so the farm and the warung face you
  const SPIN_FOR: Record<number, number> = { 1: 1.1 };

  const tmpPose = (): Pose => ({ pos: new Vector3(), look: new Vector3() });
  const up = new Vector3(0, 1, 0);
  const vR = new Vector3();
  const vU = new Vector3();
  const vD = new Vector3();

  // Pan a pose sideways/down so the subject sits clear of the HTML panels.
  function framePose(p: Pose, fx: number, fy: number) {
    vD.subVectors(p.look, p.pos);
    const dist = vD.length();
    vD.normalize();
    vR.crossVectors(vD, up).normalize();
    vU.crossVectors(vR, vD).normalize();
    const halfH = dist * Math.tan((camera.fov * Math.PI) / 360);
    const halfW = halfH * camera.aspect;
    const sx = -fx * halfW;
    const sy = -fy * halfH;
    p.pos.addScaledVector(vR, sx).addScaledVector(vU, sy);
    p.look.addScaledVector(vR, sx).addScaledVector(vU, sy);
    return p;
  }

  function dwellPose(i: number, k: number, out: Pose) {
    const st = STOPS[i % STOPS.length];
    const idx = i % STOPS.length;
    if (st.id === "experience") {
      const sp = storyPose(ORIGINS[2], storyYear(k * st.dwell), isPhone());
      out.pos.copy(sp.pos);
      out.look.copy(sp.look);

    } else {
      const b = basePoses[idx];
      out.pos.copy(b.pos);
      out.look.copy(b.look);
      if (isPhone()) {
        // step back on narrow screens so the whole scene fits
        vD.subVectors(out.pos, out.look).multiplyScalar(idx === 0 ? 0.12 : idx === STOPS.length - 1 ? 0.55 : width < 480 ? 0.38 : 0.2);
        out.pos.add(vD);
        if (idx === STOPS.length - 1) out.pos.y += 5; // from above, so the lawn shows in the short window
      }
      // a slow drift while you read
      vD.subVectors(out.look, out.pos).normalize();
      vR.crossVectors(vD, up).normalize();
      out.pos.addScaledVector(vR, (k - 0.5) * 1.2);
    }
    // Dragging sideways orbits the camera a little around what you are
    // looking at. Spinning the world itself swung islands that sit away from
    // the world's centre (works, experience) out of the frame.
    if (orbit && st.id !== "island") {
      vD.subVectors(out.pos, out.look).applyAxisAngle(up, orbit);
      out.pos.copy(out.look).add(vD);
    }
    const f = isPhone() ? st.mframe : st.frame;
    return framePose(out, f[0], f[1]);
  }

  const pA = tmpPose();
  const pB = tmpPose();
  function routePose(pos: number, out: Pose) {
    const N = STOPS.length;
    const i = Math.floor(pos);
    const frac = pos - i;
    const st = STOPS[((i % N) + N) % N];
    const ii = ((i % N) + N) % N;
    if (frac <= st.dwell) return dwellPose(ii, frac / st.dwell, out);
    const t = curveEase((frac - st.dwell) / (1 - st.dwell));
    dwellPose(ii, 1, pA);
    dwellPose((ii + 1) % N, 0, pB);
    if (ii === N - 1) {
      pB.pos.x += LAP;
      pB.look.x += LAP;
    }
    out.pos.lerpVectors(pA.pos, pB.pos, t);
    // turn toward the next world early, so you watch it come closer
    out.look.lerpVectors(pA.look, pB.look, t < 1 ? 1 - Math.pow(1 - Math.max(0, t), 1.6) : t);
    const d = pA.pos.distanceTo(pB.pos);
    out.pos.y += Math.sin(t * Math.PI) * Math.min(7, d * 0.08);
    return out;
  }

  const phaseOf = (i: number) => STOPS[i].phase + (STOPS[i].night - STOPS[i].phase) * nightK;
  function phaseAt(pos: number) {
    const i = Math.min(STOPS.length - 1, Math.floor(pos));
    const st = STOPS[i];
    const frac = pos - i;
    if (frac <= st.dwell) return phaseOf(i);
    // the light turns once the old text has faded and before the new text arrives
    const k = ease(Math.min(1, Math.max(0, ((frac - st.dwell) / (1 - st.dwell) - 0.22) * 2.6)));
    // after the last stop comes the first one, a day later
    const next = i === STOPS.length - 1 ? STOPS[0].phase + 1 + (STOPS[0].night - STOPS[0].phase - 1) * nightK : phaseOf(i + 1);
    return phaseOf(i) + (next - phaseOf(i)) * k;
  }

  // ---------- state ----------
  let width = 1;
  let height = 1;
  let posTarget = 0;
  let posCur = 0;
  let paused = false;
  let lapped = false; // the page went back to its top, the camera is still arriving
  let nightOn = opts.night;
  let nightK = nightOn ? 1 : 0;
  let nudgeT = 1;
  let introT = opts.intro && !reduced && !calm ? 0 : 1;
  let slow = 0; // running average frame time, to lower the resolution on weak GPUs
  let ratio = calm ? 0.75 : Math.min(window.devicePixelRatio || 1, light ? 1.5 : 1.75);
  let disposed = false;
  let hovered: Spot | null = null;
  let focused: Spot | null = null;
  let focusK = 0;
  let focusX = 0;
  const camPose = tmpPose();
  const want = tmpPose();
  const focusPose = tmpPose();
  const front = new Vector3();
  const quat = new Quaternion();
  let swing = 0; // how far round the camera has to travel, 0..1
  let firstFrame = true;
  const spinVel = [0, 0, 0, 0];
  const ORBIT_MAX = 0.6;
  let orbit = 0;
  let orbitVel = 0;
  let dragging = false;
  // the stop at which the visitor turned the island by hand, -1 = not turned
  let freeAt = -1;
  const stopNow = () => ((Math.floor(posCur) % STOPS.length) + STOPS.length) % STOPS.length;
  const mouse = new Vector2();
  const parallax = new Vector2();

  function resize() {
    width = host.clientWidth || 1;
    height = host.clientHeight || 1;
    view.width = width;
    view.height = height;
    wake(400);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = width < 480 ? 52 : width < 760 ? 46 : width < 1100 ? 38 : 32;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  undo.push(() => {
    ro.disconnect();
    disposed = true;
    cancelAnimationFrame(raf);
  });
  resize();

  function currentStop() {
    const N = STOPS.length;
    const ii = ((Math.floor(posCur) % N) + N) % N;
    const frac = posCur - Math.floor(posCur);
    const st = STOPS[ii];
    return frac > st.dwell + (1 - st.dwell) * 0.5 ? STOPS[(ii + 1) % N].id : st.id;
  }
  function currentWorld() {
    const N = STOPS.length;
    const ii = ((Math.floor(posCur) % N) + N) % N;
    const frac = posCur - Math.floor(posCur);
    const st = STOPS[ii];
    if (frac > st.dwell + (1 - st.dwell) * 0.5) return STOPS[(ii + 1) % N].world;
    return st.world;
  }

  // ---------- pointer ----------
  const raycaster = new Raycaster();
  const ndc = new Vector2();
  function pick(x: number, y: number): Spot | null {
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.set(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    raycaster.far = 60;
    const hits = raycaster.intersectObjects(kit.hitTargets, false);
    return hits.length ? (hits[0].object.userData.spot as Spot) : null;
  }

  let down: { x: number; y: number; t: number; moved: boolean; lastX: number } | null = null;
  const el = renderer.domElement;
  el.style.touchAction = "pan-y";
  const onDown = (e: PointerEvent) => {
    down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false, lastX: e.clientX };
  };
  const onMove = (e: PointerEvent) => {
    wake();
    mouse.set((e.clientX / width) * 2 - 1, (e.clientY / height) * 2 - 1);
    view.pointer = { x: e.clientX, y: e.clientY, on: e.pointerType !== "touch" };
    if (down) {
      const dx = e.clientX - down.lastX;
      down.lastX = e.clientX;
      const mx = Math.abs(e.clientX - down.x);
      const my = Math.abs(e.clientY - down.y);
      if (mx + my > 8) down.moved = true;
      if (down.moved && mx > my) {
        dragging = true;
        const w = currentWorld();
        if (w !== 0) {
          orbit = Math.max(-ORBIT_MAX, Math.min(ORBIT_MAX, orbit - dx * 0.005));
          orbitVel = -dx * 0.005;
        } else {
          // the home island turns all the way round and stays where you leave it
          parts[w].spin.rotation.y += dx * 0.006;
          spinVel[w] = dx * 0.006;
          freeAt = stopNow();
        }
        tip.classList.remove("on");
      }
      return;
    }
    if (e.pointerType === "mouse") setHover(pick(e.clientX, e.clientY));
  };
  const onUp = (e: PointerEvent) => {
    const d = down;
    down = null;
    dragging = false;
    if (!d || d.moved || performance.now() - d.t > 700) return;
    const s = pick(e.clientX, e.clientY);
    if (s) {
      opts.onPick(s.id);
      s.onPick?.();
    } else if (focused) opts.onPick(null);
  };
  const onLeave = () => {
    setHover(null);
    mouse.set(0, 0);
    view.pointer.on = false;
  };
  function setHover(s: Spot | null) {
    if (s !== hovered) {
      hovered?.onHover?.(false);
      s?.onHover?.(true);
    }
    hovered = s;
    el.style.cursor = s ? "pointer" : "grab";
    if (!s) tip.classList.remove("on");
  }
  el.style.cursor = "grab";
  el.addEventListener("pointerdown", onDown);
  el.addEventListener("pointermove", onMove);
  el.addEventListener("pointerup", onUp);
  el.addEventListener("pointercancel", () => ((down = null), (dragging = false)));
  el.addEventListener("pointerleave", onLeave);

  // ---------- sky ----------
  const keys = SKY.map((k) => ({ p: k[0], top: new Color(k[1]), bot: new Color(k[2]), sun: new Color(k[3]), si: k[4], hi: k[5], night: k[6] }));
  const cTop = new Color();
  const cBot = new Color();
  const cSun = new Color();
  const white = new Color(0xffffff);
  function sky(p: number) {
    let i = 0;
    while (i < keys.length - 2 && p > keys[i + 1].p) i++;
    const a = keys[i];
    const b = keys[i + 1];
    const k = ease(Math.min(1, Math.max(0, (p - a.p) / (b.p - a.p))));
    cTop.copy(a.top).lerp(b.top, k);
    cBot.copy(a.bot).lerp(b.bot, k);
    cSun.copy(a.sun).lerp(b.sun, k);
    return { si: a.si + (b.si - a.si) * k, hi: a.hi + (b.hi - a.hi) * k, night: a.night + (b.night - a.night) * k };
  }

  // ---------- a lost GPU context ----------
  // The browser can take the context away (driver reset, too many tabs) and
  // usually gives it back. three rebuilds everything then. Until that happens
  // the canvas is blank, so the picture of the island stands in for it.
  let lost = false;
  const html = document.documentElement;
  const wasSoft = html.classList.contains("soft");
  function standIn(on: boolean) {
    const home = on && currentWorld() === 0;
    html.classList.toggle("soft", home || wasSoft);
    html.classList.toggle("lit", on ? !home : true);
  }
  const onLost = () => {
    lost = true;
    setHover(null);
    parts.forEach((p) => p.hide?.());
    el.style.visibility = "hidden"; // browsers paint a white box with a sad face here
    standIn(true);
  };
  const onRestored = () => {
    lost = false;
    el.style.visibility = "";
    clock.getDelta();
    standIn(false);
    wake(2500);
  };
  el.addEventListener("webglcontextlost", onLost);
  el.addEventListener("webglcontextrestored", onRestored);

  // ---------- loop ----------
  const clock = new Clock();
  const tmp = new Vector3();
  let t = 0;
  let t0 = 0;
  let raf = 0;
  const broken = new Set<WorldPart>();
  let lastTop = "";

  function frame() {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    if (paused || lost) return;
    const raw = clock.getDelta();
    if (calm && performance.now() > awakeUntil) return;
    const dt = Math.min(raw, 0.05);
    t += dt;

    const N = STOPS.length;
    // the gallery is reached by a cut hidden under the work section, not a flight
    const cut = posCur < CUT_AFTER + 1 !== posTarget < CUT_AFTER + 1;
    if (cut) firstFrame = true;
    nightK += ((nightOn ? 1 : 0) - nightK) * (reduced ? 1 : 1 - Math.exp(-dt * 2.6));
    posCur = firstFrame || reduced ? posTarget : posCur + (posTarget - posCur) * (1 - Math.exp(-dt * 5));

    if (lapped && posCur > N - 0.002) {
      lapped = false;
      posCur = Math.max(0, posCur - N);
      posTarget -= N;
      camPose.pos.x -= LAP;
      camPose.look.x -= LAP;
    }

    if (!dragging) {
      orbit = Math.max(-ORBIT_MAX, Math.min(ORBIT_MAX, orbit + orbitVel));
      orbitVel *= 0.88;
      // settle back to the framed view after a moment
      if (Math.abs(orbitVel) < 0.002) orbit += (0 - orbit) * Math.min(1, dt * (focused ? 0.4 : 1.1));
    }
    routePose(posCur, want);
    const raw01 = phaseAt(posCur);
    const ph = raw01 > 1 ? raw01 - 1 : raw01;
    const s = sky(ph);

    // focus on a clicked object
    focusK += ((focused ? 1 : 0) - focusK) * (1 - Math.exp(-dt * (reduced ? 60 : 4)));
    if (focused) {
      focused.group.getWorldPosition(focusPose.look);
      focusPose.look.y += focused.labelAt.y * 0.45;
      tmp.subVectors(want.pos, focusPose.look).setY(0).normalize();
      if (!focused.id.endsWith("~walk")) {
        // look at things from the front, not from wherever the camera was
        front.set(0, 0, 1).applyQuaternion(focused.group.getWorldQuaternion(quat)).setY(0).normalize();
        swing = (1 - front.dot(tmp)) / 2;
        tmp.lerp(front, 0.75).normalize();
        if (tmp.lengthSq() < 0.5) tmp.copy(front);
      } else swing = 0;
      // frames in the gallery need air, or their neighbours crowd the list
      const dist = isPhone() ? 6.2 : focused.id.startsWith("p:") ? 8 : 4.6 + focused.labelAt.y + (focused.group.parent?.userData.sign ? 1.3 : 0);
      focusPose.pos.copy(focusPose.look).addScaledVector(tmp, dist);
      focusPose.pos.y += 1.4;
      framePose(focusPose, isPhone() ? 0 : focusX, isPhone() ? 0.42 : 0);
    }
    if (focusK > 0.001) {
      want.pos.lerp(focusPose.pos, ease(focusK));
      want.pos.y += Math.sin(ease(focusK) * Math.PI) * swing * 5; // over the island, not through it
      want.look.lerp(focusPose.look, ease(focusK));
    }

    if (firstFrame) {
      camPose.pos.copy(want.pos);
      camPose.look.copy(want.look);
      firstFrame = false;
    } else {
      const k = 1 - Math.exp(-dt * 7);
      camPose.pos.lerp(want.pos, k);
      camPose.look.lerp(want.look, k);
    }
    if (nudgeT < 1) nudgeT = Math.min(1, nudgeT + dt / 1.1);
    if (introT < 1) introT = Math.min(1, introT + dt / 1.5);
    parts[0].root.position.y = ORIGINS[0].y - (1 - curveEase(introT)) * 11;
    parallax.lerp(mouse, 0.04);
    camera.position.copy(camPose.pos);
    if (nudgeT < 1) {
      tmp.subVectors(camPose.look, camPose.pos);
      const out = nudgeT < 0.35 ? ease(nudgeT / 0.35) : 1 - curveEase((nudgeT - 0.35) / 0.65);
      camera.position.addScaledVector(tmp, -0.16 * out);
    }
    if (!reduced) {
      camera.position.x += parallax.x * 0.35;
      camera.position.y -= parallax.y * 0.2;
    }
    camera.lookAt(camPose.look);

    // sky, light, fog
    const top = `#${cTop.getHexString()}`;
    if (top !== lastTop) {
      lastTop = top;
      opts.sky.style.setProperty("--sky-top", top);
      opts.sky.style.setProperty("--sky-bot", `#${cBot.getHexString()}`);
    }
    (scene.fog as Fog).color.copy(cBot);
    sun.color.copy(cSun);
    sun.intensity = s.si;
    hemi.intensity = s.hi;
    hemi.color.copy(cTop).lerp(white, 0.5);
    const arc = ph * Math.PI * 2;
    tmp.set(Math.cos(arc + Math.PI) * -0.8, 0.25 + Math.sin(arc) * 0.35, -1).normalize();
    orb.visible = currentWorld() === 2; // elsewhere it would sit on top of the type
    orb.position.copy(camera.position).addScaledVector(tmp, 170);
    orbMat.color.set(s.night > 0.5 ? 0xe8ecff : 0xfff1d0);
    sun.target.position.copy(camPose.look);
    sun.position.copy(camPose.look).add(new Vector3(6, 14, 8));
    stars.position.copy(camera.position);
    starMat.opacity = s.night * 0.95;
    for (const g of kit.glowMats) g.opacity = Math.min(1, s.night * 1.3) * 0.85;

    // worlds: spin, idle loops
    const cw = currentWorld();
    const closing = Math.floor(posCur) === N - 1;
    parts[0].root.position.x = closing ? LAP : 0;
    parts.forEach((p, i) => {
      const near = camera.position.distanceTo(p.root.position) < 55;
      // only this world and its neighbors, or far ones peek into the frame
      p.root.visible = closing ? i === 3 || i === (cw === 3 ? 2 : 0) || (i === 0 && posCur - (N - 1) > STOPS[N - 1].dwell) : Math.abs(i - cw) <= 1 && !(cw === 0 && i === 1);
      if (i === cw && !dragging) {
        const stopIdx = ((Math.floor(posCur) % N) + N) % N;
        const target = STOPS[stopIdx].world === i ? SPIN_FOR[stopIdx] : undefined;
        if (freeAt !== -1 && freeAt !== stopIdx) freeAt = -1;
        if (focused) {
          spinVel[i] = 0;
        } else if (freeAt === stopIdx && i === 0) {
          p.spin.rotation.y += spinVel[i];
          spinVel[i] *= 0.93;
        } else if (target !== undefined) {
          p.spin.rotation.y += (shortest(p.spin.rotation.y, target) - p.spin.rotation.y) * Math.min(1, dt * 2.5);
        } else if (p.autoSpin) {
          p.spin.rotation.y += spinVel[i];
          spinVel[i] *= 0.93;
          if (!reduced && Math.abs(spinVel[i]) < 0.0005) p.spin.rotation.y += dt * 0.06;
        } else {
          p.spin.rotation.y += spinVel[i];
          spinVel[i] *= 0.9;
          p.spin.rotation.y += (0 - p.spin.rotation.y) * Math.min(1, dt * 1.2);
        }
      }
      if (!p.root.visible) return p.hide?.();
      if (broken.has(p)) return;
      try {
        p.update(t, dt, s.night, near);
      } catch (e) {
        broken.add(p); // it stays on screen, standing still
        console.warn("A world stopped moving:", e);
      }
    });

    // hover lift and outline color
    for (const sp of kit.spots) {
      const on = sp === hovered || sp === focused || (hovered && sp.id === hovered.id);
      const target = on ? 1 : 0;
      if (Math.abs(target - sp.hover) < 0.001) continue;
      sp.hover += (target - sp.hover) * Math.min(1, dt * 10);
      sp.group.position.y = sp.baseY + sp.hover * 0.14;
      sp.outline.uniforms.color.value.setHex(sp.hover > 0.5 ? C.clayYellow : C.ink);
      sp.outline.uniforms.thickness.value = 0.03 + sp.hover * 0.02;
    }

    // a tree between the lens and the picked object bows out of the way
    if (focusK > 0.001 || focused) {
      for (const tr of kit.trees) {
        let hide = false;
        if (focused) {
          tr.getWorldPosition(tmp);
          vD.subVectors(focusPose.look, focusPose.pos).setY(0);
          vR.subVectors(tmp, focusPose.pos).setY(0);
          const len = vD.length();
          const along = vR.dot(vD) / len;
          const off = Math.sqrt(Math.max(0, vR.lengthSq() - along * along));
          hide = along > -1.5 && along < len + 0.2 && off < 0.9 + along * 0.18;
        }
        const u = tr.userData;
        u.tuck = (u.tuck ?? 0) + ((hide ? 1 : 0) - (u.tuck ?? 0)) * Math.min(1, dt * (reduced ? 60 : 6));
        tr.scale.setScalar(Math.max(0.001, u.size * (1 - u.tuck)));
        tr.visible = u.tuck < 0.98;
      }
    }

    if (hovered && !focused) {
      hovered.group.getWorldPosition(tmp);
      tmp.y += hovered.labelAt.y + 0.2;
      tmp.project(camera);
      tip.style.transform = `translate(${((tmp.x + 1) / 2) * width}px, ${((1 - tmp.y) / 2) * height}px)`;
      const label = opts.labels[hovered.id] ?? opts.labels[hovered.id.split("~")[0]] ?? hovered.id;
      if (tip.textContent !== label) tip.textContent = label;
      tip.classList.add("on");
    }

    for (const c of clouds) {
      if (!reduced) c.userData.x += dt * c.userData.sp;
      // the nearest copy of this cloud, counted in laps
      c.position.x = c.userData.x + Math.round((camera.position.x - c.userData.x) / LAP) * LAP;
      // a cloud shrinks away before it can block the lens
      const d = c.position.distanceTo(camera.position);
      const near = Math.min(1, Math.max(0, (d - 15) / 9));
      c.visible = near > 0;
      c.scale.setScalar(c.userData.size * Math.max(0.001, near));
    }

    renderer.render(scene, camera);

    // drop resolution once or twice if the GPU cannot keep up
    slow += (raw - slow) * 0.04;
    if (full) return;
    if (t - t0 > 2 && slow > 0.045 && ratio <= 0.8) calm = true;
    if (t - t0 > 2 && slow > 0.026 && ratio > 0.8) {
      ratio = Math.max(0.75, ratio * 0.75);
      slow = 0;
      t0 = t;
      resize();
    }
  }
  // Shaders compile off the main thread where the browser can do it, one world
  // at a time. The later worlds follow once the first one is on screen.
  const compile = async (i: number) => {
    parts.forEach((p, n) => (p.root.visible = n === i));
    await atMost(6000, renderer.compileAsync(scene, camera)); // a lost context never reports back
  };
  await compile(0);
  wake(400);
  frame();

  return {
    setPos(p) {
      const to = lapped ? p + STOPS.length : p;
      if (to !== posTarget) wake(1500);
      posTarget = to;
      if (lost) {
        posCur = to; // no frames to move it along
        standIn(true);
      }
    },
    lap() {
      lapped = true;
    },
    setNight(on) {
      nightOn = on;
      wake(2500);
    },
    nudge() {
      if (!reduced) nudgeT = 0;
      wake(1600);
    },
    focus(id, panX = 0) {
      focusX = panX;
      wake(2500);
      focused = id ? kit.spots.find((s) => s.id === id || s.id === `${id}~walk`) ?? null : null;
      if (focused) tip.classList.remove("on");
    },
    setActive(world, key, at) {
      if (currentStop() === "edits") wake(400);
      parts[world === "works" ? 1 : 2].setActive?.(key, at);
    },
    screenOf(id) {
      const s = kit.spots.find((x) => x.id === id);
      if (!s) return null;
      const m = kit.hitTargets.find((o) => o.userData.spot === s) ?? s.group;
      new Box3().setFromObject(m).getCenter(tmp);
      tmp.project(camera);
      return { x: ((tmp.x + 1) / 2) * width, y: ((1 - tmp.y) / 2) * height };
    },
    setPaused(p) {
      paused = p;
      if (p) parts.forEach((x) => x.hide?.());
      if (!p) clock.getDelta();
      slow = 0;
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      parts.forEach((p) => p.dispose?.());
      el.removeEventListener("webglcontextlost", onLost);
      el.removeEventListener("webglcontextrestored", onRestored);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointerleave", onLeave);
      scene.traverse((o: Object3D) => {
        const m = o as Mesh;
        m.geometry?.dispose();
        const mm = m.material as Material | Material[] | undefined;
        if (Array.isArray(mm)) mm.forEach((x) => x.dispose());
        else mm?.dispose();
      });
      kit.textures.forEach((x) => x.dispose());
      renderer.dispose();
      el.remove();
    },
  };
}

function shortest(from: number, to: number) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return from + d;
}
