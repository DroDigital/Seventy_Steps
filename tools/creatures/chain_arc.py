"""
A chain of bones reached to a point as one even bend (Phase 15d, Yeb: the four supports set down on the ground and the two lashes that
unwind round the body). The chain is laid as an arc of a circle from its root to the point, its length kept, bowed toward a way
(`pole`): straight when the point is as far as the chain is long, curled the tighter the nearer the point is, up to almost a full
coil. Its bones are then turned onto the arc's joints one after another, each turn carried on from the one before (no bone rolls on its
own: the skin is not wrung). Pure numpy; rig's quaternions.
"""

from __future__ import annotations

import numpy as np

from rig import between, qinv, qmul, qrot

MOST = 0.97  # the most of a full turn the arc bends: a point nearer its root than this leaves is not reached closer


def _unit(v):
    v = np.asarray(v, float)
    n = float(np.linalg.norm(v))
    return v / n if n > 1e-12 else v


def _half_turn(ratio):
    """h in (0, pi) with sin(h) / h = ratio (the arc's chord over its length), by halving."""
    if ratio >= 1.0:
        return 0.0
    lo, hi = 0.0, np.pi * MOST
    for _ in range(40):
        mid = 0.5 * (lo + hi)
        if np.sin(mid) / mid > ratio:
            lo = mid
        else:
            hi = mid
    return 0.5 * (lo + hi)


def arc(root, target, length, pole, n):
    """n + 1 joints from `root` to `target` along an arc `length` long, bowed toward `pole`; and how far short of the target it ends
    (metres: nought when reached)."""
    root, target = np.asarray(root, float), np.asarray(target, float)
    chord = target - root
    d = float(np.linalg.norm(chord))
    u = _unit(chord) if d > 1e-9 else np.array([0.0, -1.0, 0.0])
    v = np.asarray(pole, float) - u * float(np.asarray(pole, float) @ u)
    if np.linalg.norm(v) < 1e-6:
        v = np.cross(u, [1.0, 0.0, 0.0]) if abs(u[0]) < 0.9 else np.cross(u, [0.0, 0.0, 1.0])
    v = _unit(v)
    h = _half_turn(d / length)
    s = np.linspace(0.0, length, n + 1)
    if h < 1e-6:
        pts = root + s[:, None] * u
    else:
        c, sn = np.cos(h), np.sin(h)
        e0, e1 = u * c + v * sn, u * sn - v * c
        rho = length / (2.0 * h)
        phi = s / rho
        pts = root + rho * (np.sin(phi)[:, None] * e0 + (1.0 - np.cos(phi))[:, None] * e1)
    return pts, float(np.linalg.norm(pts[-1] - target))


def lay(sk, bones, joints, up_world):
    """Each bone's local turn that lays the chain `bones` (rest heads and tails in `sk`) along `joints`, the first under a parent whose
    world turn is `up_world`; each bone's turn carried on from the one before it."""
    out = {}
    q_up = np.asarray(up_world, float)
    prev = q_up  # (the first bone carried on from its parent: the chain's roll follows the body)
    for i, b in enumerate(bones):
        k = sk.index(b)
        rest = sk.tail[b] - sk.head[k]
        want = np.asarray(joints[i + 1], float) - np.asarray(joints[i], float)
        q = qmul(between(qrot(prev, rest), want), prev)
        out[b] = qmul(qinv(q_up), q)
        q_up, prev = q, q
    return out
