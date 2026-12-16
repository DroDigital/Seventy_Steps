"""
The Blind Albino Penguin's body as generated, and its skin's weights (docs/creature_models/albino_penguin.md, Phase 13a). Tripo AI made it
from the sheet's prompt (task 01a2800b-022d-7142-aaaa-200991568ae1, HD v3.5-20261108, unrigged): a six-foot grotesque overgrown king penguin
standing upright on two broad webbed feet, long paddle flippers hanging cleanly clear of its tapered barrel torso, stiff wedged tail behind,
strong pale-grey beak, and sunken atrophied eye-slits with no eyeballs. tripo_body.py brought the download to
build/albino_penguin/body.npz (`--ahead x`). Here it is grown to 1.80 m (inside its 1.805 m capsule) and centred over the ground; each
vertex is weighted by region to our 24-bone penguin skeleton (albino_penguin.py), with the lower mandible hinged under the beak slit.
"""

from __future__ import annotations

import numpy as np

import tripo

GROWN = 1.80  # "fully six feet high" (~1.83 m), fitted inside the 1.805 m cone capsule
DX = 0.005  # tiny lateral offset from Tripo's centre, removed
DZ = 0.12  # centres the barrel torso over (0, 0) with the broad webbed feet slightly forward
BEAK_SLIT_Y = 1.608  # where upper and lower mandibles meet along the beak
_BODY = []


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def made():
    """The body as made, grown to 1.80 m and centred (built once)."""
    if not _BODY:
        b = tripo.Body('albino_penguin', GROWN)
        b.P = b.P - [DX, 0.0, DZ]
        _BODY.append(b)
    return _BODY[0]


def _segment(p, a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((p - a) @ d) / max(d @ d, 1e-12), 0.0, 1.0)
    return np.linalg.norm(p - (a + t[:, None] * d), axis=1)


def _regions(p, seg):
    """Which bones each point may be weighted to: (mask, bones, falloff in metres); first region claiming a point keeps it."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    near = lambda *bones: np.min([seg[b] for b in bones], axis=0)  # noqa: E731
    out = []
    # Flippers: exact air-gap midpoint measured on each side so zero torso flank vertices are grabbed by the flipper bones
    gap_y = [0.40, 0.45, 0.55, 0.65, 0.75, 0.85, 1.00, 1.15]
    gap_x = {
        'L': [0.39, 0.372, 0.366, 0.358, 0.340, 0.340, 0.305, 0.275],
        'R': [0.41, 0.392, 0.390, 0.382, 0.363, 0.358, 0.320, 0.285],
    }
    for s, sx in (('L', 1.0), ('R', -1.0)):
        ax = x * sx
        fl = [f'flipperUpper{s}', f'flipperMid{s}', f'flipperTip{s}']
        cut = np.interp(y, gap_y, gap_x[s])
        is_flip = (y > 0.40) & (y < 1.18) & (ax > cut) & (z > -0.22) & (z < 0.24) & (near(*fl) < 0.16)
        # Below the armpit crease (y < 0.82), flippers ride flipper bones exclusively so lifting them never pulls torso flank
        out.append((is_flip & (y < 0.82), fl, 0.045))
        out.append((is_flip, fl + ['chest'], 0.055))
    # Short legs and broad webbed feet below the feathered trouser-line (~0.24 m)
    for s, sx in (('L', 1.0), ('R', -1.0)):
        ax = x * sx
        leg = [f'thigh{s}', f'shin{s}', f'foot{s}', f'toe{s}']
        is_foot = (y < 0.16) & (ax > 0.02) & (z > -0.22)
        is_leg = (y >= 0.16) & (y < 0.30) & (ax > 0.04) & (z > -0.20) & (near(*leg) < 0.14)
        out.append((is_foot, [f'shin{s}', f'foot{s}', f'toe{s}'], 0.045))
        out.append((is_leg, leg + ['hips'], 0.055))
    # Stiff wedged penguin tail-prop projecting behind the lower back
    is_tail = (y < 0.44) & (z < -0.28)
    out.append((is_tail, ['tail0', 'tail1', 'hips'], 0.07))
    # Head and neck
    out.append((y > 1.50, ['head', 'neck'], 0.06))
    out.append((y > 1.32, ['neck', 'chest', 'head'], 0.075))
    # Barrel torso (hips -> belly -> spine -> chest)
    out.append((y > -1.0, ['hips', 'belly', 'spine', 'chest', 'neck'], 0.11))
    return out


def weights(names, sk, J):
    """Each point of the body's weights over `names` (N, B), with the lower mandible hinged under the beak slit."""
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
    for f in ('head', 'neck'):
        moved = w[:, col[f]] * jaw
        w[:, col[f]] -= moved
        w[:, col['jaw']] += moved
    return w / np.maximum(w.sum(1, keepdims=True), 1e-9)


def _jaw(p, J):
    """Lower mandible under the beak slit, forward of the jaw hinge."""
    hinge = np.asarray(J['jaw'])
    slit = np.interp(p[:, 2], [0.22, 0.41], [BEAK_SLIT_Y + 0.014, BEAK_SLIT_Y - 0.008])
    return (
        _smooth(hinge[2] + 0.01, hinge[2] + 0.06, p[:, 2])
        * _smooth(slit + 0.006, slit - 0.008, p[:, 1])
        * _smooth(1.50, 1.54, p[:, 1])
        * _smooth(0.09, 0.05, np.abs(p[:, 0]))
    )
