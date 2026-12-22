"""Logi — maskot Sketsa Logika.

Desain terkunci: rambut hitam berantakan dengan poni runcing tidak rata + cowlick (jambul melingkar),
mata anime tajam warna biru-abu dengan alis tegas, kacamata half-rim, leher terlihat, kulit peach,
kaos V-neck lengan pendek warna biru-abu (warna branding Sketsa Logika).

Pemakaian singkat:
    logi(canvas, x, y, s=1.0, view="front")
    view   : "front" (depan), "threequarter" (3/4), "side" (samping), "back" (belakang)
    facing : "right" atau "left" (untuk view samping & 3/4)
    (x, y) = titik tengah kepala. Tinggi kepala ±180 px, badan utuh ±520 px pada s=1.

Extended for wyna.dev (see tools/logi/README.md). Every new option defaults to "off", so the old calls draw
exactly what they drew before. `logi_pose()` draws a pose of the TypeScript rig, standing on a floor point.
"""
import math
import skia
from lib import *

D2R = math.pi / 180
SHOE = col("#22252c")
PANTS_FAR = col("#252e3b")
SKIN_FAR = col("#e9b893")
SHIRT_FAR = col("#5f7a95")
GLASS = col("#26262f")


def _seg(p, ang, L):
    return (p[0] + math.cos(ang * D2R) * L, p[1] + math.sin(ang * D2R) * L)


DEFAULT = dict(view="front", facing="right", eyes="normal", look=(0, 0), brow=0, mouth="smile",
               armL=(100, 95), armR=(80, 85), legs="stand", body=True, sweat=False, blush=False,
               head_tilt=0, props=None, blink=True, legL=95, legR=85, mouth_open=0.0, turn=None,
               glasses_tilt=0.0, glasses_off=(0, 0), helmet=False,
               # --- extended pose, same names and units as components/logi/rig/types.ts (snake case there -> here)
               legs_two=False,             # legL / legR are (thigh, shin) and used in the side view too
               ikL=0.0, ikR=0.0,           # 1 = the ankle is held at footL / footR, the knee follows
               footL=(-37.6, 0), footR=(37.6, 0), toeL=0.0, toeR=0.0,
               hip=(0, 0), lean=0.0, shrug=0.0, head_turn=0.0, nod=0.0, hair=(0, 0), cowlick=0.0,
               things=())                  # [{k, at, x, y, rot, s, v, z}], drawn by props.py
GROUND = 405


def logi(c, x, y, s=1.0, rot=0.0, seed=0, **kw):
    P = dict(DEFAULT)
    P.update(kw)
    view = P["view"]
    c.save()
    c.translate(x, y)
    if rot:
        c.rotate(rot)
    c.scale(s, s)
    if view in ("side", "threequarter") and P["facing"] == "left":
        c.scale(-1, 1)
    sd = seed * 31
    hands = {}
    hands = _view(c, P, sd)
    if P["props"]:
        P["props"](c, hands)
    c.restore()
    return hands


def _view(c, P, sd):
    if P["view"] == "side":
        return _side(c, P, sd)
    if P["view"] == "back":
        return _back(c, P, sd)
    turn = P["turn"] if P["turn"] is not None else (0.55 if P["view"] == "threequarter" else 0.0)
    return _front(c, P, sd, turn)


NAMES = dict(headTilt="head_tilt", headTurn="head_turn", mouthOpen="mouth_open", glassesTilt="glasses_tilt",
             glassesOff="glasses_off", props="things")


def logi_pose(c, x, y, s, pose, facing=1, body=True):
    """Draw a Pose of the TypeScript rig (a dict, e.g. from JSON) with the floor point at x, y."""
    q = dict(pose)
    P = dict(DEFAULT)
    P.update({NAMES.get(k, k): tuple(v) if isinstance(v, list) and k != "props" else v for k, v in q.items()})
    P["legs_two"] = True
    P["body"] = body
    if P.pop("blink", False) and P["eyes"] in ("normal", "squint"):
        P["eyes"] = "closed"
    P["blink"] = False
    if P["view"] == "threequarter":
        P["turn"] = P["turn"] or 0.55
    if P["view"] == "back":
        P["turn"] = 0
    sign = -1 if facing * q.get("flip", 1) < 0 and P["view"] in ("side", "threequarter") else 1
    P["sign"] = sign
    c.save()
    c.translate(x, y); c.scale(s * sign, s)
    _things(c, P, "world", -1)
    c.save()
    sq = q.get("squash", 1)
    c.scale(1 / math.sqrt(sq), sq)
    c.translate(q.get("x", 0), q.get("y", 0))
    pv = q.get("pivot", 190)
    c.translate(0, -pv); c.rotate(q.get("rot", 0)); c.translate(0, pv)
    c.translate(0, -GROUND)
    if q.get("hidden"):
        _things(c, P, "body", 1)
    else:
        _view(c, P, 0)
    c.restore()
    _things(c, P, "world", 1)
    c.restore()


def _things(c, P, at, z, x=0, y=0, along=None):
    for t in P["things"]:
        if t["at"] == at and (t.get("z") or (1 if along is None else -1)) == z:
            import props
            props.draw(c, t, x + (t.get("x") or 0), y + (t.get("y") or 0), P.get("sign", 1), along)


def _upper(c, P):
    """Everything above the belt moves with the hips and leans about them."""
    c.save()
    c.translate(P["hip"][0], P["hip"][1] + 226); c.rotate(P["lean"]); c.translate(0, -226)


