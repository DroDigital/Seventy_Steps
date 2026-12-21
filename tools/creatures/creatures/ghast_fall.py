"""
The ghast struck off its balance, and its fall (docs/creature_models/ghast.md). Staggered, it is knocked back in a hop, the forelegs
flung up and the head thrown back, lands deep in the knees and hops square again. Its death, as the sheet asks: it shudders with the
face thrown up and the jaw wide (the tale's ghasts die in the light), the knees give, it pitches forward onto its short forelegs, they
fold and it goes down on its chest, the face turned on the ground; then the hind legs kick once, back and out, and are still. None of it
is in the tale but the dying: invented to fit.
"""

from __future__ import annotations

import numpy as np

from keykit import Clip

from ghast_blows import _aim, _hands
from ghast_clips import GAME, rest


def _trunk(keys):
    """A key's channels but the hind legs': what a key sets while the legs are keyed on their own."""
    return {k: v for k, v in keys.items() if not k.startswith(('ball', 'heel'))}


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    c = Clip('stagger', f, base=mod.base(sk))
    r = rest(mod.base(sk))
    c.key(0, **_trunk(r))
    back = dict(r, hips=(0.0, -0.01, -0.07), hips_rot=(-14, 4, 3), spine=(-4, 0, 0), chest=(-5, 3, 0), neck=(-8, 6, 0), head=(-14, 10, 6),
                jaw=(20, 0, 0), throat=(8, 0, 0), **_hands(r, (0.04, 0.1, -0.02), (-30, 0, 0)))
    c.key(6, ease='out', **_trunk(back))  # knocked back off its hooves, the forelegs flung up
    c.key(13, **_trunk(dict(back, hips=(0.0, -0.07, -0.04), hips_rot=(5, -3, -2), spine=(2, 0, 0), chest=(3, 0, 0), neck=(-2, -8, 0),
                     head=(-6, -12, -6), jaw=(10, 0, 0), **_hands(r, (0.0, -0.04, 0.02), (16, 0, 0)))))  # down deep, the head shaken
    c.key(22, **_trunk(dict(r, hips=(0.0, -0.025, 0.0), hips_rot=(4, 0, 0), neck=(2, 4, 0), head=(2, 6, 2), jaw=(4, 0, 0),
                     **_hands(r, (0.0, 0.015, 0.0), (-4, 0, 0)))))
    c.key(f, ease='smooth', **_trunk(r))
    hop = [(0, (0.0, 0.0, 0.0), 0.0), (3, (0.0, 0.0, 0.0), 22.0), (7, (0.0, 0.05, -0.06), 14.0), (11, (0.0, 0.0, -0.1), 0.0),
           (17, (0.0, 0.0, -0.1), 0.0), (20, (0.0, 0.0, -0.1), 24.0), (23, (0.0, 0.035, -0.05), 12.0), (27, (0.0, 0.0, 0.0), 0.0)]
    for fr, ball, heel in hop:  # back in a hop and square again in another
        c.key(fr, ease='smooth', ballL=ball, ballR=ball, heelL=(heel,), heelR=(heel,))
    c.plant('footL', 0, 3)
    c.plant('footR', 0, 3)
    c.plant('footL', 11, 20)
    c.plant('footR', 11, 20)
    c.plant('footL', 27, f)
    c.plant('footR', 27, f)
    return c


