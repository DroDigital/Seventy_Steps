"""
What of Cthulhu is made by hand, together (docs/creature_models/cthulhu.md): his eyes and their lids, his feelers, his two wings, the weed that hangs on
him, and the flaps his head comes apart into. The same in every level of detail. A piece that is another's mirror, or its other side, takes
that one's place on the page (`like`, `turned`; `twins`).
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import cthulhu_burst as burst
import cthulhu_eyes as eyes
import cthulhu_feelers as feelers
import cthulhu_weed as weed
import cthulhu_wings as wings


def _wings():
    out, first = [], {}
    for s, kind, p, t, at, page in wings.meshes():
        two = wings.shares(kind, at, s)
        names = list(two)
        w = np.stack([two[b] for b in names], 1)
        single = w.max(1) > 0.985
        bones = [names[k] if one else None for k, one in zip(w.argmax(1), single)]  # (None: by its place, cthulhu_body.weights)
        blend = [[] for _ in bones]
        for i in np.flatnonzero(~single):
            top = np.argsort(-w[i])[:2]
            if w[i, top].sum() > 0.985:
                bones[i] = names[top[0]]
                blend[i] = [(names[k], float(w[i, k] / w[i, top].sum())) for k in top]
        mine = page not in first
        if mine:
            first[page] = len(out)
        flips = (s == 'R') != (kind == 'back')
        out.append({'kind': 'web' if kind in ('web', 'back') else 'horn' if kind == 'claw' else 'bone', 'points': p, 'tris': t, 'bones': bones, 'blend': blend, 'uv': wings.corners(kind, at, t) * wings.PIXEL,
                    'like': None if mine else first[page], 'turned': flips, 'at': at, 'wing': s})
    return out


@lru_cache(maxsize=1)
def pieces():
    """[{kind, points, tris, bones, blend, uv, like, turned}], in the order they are laid in the mesh."""
    out = []
    for made in (eyes.pieces(), feelers.pieces(), _wings(), weed.pieces(), burst.pieces()):
        at = len(out)
        out += [{**e, 'like': None if e['like'] is None else e['like'] + at} for e in made]
    return out


def twins(tris):
    """(which triangle's place on the page each takes, which of its corners each corner is) for a mesh whose last triangles are the pieces."""
    made = pieces()
    n = len(tris) - sum(len(e['tris']) for e in made)
    which, corner = np.arange(len(tris)), np.tile([0, 1, 2], (len(tris), 1))
    starts, at = [], n
    for e in made:
        starts.append(at)
        k = len(e['tris'])
        if e['like'] is not None:
            which[at:at + k] = starts[e['like']] + np.arange(k)
            if e['turned']:
                corner[at:at + k] = [2, 1, 0]
        at += k
    return which, corner


PIECES = sum(len(e['tris']) for e in pieces())
