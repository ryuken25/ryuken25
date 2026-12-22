# tirta.glb

Tirta (Emang Sengaja), used by `components/world/tirta.ts`. Made from the original 1.6 MB `tirta.glb` with
`scripts/tirta/shrink.mjs`. The tools are only needed to rebuild it, so they are not in `package.json`.

```sh
mkdir /tmp/shrink && cd /tmp/shrink && npm init -y
npm i @gltf-transform/core@4 @gltf-transform/functions@4 @gltf-transform/extensions@4 meshoptimizer
cp <repo>/scripts/tirta/shrink.mjs .
node shrink.mjs <original>/tirta.glb <repo>/public/models/tirta.glb
```

Size after the steps, in KB:
source 1618, without UVs, clay normal map and morph normals 1070, simplified (error 0.001), joined into two
meshes with vertex colours, still bone tracks dropped and quantized 676, meshopt compression 192.
All 8 clips, 6 face morphs and 16 joints are kept.

`_HULL` is a baked normal per corner, used only by the ink outline.
The file needs `MeshoptDecoder` (6 KB gzip, ships with three).
