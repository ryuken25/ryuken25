"""Logi's sound identity, synthesized from nothing. No samples, no recordings.

  python make_sfx.py <scratch dir>

needs numpy, scipy, numba, ffmpeg. Writes <scratch>/wav/*.wav, public/logi/sfx/logi.mp3 and ../sprite.ts.
Palette: toy marimba (C major pentatonic), rubber and wood knocks, marker paper noise, and one formant voice.
"""
import pathlib
import subprocess
import sys

import numpy as np
from numba import njit
from scipy.io import wavfile
from scipy.signal import butter, lfilter, sosfilt

SR = 48000
TAU = 2 * np.pi
ROOT = pathlib.Path(__file__).resolve().parents[4]
rng = np.random.default_rng(7)

# ---------- small toolbox ----------


def n(d):
    return int(d * SR)


def T(d):
    return np.arange(n(d)) / SR


def noise(d):
    return rng.standard_normal(n(d))


def curve(d, pts, smooth=True):
    """breakpoints (time, value), eased between points"""
    x = T(d)
    ts, vs = np.array([p[0] for p in pts]), np.array([p[1] for p in pts], float)
    i = np.clip(np.searchsorted(ts, x, "right") - 1, 0, len(ts) - 2)
    u = np.clip((x - ts[i]) / np.maximum(ts[i + 1] - ts[i], 1e-6), 0, 1)
    if smooth:
        u = u * u * (3 - 2 * u)
    return vs[i] + (vs[i + 1] - vs[i]) * u


def osc(f, shape="sin"):
    ph = np.cumsum(f) / SR
    if shape == "tri":
        return 2 * np.abs(2 * (ph % 1) - 1) - 1
    if shape == "soft":  # a rounded, slightly hollow tone
        return np.sin(TAU * ph) + 0.22 * np.sin(2 * TAU * ph) + 0.12 * np.sin(3 * TAU * ph)
    return np.sin(TAU * ph)


def filt(x, kind, f, order=2):
    return sosfilt(butter(order, f, kind, fs=SR, output="sos"), x)


@njit(cache=True)
def _reson(x, f, bw, sr):
    y = np.zeros_like(x)
    y1 = y2 = 0.0
    for i in range(len(x)):
        r = np.exp(-np.pi * bw[i] / sr)
        c = -r * r
        b = 2 * r * np.cos(2 * np.pi * f[i] / sr)
        v = (1 - b - c) * x[i] + b * y1 + c * y2
        y2, y1 = y1, v
        y[i] = v
    return y


@njit(cache=True)
def _svf(x, f, q, sr):
    """sweeping band pass"""
    y = np.zeros_like(x)
    a = b = 0.0
    for i in range(len(x)):
        g = np.tan(np.pi * min(f[i], sr * 0.45) / sr)
        k = 1 / q
        h = (x[i] - (k + g) * a - b) / (1 + g * (g + k))
        bp = g * h + a
        a = g * h + bp
        lp = g * bp + b
        b = g * bp + lp
        y[i] = bp * k
    return y


def sweep(x, f, q=1.2):
    return _svf(x, f, q, SR)


def dec(d, tau, att=0.002):
    t = T(d)
    return np.exp(-t / tau) * np.clip(t / att, 0, 1)


def mix(d, *parts):
    """parts: (start seconds, signal, gain)"""
    out = np.zeros(n(d))
    for at, sig, g in parts:
        i = n(at)
        m = min(len(sig), len(out) - i)
        if m > 0:
            out[i : i + m] += sig[:m] * g
    return out


NOTE = {k: 261.63 * 2 ** (s / 12) for k, s in dict(C4=0, D4=2, E4=4, G4=7, A4=9, C5=12, D5=14, E5=16, G5=19, A5=21, C6=24, E6=28, G6=31).items()}


def bar(f, d=0.35, tau=0.09, bright=1.0):
    """toy marimba bar: fundamental, the 4th and 10th partials of a tuned bar, a felt knock"""
    if isinstance(f, str):
        f = NOTE[f]
    t = T(d)
    s = np.sin(TAU * f * t) * np.exp(-t / tau)
    s += bright * 0.28 * np.sin(TAU * f * 3.93 * t) * np.exp(-t / (tau * 0.3))
    s += bright * 0.07 * np.sin(TAU * f * 9.2 * t) * np.exp(-t / (tau * 0.12))
    s += 0.12 * filt(noise(d), "low", 2500) * np.exp(-t / 0.004)
    return s * np.clip(t / 0.0015, 0, 1) * np.clip((d - t) / 0.05, 0, 1)


