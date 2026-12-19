"""
Tsathoggua's body as generated, made whole, and its skin's weights (docs/creature_models/tsathoggua.md, Phase 15c, its Reference
synthesis). Tripo AI made the seated god from the sheet's prompt (the take the sheet names): squat and pot-bellied, a toad's head with
heavy lids over globular eyes, shaggy black fur over the head, shoulders and arms, warty skin over the belly, long arms with sloth claws
resting on the ground and the hind feet under the belly; tripo_body.py brought it unrigged to build/tsathoggua/body.npz (`--ahead x`).
Here it is grown to 3.6 m (the crown of its head at the top) and remeshed closed; the furred tail Tripo laid on the ground behind it
(no telling of him has one) is cut off and the stump rounded, any flat sheet on the ground cleared, and the bat ears
(tsathoggua_ears.py) joined over the horn-points; then the mouth is cut: a thin slit along the line of the lips and a low cavity
behind it, so that the jaw opens on a mouth (its lining the cut's own faces, painted dark) and the tongue (tsathoggua_tongue.py) lies
stowed inside it. Weighted by region onto the module's own low skeleton: each limb's column to its own bones, the face forward of the
throat to the head, below the slit to the jaw, the lids, the cheeks, the throat and the belly their own, the rest to the trunk,
blended by the distance to each bone. Its left is +x, it faces +z.
"""

from __future__ import annotations

import hashlib
import os

import numpy as np

import tripo
import tripo_field

import tsathoggua_ears as ears

GROWN = 3.6  # the crown of the head (data/bodies.ts: H)
VOXEL = 0.03  # the grid the closed body is drawn on again
FLAT = 0.12  # a sheet on the ground no thicker than this, with air over it, is the spread slime
MOUTH = {'centre': (0.0, 1.65), 'half': (1.08, 0.9), 'lip': 2.6, 'droop': 0.06, 'gap': 0.022}  # the slit, seen from above, and its line
CAVITY = {'centre': (0.0, 2.62, 1.6), 'half': (0.72, 0.13, 0.66)}  # the mouth's hollow behind the lips, where the tongue lies
TAIL = {'cut': -0.95, 'centre': (0.0, 0.45, -0.9), 'half': (0.55, 0.45, 0.22)}  # the tail cut off behind this z, the stump kept rounded
SHAPE = 'v7'  # (bumped when the making changes: the cached body is made again)
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_BODY, _SHAPED = [], []


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def made():
    """The body as made and grown (its texture read for the page; read once)."""
    if not _BODY:
        _BODY.append(tripo.Body('tsathoggua', GROWN))
    return _BODY[0]


def _unsheet(f, lo):
    """The thin sheets on the ground about the body cleared from its field: a column whose solid starts on the ground and ends under
    FLAT with air above it, in a patch broader than a toe (more than 0.08 m² across), is made air."""
    from scipy import ndimage
    solid = f < 0
    ys = lo[1] + VOXEL * np.arange(f.shape[1])
    first = np.argmax(solid, axis=1)
    has = solid.any(axis=1)
    iy = np.arange(f.shape[1])[None, :, None]
    after = ~solid & (iy > first[:, None, :])
    end = np.where(after.any(axis=1), np.argmax(after, axis=1), f.shape[1] - 1)
    thin = has & (ys[first] < 0.05) & (ys[end] < FLAT + 0.02)
    labels, n = ndimage.label(thin)
    size = ndimage.sum(np.ones_like(labels), labels, index=np.arange(1, n + 1))
    sheet = np.isin(labels, 1 + np.flatnonzero(size * VOXEL * VOXEL > 0.08))
    cut = sheet[:, None, :] & (iy < end[:, None, :])
    f[cut] = np.maximum(f[cut], VOXEL)
    return f


def _lip(x):
    """The line of the lips: highest in the middle, drooping to the corners."""
    return MOUTH['lip'] - MOUTH['droop'] * np.clip(np.abs(x) / MOUTH['half'][0], 0.0, 1.0) ** 2


