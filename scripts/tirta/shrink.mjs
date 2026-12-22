// Builds public/models/tirta.glb from the supplied character. See public/models/README.md.
import { NodeIO, Document } from "@gltf-transform/core";
import { KHRONOS_EXTENSIONS, EXTMeshoptCompression } from "@gltf-transform/extensions";
import { prune, dedup, weld, reorder, resample, quantize, simplify, compactPrimitive } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";

const [, , input, output] = process.argv;
const io = new NodeIO().registerExtensions([...KHRONOS_EXTENSIONS, EXTMeshoptCompression]);
await MeshoptEncoder.ready;
io.registerDependencies({ "meshopt.encoder": MeshoptEncoder });
const doc = await io.read(input);
const root = doc.getRoot();
const buffer = root.listBuffers()[0];
const step = async (name, ...t) => {
  if (t.length) await doc.transform(...t);
  const n = (await io.writeBinary(doc)).byteLength;
  let v = 0, tri = 0;
  for (const m of root.listMeshes()) for (const p of m.listPrimitives()) { v += p.getAttribute("POSITION").getCount(); tri += p.getIndices().getCount() / 3; }
  console.log(name.padEnd(26), (n / 1024).toFixed(1).padStart(7), "KB", v, "verts", tri, "tris");
};
await step("source");

// The island has its own toon ramp: no textures, so no UVs. Skin normals of the
// face morphs do not show on features this small.
for (const m of root.listMaterials()) m.setNormalTexture(null);
for (const mesh of root.listMeshes())
  for (const p of mesh.listPrimitives()) {
    p.setAttribute("TEXCOORD_0", null);
    for (const t of p.listTargets()) t.setAttribute("NORMAL", null);
  }
await step("no uv, map, morph normals", prune({ keepAttributes: true }), dedup(), weld());

// Nose, ears, hairclip and cheeks move to the face mesh: the body mesh is then
// exactly what gets an ink outline, and small features stay clean.
const body = root.listMeshes().find((m) => m.getName() === "Badan");
const face = root.listMeshes().find((m) => m.getName() === "Wajah");
const names = face.getExtras().targetNames;
for (const p of body.listPrimitives()) {
  const pos = p.getAttribute("POSITION");
  const index = p.getIndices().getArray();
  const n = pos.getCount();
  const up = Array.from({ length: n }, (_, i) => i);
  const find = (i) => {
    while (up[i] !== i) i = up[i] = up[up[i]];
    return i;
  };
  const same = new Map();
  const v = [];
  for (let i = 0; i < n; i++) {
    const k = pos.getElement(i, v).map((x) => x.toFixed(4)).join();
    if (same.has(k)) up[find(i)] = find(same.get(k));
    else same.set(k, i);
  }
  for (let i = 0; i < index.length; i += 3) for (const k of [1, 2]) up[find(index[i])] = find(index[i + k]);
  const box = new Map();
  for (let i = 0; i < n; i++) {
    pos.getElement(i, v);
    const r = box.get(find(i)) ?? [9, 9, 9, -9, -9, -9];
    for (let k = 0; k < 3; k++) (r[k] = Math.min(r[k], v[k])), (r[k + 3] = Math.max(r[k + 3], v[k]));
    box.set(find(i), r);
  }
  const small = (i) => {
    const r = box.get(find(i));
    return Math.max(r[3] - r[0], r[4] - r[1], r[5] - r[2]) < 0.1;
  };
  const keep = [];
  const move = [];
  for (let i = 0; i < index.length; i += 3) (small(index[i]) ? move : keep).push(index[i], index[i + 1], index[i + 2]);
  if (!move.length) continue;
  const q = p.clone();
  q.setIndices(doc.createAccessor().setType("SCALAR").setArray(new Uint16Array(move)).setBuffer(buffer));
  for (const m of names) q.addTarget(doc.createPrimitiveTarget(m).setAttribute("POSITION", doc.createAccessor().setType("VEC3").setArray(new Float32Array(n * 3)).setBuffer(buffer)));
  compactPrimitive(q);
  face.addPrimitive(q);
  if (keep.length) {
    p.setIndices(doc.createAccessor().setType("SCALAR").setArray(new Uint16Array(keep)).setBuffer(buffer));
    compactPrimitive(p);
  } else body.removePrimitive(p);
}

// Round parts are far denser than they need to be at the size she is shown.
await MeshoptSimplifier.ready;
await step("simplify", simplify({ simplifier: MeshoptSimplifier, ratio: 0, error: +(process.env.ERR ?? 0.001), lockBorder: false }));

// One colour per vertex instead of one material per colour: 14 draw calls become 2.
const mat = doc.createMaterial("Tirta").setRoughnessFactor(0.65).setMetallicFactor(0);
for (const mesh of root.listMeshes())
  for (const p of mesh.listPrimitives()) {
    const c = p.getMaterial().getBaseColorFactor();
    const n = p.getAttribute("POSITION").getCount();
    const a = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) a[i * 4 + k] = Math.round(c[k] * 255);
    p.setAttribute("COLOR_0", doc.createAccessor().setType("VEC4").setArray(a).setNormalized(true).setBuffer(buffer));
    p.setMaterial(mat);
  }
