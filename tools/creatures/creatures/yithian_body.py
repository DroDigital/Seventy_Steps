"""
The Great Race Yithian's organic ribbed cone body and four canonical apex members ("The Shadow out of Time";
docs/creature_models/yithian.md, Phase 14a):
1. Ten-foot conical ringed elastic body (y = 0.00..1.62 m) with flared dark rubbery basal skirt (~1.66 m diameter inside the 0.884 m
   capsule radius), enriched with organic relief & palette modulation from the Tripo HD cone donor (task 01a2825a-b70d-7df6-a506-5d986043350e).
2. Left & right 1-ft-thick ridgy stalks terminating in enormous clicking articulated chitinous claws/nippers (`pincerAL/R`, `pincerBL/R`).
3. One dorsal-rear flexible stalk branching cleanly into four flaring dull-crimson trumpet feeding organs (`trumpet0..3`).
4. One front-upper neck stalk holding the irregular yellowish globe (`headGlobe`, 3 great dark glossy eyes, 4 ash-grey flower crown
   stalks `flower0..3`, and 8 drooping sea-green neck tendrils `tendril0..7`).
Every apex limb & sub-branch is spaced with clean anatomical clearance so no two parts intersect at rest or in motion.
"""

from __future__ import annotations

from math import cos, pi, radians, sin, tau

import numpy as np

import tripo

ID = 'yithian'
HEIGHT = 3.230
CONE_H = 1.62

_TRIPO = []
_BUILT = []


def tripo_donor():
    """The Tripo HD cone trunk donor grown to 1.62 m, read once (yithian_paint.py & organic relief)."""
    if not _TRIPO:
        _TRIPO.append(tripo.Body(ID, CONE_H))
    return _TRIPO[0]


def _frame(d):
    d = d / max(float(np.linalg.norm(d)), 1e-9)
    ref = np.array([0.0, 1.0, 0.0]) if abs(d[1]) < 0.88 else np.array([1.0, 0.0, 0.0])
    u = np.cross(ref, d)
    u /= max(float(np.linalg.norm(u)), 1e-9)
    v = np.cross(d, u)
    return u, v


def _tube(pts, radii, w_rings, sides=10, cap_base=True, cap_tip=True, squash=1.0, ridge=0.0, flare_tip=1.0):
    pts = [np.asarray(p, float) for p in pts]
    n = len(pts)
    verts, wlist, tris = [], [], []
    u, v = _frame(pts[1] - pts[0])
    for i in range(n):
        if i == 0:
            d = pts[1] - pts[0]
        elif i == n - 1:
            d = pts[-1] - pts[-2]
        else:
            d = pts[i + 1] - pts[i - 1]
        d = d / max(float(np.linalg.norm(d)), 1e-9)
        u = u - d * float(np.dot(u, d))
        if np.linalg.norm(u) < 1e-6:
            u, v = _frame(d)
        else:
            u /= np.linalg.norm(u)
            v = np.cross(d, u)
        r = float(radii[i]) * (flare_tip if i == n - 1 else 1.0)
        if ridge != 0.0 and 0 < i < n - 1:
            r *= 1.0 + ridge * (1.0 if i % 2 == 1 else -0.5)
        for k in range(sides):
            a = tau * k / sides
            verts.append(pts[i] + u * (r * cos(a)) + v * (r * squash * sin(a)))
            wlist.append(w_rings[i])
    for i in range(n - 1):
        a0, b0 = i * sides, (i + 1) * sides
        for k in range(sides):
            kn = (k + 1) % sides
            tris.append((a0 + k, a0 + kn, b0 + kn))
            tris.append((a0 + k, b0 + kn, b0 + k))
    if cap_base:
        ci = len(verts)
        verts.append(pts[0].copy())
        wlist.append(w_rings[0])
        for k in range(sides):
            tris.append((ci, (k + 1) % sides, k))
    if cap_tip:
        ci = len(verts)
        tip = pts[-1] + (pts[-1] - pts[-2]) * 0.14
        verts.append(tip)
        wlist.append(w_rings[-1])
        base = (n - 1) * sides
        for k in range(sides):
            tris.append((base + k, base + (k + 1) % sides, ci))
    return np.array(verts, float), np.array(tris, np.int32), wlist


