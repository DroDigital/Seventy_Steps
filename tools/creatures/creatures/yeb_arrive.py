"""
Yeb's arrival (docs/CREATURE_MODELS.md §8), on the shots, sounds and captions of its scene (data/cutscenesDeep.ts): "Something answers
from the far side of the mound." The tales have the two always together and always below: the "underground shrines of Nug and Yeb" at Irem
("The Last Test"), the ceremonies in "The Mound" that go undescribed; in his letters they are the evil twins. So Yeb comes as Nug comes
(nug_arrive.py), on the same beats and otherwise: not hauled out by its weight, but felt for first. Its two lashes come up out of the
ground and go over it; the crown stands up between them with the cleft already open; the limbs come over the edge one after another, no
two together, and lift it. Then it turns to where its twin is, on the other hand from Nug's turning, and answers.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

from keykit import Clip

import yeb_clips as clips

FRAMES = 460
UNDER = 5.6  # metres: how far under it lies
FEELS = (12, 32, 62)  # the lashes up out of the ground, and going over it
CROWN = 84  # the crown out, and the bellow (1.4 s)
EMBERS = 120  # the plates thrown wide (2.0 s)
LIMBS = {'footR': (96, 112, 128), 'foreL': (110, 128, 144), 'footL': (132, 148, 162), 'foreR': (146, 162, 178)}  # out, over the edge, and down
STANDS = 204
ANSWERS = 216  # the groan (3.6 s): to its twin
ROUND = (264, 302)
OPENS = 378
TWIN = 24.0  # degrees: the other is to its left


def arrive(sk, mod):
    spread, ONE = clips.spread, clips.ONE
    b = clips.carried(sk, mod)
    r = clips.rest(b)
    c = Clip('arrive', FRAMES, base=b)
    feet = (*clips.CONTACTS, *clips.LASHES)

    def at(under, **more):
        keys = dict(r, **more)
        keys['hips'] = np.asarray(keys['hips'], float) + [0.0, -under, 0.0]
        return {k: np.asarray(v, float) for k, v in keys.items() if k not in feet}
    shut = dict(spread(-4.0, -2.0), scale_cleft=ONE * 0.85)
    c.key(0, **at(UNDER + 1.2))  # (as it is carried, and under all of it)
    c.key(8, ease='smooth', **at(UNDER, crown=(4, 0, 0), **shut))
    c.key(FEELS[2], ease='smooth', **at(UNDER - 0.35, crown=(4, 0, 0), **shut))
    c.key(CROWN, ease='out', **at(3.0, hips_rot=(-4, 0, 0), core=(-3, 0, 0), crown=(-6, 0, 0), **spread(9.0, 3.0), scale_cleft=ONE * 1.25))  # the bellow
    c.key(CROWN + 18, ease='smooth', **at(3.15, hips_rot=(-2, 0, 2), crown=(-3, 0, 0), **spread(6.0, 3.0), scale_cleft=ONE * 1.12))
    c.key(EMBERS, ease='out', **at(2.8, hips_rot=(-5, 3, -2), core=(-4, 0, 0), crown=(-6, 2, 0), **spread(16.0, 12.0), scale_cleft=ONE * 1.2))
    c.key(148, ease='smooth', **at(2.3, hips_rot=(0, -4, 3), core=(0, -2, 0), crown=(-2, -2, 0), **spread(9.0, 6.0), scale_cleft=ONE * 1.1))
    c.key(180, ease='smooth', **at(1.2, hips_rot=(3, 3, -2), core=(1, 2, 0), crown=(0, 2, 0), **spread(3.0, 1.5)))
    c.key(STANDS, ease='smooth', **at(-0.02, hips_rot=(-1, 3, 0), core=(0, 4, 0), crown=(-2, 5, 0), **spread(2.0, 1.0)))
    answers = dict(hips=(0.0, 0.08, -0.03), hips_rot=(-4, 7, 0), core=(-3, 0.35 * TWIN, 0), crown=(-5, 0.45 * TWIN, 3), **spread(10.0, 5.0), scale_cleft=ONE * 1.22)
    c.key(ANSWERS, ease='out', **at(0.0, **answers))
    c.key(ANSWERS + 34, ease='smooth', **at(0.0, **dict(answers, hips=(0.0, 0.06, -0.02), **spread(8.0, 4.0), scale_cleft=ONE * 1.14)))
    c.key(ROUND[0], ease='smooth', **at(0.05, hips_rot=(0, 5, 0), core=(0, 6, 0), crown=(0, 8, 0), **spread(-1.0, -1.0)))
    c.key(ROUND[1], ease='smooth', **at(0.10, hips_rot=(2, 0, 0), core=(1, -1, 0), crown=(2, -1, 0), **spread(-3.0, -1.5), scale_cleft=ONE * 0.92))
    c.key(346, ease='smooth', **at(0.16, hips_rot=(3, 0, 0), core=(2, 0, 0), crown=(3, 0, 0), **shut))
    c.key(OPENS, ease='smooth', **at(-0.04, hips_rot=(-3, 0, 0), core=(-3, 0, 0), crown=(-5, 0, 0), **spread(15.0, 10.0), scale_cleft=ONE * 1.2))  # opened on them
    c.key(OPENS + 32, ease='smooth', **at(-0.02, hips_rot=(-2, 0, 0), core=(-2, 0, 0), crown=(-3, 0, 0), **spread(11.0, 7.0), scale_cleft=ONE * 1.12))
    c.key(FRAMES, ease='smooth', **at(0.0))
    for limb, (out, over, down) in LIMBS.items():
        home, x, ahead = r[limb], (1.0 if limb.endswith('L') else -1.0), (1.0 if limb.startswith('fore') else -1.0)
        c.key(0, **{limb: home - [0.0, UNDER + 1.2, 0.0]})
        c.key(FEELS[2], ease='smooth', **{limb: home + [-0.5 * x, -UNDER, -0.4 * ahead]})
        c.key(out, ease='smooth', **{limb: home + [-0.35 * x, -0.9, -0.3 * ahead]})
        c.key(over, ease='out', **{limb: home + [0.0, 1.0, 0.12 * ahead]})
        c.key(down, ease='in', **{limb: home})
        c.key(FRAMES, ease='linear', **{limb: home})
        c.plant(limb, down, FRAMES)
    for lash, x, late in (('lashL', 1.0, 0), ('lashR', -1.0, 14)):
        go = lambda f, ease, p, k=lash, d=late: c.key(f + d, ease=ease, **{k: (p[0] * x, p[1], p[2])})  # noqa: E731
        c.key(0, **{lash: np.asarray(r[lash]) - [0.0, UNDER + 1.2, 0.0]})
        c.key(8, ease='smooth', **{lash: np.asarray(r[lash]) - [0.0, UNDER, 0.0]})
        go(FEELS[1] - 8, 'smooth', (1.35, -1.6, 3.5))
        go(FEELS[1] + 4, 'out', (1.4, 1.2, 3.0))  # up out of the ground
        go(FEELS[1] + 18, 'smooth', (1.7, 0.35, 3.1))  # and laid on it
        go(FEELS[2] + 4, 'smooth', (0.9, 0.25, 3.0))  # and going over it
        go(EMBERS, 'out', (2.0, 1.9, 3.3))
        go(172, 'smooth', (1.9, 0.6, 3.3))
        go(ANSWERS, 'out', (2.3 if x > 0 else 1.7, 1.7 if x > 0 else 0.8, 3.2 if x > 0 else 3.5))
        go(ROUND[0], 'smooth', (1.9, 0.5, 3.5))
        go(346, 'smooth', (1.35, 0.35, 3.5))
        go(OPENS, 'smooth', (2.0, 1.5, 3.8))
        c.key(FRAMES, ease='smooth', **{lash: r[lash]})

    def shakes(f, ch):
        k = float(np.interp(f, (CROWN, CROWN + 10, STANDS - 20, STANDS), (0.0, 1.0, 0.7, 0.0)))
        ch.add('hips', (0.06 * k * sin(tau * f / 21.0), 0.03 * k * sin(tau * f / 13.0), 0.0))
        ch.add('hips_rot', (0.0, 1.5 * k * sin(tau * f / 29.0), 1.4 * k * sin(tau * f / 21.0 + 0.8)))
    c.layer(shakes)
    return c.mark(cry=CROWN, snd_lift=LIMBS['footR'][2], rises=[0], whole=[16])
