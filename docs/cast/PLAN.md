# Tirta and Logi on wyna.dev

Lead: Fable. Builders: Opus 5.6 Medium agents, one git worktree each. This file is the shared brief.
atar's request, condensed, is in `docs/cast/BRIEF.md`. Read both before you start.

## Direction
- Tirta belongs to the island. Logi belongs to the whole page.
- Logi is a small, expressive, slightly chaotic guide who knows he lives inside a website. Headings, screenshots
  and timelines are his floor. He reacts to how the visitor scrolls. He never blocks, never locks scroll, never
  makes anyone wait. The visitor is always in charge.
- Professional first. Recruiters must still read the work. Humor is occasional. No constant chaos.
- Keep the existing look: big type, editorial layout, band colors, the dock. No redesign.
- Lightweight is a hard requirement. Nothing of Logi or Tirta may load before the page is usable.

## Decisions already made
1. **Logi is a vector rig drawn at runtime on a small 2D canvas**, a faithful TypeScript port of the original
   Python drawing code (`tools/logi/src/logi.py`, `lib.py`). No sprite sheets, no videos, no second WebGL
   context. Zero artwork to download, any pose possible, sharp at any DPR. The "boil" (wobbly marker line that
   changes 8 times a second) is part of the identity and must be kept, with stable seeds so lines do not flicker
   randomly between frames.
2. Body drawing runs at 12 fps (holds) while position moves at display rate with CSS transforms.
3. The Python source stays the reference. New pose abilities (bent knees, lean, squash, side run, props) are
   added to the Python file too, so reference sheets can be rendered and compared.
4. Logi sits in one `position: fixed` layer, `pointer-events: none`, above page content and below the dock,
   the sheet, the motion editor and the loader. Only his body is a small hit target.
5. Everything about Logi is one lazy chunk, loaded after the page is ready and idle. Sound is opt in.
6. Tirta is the supplied `tirta.glb`, loaded by the existing engine into the existing scene, only when the 3D
   island runs. No second renderer, no iframe.
7. The page, the island and both characters talk through `lib/cast.ts` (a tiny typed event bus).
8. Seams between Logi modules are in `components/logi/contract.ts`.

## Ownership (do not edit files you do not own; ask the lead through your final report)
| Area | Files |
|---|---|
| Rig | `components/logi/rig/**`, `components/logi/actor.ts`, `tools/logi/**`, `app/logi-lab/**` |
| Clips | `components/logi/clips/**` |
| Controller | `components/logi/ctl/**`, `components/logi/Logi.tsx`, `components/logi/dialogue.ts`, `components/Site.tsx`, `components/Bands.tsx`, `components/Dock.tsx`, `components/Timeline.tsx`, `components/Sheet.tsx`, `components/ThemeToggle.tsx`, `app/globals.css`, `app/layout.tsx` |
| Tirta | `components/world/**`, `data/world.ts`, `public/models/**`, `lib/gl.ts` |
| Audio | `components/logi/audio/**`, `public/logi/sfx/**`, `app/logi-lab/sfx/**` |
`lib/cast.ts` and `components/logi/contract.ts` belong to the lead. If you need a change there, make it, keep it
additive, and say so in your report.

## Budgets
- Logi JS (rig + clips + controller), lazy chunk: under 40 KB gzip. Report the real number.
- Logi artwork: 0 KB (vector). A hand font subset for bubbles, lazy: under 20 KB.
- Sound: under 300 KB in total, fetched only after the visitor turns sound on.
- Tirta: GLB as small as it can be without visible loss (target under 600 KB), fetched only when 3D runs.
- No new npm runtime dependency without a measured reason. three 0.170 is already there.
- Baseline before this work (local static build, Lighthouse): mobile 93/100/100/100, LCP 3.2 s, TBT 50 ms,
  CLS 0, 491 KiB. Desktop 100/97/100/100. Do not make these worse.

## House rules
- Static export, Next 14, React 18. `npm run build` writes `out/`. For fast work use `npx next dev -p <your port>`.
- The 3D needs a GPU. In this container use Playwright with
  `args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']`
  and open the page with `?qa` (full quality, exposes `window.__j.screenOf(id)`). The 3D engine starts on the
  first pointer move when there is no real GPU: move the mouse after load. Use real clicks and taps.
- Look at what you built. Take screenshots, read them, fix what looks wrong. Never claim something works from
  reading code alone. Never invent a measurement.
