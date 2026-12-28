"""
The wamp's originals where they lie on it (tools/creatures/wear.py): the trunk where it hangs, without the legs, the fangs and the curl that were pared off
it, and the one leg made alone, drawn out along the line of each of the eight (wamp_legs.py). Where the six legs it was generated with were cut off, its
own hide from between two of them on the same flank is laid over the stumps: there it would else be drawn in from their rims to a point.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import wamp_body as made_by
import wamp_legs as legs
from tripo import _closest
from wear_bodies import Body
from wear_laid import laid_by, original
from wear_lit import eyeballs
from wear_source import Source

LIT = {'base': eyeballs([((side * 0.083, 0.388, 0.398), 0.028) for side in (1.0, -1.0)], 0.35)}  # its eyes as the generator made them, to be found in the dark
LEFT = 0.004, 0.006  # metres past its own girth, and off its pared skin, that what is left of the trunk may be (made_by._kept)


# Where the six legs were cut off, as generated: the side, along the trunk (z), and up round its girth (degrees from its side, the back a quarter turn up);
# and how far from there along and round the same flank the hide lies that is laid over them: it is that under the rim of its back between two legs
STUMPS = (1.0, 0.115, 0.240, -44, 16, -0.125, -20), (1.0, -0.125, 0.070, -40, 20, 0.115, -22), (1.0, -0.255, -0.150, -36, 21, 0.250, -24), \
    (-1.0, 0.105, 0.225, -36, 18, -0.120, -31), (-1.0, -0.140, 0.040, -36, 18, 0.115, -31), (-1.0, -0.245, -0.145, -36, 21, 0.240, -36)
BARE = 0.004  # metres from what is left of the trunk: farther off, nothing of the generator's is there


def _stumps(b, left):
    """The hide laid over the stumps, on the pared trunk: (points, triangles, their places on the texture)."""
    skin, quads = made_by.pared()
    skin, faces = cKDTree(skin), np.concatenate([quads[:, [0, 1, 2]], quads[:, [0, 2, 3]]])
    r = made_by.raw(b.P)
    half, mid, high = made_by._girth(r[:, 2])
    whose, up = np.sign(r[:, 0]), np.degrees(np.arctan2((r[:, 1] - mid) / high, np.abs(r[:, 0]) / half))
    there = cKDTree(b.P[b.T[left]].mean(1))
    P, T, UV = [], [], []
    for side, back, front, low, top, along, about in STUMPS:
        z, a = r[:, 2] - along, up - about
        some = left & ((whose == side) & (z > back) & (z < front) & (a > low) & (a < top))[b.T].all(1)
        which, tris = np.unique(b.T[some], return_inverse=True)
        half, mid, high = made_by._girth(z[which])
        a = np.radians(a[which])
        on = _onto(np.stack([side * half * np.cos(a), mid + high * np.sin(a), z[which]], 1) * b.k - [0.0, made_by.DOWN, 0.0], skin, faces)
        bare = there.query(on[tris].reshape(-1, 3, 3).mean(1), workers=-1)[0] > BARE
        T.append(tris.reshape(-1, 3)[bare] + sum(len(p) for p in P))
        P.append(on)
        UV.append(b.UV[some][bare])
    return np.concatenate(P), np.concatenate(T), np.concatenate(UV)


def _onto(p, points, faces, k=6):
    """The nearest place to each point on a mesh (`points`, a tree of them): of the triangles about its nearest points."""
    first = np.argsort(faces.ravel(), kind='stable')
    start = np.searchsorted(faces.ravel()[first], np.arange(len(points.data) + 1))
    out, least = p.copy(), np.full(len(p), np.inf)
    near = points.query(p, k=k, workers=-1)[1]
    for j in range(k):
        for n in range(8):  # (the triangles that point has)
            at = start[near[:, j]] + n
            has = at < start[near[:, j] + 1]
            t = points.data[faces[first[at[has]] // 3]]
            q = np.einsum('nk,nkd->nd', _closest(p[has], t), t)
            d = np.linalg.norm(q - p[has], axis=1)
            better = np.flatnonzero(has)[d < least[has]]
            out[better], least[better] = q[d < least[has]], d[d < least[has]]
    return out


def trunk():
    b = made_by.made()
    mid = b.P[b.T].mean(1)
    keep = made_by._outside(made_by.raw(mid)) < LEFT[0]
    keep[keep] = cKDTree(made_by.pared()[0]).query(mid[keep], workers=-1)[0] < LEFT[1]
    P, T, UV = _stumps(b, keep)
    return Source('wamp', made_by.sling(np.concatenate([b.P, P])), np.concatenate([b.T[keep], T + len(b.P)]), np.concatenate([b.UV[keep], UV]))


def leg(side):
    return laid_by(original('wamp_leg'), lambda p: legs.lay(side, p), keep=lambda p: p[:, 1] < legs.CUT)


def laid(mod, sk):
    return Body([trunk(), *(leg(side) for side in legs.SIDES)], mod.HEIGHT, apart=True)
