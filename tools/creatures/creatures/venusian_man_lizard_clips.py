"""
The Venusian man-lizard's carried clips (docs/creature_models/venusian_man_lizard.md). "They walked erect on their odd, thick stumps, and
their suction-discs made curious noises in the mud": it stands erect on its two posts, sways, nods, tastes the air with its snout, its
four tentacles never out of talk, and now and then one of them brushes a fly from its face; it walks and trots stiffly, each sucker
set down flat, held, and peeled off the ground from the heel, so its whole body rocks over every step; it turns by lifting one stump
after the other out of the mud; and to be out of the way it leaps on both at once. What its tentacles say is
venusian_man_lizard_talk.py; its blows are venusian_man_lizard_blows.py, its dart and its laugh venusian_man_lizard_far.py, its
stagger and its fall venusian_man_lizard_fall.py. What the tale does not give is invented to fit, and listed in the sheet.
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np

import biped
import biped_gait as gaitkit
from biped_blow import held
from keykit import Clip

import venusian_man_lizard_tentacles as grown
from venusian_man_lizard_talk import alive, bounce, talk

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['venusian_man_lizard']
MOVES = GAME['moves']
FEET = ('heelL', 'ballL', 'heelR', 'ballR')


def swung(s, forward, out=0.0):
    import venusian_man_lizard as made
    return biped.swung(made, s, forward, out)


def rest(b):
    """Every channel its clips key, as it is carried: a clip's first key and its last."""
    b = dict(b)
    b.update({k: (0.0, 0.0, 0.0) for k in ('wristL', 'wristR') if k not in b})  # (its wrists are `bendL`/`bendR`: venusian_man_lizard_hold.py)
    out = dict(held(b, 'footL', 'footR', 'footL_rot', 'footR_rot', 'kneeL', 'kneeR', 'bendL', 'bendR', 'loose'), root_rot=(0, 0, 0),
               toeL=(0.0,), toeR=(0.0,))
    out.pop('wristL'), out.pop('wristR')
    return {k: np.asarray(v, float) for k, v in out.items()}


def idle(sk, mod):
    """It stands and watches: swaying on its stumps, nodding, the snout lifted to taste the air, the four tentacles in talk; and the outer
    one on its left goes up and brushes a fly from its cheek, the head drawn a little aside from it."""
    n = 360
    c = Clip('idle', n, loop=True, base=mod.base(sk))
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0), chest=(0, 0, 0))
    c.key(56, ease='smooth', head=(4, 12, 3), neck=(1, 6, 0), chest=(0, 3, 0))
    for f, nod, neck in ((84, -7, -2), (102, 9, 4), (119, -5, -1), (138, 7, 3)):  # ("sometimes nodding their heads": twice, the second less)
        c.key(f, ease='smooth', head=(nod, 9, 1), neck=(neck, 4, 0), chest=(0.12 * nod, 2, 0))
    c.key(182, ease='smooth', head=(1, -5, -6), neck=(0, -3, -2), chest=(0, 0, 0))  # drawn aside from the fly
    c.key(214, ease='smooth', head=(-1, -7, -5), neck=(0, -3, -1), chest=(0, -1, 0))
    c.key(270, ease='smooth', head=(5, -13, -2), neck=(2, -7, 0), chest=(0, -3, 0))
    c.key(318, ease='smooth', head=(-5, -6, 0), neck=(-2, -3, 0), chest=(0, -1, 0))
    c.key(n, ease='smooth', head=(0, 0, 0), neck=(0, 0, 0), chest=(0, 0, 0))
    brush = {0: (0.0, (0.3, 1.45, 0.45)), 146: (0.0, (0.3, 1.45, 0.5)), 168: (0.75, (0.33, 1.72, 0.5)), 180: (1.0, (0.22, 1.9, 0.34)), 187: (1.0, (0.27, 1.85, 0.4)),
             194: (1.0, (0.21, 1.93, 0.33)), 203: (0.9, (0.36, 1.9, 0.5)), 226: (0.0, (0.34, 1.5, 0.5)), n: (0.0, (0.3, 1.45, 0.45))}
    for f, (on, to) in brush.items():
        c.key(f, ease='smooth', tenC_on=(on,), tenC_to=to, tenC_bow=(1.6, -0.3, 0.7), tenC_hook=(-35.0,))

    def sway(f, ch):
        a = tau * f / n
        draw = 0.5 - 0.5 * cos(3 * a)  # three slow breaths a loop
        over = 0.021 * sin(a) + 0.017 * sin(2 * a + 0.7)  # from one stump onto the other, never twice alike
        late = 0.021 * sin(a - 0.35) + 0.017 * sin(2 * a - 0.05)
        ch.add('hips', (over, -0.006 * draw - 6.0 * over * over, 0.009 * sin(2 * a + 0.4)))
        ch.add('hips_rot', (0.9 * sin(2 * a), 2.0 * sin(a + 0.5), -62.0 * over))
        ch.add('chest', (-1.4 * draw, -1.2 * sin(a + 0.2), 34.0 * late))
        ch.add('neck', (0.0, 0.0, 20.0 * late))
        ch.add('head', (0.0, 0.0, 26.0 * late))
        ch.add('hangL', (0.004 * sin(2 * a), 0.008 * draw, 0.012 * sin(2 * a - 0.8)))
        ch.add('hangR', (0.0, 0.007 * draw, 0.01 * sin(2 * a + 1.6)))
        ch.add('bendR', (2.5 * sin(2 * a + 0.9), 2.0 * sin(a), 0.0))  # (the point drifting)
        ch.add('curlL', (5.0 * max(0.0, sin(3 * a + 0.8)),))
        ch['scale_chest'] = (1.0 + 0.012 * draw, 1.0, 1.0 + 0.03 * draw)
    c.layer(sway).layer(talk(n, loud=1.0)).layer(alive(n, blinks=(64, 178, 189, 290)))
    for a in FEET:
        c.plant(a, 0, n)
    return c


