"""
Tattered ancient royal desert panoply, sculpted brow horns, and held sandstone shard (`extras()`) added to the Nameless City Reptile:
"most of them were gorgeously enrobed in the costliest of fabrics, and lavishly laden with ornaments of gold, jewels, and unknown
shining metals" ("The Nameless City"; docs/creature_models/nameless_city_reptile.md, Phase 14a).

1. Flush surface-contoured royal fabric strips (`robeL/R`, `hemB0/1`, `sashL/R` under `CLOTH`) conforming to the Tripo back/flanks
   (+1.5 cm surface clearance) + tarnished gold & lapis medallion clasps.
2. Curved weathered ivory-bone brow horns emerging cleanly from the towering skull dome (`head`).
3. Jagged weathered desert sandstone block (`shard`) gripped in `handR`, hidden via `SCALES` except during `nameless_shard` windup.
"""

from __future__ import annotations

import numpy as np

TRIS = 320


def _surf_y(body_p, x0, z0, dx=0.055, dz=0.065, fallback=0.66):
    m = (np.abs(body_p[:, 0] - x0) <= dx) & (np.abs(body_p[:, 2] - z0) <= dz) & (body_p[:, 1] > 0.25)
    return float(body_p[m, 1].max()) if m.any() else fallback


def _flank_x(body_p, y0, z0, sx, dy=0.055, dz=0.065, fallback=0.26):
    m = (body_p[:, 0] * sx > 0.08) & (np.abs(body_p[:, 1] - y0) <= dy) & (np.abs(body_p[:, 2] - z0) <= dz)
    return float((body_p[m, 0] * sx).max()) if m.any() else fallback


def cloth_anchors(body_p):
    """Surface-conforming cloth strip centerlines (+1.5 cm off skin so robes drape flush without floating or clipping)."""
    hem = [
        (0.0, _surf_y(body_p, 0.0, 0.18) + 0.016, 0.18),
        (0.0, _surf_y(body_p, 0.0, 0.06) + 0.016, 0.06),
        (0.0, _surf_y(body_p, 0.0, -0.06) + 0.016, -0.06),
        (0.0, _surf_y(body_p, 0.0, -0.18) + 0.016, -0.18),
        (0.0, _surf_y(body_p, 0.0, -0.30) + 0.016, -0.30),
    ]
    out = {'hem': hem}
    for s, sx in (('L', 1.0), ('R', -1.0)):
        y_top = _surf_y(body_p, 0.14 * sx, 0.14) + 0.015
        out['robe' + s] = [
            (0.14 * sx, y_top, 0.16),
            ((_flank_x(body_p, y_top - 0.04, 0.07, sx) + 0.016) * sx, y_top - 0.04, 0.07),
            ((_flank_x(body_p, y_top - 0.11, -0.02, sx) + 0.016) * sx, y_top - 0.11, -0.02),
            ((_flank_x(body_p, y_top - 0.19, -0.10, sx) + 0.016) * sx, y_top - 0.19, -0.10),
        ]
        y_s0 = _surf_y(body_p, 0.11 * sx, -0.04) + 0.015
        out['sash' + s] = [
            (0.11 * sx, y_s0, -0.04),
            ((_flank_x(body_p, y_s0 - 0.03, -0.11, sx) + 0.016) * sx, y_s0 - 0.03, -0.11),
            ((_flank_x(body_p, y_s0 - 0.07, -0.18, sx) + 0.016) * sx, y_s0 - 0.07, -0.18),
            ((_flank_x(body_p, y_s0 - 0.12, -0.25, sx) + 0.016) * sx, y_s0 - 0.12, -0.25),
        ]
    return out


