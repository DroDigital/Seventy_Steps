"""
The Gyaa-yothn's body as generated, and its skin's weights (docs/creature_models/gyaa_yothn.md, Phase 15b). Tripo AI made the white beast
of burden from the sheet's prompt (the third take: the sheet has its task); tripo_body.py brought it unrigged to build/gyaa_yothn/body.npz
(`--ahead x`). Here it is grown to 1.65 m (the black hump over its shoulders at the top) and weighted by region onto the module's own
four-legged skeleton: each leg's column below the belly to its own bones, the head forward of the neck, the rest to the trunk, the
weights blended by the distance to each bone so that the joints bend soft.
"""

from __future__ import annotations

import numpy as np

import tripo

GROWN = 1.65  # the hump's top (data/bodies.ts: H)
JAW_SLIT_Y = 0.86  # the line of the mouth on the heavy lips
BELLY = 0.62  # below it, at a leg's column, the leg's own
_BODY = []


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


PAD_FROM, PAD_FULL = 0.17, 0.07  # the heights over which each cloven hoof as made is drawn into a round pad
PAD = (0.105, 0.118)  # the pad's half breadth across and along, at the ground
FEET = ((0.22, 0.38), (-0.22, 0.34), (0.21, -0.9), (-0.17, -0.62))  # near each foot's column, as made (x, z)


def made():
    """The body as made, grown, its hooves made pads (read once)."""
    if not _BODY:
        body = tripo.Body('gyaa_yothn', GROWN)
        for near in FEET:
            _pad(body.P, near)
        _BODY.append(body)
    return _BODY[0]


def _pad(p, near):
    """Tripo cut a small cloven hoof under each leg though the prompt asked for pads: below PAD_FROM the foot is drawn round about its
    column, its cleft closed and its sole a broad soft pad a little flared, the sole's edge rounded under (the sheet: "four broad soft
    pads"). Points inside the sole keep their share of the way out."""
    foot = (np.hypot(p[:, 0] - near[0], p[:, 2] - near[1]) < 0.32) & (p[:, 1] < PAD_FROM + 0.03)  # (the right hind's toe, made mid-stride, reaches 0.25 m)
    col = foot & (p[:, 1] > PAD_FROM) & (p[:, 1] < PAD_FROM + 0.03)
    centre = (p[col][:, [0, 2]].min(0) + p[col][:, [0, 2]].max(0)) / 2 + [0.0, 0.015]
    half = (p[col][:, [0, 2]].max(0) - p[col][:, [0, 2]].min(0)) / 2
    q = p[foot]
    w = _smooth(PAD_FROM, PAD_FULL, q[:, 1])[:, None]
    d = q[:, [0, 2]] - centre
    e = d / half  # (the column's own ellipse: 1 on its skin)
    r = np.linalg.norm(e, axis=1)
    band = np.round(q[:, 1] / 0.01)
    most = np.zeros_like(r)
    for b in np.unique(band):
        at = band == b
        most[at] = r[at].max()
    s = r / np.maximum(most, 1e-6)
    out = np.clip(s, 0.0, 1.0) ** 0.4  # its share of the way out: the cleft's walls drawn near the rim, in their order (none squeezed onto one ring)
    tuck = 1.0 - 0.14 * (1.0 - _smooth(0.0, 0.04, q[:, 1]))  # the sole's edge rounded under
    unit = e / np.maximum(r, 1e-6)[:, None]
    pad = centre + unit * np.asarray(PAD) * (out * tuck)[:, None]
    q[:, [0, 2]] = q[:, [0, 2]] * (1 - w) + pad * w
    p[foot] = q


def _segment(p, a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((p - a) @ d) / max(d @ d, 1e-12), 0.0, 1.0)
    return np.linalg.norm(p - (a + t[:, None] * d), axis=1)


def _regions(p, seg):
    """Each region of the body and the bones that share it, first come first served: a leg's only near its own bones, so that the
    belly between the legs stays the trunk's."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    near = lambda *bones: np.min([seg[b] for b in bones], axis=0)  # noqa: E731
    out = [((z > 0.64) & (y > 0.62), ['head', 'neck'], 0.08)]
    for s, sx in (('L', 1.0), ('R', -1.0)):
        side = x * sx > 0.04
        fore, hind = ['arm' + s, 'fore' + s, 'pad' + s], ['thigh' + s, 'shin' + s, 'foot' + s]
        out.append((side & (y < BELLY) & (near(*fore) < 0.15), fore, 0.06))
        out.append((side & (y < BELLY) & (near(*hind) < 0.15), hind, 0.06))
        out.append((side & (x * sx > 0.14) & (y < 1.05) & (near('scap' + s, 'arm' + s) < 0.2), ['scap' + s, 'arm' + s, 'chest'], 0.09))
        out.append((side & (x * sx > 0.12) & (y < 1.1) & (near('thigh' + s) < 0.22), ['thigh' + s, 'hips'], 0.09))
    out.append((y > -1.0, ['hips', 'spine', 'chest', 'neck'], 0.14))
    return out


def weights(names, sk, J):
    """Per-point skin weights over the skeleton's bones, the jaw's and the brow's shares given by hand."""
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
        if not mask.any():
            continue
        d = np.stack([seg[b][mask] for b in bones], 1)
        k = np.exp(-((d - d.min(1, keepdims=True)) / fall) ** 2)
        for j, b in enumerate(bones):
            w[mask, col[b]] += k[:, j]
        taken |= mask
    w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
    for share, to in ((_jaw(p), 'jaw'), (_brow(p, J), 'brow')):
        for f in ('head', 'neck'):
            moved = w[:, col[f]] * share
            w[:, col[f]] -= moved
            w[:, col[to]] += moved
    return w / np.maximum(w.sum(1, keepdims=True), 1e-9)


def _jaw(p):
    """The heavy lower lip and jaw: below the mouth's line, forward of the throat."""
    return _smooth(0.8, 0.88, p[:, 2]) * _smooth(JAW_SLIT_Y + 0.01, JAW_SLIT_Y - 0.03, p[:, 1]) * _smooth(0.2, 0.12, np.abs(p[:, 0]))


def _brow(p, J):
    """The boss of the horn and the brow about it."""
    return _smooth(0.11, 0.06, np.linalg.norm(p - np.asarray(J['horn']), axis=1))
