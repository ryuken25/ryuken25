"""Core drawing kit for Sketsa Logika: paper, wobbly marker strokes, highlighter, text, easing."""
import math, random
import numpy as np
import skia

W, H = 1920, 1080
FPS = 24
import os
FONT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts")
TF = {
    "hand": skia.Typeface.MakeFromFile(f"{FONT_DIR}/Kalam-Bold.ttf"),
    "soft": skia.Typeface.MakeFromFile(f"{FONT_DIR}/PatrickHand-Regular.ttf"),
    "marker": skia.Typeface.MakeFromFile(f"{FONT_DIR}/PermanentMarker-Regular.ttf"),
}


def col(h, a=1.0):
    h = h.lstrip("#")
    r, g, b = int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)
    return skia.ColorSetARGB(int(max(0, min(1, a)) * 255), r, g, b)


INK = col("#1d1d26")
PAPER = "#fbf8ef"
SKIN = col("#f6c9a8")
SKIN_SH = col("#e7a985")
HAIR = col("#1b1b22")
SHIRT = col("#6f8daa")
SHIRT_SH = col("#58748f")
PANTS = col("#2f3a4a")
EYE = col("#5d7d99")
EYE_D = col("#2f4459")
BLUE = "#4f9bff"
YELLOW = "#ffd52a"
RED = col("#e2453b")
WHITE = col("#ffffff")

# ---------------------------------------------------------------- state
class St:
    t = 0.0       # global time
    boil = 0      # boil frame (hand-drawn jitter changes 8x/sec)


def set_time(t):
    St.t = t
    St.boil = int(t * 8)


# ---------------------------------------------------------------- easing
def clamp(x, a=0.0, b=1.0):
    return a if x < a else b if x > b else x


def prog(t, t0, dur):
    return clamp((t - t0) / dur) if dur > 0 else (1.0 if t >= t0 else 0.0)


def smooth(x):
    x = clamp(x)
    return x * x * (3 - 2 * x)


def ease_out(x):
    x = clamp(x)
    return 1 - (1 - x) ** 3


def ease_in(x):
    x = clamp(x)
    return x ** 3


def back_out(x, s=1.9):
    x = clamp(x)
    x -= 1
    return x * x * ((s + 1) * x + s) + 1


def pop(t, t0, dur=0.4):
    """0 before t0, overshoots to 1."""
    if t < t0:
        return 0.0
    return back_out(prog(t, t0, dur))


def lerp(a, b, x):
    return a + (b - a) * x


def wob(t, f=1.0, a=1.0, ph=0.0):
    return math.sin(t * f * 2 * math.pi + ph) * a


# ---------------------------------------------------------------- paths
def poly(pts, closed=True):
    p = skia.Path()
    p.moveTo(*pts[0])
    for q in pts[1:]:
        p.lineTo(*q)
    if closed:
        p.close()
    return p


def smooth_poly(pts, closed=True):
    """Catmull-Rom through points -> cubic path."""
    n = len(pts)
    p = skia.Path()
    p.moveTo(*pts[0])
    rng = range(n) if closed else range(n - 1)
    for i in rng:
        p0 = pts[(i - 1) % n] if closed or i > 0 else pts[i]
        p1 = pts[i]
        p2 = pts[(i + 1) % n]
        p3 = pts[(i + 2) % n] if closed or i + 2 < n else pts[(i + 1) % n]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        p.cubicTo(*c1, *c2, *p2)
    if closed:
        p.close()
    return p


def circle(x, y, r):
    p = skia.Path()
    p.addCircle(x, y, r)
    return p


def oval(x, y, rx, ry):
    p = skia.Path()
    p.addOval(skia.Rect.MakeLTRB(x - rx, y - ry, x + rx, y + ry))
    return p


def rrect(x0, y0, x1, y1, r):
    p = skia.Path()
    p.addRRect(skia.RRect.MakeRectXY(skia.Rect.MakeLTRB(x0, y0, x1, y1), r, r))
    return p


def line(*pts):
    return poly(pts, closed=False)


