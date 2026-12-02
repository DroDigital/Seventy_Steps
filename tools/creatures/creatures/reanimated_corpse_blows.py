"""
The reanimated corpse's blows at close quarters (docs/CREATURE_MODELS.md §8 to §10; its moveset is data/foeMovesLesser.ts, its sheet
docs/creature_models/movesets_phase3.md): each its move's frames, what strikes inside the game's hit sphere on the frames the
simulation opens it (check.py holds both), its feet stepping as the simulation carries it (biped_gait.stepped). The claw: the right
hand's nails drawn down and across ("clawed to death", II). The seize: both hands up before its chest, thrust out at the height of a
man's shoulders as its painted attack has them, closed, and torn back ("sprang at him and tore him to pieces", VI). The batter: both
fists hammered down as on a door ("the steady rattling at the back door", III), then the head beaten in ("it beat its head against
the walls", II). What it does from afar is in reanimated_corpse_far.py.
"""

from __future__ import annotations

from math import pi, radians, sin

import numpy as np

import biped_gait as gaitkit
from keykit import Clip

from reanimated_corpse_clips import GAME


def polar(bearing, reach, height):
    """A point about the body: `bearing` degrees to its right of straight ahead (the game's arc), `reach` out, `height` up."""
    a = radians(bearing)
    return np.array([-sin(a) * reach, height, np.cos(a) * reach])


def ease(t):
    u = max(0.0, min(1.0, t))
    return u * u * (3 - 2 * u)


def held(b):
    """Every channel a blow keys, as the body is carried: a blow's first key and its last."""
    return dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0),
                handL=b['handL'], handR=b['handR'], wristL=b['wristL'], wristR=b['wristR'], curlL=b['curlL'], curlR=b['curlR'], thumbL=b['thumbL'],
                thumbR=b['thumbR'], elbowL=b['elbowL'], elbowR=b['elbowR'])


def corpse_claw(sk, mod):
    """Its quick blow: the right arm drawn up and out to its right, the nails raked down and across before it to its left."""
    m = GAME['moves']['corpse_claw']
    f, (h0, h1), (a0, a1) = m['frames'], m['hit']['window'], m['hit']['arc']
    reach, high = m['hit']['reach'], m['hit']['height']
    b = mod.base(sk, hang=False)
    c = Clip('corpse_claw', f, base=b)
    rest = held(b)
    c.key(0, **rest)
    c.key(7, ease='out', **dict(rest, spine=(0, -4, 0), chest=(-3, -10, 2), neck=(0, 5, 0), head=(-3, 9, -4), jaw=(10, 0, 0),
                                handR=polar(74, 0.5, 1.62), wristR=(-20, 0, 0), curlR=(30,), thumbR=(20,), elbowR=(-0.7, 0.3, -0.6)))
    c.key(h0 - 5, ease='smooth', **dict(rest, hips=(0.0, -0.01, -0.02), spine=(-2, -7, 0), chest=(-5, -16, 3), neck=(0, 8, 0), head=(-4, 13, -5), jaw=(16, 0, 0),
                                        handR=polar(84, 0.52, 1.76), wristR=(-34, 0, 0), curlR=(36,), thumbR=(24,), elbowR=(-0.8, 0.5, -0.4),
                                        handL=b['handL'] + [0.02, 0.06, 0.08]))
    span = h1 - h0
    for fr in range(h0 - 4, h1 + 1):  # the rake, a frame at a time: down and across on the game's arc, the trunk turning after it
        p = (fr - h0) / span
        bearing = a0 + (a1 - a0) * max(p, 0.0) if p >= 0 else a0 + 8 * (-p) * span / 4
        go = ease((fr - h0 + 4) / 4.0)
        turn = -16 + 30 * ease((fr - h0 + 4) / (span + 4))
        c.key(fr, ease='linear', **dict(rest, hips=(0.0, -0.02 * go, 0.06 * go), spine=(3 * go, turn * 0.3, 0), chest=(4 + 8 * go, turn * 0.6, 2 - 3 * go),
                                       neck=(0, -turn * 0.3, 0), head=(-2, -turn * 0.45, -3), jaw=(18, 0, 0),
                                       handR=polar(bearing, reach - 0.27 - 0.06 * (1 - go), high + 0.1 - 0.26 * max(p, 0.0) + 0.3 * (1 - go)),
                                       wristR=(-24 + 30 * go, 0, 0), curlR=(36 + 20 * go,), thumbR=(24,), elbowR=(-0.7, 0.4 - 0.7 * go, -0.4),
                                       handL=b['handL'] + [0.02, 0.06, 0.08]))
    c.key(h1 + 6, ease='out', **dict(rest, hips=(0.0, -0.025, 0.06), spine=(4, 5, 0), chest=(12, 10, -2), neck=(0, -4, 0), head=(2, -8, 2), jaw=(12, 0, 0),
                                     handR=polar(-48, 0.62, 0.86), wristR=(10, 0, 0), curlR=(50,), thumbR=(24,), elbowR=(-0.4, -0.4, -0.8)))
    c.key(h1 + 14, ease='smooth', **dict(rest, hips=(0.0, -0.012, 0.03), spine=(2, 2, 0), chest=(6, 4, -1), head=(0, -3, 1), jaw=(8, 0, 0),
                                         handR=b['handR'] + [0.12, 0.06, 0.12], curlR=(36,)))
    c.key(f, ease='smooth', **rest)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'L', after=min(12, f - m['motion']['window'][1] - 2))
    c.mark(hit0=h0, hit1=h1, cry=max(2, h0 - 14))
    return c


