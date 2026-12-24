"""
Keziah Mason's arrival (docs/CREATURE_MODELS.md §8), on the shots and sounds of her scene (data/cutscenesBoss.ts): "The corners of the
room do not agree." In the tale ("The Dreams in the Witch House") she went out of Salem gaol by "lines and curves that could be made to
point out directions leading through the walls of space to other spaces beyond"; and to Gilman she "always appeared out of thin air near the
corner where the downward slant met the inward slant. She seemed to crystallise at a point closer to the ceiling than to the floor".
So she does not walk in: she is there edgewise, off the floor and out of true with it, folded as narrow as she will go; she turns out of
that angle, too far, and back, and is let down onto the boards. Then the stare, "evil, sardonic, and seemingly unmotivated", the head
last to come up; the knife beside it; and the bowl held out, which is what she came for.
"""

from __future__ import annotations

from math import sin

import numpy as np

from biped_blow import held, place, reachable
from biped_carried import along, carried
from keykit import Clip

LENGTH = 424
EDGE = 12  # she is there, edgewise
TURNS, PAST, DOWN = 62, 100, 138  # turns out of the angle ("The corners of the room do not agree"), too far, and is let down
STARES = 186  # the head comes up
KNIFE, SHOWN = 236, 292  # the knife brought up beside it, and held there
BOWL, GIVES = 334, 376  # and the bowl held out


def arrive(sk, mod):
    b = mod.base(sk, hang=False)
    rest = held(b)
    c = Clip('arrive', LENGTH, base=b)
    c.key(0, **rest)
    folded = dict(rest, hips_rot=(-4, 0, 15), spine=(2, 0, 4), chest=(8, 0, 4), neck=(8, 0, 0), head=(20, 0, 6), elbowL=(0.7, -0.6, -0.4), elbowR=(-0.7, -0.6, -0.4),
                  handL=np.asarray(b['handL'], float) + [-0.02, 0.05, 0.04], handR=np.asarray(b['handR'], float) + [0.02, 0.05, 0.05])
    c.key(EDGE, ease='out', **folded)
    c.key(TURNS, ease='smooth', **dict(folded, head=(22, 0, 7)))  # wholly still
    c.key(PAST, ease='smooth', **dict(folded, hips_rot=(2, 0, -13), spine=(0, 0, -4), chest=(6, 0, -4), head=(16, 6, -8)))
    given = dict(rest, hips=(0.0, -0.05, 0.02), hips_rot=(6, 0, 3), spine=(4, 0, 0), chest=(6, 0, 0), neck=(8, 0, 0), head=(18, -2, 0))
    c.key(DOWN, ease='in', **given)  # her weight on the boards
    c.key(DOWN + 16, ease='smooth', **dict(rest, hips=(0.0, 0.0, 0.0), chest=(3, 0, 0), neck=(6, 0, 0), head=(16, 0, 0)))
    stare = dict(rest, hips=(0.0, -0.01, 0.02), chest=(4, 0, 0), neck=(10, 0, 0), head=(-15, 0, 5), jaw=(2, 0, 0))
    c.key(STARES, ease='smooth', **stare)  # the head thrust out and up at them
    c.key(STARES + 28, ease='smooth', **dict(stare, neck=(11, 0, 0), head=(-17, 0, 6), jaw=(6, 0, 0)))  # and the grin opens
    lifted = place(mod, sk, dict(stare, neck=(11, 0, 0), head=(-17, 3, 7), jaw=(6, 0, 0), chest=(2, 4, -2), elbowR=(-0.9, -0.5, -0.2)), 'R', 'palmR', (-0.38, 1.03, 0.36), toward=(-0.45, 1.0, 0.25), bone='knife')
    c.key(KNIFE, ease='smooth', **lifted)  # the knife beside it
    c.key(SHOWN, ease='smooth', **dict(lifted, head=(-16, -2, -5), jaw=(5, 0, 0)))  # cocked the other way: she looks them over
    c.key(BOWL - 18, ease='smooth', **dict(rest, neck=(6, 0, 0), head=(-10, 0, 0), jaw=(3, 0, 0), handR=np.asarray(b['handR'], float) + [-0.05, 0.06, 0.04]))
    offers = place(mod, sk, dict(rest, hips=(0.0, 0.0, 0.03), hips_rot=(4, -6, 0), chest=(4, -8, 0), neck=(8, 0, 0), head=(-14, 6, 4), jaw=(4, 0, 0), elbowL=(0.8, -0.5, -0.2)), 'L', 'palmL', (0.20, 0.86, 0.52))
    c.key(BOWL, ease='smooth', **offers)
    c.key(GIVES, ease='smooth', **dict(offers, head=(-15, 6, 6), jaw=(6, 0, 0)))
    c.key(LENGTH, ease='smooth', **rest)

    def mutters(f, ch):  # the thin old jaw never quite shut while she looks
        k = np.interp(f, (STARES, STARES + 30, SHOWN, BOWL - 20), (0.0, 1.0, 1.0, 0.0))
        ch.add('jaw', (1.6 * k * max(0.0, sin(0.23 * f)) * max(0.0, sin(0.071 * f)), 0.0, 0.0))
        ch.add('head', (0.5 * k * sin(0.31 * f), 0.0, 0.7 * k * sin(0.19 * f)))
    c.layer(mutters)
    c.layer(reachable(mod, sk))
    c.layer(carried(mod, sk, along((0, 0.0), (EDGE, 84.0), (TURNS, 84.0), (PAST, -30.0), (DOWN, 6.0), (DOWN + 16, 0.0)),
                    along((0, (0.0, 0.0, 0.0)), (EDGE, (0.0, 0.34, -0.06)), (TURNS, (0.0, 0.34, -0.06)), (PAST, (0.0, 0.26, -0.03)), (DOWN, (0.0, 0.0, 0.0)), (DOWN + 1, (0.0, 0.0, 0.0)))))
    c.mark(whole=[10])
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, DOWN + 16, LENGTH)
    return c
