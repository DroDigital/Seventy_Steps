"""
The Nameless City Reptile's body as generated, shaped, curled and weighted (docs/creature_models/nameless_city_reptile.md, Phase 14a).

Tripo AI generated the base body from the sheet's prompt (task 01a28251-9f56-7b13-83a8-814b904eee98, gen a1, HD v3.5-20261108,
unrigged): a low croc-seal ancient reptile with colossal domed horned brow, flat noseless alligator snout, delicate human-like
five-fingered fore-hands planted flat on the floor, and a royal beaded collar. tripo_body.py brought it via `--ahead x`.
Here it is scaled cleanly so torso width (<= 0.90 m) and length match its low 0.990 x 0.540 m capsule, the head's slight
turn is straightened onto +z, the protuberant domed brow is lofted slightly (~0.78 m crown), and the long straight tail is curled
C1-smoothly behind the hindquarters inside +/-0.49 m laterally and -0.88 m aft.
"""

from __future__ import annotations

import numpy as np

import tripo

GROWN = 0.72
DX = 0.0
DZ = 0.44
TAIL_Z0 = -0.44
TAIL_ARC_R = 0.36
TAIL_ARC_SCALE = 0.58
_BODY = []


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def tail_arc(x, y, z):
    """Map straight-tail points behind TAIL_Z0 along a smooth circular arc in XZ toward +x."""
    s = np.maximum(0.0, TAIL_Z0 - z) * TAIL_ARC_SCALE
    phi = s / TAIL_ARC_R
    cx = TAIL_ARC_R * (1.0 - np.cos(phi))
    cz = TAIL_Z0 - TAIL_ARC_R * np.sin(phi)
    # Taper tail slightly upward near ground so tip never clips floor
    y_out = np.where(s > 0.0, np.maximum(y, 0.08 + 0.04 * _smooth(0.0, 0.6, s)), y)
    x_out = cx + x * np.cos(phi)
    z_out = cz + x * np.sin(phi)
    m = z < TAIL_Z0
    return (
        np.where(m, x_out, x),
        np.where(m, y_out, y),
        np.where(m, z_out, z),
    )


def _shape(p):
    out = p.copy()
    out[:, 0] -= DX
    out[:, 2] -= DZ
    x, y, z = out[:, 0], out[:, 1], out[:, 2]
    # Straighten Tripo's slight -x turn of the snout & skull back onto +z
    head_band = _smooth(0.32, 0.76, z) * _smooth(0.24, 0.14, np.abs(x)) * _smooth(0.25, 0.42, y)
    out[:, 0] += 0.050 * head_band
    # Loft & broaden the "colossal and protuberant" forehead cleanly inside the 0.99 m low capsule
    brow_lift = _smooth(0.24, 0.56, z) * _smooth(0.22, 0.10, np.abs(x)) * _smooth(0.36, 0.56, y)
    out[:, 1] += 0.135 * brow_lift
    brow_fwd = _smooth(0.36, 0.58, z) * _smooth(0.20, 0.08, np.abs(x)) * _smooth(0.48, 0.70, y)
    out[:, 2] += 0.032 * brow_fwd
    brow_wide = _smooth(0.34, 0.60, z) * _smooth(0.48, 0.68, y)
    out[:, 0] += out[:, 0] * 0.09 * brow_wide
    # Flatten the upturned alligator snout crest (y > 0.50 only, preserving mouth slit alignment & jaw mask)
    snout_grim = _smooth(0.64, 0.86, z) * _smooth(0.50, 0.62, y) * _smooth(0.20, 0.10, np.abs(x))
    out[:, 1] -= 0.045 * snout_grim
    # C1 circular-arc tail curl behind hindquarters
    tx, ty, tz = tail_arc(out[:, 0], out[:, 1], out[:, 2])
    out[:, 0], out[:, 1], out[:, 2] = tx, ty, tz
    out[:, 1] -= out[:, 1].min()
    return out


def made():
    """The body grown, centred, straightened, brow-lofted, and tail-curled (built once)."""
    if not _BODY:
        b = tripo.Body('nameless_city_reptile', GROWN)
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
    # Delicate human-like forelegs & five-fingered hands (strictly forward z > 0.12, outboard of torso |x| > 0.20)
    for s, sx in (('L', 1.0), ('R', -1.0)):
        ax = x * sx
        is_fingers = (ax > 0.20) & (y < 0.08) & (z > 0.56)
        is_thumb = (ax > 0.18) & (ax < 0.30) & (y < 0.09) & (z > 0.48) & (z <= 0.58)
        is_hand = (ax > 0.21) & (y < 0.11) & (z > 0.46)
        is_arm = (ax > 0.21) & (y < 0.42) & (z > 0.12)
        out.append((is_fingers, ['fingers' + s, 'hand' + s], 0.04))
        out.append((is_thumb, ['thumb' + s, 'hand' + s], 0.04))
        out.append((is_hand, ['wrist' + s, 'hand' + s, 'fingers' + s, 'thumb' + s], 0.05))
        out.append((is_arm, ['shoulder' + s, 'upperArm' + s, 'foreArm' + s, 'wrist' + s, 'hand' + s], 0.06))
    # Hind croc-seal legs (strictly aft -0.52 < z < -0.14, outboard of torso |x| > 0.20 — 26 cm torso gap clear of arms!)
    for s, sx in (('L', 1.0), ('R', -1.0)):
        ax = x * sx
        is_toe = (ax > 0.24) & (y < 0.08) & (z > -0.32) & (z <= -0.14)
        is_heel = (ax > 0.24) & (y < 0.10) & (z > -0.49) & (z <= -0.32)
        is_leg = (ax > 0.21) & (y < 0.38) & (z > -0.52) & (z <= -0.14)
        out.append((is_toe, ['toe' + s, 'foot' + s], 0.045))
        out.append((is_heel, ['heel' + s, 'foot' + s], 0.045))
        out.append((is_leg, ['thigh' + s, 'shin' + s, 'foot' + s, 'toe' + s, 'heel' + s], 0.055))
    # Head and jaw (z > 0.34, strictly inside |x| < 0.19)
    out.append(((z > 0.34) & (np.abs(x) < 0.19), ['head', 'neck'], 0.055))
    # Curled tail behind TAIL_Z0 (|x| < 0.20 near root so hind legs don't leak into tail0, or z < -0.50 everywhere)
    out.append(((z < -0.50) | ((z < -0.42) & (np.abs(x) < 0.20)), ['hips', 'tail0', 'tail1', 'tail2', 'tail3', 'tail4'], 0.08))
    # Trunk & inner shoulders (spine/chest waist cleanly separates forelegs and hindlegs)
    out.append((y > -1.0, ['hips', 'spine', 'chest', 'neck'], 0.085))
    return out


def _jaw_mask(p, J):
    """Lower alligator mandible forward of the jaw hinge and below the sloping mouth commissure."""
    hinge = np.asarray(J['jaw'], float)
    # Sloped gum/teeth line from z=0.46 (y=0.42) up to snout tip z=0.84 (y=0.495)
    t_snout = np.clip((p[:, 2] - 0.46) / 0.38, 0.0, 1.0)
    slit_y = 0.415 + 0.075 * t_snout
    return (
        _smooth(hinge[2] + 0.01, hinge[2] + 0.07, p[:, 2])
        * _smooth(slit_y + 0.012, slit_y - 0.018, p[:, 1])
        * _smooth(0.32, 0.39, p[:, 1])
        * _smooth(0.145, 0.085, np.abs(p[:, 0]))
    )


def weights(names, sk, J):
    """Per-vertex skin weights for the Tripo reptile body."""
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
