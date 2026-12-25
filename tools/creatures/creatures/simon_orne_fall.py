"""
Simon Orne's stagger, his fall, his coming and his phase's change (docs/CREATURE_MODELS.md §8), on the game's frames for them. Every pose
and timing invented, fitting (the sheet): the tale shows him do nothing with his body. Reeling, he is rocked back a step's worth and the
head comes back at once to what struck him; the sword's point never leaves his line. His fall: his end in the tale is "the total
wrecking of a house by night in the oldest quarter of Prague", and the game's: "The names he wore come off him a line at a time, like a
signature struck through" (data/bossDeathsWaking.ts): he goes down on his right knee, the smallsword's point set in the ground and his
weight on it, the left hand to the earth, the head bowed under the brim; the treatment takes him from there. His coming (`arrive`, bid
by his scene: data/cutscenesRest.ts) is the sheet's: he stands at the altar of his jars reading, the head bowed over the formula, and then
looks up at you, composed, before he is gone and back twice. His phase's change (`phase`): the sheet's, he opens the satchel at his hip
and shakes its salts into his left palm, and looks at you over them.
"""

from __future__ import annotations

import numpy as np

from biped_blow import held, place, reachable
from keykit import Clip

from simon_orne_clips import FEET, GAME


def legs(b):
    return dict(footL=np.asarray(b['footL']), footR=np.asarray(b['footR']), footL_rot=b['footL_rot'], footR_rot=b['footR_rot'], kneeL=b['kneeL'], kneeR=b['kneeR'],
                toeL=(0,), toeR=(0,))


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk)
    hl, hr = np.array(b['hangL']), np.array(b['hangR'])
    c = Clip('stagger', f, base=b)
    rest = dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0),
                hangL=hl, hangR=hr, curlL=b['curlL'], curlR=b['curlR'], wristL=b['wristL'], wristR=b['wristR'])
    c.key(0, **rest)
    c.key(6, ease='out', **dict(rest, hips=(0.0, 0.004, -0.06), hips_rot=(-6, 4, 2), spine=(-5, 0, 0), chest=(-10, 5, -3), neck=(-5, 0, 0), head=(-13, 6, -5),
                                jaw=(8, 0, 0), hangL=hl + [0.06, 0.16, 0.04], hangR=hr + [-0.05, 0.1, -0.02]))
    c.key(14, ease='smooth', **dict(rest, hips=(0.0, -0.012, -0.07), hips_rot=(-4, 5, 2), spine=(-4, 0, 0), chest=(-6, 6, -3), neck=(-2, 2, 0), head=(-5, 4, -2),
                                    jaw=(4, 0, 0), hangL=hl + [0.04, 0.12, 0.03], hangR=hr + [-0.03, 0.07, -0.01]))
    c.key(24, ease='smooth', **dict(rest, hips=(0.0, -0.02, 0.01), hips_rot=(3, -2, 0), spine=(3, 0, 0), chest=(4, -3, 0), neck=(2, -1, 0), head=(3, -2, 1),
                                    hangL=hl + [0.01, 0.03, 0.03], hangR=hr + [-0.01, 0.02, 0.02]))
    c.key(f, ease='smooth', **rest)
    for a in FEET:
        c.plant(a, 0, f)
    return c.layer(reachable(mod, sk))


SKIRTS = {'tailB': (26.0, 0.0, 0.0), 'tailBR': (24.0, 0.0, -18.0), 'tailBL': (16.0, 0.0, 8.0), 'tailF': (-18.0, 0.0, 0.0), 'tailFL': (-20.0, 0.0, 6.0),
          'tailFR': (-10.0, 0.0, -14.0), 'tailR': (0.0, 0.0, -26.0)}  # the coat's skirts laid out behind the knelt heel, beside the knelt shin
