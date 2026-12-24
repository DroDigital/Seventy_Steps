"""
Where a Dunwich Horror's trunk is turned and how far it is drawn out for its maw to reach a point (its blows: dunwich_horror_blows.py):
the trunk's (lift, swing, curl, roll) and its `reach`, found by search on the solver's own pose (the egg as the clip has it then), the
least drawn out that reaches. Kept in memory while a build runs.
"""

from __future__ import annotations

import numpy as np
from scipy.optimize import minimize

from rig import IDENT, qmul, qrot

import dunwich_horror_limbs as limbs

OVER_KNEES = (3.3, 3.1)  # so far out from its middle a trunk goes over its own knees, no joint of it lower than this
MOST = 2.3  # the most a trunk is drawn out (twice and a third its length: "all like jelly")
_KEPT = {}


def toward(arc, out, height):
    """The point `out` metres from the body's middle at `height`, at the game's arc angle `arc` (degrees: 0 ahead, + to its right)."""
    a = np.radians(arc)
    return np.array([-np.sin(a) * out, height, np.cos(a) * out])


def maw_at(sk, mod, ch, j):
    rot, pos, _ = mod.solve(sk, ch)
    wq, wp = sk.world(rot, pos)
    name = limbs.MAWS[j]
    b = sk.index(name)
    return wp[b] + qrot(wq[b], np.asarray(mod.ANCHORS[name][1]) - sk.head[b])


def _chain(sk, mod, ch, j):
    """What the trunk hangs from as `ch` poses the egg (its carrier's world turn and place), and a quick walk of its own seven bones (where its maw comes, and how far it
    goes under what it must go over)."""
    rot, pos, _ = mod.solve(sk, ch)
    wq, wp = sk.world(rot, pos)
    names = limbs.trunk_bones(j)
    up = sk.parent[sk.index(names[0])]
    idx = [sk.index(n) for n in names]
    offs = [sk.offset(i) for i in idx]
    offs[0] = offs[0] + np.asarray(pos.get(names[0], np.zeros(3)))
    at = np.asarray(mod.ANCHORS[names[-1]][1]) - sk.head[idx[-1]]

    def tip(turns, st):
        q, p, low = wq[up], wp[up], 0.0
        for k, n in enumerate(names):
            p = p + qrot(q, offs[k] * (st if k >= 1 else 1.0))
            q = qmul(q, turns.get(n, IDENT))
            low += max(0.0, OVER_KNEES[1] - p[1]) ** 2 * float(np.hypot(p[0], p[2]) < OVER_KNEES[0])
        return p + qrot(q, at), low
    return tip


def aim(sk, mod, ch, j, target, near=None):
    """(trunk, reach, how ill it does) for trunk j's maw to come to `target` with the egg posed as `ch` has it (its other channels kept); `near`, the
    answer for the frame before, is searched from first and kept close to (a lash swings on, it does not leap to another way round)."""
    key = (j, tuple(np.round(target, 3)), None if near is None else tuple(np.round(np.append(near[0][:3], near[1]), 2)), tuple(np.round(np.concatenate([np.ravel(ch.get(k, 0.0)) for k in ('lean', 'lift', 'slump')]), 3)))
    if key in _KEPT:
        return _KEPT[key]
    roll = float(np.ravel(ch[f'trunk{j}'])[3])
    tip = _chain(sk, mod, ch, j)

    def miss(x):
        lift, swing, curl, st = x
        at, low = tip(limbs.trunk_turns(j, lift, swing, curl, roll), float(np.clip(st, 1.0, MOST)))
        d = at - target
        keep = 0.0 if near is None else 4e-4 * float(np.sum((np.array([lift, swing, curl]) - near[0][:3]) ** 2))
        return float(d @ d) + keep + 0.3 * low + 0.02 * (st - 1.0) ** 2 + 2e-5 * (curl * curl + swing * swing) + 50.0 * max(0.0, st - MOST) ** 2 + 50.0 * max(0.0, 1.0 - st) ** 2

    best = None
    starts = ((0.0, 0.0, 0.0, 1.5), (20.0, 0.0, 20.0, 1.8), (-20.0, 0.0, -10.0, 1.3))
    if near is not None:
        starts = (tuple(near[0][:3]) + (near[1],),) + starts
    for start in starts:
        r = minimize(miss, start, method='Nelder-Mead', options={'xatol': 0.05, 'fatol': 1e-6, 'maxiter': 900})
        if best is None or r.fun < best.fun:
            best = r
    lift, swing, curl, st = best.x
    out = (np.array([lift, swing, curl, roll]), float(np.clip(st, 1.0, MOST)), float(best.fun))
    _KEPT[key] = out
    return out


def path(sk, mod, c, j, frames):
    """Trunk j's (trunk, reach) at each of `frames` {frame: target} of clip `c`, each kept close to the one beside it: followed from the first to
    the last and from the last to the first, and the way that does better by its worst frame taken (one way round can lead it where it cannot go on)."""
    ways = []
    for order in (sorted(frames), sorted(frames, reverse=True)):
        near, got = None, {}
        for f in order:
            near = got[f] = aim(sk, mod, c.at(f), j, frames[f], near)
        ways.append((max(v[2] for v in got.values()), len(ways), got))
    return min(ways)[2]