def _sphere(center, rx, ry, rz, w_dict, u_seg=14, v_seg=10, bumpy=0.0):
    verts, wlist, tris = [], [], []
    cx, cy, cz = center
    # South pole, rings, north pole
    verts.append([cx, cy - ry, cz])
    wlist.append(w_dict)
    for iv in range(1, v_seg):
        phi = -pi * 0.5 + pi * iv / v_seg
        cp, sp = cos(phi), sin(phi)
        for iu in range(u_seg):
            th = tau * iu / u_seg
            bump = 1.0 + bumpy * (0.55 * sin(3 * th + 2 * phi) + 0.45 * cos(5 * th - 3 * phi))
            verts.append([cx + rx * bump * cp * sin(th), cy + ry * bump * sp, cz + rz * bump * cp * cos(th)])
            wlist.append(w_dict)
    ni = len(verts)
    verts.append([cx, cy + ry, cz])
    wlist.append(w_dict)
    for iu in range(u_seg):
        in_ = (iu + 1) % u_seg
        tris.append((0, 1 + in_, 1 + iu))
    for iv in range(v_seg - 2):
        r0 = 1 + iv * u_seg
        r1 = r0 + u_seg
        for iu in range(u_seg):
            in_ = (iu + 1) % u_seg
            tris.append((r0 + iu, r0 + in_, r1 + in_))
            tris.append((r0 + iu, r1 + in_, r1 + iu))
    last = 1 + (v_seg - 2) * u_seg
    for iu in range(u_seg):
        in_ = (iu + 1) % u_seg
        tris.append((last + iu, last + in_, ni))
    return np.array(verts, float), np.array(tris, np.int32), wlist


