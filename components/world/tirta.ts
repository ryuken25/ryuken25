// Tirta, the lead of Emang Sengaja, on the home island. The model is fetched
// after the island is already on screen. Until it is here, or if it never
// comes, her spot is simply empty and cannot be clicked.

import {
  AnimationMixer,
  CanvasTexture,
  CapsuleGeometry,
  Group,
  LoopOnce,
  Mesh,
  MeshBasicMaterial,
  MeshToonMaterial,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  SkinnedMesh,
  Sphere,
  Vector3,
  BackSide,
  Euler,
} from "three";
import type { AnimationAction, AnimationClip, Bone, Object3D, Texture } from "three";
import { cast } from "@/lib/cast";
import type { Kit, Spot } from "./kit";

const URL_GLB = "/models/tirta.glb";
export const TIRTA_SCALE = 0.84; // the model is 1.5 tall
const STEP = 1 / 30; // she is posed at most this often, however fast the island is drawn

type Clip = "Idle" | "Talk" | "Walk" | "Wave" | "PointRight" | "PointLeft" | "Happy" | "Surprised";
type Face = "neutral" | "happy" | "shock" | "worried" | "puzzled";
const MORPHS = ["smile", "mouthOpen", "blink", "browUp", "browSad", "browAngry"] as const;
type Weights = Record<(typeof MORPHS)[number], number>;
const FACES: Record<Face, Partial<Weights>> = {
  neutral: { smile: 0.5 },
  happy: { smile: 1, browUp: 0.4 },
  shock: { mouthOpen: 1, browUp: 1 },
  worried: { browSad: 1 },
  puzzled: { browSad: 0.75, browUp: 0.35 },
};

interface Act {
  clip: Clip;
  face: Face;
  text?: string;
  tilt?: number; // head to one side
  hold?: number; // seconds the face stays; default is the length of the clip
}
// one per click in a row, then around again
const CLICKS: Act[] = [
  { clip: "Wave", face: "happy", text: "Hey! I'm Tirta." },
  { clip: "Happy", face: "happy", text: "I usually live inside animations." },
  { clip: "Talk", face: "puzzled", text: "Apparently, I work here now.", tilt: 0.2, hold: 3 },
  { clip: "PointLeft", face: "puzzled", text: "It's all on the card, you know." },
  { clip: "Surprised", face: "shock", text: "You know I can see you doing that, right?", hold: 3.2 },
];
const CLICK_GAP = 1.1; // a faster click waits its turn
const CLICK_RESET = 20;
const WAVE_GAP = 9;
const REST = 0.9; // how far she turns from her spot to keep half an eye on the visitor

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const damp = (from: number, to: number, k: number, dt: number) => from + (to - from) * (1 - Math.exp(-k * dt));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export interface Tirta {
  update(dt: number): void;
  hide(): void; // the island left the screen or stopped being drawn
  dispose(): void;
}