def knock(f, d=0.12, tau=0.02, drop=0.5, nz=0.25, nf=1800):
    """rubber sole / wood knock: a sine that drops in pitch plus a soft scuff"""
    t = T(d)
    s = osc(f * (1 + drop * np.exp(-t / 0.012))) * np.exp(-t / tau)
    s += nz * filt(noise(d), "low", nf) * np.exp(-t / (tau * 0.5))
    return s * np.clip(t / 0.0012, 0, 1)


def grains(d, count, lo, hi, len_=(0.002, 0.012), env=None):
    """paper: many tiny crackles of band noise"""
    out = np.zeros(n(d))
    for _ in range(count):
        L = rng.uniform(*len_)
        g = noise(L) * np.hanning(n(L)) * rng.uniform(0.2, 1) ** 2
        i = rng.integers(0, max(1, len(out) - len(g)))
        out[i : i + len(g)] += g * (1 if env is None else env[i])
    return filt(filt(out, "high", lo), "low", hi)


# ---------- effects ----------


def fx_step(i=0):
    return knock([150, 172][i], 0.09, 0.016, 0.7, 0.35, 1500 + 300 * i)


def fx_stepRun(i=0):
    d = 0.08
    return knock([215, 245][i], d, 0.012, 0.6, 0.45, 2600) + 0.12 * filt(noise(d), "high", 2500) * dec(d, 0.008)


def fx_prep():  # a coil being wound: pitch squeezes down, tiny ratchet
    d = 0.26
    s = osc(curve(d, [(0, 330), (0.2, 190), (0.26, 215)]), "soft") * curve(d, [(0, 0), (0.03, 0.8), (0.18, 1), (0.26, 0)])
    s *= 0.75 + 0.25 * osc(np.full(n(d), 34.0))
    return s


def fx_whoosh():
    d = 0.34
    e = curve(d, [(0, 0), (0.13, 1), (0.34, 0)])
    s = sweep(noise(d), curve(d, [(0, 500), (0.15, 1900), (0.34, 800)]), 1.6) * e**1.5
    return s + 0.10 * osc(curve(d, [(0, 260), (0.2, 620), (0.34, 700)])) * e


def fx_whistle():  # slide whistle going down
    d = 1.05
    vib = 1 + 0.014 * np.sin(TAU * 7 * T(d)) * curve(d, [(0, 0), (0.4, 1), (1.05, 1.6)])
    f = curve(d, [(0, 1500), (0.12, 1620), (1.05, 520)]) * vib
    e = curve(d, [(0, 0), (0.05, 1), (0.8, 0.8), (1.05, 0)])
    return (osc(f) + 0.06 * osc(2 * f) + 0.10 * sweep(noise(d), f, 8)) * e


def fx_panic():  # legs pedalling in the air: fast wooden trill that climbs
    d = 0.72
    parts, t, i = [], 0.0, 0
    while t < d - 0.08:
        f = [392, 523.25][i % 2] * 2 ** (t / d * 0.6)
        parts.append((t, bar(f, 0.1, 0.028, 0.7), 0.7 + 0.3 * (i % 2)))
        t += 0.058 - 0.014 * t / d
        i += 1
    return mix(d, *parts)


def fx_landSoft():
    d = 0.16
    return knock(125, d, 0.032, 0.8, 0.35, 900) + 0.10 * filt(noise(d), "band", [900, 3500]) * curve(d, [(0, 0), (0.02, 1), (0.16, 0)])


def fx_landHeavy():  # rubber thud, then a wobble like a dropped ruler
    d = 0.52
    t = T(d)
    s = knock(88, d, 0.075, 1.5, 0.6, 700)
    w = osc(curve(d, [(0, 240), (0.52, 130)]) * (1 + 0.16 * np.sin(TAU * curve(d, [(0, 13), (0.52, 24)]) * t)), "soft")
    s += 0.33 * w * curve(d, [(0, 0), (0.05, 0), (0.09, 1), (0.52, 0)]) ** 1.3
    return s + 0.25 * mix(d, (0.012, knock(260, 0.1, 0.02), 1))


