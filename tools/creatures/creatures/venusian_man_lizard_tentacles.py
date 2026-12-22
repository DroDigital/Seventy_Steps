"""
The "four long, ropy pectoral tentacles" of the Venusian man-lizard (docs/creature_models/venusian_man_lizard.md): two from the middle of
its breast and two from outside them, as long as its arms. Each is a chain of the module's own dressed in the ringed wet tentacle Tripo
AI made alone (chain_tubes.py; `tentacle p1`, brought to build/eryx_tentacle), its rest line laid from the shaped body's surface. Left
+x, faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import chain_tubes

TUBES = {
    'tentacle': dict(creature='eryx_tentacle', height=1.0, light=2200, cut=0.02, thick_root=True),
}


def _unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


def _curve(root, way, length, bend, curl, n, early=1.0):
    """n + 1 joints from `root`, leaving along `way` and turning toward `bend` by `curl` degrees in all; `early` above 1 turns more of
    it near the root."""
    way, bend = _unit(way), _unit(bend)
    step = length / n
    share = np.arange(n, 0, -1, dtype=float) ** early
    turns = np.radians(curl) * share / share.sum()
    pts, d = [np.asarray(root, float)], way
    for k in range(n):
        pts.append(pts[-1] + d * step)
        axis = np.cross(d, bend)
        if np.linalg.norm(axis) > 1e-6:
            axis = _unit(axis)
            a = turns[k]
            d = d * np.cos(a) + np.cross(axis, d) * np.sin(a) + axis * (axis @ d) * (1 - np.cos(a))
    return np.array(pts)


def _taper(root, tip, power=0.8):
    return lambda t: tip + (root - tip) * np.clip(1.0 - np.asarray(t, float), 0.0, 1.0) ** power


LINKS = 6  # each tentacle's bones
LONG = 0.8  # "long, ropy": as long as its arms
#  name, root on the breast, the way it leaves it, its length
_TENTACLES = (
    ('tenA', (0.06, 1.53, 0.115), (0.12, -0.35, 1.0), LONG),
    ('tenB', (-0.06, 1.535, 0.115), (-0.12, -0.35, 1.0), LONG * 0.97),
    ('tenC', (0.155, 1.505, 0.095), (0.4, -0.35, 1.0), LONG * 0.94),
    ('tenD', (-0.155, 1.51, 0.095), (-0.4, -0.35, 1.0), LONG * 1.02),
)
CHAINS = [
    {'name': name, 'kind': 'tentacle', 'parent': 'chest', 'joints': _curve(root, way, length, (0.0, -1.0, 0.05), 74.0, LINKS, early=2.2),
     'girth': _taper(0.043, 0.011), 'face': (way, (0.2, 0.9), 'pale'), 'sink': 0.07, 'flip': k % 2 == 1, 'kin': ('chest',)}
    for k, (name, root, way, length) in enumerate(_TENTACLES)
]
TENTACLES = [c['name'] for c in CHAINS]
BY_NAME = {c['name']: c for c in CHAINS}


def bones(name):
    return chain_tubes.bones(BY_NAME[name])


ALL = [b for c in CHAINS for b in chain_tubes.bones(c)]
_DRESSED = []


def dressed():
    """The chains dressed in their parts (made once), told apart from the body as it is built on."""
    if not _DRESSED:
        import venusian_man_lizard_body as made_by
        _DRESSED.append(chain_tubes.Dressed(TUBES, CHAINS, lambda: made_by.shaped()[0]))
    return _DRESSED[0]


def add(sk):
    chain_tubes.add(sk, CHAINS)


def capsules():
    return chain_tubes.capsules(CHAINS)
