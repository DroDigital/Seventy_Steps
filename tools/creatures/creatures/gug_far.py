"""
What the gug does from afar (docs/creature_models/gug.md; data/foeMovesGreater.ts), each on its move's frames. The gugs "reared stone
circles": the left pair goes into the ground, tears a standing stone up out of it and throws it flat from over the shoulder (`gug_stone`:
the stone is gug_stone.py's, a speck under the ground that grows up between the paws while they strain at it, held then between two flat
palms, and gone again on the frame the simulation looses its own). And it has no voice: it lets itself down onto its four paws, the face
shut and frowning, and then the face speaks (`gug_grimace`): the brows climb, the eyes swell and stand out, the mouth comes open from the
crown to the chin and works there, without a sound.
"""

from __future__ import annotations

from math import sin

import numpy as np

from gug_blows import begin, eyed, finish, gaping, meet
from gug_life import SIDES, smooth


# the left pair on the stone: the V drawn in and the fingers laid along it, the palms within a hand's breadth of it; no wrist gives while it bears
GRIP = dict(splayL=(3.0,), claspL=(0.9,), curlL=(-9,), wristL=(-1, 0))


def gug_stone(sk, mod):
    """The stone: it bows to its left and drives the left pair into the ground, looking down at it, the right pair spread on its knee; strains
    there, shaking, and the crown of the stone breaks the ground between the paws; comes up with it, slowly and then all at once, turning
    under it, and has it over its shoulder, leaning back beneath the weight (the tell); then the hips go, the trunk after them, and the arm brings the
    stone over and lets it go flat and low; the empty paws fly on across, it is drawn a step after them in the shoulders, and rocks back."""
    c, r, m = begin('gug_stone', mod, sk)
    n, loose = m['frames'], m['volley']['frame']
    c.key(0, **r)
    c.key(5, ease='smooth', hungL=(0.0,))
    whole = r
    r = {k: v for k, v in r.items() if k not in ('stone_held', 'morph_stone')}  # (the stone has its own keys)
    dig = dict(r, hips=(0.10, -0.42, -0.10), hips_rot=(36, 13, 6), spine=(14, 8, 2), chest=(11, 12, 6), face=(34, 24, 8), hungL=(0.0,), palmL=(-0.4, -0.2, -0.9), claspL=(0.75,), splayL=(15.0,),
               curlL=(14,), thumbL=(8,), wristL=(0, 0), elbowL=(0.9, 0.25, -0.5), hangR=r['hangR'] + [0.26, 0.50, 0.26], curlR=(34,), toesL=(-4, 0, 0), **gaping(5.0), **eyed(1.0, 0.0, 0.0, 0.5))
    dig = meet(mod, sk, dig, 'L', (1.34, 0.10, 1.56))
    c.key(9, ease='smooth', stone_held=(0.0,))
    c.key(11, ease='smooth', **dict(dig, hips=dig['hips'] + [0.0, 0.05, 0.0], handL=dig['handL'] + [0.02, 0.30, -0.05], curlL=(2,), fanL=(8,), claspL=(0.5,)))
    c.key(14, ease='in', **dict(dig, hips=dig['hips'] + [0.0, -0.05, 0.02], fanL=(2,)))
    c.key(15, ease='smooth', stone_held=(1.0,), morph_stone=(1.0,))  # (a speck under the ground: it grows up into the paws while they strain)
    for k, f in enumerate((16, 18, 20, 22)):  # it strains: the back works, the paws do not come
        pull = 0.5 - 0.5 * (-1) ** k
        c.key(f, ease='smooth', **dict(dig, hips=dig['hips'] + [0.012 * (-1) ** k, 0.035 * pull + 0.006 * k, -0.02 * pull], spine=(14 - 2.5 * pull, 8, 2 + (-1) ** k), chest=(11 - 3.0 * pull, 12, 6 - 1.5 * (-1) ** k),
                                       face=(34 - 1.5 * k, 24, 8 + 3 * (-1) ** k), curlL=(14 - 6 * k,), scapL=(0, 0, 4 + 5 * pull), hangR=r['hangR'] + [0.26, 0.46, 0.20 - 0.05 * pull],
                                       **gaping(4.0 + 2.5 * k, 2.0 * (-1) ** k), **eyed(1.0 + 0.03 * k, 0.005 * k, 0.0, 0.6 - 0.1 * k)))
    c.key(22, ease='smooth', morph_stone=(0.0,))
    heave = dict(dig, hips=(0.12, -0.24, -0.16), hips_rot=(25, 16, 5), spine=(9, 9, 2), chest=(3, 15, 6), face=(20, 22, 3), elbowL=(1.0, 0.1, -0.35), scapL=(0, 0, 12), **GRIP, hangR=r['hangR'] + [-0.05, 0.20, -0.12],
                 **gaping(16.0, 4.0), **eyed(1.12, 0.02, 0.05))
    heave = meet(mod, sk, heave, 'L', (1.72, 1.28, 1.36))
    c.key(29, ease='in', **heave)
    c.key(32, ease='smooth', palmL=(-0.75, -0.6, -0.35))
    swing = dict(heave, hips=(0.12, -0.12, -0.20), hips_rot=(10, 22, 0), spine=(3, 13, 0), chest=(-3, 22, 2), face=(10, 6, -2), handL=(2.50, 3.25, 1.50), palmL=(-0.75, -0.55, 0.35), elbowL=(0.7, -0.6, -0.4),
                 hangR=r['hangR'] + [-0.20, 0.24, 0.10], **gaping(9.0, 2.0))
    c.key(35, ease='smooth', **swing)
    c.key(38, ease='smooth', palmL=(-0.55, -0.10, 0.85))
    top = dict(swing, hips=(0.06, -0.15, -0.25), hips_rot=(-3, 26, -4), spine=(-5, 15, -2), chest=(-10, 26, -3), face=(6, 0, -8), handL=(1.98, 5.18, -0.62), palmL=(-0.15, 0.45, 0.88), elbowL=(1.0, 0.15, 0.30),
               scapL=(0, 0, 18), hangR=r['hangR'] + [-0.24, 0.52, 0.72], curlR=(10,), fanR=(6,), palmR=(0.5, -0.85, -0.15), toesR=(-5, 0, 0), **gaping(12.0, 3.0), **eyed(1.10, 0.02, 0.05))
    c.key(42, ease='smooth', **top)
    c.key(48, ease='smooth', **dict(top, hips=(0.05, -0.19, -0.29), hips_rot=(-5, 29, -5), chest=(-12, 29, -4), face=(9, -2, -11), handL=(1.92, 5.05, -0.92), hangR=r['hangR'] + [-0.22, 0.58, 0.86],
                                    **gaping(17.0, 4.0), **eyed(1.14, 0.03, 0.06)))
    over = dict(top, hips=(-0.02, -0.24, 0.04), hips_rot=(12, 8, 1), spine=(5, 7, 0), chest=(1, 14, 0), face=(10, -2, -3), handL=(1.70, 5.20, 0.72), palmL=(0.0, 0.2, 1.0), hangR=r['hangR'] + [-0.42, 0.40, 0.14])
    c.key(52, ease='in', **over)
    cast = dict(over, hips=(-0.08, -0.32, 0.16), hips_rot=(26, -10, 4), spine=(12, -6, 0), chest=(9, -8, -2), face=(12, -2, 4), palmL=(0.0, -0.85, 0.5), elbowL=(1.0, 0.35, -0.2),
                scapL=(0, 0, 6), hangR=r['hangR'] + [-0.46, 0.26, -0.40], palmR=r['palmR'], **gaping(20.0, 4.0), **eyed(1.10, 0.02, 0.05))
    cast = meet(mod, sk, cast, 'L', (0.92, 2.92, 2.98))
    c.key(loose, ease='linear', **cast)
    c.key(loose, ease='linear', morph_stone=(0.0,), stone_held=(1.0,))
    c.key(loose + 1, ease='linear', morph_stone=(1.0,), stone_held=(1.0,))
    c.key(loose + 5, ease='linear', stone_held=(0.0,))
    past = dict(cast, hips=(-0.12, -0.38, 0.20), hips_rot=(33, -22, 5), spine=(14, -13, 0), chest=(12, -20, -4), face=(9, -3, 8), palmL=(-0.6, -0.5, -0.5), claspL=(0.0,), elbowL=(0.8, 0.5, 0.2), wristL=(26, 0), curlL=(38,),
                fanL=(8,), hangR=r['hangR'] + [-0.40, 0.28, -0.62], **gaping(12.0))
    past = meet(mod, sk, past, 'L', (-0.30, 1.34, 2.72))
    c.key(loose + 7, ease='out', **past)
    slack = dict(past, palmL=(0.1, -0.6, -0.75), hips=(-0.08, -0.30, 0.10), hips_rot=(27, -13, 2), spine=(12, -8, 0), chest=(11, -11, -1), face=(5, -1, 3), wristL=(14, 0), curlL=(26,), hangR=r['hangR'] + [-0.10, 0.06, -0.12], **gaping(4.0), **eyed(1.0, 0.0, 0.03))
    c.key(loose + 15, ease='smooth', **meet(mod, sk, slack, 'L', (0.42, 1.02, 2.34)))
    back = dict(r, hips=(0.03, -0.13, -0.08), hips_rot=(10, 4, -1), chest=(7, 3, 0), face=(2, 0, -4), hungL=(0.6,), handL=(1.75, 1.50, 1.05))
    c.key(loose + 28, ease='smooth', **back)
    c.key(loose + 34, ease='smooth', hungL=(1.0,), hangL=r['hangL'] + [0.20, 0.06, 0.06])
    c.key(n, ease='smooth', **whole)
    c.mark(loose=loose)
    finish(c, mod, sk, m, 1.7)

    def clamped(f, ch):  # (the paws' own sway stops while they have the stone between them)
        free = 1.0 - smooth((f - 23) / 6) * (1.0 - smooth((f - loose) / 4))
        for paw in ('LA', 'LB'):
            ch['wrist' + paw] = ch.v('wrist' + paw) * free

    c.layer(clamped)
    return c


