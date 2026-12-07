"""
Father Dagon's stagger, his fall, his coming and his phase's change (docs/CREATURE_MODELS.md §8), on the game's frames for them.
Reeling, the great trunk is rocked back on its heels and sags forward again (his stoop is laid over it: a stagger opens the head). His
fall is the game's tale of it (data/bossDeathsDeep.ts): "He bows his head once more and goes down beneath the reef": struck, his arms
come round before him as they went about the monolith, the head bows, and he goes down over his knees onto his hands and holds there
while the death's own treatment takes him under. His coming (`arrive`, bid by his scene: data/cutscenesBoss.ts) is the tale's rise:
"With only a slight churning to mark its rise to the surface, the thing slid into view above the dark waters": gathered and still,
the head down, as the picture brings him up out of the floor, and only then the head lifted. His phase's change (`phase`) is the
tale's one sentence performed whole where he stands: "about which it flung its gigantic scaly arms, the while it bowed its hideous head
and gave vent to certain measured sounds".
"""

from __future__ import annotations

import numpy as np

from biped_blow import held, place, reachable
from keykit import Clip

from father_dagon_clips import FEET, GAME, U, bowed, forth, legs

ZERO = dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0))


WIDE = 0.56  # (his own lengths)


def about(sk, mod, keys, wide, high, ahead):
    """`keys` with both palms set `wide` of his middle, `high` up and `ahead` (his own lengths): the arms as about a great stone. Never
    nearer his middle than WIDE: each clawed hand is as long as a man is tall, and two so near would close through each other."""
    wide = max(wide, WIDE)
    keys = place(mod, sk, keys, 'L', 'palmL', [wide * U, high * U, ahead * U])
    return place(mod, sk, keys, 'R', 'palmR', [-wide * U, high * U, ahead * U])


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk)
    hl, hr = b['hangL'], b['hangR']
    c = Clip('stagger', f, base=b)
    rest = dict(ZERO, hangL=hl, hangR=hr, curlL=b['curlL'], curlR=b['curlR'], wristL=b['wristL'], wristR=b['wristR'])
    c.key(0, **rest)
    c.key(7, ease='out', hips=(0.0, 0.008 * U, -0.05 * U), hips_rot=(-6, 3, 2), spine=(-4, 0, 0), chest=(-9, 4, -3), neck=(-4, 0, 0), head=(-13, 5, -4), jaw=(14, 0, 0),
          hangL=hl + np.array([0.06, 0.18, 0.1]) * U, hangR=hr + np.array([-0.07, 0.2, 0.09]) * U, curlL=(8,), curlR=(8,), wristL=(-20, 0, 0), wristR=(-20, 0, 0))
    c.key(15, ease='smooth', hips=(0.0, 0.0, -0.06 * U), hips_rot=(-4, 4, 2), spine=(-3, 0, 0), chest=(-6, 5, -3), neck=(-2, 2, 0), head=(-8, 6, -4), jaw=(10, 0, 0),
          hangL=hl + np.array([0.04, 0.13, 0.08]) * U, hangR=hr + np.array([-0.06, 0.15, 0.08]) * U, curlL=(14,), curlR=(14,), wristL=(-14, 0, 0), wristR=(-14, 0, 0))
    c.key(25, ease='smooth', hips=(0.0, -0.03 * U, 0.02 * U), hips_rot=(4, -2, 0), spine=(3, 0, 0), chest=(6, -3, 0), neck=(3, -2, 0), head=(8, -4, 2), jaw=(8, 0, 0),
          hangL=hl + np.array([0.01, 0.03, 0.05]) * U, hangR=hr + np.array([-0.01, 0.03, 0.05]) * U, curlL=(22,), curlR=(22,), wristL=(0, 0, 0), wristR=(0, 0, 0))
    c.key(f, ease='smooth', **rest)
    for a in FEET:
        c.plant(a, 0, f)
    return c


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = mod.base(sk, hang=False)
    c = Clip('death', f, base=b)
    rest = dict(held(b))
    c.key(0, **rest, **legs(b))
    c.key(8, ease='out', **dict(rest, hips=(0.0, 0.0, -0.03 * U), chest=(-6, 0, 0), head=(-10, 4, 0), jaw=(14, 0, 0)))
    round_ = dict(rest, hips=(0.0, -0.04 * U, 0.0), chest=(6, 0, 0), neck=(6, 0, 0), head=(10, 0, 0), jaw=(8, 0, 0), wristL=(0, 0, -20), wristR=(0, 0, 20),
                  elbowL=(0.9, -0.2, 0.2), elbowR=(-0.9, -0.2, 0.2), curlL=(10,), curlR=(10,))
    c.key(30, ease='smooth', **about(sk, mod, round_, 0.34, 0.86, 0.6))  # the arms round before him once more
    c.key(54, ease='smooth', **bowed(sk, mod, b, low=0.5))  # and the head bowed: down onto his hands
    c.key(f, ease='smooth', **dict(bowed(sk, mod, b, low=1.0), jaw=(3, 0, 0)))  # he holds so, and the sea takes him
    for a in FEET:
        c.plant(a, 0, f)
    return c.layer(reachable(mod, sk))