def _rolling(u, ch, swing, deep, rock, pump, lean, drop, wide, late=0.03):
    """The body over two posts: it rocks onto each as it comes down, rises over it and drops to the next; the arms, held `wide` and up of
    its thighs, swing a little late, the sword's point nodding with the step."""
    a = tau * (u + late)
    ch.add('hips', (0.036 * rock * sin(a), -drop + deep * cos(2 * tau * (u - 0.47)), 0.0))
    ch.add('hips_rot', (lean, -5.0 * rock * cos(a), -4.2 * rock * sin(a)))
    ch.add('spine', (0.3 * lean, 0.0, 1.2 * rock * sin(a - 0.3)))
    ch.add('chest', (1.2 * sin(2 * a + 0.6), 8.0 * rock * cos(a), 1.6 * rock * sin(a - 0.5)))
    ch.add('neck', (-0.6 * lean, -1.5 * rock * cos(a), 0.0))
    ch.add('head', (-0.7 * lean + 1.6 * sin(2 * a - 0.7), -1.5 * rock * cos(a), 1.6 * rock * sin(a - 0.8)))
    ch.add('hangL', np.asarray(swung('L', -pump * cos(a - 0.35), 4.0 + 2.0 * sin(a))) + wide)
    ch.add('hangR', np.asarray(swung('R', 0.45 * pump * cos(a - 0.35), 4.0 - 2.0 * sin(a))) + np.asarray(wide) * [-1.0, 1.0, 1.0])
    ch.add('bendL', (6.0 * sin(a - 0.6), 0.0, 5.0 * sin(a - 0.9)))
    ch.add('bendR', (3.5 * sin(2 * a - 0.5), 0.0, 2.0 * sin(a - 0.8)))
    ch.add('curlL', (6.0 + 6.0 * sin(a - 0.7),))


walk = gaitkit.gait('walk', 60, 1.15, {'L': gaitkit.Foot(0.0, 0.63, lift=0.085, strike=3, push=26, flat=0.08, rise=0.62, yaw=-5),
                                       'R': gaitkit.Foot(0.5, 0.63, lift=0.085, strike=3, push=26, flat=0.08, rise=0.62, yaw=-5)},
                    lambda u, ch, swing: _rolling(u, ch, swing, 0.013, 1.0, 10.0, 1.5, 0.044, (0.02, 0.03, 0.0)))
run = gaitkit.gait('run', 39, 2.2, {'L': gaitkit.Foot(0.0, 0.42, lift=0.13, strike=4, push=34, flat=0.1, rise=0.52, yaw=-5),
                                    'R': gaitkit.Foot(0.5, 0.42, lift=0.13, strike=4, push=34, flat=0.1, rise=0.52, yaw=-5)},
                   lambda u, ch, swing: _rolling(u, ch, swing, 0.026, 1.25, 20.0, 5.0, 0.103, (0.05, 0.13, 0.02)))


def _round(u, ch, swing):
    """Turning on the spot: the head goes round first; the body tips onto the stump that stands while the other is peeled loose."""
    a = tau * u
    ch.add('hips', (0.03 * sin(a + 0.5), -0.014 + 0.008 * sin(2 * a), 0.0))
    ch.add('hips_rot', (1.0, 0.0, -3.0 * sin(a + 0.5)))
    ch.add('chest', (0.0, 5.0 + 1.5 * sin(a), 1.2 * sin(a)))
    ch.add('neck', (0.0, 4.0, 0.0))
    ch.add('head', (2.0 * sin(2 * a), 9.0 + 2.0 * sin(a - 0.8), 1.0 * sin(a)))
    ch.add('hangL', swung('L', -5.0 * sin(a - 0.6), 3.0))
    ch.add('hangR', swung('R', 4.0 * sin(a - 0.6), 3.0))
    ch.add('bendR', (3.0 * sin(a - 1.0), 0.0, 0.0))


