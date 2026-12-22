#!/usr/bin/env python3
"""
Render Logi sprites with the ORIGINAL generator (logi.py) so the video character is identical to the model sheet.

    python3 character/render_sprites.py out/logi_poses.json

Input: JSON list of {"hash": str, "p": {...logi kwargs..., "t": boil_time}}
Output: public/logi/<hash>.png  (transparent, 640x700 Logi-units * R, head centre at (320, 250))
"""
import json, os, sys
import numpy as np
import skia
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from lib import set_time  # noqa: E402
from logi import logi  # noqa: E402

R = 1.5            # render resolution multiplier
CW, CH = 640, 700  # canvas in Logi units
HX, HY = 320, 250  # head centre inside the canvas

OUT = os.path.join(os.path.dirname(HERE), "public", "logi")


def render(p):
    p = dict(p)
    t = p.pop("t", 0.0)
    for k in ("armL", "armR", "look", "glasses_off"):
        if k in p and isinstance(p[k], list):
            p[k] = tuple(p[k])
    arr = np.zeros((int(CH * R), int(CW * R), 4), np.uint8)
    c = skia.Surface(arr, colorType=skia.kRGBA_8888_ColorType).getCanvas()  # eksplisit: default di Windows = BGRA
    set_time(t)
    c.scale(R, R)
    logi(c, HX, HY, 1.0, **p)
    return Image.fromarray(arr, "RGBA")


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    items = json.load(open(sys.argv[1]))
    done = 0
    for it in items:
        dst = os.path.join(OUT, f"{it['hash']}.png")
        if os.path.exists(dst):
            continue
        render(it["p"]).save(dst, optimize=False, compress_level=3)
        done += 1
    print(f"rendered {done} new sprites ({len(items)} unique poses) -> {OUT}")