def _strip(pts_list, half_w, thick, bones, arch=0.0, bone_weights=None):
    """Build a thin closed ribbon strip along a 3D centerline with optional saddle arch downward at outer edges."""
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
        drop = np.array([0.0, -arch, 0.0]) if arch > 0 else np.zeros(3)
        ring = [
            p - side_v * hw + nrm * thick + drop,
            p + side_v * hw + nrm * thick + drop,
            p + side_v * hw - nrm * thick + drop,
            p - side_v * hw - nrm * thick + drop,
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


def _horn(pts_list, radii, bone, sides=7):
    """Tapered curved brow horn weighted cleanly to `head`."""
    n = len(pts_list)
    verts, tris = [], []
    for i in range(n):
        p = np.asarray(pts_list[i], float)
        d = np.asarray(pts_list[min(i + 1, n - 1)], float) - np.asarray(pts_list[max(i - 1, 0)], float)
        d = d / max(float(np.linalg.norm(d)), 1e-9)
        ref = np.array([1.0, 0.0, 0.0]) if abs(d[0]) < 0.85 else np.array([0.0, 1.0, 0.0])
        u = np.cross(ref, d)
        u /= max(float(np.linalg.norm(u)), 1e-9)
        v = np.cross(d, u)
        r = float(radii[i])
        for k in range(sides):
            a = 2.0 * np.pi * k / sides
            verts.append(p + u * (r * np.cos(a)) + v * (r * np.sin(a)))
    ci_base = len(verts)
    verts.append(pts_list[0])
    ci_tip = len(verts)
    p_end = np.asarray(pts_list[-1], float)
    d_end = p_end - np.asarray(pts_list[-2], float)
    verts.append(tuple(p_end + d_end * 0.25))
    for i in range(n - 1):
        a0, b0 = i * sides, (i + 1) * sides
        for k in range(sides):
            kn = (k + 1) % sides
            tris.append((a0 + k, a0 + kn, b0 + kn))
            tris.append((a0 + k, b0 + kn, b0 + k))
    for k in range(sides):
        kn = (k + 1) % sides
        tris.append((ci_base, kn, k))
        tris.append(((n - 1) * sides + k, (n - 1) * sides + kn, ci_tip))
    P = np.array(verts, float)
    T = np.array(tris, np.int32)
    v0, v1, v2 = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]
    if float(np.sum(np.einsum('ij,ij->i', v0 - P[0], np.cross(v1 - P[0], v2 - P[0]))) / 6.0) < 0.0:
        T = T[:, [0, 2, 1]]
    return {'points': P, 'tris': T, 'bones': [bone] * len(P), 'blend': [[] for _ in range(len(P))]}


def _shard_prop(center, bone):
    """Jagged desert sandstone block fragment centered inside `handR` palm, revealed by SCALES on `nameless_shard`."""
    cx, cy, cz = center
    raw = [
        (-0.062, -0.018, -0.044), (0.056, -0.022, -0.038),
        (0.068, -0.014, 0.048), (-0.048, -0.020, 0.052),
        (-0.044, 0.046, -0.032), (0.038, 0.054, -0.024),
        (0.052, 0.044, 0.044), (-0.038, 0.058, 0.038),
    ]
    P = np.array([[cx + dx, cy + dy, cz + dz] for dx, dy, dz in raw], float)
    T = np.array([
        (0, 2, 1), (0, 3, 2), (4, 5, 6), (4, 6, 7),
        (0, 1, 5), (0, 5, 4), (2, 3, 7), (2, 7, 6),
        (0, 4, 7), (0, 7, 3), (1, 2, 6), (1, 6, 5),
    ], np.int32)
    return {'points': P, 'tris': T, 'bones': [bone] * len(P), 'blend': [[] for _ in range(len(P))]}


def pieces(J, body_p):
    """Return flush-draped cream/plum royal cloth, sculpted brow horns, collar clasps, and held sandstone shard."""
    anch = cloth_anchors(body_p)
    out = []
    for s in 'LR':
        out.append(_strip(anch['robe' + s], [0.030, 0.034, 0.030, 0.018], 0.006, ['chest', 'robe' + s, 'robe' + s, 'robe' + s], arch=0.010))
    out.append(_strip(anch['hem'], [0.046, 0.052, 0.046, 0.036, 0.022], 0.006, ['chest', 'hemB0', 'hemB0', 'hemB1', 'hemB1'], arch=0.014))
    for s in 'LR':
        out.append(_strip(anch['sash' + s], [0.022, 0.026, 0.020, 0.012], 0.006, ['spine', 'sash' + s, 'sash' + s, 'sash' + s], arch=0.006))

    # Tarnished gold & lapis clasps resting directly atop spine nape & upper shoulders
    hem0 = anch['hem'][0]
    out.append(_medallion((hem0[0], hem0[1] + 0.006, hem0[2] + 0.01), 0.038, 0.011, 'chest'))
    for sx in (1.0, -1.0):
        out.append(_medallion((0.14 * sx, _surf_y(body_p, 0.14 * sx, 0.18) + 0.016, 0.18), 0.024, 0.009, 'chest'))

    # Curved weathered ivory-bone brow horns springing from the towering dome
    brow_y = _surf_y(body_p, 0.0, 0.54, fallback=0.76)
    for sx in (1.0, -1.0):
        hpts = [
            (0.088 * sx, brow_y - 0.04, 0.55),
            (0.112 * sx, brow_y + 0.02, 0.50),
            (0.136 * sx, brow_y + 0.07, 0.44),
            (0.152 * sx, brow_y + 0.10, 0.37),
        ]
        out.append(_horn(hpts, [0.026, 0.021, 0.014, 0.005], 'head'))

    # Handheld sandstone shard prop in handR palm (-x arm)
    hr = J['arm'][4]
    out.append(_shard_prop((-hr[0], hr[1], hr[2] + 0.02), 'shard'))
    return out
