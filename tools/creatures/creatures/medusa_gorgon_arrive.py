"""
The Gorgon's arrival (docs/CREATURE_MODELS.md §8), on the shots and sounds of her scene (data/cutscenesMore.ts): "Do not look. The
picture looks, for a moment, and is let go." In "Medusa's Coil" what is looked at first is the hair, "as if it had possessed some separate,
unholy vitality of its own"; and her look all but takes the teller: "For a minute I couldn't move, and she came within an ace of
completely hypnotising me". So she is turned from them, her head bent, and only the ropes move; one hand goes up to them as it might to a
beast that is hers. Then her face comes round, not hurried, and the eyes are on them as the picture goes gold; the ropes stand out about
it; she sways, and they sway with her, a little after, and nothing else of her moves; and with the last hiss "her coiled hair visibly
tightened about her head", and she lets them go.
"""

from __future__ import annotations

from math import pi, sin, tau

import numpy as np

from biped_blow import place, reachable
from keykit import Clip

from medusa_gorgon_clips import FEET, writhe
from medusa_gorgon_poses import rest

FRAMES = 384
AWAY = 64  # her head turned from them, a hand at the ropes
LOOKS = 134  # her eyes on them (the gold)
STAND = 164  # the ropes stood out about her face
SWAYS = (170, 262)
TIGHTENS = 284  # the last hiss


def arrive(sk, mod):
    b = mod.base(sk, hang=False)
    r = rest(b)
    c = Clip('arrive', FRAMES, base=b)
    c.key(0, **r)
    away = dict(r, hips_rot=(0, 6, 2), chest=(3, 12, 2), neck=(6, 16, 3), head=(12, 24, 6), hair=(0.0, 0.0, 0.06), float=(1.0, 0.1, 0.0), curlR=(16,), wristR=(-16, 0, 10), elbowR=(-0.9, -0.3, 0.1),
                handR=np.asarray(b['handR'], float) + [-0.07, 0.06, 0.09])
    c.key(16, ease='smooth', **away)
    c.key(AWAY - 14, ease='smooth', **place(mod, sk, away, 'R', 'palmR', (-0.26, 1.20, 0.40)))
    c.key(AWAY, ease='smooth', **place(mod, sk, dict(away, curlR=(26,)), 'R', 'palmR', (-0.30, 1.34, 0.34)))  # held out for them to come to
    c.key(AWAY + 28, ease='smooth', **place(mod, sk, dict(away, head=(13, 21, 5), curlR=(12,)), 'R', 'palmR', (-0.31, 1.38, 0.35)))
    c.key(LOOKS - 12, ease='smooth', **dict(r, chest=(0, 3, 0), neck=(3, 5, 1), head=(7, 8, 2), hair=(0.0, 0.02, 0.10)))
    looks = dict(r, chest=(-2, 0, 0), neck=(2, 0, 0), head=(-4, 0, 0), hair=(0.0, 0.05, 0.16), float=(1.0, 0.0, 0.0))
    c.key(LOOKS, ease='smooth', **looks)
    stand = dict(looks, chest=(-3, 0, 0), hair=(0.0, 0.11, 0.30), float=(1.0, -0.2, 0.0))
    c.key(STAND, ease='smooth', **stand)
    c.key(SWAYS[1], ease='smooth', **dict(stand, hair=(0.0, 0.10, 0.27), float=(1.0, 0.2, 0.0)))
    tight = dict(r, chest=(-1, 0, 0), neck=(1, 0, 0), head=(-6, 0, 4), hair=(0.05, 0.02, 0.02), float=(1.0, 0.1, 0.0))
    c.key(TIGHTENS, ease='smooth', **tight)  # drawn in about her head
    c.key(TIGHTENS + 40, ease='smooth', **dict(tight, head=(-5, -4, -3), hair=(0.05, 0.02, 0.05)))
    c.key(FRAMES, ease='smooth', **r)

    def sways(f, ch):  # as a snake that has found what it looks at
        k = sin(pi * np.clip((f - SWAYS[0]) / (SWAYS[1] - SWAYS[0]), 0.0, 1.0))
        for name, lag, much in (('hips_rot', 0, 1.0), ('chest', 4, 2.2), ('neck', 8, 2.0), ('head', 12, 3.0)):
            a = k * much * sin(tau * (f - SWAYS[0] - lag) / 46.0)
            ch.add(name, (0.0, 0.5 * a, a))
        ch.add('hair', (0.0, 0.0, 0.02 * k * sin(tau * (f - SWAYS[0] - 18) / 46.0)))

    def speaks(f, ch):  # the lips hardly moving
        k = float(np.interp(f, (LOOKS + 4, LOOKS + 16, SWAYS[1] - 10, SWAYS[1]), (0.0, 1.0, 1.0, 0.0)))
        ch.add('jaw', (2.0 * k * max(0.0, sin(tau * f / 23.0)) * max(0.0, sin(tau * f / 71.0)), 0.0, 0.0))
    c.layer(sways).layer(speaks)
    c.layer(writhe(FRAMES, 0.8, loop=False, f0=0, f1=FRAMES))
    for a in FEET:
        c.plant(a, 0, FRAMES)
    c.mark(cry=LOOKS, whole=[14])
    return c.layer(reachable(mod, sk))