def gug_grimace(sk, mod):
    """The face that speaks: it lets itself down onto the knuckles of all four paws, one pair after the other, the head sinking between the
    shoulders with the brows drawn down over the eyes and the mouth shut hard (the tell); draws back and swells; then the head comes up and
    the whole face opens, the crown first and the chin last, and works there wide, the halves grinding against each other, the eyes rolling
    out to either side, the brows climbing past each other, the head wavering as if it told a long thing; shuts bit by bit; and it gets up."""
    c, r, m = begin('gug_grimace', mod, sk)
    n = m['frames']
    f0, f1 = m['effect']['window']
    c.key(0, **r)
    c.key(8, ease='smooth', standR=(-1.26, 1.62, 0.0), standL=(1.26, 1.66, 0.0))
    bow = dict(r, hips=(-0.05, -0.33, -0.10), hips_rot=(28, -4, 2), spine=(12, -3, 0), chest=(8, -5, 2), face=(26, -5, 5), standR=(-1.26, 1.62, 1.0), **gaping(3.0), **eyed(0.94, -0.01, -0.02, 0.8))
    bow.pop('standL')
    c.key(18, ease='smooth', **bow)
    shut = dict(bow, hips=(0.03, -0.45, -0.06), hips_rot=(34, 2, -1), spine=(14, 1, 0), chest=(11, 2, -1), face=(40, 2, -4), scapL=(0, 0, 7), scapR=(0, 0, -7), belly=(5, 0, 0), standR=(-1.26, 1.62, 1.0),
                standL=(1.26, 1.66, 1.0), **gaping(-1.0), **eyed(0.86, -0.025, -0.035, 1.3))
    c.key(26, ease='smooth', **shut)
    c.key(36, ease='smooth', **dict(shut, hips=(0.02, -0.47, -0.13), hips_rot=(33, 1, 0), chest=(8, 1, 0), face=(46, 0, 3), belly=(-4, 0, 0), scale_belly=(1.05,), **gaping(-1.5, 0.0, 2.0), **eyed(0.84, -0.03, -0.04, 1.5)))
    c.key(42, ease='smooth', **dict(shut, hips=(0.0, -0.49, -0.16), hips_rot=(32, 0, 0), chest=(7, 0, 0), face=(44, 0, -3), belly=(-6, 0, 0), scale_belly=(1.07,), **gaping(1.0, 3.0, -2.0), **eyed(0.90, -0.02, -0.02, 1.2)))
    told = [  # the frame: the head, the mouth, the eyes, the hips
        (f0, (6, 0, 0), gaping(34.0, 9.0), eyed(1.42, 0.05, 0.10), (0.0, -0.40, -0.04)), (f0 + 4, (-6, 2, -3), gaping(45.0, 2.0, 3.0), eyed(1.56, 0.065, 0.13), (0.0, -0.37, 0.02)),
        (f0 + 9, (-3, 8, 9), gaping(39.0, -6.0, -8.0), eyed(1.50, 0.055, 0.11), (0.03, -0.39, 0.03)), (f0 + 14, (-8, -4, -10), gaping(47.0, 6.0, 8.0), eyed(1.58, 0.07, 0.13), (-0.03, -0.38, 0.05)),
        (f0 + 19, (-4, -9, 6), gaping(40.0, -7.0, -7.0), eyed(1.52, 0.055, 0.11), (-0.03, -0.39, 0.04)), (f1, (-9, 3, -4), gaping(48.0, 3.0, 5.0), eyed(1.60, 0.07, 0.13), (0.0, -0.37, 0.05)),
    ]
    for k, (f, head, mouth, eyes, hips) in enumerate(told):
        c.key(f, ease='in' if k == 0 else 'smooth', **dict(shut, hips=hips, hips_rot=(33 + (-1) ** k, 0.3 * head[1], 0), spine=(12, 0.2 * head[1], 0), chest=(5 - (-1) ** k, 0.3 * head[1], 0.2 * head[2]), face=head,
                                                           belly=(2.0 * (-1) ** k, 0, 0), scale_belly=(1.0,), scapL=(0, 0, 3), scapR=(0, 0, -3), **mouth, **eyes))
    c.key(f1 + 7, ease='smooth', **dict(shut, hips=(0.0, -0.42, -0.02), hips_rot=(33, 0, 0), chest=(8, 0, 0), face=(8, -2, 7), **gaping(22.0, -8.0, -5.0), **eyed(1.25, 0.03, 0.06)))
    c.key(f1 + 13, ease='smooth', **dict(shut, hips=(0.03, -0.40, -0.04), hips_rot=(30, -2, 1), chest=(9, -2, 0), face=(18, 0, -5), **gaping(6.0, -3.0, 4.0), **eyed(1.05, 0.0, 0.0, 0.3)))
    c.key(f1 + 14, ease='smooth', standL=(1.26, 1.66, 1.0), standR=(-1.26, 1.62, 1.0))
    c.key(f1 + 22, ease='smooth', standL=(1.26, 1.66, 0.0), **{k: v for k, v in dict(r, hips=(0.02, -0.20, -0.02), hips_rot=(19, -2, -1), chest=(10, -3, 0), face=(8, 1, 3)).items() if k not in ('standL', 'standR')})
    c.key(f1 + 26, ease='smooth', standR=(-1.26, 1.62, 0.0))
    c.key(n, ease='smooth', **r)

    def trembling(f, ch):
        """It shakes with the effort of what it says."""
        w = smooth((f - f0) / 4.0) * smooth((f1 + 5 - f) / 6.0)
        for S, s in SIDES:
            ch.add('jaw' + S, w * np.array([1.2 * sin(2.3 * f), s * 2.0 * sin(2.9 * f + s), 0.0]))
            ch.add('eye' + S, w * np.array([5.0 * sin(0.55 * f + 1.5 * s), s * (12.0 + 9.0 * sin(0.42 * f + 0.8 * s)), 0.0]))
            ch.add('brow_up' + S, (w * 0.018 * sin(0.8 * f + 1.6 * s),))
        ch.add('head', w * np.array([0.7 * sin(2.1 * f), 0.8 * sin(1.7 * f), 0.9 * sin(2.6 * f)]))
    c.layer(trembling)
    c.mark(cast0=f0, cast1=f1)
    return finish(c, mod, sk, m, 2.6, face=0.5, loose=0.3)


def made():
    return (gug_stone, gug_grimace)
