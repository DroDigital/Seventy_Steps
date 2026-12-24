"""
The Other Gods' triangles (docs/creature_models/other_gods.md, "Built"): the sack collapsed, more of them kept at the feet's lobes and the
neck; even rings on each arm from where it is clear of the body to its open cuff (hose_mesh.py); and, shells of their own, the four paws and
the twelve feelers. Left +x, ahead +z; metres.
"""

from __future__ import annotations

import numpy as np

import hose_mesh
import other_gods_flesh as flesh
import other_gods_limbs as parts
from region_skin import smooth

SIDES, RATE = 13, 3.2  # points to a ring of an arm, and rings to a bone
PAW = 430  # triangles to a paw
FEEL = (5, (0.0, 0.8, 1.7, 2.5))  # points to a ring of a feeler, and where its rings stand (bones)


def _spare(p):
    """More of the triangles kept in the lobes of the feet, in the snout and round the neck."""
    feet = smooth(0.55, 0.30, p[:, 1]) * smooth(0.10, 0.45, p[:, 2])
    neck = smooth(4.0, 4.5, p[:, 1])
    return 0.35 * np.maximum(feet, 0.6 * neck)


def _feeler(k):
    """A feeler's shell: points, triangles, its root open (it stands in the neck)."""
    f = flesh.feelers()
    sides, rows = FEEL
    p = [f.ring(k, t, sides)[0] for t in rows] + [f.all[k].joints[-1][None]]
    tip = len(rows) * sides
    t = []
    for i in range(len(rows) - 1):
        for j in range(sides):
            a, b, c, d = i * sides + j, i * sides + (j + 1) % sides, (i + 1) * sides + j, (i + 1) * sides + (j + 1) % sides
            t += [(a, b, c), (b, d, c)]
    t += [((len(rows) - 1) * sides + j, (len(rows) - 1) * sides + (j + 1) % sides, tip) for j in range(sides)]
    return np.concatenate(p), _outward(np.concatenate(p), np.array(t), f.line(k)[0])


def _outward(p, t, line):
    """Triangles wound to face away from a middle line."""
    mid, n = p[t].mean(1), np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    near = line[np.linalg.norm(mid[:, None] - line[None], axis=2).argmin(1)]
    back = ((mid - near) * n).sum(1) < 0
    t[back] = t[back][:, ::-1]
    return t


def shells():
    """The paws and the feelers: [(points, triangles)]."""
    p, t = flesh.paw_shell(PAW)
    out = [(flesh.of_paw(a, p), t if parts.side(a) < 0 else t[:, ::-1]) for a in parts.ARMS]  # (the one paw mirrored for the left: its faces turned back)
    return out + [_feeler(k) for k in range(parts.FEELERS)]


def few(target):
    more = shells()
    rest = target - sum(len(t) for _, t in more)
    p, t = hose_mesh.few(flesh.arms(), flesh.shaped(), flesh.off_body, lambda a: (SIDES, RATE), rest, _spare, hose_mesh.Cut(clear=0.05, near=0.05, off=0.03), hollow=parts.ARMS)
    p[:, 1] = np.maximum(p[:, 1], 0.0)
    points, tris, at = [p], [t], len(p)
    for q, s in more:
        points.append(q)
        tris.append(s + at)
        at += len(q)
    return np.concatenate(points), np.concatenate(tris)