- Site copy and dialogue: simple English, no em dashes, no "X: Y" colon phrasing, must not sound AI written.
- Commit on your own branch as `Winayagatar Arya <102875965+ryuken25@users.noreply.github.com>`. Do not push.
  Do not deploy. Do not touch production.
- `prefers-reduced-motion` and the no JS / no WebGL paths must keep working.
- `/mnt/project-files/` is a network mount. Do not search it whole.

## Logi, who he is (locked)
Messy black hair with uneven spiky fringe, a curled cowlick on top, sharp blue grey anime eyes, half rim glasses,
peach skin, visible neck, blue grey short sleeve V neck, dark trousers, thick black marker outline. Colors are in
`tools/logi/src/README.md`. Sheets: `/home/user/assets/chars/logi_character/png/SHEET_*.png`.

## The 30 animations (ids are fixed, the lab lists them by these ids)
a01 hero drop, a02 adjust glasses, a03 friendly wave, a04 introduction (points at the name), a05 letter balance,
a06 look down, a07 cautious step, a08 running start, a09 hero to Menaut jump, a10 Menaut landing,
a11 invitation presentation, a12 envelope throw, a13 project pointing (left and right), a14 edge slip,
a15 panic freefall, a16 accidental Kaigo landing, a17 study mode, a18 kanji confusion, a19 realization,
a20 Warkop hunger, a21 food tasting, a22 Kodemeja QR scan, a23 order confirmation, a24 cinematic director,
a25 camera operator, a26 timeline ride, a27 recognize himself, a28 exhausted rest, a29 contact presentation,
a30 return to island.
Extras (x01..): sleep, wake, run backward, brake, hang from edge, pull up, climb, look at cursor, peek from behind
a screenshot, duck, flashlight (night), cover eyes then sunglasses (day), wave to Tirta, react to Ben, embarrassed,
celebrate, "PLEASE." sign, dizzy.
Each one needs real acting: anticipation, key poses, timing, follow through, a readable silhouette. A standing
drawing sliding along a curve is not a jump.

## Clip ids (fixed names, the controller calls these)
Clip format and pose type are defined by the Rig owner in `components/logi/rig/types.ts`.
- Movement (Rig owner writes these first, they set the quality bar): `idle`, `walk`, `run`, `runBack`, `brake`,
  `turn`, `anticipate`, `air` (rise, apex, fall chosen from vertical speed), `land` (power 0 soft .. 1 heavy),
  `recover`, `slip`, `panic` (freefall), `splat` (flat on the floor, holds), `getUp`, `climb`, `hang`, `pullUp`,
  `sit`, `sleep`, `wake`, `poofOut`, `poofIn` (fast travel), `ride` (balancing on the moving playhead), `dizzy`.
- Acting (Clips owners): `glasses`, `wave`, `intro`, `balance`, `lookDown`, `cautious`, `runUp`, `envelope`,
  `throw`, `pointL`, `pointR`, `planned` (dusts himself off after the splat), `study`, `kanji`, `eureka`,
  `hungry`, `eat`, `scan`, `ordered`, `clapper`, `cameraOp`, `thatsMe`, `rest`, `present`, `returnGrab`,
  `returnArrive`, `flashlight`, `coverEyes`, `shades`, `waveTirta`, `benReact`, `embarrassed`, `celebrate`,
  `please`, `peek`, `duck`, `tapped` (reaction to a tap on Logi), `shrug`.
- The 30 numbered animations are chains of these, e.g. a01 = `air` + `land` + `recover`, a16 = `panic` + `splat`
  + `getUp` + `planned`. The lab plays both single clips and the 30 chains.

## Sound ids (fixed names)
`step`, `stepRun`, `prep`, `whoosh`, `whistle`, `panic`, `landSoft`, `landHeavy`, `skid`, `glasses`, `paper`,
`envelope`, `notebook`, `pencil`, `chime`, `growl`, `shutter`, `clapper`, `scan`, `ordered`, `celebrate`,
`confused`, `sigh`, `snore`, `wake`, `fly`, `pop`, `poof`, and voice `voxHup`, `voxEh`, `voxWah`, `voxWhoa`,
`voxOof`, `voxHmm`, `voxAha`, `voxYosh`.

## Ports and scratch
rig 4310, ctl 4320, tirta 4330, sfx 4340. Scratch in `/tmp/<your name>/`. Screenshot helpers you may copy:
`/home/user/wt/w.js` (scroll to a section and click a 3D object) and `/home/user/wt/g.py` (contact sheet).
The machine has few cores: run one dev server or one build at a time, stop servers you started when you finish.