def partial(path, p):
    """First fraction p of path length (all contours, sequentially)."""
    if p >= 1:
        return path
    out = skia.Path()
    if p <= 0:
        return out
    pm = skia.PathMeasure(path, False)
    lens = []
    while True:
        lens.append(pm.getLength())
        if not pm.nextContour():
            break
    total = sum(lens)
    target = total * p
    pm = skia.PathMeasure(path, False)
    acc = 0
    for L in lens:
        if acc + L <= target:
            pm.getSegment(0, L, out, True)
        else:
            pm.getSegment(0, target - acc, out, True)
            break
        acc += L
        pm.nextContour()
    return out


# ---------------------------------------------------------------- paints
def _jit(seed, dev=1.3, seg=11, corner=5):
    d = skia.DiscretePathEffect.Make(seg, dev, (St.boil * 7919 + seed * 104729) & 0x7FFFFFFF)
    c = skia.CornerPathEffect.Make(corner)
    return skia.PathEffect.MakeCompose(c, d)


def stroke_paint(color=INK, w=6, seed=0, jit=1.3, cap=True, corner=5):
    p = skia.Paint(AntiAlias=True, Color=color, Style=skia.Paint.kStroke_Style, StrokeWidth=w)
    p.setStrokeCap(skia.Paint.kRound_Cap if cap else skia.Paint.kButt_Cap)
    p.setStrokeJoin(skia.Paint.kRound_Join)
    if jit > 0:
        p.setPathEffect(_jit(seed, jit, corner=corner))
    return p


def fill_paint(color, seed=0, jit=0.0, corner=5):
    p = skia.Paint(AntiAlias=True, Color=color, Style=skia.Paint.kFill_Style)
    if jit > 0:
        p.setPathEffect(_jit(seed, jit, corner=corner))
    return p


def stroke(c, path, color=INK, w=6, seed=0, jit=1.3, p=1.0, corner=5):
    if p < 1:
        path = partial(path, p)
    c.drawPath(path, stroke_paint(color, w, seed, jit, corner=corner))


def fill(c, path, color, seed=0, jit=0.0, dx=0, dy=0, corner=5):
    if dx or dy:
        c.save(); c.translate(dx, dy)
    c.drawPath(path, fill_paint(color, seed, jit, corner))
    if dx or dy:
        c.restore()


def shape(c, path, fc, w=5, seed=0, outline=INK, off=(3, 2), jit=1.3, corner=5):
    """Cartoon shape: fill slightly misregistered + wobbly outline."""
    if fc is not None:
        fill(c, path, fc, seed, 0.6 if jit > 0 else 0, *off, corner=corner)
    if w > 0:
        stroke(c, path, outline, w, seed, jit, corner=corner)


def limb(c, pts, color, w, seed=0, ow=5):
    """Outlined thick limb along polyline."""
    path = line(*pts)
    stroke(c, path, INK, w + ow * 2, seed, 0.9)
    stroke(c, path, color, w, seed + 1, 0.4)


def highlighter(c, pts, color=YELLOW, w=40, a=0.55, p=1.0, seed=0):
    path = line(*pts)
    if p < 1:
        path = partial(path, p)
    pa = skia.Paint(AntiAlias=True, Color=col(color, a), Style=skia.Paint.kStroke_Style, StrokeWidth=w)
    pa.setStrokeCap(skia.Paint.kButt_Cap)
    pa.setBlendMode(skia.BlendMode.kMultiply)
    pa.setPathEffect(_jit(seed, 1.8, 18, 2))
    c.drawPath(path, pa)


def hl_fill(c, path, color=BLUE, a=0.45):
    pa = skia.Paint(AntiAlias=True, Color=col(color, a))
    pa.setBlendMode(skia.BlendMode.kMultiply)
    pa.setPathEffect(_jit(3, 1.5, 14, 3))
    c.drawPath(path, pa)


