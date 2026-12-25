"""
The cat from Saturn's body as generated, and its skin's weights (docs/creature_models/cat_from_saturn.md, Phase 16a). Tripo AI made the
large black cat from the sheet's prompt (the third take: the sheet has its task); tripo_body.py brought it unrigged to
build/cat_from_saturn/body.npz (`--ahead x`). Here it is grown to 0.66 m (the ears' tips at the top), its head turned back to the front
(Tripo made it looking 55 degrees to its left, at the camera: the turn is undone about the skull's upright axis, eased down the neck so
the fur of the neck takes the twist), its forequarters moved back onto the line of its haunches (`STRAIGHT`), closed and drawn again (tripo_shaped: the whiskers, thinner than its grid, fall away), and weighted
by region onto the module's own skeleton.
"""

from __future__ import annotations

import numpy as np

import region_skin as rs
import tripo
import tripo_shaped

GROWN = 0.66  # the ears' tips (data/bodies.ts: H)
VOXEL = 0.004
SHAPE = 'c2'  # bumped when the warp or the edit changes (and build/cat_from_saturn/closed_*.npz deleted: its cache knows only the size)
SKULL = (0.01, 0.345)  # (x, z) of the upright axis the head is turned back about: the skull's middle as made
TURN = -55.0  # degrees about it: the eyes' line as made lies 55 degrees off square
SHIFT = (-0.053, 0.0, 0.0)  # and the head brought onto the line of the trunk after it (the midline once STRAIGHT is done)
NECK = ((0.0, 0.44, 0.24), (0.01, 0.547, 0.345))  # the neck's root and the skull's middle: the turn eased in along this line
EASE = (0.35, 0.85)
STRAIGHT = (0.045, -0.05, 0.08)  # Tripo stood its forequarters 4.5 cm to its right of its haunches (a kink at the waist): moved back
# onto the midline, eased in along z between these two
_BODY, _SHAPED = [], []


def unturn(p):
    """Points of the body as Tripo made it carried to the body as built: the head turned back to the front."""
    p = np.asarray(p, float)
    a, b = (np.asarray(v, float) for v in NECK)
    s = ((p - a) @ (b - a)) / ((b - a) @ (b - a))
    w = rs.smooth(EASE[0], EASE[1], s)
    ang = np.radians(TURN) * w
    x, z = p[:, 0] - SKULL[0], p[:, 2] - SKULL[1]
    out = p.copy()
    out[:, 0] = SKULL[0] + x * np.cos(ang) + z * np.sin(ang) + SHIFT[0] * w
    out[:, 2] = SKULL[1] - x * np.sin(ang) + z * np.cos(ang)
    return out


def made():
    """The body as made, grown, its head turned to the front (read once). Its texture stays on it: colour() finds the turned head's
    own paint."""
    if not _BODY:
        body = tripo.Body('cat_from_saturn', GROWN)
        body.P = unturn(body.P)
        body.P[:, 0] += STRAIGHT[0] * rs.smooth(STRAIGHT[1], STRAIGHT[2], body.P[:, 2])
        _BODY.append(body)
    return _BODY[0]


def _edit(f, g):
    return f


def shaped():
    """The body to build on: grown, turned, closed and drawn again (points, quads), cached in its work folder."""
    if not _SHAPED:
        _SHAPED.append(tripo_shaped.shaped('cat_from_saturn', made(), VOXEL, _edit, (SHAPE, TURN, SKULL, SHIFT, NECK, EASE, STRAIGHT)))
    return _SHAPED[0]


def _regions(p, seg):
    """Each region and the bones that share it, first come first served: the ears, the tail clear of the haunch, each leg's column
    clear of the trunk (the paw, the leg below the elbow or the stifle, the shoulder or the thigh over it), the head forward of the
    neck, the rest the trunk's."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    near = lambda *bones: np.min([seg[b] for b in bones], axis=0)  # noqa: E731
    out = []
    for s in 'LR':
        out.append(((near('ear' + s) < 0.035) & (y > 0.585), ['ear' + s, 'head'], 0.012))
    tail = [f'tail{i}' for i in range(2, 8)]
    out.append(((z < -0.2) & (near(*tail) < 0.035), tail, 0.02))
    for s, sx in (('L', 1.0), ('R', -1.0)):
        side = x * sx
        fore = ['scap' + s, 'arm' + s, 'fore' + s, 'paw' + s]
        out.append(((side > 0.015) & (z > 0.2) & (y < 0.075) & (near('paw' + s, 'fore' + s) < 0.045), ['fore' + s, 'paw' + s], 0.015))
        out.append(((side > 0.015) & (z > 0.18) & (y < 0.3) & (near('arm' + s, 'fore' + s) < 0.045), fore[1:], 0.02))
        out.append(((side > 0.03) & (z > 0.13) & (y > 0.25) & (near('scap' + s, 'arm' + s) < 0.04), ['chest'] + fore[:2], 0.03))
        hind = ['thigh' + s, 'shin' + s, 'meta' + s, 'foot' + s]
        out.append(((side > 0.04) & (z < -0.05) & (y < 0.05) & (near('meta' + s, 'foot' + s) < 0.045), hind[2:], 0.015))
        out.append(((side > 0.03) & (z < 0.0) & (y < 0.3) & (near(*hind[1:]) < 0.045), hind, 0.02))
        out.append(((side > 0.035) & (z < 0.0) & (y > 0.2) & (near('thigh' + s, 'shin' + s) < 0.05), ['hips', 'thigh' + s, 'shin' + s], 0.03))
    for s, sx in (('L', 1.0), ('R', -1.0)):  # (2026-12-21) what the stricter columns above missed low down, the inner faces of the paws
        side = x * sx  # set close under the chest, is still its own leg's, split at the midline: taken by the trunk, it stayed behind
        out.append(((side > 0.0) & (y < 0.22) & (z > 0.12), ['arm' + s, 'fore' + s, 'paw' + s], 0.02))  # as the paw went, a blade
        out.append(((side > 0.0) & (y < 0.22) & (z < 0.02), ['thigh' + s, 'shin' + s, 'meta' + s, 'foot' + s], 0.02))  # or a sheet
    out.append(((z > 0.3) & (y > 0.47), ['neck', 'head'], 0.02))
    out.append(((z > 0.2) & (y > 0.4), ['chest', 'neck', 'head'], 0.04))
    out.append((y > -1.0, ['hips', 'spine', 'chest', 'neck', 'tail1'], 0.05))
    return out


JAW = (0.345, 0.36, 0.507, 0.497, 0.465)  # the lower jaw: forward of the first z, eased in by the second; under the mouth's line
# (the third y, eased by the fourth), above the throat (the fifth)


def weights(names, sk, points):
    """Per-point skin weights over the skeleton's bones: by region, then the lower jaw's share by hand."""
    p = np.asarray(points, float)
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    jaw = rs.smooth(JAW[0], JAW[1], z) * rs.smooth(JAW[2], JAW[3], y) * rs.smooth(0.05, 0.035, np.abs(x)) * (y > JAW[4])
    return rs.weights(p, sk, names, _regions, [(jaw, 'jaw', ('head', 'neck'))])