def arrive(sk, mod):
    """Laid over what he plays as his scene bids (render/models/modelPlayer.ts `act`)."""
    b = mod.base(sk, hang=False)
    c = Clip('arrive', 150, base=b)
    rest = dict(held(b), kneeL=b['kneeL'], kneeR=b['kneeR'])
    c.key(0, **rest)
    low = dict(forth(sk, mod, b), neck=(12, 0, 0), head=(22, 0, 0), jaw=(3, 0, 0), curlL=(30,), curlR=(30,))  # half down, the hands before his knees
    c.key(8, ease='out', **low)  # gathered, still, the head down: so he slides up
    c.key(74, ease='smooth', **dict(low, head=(20, 0, 0)))
    c.key(118, ease='smooth', **dict(rest, hips=(0.0, -0.02 * U, 0.0), neck=(-2, 0, 0), head=(-8, 0, 0), jaw=(10, 0, 0)))  # and then looks up
    c.key(150, ease='smooth', **rest)
    return c.layer(reachable(mod, sk))


def phase(sk, mod):
    """Laid over what he plays as his second phase begins (`act`)."""
    b = mod.base(sk, hang=False)
    c = Clip('phase', 140, base=b)
    rest = dict(held(b))
    c.key(0, **rest)
    open_ = dict(rest, hips=(0.0, 0.03 * U, -0.02 * U), hips_rot=(-5, 0, 0), spine=(-4, 0, 0), chest=(-9, 0, 0), head=(-8, 0, 0), jaw=(10, 0, 0),
                 curlL=(2,), curlR=(2,), thumbL=(0,), thumbR=(0,), wristL=(-10, 0, 0), wristR=(-10, 0, 0), elbowL=(0.6, -0.6, -0.5), elbowR=(-0.6, -0.6, -0.5))
    c.key(22, ease='out', **about(sk, mod, open_, 0.92, 1.2, 0.12))  # the arms flung wide
    round_ = dict(rest, hips=(0.0, -0.03 * U, 0.02 * U), hips_rot=(3, 0, 0), spine=(4, 0, 0), chest=(8, 0, 0), neck=(6, 0, 0), head=(8, 0, 0), jaw=(4, 0, 0),
                  curlL=(10,), curlR=(10,), wristL=(0, 0, -24), wristR=(0, 0, 24), elbowL=(0.9, -0.2, 0.2), elbowR=(-0.9, -0.2, 0.2))
    round_ = about(sk, mod, round_, 0.33, 0.9, 0.62)
    c.key(46, ease='smooth', **round_)  # and round, as about the monolith
    bow = dict(round_, chest=(13, 0, 0), neck=(12, 0, 0), head=(20, 0, 0))
    c.key(62, ease='smooth', **bow)  # the head bowed
    for i, at in enumerate((66, 82, 98)):  # "certain measured sounds": three, evenly, the wide lips parting on each
        c.key(at, ease='smooth', jaw=(13, 0, 0))
        c.key(at + 8, ease='smooth', jaw=(4, 0, 0))
    c.key(112, ease='smooth', **bow)
    c.key(140, ease='smooth', **rest)
    c.mark(cry=66)
    return c.layer(reachable(mod, sk))


def made():
    return (stagger, death, arrive, phase)
