"""
The Thousand Young's body as generated, and its skin's weights (the sheet: docs/creature_models/thousand_young.md, "How it was made").
Tripo AI made it from the sheet's words (2026-12-10; the sheet has the prompt and the task ids): tripo_body.py brought the download to
build/thousand_young/body.npz unrigged, turned to face +z (`--ahead x`). Here it is grown so that its inner tentacles' arch stands at
1.72 m (the sheet's: the arched shoulders then 1.45 m, the body 2.1 m from brow to the stub of its rump), and it stands where Tripo stood
it, its four hooves about its middle; its tentacles are then grown thicker, the outer pair longer (thousand_young_grow). Its skeleton is its own (thousand_young.py), fitted to this body; each point is weighted to the bones
of the region it lies in (a tentacle, a leg, the blunt front, the trunk), by how near it lies to each, and the maw's lower lip is given
to the jaw under the slit.
"""

from __future__ import annotations

import numpy as np

import tripo
import thousand_young_grow as grow
from thousand_young_grow import TENTACLES, chain  # noqa: F401 (the module's joints: thousand_young.J)

GROWN = 1.72  # the inner tentacles' arch: the sheet's "about 1.72 m to the raised dorsal tentacles' arch"
SLIT = 0.845  # the maw's slit, as made (its lips meet here, 0.79 to 1.05 m ahead)
_BODY = []


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def made():
    """The body as made, grown, its tentacles thickened and the outer pair drawn out (thousand_young_grow; built once). `tent`: which
    tentacle each point is of (its index in TENTACLES, -1 none), told on the body as made."""
    if not _BODY:
        body = tripo.Body('thousand_young', GROWN)
        body.tent = grow.tentacle_of(body.P)
        body.P = grow.grow(body)
        _BODY.append(body)
    return _BODY[0]


def _segment(p, a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((p - a) @ d) / max(d @ d, 1e-12), 0.0, 1.0)
    return np.linalg.norm(p - (a + t[:, None] * d), axis=1)


def _regions(p, seg):
    """Which bones each point may be weighted to: (mask, bones, falloff in metres); the first region that claims a point keeps it."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    near = lambda *bones: np.min([seg[b] for b in bones], axis=0)  # noqa: E731
    out = []
    tent = made().tent
    for k, t in enumerate(TENTACLES):  # each tentacle's own points, as told on the body as made (made): the outer pair over the flanks,
        out.append((tent == k, [f'{t}{j}' for j in range(1, 5)] + ['spine'], 0.05))  # the inner pair hooked over the brow
    for s, sx in (('L', 1.0), ('R', -1.0)):
        ax = x * sx
        fore = ['arm' + s, 'fore' + s, 'hoof' + s]
        reach = np.where(y > 0.5, 0.15, 0.22)
        out.append(((ax > np.where(y > 0.45, 0.3, 0.2)) & (z > 0.02) & (y < 0.6) & (near(*fore) < reach), ['scap' + s] + fore + ['chest'], 0.05))
        hind = ['thigh' + s, 'shin' + s, 'meta' + s, 'foot' + s]
        out.append(((ax > np.where(y > 0.45, 0.3, 0.2)) & (z < -0.2) & (y < 0.6) & (near(*hind) < reach), hind + ['hips'], 0.05))
    for s, sx in (('L', 1.0), ('R', -1.0)):  # nothing low is the trunk's: the inner faces of the shanks go with their own legs
        low = (x * sx > 0.22) & (y < 0.36)  # (the belly sags to 0.29 m between them, but never wider than 0.2 m)
        out.append((low & (z > -0.1), ['arm' + s, 'fore' + s, 'hoof' + s], 0.05))
        out.append((low & (z <= -0.1), ['shin' + s, 'meta' + s, 'foot' + s], 0.05))
    out.append((z > 0.5, ['chest', 'head'], 0.12))  # the blunt front: no neck, the head the front's own mass
    out.append((y > -1.0, ['hips', 'spine', 'chest'], 0.1))  # (the flanks the trunk's alone: a swung leg does not drag them)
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
    for mask, bones, fall in _regions(p, seg):
        mask = mask & ~taken
        d = np.stack([seg[b][mask] for b in bones], 1)
        k = np.exp(-((d - d.min(1, keepdims=True)) / fall) ** 2)
        for j, b in enumerate(bones):
            w[mask, col[b]] += k[:, j]
        taken |= mask
    w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
    jaw = _jaw(p, J)
    for f in ('head', 'chest'):
        moved = w[:, col[f]] * jaw
        w[:, col[f]] -= moved
        w[:, col['jaw']] += moved
    return w / w.sum(1, keepdims=True)


def _jaw(p, J):
    """The maw's lower lip and the chin under it: the front's points under the slit, ahead of the hinge, between the corners of the
    mouth (it is wide and low under the brow)."""
    hinge = np.asarray(J['jaw'])
    return (_smooth(SLIT + 0.004, SLIT - 0.012, p[:, 1]) * _smooth(hinge[2] + 0.02, hinge[2] + 0.12, p[:, 2]) * _smooth(0.6, 0.68, p[:, 1])
            * _smooth(0.34, 0.24, np.abs(p[:, 0])))