for (const mesh of root.listMeshes()) {
  const prims = mesh.listPrimitives();
  const count = prims.reduce((n, p) => n + p.getAttribute("POSITION").getCount(), 0);
  const cat = (get, Type, type) => {
    const size = { VEC3: 3, VEC4: 4 }[type];
    const out = new Type(count * size);
    let at = 0;
    let norm = false;
    for (const p of prims) {
      const acc = get(p);
      out.set(acc.getArray(), at);
      norm = acc.getNormalized();
      at += acc.getArray().length;
    }
    return doc.createAccessor().setType(type).setArray(out).setNormalized(norm).setBuffer(buffer);
  };
  const one = doc.createPrimitive().setMaterial(mat);
  for (const [k, T, type] of [["POSITION", Float32Array, "VEC3"], ["NORMAL", Float32Array, "VEC3"], ["JOINTS_0", Uint8Array, "VEC4"], ["WEIGHTS_0", Float32Array, "VEC4"], ["COLOR_0", Uint8Array, "VEC4"]])
    one.setAttribute(k, cat((p) => p.getAttribute(k), T, type));
  const idx = [];
  let base = 0;
  for (const p of prims) {
    for (const i of p.getIndices().getArray()) idx.push(i + base);
    base += p.getAttribute("POSITION").getCount();
  }
  one.setIndices(doc.createAccessor().setType("SCALAR").setArray(new Uint16Array(idx)).setBuffer(buffer));
  if (mesh === face) names.forEach((n, t) => one.addTarget(doc.createPrimitiveTarget(n).setAttribute("POSITION", cat((p) => p.listTargets()[t].getAttribute("POSITION"), Float32Array, "VEC3"))));
  prims.forEach((p) => p.dispose());
  mesh.addPrimitive(one);
}
await step("one material", prune({ keepAttributes: true }));

for (const m of root.listMeshes()) for (const p of m.listPrimitives()) for (const t of p.listTargets()) t.getAttribute("POSITION").setSparse(false);

// The outline pushes the skin outward, so it needs one normal per corner, not
// one per side, or the line tears at every hard edge.
const hull = (() => {
  const p = body.listPrimitives()[0];
  const pos = p.getAttribute("POSITION");
  const index = p.getIndices().getArray();
  const key = (i) => pos.getElement(i, []).map((x) => x.toFixed(4)).join();
  const sum = new Map();
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => pos.getElement(index[i + k], []));
    const sub = (u, w) => u.map((x, k) => x - w[k]);
    const unit = (u) => u.map((x) => x / (Math.hypot(...u) || 1));
    const [e, f] = [sub(b, a), sub(c, a)];
    const nrm = unit([e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]);
    [[a, b, c], [b, c, a], [c, a, b]].forEach(([o, u, w], k) => {
      const [m, n] = [unit(sub(u, o)), unit(sub(w, o))];
      const angle = Math.acos(Math.max(-1, Math.min(1, m[0] * n[0] + m[1] * n[1] + m[2] * n[2])));
      const id = key(index[i + k]);
      const s = sum.get(id) ?? [0, 0, 0];
      nrm.forEach((x, j) => (s[j] += x * angle));
      sum.set(id, s);
    });
  }
  const out = new Int8Array(pos.getCount() * 4);
  for (let i = 0; i < pos.getCount(); i++) {
    const s = sum.get(key(i)) ?? [0, 1, 0];
    const l = Math.hypot(...s) || 1;
    s.forEach((x, j) => (out[i * 4 + j] = Math.round((x / l) * 127)));
  }
  return doc.createAccessor().setType("VEC4").setArray(out).setNormalized(true).setBuffer(buffer);
})();
body.listPrimitives()[0].setAttribute("_HULL", hull);

// Bones never scale, and only the hips travel.
for (const a of root.listAnimations())
  for (const ch of a.listChannels()) {
    const path = ch.getTargetPath();
    const arr = ch.getSampler().getOutput().getArray();
    const still = arr.every((v, i) => Math.abs(v - arr[i % (path === "rotation" ? 4 : 3)]) < 1e-4);
    const node = ch.getTargetNode();
    const rest = path === "scale" ? node.getScale() : path === "translation" ? node.getTranslation() : node.getRotation();
    const isRest = still && rest.every((v, i) => Math.abs(v - arr[i]) < 1e-4);
    if (isRest && path !== "rotation") { ch.getSampler().dispose(); ch.dispose(); }
    else if (still && path === "translation") console.log("still but not rest", a.getName(), node.getName());
  }
await step("still tracks", resample({ tolerance: 2e-4 }), prune({ keepAttributes: true }));
await step("quantize", quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeWeight: 8, quantizationVolume: "scene" }));
// rotations as int16
for (const a of root.listAnimations())
  for (const s of a.listSamplers()) {
    const o = s.getOutput();
    if (o.getType() !== "VEC4" || o.getNormalized()) continue;
    o.setArray(Int16Array.from(o.getArray(), (v) => Math.round(Math.max(-1, Math.min(1, v)) * 32767))).setNormalized(true);
  }
await step("int16 turns", dedup(), prune({ keepAttributes: true }));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await step("meshopt", reorder({ encoder: MeshoptEncoder, target: "size" }));
await io.write(output, doc);
