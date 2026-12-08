"""
Edward Hutchinson's blow of the hand (its numbers data/bossMovesMiddle.ts; his table docs/CREATURE_REVIEWS.md §18, decided 2026-12-07),
re-staged ¶: no bat and no teeth. `hutchinson_bat`: he draws the cloak about him and is gone into the dark on the teleport's frame,
and steps out of it beside you, the right hand drawn back by his shoulder, the long fingers hooked. `hutchinson_fangs`, its link: the
step in and the hand driven at your throat, the nails and the palm inside the game's hit sphere on every frame the simulation opens it
(check.py), the weight after it; then drawn back up to his height. Invented, fitting (the sheet): the tale shows none of it.
"""

from __future__ import annotations

import numpy as np

import biped_gait as gaitkit
from biped_blow import centre, ease, held, place, point, reachable
from keykit import Clip

from edward_hutchinson_clips import FEET, GAME


def carried(b):
    return dict(held(b))


def mixed(a, b, t):
    """The pose `t` of the way from `a` to `b`, channel by channel."""
    return {k: np.asarray(a.get(k, b[k]), float) + (np.asarray(b[k], float) - np.asarray(a.get(k, b[k]), float)) * t for k in b}


_OUT = {}


def out_of_dark(mod, sk, b):
    """Stepped out of the dark beside you: the hooded head low and turned to you, the right hand drawn back by his shoulder, hooked;
    the left before him, the sleeve hanging (the pose the bat ends in, and the fangs begins in)."""
    if id(sk) not in _OUT:
        keys = dict(carried(b), hips=(0.0, -0.04, -0.03), hips_rot=(4, -10, 0), spine=(4, -6, 0), chest=(6, -12, 0), neck=(4, 8, 0), head=(10, 12, 0),
                    curlR=(55,), thumbR=(30,), curlL=(30,), elbowR=(-0.6, -0.6, -0.4), elbowL=(0.8, -0.2, -0.4), wristR=(-20, 0, 0))
        keys = place(mod, sk, keys, 'R', 'palmR', [-0.4, 1.28, 0.16])
        _OUT[id(sk)] = place(mod, sk, keys, 'L', 'palmL', [0.28, 1.12, 0.38])
    return _OUT[id(sk)]


def hutchinson_bat(sk, mod):
    m = GAME['moves']['hutchinson_bat']
    f, at = m['frames'], m['effect']['window'][0]
    b = mod.base(sk, hang=False)
    c = Clip('hutchinson_bat', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    wrapped = dict(rest, hips=(0.0, -0.05, -0.02), hips_rot=(4, 20, 0), spine=(4, 10, 0), chest=(8, 16, 0), neck=(6, -6, 0), head=(18, -14, 0),
                   curlL=(70,), curlR=(70,), elbowL=(0.9, -0.3, 0.1), elbowR=(-0.9, -0.3, 0.1))
    wrapped = place(mod, sk, wrapped, 'L', 'palmL', [0.12, 1.36, 0.36])
    wrapped = place(mod, sk, wrapped, 'R', 'palmR', [-0.06, 1.28, 0.4])  # the cloak drawn about him, the sleeves before the face
    c.key(at - 8, ease='smooth', **wrapped)
    c.key(at, ease='hold', **wrapped)  # gone into the dark
    o = out_of_dark(mod, sk, b)
    c.key(at + 10, ease='smooth', **dict(o, hips=(0.0, -0.06, -0.08), chest=(10, -14, 0)))  # and out of it beside you (the game shows him gone till then)
    c.key(f, ease='smooth', **o)
    c.mark(cry=at + 2)
    for a in FEET:
        c.plant(a, 0, f)
    return c.layer(reachable(mod, sk))


def hutchinson_fangs(sk, mod):
    m = GAME['moves']['hutchinson_fangs']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('hutchinson_fangs', f, base=b)
    rest = carried(b)
    o = out_of_dark(mod, sk, b)
    c.key(0, **o)
    c.key(h0 - 12, ease='smooth', **dict(o, hips=(0.0, -0.03, -0.06), chest=(4, -16, 0), head=(8, 14, 0), curlR=(65,)))  # drawn back, the fingers hooked
    drive = dict(o, hips=(0.0, -0.02, 0.06), hips_rot=(10, 4, 0), spine=(8, 2, 0), chest=(12, 4, 0), neck=(-4, -4, 0), head=(-10, -4, 0),
                 curlR=(40,), thumbR=(30,), wristR=(-10, 0, 0), elbowR=(-0.7, -0.4, -0.2))
    start = point(mod, sk, o, 'nailsR')
    prev = None
    for fr in range(h0 - 7, h1 + 1):
        go = ease((fr - h0 + 7) / 8)
        cen = centre(hit, max(fr, h0))
        throat = np.array([cen[0] * 0.5, 1.2, min(cen[2], 0.95)])  # at the throat: within the sphere, as high as a man's throat
        prev = place(mod, sk, dict(mixed(o, drive, go), hips=(0.0, -0.02, 0.06 + 0.1 * go)), 'R', 'nailsR', start + (throat - start) * go)
        c.key(fr, ease='linear', **prev)
    c.key(h1 + 10, ease='smooth', **dict(prev, curlR=(75,)))  # the hand closed at the throat, held
    c.key(h1 + 26, ease='smooth', **o)
    c.key(f, ease='smooth', **rest)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'R', after=12, roll=8, leave=0.5)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 3)
    return c.layer(reachable(mod, sk))


def blows():
    return (hutchinson_bat, hutchinson_fangs)
