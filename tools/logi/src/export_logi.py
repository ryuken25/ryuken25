"""Generate every Logi PNG (transparent) + character sheets.

Jalankan:  python export_logi.py
Hasil masuk ke folder png/
"""
import os
import numpy as np
import skia
from PIL import Image
from lib import *
from logi import logi

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "png")
CW, CH = 1400, 1800


def render_transparent(draw, pad=28):
    arr = np.zeros((CH, CW, 4), np.uint8)
    surf = skia.Surface(arr)
    c = surf.getCanvas()
    c.clear(skia.ColorTRANSPARENT)
    draw(c)
    a = arr[..., 3].astype(np.float32)
    rgb = arr[..., :3].astype(np.float32)
    nz = a > 0
    rgb[nz] = np.clip(rgb[nz] * 255.0 / a[nz, None], 0, 255)  # un-premultiply
    img = np.dstack([rgb.astype(np.uint8), arr[..., 3]])
    ys, xs = np.where(arr[..., 3] > 8)
    y0, y1 = max(0, ys.min() - pad), min(CH, ys.max() + pad)
    x0, x1 = max(0, xs.min() - pad), min(CW, xs.max() + pad)
    return Image.fromarray(img[y0:y1, x0:x1], "RGBA")


def save(img, sub, name):
    d = os.path.join(OUT, sub)
    os.makedirs(d, exist_ok=True)
    p = os.path.join(d, name + ".png")
    img.save(p)
    return p


set_time(1.0)  # eyes open (no blink frame)

# ------------------------------------------------------------------ turnaround (full body)
TURN = [
    ("01_depan", dict(view="front")),
    ("02_tiga_perempat_kanan", dict(view="threequarter", facing="right")),
    ("03_samping_kanan", dict(view="side", facing="right")),
    ("04_belakang", dict(view="back")),
    ("05_samping_kiri", dict(view="side", facing="left")),
    ("06_tiga_perempat_kiri", dict(view="threequarter", facing="left")),
]
turn_imgs = []
for name, kw in TURN:
    img = render_transparent(lambda c, kw=kw: logi(c, CW / 2, 420, 2.0, **kw))
    save(img, "1_turnaround", name)
    turn_imgs.append((name, img))

# ------------------------------------------------------------------ head turnaround
for name, kw in TURN:
    img = render_transparent(lambda c, kw=kw: logi(c, CW / 2, CH / 2, 3.0, body=False, **kw))
    save(img, "2_kepala_turnaround", name)

# ------------------------------------------------------------------ expressions (head, front)
EXPR = [
    ("netral", dict()),
    ("senyum", dict(mouth="smile", look=(0.3, 0))),
    ("senang", dict(eyes="happy", mouth="grin", blush=True)),
    ("kaget", dict(eyes="wide", mouth="open", brow=-6, sweat=True)),
    ("bingung", dict(eyes="normal", look=(-1, -0.6), mouth="wavy", brow=-4, head_tilt=-8)),
    ("mikir", dict(eyes="squint", look=(1, -1), mouth="flat", brow=2)),
    ("serius", dict(eyes="squint", mouth="flat", brow=5)),
    ("lega", dict(eyes="closed", mouth="smile", blush=True)),
    ("ngomong", dict(mouth="o", look=(0, 0))),
    ("sedih", dict(eyes="normal", look=(0, 1), mouth="frown", brow=-6)),
    ("pusing", dict(eyes="spiral", mouth="wavy", sweat=True)),
    ("panik", dict(eyes="wide", mouth="wavy", brow=-7, sweat=True)),
]
expr_imgs = []
for name, kw in EXPR:
    img = render_transparent(lambda c, kw=kw: logi(c, CW / 2, CH / 2, 3.0, body=False, blink=False, **kw))
    save(img, "3_ekspresi", name)
    expr_imgs.append((name, img))