def fx_skid():  # sneaker squeak: two unstable tones over scuff noise
    d = 0.38
    t = T(d)
    f = curve(d, [(0, 980), (0.08, 1240), (0.38, 820)]) * (1 + 0.03 * np.sin(TAU * 47 * t))
    e = curve(d, [(0, 0), (0.03, 1), (0.22, 0.7), (0.38, 0)])
    return (0.42 * osc(f, "tri") * (0.6 + 0.4 * np.sin(TAU * 31 * t)) + 0.55 * sweep(noise(d), f * 1.6, 1.5)) * e


def fx_glasses():  # two plastic ticks and a small glint
    d = 0.42
    return mix(d, (0, knock(1500, 0.05, 0.006, 0.2, 0.5, 5000), 0.5), (0.07, knock(1900, 0.05, 0.006, 0.2, 0.5, 5000), 0.6),
               (0.1, bar(NOTE["G6"], 0.32, 0.07, 0.4), 0.5), (0.13, bar(NOTE["C6"] * 2, 0.28, 0.06, 0.2), 0.28))


def fx_paper():
    d = 0.36
    e = np.abs(curve(d, [(0, 0), (0.07, 1), (0.16, 0.25), (0.24, 0.8), (0.36, 0)]))
    return grains(d, 170, 1300, 8500, env=e) + 0.22 * filt(noise(d), "band", [1800, 6000]) * e


def fx_envelope():  # flap tears open upward, card slides out with a small pop
    d = 0.52
    e = curve(d, [(0, 0), (0.05, 0.7), (0.2, 1), (0.25, 0.05), (0.52, 0)])
    zip_ = sweep(grains(d, 260, 700, 9000, (0.002, 0.006), e), curve(d, [(0, 1300), (0.22, 4800), (0.52, 4800)]), 0.9)
    e2 = curve(d, [(0, 0), (0.25, 0), (0.33, 1), (0.46, 0), (0.52, 0)])
    return 1.6 * zip_ + 0.35 * filt(noise(d), "band", [1200, 4200]) * e2 + mix(d, (0.4, pop(520, 980, 0.08), 0.45))


def fx_notebook():  # cover thump, then two pages
    d = 0.46
    e = curve(d, [(0, 0), (0.05, 1), (0.13, 0.1), (0.2, 0.1), (0.27, 0.9), (0.46, 0)])
    return mix(d, (0, knock(180, 0.12, 0.022, 0.5, 0.5, 1400), 0.55)) + 0.9 * grains(d, 180, 1000, 6500, env=e) + 0.2 * filt(noise(d), "band", [1300, 4200]) * e


def fx_pencil():  # four quick strokes
    d = 0.56
    out = np.zeros(n(d))
    for at, L, f in [(0, 0.11, 2700), (0.13, 0.08, 3300), (0.23, 0.13, 2500), (0.39, 0.15, 3000)]:
        s = sweep(noise(L), curve(L, [(0, f), (L, f * 1.25)]), 2.2) * np.sin(np.pi * T(L) / L) ** 0.8
        s *= 0.65 + 0.35 * np.sign(np.sin(TAU * 85 * T(L)))
        out += mix(d, (at, s, 1))
    return filt(out, "low", 7000)


def fx_chime():  # realization
    d = 0.75
    return mix(d, (0, bar("G5", 0.3, 0.07), 0.6), (0.085, bar("C6", 0.65, 0.17), 1), (0.095, bar("E6", 0.6, 0.15, 0.5), 0.45))


def fx_growl():  # stomach: a bubbling low resonance
    d = 0.95
    t = T(d)
    rate = curve(d, [(0, 17), (0.35, 29), (0.6, 21), (0.95, 12)])
    src = np.maximum(0, osc(rate)) ** 2 * (0.7 + 0.3 * osc(curve(d, [(0, 95), (0.4, 128), (0.95, 70)]), "tri"))
    f = curve(d, [(0, 190), (0.25, 330), (0.5, 230), (0.68, 410), (0.95, 170)]) * (1 + 0.08 * np.sin(TAU * 5.3 * t))
    src = filt(src + 0.12, "low", 160)
    s = osc(f, "soft") * src + 0.6 * filt(sweep(noise(d) * src, f * 2, 4), "low", 1400)
    return s * curve(d, [(0, 0), (0.12, 0.8), (0.4, 1), (0.52, 0.5), (0.68, 0.9), (0.95, 0)])


