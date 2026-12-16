"""
The Gnoph-keh's body as generated, trimmed and squared, and its skin's weights (docs/creature_models/gnoph_keh.md, Phase 13a). Tripo AI
made the base shaggy polar predator body from the sheet's prompt (task 01a28011-9718-77b1-984a-7b9fdb82013b, gen a2, HD v3.5-20261108,
unrigged): a gaunt-muscular, hunched, matted hoar-grey polar horror with long ground-reaching clawed arms, deep-set unlit animal eyes
and cannibal jaws. tripo_body.py brought it to build/gnoph_keh/body.npz (`--ahead x`). Here it is grown to 1.85 m, squared by +7.5 deg
so arms and feet align symmetrically, centred, and its asymmetrical off-centre Tripo brow horn is pressed smoothly back into the skull
mane so our single sharp curved snout/brow horn and middle pair of rib-limbs (gnoph_keh_parts.py) sit cleanly on the 44-bone skeleton.
"""

from __future__ import annotations

import numpy as np

import tripo

GROWN = 1.85  # hunched shoulder/mane height inside the 1.955 m capsule (reared crown ~2.10 m with model.over = 0.15)
YAW = 7.5  # degrees turning the left side slightly forward so both long arms and both hind feet stand square
DX = 0.0
DZ = -0.04  # centres the hunched trunk over (0, 0)
JAW_SLIT_Y = 1.38  # lower mandible hinge line on the cannibal snout
_BODY = []


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _turn(p, deg):
    a = np.radians(deg)
    c, s = np.cos(a), np.sin(a)
    out = p.copy()
    out[:, 0] = p[:, 0] * c + p[:, 2] * s
    out[:, 2] = -p[:, 0] * s + p[:, 2] * c
    return out


def _trim_brow_horns(p):
    """Press Tripo's stray asymmetrical right-brow horn and left ear/brow spike smoothly back into the skull crown so our single
    central snout/brow horn (gnoph_keh_parts.py) is the sole horn on the head."""
    out = p.copy()
    for sx in (-1.0, 1.0):
        m = (out[:, 0] * sx > 0.055) & (out[:, 1] > 1.56) & (out[:, 2] > 0.04)
        if m.any():
            c = np.array([0.07 * sx, 1.54, 0.20])
            rel = out[m] - c
            d = np.linalg.norm(rel, axis=1)
            cap = 0.125
            over = d > cap
            if over.any():
                idx = np.flatnonzero(m)[over]
                out[idx] = c + rel[over] * (cap / d[over])[:, None]
    return out


def made():
    """The body as made, grown, squared, centred, and trimmed of Tripo's stray brow horn (built once)."""
    if not _BODY:
        b = tripo.Body('gnoph_keh', GROWN)
        p = _turn(b.P, YAW) - [DX, 0.0, DZ]
        p = _trim_brow_horns(p)
        p[:, 1] -= p[:, 1].min()
        b.P = p
        _BODY.append(b)
    return _BODY[0]


def _segment(p, a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((p - a) @ d) / max(d @ d, 1e-12), 0.0, 1.0)
    return np.linalg.norm(p - (a + t[:, None] * d), axis=1)


def _regions(p, seg):
    """Region-based weights for the Tripo body (our added horn and middle limbs carry their own fixed/blended bone weights)."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    near = lambda *bones: np.min([seg[b] for b in bones], axis=0)  # noqa: E731
    out = []
    # Upper long arms: clearly outside |x| > 0.40 (no distance cutoff so shaggy elbow fur never bleeds onto chest!)
    for s, sx in (('L', 1.0), ('R', -1.0)):
        ax = x * sx
        arm = ['clavicle' + s, 'upperArm' + s, 'foreArm' + s, 'hand' + s, 'claw' + s, 'thumb' + s]
        is_hand = (ax > 0.44) & (y < 0.66)
        is_lower_arm = (ax > 0.42) & (y < 1.24)
        is_upper_arm = (ax > 0.40) & (y >= 1.24) & (y < 1.60)
        out.append((is_hand, ['foreArm' + s, 'hand' + s, 'claw' + s, 'thumb' + s], 0.07))
        out.append((is_lower_arm, ['upperArm' + s, 'foreArm' + s, 'hand' + s, 'claw' + s, 'thumb' + s], 0.08))
        out.append((is_upper_arm, ['clavicle' + s, 'upperArm' + s, 'foreArm' + s, 'chest'], 0.08))
    # Hind legs: below hips (y < 0.85) and inside |x| < 0.46
    for s, sx in (('L', 1.0), ('R', -1.0)):
        ax = x * sx
        leg = ['thigh' + s, 'shin' + s, 'foot' + s, 'toe' + s, 'heel' + s]
        is_foot = (y < 0.16) & (ax > 0.06) & (ax < 0.46)
        is_leg = (y < 0.86) & (ax > 0.05) & (ax < 0.46) & (near(*leg) < 0.22)
        out.append((is_foot, ['shin' + s, 'foot' + s, 'toe' + s, 'heel' + s], 0.06))
        out.append((is_leg, leg + ['hips'], 0.075))
    # Head and snout (forward of z = 0.12, above y = 1.22, inside |x| < 0.28)
    out.append(((y > 1.20) & (z > 0.10) & (np.abs(x) < 0.29), ['head', 'neck'], 0.07))
    # Dorsal shag along upper back/hump (behind z = -0.22, y = 1.30..1.85)
    out.append(((y > 1.32) & (z < -0.22) & (np.abs(x) < 0.34), ['shag0', 'shag1', 'shag2', 'shag3', 'chest'], 0.09))
    # Trunk (hips -> belly -> chest -> neck)
    out.append((y > -1.0, ['hips', 'belly', 'chest', 'neck', 'clavicleL', 'clavicleR'], 0.12))
    return out


def weights(names, sk, J):
    """Per-vertex skin weights over the 44 bones (with the cannibal lower jaw hinged under the snout)."""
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
    jaw = _jaw(p, J)
    for f in ('head', 'neck', 'chest'):
        moved = w[:, col[f]] * jaw
        w[:, col[f]] -= moved
        w[:, col['jaw']] += moved
    return w / np.maximum(w.sum(1, keepdims=True), 1e-9)


def _jaw(p, J):
    """Lower cannibal jaw below the open mouth line, forward of the jaw hinge."""
    hinge = np.asarray(J['jaw'])
    return (
        _smooth(hinge[2] + 0.01, hinge[2] + 0.08, p[:, 2])
        * _smooth(JAW_SLIT_Y + 0.01, JAW_SLIT_Y - 0.02, p[:, 1])
        * _smooth(1.16, 1.24, p[:, 1])
        * _smooth(0.14, 0.08, np.abs(p[:, 0]))
    )
