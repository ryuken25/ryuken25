"""Things Logi holds, or that happen around him. Mirrors components/logi/rig/props.ts (same names, same v)."""
import math
import skia
from lib import *

D = math.pi / 180
P_, LINE, RED_, YEL, CLOUD = "#fffdf6", "#9db8d6", "#e2453b", "#ffd52a", "#f2ede0"
GRIP = dict(envelope=28, notebook=34, phone=32, plate=20, clapper=34, camera=24, bulb=30)


def sh(c, p, fc, w=5, seed=0, ox=3, oy=2, jit=1.3, corner=5):
    shape(c, p, col(fc), w, seed, off=(ox, oy), jit=jit, corner=corner)


def st(c, p, cl, w, seed=0, jit=1.3, corner=5):
    stroke(c, p, INK if cl == "ink" else col(cl), w, seed, jit, corner=corner)


def path(*ops):
    """("M", x, y) ("L", x, y) ("Q", ...) ("C", ...) ("Z",)"""
    p = skia.Path()
    fn = dict(M=p.moveTo, L=p.lineTo, Q=p.quadTo, C=p.cubicTo, Z=p.close)
    for o in ops:
        fn[o[0]](*o[1:])
    return p


def ln(*a):
    return line(*zip(a[::2], a[1::2]))


def pg(*a):
    return poly(list(zip(a[::2], a[1::2])))


def out(t):
    return 1 - (1 - t) ** 2


def envelope(c, op):
    if op > 0.05:
        h = 34 * op
        sh(c, pg(-40, -20 - h, 40, -20 - h, 40, 10, -40, 10), P_, 4, 101)
        st(c, ln(-24, -8 - h, 24, -8 - h), RED_, 4, 102, 0.6)
        sh(c, pg(-52, -30, 0, -30 - 40 * op, 52, -30), "#f3d9a4", 4.5, 103, 0, 0)
        sh(c, pg(-52, -30, 0, 6, 52, -30, 52, 36, -52, 36), "#fbe9c3", 4.5, 104)
    else:
        sh(c, pg(-52, -32, 52, -32, 52, 36, -52, 36), "#fbe9c3", 5, 104)
        st(c, ln(-50, -30, 0, 10, 50, -30), "ink", 4.5, 105)
        sh(c, path(("M", 0, 20), ("C", -20, 6, -10, -8, 0, 2), ("C", 10, -8, 20, 6, 0, 20), ("Z",)), RED_, 3, 106, 0, 0, 0.6)


def flying(c, v):
    a = math.sin(v * 6.283) * 30
    for s in (-1, 1):
        c.save(); c.translate(s * 46, -18); c.rotate(s * (a - 20)); c.scale(s, 1)
        sh(c, path(("M", 0, 0), ("C", 20, -34, 56, -36, 66, -26), ("Q", 58, -14, 46, -12), ("Q", 40, 0, 26, 0),
                   ("Q", 16, 8, 0, 6), ("Z",)), "#ffffff", 4, 110 + s, 0, 0)
        c.restore()
    envelope(c, 0)


def notebook(c, v):
    if v < 0.5:
        sh(c, rrect(-30, -40, 30, 40, 5), "#4f9bff", 5, 112)
        sh(c, rrect(-16, -26, 18, -8, 3), P_, 3, 113, 0, 0)
    else:
        sh(c, pg(-62, -34, 0, -28, 62, -34, 62, 34, 0, 42, -62, 34), "#4f9bff", 5, 112)
        sh(c, pg(-56, -36, -4, -30, 0, -24, 4, -30, 56, -36, 56, 28, 4, 34, 0, 38, -4, 34, -56, 28), P_, 4, 113, 0, 0)
        for i in range(3):
            st(c, ln(-46, -18 + i * 14, -12, -14 + i * 14), LINE, 3.5, 114 + i, 0.6)
            st(c, ln(12, -14 + i * 14, 30 if i == 2 else 46, -18 + i * 14), LINE, 3.5, 117 + i, 0.6)
        st(c, ln(0, -24, 0, 38), "ink", 4, 120)
    x = -30 if v < 0.5 else 0
    for i in range(4):
        st(c, ln(x - 6, -26 + i * 17, x + 6, -28 + i * 17), "ink", 3.5, 121 + i, 0.4)


def pencil(c, v):
    c.rotate(-55); c.scale(1.5, 1.5)
    sh(c, pg(-20, -6, 36, -6, 36, 6, -20, 6), YEL, 4, 125, 0, 0, 0.6)
    sh(c, pg(36, -6, 52, 0, 36, 6), "#f6dcb8", 4, 126, 0, 0, 0.4)
    st(c, ln(48, 0, 52, 0), "ink", 6, 127, 0)
    sh(c, pg(-30, -6, -20, -6, -20, 6, -30, 6), "#ff8a8a", 4, 128, 0, 0, 0.4)