def _leg(P, hip, a, ik, ft, toe, l1, l2, bend):
    """Knee and ankle by angles, by a planted foot, or in between. bend = side the knee goes to."""
    prof = P["view"] == "side"
    knee = _seg(hip, a[0], l1)
    foot = _seg(knee, a[1], l2)
    if ik <= 0:
        return knee, foot
    tx, ty = ft[0], GROUND - (25 if prof else 23.6) - ft[1]
    if toe and prof:  # roll over the ball of the foot, or back on the heel
        px, py = (30 if toe > 0 else -16), 20
        sn, cs = math.sin(toe * D2R), math.cos(toe * D2R)
        tx += px - (px * cs - py * sn)
        ty += py - (px * sn + py * cs)
    tx = foot[0] + (tx - foot[0]) * ik
    ty = foot[1] + (ty - foot[1]) * ik
    dx, dy = tx - hip[0], ty - hip[1]
    d = math.hypot(dx, dy) or 1
    if not prof and d < l1 + l2:  # from the front a small bend is all depth
        r = l1 + l2; b = r - d; k = (d + b * b / (b + 70)) / r
        l1 *= k; l2 *= k
    base = math.atan2(dy, dx)
    q = 0 if d >= l1 + l2 else math.acos(max(-1, min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))))
    st = max(1, d / (l1 + l2))
    return (hip[0] + math.cos(base - q * bend) * l1 * st, hip[1] + math.sin(base - q * bend) * l1 * st), (tx, ty)


def _turned(c, p, deg, fn):
    c.save(); c.translate(*p); c.rotate(deg); fn((0, 0)); c.restore()


def _hair(c, P, dx=0):
    """The hair shears and stretches about the forehead, so it can lag behind the head."""
    k, l = -P["hair"][0] / 100, P["hair"][1]
    c.save()
    c.concat(skia.Matrix.MakeAll(1, k, 20 * k + dx, 0, 1 + l, 20 * l, 0, 0, 1))


# ============================================================ shared parts
def _legs_two(c, P, sd, back, tz):
    m = P["legs"]
    for i, sx in enumerate((-1, 1)):
        hip = (sx * {"sit": 26, "fly": 22}.get(m, 24) + P["hip"][0], 226 + P["hip"][1])
        toe = P["toeR"] if i else P["toeL"]
        l1, l2 = {"sit": (36.8, 68), "fly": (80, 70)}.get(m, (80, 76))
        ik = 0 if m == "sit" else (P["ikR"] if i else P["ikL"])
        knee, foot = _leg(P, hip, P["legR"] if i else P["legL"], ik, P["footR"] if i else P["footL"], toe, l1, l2,
                          1 if tz > 0.2 and not back else sx)
        limb(c, [hip, knee, foot], PANTS, {"sit": 40, "fly": 36}.get(m, 38), sd + 50 + i)
        shoe = (circle(0, 0, 18) if m == "fly" else oval(0, 12, 26, 13) if m == "sit" else
                oval(0, 8, 24, 14) if back else oval(sx * 8, 10, 30, 14))
        _turned(c, foot, toe, lambda _: shape(c, shoe, SHOE, 4, sd + 60 + i))


def _legs_front(c, P, sd, back=False):
    if P["legs"] == "stand":
        for i, (hx, a) in enumerate([(-24, P["legL"]), (24, P["legR"])]):
            hip = (hx, 226)
            knee = _seg(hip, a, 80)
            foot = _seg(knee, a, 76)
            limb(c, [hip, knee, foot], PANTS, 38, sd + 50 + i)
            if back:
                shape(c, oval(foot[0], foot[1] + 8, 24, 14), SHOE, 4, sd + 60 + i)
            else:
                shape(c, oval(foot[0] + (8 if hx > 0 else -8), foot[1] + 10, 30, 14), SHOE, 4, sd + 60 + i)
    elif P["legs"] == "fly":
        for i, (hx, a) in enumerate([(-22, P["legL"]), (22, P["legR"])]):
            hip = (hx, 226)
            knee = _seg(hip, a, 80)
            foot = _seg(knee, a + 25, 70)
            limb(c, [hip, knee, foot], PANTS, 36, sd + 50 + i)
            shape(c, circle(*foot, 18), SHOE, 4, sd + 60 + i)
    elif P["legs"] == "sit":
        for i, hx in enumerate([-26, 26]):
            hip = (hx, 226)
            knee = (hx * 1.3, 262)
            foot = (hx * 1.3, 330)
            limb(c, [hip, knee, foot], PANTS, 40, sd + 50 + i)
            shape(c, oval(foot[0], foot[1] + 12, 26, 13), SHOE, 4, sd + 60 + i)


def _arm(c, sh, a1, a2, sd, skin=SKIN, shirt=SHIRT, P=DEFAULT, slot=""):
    sh = (sh[0], sh[1] - P["shrug"])
    el = _seg(sh, a1, 74)
    hd = _seg(el, a2, 66)
    limb(c, [sh, el, hd], skin, 24, sd)
    sl = _seg(sh, a1, 40)
    limb(c, [sh, sl], shirt, 36, sd + 2, ow=4)
    _things(c, P, slot, -1, *hd, along=a2)
    shape(c, circle(*hd, 15), skin, 4.5, sd + 4, off=(0, 0))
    _things(c, P, slot, 1, *hd, along=a2)
    return hd