def death(sk, mod):
    """It shudders, the face thrown up and the jaw wide, the forelegs up; the knees give; it pitches forward onto its forelegs, the
    forehooves set on the ground; they fold and it goes down on its chest, the face turned aside on the ground, the hocks down; the hind
    legs kick once, back and out, and go limp."""
    f = GAME['moves']['death']['frames']
    c = Clip('death', f, base=mod.base(sk))
    r = rest(mod.base(sk))
    c.key(0, **_trunk(r))
    c.key(6, ease='out', **_trunk(dict(r, hips=(0.0, 0.01, -0.02), hips_rot=(-8, 0, 0), neck=(-12, 0, 0), head=(-18, 0, 0), jaw=(28, 0, 0),
                                throat=(14, 0, 0), **_hands(r, (0.0, 0.06, -0.02), (-20, 0, 0)))))  # the shudder, the face up
    c.key(14, **_trunk(dict(r, hips=(0.0, -0.01, -0.02), hips_rot=(-4, 0, 0), neck=(-8, 6, 0), head=(-12, 12, 10), jaw=(20, 0, 0),
                     throat=(10, 0, 0), **_hands(r, (0.0, 0.04, -0.01), (-10, 0, 0)))))
    give = dict(r, hips=(0.0, -0.14, 0.02), hips_rot=(30, 0, 0), spine=(8, 0, 0), chest=(8, 0, 0), neck=(-10, 0, 0), head=(-6, 0, 0),
                jaw=(14, 0, 0), **_hands(r, (0.0, -0.08, 0.08), (30, 0, 0)))
    c.key(24, ease='in', **_trunk(give))  # the knees give
    onto = dict(r, hips=(0.0, -0.26, 0.04), hips_rot=(62, 0, 0), spine=(8, 0, 0), chest=(8, 0, 0), neck=(-24, 0, 0), head=(-14, 0, 0),
                jaw=(14, 0, 0), handL_rot=(40, 0, 0), handR_rot=(40, 0, 0), handL=r['handL'], handR=r['handR'], elbowL=(0.6, 0.2, -0.7),
                elbowR=(-0.6, 0.2, -0.7))
    for s, x in (('L', 0.13), ('R', -0.13)):
        onto = _aim(mod, sk, onto, s, 'palm' + s, (x, 0.04, 0.42))
    c.key(33, ease='in', **_trunk(onto))  # onto its forelegs
    down = dict(r, hips=(0.0, -0.36, 0.08), hips_rot=(80, 0, 4), spine=(8, 0, 0), chest=(6, 0, 0), neck=(-28, 10, 0), head=(-10, 24, 18),
                jaw=(12, 0, 0), handL_rot=(70, 0, 20), handR_rot=(70, 0, -20), handL=r['handL'], handR=r['handR'], elbowL=(0.9, 0.0, -0.4),
                elbowR=(-0.9, 0.0, -0.4))
    for s, x in (('L', 0.19), ('R', -0.19)):
        down = _aim(mod, sk, down, s, 'palm' + s, (x, 0.04, 0.36))
    c.key(42, **_trunk(down))  # the forelegs fold
    lie = dict(down, hips=(0.0, -0.4, 0.1), hips_rot=(88, 0, 8), neck=(-30, 14, 0), head=(-12, 30, 24), jaw=(18, 0, 0))
    c.key(50, ease='out', **_trunk(lie))  # on its chest, the face turned on the ground
    still = dict(lie, jaw=(10, 0, 0), throat=(2, 0, 0))
    c.key(66, **_trunk(dict(lie, hips=(0.0, -0.41, 0.1), jaw=(12, 0, 0))))
    c.key(f, ease='smooth', **_trunk(still))
    legs = [(0, (0.0, 0.0, 0.0), 0.0), (20, (0.0, 0.0, 0.0), 0.0), (33, (0.0, 0.0, -0.06), -35.0), (50, (0.0, 0.0, -0.12), -45.0),
            (55, (0.0, 0.0, -0.13), -45.0), (61, (0.0, 0.08, -0.4), 60.0), (64, (0.0, 0.12, -0.46), 75.0), (72, (0.0, 0.03, -0.3), 25.0),
            (f, (0.0, 0.02, -0.29), 20.0)]
    for fr, ball, heel in legs:  # the hocks let down as it sinks; one kick back and out, and limp
        ballL, ballR = np.asarray(ball) + [0.03 * (fr >= 61), 0.0, 0.0], np.asarray(ball) - [0.03 * (fr >= 61), 0.0, 0.0]
        c.key(fr, ease='smooth', ballL=ballL, ballR=ballR, heelL=(heel,), heelR=(heel + 6 * (fr >= 61),))
    c.plant('footL', 0, 20)
    c.plant('footR', 0, 20)
    return c


def made():
    return (stagger, death)