def phone(c, v):
    sh(c, rrect(-25, -46, 25, 46, 9), "#2b2b36", 5, 130)
    fill(c, rrect(-18, -36, 18, 32, 4), col("#5b6b7e" if v < 0.25 else P_ if v < 0.75 else "#3fb27f"), 131, 0.4)
    if v >= 0.75:
        st(c, ln(-10, -2, -3, 7, 11, -12), "#ffffff", 7, 132, 0.4)
    elif v >= 0.25:
        for i in range(3):
            x, y = (1 if i == 1 else -13), (-1 if i == 2 else -15)
            st(c, pg(x, y, x + 11, y, x + 11, y + 11, x, y + 11), "ink", 4, 133, 0)
        st(c, ln(3, 4, 11, 2, 7, 11), "ink", 4, 134, 0.3)


def plate(c, v):
    k = 1 - v
    if k > 0.03:
        sh(c, path(("M", -40 * k - 6, 0), ("C", -40 * k, -44 * k - 6, 34 * k, -46 * k - 6, 38 * k + 4, 0), ("Z",)), "#fff6df", 4, 140, 0, 0)
        if k > 0.35:
            sh(c, smooth_poly([(4, -8), (14, -30), (34, -26), (44, -6), (30, 0)]), "#e8a33d", 4, 141, 0, 0)
            sh(c, oval(-14, -26 * k - 3, 13, 9), "#ffffff", 3.5, 142, 0, 0)
            fill(c, circle(-13, -27 * k - 4, 5.5), col(YEL), 143)
            st(c, ln(8, -34, 14, -46, 22, -36), "#4f9a4a", 6, 144)
    sh(c, path(("M", -58, -4), ("Q", 0, 8, 58, -4), ("Q", 46, 18, 20, 20), ("L", -20, 20), ("Q", -46, 18, -58, -4), ("Z",)), "#8fc3e8", 5, 145)


def clapper(c, v):
    sh(c, rrect(-50, -14, 50, 44, 4), "#2b2b36", 5, 150)
    st(c, ln(-38, 6, 38, 5), "#ffffff", 4, 151, 0.8)
    st(c, ln(-38, 24, 4, 23), "#ffffff", 4, 152, 0.8)
    c.translate(-48, -16); c.rotate(-34 * v)
    sh(c, pg(-2, -18, 100, -18, 100, 0, -2, 0), "#ffffff", 5, 153, 0, 0)
    for i in range(4):
        fill(c, pg(8 + i * 25, -16, 20 + i * 25, -16, 12 + i * 25, -2, i * 25, -2), INK, 154 + i, 0.4)


def camera(c, v):
    sh(c, rrect(-20, -38, 14, -20, 4), "#2b2b36", 4, 160, 0, 0)
    sh(c, rrect(-46, -24, 46, 34, 8), "#4a5872", 5, 161)
    sh(c, circle(4, 6, 21), "#dfe8f2", 5, 162, 0, 0)
    sh(c, circle(4, 6, 12), "#2f4459", 4, 163, 0, 0)
    fill(c, circle(0, 1, 4), WHITE)
    fill(c, circle(-34, -12, 5), RED)
    if v > 0.05:
        for i in range(8):
            a = i * 0.785 + 0.3; cs, sn = math.cos(a), math.sin(a)
            st(c, ln(30 + cs * 14, -34 + sn * 14, 30 + cs * (18 + 24 * v), -34 + sn * (18 + 24 * v)), YEL, 6, 164 + i, 0.6)


def torch(c, v):
    if v > 0.02:
        pa = fill_paint(WHITE, 170, 0.6)
        pa.setShader(skia.GradientShader.MakeLinear([(26, 0), (172, 0)], [col("#ffe98c", 0.75 * v), col("#ffe98c", 0)]))
        c.drawPath(pg(26, -10, 176, -58, 176, 58, 26, 10), pa)
    sh(c, rrect(-18, -9, 16, 9, 4), "#2b2b36", 4.5, 171, 0, 0, 0.6)
    sh(c, pg(14, -10, 28, -15, 28, 15, 14, 10), RED_, 4.5, 172, 0, 0, 0.6)
    if v > 0.02:
        fill(c, oval(29, 0, 4, 12), col("#fff3b0"))


