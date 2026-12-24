"""
The dolphins kept from passing into the shell they bear (docs/creature_models/nodens.md, Phase 21a). They beat under its back, and a full stroke, or a
shell that tips, would put a fluke through it: on every frame each tail is looked at as it stands (its stock's ridge, the inner blade, the middle
and the outer one), and what of it would come within a finger of the shell is bent down again from the stock, a little to each joint, so that
the stroke only flattens where it meets the shell. And a back that comes up into the shell where that lies on it is pressed down by as much, the
shell staying where it is. nodens_solve.py asks for both.
"""

from __future__ import annotations

import numpy as np

from nodens_poses import bent
from rig import qinv, qrot

# The shell's underside at rest, metres over the ground, by how far from the middle (0.3 to 1.1) and how far back (0.2 to -0.9), read off
# nodens_shell.py's finest; a hand's breadth past its rim it is taken to go on, so that nothing comes up beside the rim and over it.
PAST = 1.30
UNDER = np.array([
    [0.38, 0.37, 0.43, 0.44, 0.57, 0.57, 0.61, 0.77, 0.95], [0.34, 0.38, 0.39, 0.46, 0.51, 0.54, 0.64, 0.81, 0.98], [0.34, 0.36, 0.41, 0.46, 0.48, 0.57, 0.70, 0.90, 1.05],
    [0.37, 0.37, 0.45, 0.45, 0.52, 0.62, 0.74, 0.92, PAST], [0.37, 0.43, 0.44, 0.49, 0.56, 0.64, 0.74, 0.92, PAST], [0.40, 0.43, 0.49, 0.52, 0.57, 0.66, 0.86, 1.00, PAST],
    [0.43, 0.48, 0.49, 0.54, 0.63, 0.72, 0.88, PAST, PAST], [0.48, 0.50, 0.53, 0.60, 0.66, 0.81, 0.96, PAST, PAST], [0.54, 0.56, 0.60, 0.68, 0.84, 0.98, PAST, PAST, PAST],
    [0.63, 0.69, 0.83, 0.90, 1.00, PAST, PAST, PAST, PAST], [0.78, 0.84, 0.96, PAST, PAST, PAST, PAST, PAST, PAST], [PAST] * 9])
# What of the right one's tail is looked at (the left one's is its mirror), at rest: the bone it goes with, and where it is.
LOOKED = (('dt2', (-0.926, 0.526, -0.072)), ('dt3', (-0.904, 0.502, -0.258)), ('dt4', (-0.874, 0.450, -0.457)), ('dt4', (-0.736, 0.409, -0.543)),
          ('dt5', (-0.597, 0.470, -0.720)), ('dt5', (-0.690, 0.420, -0.640)), ('dt5', (-0.840, 0.375, -0.660)))
BACK = ((-0.853, 0.534, 0.182), (-0.923, 0.556, 0.097), (-0.843, 0.508, 0.048), (-0.735, 0.430, 0.104))  # and of its back behind the fin, where it bears (dt1)
CLEAR, SOFT = 0.020, 0.010  # metres
SHARE = np.array([0.0, 0.40, 0.30, 0.20, 0.10])  # what each joint of the tail gives


def under(x, z):
    """How high the shell's underside is over a place at rest, `x` from its middle to either side."""
    i, j = np.clip((0.2 - z) / 0.1, 0.0, 10.999), np.clip((abs(x) - 0.3) / 0.1, 0.0, 7.999)
    a, b, u, v = int(i), int(j), i % 1.0, j % 1.0
    return (1 - u) * ((1 - v) * UNDER[a, b] + v * UNDER[a, b + 1]) + u * ((1 - v) * UNDER[a + 1, b] + v * UNDER[a + 1, b + 1])


def _soft(v):
    return SOFT * np.log1p(np.exp(np.clip(v / SOFT, -40.0, 40.0)))


def lowered(sk, rot, pos):
    """For the two dolphins of a solved frame: {channel: what is to be added}, how far each back is to sink and its tail to bend down, only what is needed."""
    wq, wp = sk.world(rot, pos)
    shell = sk.names.index('shell')
    back = qinv(wq[shell])
    out = {}
    for s, m in (('R', 1.0), ('L', -1.0)):
        def over(bone, at):
            """How far a place on it is over where it may be, metres."""
            i = sk.names.index(bone + s)
            there = wp[i] + qrot(wq[i], np.array([m * at[0], at[1], at[2]]) - sk.head[i])
            q = sk.head[shell] + qrot(back, there - wp[shell])  # (where it is under the shell, the shell as at rest)
            return _soft(q[1] + CLEAR - under(q[0], q[2]))

        sink = max(over('dt1', at) for at in BACK)
        if sink > 0.001:
            out['sunk' + s] = np.array([0.0, -sink, 0.0])
        most = max(np.degrees(max(0.0, over(bone, at) - sink) / max(0.12, 0.05 - at[2])) for bone, at in LOOKED)
        if most > 0.05:
            out['dtail' + s] = bent(s, *(-1.35 * most * SHARE))
    return out