def corpse_seize(sk, mod):
    """Its heavy blow: both hands brought up before its chest, thrust out wide at a man's shoulders, closed on what they find across
    the game's arc, torn back and worried."""
    m = GAME['moves']['corpse_seize']
    f, (h0, h1), (a0, a1) = m['frames'], m['hit']['window'], m['hit']['arc']
    reach, high = m['hit']['reach'], m['hit']['height']
    b = mod.base(sk, hang=False)
    c = Clip('corpse_seize', f, base=b)
    rest = held(b)
    c.key(0, **rest)
    up = dict(rest, chest=(-6, 0, 0), neck=(-4, 0, 0), head=(-6, 0, 0), jaw=(14, 0, 0), handL=np.array([0.22, 1.26, 0.22]), handR=np.array([-0.22, 1.24, 0.22]),
              wristL=(-30, 0, 0), wristR=(-30, 0, 0), curlL=(44,), curlR=(48,), thumbL=(30,), thumbR=(30,), elbowL=(0.9, -0.3, -0.2), elbowR=(-0.9, -0.3, -0.2))
    c.key(int(h0 * 0.36), ease='out', **up)  # (its painted attack's first frame)
    c.key(h0 - 7, ease='smooth', **dict(up, hips=(0.0, -0.01, -0.05), spine=(-6, 0, 0), chest=(-10, 0, 0), head=(-8, 0, 0), jaw=(26, 0, 0),
                                        handL=np.array([0.42, 1.42, 0.34]), handR=np.array([-0.42, 1.4, 0.34]), curlL=(20,), curlR=(22,), wristL=(-40, 0, 0), wristR=(-40, 0, 0)))
    span = h1 - h0
    for fr in range(h0 - 6, h1 + 1):  # the lunge and the seizing: the hands together across the arc, the near one where the game wounds
        p = (fr - h0) / span
        bearing = a0 + (a1 - a0) * max(0.0, p)
        go = ease((fr - h0 + 6) / 6.0)
        spread = 0.42 - 0.3 * go
        width = 34 - 22 * go
        c.key(fr, ease='linear', **dict(up, hips=(0.0, -0.03 * go, 0.12 * go), spine=(4 * go, 0.12 * bearing * go, 0), chest=(-10 + 24 * go, 0.25 * bearing * go, 0),
                                       neck=(-4 + 4 * go, -0.1 * bearing, 0), head=(-8 + 4 * go, -0.15 * bearing, 0), jaw=(26 - 4 * go, 0, 0),
                                       handR=(1 - go) * np.array([-spread, 1.4, 0.34]) + go * polar(0.6 * bearing + width / 2, reach - 0.22, high + 0.04),
                                       handL=(1 - go) * np.array([spread, 1.42, 0.34]) + go * polar(0.6 * bearing - width / 2, reach - 0.22, high + 0.04),
                                       curlL=(20 + 46 * ease(p + 0.3),), curlR=(22 + 46 * ease(p + 0.3),), wristL=(-40 + 30 * go, 0, 0), wristR=(-40 + 30 * go, 0, 0),
                                       elbowL=(0.9, -0.5, 0.0), elbowR=(-0.9, -0.5, 0.0)))
    torn = dict(up, hips=(0.0, -0.02, 0.06), spine=(2, 0, 0), chest=(4, -4, 0), neck=(0, 0, 0), head=(4, 6, 6), jaw=(20, 0, 0),
                handL=np.array([0.34, 1.12, 0.38]), handR=np.array([-0.36, 1.06, 0.32]), curlL=(72,), curlR=(74,), wristL=(10, 0, 0), wristR=(14, 0, 0),
                elbowL=(0.8, -0.2, -0.5), elbowR=(-0.8, -0.2, -0.5))
    c.key(h1 + 9, ease='out', **torn)
    for k, fr in enumerate(range(h1 + 13, h1 + 33, 5)):  # it worries what it holds
        s = 1 if k % 2 else -1
        c.key(fr, ease='smooth', **dict(torn, handL=torn['handL'] + [0.04 * s, 0.03, -0.02], handR=torn['handR'] + [0.04 * s, -0.03, -0.02], chest=(4, -4 + 6 * s, 2 * s),
                                         head=(4, 6 - 8 * s, 6)))
    c.key(f - 10, ease='smooth', **dict(rest, hips=(0.0, -0.01, 0.02), chest=(3, 0, 0), handL=b['handL'] + [0.0, 0.08, 0.1], handR=b['handR'] + [0.0, 0.06, 0.12], jaw=(10, 0, 0)))
    c.key(f, ease='smooth', **rest)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'L', after=min(12, f - m['motion']['window'][1] - 2))
    c.mark(hit0=h0, hit1=h1, cry=max(2, h0 - 10))
    return c


