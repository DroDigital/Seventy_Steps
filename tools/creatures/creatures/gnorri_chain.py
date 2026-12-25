"""
The gnorri's building (docs/creature_models/gnorri.md, Phase 16b; data/foeMovesLesser.ts `gnorri_build`.._3): "build their singular
labyrinths" as a chain of three. The right hand scoops a stone up from beside it and slaps it in place, palm first; the left hand slaps
another beside it; then both go up together, hang there a breath too long, and drive the last one home, the whole body going down after
them onto a knee. Each link ends in the pose the next begins in. All of the staging is invented to fit (the sheet lists it).
"""

from __future__ import annotations

import numpy as np

from gnorri_clips import MOVES
from gnorri_dress import Dress
from gnorri_poses import alive, body, both, bump, point, reach, rest, smooth, tremble
from gnorri_steps import carried, off_ground, plan
from keykit import Clip

UP = dict(elbowL=(0.8, -0.5, -0.45), elbowR=(-0.8, -0.5, -0.45))
SLAP = dict(curl=(-8.0,), thumb=(-12.0,), spread=(8.0,))
CUP = dict(curl=(24.0,), thumb=(2.0,), spread=(0.0,))


def _hand(s, shape):
    return {k + s: v for k, v in shape.items()}


def _cocked(mod, sk, keys, s, place):
    """The `s` hand drawn back beside the ribs, its palm to the front and its fingers up."""
    m = 1.0 if s == 'L' else -1.0
    keys = dict(keys, **{'elbow' + s: np.array([0.55 * m, -0.25, -0.9])}, **_hand(s, SLAP))
    return reach(mod, sk, keys, s, 'palm' + s, np.asarray(place) * [m, 1.0, 1.0], palm=(-0.12 * m, 0.0, 1.0), fingers=(0.25 * m, 1.0, 0.0))


def _slapped(mod, sk, keys, s, place):
    """The `s` palm where the stone goes, flat to the front, its fingers up."""
    m = 1.0 if s == 'L' else -1.0
    keys = dict(keys, **{'elbow' + s: np.array([0.75 * m, -0.6, -0.2])}, **_hand(s, SLAP))
    return reach(mod, sk, keys, s, 'palm' + s, place, palm=(-0.05 * m, -0.05, 1.0), fingers=(0.15 * m, 1.0, 0.1))


def first_end(mod, sk, r):
    """Where the first stone leaves it: the right hand coming off, the left drawn back for the next."""
    keys = body(r, (0.018, -0.075, 0.0), 10.0, 32.0, -3.0, -24.0, -2.0, hangR=(0.06, -0.52, 0.48), elbowR=(-0.8, -0.3, -0.4), curlR=(12.0,),
                finR=(0.6,), finL=(0.55,), sail=(0.4, 0.35, 0.3, 0.3),
                jaw=(7.0, 0.0, 0.0))
    return _cocked(mod, sk, keys, 'L', (0.46, 0.92, 0.20))


def second_end(mod, sk, r):
    """Where the second leaves it: both hands on their way up."""
    keys = body(r, (-0.012, -0.06, 0.0), 5.0, -14.0, 2.0, 10.0, -4.0, finL=(0.8,), finR=(0.8,), sail=(0.3, 0.25, 0.2, 0.2), jaw=(9.0, 0.0, 0.0),
                curlL=(10.0,), curlR=(10.0,),
                elbowL=(0.95, -0.1, -0.3), elbowR=(-0.95, -0.1, -0.3))
    keys = reach(mod, sk, keys, 'L', 'palmL', (0.15, 1.02, 0.80), palm=(-0.5, 0.3, 0.5))
    return reach(mod, sk, keys, 'R', 'palmR', (-0.26, 1.10, 0.70), palm=(0.5, 0.3, 0.5))