def mouth_cut(q):
    """The distance outside the mouth's slit and hollow (negative inside): the slit a thin sheet along the lips, inside their line seen
    from above, the hollow a low ellipsoid behind them."""
    x, y, z = q[:, 0], q[:, 1], q[:, 2]
    cx, cz = MOUTH['centre']
    hx, hz = MOUTH['half']
    rim = (np.hypot((x - cx) / hx, (z - cz) / hz) - 1.0) * min(hx, hz)
    slit = np.maximum(rim, np.abs(y - _lip(x)) - MOUTH['gap'])
    c, h = np.asarray(CAVITY['centre']), np.asarray(CAVITY['half'])
    hollow = (np.linalg.norm((q - c) / h, axis=1) - 1.0) * h.min()
    return np.minimum(slit, hollow)


def _ellipsoid(q, centre, half):
    c, h = np.asarray(centre), np.asarray(half)
    return (np.linalg.norm((q - c) / h, axis=1) - 1.0) * h.min()


def _field(Q, N):
    """The closed body's signed distance on the grid, its tail cut off and the stump rounded, its sheets cleared, the ears joined, less
    the mouth."""
    import sdf
    lo, hi = Q.min(0) - 3 * VOXEL, Q.max(0) + 3 * VOXEL
    elo, ehi = ears.box(0.0)
    lo, hi = np.minimum(lo, elo - 3 * VOXEL), np.maximum(hi, ehi + 3 * VOXEL)
    n = tuple(np.ceil((hi - lo) / VOXEL).astype(int) + 1)
    g = tripo_field.grid(lo, n, VOXEL)
    whole = tripo_field.signed(Q, N, g)
    stump = np.maximum(whole, _ellipsoid(g, TAIL['centre'], TAIL['half']))
    f = np.minimum(np.maximum(whole, TAIL['cut'] - g[:, 2]), stump).astype(np.float32).reshape(n)
    f = _unsheet(f, lo)
    f = sdf.smin(f, ears.field(g).astype(np.float32).reshape(n), 0.05)
    f = np.maximum(f, -mouth_cut(g).astype(np.float32).reshape(n))
    return f, lo


def shaped():
    """The body to build on: grown, closed, its sheets cleared, its mouth cut (points, quads), cached in its work folder."""
    if _SHAPED:
        return _SHAPED[0]
    body = made()
    key = hashlib.sha1(repr((SHAPE, GROWN, VOXEL, FLAT, MOUTH, CAVITY, TAIL, ears.HIGH, ears.FOOT, ears.ROLL, ears.YAW, ears.PITCH, ears.HALF,
                               body.P.shape)).encode()).hexdigest()[:12]
    path = os.path.join(HERE, 'build', 'tsathoggua', f'shaped_{key}.npz')
    if os.path.exists(path):
        d = np.load(path)
        _SHAPED.append((d['P'], d['Q']))
        return _SHAPED[0]
    import sdf
    near = os.path.join(HERE, 'build', 'tsathoggua', f'closed_{GROWN}_{VOXEL}.npz')  # (the slow step, kept apart: the cut is made again on it)
    if os.path.exists(near):
        d = np.load(near)
        Q, N = d['Q'], d['N']
    else:
        Q, _, N = tripo_field.closed(*body.welded(), VOXEL * 0.5)
        np.savez(near, Q=Q, N=N)
    f, origin = _field(Q, N)
    pts, quads = sdf.surface_nets(f, origin, VOXEL)
    pts, quads = tripo_field.largest(pts, quads)
    pts[:, 1] -= max(0.0, pts[:, 1].min())
    np.savez(path, P=pts, Q=quads)
    _SHAPED.append((pts, quads))
    return _SHAPED[0]


def _segment(p, a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((p - a) @ d) / max(d @ d, 1e-12), 0.0, 1.0)
    return np.linalg.norm(p - (a + t[:, None] * d), axis=1)


