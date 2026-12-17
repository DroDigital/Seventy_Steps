"""
Tattered ancient royal desert panoply (`extras()`) added to the Nameless City Reptile:
"most of them were gorgeously enrobed in the costliest of fabrics, and lavishly laden with ornaments of gold, jewels, and unknown
shining metals" ("The Nameless City"; docs/creature_models/nameless_city_reptile.md, Phase 14a).

Adds 6 light fluttering fabric banners/wraps (`robeL/R`, `hemB0/1`, `sashL/R` under `CLOTH`) anchored cleanly above the shoulders,
dorsal spine, and upper hip flanks with generous clearance from limbs, plus dull gold & lapis medallion clasps on chest/collar.
"""

from __future__ import annotations

import numpy as np

TRIS = 220


def _strip(pts_list, half_w, thick, bones, bone_weights=None):
    """Build a thin closed ribbon strip along a 3D centerline with horizontal/normal width `half_w`."""
    n = len(pts_list)
    verts, tris, b_single, b_blend = [], [], [], []
    for i in range(n):
        p = np.asarray(pts_list[i], float)
        d = np.asarray(pts_list[min(i + 1, n - 1)], float) - np.asarray(pts_list[max(i - 1, 0)], float)
        dn = np.linalg.norm(d) or 1.0
        d = d / dn
        up = np.array([0.0, 1.0, 0.0]) if abs(d[1]) < 0.85 else np.array([0.0, 0.0, -1.0])
        side_v = np.cross(up, d)
        side_v /= max(float(np.linalg.norm(side_v)), 1e-9)
        nrm = np.cross(d, side_v)
        nrm /= max(float(np.linalg.norm(nrm)), 1e-9)
        hw = half_w[i] if isinstance(half_w, (list, tuple)) else half_w
        # Tattered scalloped notch near distal tip
        ring = [
            p - side_v * hw + nrm * thick,
            p + side_v * hw + nrm * thick,
            p + side_v * hw - nrm * thick,
            p - side_v * hw - nrm * thick,
        ]
        b = bones[i]
        bw = bone_weights[i] if bone_weights else []
        for q in ring:
            verts.append(q)
            b_single.append(b)
            b_blend.append(bw)
    for i in range(n - 1):
        a0, b0 = i * 4, (i + 1) * 4
        for k in range(4):
            kn = (k + 1) % 4
            tris.append((a0 + k, a0 + kn, b0 + kn))
            tris.append((a0 + k, b0 + kn, b0 + k))
    tris.extend([(0, 2, 1), (0, 3, 2)])
    e = (n - 1) * 4
    tris.extend([(e, e + 1, e + 2), (e, e + 2, e + 3)])
    P = np.array(verts, float)
    T = np.array(tris, np.int32)
    return {'points': P, 'tris': T, 'bones': b_single, 'blend': b_blend}


def _medallion(center, radius, depth, bone):
    """Octagonal tarnished gold & lapis medallion clasp."""
    cx, cy, cz = center
    pts = [[cx, cy + depth, cz], [cx, cy - depth, cz]]
    for k in range(8):
        a = 2.0 * np.pi * k / 8.0
        pts.append([cx + radius * np.cos(a), cy, cz + radius * np.sin(a)])
    tris = []
    for k in range(8):
        kn = (k + 1) % 8
        tris.append((0, 2 + k, 2 + kn))
        tris.append((1, 2 + kn, 2 + k))
    P = np.array(pts, float)
    T = np.array(tris, np.int32)
    v0, v1, v2 = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]
    if float(np.sum(np.einsum('ij,ij->i', v0, np.cross(v1, v2))) / 6.0) < 0.0:
        T = T[:, [0, 2, 1]]
    return {'points': P, 'tris': T, 'bones': [bone] * len(P), 'blend': [[] for _ in range(len(P))]}


def pieces(J):
    """Return the tattered cream/plum royal strips + dull gold/lapis collar clasps cleanly outside dorsal scutes."""
    out = []
    # 1. Left & right draped royal shoulder shawls sitting cleanly above the upper flanks (>= 5 cm clearance)
    for s, sx in (('L', 1.0), ('R', -1.0)):
        pts = [
            (0.20 * sx, 0.67, 0.18),
            (0.25 * sx, 0.64, 0.08),
            (0.29 * sx, 0.60, -0.02),
            (0.31 * sx, 0.56, -0.10),
        ]
        out.append(_strip(pts, [0.032, 0.036, 0.032, 0.020], 0.006, ['chest', 'robe' + s, 'robe' + s, 'robe' + s]))
    # 2. Central tattered dorsal royal mantle panel perched cleanly above dorsal ridge (y <= 0.667 -> strip at 0.72..0.61)
    hem_pts = [
        (0.0, 0.72, 0.14),
        (0.0, 0.72, 0.03),
        (0.0, 0.70, -0.08),
        (0.0, 0.66, -0.19),
        (0.0, 0.61, -0.30),
    ]
    out.append(_strip(hem_pts, [0.048, 0.056, 0.050, 0.040, 0.024], 0.006, ['chest', 'hemB0', 'hemB0', 'hemB1', 'hemB1']))
    # 3. Left & right dorsal waist sashes aft of the shawls and high above flanks & hips
    for s, sx in (('L', 1.0), ('R', -1.0)):
        spts = [
            (0.16 * sx, 0.65, -0.02),
            (0.18 * sx, 0.63, -0.10),
            (0.18 * sx, 0.60, -0.18),
            (0.17 * sx, 0.56, -0.25),
        ]
        out.append(_strip(spts, [0.024, 0.028, 0.022, 0.014], 0.006, ['spine', 'sash' + s, 'sash' + s, 'sash' + s]))
    # 4. Ornate dull-gold & lapis dorsal clasp & side collar medallions
    out.append(_medallion((0.0, 0.73, 0.17), 0.040, 0.013, 'chest'))
    out.append(_medallion((0.18, 0.68, 0.21), 0.025, 0.010, 'chest'))
    out.append(_medallion((-0.18, 0.68, 0.21), 0.025, 0.010, 'chest'))
    return out