# ------------------------------------------------------------------ poses (full body)
POSE = [
    ("berdiri", dict()),
    ("dadah", dict(eyes="happy", mouth="grin", armR=(-50, -100))),
    ("nunjuk_kiri", dict(eyes="normal", look=(-1, 0), mouth="smile", armL=(175, 170))),
    ("nunjuk_kanan", dict(eyes="normal", look=(1, 0), mouth="smile", armR=(5, 10))),
    ("nunjuk_atas", dict(eyes="normal", look=(0.4, -1), mouth="o", armR=(-60, -85))),
    ("kaget_tangan_ke_atas", dict(eyes="wide", mouth="open", brow=-6, sweat=True, armL=(200, 240), armR=(-20, -60))),
    ("garuk_kepala", dict(eyes="normal", look=(-1, -0.5), mouth="wavy", brow=-3, armR=(-40, -125))),
    ("lap_keringat_lega", dict(eyes="closed", mouth="smile", blush=True, sweat=True, armR=(-60, -150))),
    ("tangan_di_pinggang", dict(eyes="normal", mouth="grin", brow=3, armL=(130, 20), armR=(50, 160))),
    ("semangat", dict(eyes="happy", mouth="grin", armL=(200, 250), armR=(-20, -70), legL=105, legR=75)),
    ("duduk", dict(legs="sit", mouth="smile")),
    ("jalan_samping_kanan", dict(view="side", facing="right", armR=(70, 80), armL=(110, 100))),
]
pose_imgs = []
for name, kw in POSE:
    img = render_transparent(lambda c, kw=kw: logi(c, CW / 2, 420, 2.0, **kw))
    save(img, "4_pose", name)
    pose_imgs.append((name, img))

img = render_transparent(lambda c: logi(c, CW / 2 + 300, 760, 2.0, rot=80, eyes="wide", mouth="open", brow=-6,
                                        armL=(-120, -105), armR=(-60, -75), sweat=True, legL=100, legR=80))
save(img, "4_pose", "terbang")
pose_imgs.append(("terbang", img))


# ------------------------------------------------------------------ profile picture (both hands down, blue)
def profile(c):
    S = 1024
    c.drawCircle(S / 2, S / 2, S / 2 - 8, skia.Paint(AntiAlias=True, Color=col("#7fa7d6")))
    hl_fill(c, circle(S / 2, S / 2, S / 2 - 60), "#4f9bff", 0.35)
    c.save()
    c.clipPath(circle(S / 2, S / 2, S / 2 - 8), doAntiAlias=True)
    logi(c, S / 2, 360, 2.25, armL=(98, 92), armR=(82, 88))
    c.restore()
    c.drawCircle(S / 2, S / 2, S / 2 - 8, stroke_paint(INK, 14, 1, 1.0))


arr = np.zeros((1024, 1024, 4), np.uint8)
surf = skia.Surface(arr); c = surf.getCanvas(); c.clear(skia.ColorTRANSPARENT); profile(c)
a = arr[..., 3].astype(np.float32); rgb = arr[..., :3].astype(np.float32); nz = a > 0
rgb[nz] = np.clip(rgb[nz] * 255.0 / a[nz, None], 0, 255)
save(Image.fromarray(np.dstack([rgb.astype(np.uint8), arr[..., 3]]), "RGBA"), "5_profil", "logi_profile_1024")


# ------------------------------------------------------------------ sheets on notebook paper
def paper_sheet(w, h):
    rng = np.random.default_rng(5)
    base = np.array([0xfb, 0xf8, 0xef], np.float32)
    rgb = base[None, None, :] + rng.normal(0, 5, (h, w, 1))
    for y in range(140, h, 54):
        rgb[y:y + 2] = rgb[y:y + 2] * 0.65 + np.array([120, 170, 220]) * 0.35
    rgb[:, 100:103] = rgb[:, 100:103] * 0.55 + np.array([235, 110, 110]) * 0.45
    return Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).convert("RGBA")


def title_layer(w, h, items):
    arr = np.zeros((h, w, 4), np.uint8)
    surf = skia.Surface(arr); c = surf.getCanvas(); c.clear(skia.ColorTRANSPARENT)
    for fn in items:
        fn(c)
    a = arr[..., 3].astype(np.float32); rgb = arr[..., :3].astype(np.float32); nz = a > 0
    rgb[nz] = np.clip(rgb[nz] * 255.0 / a[nz, None], 0, 255)
    return Image.fromarray(np.dstack([rgb.astype(np.uint8), arr[..., 3]]), "RGBA")