def fx_shutter():
    d = 0.17
    a = knock(900, 0.05, 0.006, 0.4, 1.4, 6000)
    return mix(d, (0, a, 0.8), (0.03, filt(noise(0.05), "band", [2500, 7000]) * np.hanning(n(0.05)), 0.22), (0.082, knock(620, 0.07, 0.009, 0.4, 1.3, 4500), 1))


def fx_clapper():
    d = 0.24
    t = T(d)
    s = filt(noise(d), "band", [700, 5200]) * np.exp(-t / 0.011) + 0.9 * np.sin(TAU * 780 * t) * np.exp(-t / 0.02) + 0.6 * np.sin(TAU * 1240 * t) * np.exp(-t / 0.014)
    s *= np.clip(t / 0.0012, 0, 1)
    return s + 0.09 * filt(noise(d), "band", [500, 2500]) * np.exp(-t / 0.06)


def fx_scan():  # polite scanner: two soft beeps up
    d = 0.24
    b = lambda f, L: osc(np.full(n(L), f), "soft") * curve(L, [(0, 0), (0.008, 1), (L - 0.03, 0.8), (L, 0)])
    return mix(d, (0, b(NOTE["A5"], 0.07), 0.6), (0.09, b(NOTE["E6"], 0.14), 0.8))


def fx_ordered():  # C E G C, last note rings
    d = 0.85
    return mix(d, (0, bar("C5", 0.3), 0.8), (0.09, bar("E5", 0.3), 0.8), (0.18, bar("G5", 0.3), 0.85), (0.29, bar("C6", 0.56, 0.16), 1))


def fx_celebrate():  # quick fanfare with paper confetti
    d = 1.05
    seq = [(0, "G4", 0.7), (0.085, "C5", 0.75), (0.17, "E5", 0.8), (0.255, "G5", 0.85), (0.40, "E5", 0.7), (0.485, "C6", 1), (0.49, "E6", 0.45), (0.49, "G5", 0.45)]
    s = mix(d, *[(a, bar(k, 0.55, 0.15 if a > 0.45 else 0.08), g) for a, k, g in seq])
    e = curve(d, [(0, 0), (0.46, 0), (0.54, 1), (1.05, 0)])
    return s + 0.55 * grains(d, 150, 2500, 9000, (0.001, 0.005), e)


def fx_confused():  # a question in marimba with a bend at the end
    d = 0.68
    L = 0.32
    bend = osc(curve(L, [(0, 392), (0.06, 370), (0.32, 523)]), "soft") * curve(L, [(0, 0), (0.015, 1), (0.2, 0.6), (0.32, 0)])
    return mix(d, (0, bar("E4", 0.3, 0.08), 0.9), (0.16, bar(NOTE["E4"] * 2 ** (-1 / 12), 0.3, 0.08), 0.9), (0.34, bend, 0.7))


def pop(f0, f1, d=0.1):
    return osc(curve(d, [(0, f0), (d * 0.7, f1), (d, f1)], False)) * dec(d, d * 0.28, 0.003)


def fx_pop():
    return pop(330, 1150, 0.11)


def fx_poof():  # soft cloud with a tiny pop inside
    d = 0.4
    e = curve(d, [(0, 0), (0.025, 1), (0.12, 0.45), (0.4, 0)])
    return sweep(noise(d), curve(d, [(0, 1500), (0.4, 420)]), 0.7) * e + mix(d, (0, pop(240, 620, 0.12), 0.35))


def fx_wake():  # a stretch upward and a bright blink
    d = 0.5
    f = curve(d, [(0, 250), (0.2, 300), (0.34, 700), (0.5, 720)])
    s = osc(f, "soft") * curve(d, [(0, 0), (0.08, 0.6), (0.3, 0.9), (0.38, 0), (0.5, 0)])
    return 0.6 * s + mix(d, (0.32, bar("G5", 0.18, 0.05), 0.5), (0.37, bar("C6", 0.13, 0.04), 0.6))


def fx_fly():  # paper plane pass with a rising flutter
    d = 0.9
    t = T(d)
    e = curve(d, [(0, 0), (0.35, 1), (0.9, 0)])
    flut = 0.62 + 0.38 * np.sin(TAU * np.cumsum(curve(d, [(0, 11), (0.9, 24)])) / SR)
    s = sweep(noise(d), curve(d, [(0, 450), (0.45, 1700), (0.9, 2600)]), 1.6) * e * flut
    tone = osc(curve(d, [(0, 262), (0.9, 1046)]) * (1 + 0.012 * np.sin(TAU * 8 * t)), "soft")
    return s + 0.16 * tone * e