def _battered(b):
    """As the fists' blow leaves it, and the head's begins: bent over what it beat down, the fists low before it."""
    return dict(held(b), hips=(0.0, -0.04, 0.08), spine=(8, 0, 0), chest=(16, 0, 0), neck=(4, 0, 0), head=(6, 0, 0), jaw=(12, 0, 0),
                handL=np.array([0.13, 0.98, 0.56]), handR=np.array([-0.13, 0.96, 0.56]), curlL=(78,), curlR=(80,), thumbL=(40,), thumbR=(40,),
                wristL=(20, 0, 0), wristR=(20, 0, 0), elbowL=(0.8, 0.0, -0.6), elbowR=(-0.8, 0.0, -0.6))


def corpse_batter(sk, mod):
    """The chain's first: both fists raised high over its head and hammered down before it."""
    m = GAME['moves']['corpse_batter']
    f, (h0, h1) = m['frames'], m['hit']['window']
    reach, high = m['hit']['reach'], m['hit']['height']
    b = mod.base(sk, hang=False)
    c = Clip('corpse_batter', f, base=b)
    rest = held(b)
    fists = dict(curlL=(78,), curlR=(80,), thumbL=(40,), thumbR=(40,))
    c.key(0, **rest)
    c.key(int(h0 * 0.4), ease='out', **dict(rest, **fists, chest=(-4, 0, 0), head=(-6, 0, 0), jaw=(12, 0, 0), handL=np.array([0.17, 1.55, 0.22]), handR=np.array([-0.17, 1.53, 0.22]),
                                            elbowL=(0.8, -0.2, -0.4), elbowR=(-0.8, -0.2, -0.4)))
    c.key(h0 - 4, ease='smooth', **dict(rest, **fists, hips=(0.0, 0.0, -0.03), spine=(-6, 0, 0), chest=(-11, 0, 0), neck=(-4, 0, 0), head=(-10, 0, 0), jaw=(24, 0, 0),
                                        handL=np.array([0.12, 1.86, 0.1]), handR=np.array([-0.12, 1.84, 0.1]), wristL=(-20, 0, 0), wristR=(-20, 0, 0),
                                        elbowL=(0.9, 0.2, -0.3), elbowR=(-0.9, 0.2, -0.3)))
    for fr in range(h0 - 2, h1 + 1):  # down on what is before it: the fists through the game's sphere
        p = (fr - h0 + 2) / (h1 - h0 + 2)
        k = ease(p * 1.6)
        c.key(fr, ease='linear', **dict(rest, **fists, hips=(0.0, -0.04 * k, 0.08 * k), spine=(-6 + 14 * k, 0, 0), chest=(-11 + 27 * k, 0, 0), neck=(-4 + 8 * k, 0, 0), head=(-10 + 16 * k, 0, 0),
                                       jaw=(24 - 12 * k, 0, 0), handL=np.array([0.12, 1.86 - (1.86 - high - 0.06) * k, 0.1 + (reach - 0.36 - 0.1) * k]),
                                       handR=np.array([-0.12, 1.84 - (1.84 - high - 0.08) * k, 0.1 + (reach - 0.36 - 0.1) * k]), wristL=(-20 + 40 * k, 0, 0), wristR=(-20 + 40 * k, 0, 0),
                                       elbowL=(0.9, 0.2 - 0.2 * k, -0.3 - 0.3 * k), elbowR=(-0.9, 0.2 - 0.2 * k, -0.3 - 0.3 * k)))
    c.key(f, ease='out', **_battered(b))
    w = m['motion']['window']
    gaitkit.stepped(c, mod, w, m['motion']['distance'], 'L', after=max(4, min(12, f - w[1] - 1)))
    c.mark(hit0=h0, hit1=h1, cry=max(2, h0 - 16))
    return c