export function addTirta(kit: Kit, spot: Spot, reduced: boolean): Tirta {
  const me = new Group(); // turns; the spot itself keeps facing the way the close view looks
  spot.group.add(me);
  let dead = false;
  let asked = false;
  let pose: ((dt: number) => void) | null = null;
  let onHide = () => {};
  const offs: (() => void)[] = [];

  // a soft patch under her feet, the same in every quality setting
  const blobTex = softSpot();
  kit.textures.push(blobTex);
  const blob = new Mesh(new PlaneGeometry(0.95, 0.8), new MeshBasicMaterial({ map: blobTex, color: 0x1c2410, transparent: true, opacity: kit.shadows ? 0.42 : 0.6, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.008;
  blob.renderOrder = 1;
  blob.visible = false;
  spot.group.add(blob);

  async function load() {
    const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
      import("three/examples/jsm/loaders/GLTFLoader.js"),
      import("three/examples/jsm/libs/meshopt_decoder.module.js"),
    ]);
    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(URL_GLB);
    if (dead) return;
    const model = gltf.scene;
    const body = model.getObjectByName("Badan") as SkinnedMesh;
    const face = model.getObjectByName("Wajah") as SkinnedMesh;
    const head = model.getObjectByName("Head") as Bone;
    if (!body?.isSkinnedMesh || !face?.isSkinnedMesh || !head) throw new Error("tirta.glb: parts missing");
    dress(kit, spot, body, face);
    model.scale.setScalar(TIRTA_SCALE);
    // compiled in the background where the browser can, so she does not stall a frame
    await kit.prepare(model);
    if (dead) return;
    pose = bring(model, face, head, gltf.animations);
    kit.wake(1500); // where the scene rests between changes, draw her in
  }

  function bring(model: Object3D, face: SkinnedMesh, head: Bone, clips: AnimationClip[]) {
    me.add(model);
    blob.visible = true;
    const hit = new Mesh(new CapsuleGeometry(0.33, 0.72, 4, 10));
    hit.position.y = 0.67;
    hit.visible = false; // never drawn, still found by the raycaster
    spot.group.add(hit);
    kit.hit(spot, hit);

    // ---------- clips ----------
    const mixer = new AnimationMixer(model);
    const actions = {} as Record<Clip, AnimationAction>;
    for (const c of clips) {
      const a = (actions[c.name as Clip] = mixer.clipAction(c));
      if (!["Idle", "Talk", "Walk"].includes(c.name)) {
        a.setLoop(LoopOnce, 1);
        a.clampWhenFinished = true;
      }
    }
    let current: AnimationAction | null = null;
    const play = (name: Clip, fade = 0.28) => {
      const next = actions[name];
      if (!next || next === current) {
        if (next && !next.isRunning()) next.reset().play();
        return;
      }
      next.reset().setEffectiveWeight(1).play();
      if (current) next.crossFadeFrom(current, fade, false);
      current = next;
    };
    play("Idle", 0);
    mixer.update(0);

    // ---------- state ----------
    // Clips run on engine time, which slows down with a slow GPU. What the
    // visitor waits for (cooldowns, reading time) runs on the real clock.
    let now = 0;
    const real = () => performance.now() / 1000;
    let acc = 0;
    let shown = false;
    let screen: { x: number; y: number } | null = null; // top of her head, viewport px
    let yaw = 0;
    let headYaw = 0;
    let headPitch = 0;
    let headTilt = 0;
    let act: Act | null = null;
    let actEnd = 0;
    let actLimit = 0; // on the real clock, so a slow machine still gets an ending
    let after: (() => void) | null = null;
    let talkEnd = 0;
    let clicks = 0;
    let lastClick = -99;
    let lastTry = 0;
    let queued = false;
    let hovering = false;
    let lastWave = -99;
    let nextBlink = 1.5;
    let pop = reduced ? 1 : 0;
    const w: Weights = { smile: 0, mouthOpen: 0, blink: 0, browUp: 0, browSad: 0, browAngry: 0 };
    const base = head.quaternion.clone();
    const turn = new Quaternion();
    const angles = new Euler(0, 0, 0, "YXZ");
    const v = new Vector3();
    const q = new Quaternion();
    const slots = MORPHS.map((k) => [k, face.morphTargetDictionary?.[k] ?? -1] as const);

    const locate = () => {
      const cam = kit.view?.camera;
      if (!cam || !kit.view) return null;
      head.getWorldPosition(v);
      v.y += 0.36 * TIRTA_SCALE * pop;
      v.project(cam);
      if (v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1.05) return null;
      return { x: ((v.x + 1) / 2) * kit.view.width, y: ((1 - v.y) / 2) * kit.view.height };
    };
    // the middle of her face, and how big it is right now
    const anchor = () => {
      const top = shown && !dead ? locate() : null;
      const cam = kit.view?.camera;
      if (!top || !cam || !kit.view) return null;
      const r = (0.27 * TIRTA_SCALE * kit.view.height) / (2 * v.setFromMatrixPosition(head.matrixWorld).distanceTo(cam.position) * Math.tan((cam.fov * Math.PI) / 360));
      return { x: top.x, y: top.y + r, r };
    };

    const start = (a: Act, then?: () => void) => {
      after?.(); // whoever waited for the last one is not left hanging
      after = then ?? null;
      act = a;
      const length = a.hold ?? actions[a.clip]?.getClip().duration ?? 2;
      actEnd = now + length;
      actLimit = real() + length * 1.6;
      if (!reduced) play(a.clip);
      if (a.text) {
        const ms = 1300 + a.text.length * 55;
        talkEnd = real() + Math.min(2.6, a.text.length * 0.055);
        cast.emit("say", { who: "tirta", text: a.text, ms, anchor });
      }
      kit.wake((length + 0.8) * 1000);
    };
    const click = () => {
      queued = false;
      clicks = real() - lastClick > CLICK_RESET ? 1 : clicks + 1;
      lastClick = real();
      start(CLICKS[(clicks - 1) % CLICKS.length]);
      cast.emit("tirta:click", clicks);
    };
    spot.onPick = () => {
      lastTry = real();
      if (lastTry - lastClick < CLICK_GAP) queued = true;
      else click();
      kit.wake(2000);
    };
    spot.onHover = (on) => {
      if (on === hovering) return;
      hovering = on;
      cast.emit("tirta:hover", on);
      if (on && !act && !reduced && real() - lastWave > WAVE_GAP) {
        lastWave = real();
        start({ clip: "Wave", face: "happy" });
      }
    };
    offs.push(
      cast.on("tirta:wave", () => {
        if (!shown) return;
        if (act && !reduced) {
          // busy with the visitor: that gesture is the answer
          const prev = after;
          after = () => (prev?.(), cast.emit("tirta:waved"));
          return;
        }
        lastWave = real();
        start({ clip: "Wave", face: "happy", hold: reduced ? 1 : undefined }, () => cast.emit("tirta:waved"));
      })
    );

    const show = (on: boolean) => {
      if (on === shown) return;
      shown = on;
      cast.emit("tirta:visible", on);
    };
    const settle = () => {
      act = null;
      const f = after;
      after = null;
      f?.();
    };
    onHide = () => {
      show(false);
      if (act) settle();
      queued = false;
      play("Idle", 0);
    };

    // Her first drawing costs shader variants, skin and shadow. One piece a frame, while she is still too small to see.
    const parts: SkinnedMesh[] = [];
    model.traverse((o) => (o as SkinnedMesh).isSkinnedMesh && parts.push(o as SkinnedMesh));
    const casters = parts.filter((m) => m.castShadow);
    parts.forEach((m) => (m.visible = m.castShadow = m.frustumCulled = false)); // drawn even when the camera looks past her
    if (pop < 1) model.scale.setScalar(TIRTA_SCALE * 0.001);
    const warm = [...parts.map((m) => () => (m.visible = true)), ...casters.map((m) => () => (m.castShadow = true)), () => parts.forEach((m) => (m.frustumCulled = true))];

    return (dt: number) => {
      if (warm.length) {
        if (warm.length > 1) kit.wake(400);
        return void warm.shift()!();
      }
      // hovered things float up a little; she keeps her feet on the grass
      me.position.y = spot.baseY - spot.group.position.y;
      blob.position.y = me.position.y + 0.008;
      acc += dt;
      if (acc < STEP - 0.004) return;
      const d = Math.min(acc, 0.1);
      acc = 0;

      screen = locate();
      // on the far side of the island she is behind the terraces or the warung
      spot.group.getWorldPosition(v);
      const cam = kit.view!.camera;
      const far = v.distanceTo(cam.position);
      spot.group.parent!.getWorldPosition(v);
      const back = far - v.distanceTo(cam.position) > 1.2 && spot.hover < 0.5;
      show(!!screen && !back && pop >= 1);
      if (!screen) {
        if (act) settle();
        return;
      }
      now += d;
      if (queued && real() - lastTry > 2) queued = false;
      if (queued && real() - lastClick >= CLICK_GAP) click();
      if (act && (now >= actEnd || real() > actLimit)) settle();

      // ---------- where she faces ----------
      spot.group.getWorldPosition(v);
      const toCam = Math.atan2(cam.position.x - v.x, cam.position.z - v.z);
      spot.group.getWorldQuaternion(q);
      const own = 2 * Math.atan2(q.y, q.w);
      const rel = wrap(toCam - own);
      const engaged = !!act || hovering || spot.hover > 0.5;
      const above = Math.atan2(cam.position.y - v.y - 1.1, Math.hypot(cam.position.x - v.x, cam.position.z - v.z));
      const p = kit.view!.pointer;
      const dx = p.on ? p.x - screen.x : 0;
      const dy = p.on ? p.y - screen.y : 0;
      const reach = Math.max(230, kit.view!.height * 0.32);
      const notice = p.on && !reduced && Math.hypot(dx, dy) < reach;
      const want = engaged ? rel : clamp(rel, -REST, REST) + (notice ? clamp(rel - clamp(rel, -REST, REST), -0.6, 0.6) + clamp(dx / 400, -0.3, 0.3) : 0);
      const gap = wrap(want - yaw);
      yaw = reduced ? want : yaw + clamp(gap * (1 - Math.exp(-(engaged ? 7 : 3) * d)), -6 * d, 6 * d);
      me.rotation.y = yaw;
      if (!act && !reduced) {
        // small steps while she turns a long way
        if (Math.abs(gap) > 0.7) play("Walk", 0.2);
        else if (Math.abs(gap) < 0.3 || current !== actions.Walk) play("Idle", 0.35);
      }

      // ---------- body, then head on top ----------
      head.quaternion.copy(base); // the mixer skips bones whose value did not change
      if (!reduced) mixer.update(d);
      base.copy(head.quaternion);
      const left = clamp(wrap(rel - yaw), -0.55, 0.55);
      headYaw = damp(headYaw, notice ? clamp(left + dx / 330, -0.7, 0.7) : left * 0.8, 7, d);
      headPitch = damp(headPitch, notice ? clamp(dy / 420 - above * 0.6, -0.4, 0.3) : -above * 0.6, 7, d);
      headTilt = damp(headTilt, act?.tilt ?? 0, 6, d);
      if (!reduced) head.quaternion.multiply(turn.setFromEuler(angles.set(headPitch, headYaw, headTilt)));

      // ---------- face ----------
      const mood = FACES[act ? act.face : hovering ? "happy" : "neutral"];
      const talking = real() < talkEnd;
      const open = clamp(0.45 + 0.42 * Math.sin(now * 17) + 0.25 * Math.sin(now * 7.3), 0, 1) * 0.85;
      const gape = act?.face === "shock" ? Math.max(0.5, open) : open;
      for (const k of MORPHS) {
        if (k === "blink") continue;
        let to = mood[k] ?? 0;
        if (talking && !reduced) to = k === "mouthOpen" ? gape : k === "smile" ? Math.min(to, 1 - open) : to;
        w[k] = damp(w[k], to, talking ? 26 : 13, d);
      }
      if (now > nextBlink + 0.18) nextBlink = now + 1.8 + Math.random() * 3.2;
      const b = (now - nextBlink) / 0.18;
      w.blink = b > 0 && b < 1 ? Math.sin(b * Math.PI) : 0;
      for (const [k, i] of slots) if (i >= 0) face.morphTargetInfluences![i] = w[k];

      if (pop < 1) pop = Math.min(1, pop + d / 0.45);
      const e = 1 - Math.pow(1 - pop, 3);
      model.scale.setScalar(TIRTA_SCALE * Math.max(0.001, e));
      blob.scale.setScalar(Math.max(0.001, e));
    };
  }

  return {
    update(dt) {
      if (pose) return pose(dt);
      if (asked) return;
      asked = true;
      // this frame is still being drawn; the island goes first
      setTimeout(() =>
        load().catch((e) => {
          pose = null;
          if (!dead) console.warn("Tirta did not load:", e);
        })
      );
    },
    hide: () => onHide(),
    dispose() {
      dead = true;
      onHide();
      offs.forEach((f) => f());
      me.traverse((o) => (o as SkinnedMesh).isSkinnedMesh && (o as SkinnedMesh).skeleton.dispose());
    },
  };
}

/** The island's toon ramp and ink line, on a body that bends. */
function dress(kit: Kit, spot: Spot, body: SkinnedMesh, face: SkinnedMesh) {
  const old = [body.material, face.material].flat();
  const mat = new MeshToonMaterial({ vertexColors: true, gradientMap: kit.ramp });
  body.material = face.material = mat;
  old.forEach((m) => m.dispose());
  body.castShadow = body.receiveShadow = kit.shadows;
  const { outline } = spot;
  // the two uniforms are the spot's own, so hover changes this line too
  const ink = new ShaderMaterial({
    uniforms: { ...outline.uniforms, k: { value: 0.6 / TIRTA_SCALE } },
    vertexShader: `
      uniform float thickness;
      uniform float k;
      attribute vec4 _hull; // one normal per corner, baked into the model
      #include <common>
      #include <skinning_pars_vertex>
      #include <fog_pars_vertex>
      void main() {
        vec3 objectNormal = _hull.xyz;
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        transformed += normalize(objectNormal) * thickness * k;
        vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        // sits a touch behind the skin, so there is no stray ink inside her silhouette
        vec4 deeper = projectionMatrix * (mvPosition - vec4(0.0, 0.0, 0.03, 0.0));
        gl_Position.z = deeper.z / deeper.w * gl_Position.w;
        #include <fog_vertex>
      }`,
    fragmentShader: outline.fragmentShader,
    side: BackSide,
    fog: true,
  });
  const hull = new SkinnedMesh(body.geometry, ink);
  hull.bind(body.skeleton, body.bindMatrix);
  body.parent!.add(hull);
  // One fixed ball that holds every pose, instead of no culling at all.
  for (const m of [body, face, hull]) {
    m.boundingSphere = new Sphere(new Vector3(0, 0.8, 0), 1.3);
    m.raycast = () => {};
  }
}

function softSpot(): Texture {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "#fff");
  g.addColorStop(0.35, "rgba(255,255,255,.85)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
}
