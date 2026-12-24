"""
The cloth of 'Umr at-Tawil let down with nobody in it (docs/creature_models/umr_at_tawil.md, Phase 19c): its hem comes to the floor first and goes outward
on it, what hung over that comes down on it fold over fold, each side of it its own way, and the top last, a little forward; and there is air
under it, that goes out.
"""

from __future__ import annotations

import numpy as np

import umr_rig as rig
from rig import IDENT, qmul, qnorm, quat, slerp

LOW = 0.045  # how far off the floor a bone of it lies
UPS = (0.15, 0.13, 0.085, 0.06, LOW)  # how high each link of a chain comes to lie, from its root out
OUTS = (0.24, 0.38, 0.55, 0.71, 0.86)  # and how far out from the middle
FLAT = (58.0, 98.0, 74.0, 97.0, 86.0)  # and how far over from hanging (degrees, outward): past a right angle, one turns down over the next



def _own(i, n=1):
    return (i * 0.6180339887 * n + 0.21 * n) % 1.0


def _ease(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3 - 2 * t)


def high(p, down):
    """How high the heap stands at a place, once so much of the cloth is down."""
    r = np.hypot(p[:, 0], p[:, 2] - 0.06)
    return 0.17 * _ease((down - 0.9) / 1.4) * np.clip(1.0 - (r / 0.95) ** 2, 0.0, 1.0)


def _tilt(way, deg):
    """The turn that swings what hangs `deg` degrees outward along `way`."""
    return quat(np.array([-way[2], 0.0, way[0]]), deg)


def lay(po, ch, down):
    """The cloth when its crown has come down by so many metres, laid over what po (umr_solve.Poser) had made of it hanging."""
    air = float(np.ravel(ch.get('air', 0.0))[0])
    n = len(rig.SPINES)
    for k, name in enumerate(rig.SPINES):
        q, p = po.world[po.at[name]]
        x, z = 0.13 * np.sin(2.3 * k + 0.6), 0.10 * np.cos(1.7 * k) + (0.20 if k == n - 1 else 0.10 if k == n - 2 else 0.0)
        lies = LOW + 0.012 * k + 0.030 * air * k
        falls = p[1] - down
        t = float(_ease((lies + 0.34 - falls) / 0.42))  # (how far what holds this height of it has given)
        at = np.array([p[0] + x * t, max(falls, lies + 0.05 * (1 - t)), p[2] + z * t])
        lean = quat(np.array([np.cos(2.1 * k), 0.0, np.sin(2.1 * k)]), 26.0 * t)
        turn = quat(np.array([0.0, 1.0, 0.0]), 30.0 * np.sin(1.3 * k + 0.4) * t)
        po._there(name, qnorm(qmul(qmul(lean, turn), q)), at)
        was = np.broadcast_to(np.asarray(ch.get('scale_' + name, 1.0), float), (3,))
        ch['scale_' + name] = was * [1.0 + 0.30 * t, 1.0 - (0.80 - 0.10 * air) * t, 1.0 + 0.30 * t]
    for i, a in enumerate(rig.ANGLES):
        way = np.array([np.sin(a), 0.0, np.cos(a)])
        far = 0.84 + 0.30 * _own(i)
        for j, name in enumerate(rig.skirt(i)):
            q, p = po.held[name]
            under = LOW + 0.30 - 0.05 * j  # (a link is let go as the floor comes up to it)
            t = float(_ease((down + under + 0.12 - p[1]) / 0.42))
            side = 0.10 * np.sin(2.0 * i + 1.4 * j)
            lies = way * OUTS[j] * far + np.array([way[2], 0.0, -way[0]]) * side + [0.0, UPS[j] * (1.0 + 0.9 * air) + 0.05 * _own(i, j + 1) * (1.0 - 0.2 * j), 0.05]
            lies[1] = LOW if j == rig.LINKS - 1 else lies[1]
            falls = np.array([p[0], p[1] - down, p[2]])
            at = falls + (lies - falls) * t
            at[1] = max(at[1], LOW)
            flat = qnorm(qmul(_tilt(way, FLAT[j] + 26.0 * (_own(i, j + 2) - 0.5) * (j < rig.LINKS - 1)), IDENT))
            po._there(name, slerp(q, flat, t), at)
            was = np.broadcast_to(np.asarray(ch.get('scale_' + name, 1.0), float), (3,))
            ch['scale_' + name] = was * (1.0 + 0.10 * t)