# ---------- the voice: one throat, eight words ----------
# Klatt style source and filter. The same head size (formant scale), glottis and breath are used for every word.

HEAD = 1.13  # a small head: formants a little above an adult man
VOW = {
    "a": (780, 1250, 2600), "uh": (640, 1190, 2450), "e": (480, 1950, 2600), "eh": (570, 1800, 2550), "o": (480, 880, 2450),
    "u": (330, 850, 2300), "w": (300, 640, 2250), "y": (290, 2200, 2950), "m": (270, 1050, 2200), "sh": (330, 1700, 2500),
}


def say(d, f0, vowels, voiced, breath=((0, 0.0), (9, 0.0)), fric=(), nasal=False):
    """f0: Hz points. vowels: (time, key). voiced/breath: amplitude points. fric: (start, len, freq, q, gain)"""
    t = T(d)
    f = curve(d, f0)
    f = f * (1 + 0.006 * np.sin(TAU * 5.6 * t) + 0.004 * filt(noise(d), "low", 30) * 10)
    ph = (np.cumsum(f) / SR) % 1
    # rounded glottal pulse (Rosenberg), differentiated: warm, no buzz
    op, cl = 0.44, 0.11
    g = np.where(ph < op, 0.5 * (1 - np.cos(np.pi * ph / op)), np.where(ph < op + cl, np.cos(np.pi / 2 * (ph - op) / cl), 0))
    src = np.append(np.diff(g), 0) * 60
    src = src + 0.9 * filt(src, "high", 1500, 1)  # presence, so the vowels read on small speakers
    va, ba = curve(d, voiced), curve(d, breath)
    x = src * va + 0.24 * noise(d) * (ba + 0.05 * va * (ph < op))
    for i, bw in enumerate((85, 105, 150)):
        x = _reson(x, curve(d, [(a, VOW[k][i] * HEAD) for a, k in vowels]), np.full(n(d), bw * (1.7 if nasal else 1.0)), SR)
    x = _reson(x, np.full(n(d), 3650.0 * HEAD), np.full(n(d), 260.0), SR)
    if nasal:
        x = filt(x, "low", 1500, 1)
    x = x + 0.10 * osc(f) * va  # a little chest so small speakers keep the pitch
    # a harmonic that crosses a formant makes the level jump: follow the intended envelope instead
    env = np.sqrt(filt(np.pad(x * x, (0, n(0.02))), "low", 25, 1)[n(0.006) : n(0.006) + len(x)].clip(1e-12))
    want = np.maximum(va, 0.28 * np.minimum(ba, 1.4))
    x = x * (want / (env + 0.02 * env.max())) ** 0.8
    x = x / (np.max(np.abs(x)) + 1e-9)
    for a, L, ff, q, amp in fric:
        x = x + mix(d, (a, sweep(noise(L), np.full(n(L), float(ff)), q) * np.sin(np.pi * np.clip(T(L) / L, 0, 1)) ** 0.7, amp))
    return x


def vox_voxHup():
    s = say(0.30, [(0, 235), (0.07, 245), (0.19, 385), (0.3, 400)], [(0, "uh"), (0.15, "uh"), (0.2, "u"), (0.3, "u")],
            [(0, 0), (0.05, 0.05), (0.085, 1), (0.17, 0.95), (0.195, 0), (0.3, 0)], [(0, 0), (0.03, 1), (0.08, 0.3), (0.12, 0), (0.3, 0)])
    return s + mix(0.30, (0.235, pop(210, 420, 0.05), 0.22), (0.235, filt(noise(0.03), "low", 2200) * np.exp(-T(0.03) / 0.006), 0.14))


def vox_voxEh():
    return say(0.36, [(0, 235), (0.09, 225), (0.33, 400), (0.36, 405)], [(0, "eh"), (0.12, "eh"), (0.36, "e")],
               [(0, 0), (0.03, 0.85), (0.22, 1), (0.36, 0)], [(0, 0.1), (0.36, 0.5)])


def vox_voxWah():
    return say(0.46, [(0, 260), (0.1, 440), (0.22, 455), (0.46, 285)], [(0, "w"), (0.05, "w"), (0.13, "a"), (0.46, "a")],
               [(0, 0), (0.04, 0.6), (0.13, 1), (0.28, 0.9), (0.46, 0)], [(0, 0), (0.2, 0.3), (0.46, 0.8)])