def _cowlick(c, sd, dx=0, swing=0):
    c.save(); c.translate(dx, -98); c.rotate(swing); c.translate(-dx, 98)
    ck = skia.Path()
    ck.moveTo(-4 + dx, -96); ck.cubicTo(0 + dx, -132, 34 + dx, -136, 26 + dx, -112)
    ck.cubicTo(22 + dx, -102, 12 + dx, -106, 14 + dx, -114)
    stroke(c, ck, INK, 9, sd + 27, 0.6)
    stroke(c, ck, HAIR, 5, sd + 28, 0.4)
    c.restore()


def _neck(c, sd, dx=0):
    neck = poly([(-15 + dx, 50), (15 + dx, 50), (18 + dx, 92), (0 + dx, 104), (-18 + dx, 92)])
    fill(c, neck, SKIN, sd + 7)
    fill(c, poly([(-15 + dx, 52), (15 + dx, 52), (16 + dx, 70), (0 + dx, 74), (-16 + dx, 70)]), SKIN_SH, sd + 8)
    stroke(c, line((-15 + dx, 54), (-18 + dx, 92)), INK, 4.5, sd + 9)
    stroke(c, line((15 + dx, 54), (18 + dx, 92)), INK, 4.5, sd + 10)


def _eye_kind(P, seed_t=0.0):
    eyes = P["eyes"]
    if eyes == "normal" and P["blink"]:
        if (St.t + seed_t) % 3.9 < 0.13:
            eyes = "closed"
    return eyes


def _mouth(c, P, sd, dx=0.0, w=1.0):
    m = P["mouth"]
    c.save(); c.translate(dx, 0); c.scale(w, 1)
    if m == "smile":
        p = skia.Path(); p.moveTo(-11, 51); p.quadTo(0, 58, 12, 49)
        stroke(c, p, INK, 4, sd + 22, 0.4)
    elif m == "grin":
        p = skia.Path(); p.moveTo(-14, 49); p.quadTo(0, 50, 14, 48); p.quadTo(0, 66, -14, 49); p.close()
        shape(c, p, col("#9b2b2b"), 3.5, sd + 22, off=(0, 0))
        fill(c, poly([(-12, 50), (12, 49), (10, 54), (-10, 54)]), WHITE)
    elif m in ("open", "o"):
        h = 9 if m == "open" else 6
        h *= 1 + P["mouth_open"] * 0.5
        shape(c, oval(0, 53, h * 0.85 if m == "o" else 10, h), col("#8a2424"), 3.5, sd + 22, off=(0, 0))
    elif m == "flat":
        stroke(c, line((-9, 53), (9, 52)), INK, 4, sd + 22, 0.4)
    elif m == "wavy":
        stroke(c, line((-14, 54), (-7, 49), (0, 55), (7, 49), (14, 54)), INK, 3.5, sd + 22, 0.4)
    elif m == "frown":
        p = skia.Path(); p.moveTo(-10, 55); p.quadTo(0, 48, 10, 55)
        stroke(c, p, INK, 4, sd + 22, 0.4)
    c.restore()