def build(sk, mod):
    """The right hand goes down beside it and scoops, comes up cocked at the ribs as the trunk winds (the tell), and slaps the stone in place
    on the step."""
    m = MOVES['gnorri_build']
    hit, n = m['hit'], m['frames']
    h0, h1 = hit['window']
    window, far = m['motion']['window'], m['motion']['distance']
    b = mod.base(sk)
    c = Clip('gnorri_build', n, base=b)
    r = rest(b)
    c.key(0, **r)
    scoop = body(r, (-0.032, -0.125, -0.02), 24.0, -22.0, 5.0, 17.0, 2.0, hangL=(0.14, -0.62, 0.36), finL=(0.4,), finR=(0.6,),
                 sail=(0.5, 0.45, 0.4, 0.35), **_hand('R', CUP))
    scoop = reach(mod, sk, scoop, 'R', 'palmR', (-0.53, 0.26, 0.10), palm=(0.25, 0.75, 0.6))
    c.key(7, ease='smooth', **scoop)
    wind = body(r, (-0.030, -0.065, -0.045), 3.0, -36.0, 4.0, 27.0, -4.0, hangL=(0.12, -0.52, 0.46), elbowL=(0.8, -0.2, -0.4), finL=(0.7,),
                finR=(0.9,), sail=(0.1, 0.12, 0.15, 0.2), jaw=(5.0, 0.0, 0.0),
                morph_breath=(0.5,))
    c.key(15, ease='smooth', **_cocked(mod, sk, wind, 'R', (0.50, 0.96, 0.10)))
    c.key(18, ease='smooth', **_cocked(mod, sk, dict(wind, hips=(-0.02, -0.075, -0.02), hips_rot=(4.0, -9.0, 1.0)), 'R', (0.50, 0.98, 0.10)))
    go = body(r, (-0.005, -0.075, 0.05), 9.0, -18.0, 1.0, 13.0, -5.0, hangL=(0.20, -0.58, 0.30), finL=(0.6,), finR=(0.8,), sail=(0.3, 0.25, 0.2, 0.2),
              jaw=(11.0, 0.0, 0.0))
    c.key(22, ease='in', **_cocked(mod, sk, go, 'R', (0.43, 0.97, 0.62)))
    last = None
    for f in range(h0, h1 + 1, 2):
        p = (f - h0) / (h1 - h0)
        keys = body(r, (0.012 * p, -0.085 - 0.01 * p, 0.085 + 0.02 * p), 14.0, -4.0 + 32.0 * p, -1.0 - 2.0 * p, 2.0 - 20.0 * p, -6.0,
                    hangL=(0.26 + 0.06 * p, -0.62 + 0.08 * p, 0.16 - 0.24 * p), finL=(0.5,),
                    finR=(0.75,), sail=(0.45, 0.4, 0.3, 0.25), jaw=(13.0 - 3.0 * p, 0.0, 0.0), clavR=(0.0, 13.0, 0.0))
        last = _slapped(mod, sk, keys, 'R', (-0.24 + 0.40 * p, 0.90, 1.08 + 0.03 * bump(p)))
        c.key(f, ease='out' if f == h0 else 'linear', **last)
    c.key(n, ease='smooth', **first_end(mod, sk, r))
    plan(c, mod, {'L': [(0, 17, (0.0, 0.0)), (27, n, (0.0, far))], 'R': [(0, 21, (0.0, 0.0)), (36, n, (0.0, far))]}, carried(window, far), lift=0.09,
         push=46.0)
    c.layer(alive(n, depth=0.35, breaths=1, sail=0.04, fan=0.05))
    c.layer(Dress(mod, sk, c, carry=(window, far), ends='on'))
    c.mark(hit0=h0, hit1=h1)
    return c