def grid_sheet(name, title, imgs, cols, cell_w, cell_h, label_size=44, top=230):
    rows = (len(imgs) + cols - 1) // cols
    W_, H_ = 140 + cols * cell_w, top + rows * cell_h + 60
    sheet = paper_sheet(W_, H_)
    labels = []
    box_h0 = cell_h - 90
    ref = sorted(min((cell_w - 40) / im.width, box_h0 / im.height) for _, im in imgs)
    uni = ref[len(ref) // 4]  # one shared scale so every figure keeps the same size
    for i, (n, im) in enumerate(imgs):
        r, cc = divmod(i, cols)
        x0, y0 = 120 + cc * cell_w, top + r * cell_h
        box_h = cell_h - 90
        sc = min(uni, (cell_w - 40) / im.width, box_h / im.height)
        im2 = im.resize((int(im.width * sc), int(im.height * sc)), Image.LANCZOS)
        sheet.alpha_composite(im2, (x0 + (cell_w - im2.width) // 2, y0 + (box_h - im2.height)))
        labels.append((n.split("_", 1)[1] if n[:2].isdigit() else n, x0 + cell_w / 2, y0 + cell_h - 40))

    def draw_titles(c):
        highlighter(c, [(150, 110), (150 + text_width(title, 84, "marker") + 30, 110)], BLUE, 90, 0.45, 1.0, 3)
        text(c, title, 165, 100, 84, INK, "marker", "left")
        text(c, "SKETSA LOGIKA", W_ - 50, 70, 40, col("#1d1d26", 0.6), "marker", "right")
        for s, x, y in labels:
            text(c, s.replace("_", " "), x, y, label_size, INK, "hand")
    sheet.alpha_composite(title_layer(W_, H_, [draw_titles]))
    sheet.convert("RGB").save(os.path.join(OUT, name + ".png"))


grid_sheet("SHEET_turnaround", "Logi - Turnaround", turn_imgs, 6, 420, 1000)
grid_sheet("SHEET_ekspresi", "Logi - Ekspresi", expr_imgs, 6, 380, 470)
grid_sheet("SHEET_pose", "Logi - Pose", pose_imgs, 7, 380, 900, label_size=38)


# ------------------------------------------------------------------ model sheet with palette + design notes
def model_sheet():
    W_, H_ = 2950, 1500
    sheet = paper_sheet(W_, H_)
    fr = dict(turn_imgs)
    for i, key in enumerate(["01_depan", "03_samping_kanan", "04_belakang"]):
        im = fr[key]
        sc = 1050 / im.height
        im2 = im.resize((int(im.width * sc), int(im.height * sc)), Image.LANCZOS)
        sheet.alpha_composite(im2, (160 + i * 460 + (420 - im2.width) // 2, 220))
    head = render_transparent(lambda c: logi(c, CW / 2, CH / 2, 3.0, body=False, blink=False))
    sc = 520 / head.height
    head = head.resize((int(head.width * sc), int(head.width * 0 + head.height * sc)), Image.LANCZOS)
    sheet.alpha_composite(head, (1560, 220))
    PAL = [("Kulit", "#f6c9a8"), ("Bayangan kulit", "#e7a985"), ("Rambut", "#1b1b22"), ("Kaos (branding)", "#6f8daa"),
           ("Kaos bayangan", "#58748f"), ("Celana", "#2f3a4a"), ("Mata", "#5d7d99"), ("Mata gelap", "#2f4459"),
           ("Garis spidol", "#1d1d26"), ("Sepatu", "#22252c")]
    notes = ["Rambut hitam berantakan, poni runcing tidak rata",
             "Jambul melingkar (cowlick) di atas kepala",
             "Mata anime tajam biru-abu, alis tegas",
             "Kacamata half-rim (bingkai hanya di atas)",
             "Leher selalu terlihat",
             "Kaos V-neck lengan pendek biru-abu",
             "Garis spidol hitam tebal, sedikit bergetar"]

    def draw(c):
        highlighter(c, [(150, 110), (900, 110)], BLUE, 90, 0.45, 1.0, 3)
        text(c, "Logi - Model Sheet", 165, 100, 84, INK, "marker", "left")
        text(c, "SKETSA LOGIKA", W_ - 50, 70, 40, col("#1d1d26", 0.6), "marker", "right")
        for i, s in enumerate(["depan", "samping", "belakang"]):
            text(c, s, 160 + i * 460 + 210, 1330, 46, INK, "hand")
        text(c, "Palet warna", 1560, 800, 54, INK, "marker", "left")
        for i, (n, h) in enumerate(PAL):
            x = 1560 + (i % 2) * 560
            y = 860 + (i // 2) * 84
            shape(c, rrect(x, y, x + 70, y + 60, 12), col(h), 4, 10 + i, off=(0, 0))
            text(c, f"{n}  {h}", x + 90, y + 30, 36, INK, "hand", "left")
        text(c, "Ciri wajib", 2140, 260, 54, INK, "marker", "left")
        for i, s in enumerate(notes):
            text(c, "• " + s, 2140, 340 + i * 62, 30, INK, "hand", "left")
    sheet.alpha_composite(title_layer(W_, H_, [draw]))
    sheet.convert("RGB").save(os.path.join(OUT, "SHEET_model.png"))


model_sheet()
print("selesai:", OUT)
