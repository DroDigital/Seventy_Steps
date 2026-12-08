"""
The Haunter's clay (its sheet, docs/creature_models/haunter_of_the_dark.md): "a great spreading blur of denser blackness ... something
like a formless cloud of smoke". So no form a man could name: a hunched heap of black, broad where its wings leave it, its upper heap
thrust forward over the eye's hollow, narrowing below into the strands it drags ("flopping and bumping around in a viscous, altogether
dreadful way"); billowed all over like smoke rolling on itself (`BILLOWS`, laid on its skin), and tongues of smoke streaming off its
edges, each on a bone of its own so they trail behind what it does. Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import haunter_of_the_dark_wings as wings
from sdf import Clay, dist, smin

CORE = (0.0, 1.55, 0.0)
LOBES = {  # the heap: blobs of its viscous blackness, each on its own bone (bone: centre, radii). Hunched: broad where the wings leave
    # it, its upper heap thrust forward over the eye, narrowing below into what drags under it
    'mass': ((0.0, 1.55, 0.0), (0.85, 0.75, 0.72)),
    'hood': ((0.0, 2.25, 0.22), (0.62, 0.48, 0.58)),  # its upper heap, the eye in its front
    'fore': ((0.04, 1.45, 0.48), (0.66, 0.6, 0.42)),  # what comes down over you
    'back': ((0.0, 1.88, -0.45), (0.95, 0.6, 0.55)),
    'sideL': ((0.8, 1.62, -0.15), (0.45, 0.62, 0.52)),
    'sideR': ((-0.78, 1.5, -0.18), (0.46, 0.66, 0.5)),
    'skirt': ((0.0, 0.86, -0.05), (0.7, 0.55, 0.62)),  # its sagging underside
}
LUMPS = [  # what bulges and roils on it: (bone, centre, radius)
    ('back', (0.62, 2.18, -0.36), 0.28), ('back', (-0.6, 2.14, -0.38), 0.27),  # the humps the wings leave from
    ('hood', (0.36, 2.5, 0.3), 0.16), ('hood', (-0.34, 2.56, 0.08), 0.18), ('sideL', (1.08, 1.82, 0.12), 0.17), ('sideR', (-1.06, 1.3, 0.2), 0.19),
    ('fore', (0.4, 1.16, 0.74), 0.15), ('fore', (-0.36, 1.3, 0.72), 0.17), ('back', (0.3, 1.5, -0.86), 0.19), ('skirt', (-0.52, 0.76, 0.4), 0.17),
    ('skirt', (0.56, 0.7, -0.42), 0.18), ('mass', (0.05, 1.86, 0.62), 0.16), ('hood', (0.12, 2.68, -0.12), 0.14), ('sideR', (-0.92, 1.92, -0.42), 0.16),
]
DRIPS = {  # the strands drawn down under it, dragged a little behind: (top, end, radii)
    'drip1': ((0.35, 0.62, 0.2), (0.5, 0.1, 0.08), (0.15, 0.07)),
    'drip2': ((-0.4, 0.64, 0.05), (-0.56, 0.11, -0.22), (0.15, 0.07)),
    'drip3': ((0.05, 0.56, -0.35), (0.1, 0.11, -0.78), (0.16, 0.07)),
    'drip4': ((0.55, 0.78, -0.3), (0.86, 0.3, -0.72), (0.12, 0.07)),
    'drip5': ((-0.15, 0.6, 0.38), (-0.22, 0.22, 0.46), (0.12, 0.07)),
}
WISPS = {  # the tongues of smoke streaming off its edge, each bent once: (the lobe they leave, root, bend, end, radii)
    'wisp1': ('hood', (0.18, 2.6, 0.0), (0.3, 2.95, -0.3), (0.22, 3.2, -0.75), (0.15, 0.11, 0.05)),
    'wisp2': ('hood', (-0.22, 2.58, -0.1), (-0.38, 2.85, -0.45), (-0.3, 3.0, -0.95), (0.14, 0.10, 0.05)),
    'wisp3': ('back', (0.05, 2.25, -0.85), (0.15, 2.45, -1.3), (0.05, 2.5, -1.8), (0.17, 0.12, 0.05)),
    'wisp4': ('sideL', (0.85, 1.05, -0.1), (1.15, 0.98, -0.42), (1.25, 0.82, -0.88), (0.14, 0.10, 0.05)),  # (low on its sides, under the web's reach)
    'wisp5': ('sideR', (-0.85, 1.0, -0.15), (-1.12, 0.92, -0.5), (-1.2, 0.78, -0.95), (0.14, 0.10, 0.05)),
    'wisp6': ('skirt', (-0.45, 0.95, -0.55), (-0.7, 1.05, -0.95), (-0.75, 1.0, -1.45), (0.13, 0.10, 0.05)),
    'wisp7': ('skirt', (0.5, 0.9, -0.5), (0.75, 0.98, -0.95), (0.7, 0.9, -1.4), (0.13, 0.09, 0.05)),
    'wisp8': ('back', (-0.3, 2.3, -0.65), (-0.34, 2.65, -0.98), (-0.24, 2.85, -1.38), (0.13, 0.09, 0.05)),
}


def _base() -> Clay:
    c = Clay()
    for name, (at, r) in LOBES.items():
        c.ball(name, at, r, k=0.24)
    return c


def _union(c, q):
    f = np.full(len(q), 1.0)
    for p in c.prims:
        f = -smin(-f, dist(p, q), p.k) if p.cut else smin(f, dist(p, q), p.k)
    return f


def _reach(c, origin, d, far=2.4):
    t = np.arange(0.0, far, 0.005)
    inside = np.nonzero(_union(c, np.asarray(origin, float) + t[:, None] * d) < 0)[0]
    return np.asarray(origin, float) + t[inside[-1]] * d


@lru_cache(maxsize=None)
def billows():
    """Smoke rolling on itself: some forty swellings over its skin, each on the lobe nearest it, none about the eye's hollow."""
    rng = np.random.default_rng(1936)
    base = _base()
    lobes = [p for p in base.prims]
    out = []
    while len(out) < 42:
        d = rng.normal(size=3)
        d /= np.linalg.norm(d)
        if d[2] > 0.55 and d[1] > -0.1 or d[1] < -0.75:  # (clear of the eye's hollow, and of the strands' roots)
            continue
        at = _reach(base, CORE, d)
        r = float(rng.uniform(0.1, 0.27))
        near = min(lobes, key=lambda p: float(dist(p, at[None])[0]))
        out.append((near.bone, tuple(at - d * r * 0.35), r))
    return tuple(out)