# ============================================================ FRONT / THREE-QUARTER
def _front(c, P, sd, turn):
    hands = {}
    tz = turn  # 0 = straight to camera, ~0.55 = 3/4 to viewer's right
    shL, shR = (-58 + 4 * tz, 106), (58 - 8 * tz, 106)
    if P["body"]:
        _legs_two(c, P, sd, False, tz) if P["legs_two"] else _legs_front(c, P, sd)
    _upper(c, P)
    if P["body"]:
        _things(c, P, "body", -1)
        # far arm (behind torso) when turned
        if tz > 0.2:
            a1, a2 = P["armR"]
            hands["R"] = _arm(c, shR, a1, a2, sd + 41, SKIN_FAR, SHIRT_FAR, P, "R")
        torso = smooth_poly([(-20 + 8 * tz, 84), (-52 + 4 * tz, 92), (-66 + 4 * tz, 112), (-60 + 4 * tz, 170),
                             (-56 + 4 * tz, 232), (56 - 10 * tz, 232), (60 - 10 * tz, 170), (66 - 12 * tz, 112),
                             (52 - 12 * tz, 92), (20 + 6 * tz, 84)])
        shape(c, torso, SHIRT, 5, sd + 1)
        stroke(c, line((-30, 200), (-22, 224)), SHIRT_SH, 4, sd + 2, 0.8)
        stroke(c, line((34 - 10 * tz, 150), (28 - 10 * tz, 182)), SHIRT_SH, 4, sd + 3, 0.8)
        vx = 14 * tz
        fill(c, poly([(-21 + vx, 84), (0 + vx, 122), (21 + vx * 0.7, 84)]), SKIN, sd + 4, 0.5)
        stroke(c, line((-23 + vx, 84), (vx, 124), (23 + vx * 0.7, 84)), INK, 5, sd + 5)
        stroke(c, line((-17 + vx, 86), (vx, 116), (17 + vx * 0.7, 86)), SHIRT_SH, 3, sd + 6, 0.5)

    _neck(c, sd, 6 * tz)

    c.save()
    c.translate(0, 40); c.rotate(P["head_tilt"]); c.translate(0, -40)
    hx = 6 * tz  # hair mass shift
    ht, nod = P["head_turn"], P["nod"]

    def wide(sx):
        return 1 - 0.38 * tz * (1 if sx > 0 else -0.25) - max(0, sx * ht) * 0.1
    back = poly([(-58, 14), (-66, -4), (-80, -14), (-68, -30), (-84, -48), (-66, -58), (-74, -82), (-50, -84),
                 (-44, -106), (-24, -96), (-8, -116), (8, -100), (30, -112), (40, -90), (66, -92), (64, -66),
                 (84, -56), (68, -36), (80, -18), (64, -6), (58, 14), (48, 26), (-48, 26)])
    _hair(c, P, -hx * 1.5 - ht * 4); c.translate(0, -nod * 3)
    shape(c, back, HAIR, 5, sd + 11, off=(0, 0), jit=0.6, corner=1.2)
    c.restore()

    # ears (the one on the turned side disappears)
    for sx in (-1, 1):
        if sx == 1 and tz > 0.35:
            continue
        ex = sx * 54 - 10 * tz - ht * 4
        ey = -nod * 5
        e = oval(ex, 10 + ey, 10, 17)
        shape(c, e, SKIN, 4.5, sd + 12 + sx, off=(0, 0))
        stroke(c, line((ex - sx * 2, 4 + ey), (ex + sx * 2, 12 + ey), (ex - sx * 2, 18 + ey)), SKIN_SH, 3, sd + 14, 0.5)

    # face silhouette: far cheek (right) flattens and chin moves toward the turn
    fpts = [(-53, -44), (-53, 6), (-46, 32), (-28, 52), (-8, 64), (0, 66), (8, 64), (28, 52), (46, 32), (53, 6), (53, -44)]
    face_pts = []
    for (px, py) in fpts:
        if px > 0:
            px = px * (1 - 0.18 * tz)
        else:
            px = px * (1 + 0.02 * tz)
        if py > 20:
            px += (16 * tz + ht * 5) * (py - 20) / 46
            py += nod * 3
        face_pts.append((px, py))
    if tz > 0.2:
        # nose bump on silhouette edge
        face_pts.insert(8, (46 - 6 * tz + 6, 36))
    shape(c, smooth_poly(face_pts), SKIN, 5, sd + 15, off=(0, 0))

    eyes = _eye_kind(P, sd * 0.01)
    lx, ly = P["look"]
    feat = 14 * tz + ht * 9  # features slide toward the turn
    c.save(); c.translate(0, nod * 7)
    c.save(); c.translate(0, 5)
    for sx in (-1, 1):
        cx0 = sx * 23
        wsc = wide(sx)
        c.save()
        c.translate(cx0 + feat, 0); c.scale(wsc, 1); c.translate(-cx0, 0)
        _front_eye(c, eyes, sx, lx + tz * 0.6, ly, sd)
        c.restore()
    c.restore()

    # nose & mouth
    nx = 22 * tz + ht * 12
    stroke(c, line((3 + nx, 33), (6 + nx + 4 * tz, 41), (1 + nx, 43)), SKIN_SH, 3.2, sd + 21, 0.3)
    _mouth(c, P, sd, feat, 1 - 0.2 * tz)

    if P["blush"]:
        for sx in (-1, 1):
            fill(c, oval(sx * 34 * (1 - 0.3 * tz * (sx > 0)) + feat, 40, 10, 5), col("#ff8a8a", 0.45))
    c.restore()

    _hair(c, P, ht * 4); c.translate(0, nod * 4)
    fr = [(-60, -44), (-58, 6), (-50, -18), (-43, -8), (-35, -28), (-23, -13), (-14, -32), (-3, -15),
          (8, -34), (18, -12), (28, -30), (38, -14), (47, -28), (59, 4), (62, -44), (50, -72),
          (24, -90), (-2, -94), (-28, -90), (-52, -74)]
    if tz:
        fr = [(px * (1 - 0.12 * tz) + 10 * tz, py) for px, py in fr]
    shape(c, poly(fr), HAIR, 5, sd + 23, off=(0, 0), jit=0.5, corner=1.2)
    for i, (a, b) in enumerate([((-30, -70), (-22, -40)), ((10, -78), (14, -46)), ((36, -66), (40, -40))]):
        stroke(c, line((a[0] + 8 * tz, a[1]), (b[0] + 8 * tz, b[1])), col("#4a5872"), 3, sd + 24 + i, 0.8)
    _cowlick(c, sd, 4 * tz, P["cowlick"])
    c.restore()

    c.save(); c.translate(0, nod * 7)
    b = P["brow"]
    for sx in (-1, 1):
        wsc = wide(sx)
        inner_y = -3 + b
        pts = [(sx * 8, inner_y), (sx * 40, -10 - b * 0.2), (sx * 43, -5 - b * 0.2), (sx * 9, inner_y + 6)]
        pts = [((px - sx * 23) * wsc + sx * 23 + feat, py) for px, py in pts]
        fill(c, poly(pts), HAIR, sd + 29, 0.4)

    if P["helmet"]:
        hm = skia.Path(); hm.moveTo(-86, 2); hm.cubicTo(-92, -160, 92, -160, 86, 2); hm.close()
        shape(c, hm, col("#e53935"), 5, sd + 37, off=(0, 0))
        stroke(c, line((-84, -30), (84, -30)), WHITE, 10, sd + 38, 0.3)
    # half-rim glasses
    c.save()
    c.translate(*P["glasses_off"]); c.translate(0, 25); c.rotate(P["glasses_tilt"]); c.translate(0, -25)
    for sx in (-1, 1):
        wsc = wide(sx)
        c.save()
        c.translate(sx * 23 + feat, 0); c.scale(wsc, 1); c.translate(-sx * 23, 0)
        x0, x1 = sorted((sx * 5, sx * 46))
        lens = rrect(x0, 9, x1, 41, 10)
        c.drawPath(lens, skia.Paint(AntiAlias=True, Color=col("#dff0ff", 0.14)))
        stroke(c, lens, col("#2a2a35", 0.28), 1.5, sd + 30, 0.2)
        top = skia.Path(); top.moveTo(x0 + 1, 13); top.quadTo((x0 + x1) / 2, 5, x1 - 1, 11)
        stroke(c, top, GLASS, 4, sd + 31, 0.3)
        gx = (x0 + x1) / 2 + 8
        stroke(c, line((gx - 2, 34), (gx + 7, 23)), col("#ffffff", 0.6), 2.2, sd + 32, 0.2)
        if not (sx == 1 and tz > 0.35):
            stroke(c, line((sx * 46, 12), (sx * 55, 8)), GLASS, 4, sd + 33, 0.3)
        c.restore()
    br = skia.Path(); br.moveTo(-6 + feat, 15); br.quadTo(feat, 11, 6 + feat, 15)
    stroke(c, br, GLASS, 4, sd + 34, 0.3)
    if tz > 0.35:
        # temple arm running back to the visible ear
        stroke(c, line((-46 + feat * 0.6, 12), (-58 - 4 * tz, 8)), GLASS, 4, sd + 35, 0.3)
    for t in P["things"]:
        if t["k"] == "shades":
            import props
            props.shades_front(c, t, wide, feat)
    c.restore()
    c.restore()

    if P["sweat"]:
        d = skia.Path(); d.moveTo(62, -28); d.cubicTo(52, -10, 56, 2, 63, 2); d.cubicTo(70, 2, 74, -10, 62, -28); d.close()
        shape(c, d, col("#9ad3ff"), 3, sd + 36, off=(0, 0))
    _things(c, P, "head", 1)
    c.restore()

    if P["body"]:
        a1, a2 = P["armL"]
        hands["L"] = _arm(c, shL, a1, a2, sd + 40, P=P, slot="L")
        hands["L_ang"] = a2
        if tz <= 0.2:
            a1, a2 = P["armR"]
            hands["R"] = _arm(c, shR, a1, a2, sd + 41, P=P, slot="R")
        hands["R_ang"] = P["armR"][1]
        _things(c, P, "body", 1)
    c.restore()
    return hands


