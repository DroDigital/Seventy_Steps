"""
Cthulhu's original where it lies on him (tools/creatures/wear.py): his flesh, one body (cthulhu_source.py). The feelers, the wings, the weed that hangs on
him and the flaps he bursts open into are the repository's own, and so are the eyes set in him and their lids: those keep the page they were shipped with,
for his wings are read off a picture (docs/creature_models/cthulhu.md, `w1`) that is not kept with the repository. That page had his hide grey: what of it is
his hide (the lids, the outside of the flaps, the feelers where they leave his face) is turned as green as the picture is (mends/cthulhu.py).
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import cthulhu_burst as burst
import cthulhu_eyes as eyes
import cthulhu_feelers as feelers
import cthulhu_source as source
import cthulhu_weed as weed
from mends.cthulhu import greened
from wear_bodies import Body, whole
from wear_retouch import ramp
from wear_set import on_mesh

KEPT = True  # (wear_kept.py)
MATCHED = True  # “olive moss and weed”, “wing-skins a rotten plum-brown” (his sheet): what the sea hung on him is not dyed with his hide
ROOT = (13.0, 22.0)  # metres up: above the one a feeler is of his face's green, and under the other of the flesh colour its end has


def _meshes(made):
    """These pieces as one mesh."""
    first = np.cumsum([0] + [len(e['points']) for e in made])
    return np.concatenate([e['points'] for e in made]), np.concatenate([np.asarray(e['tris'], int) + n for e, n in zip(made, first)])


def _greened(paint):
    """The painter `paint`, but what it has of his hide goes with the picture of it."""
    hide = on_mesh(*_meshes([e for e in eyes.pieces() if e['kind'] == 'lid'] + [e for e in burst.pieces() if e['kind'] == 'petal']), 2e-3)
    feeler = on_mesh(*_meshes(feelers.pieces()), 2e-3)

    def painted(surf, *more):
        rgb, glow = paint(surf, *more)
        on = np.flatnonzero(surf.mask)
        at = surf.pos.reshape(-1, 3)[on]
        much = np.maximum(hide(at), feeler(at) * ramp(*ROOT, at[:, 1]))[:, None]
        flat = rgb.reshape(-1, 3)
        flat[on] += (greened(flat[on]) - flat[on]) * much
        return flat.reshape(rgb.shape), glow
    return painted


def _by_hand():
    """What lies as close on him as his skin, and is none of it: “weed hanging from his arms, his flanks and his back in long torn curtains” (his sheet)
    lies a hand's breadth off the hide, and would wear the hide's picture but for its loose ends."""
    return on_mesh(*_meshes(eyes.pieces() + feelers.pieces() + weed.pieces() + burst.pieces()), 2e-3)


def laid(mod, sk):
    body = Body([whole(source.made())], mod.HEIGHT)
    of, by_hand = body.laid.sources[0], _by_hand()
    skin, mod.paint = cKDTree(of.mid), _greened(mod.paint)
    body.laid.told = lambda q: np.where(by_hand(q) | (skin.query(q, workers=-1)[0] > body.laid.reach), -2, -1)
    return body
