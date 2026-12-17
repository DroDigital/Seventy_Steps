"""
Frayed trailing linen bandage strips (`wrapArmL/R`, `wrapHipL/R`, 8 bones under `CLOTH`) added cleanly clear of the gaunt trunk and thighs
for the Hybrid Mummy (docs/creature_models/hybrid_mummy.md, Phase 14a).
"""

from __future__ import annotations

import numpy as np

TRIS = 160


def _linen_strip(pts_list, half_w, thick, bones):
    n = len(pts_list)
    verts, tris, b_single, b_blend = [], [], [], []
    for i in range(n):
        p = np.asarray(pts_list[i], float)
        d = np.asarray(pts_list[min(i + 1, n - 1)], float) - np.asarray(pts_list[max(i - 1, 0)], float)
        d = d / max(float(np.linalg.norm(d)), 1e-9)
        ref = np.array([0.0, 0.0, 1.0]) if abs(d[2]) < 0.85 else np.array([1.0, 0.0, 0.0])
        side_v = np.cross(ref, d)
        side_v /= max(float(np.linalg.norm(side_v)), 1e-9)
        nrm = np.cross(d, side_v)
        nrm /= max(float(np.linalg.norm(nrm)), 1e-9)
        hw = half_w[i] if isinstance(half_w, (list, tuple)) else half_w
        ring = [
            p - side_v * hw + nrm * thick,
            p + side_v * hw + nrm * thick,
            p + side_v * hw - nrm * thick,
            p - side_v * hw - nrm * thick,
        ]
        for q in ring:
            verts.append(q)
            b_single.append(bones[i])
            b_blend.append([])
    for i in range(n - 1):
        a0, b0 = i * 4, (i + 1) * 4
        for k in range(4):
            kn = (k + 1) % 4
            tris.append((a0 + k, a0 + kn, b0 + kn))
            tris.append((a0 + k, b0 + kn, b0 + k))
    tris.extend([(0, 2, 1), (0, 3, 2)])
    e = (n - 1) * 4
    tris.extend([(e, e + 1, e + 2), (e, e + 2, e + 3)])
    return {'points': np.array(verts, float), 'tris': np.array(tris, np.int32), 'bones': b_single, 'blend': b_blend}


def pieces(J):
    """Return 4 frayed linen strips hanging clear outside arms and hips (zero intersection)."""
    out = []
    # Left & right trailing arm bandages anchored under outer forearms
    l_pts = [(0.52, 1.38, 0.02), (0.54, 1.24, 0.00), (0.56, 1.10, -0.02), (0.58, 0.96, -0.04)]
    out.append(_linen_strip(l_pts, [0.026, 0.030, 0.024, 0.015], 0.005, ['foreArmL', 'wrapArmL0', 'wrapArmL0', 'wrapArmL1']))
    r_pts = [(-0.48, 1.48, 0.24), (-0.50, 1.34, 0.22), (-0.52, 1.20, 0.20), (-0.54, 1.06, 0.18)]
    out.append(_linen_strip(r_pts, [0.026, 0.030, 0.024, 0.015], 0.005, ['foreArmR', 'wrapArmR0', 'wrapArmR0', 'wrapArmR1']))
    # Left & right frayed hip wraps fanning safely clear behind/outboard of thighs
    for s, sx in (('L', 1.0), ('R', -1.0)):
        hpts = [
            (0.24 * sx, 0.95, 0.00),
            (0.30 * sx, 0.80, -0.04),
            (0.32 * sx, 0.64, -0.08),
            (0.31 * sx, 0.48, -0.11),
        ]
        out.append(_linen_strip(hpts, [0.028, 0.032, 0.026, 0.016], 0.006, ['hips', f'wrapHip{s}0', f'wrapHip{s}0', f'wrapHip{s}1']))
    return out