E = (10, 0, 1, 1, 1, 10, 8, 10, 1, 10, 1, 20, 11, 19)
LETTERS = [(0, 20, 0, 0, 9, 1, 10, 8, 1, 11), (0, 0, 1, 20, 10, 19), E, (0, 20, 5, 0, 11, 20, 8, 13, 2, 13),
           (10, 2, 3, 0, 1, 7, 9, 12, 8, 19, 0, 18), E, (2, 18, 3, 20)]


def sign(c, v):
    p = ln(0, 34, 0, -70)
    stroke(c, p, INK, 17, 180, 0.9)
    stroke(c, p, col("#c89a63"), 9, 181, 0.4)
    c.translate(0, -106); c.rotate(-3)
    sh(c, pg(-94, -36, 92, -40, 96, 34, -92, 38), P_, 6, 182)
    c.translate(-80, -20); c.scale(1.62, 1.9)
    for i, l in enumerate(LETTERS):
        st(c, ln(*[q + (i * 14.4 if j % 2 == 0 else 0) for j, q in enumerate(l)]), RED_ if i == 6 else "ink", 5, 183 + i, 0.3, 2)


def bulb(c, v):
    if v > 0.05:
        for i in range(7):
            a, r = (i / 6) * 3.6 - 1.8 - 1.57, 40 + 4 * (i % 2)
            st(c, ln(math.cos(a) * r, math.sin(a) * r, math.cos(a) * (r + 18 * v), math.sin(a) * (r + 18 * v)), YEL, 7, 190 + i, 0.8)
    sh(c, path(("M", -11, 24), ("C", -12, 12, -28, 8, -28, -8), ("C", -28, -42, 28, -42, 28, -8), ("C", 28, 8, 12, 12, 11, 24), ("Z",)),
       "#ffe25c" if v > 0.05 else "#eef2f5", 5, 198, 0, 0)
    st(c, ln(-7, 2, -3, -8, 3, 0, 8, -9), "ink", 3, 199, 0.4)
    sh(c, rrect(-11, 24, 11, 40, 4), "#8b97a8", 4.5, 200, 0, 0)


def mark(c, p, seed):
    st(c, p, "ink", 19, seed, 0.8)
    st(c, p, YEL, 9, seed, 0.8)


def question(c, v):
    mark(c, path(("M", -20, -22), ("C", -20, -56, 26, -54, 22, -22), ("C", 20, -6, 0, -6, 0, 12)), 201)
    mark(c, circle(0, 32, 3), 203)


def bang(c, v):
    mark(c, ln(2, -46, 0, 8), 205)
    mark(c, circle(0, 32, 3), 207)


def drops(c, v):
    for i, a in enumerate((-150, -115, -65, -30)):
        t = (v + i * 0.13) % 1; r = 108 + 50 * out(t); s = 1.7 - t
        c.save(); c.translate(math.cos(a * D) * r, math.sin(a * D) * r + 40 * t * t); c.rotate(a + 90); c.scale(s, s)
        sh(c, path(("M", 0, 14), ("C", -9, 4, -10, -10, 0, -13), ("C", 10, -10, 9, 4, 0, 14), ("Z",)), "#9ad3ff", 4, 210 + i, 0, 0, 0.6)
        c.restore()


def puff(c, v):
    for s in (-1, 1):
        for i in range(3):
            k = 38 * (1 - i * 0.2) * (1 - v * v)
            if k >= 3:
                sh(c, oval(s * (62 + (90 - i * 34) * out(v)), -k * 0.7 - i * 20 * out(v), k, k * 0.8), CLOUD, 4, 220 + i + s * 3, 0, 0, 1.6)
    if v < 0.6:
        for i, a in enumerate((-172, -158, -140, -40, -22, -8)):
            r = 110 + 90 * out(v); cs, sn = math.cos(a * D), math.sin(a * D)
            st(c, ln(cs * r, sn * r, cs * (r + 44 * (1 - v)), sn * (r + 44 * (1 - v))), "ink", 7, 228 + i, 0.8)


def dust(c, v):
    for i in range(3):
        t = min(1, v + i * 0.18); k = (34 - i * 5) * (1 - t * t)
        if k >= 3:
            sh(c, oval(-(20 + i * 36) - 50 * out(v), -k * 0.8 - 24 * t, k, k * 0.8), CLOUD, 4, 235 + i, 0, 0, 1.4)