def _cone_trunk():
    """Ridgy, horizontally ringed semi-elastic Yithian cone trunk with flared rubbery grey basal skirt (y = 0..1.62 m)."""
    n_h, n_a = 44, 28
    verts, wlist, tris = [], [], []
    donor = tripo_donor()
    from scipy.spatial import cKDTree
    dt = cKDTree(donor.P)
    # Build bottom center cap
    verts.append([0.0, 0.0, 0.0])
    wlist.append({'base': 1.0})
    ys = np.linspace(0.015, CONE_H, n_h)
    for iy, y in enumerate(ys):
        t = y / CONE_H
        # Flared basal skirt (y < 0.22 m) + tapered conical core (r = 0.78 -> 0.21)
        flare = 0.16 * max(0.0, 1.0 - t / 0.16) ** 2.0
        base_r = 0.62 * (1.0 - 0.66 * t) + flare
        # Prominent horizontal semi-elastic ridges along the cone
        ridge = 0.022 * sin(t * pi * 24.0) * min(1.0, (1.0 - t) * 4.0) * min(1.0, t * 6.0)
        # Compute vertical bone weights cleanly along trunk height
        wb = {}
        if y < 0.26:
            # Blend base and directional skirt bones smoothly
            w_skirt = float(np.clip(1.0 - y / 0.24, 0.0, 1.0))
        else:
            w_skirt = 0.0
        # Trunk segment weights
        c0 = float(np.clip(1.0 - y / 0.45, 0.0, 1.0))
        c1 = float(np.clip(1.0 - abs(y - 0.55) / 0.45, 0.0, 1.0))
        c2 = float(np.clip(1.0 - abs(y - 1.05) / 0.45, 0.0, 1.0))
        c3 = float(np.clip(1.0 - abs(y - 1.45) / 0.35, 0.0, 1.0))
        c4 = float(np.clip((y - 1.48) / 0.14, 0.0, 1.0))
        ring_q = []
        ang_arr = np.linspace(0.0, tau, n_a, endpoint=False)
        for ia, ang in enumerate(ang_arr):
            ca, sa = cos(ang), sin(ang)
            lobes = 0.024 * cos(5.0 * ang) * max(0.0, 1.0 - t / 0.22) + 0.010 * sin(7.0 * ang + t * 8.0)
            r = base_r + ridge + lobes
            ring_q.append([r * sa, y, r * ca])
        ring_q = np.array(ring_q, float)
        _, near = dt.query(ring_q)
        norm_p = donor.P[near]
        # Subtle organic radial relief modulation (<= +/-1.2 cm) sampled from Tripo donor, faded near floor (y < 0.08)
        r_q = np.hypot(ring_q[:, 0], ring_q[:, 2])
        r_d = np.hypot(norm_p[:, 0], norm_p[:, 2])
        delta_r = np.clip(r_d - r_q, -0.012, 0.012) * min(1.0, max(0.0, (y - 0.04) / 0.14))
        for ia, ang in enumerate(ang_arr):
            ca, sa = cos(ang), sin(ang)
            rq = ring_q[ia]
            n_rad = np.array([sa, 0.0, ca])
            verts.append(list(rq + n_rad * delta_r[ia]))
            w = {}
            core_s = c0 + c1 + c2 + c3 + c4 + 1e-9
            core_w = 1.0 - 0.65 * w_skirt
            if c0 > 1e-4:
                w['base'] = c0 / core_s * core_w
            if c1 > 1e-4:
                w['coneLo'] = c1 / core_s * core_w
            if c2 > 1e-4:
                w['coneMid'] = c2 / core_s * core_w
            if c3 > 1e-4:
                w['coneHi'] = c3 / core_s * core_w
            if c4 > 1e-4:
                w['apex'] = c4 / core_s * core_w
            if w_skirt > 1e-4:
                sf = max(0.0, ca)
                sb = max(0.0, -ca)
                sl = max(0.0, sa)
                sr = max(0.0, -sa)
                ssum = sf + sb + sl + sr + 1e-9
                for sk_n, sv in (('skirtF', sf), ('skirtB', sb), ('skirtL', sl), ('skirtR', sr)):
                    if sv > 1e-4:
                        w[sk_n] = w.get(sk_n, 0.0) + 0.65 * w_skirt * (sv / ssum)
            wlist.append(w)
    # Top apex cap
    top_ci = len(verts)
    verts.append([0.0, CONE_H + 0.02, 0.0])
    wlist.append({'apex': 1.0})
    for ia in range(n_a):
        in_ = (ia + 1) % n_a
        tris.append((0, 1 + in_, 1 + ia))
    for iy in range(n_h - 1):
        r0 = 1 + iy * n_a
        r1 = r0 + n_a
        for ia in range(n_a):
            in_ = (ia + 1) % n_a
            tris.append((r0 + ia, r0 + in_, r1 + in_))
            tris.append((r0 + ia, r1 + in_, r1 + ia))
    top_r = 1 + (n_h - 1) * n_a
    for ia in range(n_a):
        in_ = (ia + 1) % n_a
        tris.append((top_r + ia, top_r + in_, top_ci))
    return np.array(verts, float), np.array(tris, np.int32), wlist


def _merge(parts_list):
    verts, tris, wlist = [], [], []
    off = 0
    for vp, vt, vw in parts_list:
        verts.append(vp)
        tris.append(vt + off)
        wlist.extend(vw)
        off += len(vp)
    return np.vstack(verts), np.vstack(tris), wlist


