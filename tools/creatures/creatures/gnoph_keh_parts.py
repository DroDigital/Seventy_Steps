"""
Code-built parts added to the Gnoph-keh's Tripo polar predator body (docs/creature_models/gnoph_keh.md, Phase 13a):
1. Its single sharp curved snout/brow horn ("the sharp horn of Gnoph-keh", "The Horror in the Museum"): a ridged, weathered ivory-grey
   horn rooted on the central snout/brow ridge and curving cleanly forward and slightly upward to a sharp point (`horn` bone).
2. Its middle pair of smaller shaggy clawed grappling/running limbs (`midArmL`, `midArmR`, 5 bones each: `midShoulder`, `midUpper`,
   `midFore`, `midHand`, `midClaw`) emerging from the gaunt lower ribcage ("that walked sometimes on two legs, sometimes on four, and
   sometimes on six"), skinned smoothly across their joints so they tuck back when reared, slash in `gnoph_maul_2`, and plant on the
   snow during six-limbed `run` and `gnoph_rush`.
"""

from __future__ import annotations

import numpy as np


def _frame(d):
    """Orthonormal basis (u, v, w) with w along unit direction d."""
    w = d / max(float(np.linalg.norm(d)), 1e-9)
    ref = np.array([0.0, 1.0, 0.0]) if abs(w[1]) < 0.85 else np.array([1.0, 0.0, 0.0])
    u = np.cross(ref, w)
    u /= max(float(np.linalg.norm(u)), 1e-9)
    v = np.cross(w, u)
    return u, v, w


def _tube(pts, radii, bones, sides=8, cap_tip=True, cap_base=True, ridge=0.0):
    """Closed tapered tube along polyline `pts` with per-ring `radii` and `bones` (name or [(b0,w0),(b1,w1)])."""
    n = len(pts)
    verts, tris, b_single, b_blend = [], [], [], []
    for i in range(n):
        p = np.asarray(pts[i], float)
        d = (np.asarray(pts[min(i + 1, n - 1)], float) - np.asarray(pts[max(i - 1, 0)], float))
        u, v, _ = _frame(d)
        r = radii[i]
        b = bones[i]
        for k in range(sides):
            ang = 2.0 * np.pi * k / sides
            rr = r * (1.0 + ridge * (1.0 if (i % 2 == 0) else -0.6) * (0.6 + 0.4 * np.cos(3 * ang)))
            verts.append(p + rr * (np.cos(ang) * u + np.sin(ang) * v))
            if isinstance(b, str):
                b_single.append(b)
                b_blend.append([])
            else:
                b_single.append(b[0][0])
                b_blend.append(b)
    for i in range(n - 1):
        a0, b0 = i * sides, (i + 1) * sides
        for k in range(sides):
            kn = (k + 1) % sides
            tris.append((a0 + k, a0 + kn, b0 + kn))
            tris.append((a0 + k, b0 + kn, b0 + k))
    if cap_base:
        ci = len(verts)
        verts.append(np.asarray(pts[0], float))
        b = bones[0]
        b_single.append(b if isinstance(b, str) else b[0][0])
        b_blend.append([] if isinstance(b, str) else b)
        for k in range(sides):
            tris.append((ci, (k + 1) % sides, k))
    if cap_tip:
        ci = len(verts)
        # Sharp tip slightly beyond last ring
        d = np.asarray(pts[-1], float) - np.asarray(pts[-2], float)
        tip = np.asarray(pts[-1], float) + d * 0.25
        verts.append(tip)
        b = bones[-1]
        b_single.append(b if isinstance(b, str) else b[0][0])
        b_blend.append([] if isinstance(b, str) else b)
        last = (n - 1) * sides
        for k in range(sides):
            tris.append((last + k, last + (k + 1) % sides, ci))
    return {'points': np.array(verts, float), 'tris': np.array(tris, np.int32), 'bones': b_single, 'blend': b_blend}


def _horn(J):
    """Single sharp curved horn growing from the snout/brow ridge forward and slightly up (`horn` bone)."""
    a = np.asarray(J['horn'], float)
    tip = np.asarray(J['hornTip'], float)
    # Curved spine: roots into snout ridge, arches forward and sweeps sharply up toward the tip
    pts = [
        a + [0.0, -0.02, -0.04],
        a,
        a * 0.68 + tip * 0.32 + [0.0, -0.015, 0.02],
        a * 0.35 + tip * 0.65 + [0.0, -0.01, 0.015],
        a * 0.12 + tip * 0.88,
        tip,
    ]
    radii = [0.056, 0.048, 0.036, 0.024, 0.013, 0.004]
    return _tube(pts, radii, ['horn'] * len(pts), sides=8, cap_tip=True, cap_base=True, ridge=0.08)


def _mid_limb(J, s, sx):
    """One muscular, shaggy middle rib-limb (`midArmL` or `midArmR`) with distinct bent elbow, thick wrist, clawed palm and 3 dark claws."""
    sh, up, fo, ha, cl = (np.array([q[0] * sx, q[1], q[2]], float) for q in J['mid'])
    # Clear angular beast-limb silhouette: bulky furry deltoid -> distinct elbow knob -> muscular forearm -> broad paw
    elbow = up + np.array([0.04 * sx, 0.0, -0.04])
    pts = [
        sh + [-0.04 * sx, 0.01, -0.03],
        sh,
        sh * 0.45 + elbow * 0.55,
        elbow,
        elbow * 0.5 + fo * 0.5,
        fo,
        fo * 0.5 + ha * 0.5,
        ha,
        ha * 0.35 + cl * 0.65,
    ]
    radii = [0.090, 0.082, 0.070, 0.068, 0.056, 0.052, 0.048, 0.058, 0.038]
    bones = [
        [('belly', 0.65), ('midShoulder' + s, 0.35)],
        [('midShoulder' + s, 0.7), ('midUpper' + s, 0.3)],
        'midUpper' + s,
        [('midUpper' + s, 0.5), ('midFore' + s, 0.5)],
        'midFore' + s,
        [('midFore' + s, 0.45), ('midHand' + s, 0.55)],
        'midHand' + s,
        [('midHand' + s, 0.6), ('midClaw' + s, 0.4)],
        'midClaw' + s,
    ]
    pieces = [_tube(pts, radii, bones, sides=7, cap_tip=True, cap_base=True, ridge=0.14)]
    # Three stout curved dark claws projecting from the paw (`midClaw` bone)
    fwd = cl - ha
    fwd /= max(float(np.linalg.norm(fwd)), 1e-9)
    for k, off_x in enumerate((-0.030, 0.0, 0.030)):
        base = ha * 0.3 + cl * 0.7 + np.array([off_x * sx, -0.008 * abs(k - 1), 0.008])
        mid = base + fwd * 0.068 + np.array([off_x * 0.45 * sx, -0.018, 0.016])
        tip = mid + fwd * 0.058 + np.array([off_x * 0.25 * sx, -0.048, -0.014])
        pieces.append(_tube([base, mid, tip], [0.015, 0.010, 0.003], ['midClaw' + s] * 3, sides=5, cap_tip=True, cap_base=False))
    return pieces


def pieces(J):
    """All added pieces: the single curved snout horn and both shaggy clawed middle limbs."""
    return [_horn(J), *_mid_limb(J, 'L', 1.0), *_mid_limb(J, 'R', -1.0)]


HORN_TRIS = 112  # 5*16 + 16 + 16 = 112
MID_TRIS = 228  # per side: shaft (8*14 + 14 = 126) + 3 claws (3*(2*10 + 5) = 75) + base/tip caps
TRIS = 600  # headroom ceiling verified against actual sum in build.py
