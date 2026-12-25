"""
The moon-beast's body as generated, made eyeless, and its skin's weights (docs/creature_models/moon_beast.md, Phase 16a). Tripo AI made
it from the sheet's prompt (the take the sheet names): a great greyish-white toad sitting raised on its hind legs, the fore paws hanging
half open, the snout blunt; tripo_body.py brought it unrigged to build/moon_beast/body.npz (`--ahead x`). It came with two eye mounds
over the mouth, each ringed in a socket, which the tale's toad "without any eyes" has not: here it is grown to 1.56 m (the crown at
the top), remeshed closed and its field smoothed over each mound (tripo_shaped.py), so the brow runs on unbroken to the snout; the
feelers (moon_beast_parts.py) are set on the snout's end after. Weighted by region onto the module's own skeleton: each paw and fore
limb to its own bones, the shoulders to the shoulder blades, the haunches and the feet to the folded hind legs, the head forward of
the throat to the head, the rest to the trunk, blended by the distance to each bone. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import region_skin as rs
import tripo
import tripo_shaped

GROWN = 1.56  # the crown (data/bodies.ts: H)
VOXEL = 0.012  # the grid the closed body is drawn on again (a finger is about four of it across)
EYES = ((0.245, 1.34, 0.31), (-0.245, 1.34, 0.31))  # the two mounds Tripo gave it, each in its ring of a socket
PARE = {'inner': 0.11, 'outer': 0.19, 'blur': 0.055}  # smoothed wholly within `inner` of a mound, not at all past `outer`; metres
# A pinhole in the smooth of its belly and a small T of a fold beside it: the collapse left a slit at the one and a notch at the other.
DIMPLES = ((-0.13, 0.68, 0.31), (-0.02, 0.725, 0.32), (0.07, 0.735, 0.315))
CLOSE = {'inner': 0.06, 'outer': 0.13}  # smoothed as the mounds are, over less
SHAPE = 'v1'
_BODY, _SHAPED = [], []


def made():
    """The body as made and grown (its texture read for the page; read once)."""
    if not _BODY:
        _BODY.append(tripo.Body('moon_beast', GROWN))
    return _BODY[0]


def _edit(f, g):
    """The field smoothed over each eye mound and its socket, and over the belly's pinhole and fold: blurred there (a mound stands out
    of the head, a socket is cut into it; a blur takes both back to the head's own curve), the blur blended in by the distance."""
    from scipy import ndimage
    lo, hi = g.min(0), g.max(0)
    n = tuple(int(round(v)) + 1 for v in (hi - lo) / VOXEL)
    sm = ndimage.gaussian_filter(np.asarray(f, np.float32).reshape(n), PARE['blur'] / VOXEL).ravel()
    w = np.zeros(len(g))
    for spots, over in ((EYES, PARE), (DIMPLES, CLOSE)):
        for spot in spots:
            d = np.linalg.norm(g - np.asarray(spot), axis=1)
            w = np.maximum(w, rs.smooth(over['outer'], over['inner'], d))
    return f + (sm - f) * w


def shaped():
    """The body to build on: grown, closed, its eyes smoothed away (points, quads; cached in build/moon_beast)."""
    if not _SHAPED:
        _SHAPED.append(tripo_shaped.shaped('moon_beast', made(), VOXEL, _edit, (SHAPE, EYES, tuple(PARE.items()), DIMPLES, tuple(CLOSE.items()))))
    return _SHAPED[0]


def _regions(p, seg):
    """Each region of the body and the bones that share it, first come first served."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    near = lambda *bones: np.min([seg[b] for b in bones], axis=0)  # noqa: E731
    trunk = near('hips', 'spine', 'chest')
    out = []
    for s, sx in (('L', 1.0), ('R', -1.0)):
        side = x * sx
        paw = near('hand' + s, 'fingers' + s)
        arm = near('arm' + s, 'fore' + s)
        legs = near('thigh' + s, 'shin' + s, 'foot' + s)
        out.append(((side > 0.52) & (y < 0.7) & (paw < 0.1) & (paw < arm), ['fore' + s, 'hand' + s, 'fingers' + s], 0.03))
        out.append(((side > 0.44) & (y < 0.62) & (y > 0.5) & (paw < 0.12) & (z > 0.1), ['hand' + s, 'fingers' + s], 0.03))  # (the thumb, in)
        out.append(((side > 0.47) & (y > 0.5) & (y < 0.98) & (arm < 0.13) & (arm < trunk - 0.06), ['arm' + s, 'fore' + s, 'hand' + s], 0.04))
        out.append(((side > 0.3) & (y > 0.78) & (y < 1.12) & (near('scap' + s, 'arm' + s) < 0.16) & (z < 0.2),
                    ['scap' + s, 'arm' + s, 'chest'], 0.07))
        out.append(((side > 0.12) & (y < 0.15), ['shin' + s, 'foot' + s], 0.03))
        out.append(((side > 0.16) & (y < 0.5) & (legs < 0.16) & (legs < trunk) & (z < 0.2), ['thigh' + s, 'shin' + s, 'foot' + s, 'hips'], 0.07))
    out.append((((y > 1.1) | ((y > 1.0) & (z > 0.3))) & (np.abs(x) < 0.46), ['head', 'chest'], 0.06))
    out.append((y > -1.0, ['hips', 'spine', 'chest'], 0.14))
    return out


def weights(names, sk, points):
    """Per-point skin weights over the body's own bones (the feelers and the props are rigid pieces: moon_beast_parts.py)."""
    body = [n for n in names if n in _BODY_BONES]
    w = rs.weights(np.asarray(points, float), sk, body, _regions)
    out = np.zeros((len(points), len(names)))
    for k, n in enumerate(body):
        out[:, names.index(n)] = w[:, k]
    return out


_BODY_BONES = {'hips', 'spine', 'chest', 'head', *[b + s for b in ('scap', 'arm', 'fore', 'hand', 'fingers', 'thigh', 'shin', 'foot')
                                                         for s in 'LR']}
