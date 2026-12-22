"""
What the being of Ib carries (docs/creature_models/being_of_ib.md, Phase 16b): the platter of flame. On the night of the doom the
"green voiceless things" of Ib are in the banquet-hall of Sarnath, dancing "horribly, bearing in their paws golden platters set with
rubies and diamonds containing uncouth flames" (The Doom That Came to Sarnath).

The platter is a Tripo part of its own (the sheet's platter-p1): a deep golden dish with eight stones on its rim. Here it is grown, laid
flat (it was made standing on its edge), collapsed to a couple of hundred triangles (cached beside the body) and set before the belly,
where the paws have it in the carried pose; it rides one bone, `platter`. The flames are no organ but fire: three five-sided tongues made
in code as the game makes its candle flames, each on a bone of its own in the bowl, so they lick, lean and stand upright whatever the
dish does. All of it is put away into the belly by one morph (being_of_ib_jelly.py: `stowed`). Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import hashlib
import os
from math import cos, sin, tau

import numpy as np

import tripo

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(os.path.dirname(HERE), 'build', 'being_of_ib')
DIAM = 0.42  # across the rim, metres ("forty centimetres across" in the prompt)
AT = np.array([0.0, 0.955, 0.500])  # the middle of the dish, level with the rim's underside, at rest: before the belly
TRIS = 236
RIM = 0.21  # the rim's radius
FLOOR = -0.040  # the bowl's inside, below AT
UNDER = -0.047  # the bowl's underside, below AT
SIDES = 5
RINGS = ((0.0, 0.58, 0.0), (0.17, 1.0, 0.10), (0.42, 0.80, 0.52), (0.72, 0.38, 0.62))  # a tongue's rings: (share of its height, of its breadth, of its lean)
TONGUES = {  # each flame's foot in the bowl (left, ahead), its height, its breadth, the way its tip is drawn (left, ahead), its first side
    'flame0': ((0.0, -0.008), 0.255, 0.058, (0.030, -0.026), 0.0),
    'flame1': ((0.056, 0.034), 0.170, 0.042, (0.034, 0.020), 0.7),
    'flame2': ((-0.054, 0.024), 0.145, 0.040, (-0.034, 0.014), 1.9),
}
FLAME_TRIS = SIDES * 2 * (len(RINGS) - 1) + SIDES + (SIDES - 2)
_PART = []


def source():
    """The platter as generated, one metre across (its texture read from it)."""
    if not _PART:
        _PART.append(tripo.Body('being_of_ib_platter', 1.0))
    return _PART[0]


def laid(p):
    """Points of the part as made (standing on its rim, its hollow ahead) laid flat, grown, and set where it is held."""
    q = np.asarray(p, float).reshape(-1, 3) - [0.0, 0.5, 0.0]
    return np.stack([q[:, 0], q[:, 2], -q[:, 1]], 1) * DIAM + AT


def own(points):
    """Points on the platter where it lies at rest taken back to the part as made."""
    q = (np.asarray(points, float).reshape(-1, 3) - AT) / DIAM
    return np.stack([q[:, 0], -q[:, 2], q[:, 1]], 1) + [0.0, 0.5, 0.0]


def dish():
    """The platter where it lies at rest: (points, tris), collapsed once and cached."""
    body = source()
    key = hashlib.sha1(f'platter:{TRIS}:{len(body.P)}:{body.k:.6f}'.encode()).hexdigest()[:10]
    path = os.path.join(WORK, f'platter_{key}.npz')
    if os.path.exists(path):
        d = np.load(path)
        P, T = d['P'], d['T']
    else:
        import mesh_ops
        P, T = mesh_ops.decimate(*body.welded(), TRIS)
        os.makedirs(WORK, exist_ok=True)
        np.savez(path, P=P, T=T)
    return laid(P), np.asarray(T, int)


def foot(name):
    """Where a flame's foot stands in the bowl at rest."""
    (x, z), *_ = TONGUES[name]
    return AT + [x, FLOOR - 0.006, z]


def tip(name):
    """Where a flame's tip is at rest."""
    _, h, _, (x, z), _ = TONGUES[name]
    return foot(name) + [x, h, z]


def tongue(name):
    """One flame: (points, tris), five sides, swelling above its foot and drawn to a tip."""
    _, h, r, (dx, dz), turn = TONGUES[name]
    P, T = [], []
    for t, share, lean in RINGS:
        for k in range(SIDES):
            a = turn + tau * k / SIDES + 1.1 * t  # (the rings turned on each other and drawn aside, then back: a lick, not a cone)
            P.append((r * share * cos(a) - dx * lean, h * t, r * share * sin(a) - dz * lean))
    P.append((dx, h, dz))
    for ring in range(len(RINGS) - 1):
        for k in range(SIDES):
            a, b = ring * SIDES + k, ring * SIDES + (k + 1) % SIDES
            T += [(a, a + SIDES, b + SIDES), (a, b + SIDES, b)]
    top, last = len(P) - 1, (len(RINGS) - 1) * SIDES
    T += [(last + k, top, last + (k + 1) % SIDES) for k in range(SIDES)]
    T += [(0, k, k + 1) for k in range(1, SIDES - 1)]  # (its foot closed)
    return np.array(P) + foot(name), np.array(T, int)


def pieces():
    """The dish and its flames as build.py's extras: each rigid on its own bone."""
    P, T = dish()
    out = [{'points': P, 'tris': T, 'bones': ['platter'] * len(P)}]
    for name in TONGUES:
        p, t = tongue(name)
        out.append({'points': p, 'tris': t, 'bones': [name] * len(p)})
    return out


def colour(points):
    """The platter's own paint at points on it where it lies at rest."""
    return source().colour(own(points))