# ---------------------------------------------------------------- text
def text(c, s, x, y, size=60, color=INK, font="hand", align="center", alpha=1.0,
         outline=0, outline_color=WHITE, scale=1.0, rot=0.0, p=1.0):
    if alpha <= 0 or scale <= 0.01:
        return
    if p <= 0:
        return
    f = skia.Font(TF[font], size)
    wdt = f.measureText(s)
    ox = {"center": -wdt / 2, "left": 0, "right": -wdt}[align]
    c.save()
    c.translate(x, y)
    if rot:
        c.rotate(rot)
    if scale != 1:
        c.scale(scale, scale)
    if alpha < 1:
        c.saveLayerAlpha(None, int(alpha * 255))
    if p < 1:
        c.clipRect(skia.Rect.MakeLTRB(ox - 20, -size * 1.5, ox + wdt * p, size * 1.5))
    if outline:
        sp = skia.Paint(AntiAlias=True, Color=outline_color, Style=skia.Paint.kStroke_Style, StrokeWidth=outline)
        sp.setStrokeJoin(skia.Paint.kRound_Join)
        c.drawString(s, ox, size * 0.35, f, sp)
    c.drawString(s, ox, size * 0.35, f, skia.Paint(AntiAlias=True, Color=color))
    if alpha < 1:
        c.restore()
    c.restore()
    return wdt


def text_width(s, size, font="hand"):
    return skia.Font(TF[font], size).measureText(s)


# ---------------------------------------------------------------- backgrounds
_rng = np.random.default_rng(7)


def _make_paper(base, line_rgb, margin_rgb, line_a=0.35, noise=6):
    img = np.zeros((H, W, 4), np.uint8)
    b = np.array([int(base[i:i + 2], 16) for i in (1, 3, 5)], np.float32)
    n = _rng.normal(0, noise, (H, W, 1)).astype(np.float32)
    # soft blotches
    yy, xx = np.mgrid[0:H, 0:W]
    blot = (np.sin(xx / 210.0) * np.cos(yy / 170.0) + np.sin((xx + yy) / 330.0)) * 3
    rgb = b[None, None, :] + n + blot[..., None]
    for y in range(150, H, 54):
        rgb[y:y + 2, :, :] = rgb[y:y + 2, :, :] * (1 - line_a) + np.array(line_rgb) * line_a
    rgb[:, 130:133, :] = rgb[:, 130:133, :] * 0.55 + np.array(margin_rgb) * 0.45
    img[..., :3] = np.clip(rgb, 0, 255).astype(np.uint8)
    img[..., 3] = 255
    return skia.Image.fromarray(img, colorType=skia.kRGBA_8888_ColorType)  # eksplisit: default di Windows = BGRA


PAPER_IMG = _make_paper(PAPER, (120, 170, 220), (235, 110, 110))
SPACE_IMG = _make_paper("#1d2747", (70, 95, 150), (120, 70, 100), line_a=0.30, noise=5)
_stars = [(_rng.uniform(0, W), _rng.uniform(0, H), _rng.uniform(4, 11), _rng.uniform(0, 6.28)) for _ in range(70)]


def paper(c):
    c.drawImage(PAPER_IMG, 0, 0)


def space(c, star_a=1.0):
    c.drawImage(SPACE_IMG, 0, 0)
    for i, (x, y, s, ph) in enumerate(_stars):
        tw = 0.6 + 0.4 * math.sin(St.t * 2.3 + ph)
        a = star_a * tw
        if a <= 0.02:
            continue
        cc = col("#fff6c9", a)
        stroke(c, line((x - s, y), (x + s, y)), cc, 2.5, i, 0.4)
        stroke(c, line((x, y - s), (x, y + s)), cc, 2.5, i + 99, 0.4)


def watermark(c):
    text(c, "SKETSA LOGIKA", W - 40, 48, 30, col("#1d1d26", 0.55), "marker", "right")
    text(c, "Eps. 2", W - 40, 84, 24, col("#1d1d26", 0.45), "hand", "right")


def watermark_dark(c):
    text(c, "SKETSA LOGIKA", W - 40, 48, 30, col("#ffffff", 0.6), "marker", "right")
    text(c, "Eps. 2", W - 40, 84, 24, col("#ffffff", 0.5), "hand", "right")