def corpse_batter_2(sk, mod):
    """The chain's second: it rears its head back from over what it beat down and drives it in, brow first."""
    m = GAME['moves']['corpse_batter_2']
    f, (h0, h1) = m['frames'], m['hit']['window']
    reach, high = m['hit']['reach'], m['hit']['height']
    b = mod.base(sk, hang=False)
    c = Clip('corpse_batter_2', f, base=b)
    start = _battered(b)
    c.key(0, **start)
    c.key(h0 - 6, ease='out', **dict(start, spine=(2, 0, 0), chest=(4, 0, 0), neck=(-14, 0, 0), head=(-22, 0, 0), jaw=(20, 0, 0),
                                     handL=start['handL'] + [0.03, 0.12, 0.0], handR=start['handR'] + [-0.03, 0.12, 0.0]))
    c.key(h0, ease='in', **dict(start, hips=(0.0, -0.06, 0.16), spine=(14, 0, 0), chest=(24, 0, 0), neck=(12, 0, 0), head=(14, 0, 0), jaw=(6, 0, 0)))
    c.key(h1, ease='linear', **dict(start, hips=(0.0, -0.07, 0.2), spine=(16, 0, 0), chest=(28, 0, 0), neck=(16, 0, 0), head=(20, 0, 0), jaw=(4, 0, 0)))
    c.key(h1 + 8, ease='out', **dict(start, hips=(0.0, -0.05, 0.14), spine=(12, 2, 0), chest=(18, 3, 2), neck=(4, 0, 0), head=(-4, 4, 6), jaw=(18, 0, 0)))  # (it recoils, dazed)
    c.key(h1 + 22, ease='smooth', **dict(held(b), hips=(0.0, -0.02, 0.05), spine=(4, 0, 0), chest=(6, 2, 0), head=(2, 3, 3), jaw=(12, 0, 0),
                                         handL=b['handL'] + [0.0, 0.08, 0.1], handR=b['handR'] + [0.0, 0.06, 0.12]))
    c.key(f, ease='smooth', **held(b))
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'R', after=min(12, f - m['motion']['window'][1] - 2))
    c.mark(hit0=h0, hit1=h1, cry=max(2, h0 - 8))
    return c


def blows():
    return (corpse_claw, corpse_seize, corpse_batter, corpse_batter_2)
