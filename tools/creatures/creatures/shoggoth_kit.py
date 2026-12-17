"""
Shared geometry, surface-snapped skeleton (core mass, inner suction-throat, 3D eye-pustules, gradually extruding
pseudopods), morphs, procedural obsidian/petrol paint, and solver helpers for both Shoggoths (`shoggoth.py`, 2.94 m
standard greater enemy, and `shoggoth_boss.py`, 6.30 m Elder Shoggoth colossus; docs/creature_models/shoggoth.md).
"""

from __future__ import annotations

from math import cos, pi, sin, sqrt
import numpy as np

import tripo
import tripo_paint as tp
from rig import between, euler, qinv, qmul, qnorm, qrot


# --- Smoothstep / Hermite helpers ---

def smooth01(x: float | np.ndarray):
    t = np.clip(x, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


# --- Tripo body loading & unbroken voxel-closed hull ---

def closed_tripo(creature_id: str, height: float, radius_cap: float | None = None,
                 voxel_frac: float = 0.0085, maw_at=(0.0, 0.44, 0.88)):
    """Load Tripo raw body, scale to `height` (capping XZ radius), voxel-close into one unbroken manifold mound
    with grounded skirt and NO permanent rest-pose mouth crater; returns `(P, T, N, (sx, sy), maw_surface)`."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    from mesh_ops import _apply, _drop, _object, normals

    raw = tripo.Body(creature_id, 1.0)
    pts = raw.P.copy()
    pts[:, 1] -= pts[:, 1].min()
    raw_h = float(pts[:, 1].max())
    raw_r = float(np.hypot(pts[:, 0], pts[:, 2]).max())
    sy = height / raw_h
    sx = min(sy, radius_cap / max(raw_r, 1e-6)) if radius_cap else sy
    scaled = np.stack([pts[:, 0] * sx, pts[:, 1] * sy, pts[:, 2] * sx], -1)

    voxel = voxel_frac * height
    obj = _object(scaled, raw.T)
    m = obj.modifiers.new('voxels', 'REMESH')
    m.mode, m.voxel_size = 'VOXEL', voxel
    _apply(obj, m)
    _apply(obj, obj.modifiers.new('tri', 'TRIANGULATE'))
    P = np.array([v.co[:] for v in obj.data.vertices], float)
    T = np.array([p.vertices[:] for p in obj.data.polygons], int)
    _drop(obj)

    edges = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
    label = connected_components(
        coo_matrix((np.ones(len(edges)), (edges[:, 0], edges[:, 1])), shape=(len(P), len(P))),
        directed=False,
    )[1]
    keep = label[T[:, 0]] == np.bincount(label[T[:, 0]]).argmax()
    used, local = np.unique(T[keep], return_inverse=True)
    P, T = P[used], local.reshape(-1, 3)

    P[:, 1] -= P[:, 1].min()
    floor_band = P[:, 1] < voxel * 0.6
    P[floor_band, 1] *= 0.25
    P[:, 1] -= P[:, 1].min()
    cur_h = float(P[:, 1].max())
    if cur_h > height * 0.992:
        P[:, 1] *= (height * 0.992) / cur_h
    N = normals(P, T)

    # Locate front surface anchor where the temporary suction-maw will fold open (hull itself stays unbroken at rest)
    mc = np.array([maw_at[0], maw_at[1] * height, maw_at[2] * (radius_cap or height * 0.5)], float)
    front_pts = P[P[:, 2] > 0.2 * (radius_cap or 1.0)]
    if len(front_pts):
        near_y = front_pts[(np.abs(front_pts[:, 1] - mc[1]) < 0.14 * height) & (np.abs(front_pts[:, 0] - mc[0]) < 0.16 * height)]
        if len(near_y):
            best = near_y[np.argmax(near_y[:, 2])]
            mc[0], mc[1], mc[2] = float(best[0]), float(best[1]), float(best[2])
    return P, T, N, (sx, sy), mc


# --- Analytical skin weights for mass + outer maw lips ---

def mass_and_maw_weights(P: np.ndarray, sk, bone_radii: dict[str, tuple[float, float]], maw_center: np.ndarray, maw_r: float):
    """Compute top-4 normalized skinning weights for Tripo mound vertices over mass + outer maw bones."""
    mass_names = [n for n in bone_radii if n != 'root']
    maw_names = [n for n in ('mawBase', 'mawLipU', 'mawLipD', 'mawLipL', 'mawLipR') if n in sk.names]
    n_verts = len(P)
    all_names = list(sk.names)
    w_full = np.zeros((n_verts, len(all_names)), float)

    for b in mass_names:
        idx = sk.index(b)
        a = np.asarray(sk.head[idx], float)
        c = np.asarray(sk.tail.get(b, a), float)
        ab = c - a
        ab2 = float(ab @ ab)
        if ab2 > 1e-8:
            t = np.clip(((P - a) @ ab) / ab2, 0.0, 1.0)
            closest = a + t[:, None] * ab
        else:
            closest = a[None, :]
        dist = np.linalg.norm(P - closest, axis=1)
        sig, gain = bone_radii[b]
        w_full[:, idx] = gain * np.exp(-0.5 * (dist / sig) ** 2) + 1e-6

    if maw_names:
        dx = P[:, 0] - maw_center[0]
        dy = P[:, 1] - maw_center[1]
        r_xy = np.hypot(dx, dy)
        ang = np.arctan2(dy, dx)
        inside = np.clip(1.0 - (r_xy / (maw_r * 1.15)) ** 2, 0.0, 1.0) * np.clip((P[:, 2] - maw_center[2] * 0.45) / max(0.25 * maw_r, 0.05), 0.0, 1.0)
        inside = inside ** 1.4
        scale_existing = np.maximum(1.0 - 0.85 * inside, 0.15)
        w_full *= scale_existing[:, None]
        lip_share = np.clip(r_xy / max(maw_r, 1e-4), 0.0, 1.0)
        for name in maw_names:
            idx = sk.index(name)
            if name == 'mawBase':
                w_full[:, idx] += inside * (1.0 - 0.7 * lip_share) * 1.5
            elif name == 'mawLipU':
                w_full[:, idx] += inside * lip_share * np.clip(np.sin(ang), 0.0, 1.0) * 1.6
            elif name == 'mawLipD':
                w_full[:, idx] += inside * lip_share * np.clip(-np.sin(ang), 0.0, 1.0) * 1.6
            elif name == 'mawLipL':
                w_full[:, idx] += inside * lip_share * np.clip(np.cos(ang), 0.0, 1.0) * 1.6
            elif name == 'mawLipR':
                w_full[:, idx] += inside * lip_share * np.clip(-np.cos(ang), 0.0, 1.0) * 1.6

    top_idx = np.argsort(-w_full, axis=1)[:, :4]
    top_w = np.take_along_axis(w_full, top_idx, axis=1)
    top_w /= np.maximum(top_w.sum(1, keepdims=True), 1e-9)
    out = np.zeros_like(w_full)
    np.put_along_axis(out, top_idx, top_w, axis=1)
    return out


# --- Fix 4: Closed inner suction-throat (`mawThroat`) hidden at rest ---

def build_maw_throat(mc: np.ndarray, maw_r: float, height: float, sides: int = 8, bone_name: str = 'mawThroat'):
    """Construct closed ribbed organic crimson suction-throat cup strictly behind `mc` inside the torso at rest;
    scales from 0.05 (invisible) to 1.0 when `morph_maw` folds the front skin open."""
    r_front = maw_r * 0.74
    r_mid = maw_r * 0.56
    z_front = float(mc[2]) - 0.025 * height
    z_mid = float(mc[2]) - 0.115 * height
    z_back = float(mc[2]) - 0.215 * height
    cx, cy = float(mc[0]), float(mc[1])
    joint = np.array([cx, cy, float(mc[2]) - 0.095 * height], float)

    pts = [[cx, cy, z_front]]  # 0: front center
    rings = []
    for rz, z in ((r_front, z_front), (r_mid, z_mid)):
        r0 = len(pts)
        for a in range(sides):
            ang = 2.0 * pi * a / sides
            rib = 1.0 + 0.14 * sin(sides * 0.5 * ang)
            pts.append([cx + rz * rib * cos(ang), cy + rz * rib * sin(ang), z])
        rings.append(r0)
    back_c = len(pts)
    pts.append([cx, cy, z_back])

    tris = []
    r0, r1 = rings
    for a in range(sides):
        a1 = (a + 1) % sides
        tris.append((0, r0 + a, r0 + a1))
        tris += [(r0 + a, r1 + a, r1 + a1), (r0 + a, r1 + a1, r0 + a1)]
        tris.append((r1 + a, back_c, r1 + a1))

    pts_arr = np.asarray(pts, float)
    tris_arr = np.asarray(tris, int)
    # Outward normals from cup center
    center = pts_arr.mean(0)
    out_tris = []
    for tri in tris_arr:
        c = pts_arr[tri].mean(0)
        nrm = np.cross(pts_arr[tri[1]] - pts_arr[tri[0]], pts_arr[tri[2]] - pts_arr[tri[0]])
        out_tris.append(tri if nrm @ (c - center) >= 0.0 else tri[::-1])

    piece = {
        'points': pts_arr,
        'tris': np.asarray(out_tris, int),
        'bones': [bone_name] * len(pts_arr),
        'blend': [((bone_name, 1.0),)] * len(pts_arr),
    }
    cap = (bone_name, np.array([cx, cy, z_front]), np.array([cx, cy, z_back]), r_front * 0.85)
    return piece, cap, joint


# --- Fix 2: Rigged 3D bulging/blinking/unforming eye-pustules (`eye0..eyeN`) ---

def snap_eye_specs(P_mound: np.ndarray, N_mound: np.ndarray, raw_spots: np.ndarray, eye_radius: float,
                   height: float, mass_heads: dict[str, np.ndarray]):
    """Snap eye spots onto the remeshed Tripo surface (below `0.86 * height`) with nearest mass parent and
    sub-surface joint so scaling `[0.05..1.40]` smoothly shrinks an eye under the skin or swells it out."""
    valid = P_mound[:, 1] <= 0.86 * height
    P_sub = P_mound[valid]
    N_sub = N_mound[valid]
    specs = []
    mass_names = list(mass_heads.keys())
    mass_pts = np.array([mass_heads[k] for k in mass_names], float)

    for k, (ex, ey, ez, er_scale) in enumerate(raw_spots):
        target = np.array([ex, ey, ez], float)
        idx = int(np.argmin(np.linalg.norm(P_sub - target, axis=1)))
        surf = P_sub[idx].copy()
        n_c = N_sub[idx].copy()
        n_c /= max(float(np.linalg.norm(n_c)), 1e-6)
        t_side = np.cross(np.array([0.0, 1.0, 0.0]), n_c)
        if np.linalg.norm(t_side) < 1e-4:
            t_side = np.array([1.0, 0.0, 0.0])
        else:
            t_side /= np.linalg.norm(t_side)
        t_up = np.cross(n_c, t_side)
        rad = float(eye_radius * er_scale)
        # Anchor joint slightly beneath the skin so `scale = 0.05` sinks the entire dome cleanly below black protoplasm
        joint = surf - n_c * (0.018 * height)
        tail = joint + n_c * (0.032 * height)
        p_idx = int(np.argmin(np.linalg.norm(mass_pts - surf, axis=1)))
        specs.append({
            'name': f'eye{k}',
            'part': 'eyes',
            'parent': mass_names[p_idx],
            'surface': surf,
            'normal': n_c,
            't_side': t_side,
            't_up': t_up,
            'joint': joint,
            'tail': tail,
            'rad': rad,
            'scale_ratio': float(er_scale),
            'phase': (k * 0.6180339887) % 1.0,
        })
    return specs


def build_eye_meshes(eye_specs, height: float, sides: int = 5, rings: int = 2):
    """Build closed spherical/domed 3D eye-pustules aligned with each snapped surface normal."""
    pieces, caps = [], []
    for sp in eye_specs:
        bname = sp['name']
        c = sp['surface']
        n_c = sp['normal']
        u, v = sp['t_side'], sp['t_up']
        rad = sp['rad']
        bulge = rad * 0.72
        base_z = -0.012 * height  # rim slightly inside skin so at full scale it merges flush with the blister dome

        pts = [c + n_c * base_z]  # 0: embedded base center
        ring_starts = []
        r_steps = np.linspace(1.0, 0.56, rings)
        z_steps = np.linspace(base_z * 0.4, bulge * 0.72, rings)
        for rk, zk in zip(r_steps, z_steps):
            rs = len(pts)
            for a in range(sides):
                ang = 2.0 * pi * a / sides
                pts.append(c + rad * rk * (cos(ang) * u + sin(ang) * v) + n_c * zk)
            ring_starts.append(rs)
        apex = len(pts)
        pts.append(c + n_c * bulge)

        tris = []
        r_first = ring_starts[0]
        for a in range(sides):
            a1 = (a + 1) % sides
            tris.append((0, r_first + a1, r_first + a))
        for q in range(len(ring_starts) - 1):
            ra, rb = ring_starts[q], ring_starts[q + 1]
            for a in range(sides):
                a1 = (a + 1) % sides
                tris += [(ra + a, rb + a, rb + a1), (ra + a, rb + a1, ra + a1)]
        r_last = ring_starts[-1]
        for a in range(sides):
            tris.append((r_last + a, apex, r_last + (a + 1) % sides))

        pts_arr = np.asarray(pts, float)
        tris_arr = np.asarray(tris, int)
        center = pts_arr.mean(0)
        out_tris = []
        for tri in tris_arr:
            tc = pts_arr[tri].mean(0)
            nrm = np.cross(pts_arr[tri[1]] - pts_arr[tri[0]], pts_arr[tri[2]] - pts_arr[tri[0]])
            out_tris.append(tri if nrm @ (tc - center) >= 0.0 else tri[::-1])

        pieces.append({
            'points': pts_arr,
            'tris': np.asarray(out_tris, int),
            'bones': [bname] * len(pts_arr),
            'blend': [((bname, 1.0),)] * len(pts_arr),
        })
        caps.append((bname, sp['joint'], sp['tail'], rad * 0.78))
    return pieces, caps


# --- Fix 1: Surface-snapped gradually extruding pseudopods (SCALES, zero 1-frame pop) ---

def _resample(points: np.ndarray, n: int) -> np.ndarray:
    p = np.asarray(points, float)
    seg = np.linalg.norm(np.diff(p, axis=0), axis=1)
    at = np.concatenate([[0.0], np.cumsum(seg)])
    want = np.linspace(0.0, at[-1], n + 1)
    return np.array([np.interp(want, at, p[:, k]) for k in range(3)]).T


def make_pod_spec(part_name: str, parent_bone: str, root: tuple[float, float, float],
                  direction: tuple[float, float, float], length: float, n_bones: int,
                  r0: float, r1: float, droop: float = 0.25, sweep: float = 0.0):
    """Build geometric spec for one articulated protoplasmic pseudopod (root refined later via `snap_pod_specs`)."""
    d = np.asarray(direction, float)
    d /= max(float(np.linalg.norm(d)), 1e-9)
    up = np.array([0.0, 1.0, 0.0])
    side = np.cross(up, d)
    if np.linalg.norm(side) < 1e-4:
        side = np.array([1.0, 0.0, 0.0])
    side /= np.linalg.norm(side)
    perp_up = np.cross(d, side)
    r = np.asarray(root, float)
    ctrl = [
        r,
        r + d * (0.28 * length) + perp_up * (0.10 * droop * length) + side * (0.06 * sweep * length),
        r + d * (0.58 * length) + perp_up * (-0.08 * droop * length) + side * (0.12 * sweep * length),
        r + d * (0.84 * length) + perp_up * (-0.20 * droop * length) + side * (0.05 * sweep * length),
        r + d * length + perp_up * (-0.12 * droop * length),
    ]
    pts = _resample(np.array(ctrl), n_bones)
    bones = [f'{part_name}_{k}' for k in range(n_bones)]
    return {
        'part': part_name,
        'parent': parent_bone,
        'joints': pts,
        'bones': bones,
        'tip_anchor': f'tip{part_name[3:]}',
        'r0': float(r0),
        'r1': float(r1),
        'length': float(length),
        'dir': d,
        'droop': float(droop),
        'sweep': float(sweep),
    }


def snap_pod_specs(P_mound: np.ndarray, N_mound: np.ndarray, pods, height: float):
    """Snap each pseudopod root onto the true closed mound surface + subtle outer offset (`0.008 * height`),
    guaranteeing outward extrusion (`d @ n_c >= 0.55`) so scaling `0.05..1.0` leaves zero hull intersection."""
    out = []
    for sp in pods:
        sp = dict(sp)
        r_hint = sp['joints'][0]
        idx = int(np.argmin(np.linalg.norm(P_mound - r_hint, axis=1)))
        surf = P_mound[idx].copy()
        n_c = N_mound[idx].copy()
        n_c /= max(float(np.linalg.norm(n_c)), 1e-6)
        root = surf + n_c * (0.008 * height)
        d = sp['dir'].copy()
        if float(d @ n_c) < 0.55:
            d = d - (float(d @ n_c) - 0.55) * n_c
            d /= max(float(np.linalg.norm(d)), 1e-6)
        up = np.array([0.0, 1.0, 0.0])
        side = np.cross(up, d)
        if np.linalg.norm(side) < 1e-4:
            side = np.array([1.0, 0.0, 0.0])
        side /= np.linalg.norm(side)
        perp_up = np.cross(d, side)
        L = sp['length']
        droop, sweep = sp.get('droop', 0.2), sp.get('sweep', 0.0)
        ctrl = [
            root,
            root + d * (0.28 * L) + perp_up * (0.10 * droop * L) + side * (0.06 * sweep * L),
            root + d * (0.58 * L) + perp_up * (-0.08 * droop * L) + side * (0.12 * sweep * L),
            root + d * (0.84 * L) + perp_up * (-0.20 * droop * L) + side * (0.05 * sweep * L),
            root + d * L + perp_up * (-0.12 * droop * L),
        ]
        sp['surface'] = surf
        sp['normal'] = n_c
        sp['dir'] = d
        sp['joints'] = _resample(np.array(ctrl), len(sp['bones']))
        out.append(sp)
    return out


def add_maw_eyes_pods_to_skeleton(sk, mc: np.ndarray, height: float, maw_r: float,
                                  eye_specs, pod_specs, core_bones: dict, flank_names=()):
    """Register suction-maw lips, recessed `mawThroat`, snapped 3D `eye*`, and extruded `pod*` chains."""
    all_mass = tuple(core_bones.keys())
    mx, my, mz = float(mc[0]), float(mc[1]), float(mc[2])
    def _in(names):
        return tuple(x for x in names if x in sk.names)

    sk.bone('mawBase', 'core', (mx, my, mz * 0.68), (mx, my, mz), kin=_in(all_mass))
    lip_r = maw_r * 0.56
    lip_tip = maw_r * 0.80
    sk.bone('mawLipU', 'mawBase', (mx, my + lip_r, mz * 0.85), (mx, my + lip_tip, mz * 0.96), kin=_in(('crown', 'chest', 'core')))
    sk.bone('mawLipD', 'mawBase', (mx, my - lip_r, mz * 0.85), (mx, my - lip_tip, mz * 0.96), kin=_in(('belly', 'skirtF')))
    sk.bone('mawLipL', 'mawBase', (mx + lip_r, my, mz * 0.85), (mx + lip_tip, my, mz * 0.96), kin=_in(('flankL', 'skirtL') + tuple(flank_names)))
    sk.bone('mawLipR', 'mawBase', (mx - lip_r, my, mz * 0.85), (mx - lip_tip, my, mz * 0.96), kin=_in(('flankR', 'skirtR') + tuple(flank_names)))
    sk.bone('mawThroat', 'mawBase', (mx, my, mz - 0.095 * height), (mx, my, mz - 0.025 * height),
            kin=_in(all_mass + ('mawLipU', 'mawLipD', 'mawLipL', 'mawLipR')))

    for sp in eye_specs:
        sk.bone(sp['name'], sp['parent'], sp['joint'], sp['tail'], kin=_in(all_mass + ('mawBase',)))

    for p in pod_specs:
        parent = p['parent']
        kin = tuple(x for x in all_mass if x in sk.names and x != parent)
        j = p['joints']
        for k, bname in enumerate(p['bones']):
            sk.bone(bname, parent, j[k], j[k + 1], kin=kin if k == 0 else ())
            parent = bname


def pod_radius(spec, t: float) -> float:
    """Organic bumpy taper with subtle suction/bulbous tip swelling."""
    base = spec['r0'] + (spec['r1'] - spec['r0']) * (t ** 0.78)
    knob = 1.0 + 0.14 * sin(t * pi * (len(spec['bones']) + 0.5))
    tip_bulb = 0.35 * spec['r1'] * np.exp(-((t - 0.90) / 0.08) ** 2)
    return float(base * knob + tip_bulb)


def build_pod_meshes(pods, sides: int = 5):
    """Construct closed organic pseudopod meshes with base cap and ring 0 weighted 100% to `bones[0]`
    so scaling `ext = 0.05..1.0` shrinks the entire pod smoothly onto its root without leaving wide roots behind."""
    pieces, caps = [], []
    for sp in pods:
        j = sp['joints']
        n = len(sp['bones'])
        bones = sp['bones']
        rings = [k / n for k in range(n + 1)]
        seg_t = np.linspace(0.0, 1.0, len(j))
        pts, owner, blend = [], [], []
        base_c = len(pts)
        # Base cap sits right at j[0] (joint of bones[0]) so uniform scaling shrinks cleanly into root
        pts.append(j[0].copy())
        owner.append(bones[0])
        blend.append(((bones[0], 1.0),))

        ring_start = len(pts)
        for q, t in enumerate(rings):
            k = min(q, n - 1)
            c = np.array([np.interp(t, seg_t, j[:, a]) for a in range(3)])
            d = j[min(k + 1, n)] - j[max(k - (1 if q == n else 0), 0)]
            d = d / max(float(np.linalg.norm(d)), 1e-9)
            u = np.cross(d, [0.0, 1.0, 0.0])
            if np.linalg.norm(u) < 0.2:
                u = np.cross(d, [1.0, 0.0, 0.0])
            u /= np.linalg.norm(u)
            v = np.cross(d, u)
            r = pod_radius(sp, t)
            for a in range(sides):
                ang = 2.0 * pi * a / sides + 0.25 * q
                wobble = 1.0 + 0.08 * sin(ang * 2.0 + q * 1.7)
                pts.append(c + r * wobble * (cos(ang) * u + sin(ang) * v))
                owner.append(bones[k])
                if q == 0:
                    blend.append(((bones[0], 1.0),))
                elif q < n:
                    blend.append(((bones[q - 1], 0.5), (bones[q], 0.5)))
                else:
                    blend.append(((bones[-1], 1.0),))
        tip_idx = len(pts)
        d_tip = (j[-1] - j[-2]) / max(float(np.linalg.norm(j[-1] - j[-2])), 1e-9)
        pts.append(j[-1] + d_tip * sp['r1'] * 0.45)
        owner.append(bones[-1])
        blend.append(((bones[-1], 1.0),))

        tris = []
        for a in range(sides):
            a1 = (a + 1) % sides
            tris.append((base_c, ring_start + a1, ring_start + a))
        for q in range(len(rings) - 1):
            r0 = ring_start + q * sides
            r1 = ring_start + (q + 1) * sides
            for a in range(sides):
                a1 = (a + 1) % sides
                tris += [(r0 + a, r1 + a, r1 + a1), (r0 + a, r1 + a1, r0 + a1)]
        last = ring_start + (len(rings) - 1) * sides
        for a in range(sides):
            tris.append((last + a, tip_idx, last + (a + 1) % sides))

        pts_arr = np.asarray(pts, float)
        tris_arr = np.asarray(tris, int)
        out_tris = []
        for tri in tris_arr:
            c = pts_arr[tri].mean(0)
            near = j[np.argmin(np.linalg.norm(j - c, axis=1))]
            nrm = np.cross(pts_arr[tri[1]] - pts_arr[tri[0]], pts_arr[tri[2]] - pts_arr[tri[0]])
            out_tris.append(tri if nrm @ (c - near) >= 0.0 else tri[::-1])
        pieces.append({'points': pts_arr, 'tris': np.asarray(out_tris, int), 'bones': owner, 'blend': blend})

        for k, bname in enumerate(bones):
            r_mid = pod_radius(sp, (k + 0.5) / n)
            caps.append((bname, j[k], j[k + 1], r_mid))
    return pieces, caps


# --- Fix 3: Smooth round Gaussian pustules & dramatic horizontal `train` morphs + shared point evaluator ---

def make_morphs(height: float, maw_center: np.ndarray, maw_r: float, pods, eye_specs,
                extra_bones=(), extra_train: bool = False):
    """Return `(MORPHS, eval_mass_point)` starting with `'quiver'` (`SKIN_QUIVER` auto-enabled); excludes
    pods, eyes, and `mawThroat` so those rig parts stay cleanly articulated while riding mass displacement."""
    excluded = {b for sp in pods for b in sp['bones']} | {sp['name'] for sp in eye_specs} | {'mawThroat'} | set(extra_bones)
    eye_centers = np.array([sp['surface'] for sp in eye_specs], float) if eye_specs else np.zeros((0, 3), float)
    eye_sigma2 = (0.135 * height) ** 2

    def _mass_only(bones, w):
        on_ex = np.isin(bones, list(excluded))
        ex_w = (w * on_ex).sum(1)
        return np.clip(w.sum(1) - ex_w, 0.0, 1.0)

    def _disp_quiver(p, n):
        ang = np.arctan2(p[:, 0], p[:, 2])
        wave = np.sin(7.0 * ang + (7.5 / height) * p[:, 1]) * (0.65 + 0.35 * np.cos(11.0 * p[:, 1] / height - 3.0 * ang))
        return n * (0.026 * height * wave)[:, None]

    def _disp_quiver2(p, n):
        ang = np.arctan2(p[:, 0], p[:, 2])
        wave = np.cos(7.0 * ang + (7.5 / height) * p[:, 1]) * (0.65 + 0.35 * np.sin(11.0 * p[:, 1] / height - 3.0 * ang))
        return n * (0.026 * height * wave)[:, None]

    def _disp_pustules(p, n):
        # Smooth radial Gaussian domes right under each snapped eye-pustule (no coarse faceted sine spikes)
        if not len(eye_centers):
            return np.zeros_like(p)
        d2 = ((p[:, None, :] - eye_centers[None, :, :]) ** 2).sum(2)
        blister = np.exp(-0.5 * d2 / eye_sigma2).max(1)
        above = np.clip((p[:, 1] - 0.10 * height) / (0.18 * height), 0.0, 1.0)
        return n * (0.038 * height * blister * above)[:, None]

    def _disp_maw(p, n):
        d_xy = np.stack([p[:, 0] - maw_center[0], p[:, 1] - maw_center[1]], 1)
        r = np.linalg.norm(d_xy, axis=1)
        u_xy = d_xy / np.maximum(r[:, None], 1e-6)
        in_z = np.clip((p[:, 2] - maw_center[2] * 0.25) / max(0.35 * maw_r, 0.05), 0.0, 1.0)
        core_hole = np.clip(1.0 - r / (maw_r * 0.78), 0.0, 1.0) * in_z
        lip_ring = np.exp(-((r - maw_r * 0.88) / (0.42 * maw_r)) ** 2) * in_z
        out = np.zeros_like(p)
        out[:, :2] = u_xy * (0.36 * maw_r * lip_ring[:, None])
        out[:, 2] = -0.34 * height * (core_hole ** 1.35) + 0.065 * height * lip_ring
        return out

    def _disp_rear(p, n):
        t = np.clip((p[:, 1] - 0.18 * height) / (0.82 * height), 0.0, 1.0)
        out = np.zeros_like(p)
        out[:, 0] = -0.14 * p[:, 0] * t
        out[:, 2] = -0.10 * p[:, 2] * t + 0.06 * height * (t ** 2)
        out[:, 1] = 0.24 * height * (t ** 1.6)
        return out

    def _disp_spread(p, n):
        t = np.clip(p[:, 1] / height, 0.0, 1.0)
        out = np.zeros_like(p)
        out[:, 0] = 0.42 * p[:, 0] * (0.35 + 0.65 * t)
        out[:, 2] = 0.42 * p[:, 2] * (0.35 + 0.65 * t)
        out[:, 1] = -0.62 * p[:, 1] * (0.3 + 0.7 * t)
        return out

    def _disp_train(p, n):
        # Dramatic horizontal barreling plastic "subway train" column (~9.5 m nose-to-tail, compressed flanks & roof)
        t = np.clip(p[:, 1] / height, 0.0, 1.0)
        arc = np.sin(pi * np.clip(t * 1.08, 0.0, 1.0))
        out = np.zeros_like(p)
        out[:, 0] = -0.26 * p[:, 0] * (0.25 + 0.75 * t)
        out[:, 1] = -0.28 * p[:, 1] * (t ** 1.1) + 0.05 * height * np.sin(pi * t)
        out[:, 2] = 0.62 * p[:, 2] * (0.30 + 0.70 * arc) + 0.24 * height * np.sin(pi * t)
        return out

    def _wrap(fn):
        return lambda p, n, bones, w: fn(p, n) * _mass_only(bones, w)[:, None]

    morphs = {
        'quiver': _wrap(_disp_quiver),
        'quiver2': _wrap(_disp_quiver2),
        'pustules': _wrap(_disp_pustules),
        'maw': _wrap(_disp_maw),
        'rear': _wrap(_disp_rear),
    }
    disp_fns = [
        ('quiver', _disp_quiver),
        ('quiver2', _disp_quiver2),
        ('pustules', _disp_pustules),
        ('maw', _disp_maw),
        ('rear', _disp_rear),
    ]
    if extra_train:
        morphs['train'] = _wrap(_disp_train)
        disp_fns.append(('train', _disp_train))
    morphs['spread'] = _wrap(_disp_spread)
    disp_fns.append(('spread', _disp_spread))

    def eval_mass_point(pt: np.ndarray, nrm: np.ndarray, ch) -> np.ndarray:
        """Evaluate exact summed rest-pose displacement from active morph weights on one anchor point `(3,)`."""
        P1 = pt.reshape(1, 3)
        N1 = nrm.reshape(1, 3)
        acc = np.zeros(3, float)
        for mname, dfn in disp_fns:
            w = float(np.asarray(ch.get(f'morph_{mname}', 0.0)).ravel()[0])
            if abs(w) > 1e-5:
                acc += w * dfn(P1, N1)[0]
        return acc

    return morphs, eval_mass_point


# --- Obsidian-petrol mass, dark crimson suction-throat, wet pods, and radial 3D eye domes ---

def paint_shoggoth(surf, kit, raw_body, xz_scale: float, y_scale: float,
                   pod_bone_indices: set[int], eye_specs, eye_bone_map: dict[int, int], throat_bone_idx: int):
    """Paint unbroken obsidian-petrol iridescent mass (ZERO resting mouth blotches or flat painted eyes),
    wet obsidian-petrol pseudopods, dark crimson-plum folded `mawThroat`, and 3D radial sickly green-yellow
    eye-pustules on `eye<k>` meshes only."""
    m, p, n = surf.mask, surf.pos, surf.nrm
    bone_m = surf.bone[m]
    on_pod_m = np.isin(bone_m, list(pod_bone_indices))
    on_throat_m = (bone_m == throat_bone_idx)
    on_eye_m = np.isin(bone_m, list(eye_bone_map.keys()))
    on_mass_m = ~(on_pod_m | on_throat_m | on_eye_m)

    col = np.zeros(p.shape, float)
    raw_q = np.stack([p[m, 0] / xz_scale, p[m, 1] / y_scale, p[m, 2] / xz_scale], -1)
    tri_rgb = raw_body.colour(raw_q)
    lum = tp.luma(tri_rgb)

    tex_var = np.clip((lum - 0.06) / 0.14, 0.0, 1.0)
    fold = kit.noise(3.4, seed=11)
    micro = kit.noise(9.5, seed=29)
    rim = np.clip(1.0 - np.abs(n[m, 2]), 0.0, 1.0) * 0.65 + np.clip(n[m, 1], 0.0, 1.0) * 0.35
    irid_mix = 0.5 + 0.5 * np.sin(p[m, 0] * 2.8 + p[m, 1] * 2.1 + fold[m] * 3.5)

    dark_tar = np.array([0.055, 0.062, 0.068])
    oil_crest = np.array([0.155, 0.175, 0.180])
    petrol_sheen = np.array([0.085, 0.205, 0.180])
    slate_oil = np.array([0.105, 0.130, 0.168])
    sheen_col = petrol_sheen * irid_mix[:, None] + slate_oil * (1.0 - irid_mix)[:, None]

    base_col = dark_tar + (oil_crest - dark_tar) * (0.45 * tex_var + 0.35 * micro[m] + 0.20 * surf.ao[m])[:, None]
    base_col = base_col + (sheen_col - base_col) * (0.34 * (rim ** 1.2) + 0.16 * tex_var)[:, None]

    ridge = tp.ramp(0.32, 0.85, np.where(on_pod_m, micro[m], tex_var * 0.68 + micro[m] * 0.32))
    up_glint = np.clip(n[m, 1], 0.0, 1.0) ** 1.8
    base_col = base_col + np.array([0.28, 0.32, 0.31]) * (ridge * up_glint)[:, None]

    if on_pod_m.any():
        pod_col = dark_tar * 1.15 + sheen_col * (0.30 + 0.35 * micro[m, None])
        pod_col += np.array([0.26, 0.30, 0.29]) * (ridge * up_glint)[:, None]
        base_col[on_pod_m] = pod_col[on_pod_m]

    if on_throat_m.any():
        throat_col = np.array([0.20, 0.055, 0.078]) * (0.60 + 0.55 * fold[m])[:, None]
        throat_col += np.array([0.10, 0.04, 0.05]) * (micro[m] * 0.6)[:, None]
        base_col[on_throat_m] = throat_col[on_throat_m]

    # Ambient occlusion on mass/pods/throat (leave 3D eyes painted directly below)
    base_col[on_mass_m | on_pod_m] *= (0.74 + 0.30 * surf.ao[m])[on_mass_m | on_pod_m, None]
    col[m] = base_col
    glow = np.zeros(m.shape, float)

    # Paint each 3D eye-pustule directly in its snapped tangent plane: dark eyelid rim -> sickly green iris -> slit pupil
    pm = p[m]
    eye_col = np.array([0.56, 0.78, 0.36])
    rim_col = np.array([0.032, 0.042, 0.036])
    pupil_col = np.array([0.035, 0.048, 0.035])
    if on_eye_m.any():
        cur_m = col[m]
        g_m = glow[m]
        for b_idx, sp_idx in eye_bone_map.items():
            sel = (bone_m == b_idx)
            if not sel.any():
                continue
            sp = eye_specs[sp_idx]
            rad = sp['rad']
            dv = pm[sel] - sp['surface']
            u_s = dv @ sp['t_side']
            u_v = dv @ sp['t_up']
            r_t = np.hypot(u_s, u_v)
            u_n = dv @ sp['normal']
            # Embedded outer base ring -> dark socket rim; outward bulge -> iris + vertical slit pupil
            rim_band = (r_t > rad * 0.78) | (u_n < rad * 0.08)
            if sp['scale_ratio'] >= 1.0:
                pupil = (~rim_band) & (np.abs(u_s) < rad * 0.17) & (np.abs(u_v) < rad * 0.50)
            else:
                pupil = (~rim_band) & (r_t < rad * 0.25)
            iris = (~rim_band) & (~pupil)
            u_eye = tp.ramp(rad, 0.0, r_t)
            c_sel = cur_m[sel]
            g_sel = g_m[sel]
            c_sel[rim_band] = rim_col
            c_sel[iris] = eye_col * (0.72 + 0.28 * u_eye[iris])[:, None]
            c_sel[pupil] = pupil_col
            g_sel[rim_band] = 0.0
            g_sel[pupil] = 0.0
            g_sel[iris] = 0.40 * (0.55 + 0.45 * u_eye[iris])
            cur_m[sel] = c_sel
            g_m[sel] = g_sel
        col[m] = cur_m
        glow[m] = g_m

    return np.clip(col, 0.0, 1.0) * m[..., None], np.clip(glow, 0.0, 0.46) * m


# --- Exact deformed-surface tracker + gradual pod telescoping/arching & solver ---

def _ortho_basis(n: np.ndarray):
    n_c = n / max(float(np.linalg.norm(n)), 1e-6)
    t_s = np.cross(np.array([0.0, 1.0, 0.0]), n_c)
    if np.linalg.norm(t_s) < 1e-4:
        t_s = np.array([1.0, 0.0, 0.0])
    else:
        t_s /= np.linalg.norm(t_s)
    t_u = np.cross(n_c, t_s)
    return t_s, t_u, n_c


def make_surface_tracker(sk, bone_radii: dict, maw_center: np.ndarray, maw_r: float, height: float,
                         specs: list[dict], eval_morph_pt):
    """Precompute top-4 analytical mass+maw skin weights for surface triads (`p0, p0+t_s, p0+t_u`) at every
    `spec['surface']` so `solve_shoggoth` tracks multi-bone dual-quaternion + morph surface frames to < 1 mm."""
    step = 0.03 * height
    pts, nrms = [], []
    for sp in specs:
        p0 = np.asarray(sp['surface'], float)
        t_s, t_u, n_c = _ortho_basis(np.asarray(sp['normal'], float))
        pts.extend([p0, p0 + t_s * step, p0 + t_u * step])
        nrms.extend([n_c, n_c, n_c])
    pts_arr = np.asarray(pts, float)
    nrms_arr = np.asarray(nrms, float)
    w_all = mass_and_maw_weights(pts_arr, sk, bone_radii, maw_center, maw_r)
    top_idx = np.argsort(-w_all, axis=1)[:, :4]
    top_w = np.take_along_axis(w_all, top_idx, axis=1)
    top_w /= np.maximum(top_w.sum(1, keepdims=True), 1e-9)

    def eval_frames(ch, wq: np.ndarray, wp: np.ndarray):
        q_b = np.asarray(wq, float)
        t_b = np.asarray(wp, float) - np.array([qrot(q_b[i], sk.head[i]) for i in range(len(q_b))])
        d_b = 0.5 * np.array([qmul(np.append(t_b[i], 0.0), q_b[i]) for i in range(len(q_b))])
        out = []
        for idx_s in range(len(specs)):
            res = []
            for k in range(3):
                vi = idx_s * 3 + k
                x = pts_arr[vi] + eval_morph_pt(pts_arr[vi], nrms_arr[vi], ch)
                bi, bw = top_idx[vi], top_w[vi]
                qi, di = q_b[bi], d_b[bi]
                sign = np.where((qi @ qi[0]) < 0.0, -1.0, 1.0)
                w = bw * sign
                r = w @ qi
                dd = w @ di
                norm = max(float(np.linalg.norm(r)), 1e-12)
                r, dd = r / norm, dd / norm
                u, s = r[:3], r[3]
                turned = x + 2.0 * np.cross(u, np.cross(u, x) + s * x)
                res.append(turned + 2.0 * (s * dd[:3] - dd[3] * u + np.cross(u, dd[:3])))
            p0_w, pu_w, pv_w = res
            nw = np.cross(pu_w - p0_w, pv_w - p0_w)
            n_len = max(float(np.linalg.norm(nw)), 1e-9)
            out.append((p0_w, nw / n_len))
        return out

    return eval_frames


def aim_pod_pose(sk, wq_parent, wp_parent, spec, target_body: np.ndarray, ext: float,
                 height: float, surf_world: tuple[np.ndarray, np.ndarray] | None = None,
                 bow_up: float = 0.22, bow_out: float = 0.18, root_disp: np.ndarray | None = None):
    """Smoothly extrude & articulate a pseudopod from compact bud (`ext = 0.05`) along its exact deformed
    surface normal `n_world` to full arched strike pose (`ext = 1.0`), ensuring exact child joint alignment."""
    bones = spec['bones']
    n = len(bones)
    rest = spec['joints']
    h_idx = sk.index(spec['parent'])
    hq, hp = wq_parent[h_idx], wp_parent[h_idx]
    if surf_world is not None:
        p0_w, n_w = surf_world
        c_w = wp_parent[sk.index('core')]
        rad_out = p0_w - np.array([c_w[0], c_w[1] * 0.78, c_w[2]], float)
        rad_out[1] = max(rad_out[1], 0.0)
        rad_n = float(np.linalg.norm(rad_out))
        rad_out = (rad_out / rad_n) if rad_n > 1e-4 else np.array([np.sign(p0_w[0]) or 1.0, 0.2, 0.0])
        bud_n = 0.25 * n_w + 0.75 * rad_out
        bud_n[1] = max(bud_n[1], -0.05)
        bud_n /= max(float(np.linalg.norm(bud_n)), 1e-6)
        n_w = bud_n
        root_world = p0_w + n_w * (0.008 * height)
        disp = qrot(qinv(hq), root_world - hp) - (rest[0] - sk.head[h_idx])
    else:
        disp = np.zeros(3, float) if root_disp is None else np.asarray(root_disp, float)
        root_world = hp + qrot(hq, (rest[0] + disp) - sk.head[h_idx])
        n_w = qrot(hq, spec.get('normal', spec['dir']))

    span = target_body - root_world
    dist = max(float(np.linalg.norm(span)), 1e-4)
    fwd = span / dist
    mid_xz = np.array([root_world[0] + 0.5 * span[0], 0.0, root_world[2] + 0.5 * span[2]], float)
    rad = mid_xz - fwd * float(mid_xz @ fwd)
    rad_n = float(np.linalg.norm(rad))
    rad = (rad / rad_n) if rad_n > 1e-4 else np.array([np.sign(root_world[0]) or 1.0, 0.0, 0.0])
    up = np.array([0.0, 1.0, 0.0])
    perp_up = up - fwd * float(up @ fwd)
    pu_n = float(np.linalg.norm(perp_up))
    perp_up = (perp_up / pu_n) if pu_n > 1e-4 else np.array([0.0, 1.0, 0.0])

    aim_w = float(smooth01((ext - 0.14) / 0.56))
    ext_clamped = max(float(ext), 0.04)

    pts = [root_world]
    cum_len = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(rest, axis=0), axis=1))])
    for k in range(1, n + 1):
        t = k / n
        arc = sin(pi * t)
        bud_vec_world = n_w * cum_len[k]
        full_vec_world = span * t + perp_up * (bow_up * dist * arc) + rad * (abs(bow_out) * dist * arc)
        blended = ((1.0 - aim_w) * bud_vec_world + aim_w * full_vec_world) * ext_clamped
        pts.append(root_world + blended)
    pts = np.asarray(pts, float)

    rot_out, pos_out = {}, {}
    if np.abs(disp).max() > 1e-6:
        pos_out[bones[0]] = disp
    parent_q = hq
    for k, bname in enumerate(bones):
        rest_d = rest[k + 1] - rest[k]
        rest_len = max(float(np.linalg.norm(rest_d)), 1e-6)
        cur_d = pts[k + 1] - pts[k]
        cur_len = max(float(np.linalg.norm(cur_d)), 1e-6)
        q_world = qmul(between(qrot(parent_q, rest_d / rest_len), cur_d / cur_len), parent_q)
        rot_out[bname] = qmul(qinv(parent_q), q_world)
        if k + 1 < n:
            scale_ex = cur_len / rest_len - 1.0
            if abs(scale_ex) > 1e-4:
                pos_out[bones[k + 1]] = rest_d * scale_ex
        parent_q = q_world
    return rot_out, pos_out


def apply_swells(pods, eyes, default_eye: float = 0.72, eye_fn=None, pod_default: float = 0.05):
    """Clip layer populating `scale_*` channels for `SCALES` (gradual pseudopods, pulsing/blinking 3D eyes,
    and inner `mawThroat` expanding strictly as `morph_maw` opens)."""
    def layer(f, ch):
        maw_w = float(np.clip(np.asarray(ch.get('morph_maw', 0.0)).ravel()[0], 0.0, 1.0))
        throat_s = 0.05 + 0.95 * float(smooth01((maw_w - 0.05) / 0.75))
        ch['scale_mawThroat'] = np.full(3, throat_s)

        for sp in pods:
            ext = float(np.clip(np.asarray(ch.get(f"{sp['part']}_ext", pod_default)).ravel()[0], 0.04, 1.6))
            s_vec = np.full(3, ext)
            for b in sp['bones']:
                ch[f'scale_{b}'] = s_vec

        for k, esp in enumerate(eyes):
            es = float(eye_fn(k, esp, f, ch)) if eye_fn is not None else default_eye
            es = float(np.clip(es, 0.04, 1.55))
            ch[f"scale_{esp['name']}"] = np.full(3, es)

    return layer


def solve_shoggoth(sk, ch, pods, eyes, eval_morph_pt, rest_mc: np.ndarray, height: float,
                   bone_radii: dict, maw_r: float, n_maw=(0.0, 0.0, 1.0), cache: dict | None = None):
    """Solve Shoggoth channels: Euler mass/maw turns, exact deformed-surface attachment for `eye*`, `pod*`,
    and `mawThroat`, plus smooth scaled pod extrusion toward `<pod>_aim` targets."""
    rot, pos = {}, {}
    for name in sk.names:
        if name in ch:
            rot[name] = euler(*ch.v(name))
        if name + '_at' in ch:
            pos[name] = ch.v(name + '_at')

    wq, wp = sk.world(rot, pos)
    maw_spec = [{'surface': rest_mc, 'normal': np.asarray(n_maw, float)}]
    all_specs = list(eyes) + list(pods) + maw_spec
    if cache is not None:
        if 'tracker' not in cache:
            cache['tracker'] = make_surface_tracker(sk, bone_radii, rest_mc, maw_r, height, all_specs, eval_morph_pt)
        frames = cache['tracker'](ch, wq, wp)
    else:
        frames = make_surface_tracker(sk, bone_radii, rest_mc, maw_r, height, all_specs, eval_morph_pt)(ch, wq, wp)

    ne = len(eyes)
    np_ = len(pods)
    eye_frames = frames[:ne]
    pod_frames = frames[ne:ne + np_]
    p_maw_w, n_maw_w = frames[-1]

    # Place `mawThroat` inside the exact deformed suction-maw wall (forward +0.08*H when open so crimson ribs show cleanly)
    mb_i = sk.index('mawBase')
    maw_w = float(np.clip(np.asarray(ch.get('morph_maw', 0.0)).ravel()[0], 0.0, 1.0))
    throat_target_w = p_maw_w - n_maw_w * (0.095 * height * (1.0 - 0.55 * maw_w))
    pos['mawThroat'] = qrot(qinv(wq[mb_i]), throat_target_w - wp[mb_i]) - (sk.head[sk.index('mawThroat')] - sk.head[mb_i])

    # Place every 3D eye-pustule onto the exact multi-bone-skinned + morphed surface
    for esp, (p_w, n_w) in zip(eyes, eye_frames):
        pi_ = sk.index(esp['parent'])
        ei = sk.index(esp['name'])
        joint_target_w = p_w - n_w * (0.018 * height)
        pos[esp['name']] = qrot(qinv(wq[pi_]), joint_target_w - wp[pi_]) - (sk.head[ei] - sk.head[pi_])
        rot[esp['name']] = qmul(qinv(wq[pi_]), between(np.asarray(esp['normal'], float), n_w))

    # Extrude pods along exact deformed outward normal -> arched strike aim
    for sp, sf in zip(pods, pod_frames):
        pname = sp['part']
        ext = float(np.clip(np.asarray(ch.get(f'{pname}_ext', 0.05)).ravel()[0], 0.04, 1.6))
        target = ch.v(f'{pname}_aim') if f'{pname}_aim' in ch else sp['joints'][-1]
        bow_u = float(ch.get(f'{pname}_bow', (0.22, 0.16))[0])
        bow_s = float(ch.get(f'{pname}_bow', (0.22, 0.16))[1])
        pr, pp = aim_pod_pose(sk, wq, wp, sp, target, ext, height, surf_world=sf, bow_up=bow_u, bow_out=bow_s)
        rot.update(pr)
        pos.update(pp)

    return rot, pos, []
