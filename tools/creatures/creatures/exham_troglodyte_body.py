"""
The Exham troglodyte's body as generated and as changed by hand, and its skin's weights (the sheet: docs/creature_models/exham_troglodyte.md,
"Remade with Tripo"). Tripo AI made it from the tale's words (2026-12-09): tripo_body.py brought the download to
build/exham_troglodyte/body.npz unrigged, turned to face +z (`--ahead x`). It is a man in a bear crawl: the hands flat on the ground under
the shoulders, the hips sunk in a deep squat, the knees forward under the belly, the shins near level and the heels raised behind. Here it
is grown, and one hand change is made to it: Tripo set the right foot further back than the left, so the right shin and foot are drawn
forward onto the left's mirror (`RIGHT_FOOT`, eased in along the shin), as the kit's two sides are alike. Its skeleton is the biped kit's
(exham_troglodyte.py); each point is weighted to the bones of the region it lies in (a hand, an arm, a leg, the head, the trunk), by how
near it lies to each, and the jaw takes what lies below the open mouth.
"""

from __future__ import annotations

import numpy as np

import tripo

GROWN = 0.95  # the top of its back as made (its crown 0.82): a man's arms (0.63 m to the wrist, the clay body's 0.64) on the clay's reach
RIGHT_FOOT = 0.07  # metres the right shin's lower end and foot are drawn forward
SHIN_Z = (-0.25, -0.55)  # where that eases in along the shin, from none (below the knee) to all of it (the ankle and the foot)
_BODY = []


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _hand(p):
    """The right shin and foot drawn forward onto the left's mirror (only the leg: below the rump, outside the middle)."""
    k = (p[:, 0] < -0.06) & (p[:, 1] < 0.36) & (p[:, 2] < -0.15)
    out = p.copy()
    out[:, 2] += RIGHT_FOOT * k * _smooth(SHIN_Z[0], SHIN_Z[1], p[:, 2])
    return out


def made():
    """The body as made, grown and changed by hand (built once)."""
    if not _BODY:
        b = tripo.Body('exham_troglodyte', GROWN)
        b.P = _hand(b.P)
        _BODY.append(b)
    return _BODY[0]


def _segment(p, a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((p - a) @ d) / max(d @ d, 1e-12), 0.0, 1.0)
    return np.linalg.norm(p - (a + t[:, None] * d), axis=1)


def _regions(p, J):
    """Which bones each point may be weighted to: (mask, bones, falloff in metres); the first region that claims a point keeps it."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    out = []
    for s, sx in (('L', 1.0), ('R', -1.0)):
        ax = x * sx
        out.append(((ax > 0.27) & (y < J['wrist'][1] + 0.02) & (z > 0.15), ['hand' + s, 'f1' + s, 'f2' + s, 'th' + s, 'fore' + s], 0.025))
        out.append(((ax > 0.3) & (z > 0.05) & (y < 0.66), ['clav' + s, 'arm' + s, 'fore' + s, 'hand' + s], 0.04))
        out.append(((ax > 0.06) & (y < 0.36) & (z < -0.1), ['thigh' + s, 'shin' + s, 'foot' + s, 'toe' + s], 0.035))
    out.append(((z > J['neck'][2] + 0.02) & (y > 0.4) & (np.abs(x) < 0.2), ['neck', 'head', 'chest'], 0.05))
    out.append((y > -1.0, ['hips', 'spine', 'chest', 'neck', 'clavL', 'clavR', 'armL', 'armR', 'thighL', 'thighR'], 0.06))
    return out


def weights(names, sk, J):
    """Each point of the body's weights over `names` (N, B): within its region, every bone eased by how much nearer the nearest is."""
    p = made().P
    seg = {}
    for n in names:
        i = sk.index(n)
        kids = sk.children(i)
        tail = sk.tail.get(n, sk.head[kids[0]] if kids else sk.head[i])
        seg[n] = _segment(p, sk.head[i], tail)
    col = {n: k for k, n in enumerate(names)}
    w = np.zeros((len(p), len(names)))
    taken = np.zeros(len(p), bool)
    for mask, bones, fall in _regions(p, J):
        mask = mask & ~taken
        d = np.stack([seg[b][mask] for b in bones], 1)
        k = np.exp(-((d - d.min(1, keepdims=True)) / fall) ** 2)
        for j, b in enumerate(bones):
            w[mask, col[b]] += k[:, j]
        taken |= mask
    w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
    jaw = _jaw(p, J)
    for src in ('head', 'neck'):
        moved = w[:, col[src]] * jaw
        w[:, col[src]] -= moved
        w[:, col['jaw']] += moved
    return w / w.sum(1, keepdims=True)


def _jaw(p, J):
    """The lower jaw: below the open mouth's line (`GAPE`), from just behind the hinge forward to the chin, between the cheeks, and the
    soft under the chin down to the throat's fold."""
    hinge = np.asarray(J['jaw'])
    below = _smooth(J['gape'] + 0.006, J['gape'] - 0.008, p[:, 1])
    return (below * _smooth(hinge[2] - 0.06, hinge[2] + 0.02, p[:, 2]) * _smooth(J['chin'][1] - 0.05, J['chin'][1] - 0.01, p[:, 1])
            * _smooth(0.095, 0.07, np.abs(p[:, 0])))