def _regions(p, seg):
    """Each region of the body and the bones that share it, first come first served: a limb's own column below where it joins the
    flank, the face forward of the throat, the rest the trunk's."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    near = lambda *bones: np.min([seg[b] for b in bones], axis=0)  # noqa: E731
    out = []
    for s, sx in (('L', 1.0), ('R', -1.0)):
        side = x * sx
        fore = ['arm' + s, 'fore' + s, 'hand' + s]
        out.append(((side > 1.45) & (y < 0.5) & (near('hand' + s) < 0.4), ['fore' + s, 'hand' + s], 0.1))
        out.append(((side > 1.3) & (y < 2.2) & (near(*fore) < 0.5), fore, 0.12))
        out.append(((side > 0.3) & (side < 1.6) & (y < 0.45) & (z > 0.45) & (near('shin' + s, 'foot' + s) < 0.4),
                    ['shin' + s, 'foot' + s, 'thigh' + s], 0.1))
        out.append(((side > 0.4) & (y < 1.3) & (near('thigh' + s) < 0.5), ['thigh' + s, 'hips', 'spine'], 0.22))
        out.append(((side > 0.5) & (y < 2.75) & (near('scap' + s, 'arm' + s) < 0.5), ['scap' + s, 'arm' + s, 'chest'], 0.16))
    out.append(((z > 0.9) & (y > 2.45), ['head', 'chest'], 0.12))
    out.append((y > -1.0, ['hips', 'spine', 'chest'], 0.35))
    return out


def weights(names, sk, points):
    """Per-point skin weights over the skeleton's bones; the jaw's, the lids', the cheeks', the throat's and the belly's shares given
    by hand, the tongue's bones none (its pieces ride them rigid)."""
    p = np.asarray(points, float)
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
        if not mask.any():
            continue
        d = np.stack([seg[b][mask] for b in bones], 1)
        k = np.exp(-((d - d.min(1, keepdims=True)) / fall) ** 2)
        for j, b in enumerate(bones):
            w[mask, col[b]] += k[:, j]
        taken |= mask
    w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
    shares = [(_jaw(p), ('head', 'chest'), 'jaw'), (_throat(p), ('chest', 'head', 'jaw'), 'throat'),
              (_belly(p), ('spine', 'chest', 'hips'), 'belly')]
    for s, sx in (('L', 1.0), ('R', -1.0)):
        shares.append((_lid(p, sk.head[sk.index('lid' + s)]), ('head',), 'lid' + s))
        shares.append((_cheek(p, sx), ('head', 'chest', 'jaw'), 'cheek' + s))
        if 'ear' + s in col:
            shares.append((ears.share(p, sx), ('head', 'chest'), 'ear' + s))
    for share, froms, to in shares:
        for f in froms:
            moved = w[:, col[f]] * share
            w[:, col[f]] -= moved
            w[:, col[to]] += moved
    return w / np.maximum(w.sum(1, keepdims=True), 1e-9)


def _jaw(p):
    """The lower lip and the chin: under the slit, inside the mouth's line seen from above (a little past it), down to the throat."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    cx, cz = MOUTH['centre']
    hx, hz = MOUTH['half']
    inside = _smooth(1.18, 1.0, np.hypot((x - cx) / hx, (z - cz) / hz))
    return inside * _smooth(_lip(x) - 0.005, _lip(x) - 0.06, y) * _smooth(2.2, 2.35, y)


def _throat(p):
    """The pale throat under the chin, between the forelimbs' shoulders."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    return _smooth(1.55, 1.75, z) * _smooth(1.85, 2.05, y) * _smooth(2.45, 2.3, y) * _smooth(0.95, 0.6, np.abs(x))


def _belly(p):
    """The slack belly between the forefeet, down to the ground."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    return _smooth(0.9, 1.3, z) * _smooth(0.05, 0.3, y) * _smooth(2.0, 1.75, y) * _smooth(1.1, 0.85, np.abs(x))


def _lid(p, eye):
    """The heavy upper lid over each eye, down to the eye's middle."""
    d = np.linalg.norm(p - np.asarray(eye), axis=1)
    return _smooth(0.3, 0.22, d) * _smooth(eye[1] - 0.02, eye[1] + 0.08, p[:, 1])


def _cheek(p, sx):
    """The loose cheek behind the mouth's corner, below the eye."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    return _smooth(0.65, 0.95, x * sx) * _smooth(2.25, 2.4, y) * _smooth(2.75, 2.6, y) * _smooth(1.0, 1.25, z) * _smooth(1.95, 1.7, z)
