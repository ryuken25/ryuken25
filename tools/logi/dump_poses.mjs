// Runs the TypeScript clips in Node and writes their poses as JSON for render_poses.py.
//   node tools/logi/dump_poses.mjs /tmp/rig/poses.json            key pose + evenly spaced drawings of every clip
//   node tools/logi/dump_poses.mjs /tmp/rig/poses.json 8 walk run  8 drawings of these clips only
// Uses the TypeScript that is already in node_modules; no other tools.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const ts = createRequire(root + "/package.json")("typescript");
const [out = "poses.json", n = "6", ...only] = process.argv.slice(2);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "logi-"));
fs.writeFileSync(tmp + "/package.json", '{"type":"module"}');
const src = root + "/components/logi";
for (const dir of ["rig", "clips"]) {
  if (!fs.existsSync(`${src}/${dir}`)) continue;
  fs.mkdirSync(`${tmp}/${dir}`);
  for (const f of fs.readdirSync(`${src}/${dir}`).filter((f) => f.endsWith(".ts"))) {
    const js = ts.transpileModule(fs.readFileSync(`${src}/${dir}/${f}`, "utf8"), { compilerOptions: { target: "ES2020", module: "ESNext" } }).outputText;
    fs.writeFileSync(
      `${tmp}/${dir}/${f.replace(/ts$/, "js")}`,
      js.replace(/(from|import) "(\.[^"]*)"/g, (m, k, p) => `${k} "${p}${fs.existsSync(path.resolve(src, dir, p) + ".ts") ? ".js" : "/index.js"}"`),
    );
  }
}
const { clips, newPose, rest } = await import(pathToFileURL(tmp + "/rig/index.js"));
if (fs.existsSync(tmp + "/clips/index.js")) await import(pathToFileURL(tmp + "/clips/index.js"));
const MOTION = { air: { vx: 0.6, vy: 0 }, climb: { vx: 0, vy: -0.8 }, panic: { vx: 0, vy: 3 }, walk: { vx: 0.6, vy: 0 }, run: { vx: 1.7, vy: 0 } };
const list = [];
for (const id of only.length ? only : Object.keys(clips)) {
  const c = clips[id], frames = [];
  for (let i = 0; i < +n; i++) frames.push(Math.round((c.dur * i) / (c.loop ? +n : +n - 1)));
  if (!only.length) frames.unshift(c.key ?? 0);
  frames.forEach((f, i) => {
    const m = MOTION[id] ?? { vx: 0, vy: 0 };
    const vy = id === "air" ? [-1.5, -1.5, -0.8, 0, 0.8, 1.5, 2.5][i % 7] : m.vy;
    const pose = rest(newPose(c.view), c.view);
    c.pose(pose, { f, p: f / c.dur, vx: m.vx, vy, grounded: id !== "air", facing: 1, power: 1 });
    list.push({ clip: id, frame: f, key: !only.length && i === 0, pose: structuredClone(pose) });
  });
}
fs.writeFileSync(out, JSON.stringify(list));
fs.rmSync(tmp, { recursive: true });
console.log(`${list.length} poses of ${new Set(list.map((l) => l.clip)).size} clips -> ${out}`);