turn = gaitkit.turn('turn', 45, 0.8, {'L': 0.0, 'R': 0.34}, _round, lift=0.06)

LOOPS = {'walk': (0.9, 3.5), 'run': (0.7, 8.0), 'turn': (0.9, 2.0)}  # how loud its tentacles talk as it goes, and how far they are tossed


def going(make):
    """A gait with its tentacles' talk and the toss of its steps."""
    def made(sk, mod):
        c = make(sk, mod)
        loud, toss = LOOPS[c.name]
        return c.layer(bounce(c.frames, toss)).layer(talk(c.frames, loud=loud)).layer(alive(c.frames, blinks=(c.frames * 0.7,) if c.name != 'run' else ()))
    return made


def flicked(name, frames, peak, ropes, **at_peak):
    """A wound's flinch (biped_gait.flinch), the four ropes flung by it and the eyes sunk."""
    make = gaitkit.flinch(name, frames, peak, **at_peak)

    def made(sk, mod):
        c = make(sk, mod)

        def fling(f, ch):
            for j, k in enumerate(grown.TENTACLES):
                for i, b in enumerate(grown.bones(k)):
                    t = (f - 1.0 - 0.9 * i - 0.6 * j) / (frames - 7.0)
                    if 0.0 < t < 1.0:
                        w = sin(pi * min(1.0, t * 2.6)) if t < 0.385 else -0.35 * sin(pi * (t - 0.385) / 0.615)
                        ch.add(b, np.array(ropes) * w * (0.5 + 0.22 * i) * (1.0 + 0.2 * (-1) ** j))
        return c.layer(fling).layer(alive(frames, loop=False, blinks=(peak + 1,), sniff=0.0))
    return made


hurt_front = flicked('hurt_front', 24, 5, (-13.0, 0.0, 5.0), hips=(0.0, -0.01, -0.03), hips_rot=(-3, 0, 1), spine=(-4, 0, 0), chest=(-7, 2, 2), neck=(-4, 0, 0),
                     head=(-8, 5, -3), jaw=(10, 0, 0), hangL=(0.05, 0.05, -0.04), hangR=(-0.02, 0.03, -0.04), curlL=(30.0,), snout0=(-14, 0, 0), snout1=(-12, 0, 0))
hurt_back = flicked('hurt_back', 26, 6, (15.0, 0.0, -4.0), hips=(0.0, -0.01, 0.035), hips_rot=(4, 0, 0), spine=(3, 0, 0), chest=(6, -3, -2), neck=(6, 0, 0),
                    head=(-10, -5, 3), jaw=(8, 0, 0), hangL=(0.04, 0.03, 0.05), hangR=(-0.02, 0.02, 0.03), curlL=(26.0,), snout0=(10, 0, 0), snout1=(8, 0, 0))
hurt_left = flicked('hurt_left', 24, 5, (-4.0, 0.0, 15.0), hips=(-0.03, -0.01, 0.0), hips_rot=(0, -3, 4), spine=(0, -2, 3), chest=(1, -6, 6), neck=(0, -3, 4),
                    head=(1, -9, 7), jaw=(8, 0, 0), hangL=(0.04, 0.06, 0.02), hangR=(-0.01, 0.01, 0.0), curlL=(34.0,), snout0=(0, -8, 0), snout1=(0, -8, 0))
hurt_right = flicked('hurt_right', 24, 5, (-3.0, 0.0, -15.0), hips=(0.03, -0.01, 0.0), hips_rot=(0, 3, -4), spine=(0, 2, -3), chest=(1, 6, -6), neck=(0, 3, -4),
                     head=(1, 9, -7), jaw=(8, 0, 0), hangL=(0.02, 0.02, 0.0), hangR=(-0.04, 0.05, 0.01), curlL=(20.0,), snout0=(0, 8, 0), snout1=(0, 8, 0))


def clips(sk, mod):
    import venusian_man_lizard_blows as blows  # (each of these reads this file's FEET, MOVES and rest)
    import venusian_man_lizard_fall as fall
    import venusian_man_lizard_far as far
    from biped_blow import reachable
    made = [idle(sk, mod)] + [make(sk, mod) for make in (going(walk), going(run), going(turn))]
    made += [make(sk, mod) for make in (hurt_front, hurt_back, hurt_left, hurt_right)]
    return made + [make(sk, mod).layer(reachable(mod, sk)) for make in (*fall.made(), *blows.made(), *far.made())]
