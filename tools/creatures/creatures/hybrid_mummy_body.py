"""
The Hybrid Mummy's body as generated, squared, skull-centered, and weighted (docs/creature_models/hybrid_mummy.md, Phase 14a).

Tripo AI generated the full-body composite mummy from the sheet's prompt (task 01a28256-9a79-7e20-9c4d-44630a0b7a56, gen a2,
HD v3.5-20261108, unrigged): a gaunt desiccated human body tightly bound in tea-and-sand stained bandages from head to bare wrapped feet,
with an artificially stitched dark crocodile skull and cracked gold collar plate. tripo_body.py brought it via `--ahead x`.
Here it is grown to 1.980 m, turned +19 deg around Y so both knees, ankles, and feet stand squarely symmetric across X and +z faces
ahead, centred over ankles (z=0), and the crocodile snout's slight +10 deg leftward drift is straightened smoothly onto x=0.
"""

from __future__ import annotations

import numpy as np

import tripo

GROWN = 1.980
YAW = 19.0
DX = -0.102
DZ = -0.229
_BODY = []


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def _turn(p, deg):
    a = np.radians(deg)
    c, s = np.cos(a), np.sin(a)
    out = p.copy()
    out[:, 0] = p[:, 0] * c + p[:, 2] * s
    out[:, 2] = -p[:, 0] * s + p[:, 2] * c
    return out


def _shape(p):
    out = _turn(p, YAW) - [DX, 0.0, DZ]
    # Center the crocodile skull and snout cleanly onto x=0 above the bitumen collar seam (y > 1.64)
    head_w = _smooth(1.63, 1.72, out[:, 1]) * _smooth(0.05, 0.45, out[:, 2])
    out[:, 0] -= 0.092 * head_w
    out[:, 1] -= out[:, 1].min()
    return out


def made():
    """The body grown, squared, centred, and skull-aligned (built once)."""
    if not _BODY:
        b = tripo.Body('hybrid_mummy', GROWN)
        b.P = _shape(b.P)
        _BODY.append(b)
    return _BODY[0]


def _segment(p, a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((p - a) @ d) / max(d @ d, 1e-12), 0.0, 1.0)
    return np.linalg.norm(p - (a + t[:, None] * d), axis=1)


def _regions(p, seg):
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    out = []
    # Bound human arms (strictly outboard |x| > 0.23 and upper-chest y > 1.24 so sleeves stay clear of ribcage & hips)
    for s, sx in (('L', 1.0), ('R', -1.0)):
        ax = x * sx
        hand_z = 0.04 if s == 'L' else 0.30
        is_fingers = (ax > 0.59) & (y > 1.20)
        is_hand = (ax > 0.50) & (y > 1.22)
        is_arm = (ax > 0.23) & (y > 1.24)
        out.append((is_fingers & (z >= hand_z), ['claw' + s, 'hand' + s], 0.045))
        out.append((is_fingers & (z < hand_z), ['thumb' + s, 'hand' + s], 0.045))
        out.append((is_hand, ['foreArm' + s, 'hand' + s, 'claw' + s, 'thumb' + s], 0.055))
        out.append((is_arm, ['clavicle' + s, 'upperArm' + s, 'foreArm' + s, 'hand' + s], 0.070))
    # Bound human legs (strictly below pelvis y < 0.88 so arms never bleed into thighs)
    for s, sx in (('L', 1.0), ('R', -1.0)):
        ax = x * sx
        is_toe = (ax > 0.02) & (y < 0.11) & (z > 0.04)
        is_heel = (ax > 0.02) & (y < 0.12) & (z <= -0.02)
        is_foot = (ax > 0.02) & (y < 0.14)
        is_leg = (ax > 0.01) & (y < 0.88)
        out.append((is_toe, ['toe' + s, 'foot' + s], 0.045))
        out.append((is_heel, ['heel' + s, 'foot' + s], 0.045))
        out.append((is_foot, ['shin' + s, 'foot' + s, 'toe' + s, 'heel' + s], 0.055))
        out.append((is_leg, ['thigh' + s, 'shin' + s, 'foot' + s], 0.070))
    # Crocodile head above bitumen collar (y > 1.63)
    out.append((y > 1.63, ['head', 'neck'], 0.065))
    # Embalmed trunk
    out.append((y > -1.0, ['hips', 'spine', 'belly', 'chest', 'neck'], 0.095))
    return out


def _jaw_mask(p, J):
    """Lower mummified crocodile mandible below the open teeth slit and forward of the jaw hinge."""
    hinge = np.asarray(J['jaw'], float)
    t_snout = np.clip((p[:, 2] - 0.14) / 0.38, 0.0, 1.0)
    slit_y = 1.79 - 0.04 * t_snout
    return (
        _smooth(hinge[2] + 0.01, hinge[2] + 0.06, p[:, 2])
        * _smooth(slit_y + 0.015, slit_y - 0.015, p[:, 1])
        * _smooth(1.65, 1.70, p[:, 1])
        * _smooth(0.14, 0.08, np.abs(p[:, 0]))
    )


def weights(names, sk, J):
    """Per-vertex skin weights for the composite mummy body."""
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
    jaw = _jaw_mask(p, J)
    for f in ('head', 'neck', 'chest'):
        moved = w[:, col[f]] * jaw
        w[:, col[f]] -= moved
        w[:, col['jaw']] += moved
    return w / np.maximum(w.sum(1, keepdims=True), 1e-9)