def _front_eye(c, eyes, sx, lx, ly, sd):
    cx = sx * 23
    t = St.t
    if eyes in ("normal", "wide", "squint"):
        top = {"normal": 6, "wide": 0, "squint": 13}[eyes]
        bot = {"normal": 30, "wide": 34, "squint": 27}[eyes]
        upper = [(sx * 8, 20), (cx, top), (sx * 39, 12)]
        ew = skia.Path()
        ew.moveTo(*upper[0]); ew.quadTo(*upper[1], *upper[2])
        ew.quadTo(sx * 30, bot + 1, cx, bot)
        ew.quadTo(sx * 13, bot - 1, *upper[0]); ew.close()
        fill(c, ew, WHITE)
        c.save(); c.clipPath(ew, doAntiAlias=True)
        ir = 11.5 if eyes != "wide" else 8.5
        ix, iy = cx + lx * 6, 20 + ly * 4
        fill(c, circle(ix, iy, ir), EYE)
        fill(c, oval(ix, iy - ir * 0.45, ir, ir * 0.55), EYE_D)
        fill(c, circle(ix, iy + 0.5, ir * 0.42), col("#151519"))
        fill(c, circle(ix - 3, iy - 3.5, 2.8), WHITE)
        fill(c, circle(ix + 3, iy + 3, 1.4), col("#ffffff", 0.8))
        c.restore()
        lid = skia.Path()
        lid.moveTo(sx * 7, 21); lid.quadTo(*upper[1], sx * 40, 11); lid.lineTo(sx * 44, 8)
        stroke(c, lid, INK, 6.5, sd + 16 + sx, 0.4)
        stroke(c, line((sx * 16, bot - 0.5), (sx * 32, bot - 2)), col("#1d1d26", 0.7), 2.2, sd + 18, 0.3)
    elif eyes == "happy":
        p = skia.Path(); p.moveTo(sx * 9, 23); p.quadTo(cx, 7, sx * 37, 23)
        stroke(c, p, INK, 5.5, sd + 19, 0.4)
    elif eyes == "closed":
        p = skia.Path(); p.moveTo(sx * 9, 18); p.quadTo(cx, 27, sx * 37, 17)
        stroke(c, p, INK, 5, sd + 19, 0.4)
    elif eyes == "spiral":
        p = skia.Path()
        for k in range(40):
            a = k * 0.45
            r = 1 + k * 0.28
            q = (cx + math.cos(a + t * 6 * sx) * r, 19 + math.sin(a + t * 6 * sx) * r)
            p.moveTo(*q) if k == 0 else p.lineTo(*q)
        stroke(c, p, INK, 2.5, sd + 20, 0.2)


# ============================================================ SIDE (profile, facing +x)
def _shoe_side(c, f, color, sd):
    x, y = f
    p = smooth_poly([(x - 18, y - 6), (x - 20, y + 14), (x + 6, y + 18), (x + 44, y + 18), (x + 48, y + 8),
                     (x + 34, y - 2), (x + 12, y - 8)])
    shape(c, p, color, 4.5, sd, off=(0, 0))
    stroke(c, line((x - 18, y + 12), (x + 46, y + 13)), col("#55606f"), 3, sd + 1, 0.4)


