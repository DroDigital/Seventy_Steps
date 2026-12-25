"""
Wilbur Whateley's feelers and trunk as meshes (rework 1, 2026-12-19; the chains are wilbur_whateley_feelers): each dressed in one Tripo
tentacle ("a score of long greenish-grey tentacles with red sucking mouths"; the author, of the coded tubes that stood for them: at the
game's distance they read as pale spaghetti). The tentacle was generated alone with Tripo AI (the sheet has its prompt and task) and
brought unrigged (`tripo_body.py wilbur_whateley_feeler --ahead y`): a wrinkled grey-green tube ending in a puckered red sucking mouth,
bent in an S by Tripo and curled at its root. It is straightened on its own line (tools/creatures/tube_dress.py), its curl cut away,
and laid along each chain's rest line, its girth brought to the chain's (`feelers.radius`), turned about its line by its own twist and
mirrored on every other, so no two show the same folds the same way; its root sunk into him (`SINK`), its mouth kept whole at the
chain's end. The trunk wears it too, thicker, its mouth the throat. A point's weight is shared between the two bones about it; the
dressed tubes join the body before its collapse (wilbur_whateley.body), so every level of detail has them. Left +x, ahead +z; metres.
"""

from __future__ import annotations

import numpy as np

import wilbur_whateley_feelers as feelers

TENTACLE = 'wilbur_whateley_feeler'
SOURCE_HEIGHT = 0.825  # as brought: 1 m long in Tripo's box, its S 0.825 m high
LIGHT = 3600  # the source lightened to about this many triangles before it is laid on each chain
CUT = 0.2  # the share of its length over its surface cut from its root's end (its curl)
SINK = 0.14  # metres of each chain's root laid behind its root joint, into him
_CACHE = {}


def tube():
    if 'tube' not in _CACHE:
        from tube_dress import Tube
        _CACHE['tube'] = Tube(TENTACLE, SOURCE_HEIGHT, light=LIGHT, cut=CUT)
    return _CACHE['tube']


def _weights(name, t):
    """Each point's bones and shares from its place along the chain: between the two bones whose middles it lies between, the root's
    sunk part on the first and the hips alike."""
    names = feelers.bones(name)
    n = len(names)
    place = np.clip(t, 0.0, 1.0) * n - 0.5
    lo = np.clip(np.floor(place), 0, n - 1).astype(int)
    hi = np.clip(lo + 1, 0, n - 1)
    share = np.clip(place - lo, 0.0, 1.0)
    share[place < 0.0] = 0.0
    out = []
    for a, b, w, tt in zip(lo, hi, share, t):
        if tt <= 0.0:
            out.append(((names[0], 0.5), ('hips', 0.5)))
        elif b != a and w > 1e-3:
            out.append(((names[a], 1.0 - w), (names[b], w)))
        else:
            out.append(((names[a], 1.0),))
    return out


def dress(name):
    """One chain dressed: points, triangles, each point's place along it, its source points (for the texture) and its bones."""
    if name not in _CACHE:
        k = feelers.EVERY.index(name)
        twist = (137.5 * k) % 360.0
        flip = k % 2 == 1
        mouth = 1.35 if name == feelers.TRUNK else 1.0
        pts, tris, t, src = tube().dress(feelers.joints(name), lambda u: feelers.radius(name, u), sink=SINK, twist=twist,
                                         turns=40.0 * (1 if k % 3 else -1), flip=flip, mouth=mouth)
        _CACHE[name] = (pts, tris, t, src, _weights(name, t))
    return _CACHE[name]


def colour(src):
    """The tentacle's own texture at its source points (0..1)."""
    return tube().colour(src)