def clay() -> Clay:
    c = Clay()
    for name, (at, r) in LOBES.items():
        c.ball(name, at, r, k=0.24)
    for bone, at, r in LUMPS:
        c.ball(bone, at, r, k=0.16)
    for bone, at, r in billows():
        c.ball(bone, at, r, k=0.1)
    for name, (top, end, (ra, rb)) in DRIPS.items():
        c.cone(name, top, end, ra, rb, k=0.14)
    for name, (_, root, bend, end, (ra, rm, rb)) in WISPS.items():  # flattened across their streaming, as smoke is
        c.cone(name, root, bend, ra, rm, k=0.12, squash=(1.0, 0.5), across=(1.0, 0.0, 0.0))
        c.cone(name, bend, end, rm, rb, k=0.05, squash=(1.0, 0.5), across=(1.0, 0.0, 0.0))
    at, r = wings.SOCKET
    c.ball('hood', at, r, k=0.06, cut=True)  # the hollow the eye lies in, shut or open
    return c


def field(q):
    return _union(clay(), q)


def on(direction, origin=CORE, far=2.4):
    """The furthest point of its skin from `origin` along `direction`."""
    d = np.asarray(direction, float) / np.linalg.norm(direction)
    t = np.arange(0.0, far, 0.005)
    inside = np.nonzero(field(np.asarray(origin, float) + t[:, None] * d) < 0)[0]
    return tuple(round(float(v), 4) for v in np.asarray(origin, float) + t[inside[-1]] * d)
