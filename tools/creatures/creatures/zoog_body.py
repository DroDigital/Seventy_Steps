"""
The zoog's body as generated, made whole, and its skin's weights (docs/creature_models/zoog.md, Phase 16a). Tripo AI made it from the
sheet's prompt (the first take: the sheet has its task): a small wet brown thing crouched on all fours, the big amber eyes, a ridged
crest over the head, long thin forearms on splayed fingers and short springing hind legs folded under it; tripo_body.py brought it
unrigged to build/zoog/body.npz (`--ahead x`). Here it is grown to 0.495 m (the crest at the top) and remeshed closed, and the lizard's
tail Tripo laid behind it (no telling and not the sprite has one) cut off and the rump rounded (tripo_shaped.py). Weighted by region
onto the module's own skeleton: each limb's column to its own bones, the head forward of the neck, the rest to the trunk; the jaw, the
pale throat and the crest given their shares by hand. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import region_skin as rs
import tripo
import tripo_shaped

GROWN = 0.495  # the crest's top (data/bodies.ts: H)
VOXEL = 0.004  # the grid the closed body is drawn on again (the fingers are about two of it across)
TAIL = {'cut': -0.112, 'centre': (0.0, 0.14, -0.075), 'half': (0.095, 0.12, 0.062)}  # the tail cut off behind z, the stump rounded
MOUTH_Y = 0.356  # the line of the closed mouth along the snout
SHAPE = 'z1'  # (bumped when the making changes: the cached body is made again)
_BODY, _SHAPED = [], []


def made():
    """The body as made and grown (its texture read for the page; read once)."""
    if not _BODY:
        _BODY.append(tripo.Body('zoog', GROWN))
    return _BODY[0]


def _edit(f, g):
    """The tail cut off behind TAIL's z, what of the rump lies inside the stump's ellipsoid kept, so that the cut is a rounded rump."""
    stump = np.maximum(f, tripo_shaped.ellipsoid(g, TAIL['centre'], TAIL['half']))
    return np.minimum(np.maximum(f, TAIL['cut'] - g[:, 2]), stump)


def shaped():
    """The body to build on: grown, closed, its tail cut (points, quads), cached in its work folder."""
    if not _SHAPED:
        _SHAPED.append(tripo_shaped.shaped('zoog', made(), VOXEL, _edit, (SHAPE, TAIL)))
    return _SHAPED[0]


def _regions(p, seg):
    """Each region and the bones that share it, first come first served: a limb's own column clear of the trunk, the head forward of
    the neck, the rest the trunk's."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    near = lambda *bones: np.min([seg[b] for b in bones], axis=0)  # noqa: E731
    out = []
    for s, sx in (('L', 1.0), ('R', -1.0)):
        side = x * sx
        arm = ['arm' + s, 'fore' + s, 'hand' + s]
        out.append(((side > 0.12) & (y < 0.03) & (z > 0.05) & (near('hand' + s) < 0.06), ['hand' + s], 0.012))  # the splayed fingers: the hand's alone
        out.append(((side > 0.12) & (y < 0.07) & (z > 0.1) & (near('hand' + s, 'fore' + s) < 0.05), ['fore' + s, 'hand' + s], 0.012))
        out.append(((side > 0.11) & (near(*arm) < 0.035) & (near(*arm) < near('thigh' + s, 'shin' + s, 'foot' + s) - 0.004), arm, 0.02))
        leg = ['thigh' + s, 'shin' + s, 'foot' + s]
        out.append(((side > 0.045) & (y < 0.03) & (near('foot' + s) < 0.075), ['foot' + s], 0.012))  # the toes, the outer splayed far: the foot's alone
        out.append(((side > 0.045) & (y < 0.06) & (near('foot' + s, 'shin' + s) < 0.04), ['shin' + s, 'foot' + s], 0.012))
        out.append(((side > 0.075) & (y < 0.19) & (near(*leg) < 0.045), leg, 0.02))
        out.append(((side > 0.07) & (y > 0.18) & (near('clav' + s, 'arm' + s) < 0.05), ['clav' + s, 'arm' + s, 'chest'], 0.03))
    out.append(((z > 0.15) & (y > 0.3), ['head', 'neck'], 0.02))
    out.append((y > -1.0, ['hips', 'spine', 'chest', 'neck'], 0.05))
    return out


def weights(names, sk, points):
    """Per-point skin weights over the skeleton's bones: by region, then the jaw's, the throat's and the crest's shares by hand."""
    p = np.asarray(points, float)
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    jaw = rs.smooth(0.2, 0.24, z) * rs.smooth(MOUTH_Y + 0.004, MOUTH_Y - 0.012, y) * rs.smooth(0.09, 0.06, np.abs(x))  # under the mouth's line
    throat = rs.smooth(0.14, 0.19, z) * rs.smooth(0.25, 0.28, y) * rs.smooth(0.34, 0.31, y) * rs.smooth(0.075, 0.045, np.abs(x)) * (1 - jaw)
    crest = rs.smooth(0.445, 0.47, y) * rs.smooth(0.04, 0.08, z) * rs.smooth(0.07, 0.04, np.abs(x))  # the ridge of spines over the head
    shares = [(jaw, 'jaw', ('head', 'neck')), (throat, 'throat', ('head', 'neck', 'chest')), (crest, 'crest', ('head', 'neck', 'chest'))]
    return rs.weights(p, sk, names, _regions, shares)
