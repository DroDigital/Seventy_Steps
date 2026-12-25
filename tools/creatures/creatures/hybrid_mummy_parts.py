"""
Gravity-hung vertical frayed bandage strips (`wrapArmL/R`, `wrapHipL/R`, 8 bones under `CLOTH`) and held clay canopic
offering jar prop (`urn` bone under `SCALES` in `handR`) for the Hybrid Mummy (docs/creature_models/hybrid_mummy.md, Phase 14a).
"""

from __future__ import annotations

import numpy as np

TRIS = 272


def _hip_x(body_p, y0, sx, dy=0.045, fallback=0.21):
    m = (body_p[:, 0] * sx > 0.08) & (np.abs(body_p[:, 1] - y0) <= dy) & (np.abs(body_p[:, 2]) < 0.20)
    return float((body_p[m, 0] * sx).max()) if m.any() else fallback


def wrap_anchors(body_p, J):
    """Exact bone anchors & strip points flush along forearms and outer hips/thighs."""
    hr = J['armR'][3]
    hl = J['armL'][3]
    al_pts = [(hl[0] - 0.08, 1.38, 0.02), (hl[0] - 0.075, 1.29, 0.02), (hl[0] - 0.072, 1.20, 0.01), (hl[0] - 0.070, 1.12, 0.00)]
    ar_pts = [(hr[0] + 0.04, 1.48, 0.24), (hr[0] + 0.04, 1.39, 0.24), (hr[0] + 0.038, 1.30, 0.23), (hr[0] + 0.035, 1.22, 0.22)]
    out = {'wrapArmL': al_pts, 'wrapArmR': ar_pts}
    for s, sx in (('L', 1.0), ('R', -1.0)):
        x0 = (_hip_x(body_p, 0.92, sx) + 0.016) * sx
        x1 = (_hip_x(body_p, 0.80, sx) + 0.016) * sx
        x2 = (_hip_x(body_p, 0.68, sx) + 0.016) * sx
        x3 = (_hip_x(body_p, 0.58, sx) + 0.016) * sx
        # Keep x near outer hip & drape straight down vertically alongside thigh (no diagonal sticking out!)
        x_hang = max(abs(x0), abs(x1)) * sx
        out['wrapHip' + s] = [
            (x0, 0.94, 0.02),
            (x_hang, 0.83, 0.00),
            (max(abs(x_hang), abs(x2)) * sx, 0.72, -0.02),
            (max(abs(x_hang), abs(x3)) * sx, 0.62, -0.03),
        ]
    return out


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


def _urn_prop(center, bone, sides=10):
    """Turned terracotta canopic offering jar (`0.14 m` wide x `0.21 m` tall) centered in `handR` palm, hidden via SCALES."""
    cx, cy, cz = center
    profile = [
        (-0.095, 0.036), (-0.065, 0.056), (-0.020, 0.070),
        (0.030, 0.062), (0.058, 0.038), (0.076, 0.046),
        (0.092, 0.034), (0.112, 0.016),
    ]
    pts = [[cx, cy + profile[0][0], cz]]
    for dy, r in profile:
        for k in range(sides):
            a = 2.0 * np.pi * k / sides
            pts.append([cx + r * np.sin(a), cy + dy, cz + r * np.cos(a)])
    pts.append([cx, cy + 0.122, cz])
    tris = []
    for k in range(sides):
        kn = (k + 1) % sides
        tris.append((0, 1 + kn, 1 + k))
    for i in range(len(profile) - 1):
        r0 = 1 + i * sides
        r1 = r0 + sides
        for k in range(sides):
            kn = (k + 1) % sides
            tris.append((r0 + k, r0 + kn, r1 + kn))
            tris.append((r0 + k, r1 + kn, r1 + k))
    last = 1 + (len(profile) - 1) * sides
    top = len(pts) - 1
    for k in range(sides):
        kn = (k + 1) % sides
        tris.append((last + k, last + kn, top))
    P = np.array(pts, float)
    T = np.array(tris, np.int32)
    v0, v1, v2 = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]
    if float(np.sum(np.einsum('ij,ij->i', v0 - P[0], np.cross(v1 - P[0], v2 - P[0]))) / 6.0) < 0.0:
        T = T[:, [0, 2, 1]]
    return {'points': P, 'tris': T, 'bones': [bone] * len(P), 'blend': [[] for _ in range(len(P))]}


def pieces(J, body_p):
    """Return 4 gravity-hung vertical frayed linen wraps plus the handheld clay offering urn in `handR`."""
    anch = wrap_anchors(body_p, J)
    out = [
        _linen_strip(anch['wrapArmL'], [0.022, 0.024, 0.020, 0.012], 0.005, ['foreArmL', 'wrapArmL0', 'wrapArmL0', 'wrapArmL1']),
        _linen_strip(anch['wrapArmR'], [0.022, 0.024, 0.020, 0.012], 0.005, ['foreArmR', 'wrapArmR0', 'wrapArmR0', 'wrapArmR1']),
    ]
    for s in 'LR':
        out.append(_linen_strip(anch['wrapHip' + s], [0.024, 0.028, 0.022, 0.014], 0.005, ['hips', f'wrapHip{s}0', f'wrapHip{s}0', f'wrapHip{s}1']))
    hr = J['armR'][3]
    out.append(_urn_prop((hr[0], hr[1] + 0.03, hr[2] + 0.01), 'urn'))
    return out
