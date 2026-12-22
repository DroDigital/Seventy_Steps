"""
Tripo AI's shape for the High Priest's second body (docs/creature_models/high_priest.md; `build/high_priest_eldritch/body.npz`) as
high_priest_eldritch_body.py and _limb.py read it: grown to size, as a distance field and the same blurred, its hide alone for the
colour; and the few words distance fields are put together with. Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..'))
import tripo  # noqa: E402
import tripo_field  # noqa: E402

WORK = 'high_priest_eldritch'
GROWN = 2.28  # its capsule's height, the crown of the mask as it rears
STEP = 0.012  # the field's grid
BLURS = {'sharp': 0.0, 'soft': 0.030, 'softer': 0.045, 'broad': 0.080}
_BODY, _GRIDS, _HIDE = [], {}, []


def union(a, b, k):
    """Two fields joined, their seam rounded over `k`."""
    h = np.clip(k - np.abs(a - b), 0.0, None) / k
    return np.minimum(a, b) - h * h * k / 4


def cut(a, b, k):
    """What lies in both fields, the edge rounded over `k`."""
    return -union(-a, -b, k)


def ellipsoid(g, at, half):
    return (np.linalg.norm((g - np.asarray(at)) / np.asarray(half), axis=1) - 1.0) * min(half)


def made():
    """Tripo's body, grown and stood on the floor (a tripo.Body)."""
    if not _BODY:
        b = tripo.Body(WORK, GROWN)
        b.P[:, 1] -= b.P[:, 1].min()
        _BODY.append(b)
    return _BODY[0]


def _grids():
    """Tripo's body as a distance field on a grid of its own, and the same blurred (BLURS, metres)."""
    if not _GRIDS:
        from scipy import ndimage
        path = os.path.join(HERE, '..', 'build', WORK, 'field_tripo.npz')
        if os.path.exists(path):
            d = np.load(path)
            lo, f = d['lo'], d['f']
        else:
            Q, _, N = tripo_field.closed(*made().welded(), STEP * 0.6)
            Q[:, 1] -= Q[:, 1].min()
            lo = np.array([-0.95, 0.30, -0.85])
            n = tuple(np.ceil((np.array([0.95, 1.85, 0.85]) - lo) / STEP).astype(int) + 1)
            f = tripo_field.signed(Q, N, tripo_field.grid(lo, n, STEP)).reshape(n)
            np.savez(path, lo=lo, f=f)
        for name, blur in BLURS.items():
            _GRIDS[name] = ndimage.gaussian_filter(f, blur / STEP) if blur else f
        _GRIDS['lo'] = lo
    return _GRIDS


def sample(name, p):
    """One of those fields at points of its frame."""
    from scipy import ndimage
    g = _grids()
    return ndimage.map_coordinates(g[name], ((p - g['lo']) / STEP).T, order=1, mode='nearest')


def hide():
    """Tripo's hide alone, its veil and its silk left out: what the skin's colour is read from (a tripo.Body's own triangles)."""
    if not _HIDE:
        b = made()
        c = b.P[b.T].mean(1)
        uv = b.UV.reshape(len(b.T), 3, 2).mean(1)
        h, w = b.tex.shape[:2]
        rgb = b.tex[np.clip(((1 - uv[:, 1]) * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1)].astype(float) / 255
        grey = rgb[:, 2] / np.maximum(rgb[:, 0], 1e-3)
        keep = np.where(c[:, 1] > 1.14, grey > 0.80, grey > 0.52) & (c[:, 1] > 0.60) & (c[:, 1] < 1.52)
        out = object.__new__(tripo.Body)
        out.P, out.T, out.UV, out.tex, out.k, out.names = b.P, b.T[keep], b.UV.reshape(len(b.T), 3, 2)[keep], b.tex, b.k, []
        out._tree = out._tris = None
        _HIDE.append(out)
    return _HIDE[0]