def build_2(sk, mod, before):
    """The left hand's: already cocked, it goes in as the right foot comes up, and both hands start on their way overhead."""
    m = MOVES['gnorri_build_2']
    hit, n = m['hit'], m['frames']
    h0, h1 = hit['window']
    window, far = m['motion']['window'], m['motion']['distance']
    b = mod.base(sk)
    c = Clip('gnorri_build_2', n, base=b)
    r = rest(b)
    begin = first_end(mod, sk, r)
    c.key(0, **begin)
    wind = body(r, (0.030, -0.070, -0.040), 5.0, 39.0, -4.0, -29.0, -4.0, hangR=(-0.02, -0.56, 0.42), elbowR=(-0.8, -0.3, -0.4), curlR=(16.0,),
                finL=(0.9,), finR=(0.5,), sail=(0.15, 0.15, 0.18, 0.2), jaw=(5.0, 0.0, 0.0))
    c.key(9, ease='smooth', **_cocked(mod, sk, wind, 'L', (0.50, 0.95, 0.09)))
    go = body(r, (0.010, -0.075, 0.035), 9.0, 20.0, -1.0, -14.0, -5.0, hangR=(-0.16, -0.60, 0.28), finL=(0.8,), finR=(0.5,),
              sail=(0.3, 0.25, 0.2, 0.2), jaw=(11.0, 0.0, 0.0))
    c.key(15, ease='in', **_cocked(mod, sk, go, 'L', (0.43, 0.96, 0.55)))
    for f in range(h0, h1 + 1, 2):
        p = (f - h0) / (h1 - h0)
        keys = body(r, (-0.012 * p, -0.085 - 0.01 * p, 0.08 + 0.02 * p), 14.0, 4.0 - 32.0 * p, 1.0 + 2.0 * p, -2.0 + 20.0 * p, -6.0,
                    hangR=(-0.24 - 0.06 * p, -0.62 + 0.06 * p, 0.16 - 0.20 * p), finR=(0.5,),
                    finL=(0.75,), sail=(0.45, 0.4, 0.3, 0.25), jaw=(13.0 - 3.0 * p, 0.0, 0.0), clavL=(0.0, -13.0, 0.0))
        c.key(f, ease='out' if f == h0 else 'linear', **_slapped(mod, sk, keys, 'L', (0.24 - 0.40 * p, 0.90, 1.08 + 0.03 * bump(p))))
    c.key(n, ease='smooth', **second_end(mod, sk, r))
    plan(c, mod, {'R': [(0, 11, (0.0, 0.0)), (20, n, (0.0, far))], 'L': [(0, 22, (0.0, 0.0)), (32, n, (0.0, far))]}, carried(window, far))
    c.layer(alive(n, depth=0.35, breaths=1, seed=1.3, sail=0.04, fan=0.05))
    c.layer(Dress(mod, sk, c, carry=(window, far), before=before, ends='on'))
    c.mark(hit0=h0, hit1=h1)
    return c


