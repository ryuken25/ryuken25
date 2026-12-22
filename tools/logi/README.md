# Logi, the drawing source

The Python code in `src/` is the original character (skia). The website draws him with a TypeScript port in
`components/logi/rig/`. Both sides know the same poses and the same props, so a sheet can always be rendered here
and compared.

    pip install skia-python numpy pillow

    # every clip: its key pose and evenly spaced drawings, on one contact sheet
    node tools/logi/dump_poses.mjs /tmp/poses.json
    python3 tools/logi/render_poses.py /tmp/poses.json /tmp/out        # writes CONTACT_clips.png

    # eight drawings of some clips only
    node tools/logi/dump_poses.mjs /tmp/poses.json 8 walk run

    # the 13 poses, 6 views and 12 expressions of the original sheets (what the lab compares with, in ref/)
    python3 tools/logi/render_poses.py --refs /tmp/refs

`src/export_logi.py` still writes the original sheets, and old calls to `logi()` draw exactly what they drew before.

## Where things are

| TypeScript | Python |
|---|---|
| `rig/ink.ts` marker line, fills, limbs | `src/lib.py` |
| `rig/draw.ts` the body, four views | `src/logi.py` |
| `rig/props.ts` things he holds | `src/props.py` |
| `rig/types.ts` `Pose` | `DEFAULT` in `src/logi.py`, `logi_pose()` |

Change a number on one side, change it on the other, then look at "Compare with the Python drawing" in `/logi-lab`.

## Parameters

`logi_pose(canvas, x, y, s, pose, facing)` takes a TypeScript pose as it is (JSON), with x, y on the floor.
The old `logi(canvas, x, y, s, ...)` takes the middle of the head and snake case names.

| Pose (TypeScript) | Python `logi()` | Notes |
|---|---|---|
| `view`, `eyes`, `mouth`, `look`, `brow`, `sweat`, `blush`, `turn` | same | |
| `armL`, `armR` | same | (upper arm, forearm) degrees, 0 forward, 90 down |
| `headTilt`, `mouthOpen`, `glassesTilt`, `glassesOff` | `head_tilt`, `mouth_open`, `glasses_tilt`, `glasses_off` | |
| `headTurn`, `nod`, `hair`, `cowlick`, `shrug` | `head_turn`, `nod`, `hair`, `cowlick`, `shrug` | new |
| `legL`, `legR` | same, with `legs_two=True` | new as (thigh, shin). A single number keeps the old straight leg |
| `ikL`, `ikR`, `footL`, `footR`, `toeL`, `toeR` | same | new, planted feet |
| `hip`, `lean` | same | new |
| `x`, `y`, `rot`, `pivot`, `squash`, `flip`, `hidden` | only in `logi_pose()` | whole body |
| `props` | `things` | a list of dicts with the same keys. The old `props` callback still works |
| `blink` | becomes `eyes="closed"` | the old `blink=True` means "blink by the clock" |

Side view: L is the far arm and leg, R the near one. In the old `logi()` call the side view swaps in its own
relaxed arms when you leave them at the default; `logi_pose()` never does that.

The wobble uses skia's own random numbers. skia mixes the path length into the seed, which makes a moving limb
flicker, so the site leaves the length out. The lab's comparison and `exact: true` put it back.