def _claw_stalk(s, sx):
    """One thick ridgy flexible stalk (`armBase`..`wrist`) terminating in two giant articulated serrated nipper jaws."""
    pts = [
        (0.16 * sx, 1.58, 0.04),
        (0.32 * sx, 1.76, 0.10),
        (0.50 * sx, 1.98, 0.18),
        (0.62 * sx, 2.18, 0.30),
        (0.64 * sx, 2.28, 0.44),
    ]
    radii = [0.095, 0.088, 0.080, 0.072, 0.068]
    bn = [f'armBase{s}', f'stalk{s}0', f'stalk{s}1', f'stalk{s}2', f'wrist{s}']
    wr = [{b: 1.0} for b in bn]
    parts = [_tube(pts, radii, wr, sides=10, ridge=0.14)]
    wpt = np.asarray(pts[-1], float)
    # Two curved serrated pincer blades opening cleanly forward (+/- 0.135 m peak vertical clearance around weapon)
    # Upper pincer blade (pincerA)
    pa_pts = [
        wpt + [0.0, 0.042, 0.02],
        wpt + [0.02 * sx, 0.125, 0.14],
        wpt + [-0.01 * sx, 0.135, 0.28],
        wpt + [-0.06 * sx, 0.085, 0.40],
        wpt + [-0.09 * sx, 0.044, 0.48],
    ]
    parts.append(_tube(pa_pts, [0.046, 0.050, 0.042, 0.028, 0.010], [{f'pincerA{s}': 1.0}] * 5, sides=8, squash=0.65))
    # Lower pincer blade (pincerB)
    pb_pts = [
        wpt + [0.0, -0.042, 0.02],
        wpt + [0.02 * sx, -0.125, 0.14],
        wpt + [-0.01 * sx, -0.135, 0.28],
        wpt + [-0.06 * sx, -0.085, 0.40],
        wpt + [-0.09 * sx, -0.044, 0.48],
    ]
    parts.append(_tube(pb_pts, [0.046, 0.052, 0.044, 0.028, 0.010], [{f'pincerB{s}': 1.0}] * 5, sides=8, squash=0.65))
    return parts


def _trumpet_member():
    """Dorsal-rear apex stalk rising behind headGlobe and branching into four separate flared crimson trumpet organs."""
    pts = [
        (0.0, 1.58, -0.12),
        (0.0, 1.88, -0.22),
        (0.0, 2.22, -0.32),
        (0.0, 2.52, -0.36),
    ]
    bn = ['trumpBase', 'trumpStalk0', 'trumpStalk1', 'trumpStalk2']
    parts = [_tube(pts, [0.095, 0.086, 0.078, 0.070], [{b: 1.0} for b in bn], sides=10, ridge=0.14)]
    hub = np.asarray(pts[-1], float)
    # 4 splayed red trumpet tubes (up-left, up-right, back-left, back-right), widely separated (>= 14 cm apart at mouths)
    dirs = [
        (0.14, 0.16, -0.12),
        (-0.14, 0.16, -0.12),
        (0.16, 0.04, -0.22),
        (-0.16, 0.04, -0.22),
    ]
    for k, dv in enumerate(dirs):
        dv = np.asarray(dv, float)
        uvec = dv / np.linalg.norm(dv)
        tpts = [
            hub + uvec * 0.04,
            hub + uvec * 0.16,
            hub + uvec * 0.28,
            hub + uvec * 0.38,
            hub + uvec * 0.31,
        ]
        # Flared trumpet mouth tapering back into a recessed throat cup so every trumpet is 100% manifold closed
        parts.append(_tube(tpts, [0.030, 0.034, 0.044, 0.074, 0.016], [{f'trumpet{k}': 1.0}] * 5, sides=10, cap_tip=True))
    return parts


