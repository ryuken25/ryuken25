#!/usr/bin/env python3
"""Reference sheets from the Python source.

    python3 tools/logi/render_poses.py poses.json out/          a contact sheet of the clips' poses
    python3 tools/logi/render_poses.py --refs out/              the 13 poses, 6 views and 12 expressions of the
                                                                original sheets, plus every prop
"""
import json, os, sys
import numpy as np
import skia

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "src"))
from lib import set_time, col, INK, PAPER, text  # noqa: E402
from logi import logi, logi_pose, GROUND  # noqa: E402


def surface(w, h, bg=PAPER):
    a = np.zeros((h, w, 4), np.uint8)
    c = skia.Surface(a, colorType=skia.kRGBA_8888_ColorType).getCanvas()
    c.clear(col(bg))
    return a, c


def save(a, path):
    from PIL import Image
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    Image.fromarray(a[..., :3]).save(path)
    print(path)


def contact(items, out):
    """one row per clip: the key pose first (marked), then the drawings in order"""
    rows = {}
    for it in items:
        rows.setdefault(it["clip"], []).append(it)
    cw, ch, s, left = 270, 270, 0.36, 170
    a, c = surface(left + cw * max(map(len, rows.values())), ch * len(rows) + 20)
    for j, (name, its) in enumerate(rows.items()):
        y = ch * (j + 1) - 26
        c.drawLine(left, y, 9999, y, skia.Paint(Color=col("#78aadc", 0.6), StrokeWidth=2))
        text(c, name, 14, y - 90, 30, INK, "hand", "left")
        for i, it in enumerate(its):
            x = left + cw * (i + 0.5)
            if it.get("key"):
                c.drawRect(skia.Rect.MakeLTRB(x - cw / 2 + 6, y - ch + 34, x + cw / 2 - 6, y + 20), skia.Paint(Color=col("#ffd52a", 0.28)))
            c.save(); c.clipRect(skia.Rect.MakeLTRB(x - cw / 2, y - ch, x + cw / 2, y + 26))
            logi_pose(c, x, y, s, it["pose"])
            c.restore()
            text(c, str(it["frame"]), x, y + 14, 18, col("#e2453b"), "hand")
    save(a, os.path.join(out, "CONTACT_clips.png"))


POSE = [("berdiri", {}), ("dadah", dict(eyes="happy", mouth="grin", armR=(-50, -100))), ("nunjuk_kiri", dict(look=(-1, 0), armL=(175, 170))),
        ("nunjuk_kanan", dict(look=(1, 0), armR=(5, 10))), ("nunjuk_atas", dict(look=(0.4, -1), mouth="o", armR=(-60, -85))),
        ("kaget_tangan_ke_atas", dict(eyes="wide", mouth="open", brow=-6, sweat=True, armL=(200, 240), armR=(-20, -60))),
        ("garuk_kepala", dict(look=(-1, -0.5), mouth="wavy", brow=-3, armR=(-40, -125))),
        ("lap_keringat_lega", dict(eyes="closed", blush=True, sweat=True, armR=(-60, -150))),
        ("tangan_di_pinggang", dict(mouth="grin", brow=3, armL=(130, 20), armR=(50, 160))),
        ("semangat", dict(eyes="happy", mouth="grin", armL=(200, 250), armR=(-20, -70), legL=105, legR=75)),
        ("duduk", dict(legs="sit")), ("jalan_samping_kanan", dict(view="side", armR=(70, 80), armL=(110, 100))),
        ("terbang", dict(rot=80, eyes="wide", mouth="open", brow=-6, armL=(-120, -105), armR=(-60, -75), sweat=True, legL=100, legR=80)),
        ("depan", {}), ("tiga_perempat_kanan", dict(view="threequarter")), ("samping_kanan", dict(view="side")), ("belakang", dict(view="back")),
        ("samping_kiri", dict(view="side", facing="left")), ("tiga_perempat_kiri", dict(view="threequarter", facing="left"))]
EXPR = [("netral", {}), ("senyum", dict(look=(0.3, 0))), ("senang", dict(eyes="happy", mouth="grin", blush=True)),
        ("kaget", dict(eyes="wide", mouth="open", brow=-6, sweat=True)), ("bingung", dict(look=(-1, -0.6), mouth="wavy", brow=-4, head_tilt=-8)),
        ("mikir", dict(eyes="squint", look=(1, -1), mouth="flat", brow=2)), ("serius", dict(eyes="squint", mouth="flat", brow=5)),
        ("lega", dict(eyes="closed", blush=True)), ("ngomong", dict(mouth="o")), ("sedih", dict(look=(0, 1), mouth="frown", brow=-6)),
        ("pusing", dict(eyes="spiral", mouth="wavy", sweat=True)), ("panik", dict(eyes="wide", mouth="wavy", brow=-7, sweat=True))]


def refs(out):
    """600 x 700 with the head at 300, 220 (poses) and 480 x 520, head at 240, 290, twice the size (faces). The lab
    draws the same layout. `terbang` turns about its head at 380, 350"""
    set_time(1.0)
    for sub, W, H, s, hx, hy, items in (("pose", 600, 700, 1, 300, 220, POSE), ("expr", 480, 520, 2, 240, 290, EXPR)):
        for name, kw in items:
            a, c = surface(W, H, "#ffffff")
            kw = dict(kw); rot = kw.pop("rot", 0)
            logi(c, *((380, 350) if rot else (hx, hy)), s, rot=rot, body=sub == "pose", blink=False, **kw)
            save(a, os.path.join(out, f"{sub}_{name}.png"))


if __name__ == "__main__":
    set_time(1.0)
    if sys.argv[1] == "--refs":
        refs(sys.argv[2])
    else:
        contact(json.load(open(sys.argv[1])), sys.argv[2])