def _side(c, P, sd):
    """Profile view facing +x (mirror for left)."""
    hands = {}
    if P["body"]:
        # ---- far arm (darker, a little behind the back)
        a1, a2 = P["armL"] if P["legs_two"] or P["armL"] != DEFAULT["armL"] else (100, 104)
        _upper(c, P)
        _things(c, P, "body", -1)
        hands["far"] = _arm(c, (6, 106), a1, a2, sd + 70, SKIN_FAR, SHIRT_FAR, P, "L")
        c.restore()
        # ---- far leg
        if P["legs_two"]:
            hp = (P["hip"][0] - 6, P["hip"][1] + 226)
            k, f = _leg(P, hp, P["legL"], P["ikL"], P["footL"], P["toeL"], 80, 74, 1)
            limb(c, [hp, k, f], PANTS_FAR, 38, sd + 71)
            _turned(c, (f[0], f[1] + 4), P["toeL"], lambda o: _shoe_side(c, o, SHOE, sd + 72))
        elif P["legs"] == "sit":
            limb(c, [(-2, 226), (74, 232), (76, 316)], PANTS_FAR, 38, sd + 71)
            _shoe_side(c, (78, 324), SHOE, sd + 72)
        else:
            k = _seg((-6, 226), 93, 80); f = _seg(k, 91, 74)
            limb(c, [(-6, 226), k, f], PANTS_FAR, 38, sd + 71)
            _shoe_side(c, (f[0], f[1] + 4), SHOE, sd + 72)
    _upper(c, P)
    if P["body"]:
        # ---- torso with chest + back curve
        torso = smooth_poly([(-16, 86), (14, 86), (32, 96), (46, 124), (44, 172), (40, 232),
                             (-36, 232), (-40, 184), (-42, 132), (-32, 100)])
        shape(c, torso, SHIRT, 5, sd + 1)
        # V-neck dip at the front + collar
        fill(c, poly([(8, 86), (20, 86), (25, 106)]), SKIN, sd + 4, 0.4)
        stroke(c, line((6, 86), (25, 108), (30, 98)), INK, 4, sd + 5, 0.4)
        stroke(c, line((-16, 88), (6, 90)), SHIRT_SH, 3, sd + 6, 0.4)
        # fabric folds
        stroke(c, line((22, 150), (28, 176)), SHIRT_SH, 4, sd + 2, 0.8)
        stroke(c, line((-26, 196), (-20, 226)), SHIRT_SH, 4, sd + 3, 0.8)
        stroke(c, line((-20, 228), (36, 228)), SHIRT_SH, 3, sd + 7, 0.6)
        # ---- near leg
        c.restore()
        if P["legs_two"]:
            hp = (P["hip"][0] + 2, P["hip"][1] + 226)
            k, f = _leg(P, hp, P["legR"], P["ikR"], P["footR"], P["toeR"], 80, 74, 1)
            limb(c, [hp, k, f], PANTS, 40, sd + 73)
            stroke(c, line((k[0] - 2, k[1] - 6), (k[0] + 10, k[1] + 4)), col("#424e60"), 3, sd + 75, 0.5)
            _turned(c, (f[0] + 2, f[1] + 4), P["toeR"], lambda o: _shoe_side(c, o, SHOE, sd + 74))
        elif P["legs"] == "sit":
            limb(c, [(4, 226), (66, 236), (66, 322)], PANTS, 40, sd + 73)
            _shoe_side(c, (68, 330), SHOE, sd + 74)
        else:
            k = _seg((2, 226), 88, 80); f = _seg(k, 92, 74)
            limb(c, [(2, 226), k, f], PANTS, 40, sd + 73)
            stroke(c, line((k[0] - 2, k[1] - 6), (k[0] + 10, k[1] + 4)), col("#424e60"), 3, sd + 75, 0.5)
            _shoe_side(c, (f[0] + 2, f[1] + 4), SHOE, sd + 74)

        _upper(c, P)

    # ---- neck (leans a little forward)
    neck = poly([(-14, 44), (14, 60), (18, 94), (-16, 96)])
    fill(c, neck, SKIN, sd + 7)
    fill(c, poly([(-14, 46), (14, 62), (15, 76), (-14, 68)]), SKIN_SH, sd + 8)
    stroke(c, line((14, 62), (18, 94)), INK, 4.5, sd + 9)
    stroke(c, line((-14, 48), (-16, 96)), INK, 4.5, sd + 10)

    c.save()
    c.translate(0, 40); c.rotate(P["head_tilt"] + P["nod"] * 12); c.translate(0, -40)
    # ---- face profile: forehead, brow ridge, pointed nose, lips, chin, jaw
    face = skia.Path()
    face.moveTo(-46, -40)
    face.cubicTo(-30, -60, 20, -62, 40, -36)      # skull top -> forehead
    face.cubicTo(46, -22, 48, -6, 48, 2)          # forehead -> brow ridge
    face.quadTo(46, 10, 50, 18)                   # eye socket dip -> nose bridge
    face.lineTo(67, 38)                           # nose tip
    face.quadTo(62, 42, 54, 41)                   # under nose
    face.quadTo(57, 45, 55, 48)                   # upper lip
    face.lineTo(51, 50)                           # mouth corner
    face.quadTo(56, 52, 53, 56)                   # lower lip
    face.quadTo(49, 59, 51, 64)                   # dip under lip -> chin
    face.quadTo(52, 72, 40, 73)                   # chin bottom
    face.cubicTo(26, 72, 8, 66, -6, 54)           # jaw line
    face.cubicTo(-22, 42, -44, 30, -48, 6)        # back toward the nape
    face.close()
    shape(c, face, SKIN, 5, sd + 15, off=(0, 0))
    # jaw shadow + nostril
    stroke(c, line((-4, 54), (24, 68)), SKIN_SH, 3, sd + 16, 0.5)
    stroke(c, line((54, 36), (58, 39)), SKIN_SH, 3, sd + 17, 0.3)

    # ---- hair: back mass, layered top spikes, fringe pointing forward, sideburn in front of the ear
    hair = poly([(20, -8), (28, -18), (34, -4), (40, -20), (50, -10), (50, -26), (62, -32), (52, -44), (64, -58),
                 (44, -66), (52, -84), (26, -88), (28, -114), (6, -102), (-8, -124), (-22, -104), (-46, -116),
                 (-50, -92), (-78, -98), (-68, -72), (-94, -62), (-74, -44), (-92, -28), (-70, -18), (-82, 2),
                 (-60, 0), (-64, 24), (-48, 12), (-44, 36), (-32, 16), (-28, -6), (-8, -14), (-2, -8), (2, 18),
                 (8, -4), (14, -14)])
    _hair(c, P)
    shape(c, hair, HAIR, 5, sd + 23, off=(0, 0), jit=0.5, corner=1.2)
    for i, (a, b) in enumerate([((-44, -88), (-24, -54)), ((-6, -90), (8, -56)), ((20, -76), (36, -46)),
                                ((-70, -54), (-48, -28)), ((-52, -14), (-42, 12))]):
        stroke(c, line(a, b), col("#4a5872"), 3, sd + 24 + i, 0.8)
    _cowlick(c, sd, -8, P["cowlick"])
    c.restore()

    # ---- ear with inner detail
    shape(c, oval(-14, 14, 11, 18), SKIN, 4.5, sd + 12, off=(0, 0))
    p = skia.Path(); p.moveTo(-10, 2); p.quadTo(-20, 8, -16, 18); p.quadTo(-12, 24, -10, 22)
    stroke(c, p, SKIN_SH, 3, sd + 14, 0.4)

    # ---- eye (profile, set back from the nose)
    eyes = _eye_kind(P, sd * 0.01)
    if eyes in ("normal", "wide", "squint"):
        top = {"normal": 9, "wide": 4, "squint": 14}[eyes]
        ew = skia.Path()
        ew.moveTo(23, 15); ew.quadTo(30, top, 40, 14)
        ew.quadTo(41, 21, 38, 27); ew.quadTo(30, 30, 25, 25); ew.close()
        fill(c, ew, WHITE)
        c.save(); c.clipPath(ew, doAntiAlias=True)
        ix = 35 + P["look"][0] * 1.5
        iy = 19 + P["look"][1] * 2
        fill(c, oval(ix, iy, 6, 10), EYE)
        fill(c, oval(ix, iy - 5, 6, 5), EYE_D)
        fill(c, oval(ix + 1, iy, 2.6, 5), col("#151519"))
        fill(c, circle(ix - 1.5, iy - 4, 2), WHITE)
        c.restore()
        lid = skia.Path(); lid.moveTo(41, 13); lid.quadTo(30, top - 2, 21, 13); lid.lineTo(15, 8)
        stroke(c, lid, INK, 6, sd + 18, 0.4)
        stroke(c, line((22, 12), (16, 14)), INK, 3, sd + 19, 0.3)   # lower lash flick
        stroke(c, line((28, 28), (37, 27)), col("#1d1d26", 0.7), 2.2, sd + 20, 0.3)
    elif eyes == "happy":
        p = skia.Path(); p.moveTo(23, 22); p.quadTo(31, 8, 40, 20)
        stroke(c, p, INK, 5.5, sd + 18, 0.4)
    else:
        p = skia.Path(); p.moveTo(23, 17); p.quadTo(31, 25, 40, 16)
        stroke(c, p, INK, 5, sd + 18, 0.4)
    # ---- brow (visible under the fringe)
    b = P["brow"]
    fill(c, poly([(20, -2 + b * 0.3), (44, -6 + b * 0.6), (46, -1 + b * 0.6), (21, 4 + b * 0.3)]), HAIR, sd + 29, 0.4)

    # ---- half-rim glasses in profile: lens edge, top bar, temple arm hooked over the ear
    c.save()
    c.translate(*P["glasses_off"]); c.translate(0, 10); c.rotate(P["glasses_tilt"]); c.translate(0, -10)
    lens = skia.Path(); lens.moveTo(45, 9); lens.quadTo(50, 24, 46, 39); lens.quadTo(43, 24, 45, 9); lens.close()
    c.drawPath(lens, skia.Paint(AntiAlias=True, Color=col("#dff0ff", 0.25)))
    stroke(c, lens, col("#2a2a35", 0.35), 1.5, sd + 30, 0.2)
    stroke(c, line((40, 10), (49, 8)), GLASS, 5, sd + 31, 0.3)
    stroke(c, line((41, 11), (0, 6), (-12, -3)), GLASS, 4, sd + 33, 0.3)
    stroke(c, line((-12, -3), (-22, 4), (-24, 14)), GLASS, 3.5, sd + 34, 0.3)
    stroke(c, line((44, 32), (47, 22)), col("#ffffff", 0.7), 2, sd + 32, 0.2)
    for t in P["things"]:
        if t["k"] == "shades":
            import props
            props.shades_side(c, t)
    c.restore()

    # ---- mouth (the lips are part of the silhouette)
    m = P["mouth"]
    if m in ("open", "o"):
        h = (6 if m == "open" else 4) * (1 + P["mouth_open"] * 0.5)
        shape(c, smooth_poly([(44, 49), (54, 46), (55, 49 + h), (46, 50 + h)]), col("#8a2424"), 3, sd + 22, off=(0, 0))
    elif m == "grin":
        shape(c, smooth_poly([(40, 47), (54, 47), (52, 55), (44, 54)]), col("#9b2b2b"), 3, sd + 22, off=(0, 0))
        fill(c, poly([(42, 48), (53, 48), (52, 51), (43, 51)]), WHITE)
    elif m == "smile":
        p = skia.Path(); p.moveTo(42, 46); p.quadTo(46, 51, 52, 50)
        stroke(c, p, INK, 3.5, sd + 22, 0.3)
    elif m == "frown":
        p = skia.Path(); p.moveTo(42, 53); p.quadTo(46, 49, 52, 50)
        stroke(c, p, INK, 3.5, sd + 22, 0.3)
    else:
        stroke(c, line((44, 50), (52, 50)), INK, 3.5, sd + 22, 0.3)
    if P["blush"]:
        fill(c, oval(28, 40, 9, 5), col("#ff8a8a", 0.45))
    if P["sweat"]:
        d = skia.Path(); d.moveTo(-36, -34); d.cubicTo(-46, -16, -42, -4, -35, -4); d.cubicTo(-28, -4, -24, -16, -36, -34); d.close()
        shape(c, d, col("#9ad3ff"), 3, sd + 36, off=(0, 0))
    _things(c, P, "head", 1)
    c.restore()

    if P["body"]:
        a1, a2 = P["armR"] if P["legs_two"] or P["armR"] != DEFAULT["armR"] else (94, 84)
        hands["R"] = _arm(c, (-4, 108), a1, a2, sd + 41, P=P, slot="R")
        hands["R_ang"] = a2
        _things(c, P, "body", 1)
    c.restore()
    return hands