def build_3(sk, mod, before):
    """Both hands go up side by side over its head and hang there, a breath late; then the long step, and they come down together, the body
    after them onto a bent knee; it leans on the stone twice to drive it home before it lets go and gets up."""
    m = MOVES['gnorri_build_3']
    hit, n = m['hit'], m['frames']
    h0, h1 = hit['window']
    window, far = m['motion']['window'], m['motion']['distance']
    gone = carried(window, far)
    b = mod.base(sk)
    c = Clip('gnorri_build_3', n, base=b)
    r = rest(b)
    c.key(0, **second_end(mod, sk, r))
    wide = dict(elbowL=(0.95, 0.1, -0.1), elbowR=(-0.95, 0.1, -0.1))
    rise = body(r, (0.0, -0.03, -0.02), -6.0, -8.0, 0.0, 4.0, -9.0, finL=(1.0,), finR=(1.0,), sail=(0.1,) * 4, jaw=(12.0, 0.0, 0.0), curlL=(4.0,),
                curlR=(4.0,), morph_breath=(0.7,), **wide)
    c.key(12, ease='smooth', **both(mod, sk, rise, 'palm', (0.17, 1.52, 0.66), (0.0, 0.35, 1.0)))
    high = dict(rise, **{k: v for k, v in body(r, (0.0, 0.0, -0.045), -18.0, -5.0, 0.0, 3.0, -15.0).items() if k in ('hips', 'hips_rot', 'spine',
                                                                                                                     'chest', 'neck', 'head')},
                clavL=(0.0, 0.0, 17.0), clavR=(0.0, 0.0, -17.0), morph_breath=(1.0,), sail=(0.0,) * 4, finL=(1.12,), finR=(1.12,))
    c.key(23, ease='smooth', **both(mod, sk, high, 'palm', (0.155, 1.80, 0.36), (0.0, 0.5, 1.0)))
    c.key(34, ease='smooth', **both(mod, sk, dict(high, hips=(0.0, 0.004, -0.06)), 'palm', (0.150, 1.83, 0.28), (0.0, 0.5, 1.0)))
    over = body(r, (0.0, -0.07, 0.05), 12.0, 0.0, 0.0, 0.0, 0.0, finL=(0.8,), finR=(0.8,), sail=(0.3, 0.2, 0.1, 0.0), jaw=(20.0, 0.0, 0.0),
                clavL=(0.0, 0.0, 8.0), clavR=(0.0, 0.0, -8.0), curlL=(-4.0,),
                curlR=(-4.0,), **wide)
    c.key(38, ease='in', **both(mod, sk, over, 'palm', (0.15, 1.28, 0.96), (0.0, -0.55, 0.85)))
    flat = dict(curlL=(-6.0,), curlR=(-6.0,), thumbL=(-24.0,), thumbR=(-24.0,), spreadL=(6.0,), spreadR=(6.0,), jaw=(16.0, 0.0, 0.0), finL=(0.5,),
                finR=(0.5,), elbowL=(0.95, 0.35, 0.0), elbowR=(-0.95, 0.35, 0.0))

    def down(f, k):
        keys = body(r, (0.0, -0.21 - 0.06 * k, 0.12 + 0.03 * k), 42.0 + 9.0 * k, 0.0, 0.0, 0.0, -8.0 + 6.0 * k, sail=(0.6 + 0.3 * k,) * 4, **flat)
        return both(mod, sk, keys, 'palm', (0.150, 0.052, 0.95 + far - gone(f)), (0.0, -1.0, 0.05), (0.06, 0.0, 1.0))
    c.key(41, ease='in', **down(41, 0.0))
    for f in range(42, h1 + 1):
        c.key(f, ease='linear', **down(f, (f - 41) / (h1 - 41)))
    held = down(h1, 1.0)
    up = dict(held, hips=np.asarray(held['hips']) + [0.0, 0.026, -0.012], chest=np.asarray(held['chest']) - [4.0, 0.0, 0.0],
              head=np.asarray(held['head']) - [6.0, 0.0, 0.0], sail=(0.45, 0.5, 0.6, 0.7))
    c.key(51, ease='smooth', **up)
    c.key(55, ease='in', **dict(held, hips=np.asarray(held['hips']) + [0.0, -0.008, 0.012], sail=(0.9, 0.85, 0.8, 0.7)))  # leans on it: once
    c.key(59, ease='smooth', **dict(up, hips=np.asarray(up['hips']) - [0.0, 0.016, 0.0]))
    c.key(63, ease='in', **dict(held, sail=(0.7, 0.7, 0.7, 0.7)))  # and again
    c.key(70, ease='smooth', **body(r, (0.0, -0.155, 0.04), 31.0, 2.0, 0.0, -2.0, -2.0, hangL=(0.25, -0.71, 0.31), hangR=(-0.26, -0.70, 0.29),
                                    curlL=(20.0,), curlR=(22.0,), sail=(0.5, 0.5, 0.45, 0.4)))
    c.key(78, ease='smooth', **body(r, (0.0, -0.04, 0.0), 7.0, 1.0, 0.0, 0.0, -3.0, hangL=r['hangL'] + [0.01, 0.02, -0.03],
                                    hangR=r['hangR'] + [-0.01, 0.02, -0.03], sail=(0.25, 0.3, 0.35, 0.4)))
    c.key(n, ease='smooth', **r)
    wrists = {s: point(mod, sk, held, 'wrist' + s) for s in 'LR'}

    def lay(f, ch):
        k = smooth(f - (h1 - 1.0)) * smooth((66.5 - f) / 4.0)
        if k > 0.0:
            for s, p in wrists.items():
                ch['pin' + s] = np.array([*p, k])
        shake = bump((f - 20.0) / 17.0)
        if shake > 0.0:
            tremble(ch, f, 0.006 * shake, rate=1.05)
    c.layer(lay)
    plan(c, mod, {'L': [(0, 33, (0.0, 0.0)), (42, n, (0.0, far))], 'R': [(0, 40, (0.0, 0.0)), (48, 64, (0.0, 0.40)), (75, n, (0.0, far))]}, gone,
         push=60.0, slack=0.06)
    c.layer(alive(n, depth=0.4, breaths=1, seed=0.6, sail=0.05, fan=0.05))
    c.layer(off_ground(mod, sk))
    c.layer(Dress(mod, sk, c, carry=(window, far), before=before))
    c.mark(hit0=h0, hit1=h1)
    return c


def _dress(c):
    return next(fn for fn in c.layers if isinstance(fn, Dress))


def clips(sk, mod):
    one = build(sk, mod)
    two = build_2(sk, mod, _dress(one))
    return [one, two, build_3(sk, mod, _dress(two))]