# and over the forward knee as he goes down


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = mod.base(sk, hang=False)
    c = Clip('death', f, base=b)
    rest = dict(held(b))
    hung = {k: (0.0, 0.0, 0.0) for k in SKIRTS}
    c.key(0, **rest, **legs(b), **hung)
    c.key(8, ease='out', **dict(rest, hips=(0.0, 0.0, -0.03), chest=(-8, 0, 0), neck=(-4, 0, 0), head=(-12, 4, 0), jaw=(12, 0, 0), curlL=(70,)))
    sag = dict(rest, hips=(0.0, -0.16, 0.02), hips_rot=(10, 3, 2), spine=(6, 0, 0), chest=(10, 2, 3), neck=(8, 0, 0), head=(14, 4, 6), jaw=(8, 0, 0),
               curlL=(20,), elbowL=(0.6, 0.0, -0.8))
    sag = place(mod, sk, sag, 'R', 'swordTip', [-0.3, 0.02, 0.62])  # the point brought down to the ground before him
    c.key(30, ease='smooth', **sag, footL=b['footL'], footR=b['footR'], kneeL=(0.25, 0, 1), kneeR=(-0.25, 0, 1), **hung)
    knelt = dict(rest, hips=(0.0, -0.4, 0.08), hips_rot=(16, 4, 2), spine=(10, 0, 0), chest=(16, 2, 4), neck=(8, 0, 0), head=(14, 6, 8), jaw=(4, 0, 0),
                 curlL=(12,), wristL=(-50, 0, 0), elbowL=(0.7, 0.2, -0.4), elbowR=(-0.7, -0.2, -0.4))
    knelt = place(mod, sk, knelt, 'R', 'swordTip', [-0.26, 0.01, 0.6])  # his weight on the sword, its point set in the ground
    knelt = place(mod, sk, knelt, 'L', 'palmL', [0.3, 0.03, 0.5])
    kneel_legs = dict(footL=np.asarray(b['footL']) + [0.02, 0.0, 0.16], footR=np.asarray(b['footR']) + [-0.02, 0.0, -0.22],
                      footL_rot=(0, -6, 0), footR_rot=(-30, 6, 0), kneeL=(0.25, 0, 1), kneeR=(-0.25, 0, 1), **SKIRTS)  # down on his right knee
    c.key(52, ease='in', **knelt, **kneel_legs)
    down = dict(knelt, hips=(0.0, -0.44, 0.1), chest=(22, 2, 6), neck=(8, 0, 0), head=(18, 8, 10), jaw=(2, 0, 0), curlL=(6,))
    down = place(mod, sk, down, 'R', 'swordTip', [-0.26, 0.01, 0.6])
    down = place(mod, sk, down, 'L', 'palmL', [0.32, 0.03, 0.52])
    c.key(f, ease='smooth', **down, **kneel_legs)  # held so: the names come off him from there
    return c.layer(reachable(mod, sk))


def arrive(sk, mod):
    """Laid over what he plays as his scene bids (render/models/modelPlayer.ts `act`)."""
    b = mod.base(sk, hang=False)
    c = Clip('arrive', 156, base=b)
    rest = dict(held(b))
    c.key(0, **rest)
    reading = dict(rest, chest=(5, 0, 0), neck=(10, 0, 0), head=(22, 0, 0), curlL=(10,), thumbL=(10,), wristL=(-60, 0, 0), elbowL=(0.6, -0.4, -0.5))
    reading = place(mod, sk, reading, 'L', 'palmL', [0.14, 1.06, 0.34])  # the head bowed over the formula, the left hand open over it
    from simon_orne_arts import aside
    c.key(7, ease='smooth', **aside(mod, sk, rest))  # the left hand out to his side, and up before him
    c.key(14, ease='smooth', **reading)
    c.key(90, ease='smooth', **dict(reading, head=(23, -3, 0), jaw=(3, 0, 0)))  # the words read under his breath
    up = dict(rest, chest=(-2, 0, 0), neck=(0, 0, 0), head=(-4, 0, 0), jaw=(0, 0, 0))
    aside = place(mod, sk, dict(up, wristL=(-10, 0, 0), elbowL=(0.8, -0.2, -0.5)), 'L', 'palmL', [0.36, 1.02, 0.18])
    c.key(104, ease='smooth', **aside)  # the book closed: the hand drawn out to his side, clear of the coat
    c.key(118, ease='out', **up)  # and he looks up at you, composed
    c.key(140, ease='smooth', **dict(up, head=(-3, 2, 0)))
    c.key(156, ease='smooth', **rest)
    for a in FEET:
        c.plant(a, 0, 156)
    c.mark(cry=118)
    return c.layer(reachable(mod, sk))


def phase(sk, mod):
    """Laid over what he plays as his second phase begins (`act`)."""
    b = mod.base(sk, hang=False)
    c = Clip('phase', 120, base=b)
    rest = dict(held(b))
    c.key(0, **rest)
    from simon_orne_arts import to_bag
    to_bag(c, mod, sk, rest, 22, 36, 60)  # the left hand across to the satchel at his right hip: opens it, takes a handful
    palm = dict(rest, chest=(2, 0, 0), neck=(4, 0, 0), head=(10, 0, 0), curlL=(10,), thumbL=(10,), wristL=(-80, 0, 0), elbowL=(0.6, -0.4, -0.5))
    palm = place(mod, sk, palm, 'L', 'palmL', [0.12, 1.12, 0.36])  # and shakes the salts into his open palm before him
    c.key(56, ease='smooth', **palm)
    for at, k in ((62, 1), (68, -1), (74, 1)):
        c.key(at, ease='smooth', **dict(palm, wristL=(-80 + 8 * k, 0, 0)))
    c.key(92, ease='smooth', **dict(palm, head=(-2, 0, 0), chest=(-2, 0, 0)))  # and looks at you over them
    from simon_orne_arts import aside
    c.key(106, ease='smooth', **aside(mod, sk, rest))
    c.key(120, ease='smooth', **rest)
    for a in FEET:
        c.plant(a, 0, 120)
    c.mark(cry=58)
    return c.layer(reachable(mod, sk))


def made():
    return (stagger, death, arrive, phase)