# ============================================================ BACK
def _back(c, P, sd):
    hands = {}
    if P["body"]:
        _legs_two(c, P, sd, True, 0) if P["legs_two"] else _legs_front(c, P, sd, back=True)
    _upper(c, P)
    if P["body"]:
        _things(c, P, "body", -1)
        torso = smooth_poly([(-20, 84), (-52, 92), (-66, 112), (-60, 170), (-56, 232),
                             (56, 232), (60, 170), (66, 112), (52, 92), (20, 84)])
        shape(c, torso, SHIRT, 5, sd + 1)
        p = skia.Path(); p.moveTo(-20, 86); p.quadTo(0, 96, 20, 86)
        stroke(c, p, INK, 4.5, sd + 5)
        stroke(c, line((0, 120), (0, 140)), SHIRT_SH, 3.5, sd + 2, 0.8)
        stroke(c, line((-34, 190), (-26, 224)), SHIRT_SH, 4, sd + 3, 0.8)
        stroke(c, line((30, 170), (24, 204)), SHIRT_SH, 4, sd + 4, 0.8)
    _neck(c, sd)
    c.save()
    c.translate(0, 40); c.rotate(P["head_tilt"]); c.translate(0, -40)
    skull = smooth_poly([(-56, -40), (-56, 10), (-40, 44), (0, 54), (40, 44), (56, 10), (56, -40)])
    shape(c, skull, SKIN, 5, sd + 15, off=(0, 0))
    hair = poly([(-58, 14), (-66, -4), (-80, -14), (-68, -30), (-84, -48), (-66, -58), (-74, -82), (-50, -84),
                 (-44, -106), (-24, -96), (-8, -116), (8, -100), (30, -112), (40, -90), (66, -92), (64, -66),
                 (84, -56), (68, -36), (80, -18), (64, -6), (58, 14), (52, 30), (40, 26), (34, 46), (20, 34),
                 (8, 50), (-6, 34), (-20, 48), (-30, 28), (-42, 40), (-50, 24)])
    _hair(c, P)
    shape(c, hair, HAIR, 5, sd + 11, off=(0, 0), jit=0.6, corner=1.2)
    for i, (a, b) in enumerate([((-40, -70), (-30, -20)), ((0, -88), (4, -30)), ((36, -72), (30, -20)),
                                ((-20, -40), (-14, 10)), ((22, -40), (18, 14))]):
        stroke(c, line(a, b), col("#4a5872"), 3, sd + 24 + i, 0.8)
    _cowlick(c, sd, 0, P["cowlick"])
    c.restore()
    # ears poke out on both sides, glasses arms hooked over them
    for sx in (-1, 1):
        shape(c, oval(sx * 62, 10, 10, 17), SKIN, 4.5, sd + 12 + sx, off=(0, 0))
        stroke(c, line((sx * 54, 8), (sx * 64, 2), (sx * 68, 14)), GLASS, 4, sd + 33 + sx, 0.3)
    _things(c, P, "head", 1)
    c.restore()
    if P["body"]:
        # in back view the character's right arm is on the viewer's right
        for side, sh, (a1, a2) in (("L", (-58, 106), P["armL"]), ("R", (58, 106), P["armR"])):
            hands[side] = _arm(c, sh, a1, a2, sd + 40 + (side == "R"), P=P, slot=side)
            hands[side + "_ang"] = a2
        _things(c, P, "body", 1)
    c.restore()
    return hands
