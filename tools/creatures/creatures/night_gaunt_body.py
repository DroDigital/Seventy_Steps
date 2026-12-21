"""
The night-gaunt's body as generated, and its skin's weights (docs/creature_models/night_gaunt.md). Tripo AI made it from the sheet's
prompt (the second take, 2026-12-21: the sheet has its task): tripo_body.py brought it unrigged to build/night_gaunt/body.npz, turned to
face +z (`--ahead x`). Here it is grown so that its horns' points stand at the capsule's 1.96 m, and weighted by region onto the
module's own skeleton (night_gaunt.py): each horn to its own bone, the blank head forward of the neck, each wing's web to its arm and
its three fingers (what of the web lies nearer the back than any of its bones rides the back), the tail to its six, each arm and paw
to its own, each leg to its own, the rest to the trunk. Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import region_skin as rs
import tripo

GROWN = 1.96  # the horns' points (data/bodies.ts: H)
HORN = ((0.075, 1.78, 0.31), (0.15, 1.84, 0.28), (0.145, 1.9, 0.24), (0.1, 1.955, 0.2))  # the left horn's line, out from the skull and back in
_BODY = []


def made():
    """The body as made and grown (its texture read for the page; read once)."""
    if not _BODY:
        _BODY.append(tripo.Body('night_gaunt', GROWN))
    return _BODY[0]


def _regions(p, seg):
    """Each region and the bones that share it, first come first served."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    near = lambda *bones: np.min([seg[b] for b in bones], axis=0)  # noqa: E731
    trunk = near('hips', 'spine', 'chest', 'neck')
    out = []
    for s, sx in (('L', 1.0), ('R', -1.0)):
        line = np.min([rs.segment(p, np.multiply(a, (sx, 1.0, 1.0)), np.multiply(b, (sx, 1.0, 1.0))) for a, b in zip(HORN, HORN[1:])], axis=0)
        out.append(((y > 1.77) & (line < 0.045) & (x * sx > 0.03), ['horn' + s, 'head'], 0.02))
    out.append((((y > 1.55) & (z > 0.17) & (np.abs(x) < 0.17)) | ((y > 1.7) & (np.abs(x) < 0.17)), ['head', 'neck'], 0.035))
    for s, sx in (('L', 1.0), ('R', -1.0)):
        wing = [f'wing{s}1', f'wing{s}2'] + [f'web{s}{k}' for k in (1, 2, 3)]
        arm = ['upper' + s, 'fore' + s, 'hand' + s, 'claws' + s]
        side = x * sx
        nw, na = near(*wing), near(*arm)
        web = (side > 0.1) & (y > 1.15) & (nw < na - 0.01) & ((nw < trunk) | (side > 0.3))
        out.append((web, wing + ['chest'], 0.07))
        out.append(((side > 0.15) & (y < 0.98) & (near('hand' + s, 'claws' + s) < 0.07), ['fore' + s, 'hand' + s, 'claws' + s], 0.02))
        out.append(((side > 0.14) & (y < 1.5) & (na < trunk - 0.02) & (na < 0.09), ['clav' + s] + arm[:3], 0.03))
    tail = near(*[f'tail{k}' for k in range(1, 7)])
    legs = near('thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR')
    out.append(((tail < 0.06) & (y < 0.93) & (z < 0.0) & (tail < legs), [f'tail{k}' for k in range(1, 7)] + ['hips'], 0.035))
    for s, sx in (('L', 1.0), ('R', -1.0)):
        leg = ['thigh' + s, 'shin' + s, 'foot' + s]
        mine = near(*leg)
        other = near(*[b[:-1] + ('R' if s == 'L' else 'L') for b in leg])
        out.append(((y < 0.96) & (mine < other) & (mine < trunk) & (mine < 0.1), leg + ['hips'], 0.035))
    out.append((y > -1.0, ['hips', 'spine', 'chest', 'neck'], 0.06))
    return out


def weights(names, sk):
    """Per-point skin weights over the skeleton's bones, by region."""
    return rs.weights(made().P, sk, names, _regions)