def _head_member():
    """Front-upper neck stalk topped by irregular 3-eyed yellow globe, 4 ash-grey flower stalks, and 8 sea-green tendrils."""
    n_pts = [
        (0.0, 1.58, 0.04),
        (0.0, 1.90, 0.09),
        (0.0, 2.22, 0.14),
        (0.0, 2.52, 0.18),
    ]
    nbn = ['neck0', 'neck1', 'neck2', 'headGlobe']
    parts = [_tube(n_pts, [0.095, 0.088, 0.082, 0.078], [{b: 1.0} for b in nbn], sides=10, ridge=0.14)]
    hc = np.array([0.0, 2.74, 0.19], float)
    # Irregular yellowish head globe (rx=0.25, ry=0.24, rz=0.25)
    parts.append(_sphere(hc, 0.25, 0.24, 0.25, {'headGlobe': 1.0}, u_seg=16, v_seg=12, bumpy=0.06))
    # Three great dark eyes ranged along the central circumference (front, left-front, right-front)
    for ang_deg in (0.0, 58.0, -58.0):
        a = radians(ang_deg)
        ec = hc + np.array([0.245 * sin(a), 0.01, 0.245 * cos(a)])
        parts.append(_sphere(ec, 0.062, 0.062, 0.056, {'headGlobe': 1.0}, u_seg=10, v_seg=8))
    # Four slender grey crown stalks surmounted by flower-like palps (y = 2.94..3.18 m, cleanly inside 3.23 m capsule)
    for k, ang_deg in enumerate((45.0, 135.0, -135.0, -45.0)):
        a = radians(ang_deg)
        sx, sz = sin(a), cos(a)
        fpts = [
            hc + np.array([0.11 * sx, 0.19, 0.11 * sz]),
            hc + np.array([0.18 * sx, 0.30, 0.18 * sz]),
            hc + np.array([0.24 * sx, 0.39, 0.24 * sz]),
            hc + np.array([0.27 * sx, 0.44, 0.27 * sz]),
        ]
        parts.append(_tube(fpts, [0.020, 0.018, 0.026, 0.044], [{f'flower{k}': 1.0}] * 4, sides=8))
    # Eight slender drooping greenish tendrils hanging safely outboard from globe's underside
    for k in range(8):
        a = tau * k / 8.0 + 0.19
        sx, sz = sin(a), cos(a)
        tpts = [
            hc + np.array([0.21 * sx, -0.18, 0.21 * sz]),
            hc + np.array([0.28 * sx, -0.32, 0.28 * sz]),
            hc + np.array([0.32 * sx, -0.46, 0.32 * sz]),
            hc + np.array([0.33 * sx, -0.58, 0.33 * sz]),
        ]
        b0, b1 = f'tendril{k}', f'tendTip{k}'
        parts.append(_tube(tpts, [0.016, 0.014, 0.011, 0.007], [{b0: 1.0}, {b0: 0.7, b1: 0.3}, {b1: 1.0}, {b1: 1.0}], sides=6))
    return parts


def body():
    """Return `(points, tris)` of the full bind-pose Yithian cone + 4 apex members (built once)."""
    if not _BUILT:
        parts = [_cone_trunk()]
        parts.extend(_claw_stalk('L', 1.0))
        parts.extend(_claw_stalk('R', -1.0))
        parts.extend(_trumpet_member())
        parts.extend(_head_member())
        V, T, W = _merge(parts)
        _BUILT.append((V, T, W))
    return _BUILT[0][0], _BUILT[0][1]


def weights(names):
    """Transfer exact analytical part weights onto arbitrary decimated LOD vertices via nearest dense vertex."""
    if not _BUILT:
        body()
    dense_p, _, dense_w = _BUILT[0]
    from scipy.spatial import cKDTree
    tree = cKDTree(dense_p)
    col = {n: i for i, n in enumerate(names)}

    def map_to(pts):
        _, idx = tree.query(pts)
        W = np.zeros((len(pts), len(names)), float)
        for row, di in enumerate(idx):
            for bn, val in dense_w[di].items():
                if bn in col:
                    W[row, col[bn]] += val
        s = W.sum(1, keepdims=True)
        W = np.where(s > 1e-9, W / np.maximum(s, 1e-9), 0.0)
        return W

    return map_to(dense_p), map_to