def cloud(c, v):
    k, g = 1 - v ** 3, 0.55 + 0.45 * out(min(1, v * 3))
    if v < 0.5:
        sh(c, oval(0, 0, 150 * g, 235 * g), CLOUD, 6, 250, 0, 0, 2)
    for i in range(10):
        a = i * 0.628 + 0.2; s = (66 + 20 * ((i * 7) % 3)) * k * g * (1 if v < 0.5 else 0.85)
        if s >= 4:
            sh(c, oval(math.cos(a) * (96 + 74 * v) * g, math.sin(a) * (170 + 70 * v) * g, s, s * 0.88), CLOUD, 6, 240 + i, 0, 0, 1.8)
    if v < 0.5:
        fill(c, oval(0, 0, 118 * g, 190 * g), col(CLOUD), 252, 1)
    if 0.15 < v < 0.9:
        for i in range(6):
            a, r = i * 1.047 + 0.4, 215 + 60 * v; cs, sn = math.cos(a), math.sin(a) * 1.1
            st(c, ln(cs * r, sn * r, cs * (r + 34 * (1 - v)), sn * (r + 34 * (1 - v))), "ink", 5, 251 + i, 0.8)


def lines(c, v):
    for i in range(5):
        y, l, x = (-96, -52, -6, 44, 92)[i], (90, 150, 120, 160, 80)[i] * v, (150, 128, 140, 120, 156)[i]
        if l >= 8:
            st(c, ln(x, y, x + l * 0.5, y + 2, x + l, y), P_, 11, 260 + i, 0.6)
            st(c, ln(x, y, x + l * 0.5, y + 2, x + l, y), "ink", 5, 260 + i, 0.6)


def zzz(c, v):
    for i in range(3):
        t = (v + i / 3) % 1; s = (0.5 + t * 0.9) * min(1, t * 6, (1 - t) * 5)
        if s >= 0.1:
            c.save(); c.translate(16 + t * 46 + math.sin(t * 9) * 8, -t * 110); c.rotate(math.sin(t * 7) * 0.2 / D); c.scale(s, s)
            mark(c, ln(-15, -16, 14, -17, -14, 15, 16, 14), 270 + i)
            c.restore()


def stars(c, v):
    for i in range(4):
        a = (v + i / 4) * 6.283; z = math.sin(a); k = 1 + z * 0.25
        c.save(); c.translate(math.cos(a) * 92, z * 22); c.scale(k, k)
        sh(c, poly([(math.cos(j * 0.628 - 1.57) * (8 if j % 2 else 19), math.sin(j * 0.628 - 1.57) * (8 if j % 2 else 19)) for j in range(10)]),
           YEL, 4, 280 + i, 0, 0, 0.5, 2)
        c.restore()


def shades_front(c, t, wide, feat):
    c.translate(t.get("x") or 0, t.get("y") or 0)
    for s in (-1, 1):
        w = wide(s)

        def x(q):
            return s * q * w + s * 23 * (1 - w) + feat
        sh(c, path(("M", x(2), 6), ("L", x(50), 4), ("C", x(52), 30, x(44), 44, x(26), 44), ("C", x(10), 44, x(3), 30, x(2), 6), ("Z",)),
           "#14141a", 4, 90 + s, 0, 0, 0.5)
        stroke(c, ln(x(18), 32, x(30), 14), col("#ffffff", 0.55), 4, 92, 0.3)
    st(c, ln(-52 + feat, 6, 52 * wide(1) + feat, 6), "ink", 6, 94, 0.4)


def shades_side(c, t):
    c.translate(t.get("x") or 0, t.get("y") or 0)
    sh(c, path(("M", 20, 5), ("L", 54, 4), ("C", 54, 26, 48, 40, 36, 40), ("C", 24, 40, 20, 26, 20, 5), ("Z",)), "#14141a", 4, 90, 0, 0, 0.5)
    stroke(c, ln(30, 28, 38, 13), col("#ffffff", 0.55), 4, 92, 0.3)
    st(c, ln(22, 6, -14, 2), "ink", 7, 94, 0.4)


ALL = dict(envelope=lambda c, v: envelope(c, v), flying=flying, notebook=notebook, pencil=pencil, phone=phone, plate=plate, clapper=clapper,
           camera=camera, torch=torch, sign=sign, bulb=bulb, question=question, bang=bang, drops=drops, puff=puff, dust=dust,
           cloud=cloud, lines=lines, zzz=zzz, stars=stars)


def draw(c, t, x, y, sgn=1, along=None):
    k = t["k"]
    if k not in ALL:
        return  # shades are drawn with the glasses
    c.save(); c.translate(x, y)
    if along is not None:
        c.translate(0, -GRIP.get(k, 0))
    if sgn < 0 and k not in ("torch", "pencil", "dust", "lines", "puff"):
        c.scale(-1, 1)
    s = t.get("s")
    if s is not None:
        c.scale(s, s)
    r = (t.get("rot") or 0) + (along if along is not None and k in ("torch", "pencil") else 0)
    if r:
        c.rotate(r)
    ALL[k](c, t.get("v") or 0)
    c.restore()