def vox_voxWhoa():
    return say(0.66, [(0, 230), (0.16, 380), (0.3, 340), (0.42, 375), (0.66, 210)], [(0, "w"), (0.07, "w"), (0.2, "o"), (0.4, "o"), (0.56, "uh"), (0.66, "uh")],
               [(0, 0), (0.05, 0.6), (0.18, 1), (0.42, 0.9), (0.66, 0)], [(0, 0.5), (0.1, 0.2), (0.4, 0.2), (0.66, 0.7)])


def vox_voxOof():
    return say(0.38, [(0, 330), (0.06, 310), (0.24, 190), (0.38, 180)], [(0, "uh"), (0.05, "u"), (0.38, "u")],
               [(0, 0), (0.018, 1), (0.14, 0.8), (0.23, 0), (0.38, 0)], [(0, 0.3), (0.2, 0.5), (0.38, 0)], [(0.17, 0.2, 3000, 0.6, 0.07)])


def vox_voxHmm():
    return say(0.62, [(0, 235), (0.18, 205), (0.38, 225), (0.5, 262), (0.62, 255)], [(0, "m"), (0.62, "m")],
               [(0, 0), (0.07, 0.8), (0.2, 0.75), (0.42, 1), (0.62, 0)], [(0, 0.6), (0.08, 0.1), (0.62, 0.1)], nasal=True)


def vox_voxAha():
    return say(0.54, [(0, 240), (0.11, 250), (0.22, 330), (0.32, 430), (0.42, 415), (0.54, 320)], [(0, "uh"), (0.12, "a"), (0.54, "a")],
               [(0, 0), (0.025, 0.75), (0.09, 0.7), (0.135, 0.05), (0.175, 0.05), (0.225, 1), (0.36, 0.95), (0.54, 0)],
               [(0, 0), (0.09, 0.2), (0.15, 1.2), (0.21, 0.4), (0.3, 0.1), (0.54, 0.5)])


def vox_voxYosh():
    return say(0.50, [(0, 250), (0.12, 390), (0.2, 375), (0.3, 270), (0.5, 260)], [(0, "y"), (0.05, "y"), (0.14, "o"), (0.24, "o"), (0.31, "sh"), (0.5, "sh")],
               [(0, 0), (0.035, 0.7), (0.12, 1), (0.23, 0.9), (0.295, 0), (0.5, 0)], fric=[(0.225, 0.265, 3300, 1.8, 0.20)])


# sigh and snore come from the same throat, so they are clearly him


def fx_sigh():
    return say(0.85, [(0, 300), (0.2, 285), (0.6, 185), (0.85, 170)], [(0, "a"), (0.25, "a"), (0.6, "uh"), (0.85, "uh")],
               [(0, 0), (0.12, 0.35), (0.25, 0.4), (0.6, 0.05), (0.85, 0)], [(0, 0), (0.15, 1.4), (0.35, 2.2), (0.85, 0)])


def fx_snore():  # purr in, little whistle out
    d = 1.35
    t = T(d)
    e1 = curve(d, [(0, 0), (0.35, 1), (0.6, 0), (1.35, 0)])
    pulse = np.maximum(0, np.sin(TAU * np.cumsum(curve(d, [(0, 24), (0.6, 33), (1.35, 33)])) / SR)) ** 1.5
    s = sweep(noise(d), curve(d, [(0, 380), (0.55, 620), (1.35, 620)]), 1.8) * pulse * e1
    s += 0.35 * osc(curve(d, [(0, 105), (0.6, 135), (1.35, 135)]), "soft") * pulse * e1
    e2 = curve(d, [(0, 0), (0.75, 0), (0.95, 1), (1.35, 0)])
    f = curve(d, [(0, 900), (0.75, 900), (1.35, 660)]) * (1 + 0.01 * np.sin(TAU * 6 * t))
    return s + (0.13 * osc(f) + 0.12 * sweep(noise(d), f, 5)) * e2


# ---------- levels ----------

_K1 = ([1.53512485958697, -2.69169618940638, 1.19839281085285], [1.0, -1.69065929318241, 0.73248077421585])
_K2 = ([1.0, -2.0, 1.0], [1.0, -1.99004745483398, 0.99007225036621])


