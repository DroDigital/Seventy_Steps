"""
The Terrible Old Man's stagger, his going, his coming and his phase's change (docs/CREATURE_MODELS.md §8), on the game's frames for
them. Reeling, the frail body is rocked back onto the cane and the head comes back at once to what struck it. He does not die (the
tale leaves him living, data/bossDeathsWaking.ts): his `death` is a going back, a step back and down onto the cane, the head bowed, the
whole of him leaning on it and still, held so while the death's own treatment takes him into the fog. His coming (`arrive`, bid by his
scene: data/cutscenesMore.ts) is the sheet's: bent over a bottle at his table, the left hand at it and the mouth working, as one who
talks to his bottles; then he turns his head, and lifts it, and smiles ("leaning quietly on his knotted cane and smiling hideously").
His phase's change (`phase`) is his straightening: the stoop let go, the tall lean man drawn up over the cane, the hands still, and
then the stoop again (the player lays it once through: render/models/modelPlayer.ts `act`). Every pose and timing invented, fitting
(the sheet).
"""

from __future__ import annotations

import numpy as np

from biped_blow import place, reachable
from keykit import Clip

from terrible_old_man_blows import carried, planted, struck
from terrible_old_man_clips import FEET, GAME


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk, hang=False)
    rest = carried(b)
    c = Clip('stagger', f, base=b)
    c.key(0, **rest)
    c.key(6, ease='out', **dict(struck(mod, sk, rest, [-0.27, 1.12, 0.22], [-0.33, 0.02, 0.4], pitch=-7, head=-14),
                                jaw=(10, 0, 0), hips_rot=(-5, 3, 2), handL=np.asarray(rest['handL'], float) + [0.06, 0.12, 0.03]))
    c.key(15, ease='smooth', **dict(struck(mod, sk, rest, [-0.28, 1.08, 0.26], [-0.33, 0.02, 0.38], pitch=-3, head=-6),
                                    jaw=(6, 0, 0), handL=np.asarray(rest['handL'], float) + [0.04, 0.08, 0.03]))
    c.key(24, ease='smooth', **struck(mod, sk, rest, [-0.3, 1.06, 0.3], [-0.32, 0.02, 0.34], pitch=4, head=3))  # caught on the cane
    c.key(f, ease='smooth', **rest)
    for a in FEET:
        c.plant(a, 0, f)
    return c.layer(reachable(mod, sk))


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = mod.base(sk, hang=False)
    rest = carried(b)
    c = Clip('death', f, base=b)
    c.key(0, **rest)
    c.key(10, ease='out', **dict(struck(mod, sk, rest, [-0.27, 1.1, 0.24], [-0.33, 0.02, 0.4], pitch=-6, head=-10), jaw=(8, 0, 0)))
    bowed = struck(mod, sk, dict(rest, hips=(0.0, -0.06, -0.02)), [-0.22, 0.94, 0.36], [-0.28, 0.0, 0.42], pitch=16, head=18)
    bowed = place(mod, sk, dict(bowed, curlL=(70,), elbowL=(0.5, -0.4, 0.5)), 'L', 'palmL', [-0.16, 1.01, 0.37])  # both hands on the cane's head, the left over the right
    c.key(40, ease='smooth', **dict(bowed, jaw=(2, 0, 0)))
    c.key(f, ease='smooth', **dict(bowed, head=(20, 0, 0), jaw=(0, 0, 0)))  # and still, held so: the fog takes him
    c.mark(cry=4)
    for a in FEET:
        c.plant(a, 0, f)
    return c.layer(reachable(mod, sk))


def arrive(sk, mod):
    """Laid over what he plays as his scene bids (render/models/modelPlayer.ts `act`)."""
    b = mod.base(sk, hang=False)
    rest = carried(b)
    c = Clip('arrive', 150, base=b)
    c.key(0, **rest)
    over = dict(rest, chest=(6, -8, 0), neck=(6, -10, 0), head=(16, -24, 6))
    over = place(mod, sk, dict(over, curlL=(55,), thumbL=(30,), elbowL=(0.6, -0.6, 0.2), wristL=(-20, 0, 0)), 'L', 'palmL', [0.26, 1.16, 0.4])
    c.key(12, ease='smooth', **over)  # bent over a bottle at his left, the hand at it
    for k, fr in enumerate(range(18, 76, 6)):  # talking to it
        c.key(fr, ease='smooth', **dict(over, jaw=(3 + 7 * (k % 2), 0, 0), head=(16 + (k % 2), -24, 6)))
    c.key(96, ease='smooth', **dict(rest, head=(-2, 6, 0), neck=(0, 3, 0)))  # he turns, and looks up from under the brow
    c.key(112, ease='out', **dict(rest, head=(-6, 2, 0), jaw=(5, 0, 0)))  # and the mouth opens in the beard: "smiling hideously"
    c.key(134, ease='smooth', **dict(rest, head=(-5, 1, 0), jaw=(4, 0, 0)))
    c.key(150, ease='smooth', **rest)
    c.mark(cry=112)
    planted(c, 150)
    return c.layer(reachable(mod, sk))


def phase(sk, mod):
    """Laid over what he plays as his second phase begins (`act`): drawn up straight over the cane, the shaking gone."""
    b = mod.base(sk, hang=False)
    rest = carried(b)
    c = Clip('phase', 120, base=b)
    c.key(0, **rest)
    tall = struck(mod, sk, dict(rest, hips=(0.0, 0.025, 0.01)), [-0.3, 1.1, 0.3], [-0.31, 0.02, 0.32], pitch=-15, head=-4)
    tall = dict(tall, spine=(-5, 0, 0), neck=(-2, 0, 0), curlL=(80,), thumbL=(50,))
    c.key(24, ease='smooth', **tall)  # the stoop let go: the tall lean man
    c.key(40, ease='smooth', **dict(tall, head=(-6, 0, 0), jaw=(6, 0, 0)))
    c.key(84, ease='smooth', **dict(tall, head=(-5, 0, 0)))
    c.key(120, ease='smooth', **rest)
    c.mark(cry=40)
    planted(c, 120)
    return c.layer(reachable(mod, sk))


def made():
    return (stagger, death, arrive, phase)