def loud(x, win=0.2):
    """loudest 200 ms of the K weighted signal (BS.1770 filter, a shorter window because these are one shots)"""
    y = lfilter(*_K2, lfilter(*_K1, np.pad(x, n(win))))
    c = np.cumsum(y * y)
    return -0.691 + 10 * np.log10(np.max(c[n(win):] - c[: -n(win)]) / n(win) + 1e-12)


FX, VOX, PEAK = -20.0, -22.5, 10 ** (-3.5 / 20)
# quieter on purpose: things that repeat, or that should feel small. dB from the group level
TRIM = dict(step=-8, stepRun=-8, prep=-3, whoosh=-2, whistle=-4, panic=-2, landSoft=-4, landHeavy=0, skid=-4, glasses=-4, paper=-3, notebook=-2,
            pencil=-5, growl=-1, scan=-4, sigh=-4, snore=-6, wake=-2, fly=-3, pop=-3, poof=-2, voxHmm=-1)


def finish(name, x):
    x = filt(x, "high", 60 if name == "landHeavy" else 90)
    i = np.nonzero(np.abs(x) > 0.004 * np.max(np.abs(x)))[0]  # no silence at head or tail
    x = x[max(0, i[0] - 24) : i[-1] + 1].copy()
    a, b = min(48, len(x)), min(n(0.012), len(x))
    x[:a] *= np.linspace(0, 1, a)
    x[-b:] *= np.linspace(1, 0, b) ** 2
    target = (VOX if name.startswith("vox") else FX) + TRIM.get(name, 0)
    x *= 10 ** ((target - loud(x)) / 20)
    pk = np.max(np.abs(x))
    if pk > PEAK:  # soft clip only the very tip of clicks
        k = 0.6 * PEAK
        over = np.abs(x) > k
        x[over] = np.sign(x[over]) * (k + (PEAK - k) * np.tanh((np.abs(x[over]) - k) / (PEAK - k)))
    return x


NAMES = "step stepRun prep whoosh whistle panic landSoft landHeavy skid glasses paper envelope notebook pencil chime growl shutter clapper scan ordered celebrate confused sigh snore wake fly pop poof voxHup voxEh voxWah voxWhoa voxOof voxHmm voxAha voxYosh".split()
TAKES = dict(step=2, stepRun=2)


def render():
    out = {}
    for k in NAMES:
        fn = globals().get("fx_" + k) or globals()["vox_" + k]
        out[k] = [finish(k, fn(i) if k in TAKES else fn()) for i in range(TAKES.get(k, 1))]
    return out


def main():
    tmp = pathlib.Path(sys.argv[1])
    (tmp / "wav").mkdir(parents=True, exist_ok=True)
    gap, pos = 0.05, 0.0
    # one marker click opens the sprite: the player finds it after decoding, which cancels the codec's start delay
    mark = np.zeros(n(0.1))
    mark[: n(0.004)] = 0.8 * np.sin(TAU * 1000 * T(0.004))
    parts, table = [mark], {}
    pos = len(mark)
    for k, takes in render().items():
        for i, x in enumerate(takes):
            table.setdefault(k, []).extend([round(pos / SR, 3), round(len(x) / SR + 0.004, 3)])
            wavfile.write(tmp / "wav" / f"{k}{i or ''}.wav", SR, (x * 32767).astype(np.int16))
            pad = np.zeros(n(gap) + (-(len(x) + n(gap)) % 48))
            parts += [x, pad]
            pos += len(x) + len(pad)
    wavfile.write(tmp / "sprite.wav", SR, (np.concatenate(parts) * 32767).astype(np.int16))
    dst = ROOT / "public/logi/sfx/logi.mp3"
    dst.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", tmp / "sprite.wav", "-ac", "1", "-ar", "24000", "-c:a", "libmp3lame",
                    "-q:a", "6", "-map_metadata", "-1", "-id3v2_version", "0", dst], check=True)
    rows = "\n".join(f"  {k}: [{', '.join(f'{v:g}' for v in vs)}]," for k, vs in table.items())
    (ROOT / "components/logi/audio/sprite.ts").write_text(
        "// Generated by gen/make_sfx.py. Do not edit.\n// name: start and length in seconds inside /logi/sfx/logi.mp3, one pair per take\n"
        f"export const SPRITE: Record<string, number[]> = {{\n{rows}\n}};\n")
    print(dst.stat().st_size, "bytes", round(pos / SR, 2), "s")


if __name__ == "__main__":
    main()
