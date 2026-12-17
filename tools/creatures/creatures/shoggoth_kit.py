"""
Shared geometry, skeleton/pseudopod rigging, morphs, procedural painting, and motion helpers for both Shoggoths
(`shoggoth.py`, 2.94 m standard greater enemy, and `shoggoth_boss.py`, 6.30 m Elder Shoggoth colossus;
docs/creature_models/shoggoth.md, Phase 13b).
"""

from __future__ import annotations

from math import cos, pi, sin
import numpy as np

import tripo
import tripo_paint as tp
from rig import between, euler, qinv, qmul, qnorm, qrot


# --- Tripo body loading & voxel-closed hull ---

def closed_tripo(creature_id: str, height: float, radius_cap: float | None = None,
                 voxel_frac: float = 0.0085, maw_at=(0.0, 0.44, 0.92), maw_r: float = 0.24):
    """Load Tripo raw body, turn via tripo_body (--ahead x), voxel-close into one solid manifold mound
    scaled to `height` with flat grounded base and a subtle front suction-maw dimple."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    from mesh_ops import _apply, _drop, _object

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
    # Ground skirt base cleanly on y=0 and ensure top stays slightly under capsule height
    floor_band = P[:, 1] < voxel * 0.6
    P[floor_band, 1] *= 0.25
    P[:, 1] -= P[:, 1].min()
    cur_h = float(P[:, 1].max())
    if cur_h > height * 0.992:
        P[:, 1] *= (height * 0.992) / cur_h

    # Carve a subtle front suction-maw recess so the resting mound reads as viscous folded protoplasm
    mc = np.array([maw_at[0], maw_at[1] * height, maw_at[2] * (radius_cap or height * 0.5)], float)
    rad = maw_r * height
    front_pts = P[P[:, 2] > 0.2 * (radius_cap or 1.0)]
    if len(front_pts):
        # Project maw center onto actual front surface near target height
        near_y = front_pts[np.abs(front_pts[:, 1] - mc[1]) < rad * 0.8]
        if len(near_y):
            best = near_y[np.argmax(near_y[:, 2])]
            mc[2] = float(best[2]) * 0.95
    d_xy = np.hypot(P[:, 0] - mc[0], P[:, 1] - mc[1])
    in_front = P[:, 2] > mc[2] * 0.35
    u = np.clip(1.0 - d_xy / rad, 0.0, 1.0)
    lip = np.sin(np.clip(d_xy / rad, 0.0, 1.0) * pi) * (d_xy < rad)
    P[:, 2] += np.where(in_front, -0.14 * height * (u ** 1.6) + 0.022 * height * (lip ** 1.5), 0.0)
    return P, T, (sx, sy), mc


# --- Analytical skin weights for mass + maw ---

def mass_and_maw_weights(P: np.ndarray, sk, bone_radii: dict[str, tuple[float, float]], maw_center: np.ndarray, maw_r: float):
    """Compute top-4 normalized skinning weights for Tripo mound vertices over mass + maw bones."""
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

    # Localize maw weights strictly near front suction-maw disk so lip bones pucker the orifice cleanly
    if maw_names:
        dx = P[:, 0] - maw_center[0]
        dy = P[:, 1] - maw_center[1]
        dz = P[:, 2] - maw_center[2]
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

    # Keep top 4 bones per vertex (matching s7m format) and renormalize
    top_idx = np.argsort(-w_full, axis=1)[:, :4]
    top_w = np.take_along_axis(w_full, top_idx, axis=1)
    top_w /= np.maximum(top_w.sum(1, keepdims=True), 1e-9)
    out = np.zeros_like(w_full)
    np.put_along_axis(out, top_idx, top_w, axis=1)
    return out


# --- Procedural pseudopods ---

def _resample(points: np.ndarray, n: int) -> np.ndarray:
    p = np.asarray(points, float)
    seg = np.linalg.norm(np.diff(p, axis=0), axis=1)
    at = np.concatenate([[0.0], np.cumsum(seg)])
    want = np.linspace(0.0, at[-1], n + 1)
    return np.array([np.interp(want, at, p[:, k]) for k in range(3)]).T


def make_pod_spec(part_name: str, parent_bone: str, root: tuple[float, float, float],
                  direction: tuple[float, float, float], length: float, n_bones: int,
                  r0: float, r1: float, droop: float = 0.25, sweep: float = 0.0):
    """Build geometric spec for one articulated protoplasmic pseudopod cleared outside mass at rest."""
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
    }


def add_pods_to_skeleton(sk, pods):
    """Attach pseudopod bone chains to Skeleton `sk` cleanly."""
    for p in pods:
        parent = p['parent']
        kin = tuple(x for x in ('core', 'belly', 'flankL', 'flankR', 'crestL', 'crestR') if x in sk.names and x != parent)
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


def build_pod_meshes(pods, sides: int = 6):
    """Construct closed low-poly organic pseudopod meshes ready for build.py `extras` + capsules."""
    pieces, caps = [], []
    for sp in pods:
        j = sp['joints']
        n = len(sp['bones'])
        bones = sp['bones']
        rings = [k / n for k in range(n + 1)]
        seg_t = np.linspace(0.0, 1.0, len(j))
        pts, owner, blend = [], [], []
        base_c = len(pts)
        # Base center inside mass so cap is closed manifold
        pts.append(j[0] - (j[1] - j[0]) / max(float(np.linalg.norm(j[1] - j[0])), 1e-6) * sp['r0'] * 0.25)
        owner.append(bones[0])
        blend.append(((sp['parent'], 0.5), (bones[0], 0.5)))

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
                    blend.append(((sp['parent'], 0.55), (bones[0], 0.45)))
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
        # Ensure strict outward normals relative to segment centerline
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


# --- Shared morphs (`quiver` MUST be first so SKIN_QUIVER auto-enables in shaders) ---

def make_morphs(height: float, maw_center: np.ndarray, maw_r: float, pods, extra_train: bool = False):
    """Return ordered MORPHS dict starting with `'quiver'`."""
    pod_bone_set = {b for sp in pods for b in sp['bones']}
    stow_center = np.array([0.0, 0.36 * height, 0.0], float)

    def _mass_only(bones, w):
        on_pod = np.isin(bones, list(pod_bone_set))
        pod_w = (w * on_pod).sum(1)
        return np.clip(w.sum(1) - pod_w, 0.0, 1.0)

    def quiver(p, n, bones, w):
        m = _mass_only(bones, w)[:, None]
        ang = np.arctan2(p[:, 0], p[:, 2])
        wave = np.sin(7.0 * ang + (7.5 / height) * p[:, 1]) * (0.65 + 0.35 * np.cos(11.0 * p[:, 1] / height - 3.0 * ang))
        return n * (0.028 * height * wave)[:, None] * m

    def quiver2(p, n, bones, w):
        m = _mass_only(bones, w)[:, None]
        ang = np.arctan2(p[:, 0], p[:, 2])
        wave = np.cos(7.0 * ang + (7.5 / height) * p[:, 1]) * (0.65 + 0.35 * np.sin(11.0 * p[:, 1] / height - 3.0 * ang))
        return n * (0.028 * height * wave)[:, None] * m

    def stowed(p, n, bones, w):
        out = np.zeros_like(p)
        on_pod = (np.isin(bones, list(pod_bone_set)) & (np.asarray(w) > 0.0)).any(1)
        if on_pod.any():
            out[on_pod] = stow_center - p[on_pod]
        return out

    def pustules(p, n, bones, w):
        m = _mass_only(bones, w)[:, None]
        ang = np.arctan2(p[:, 0], p[:, 2])
        swell = np.sin(13.0 * ang + 0.4) * np.sin(17.0 * p[:, 1] / height + 0.7) * np.cos(9.0 * p[:, 0] / height)
        crest = np.clip(swell + 0.45, 0.0, 1.3)
        above = np.clip((p[:, 1] - 0.14 * height) / (0.25 * height), 0.0, 1.0)[:, None]
        return n * (0.068 * height * crest)[:, None] * above * m

    def maw(p, n, bones, w):
        m = _mass_only(bones, w)[:, None]
        d_xy = np.stack([p[:, 0] - maw_center[0], p[:, 1] - maw_center[1]], 1)
        r = np.linalg.norm(d_xy, axis=1)
        u_xy = d_xy / np.maximum(r[:, None], 1e-6)
        in_z = np.clip((p[:, 2] - maw_center[2] * 0.3) / max(0.35 * maw_r, 0.05), 0.0, 1.0)
        core_hole = np.clip(1.0 - r / (maw_r * 0.72), 0.0, 1.0) * in_z
        lip_ring = np.exp(-((r - maw_r * 0.85) / (0.42 * maw_r)) ** 2) * in_z
        out = np.zeros_like(p)
        out[:, :2] = u_xy * (0.34 * maw_r * lip_ring[:, None])
        out[:, 2] = -0.32 * height * (core_hole ** 1.4) + 0.06 * height * lip_ring
        return out * m

    def rear(p, n, bones, w):
        m = _mass_only(bones, w)[:, None]
        t = np.clip((p[:, 1] - 0.18 * height) / (0.82 * height), 0.0, 1.0)
        out = np.zeros_like(p)
        out[:, 0] = -0.14 * p[:, 0] * t
        out[:, 2] = -0.10 * p[:, 2] * t + 0.06 * height * (t ** 2)
        out[:, 1] = 0.24 * height * (t ** 1.6)
        return out * m

    def spread(p, n, bones, w):
        m = _mass_only(bones, w)[:, None]
        t = np.clip(p[:, 1] / height, 0.0, 1.0)
        out = np.zeros_like(p)
        out[:, 0] = 0.42 * p[:, 0] * (0.35 + 0.65 * t)
        out[:, 2] = 0.42 * p[:, 2] * (0.35 + 0.65 * t)
        out[:, 1] = -0.62 * p[:, 1] * (0.3 + 0.7 * t)
        return out * m

    morphs = {'quiver': quiver, 'quiver2': quiver2, 'stowed': stowed, 'pustules': pustules, 'maw': maw, 'rear': rear, 'spread': spread}
    if extra_train:
        def train(p, n, bones, w):
            m = _mass_only(bones, w)[:, None]
            t = np.clip(p[:, 1] / height, 0.0, 1.0)
            out = np.zeros_like(p)
            out[:, 0] = 0.22 * p[:, 0] * np.sin(pi * np.clip(t * 1.15, 0.0, 1.0))
            out[:, 2] = 0.28 * height * (0.25 + 0.75 * np.sin(pi * t)) - 0.06 * p[:, 2] * (t ** 2)
            out[:, 1] = -0.16 * p[:, 1] * (t ** 1.3)
            return out * m
        # Keep morphs up to `train`, and put `spread` after or inside exact list: `'quiver'` is always [0]
        morphs = {'quiver': quiver, 'quiver2': quiver2, 'stowed': stowed, 'pustules': pustules, 'maw': maw, 'rear': rear, 'train': train, 'spread': spread}
    return morphs


# --- Shared glossy iridescent black + greenish eye-pustule paint ---

def paint_shoggoth(surf, kit, raw_body, xz_scale: float, y_scale: float, maw_center: np.ndarray, maw_r: float,
                   pod_bone_indices: set[int], eye_spots: np.ndarray, eye_radius: float):
    """Paint wet glossy iridescent obsidian-black slime with petrol-green/slate oil-slick rim sheen, deeply
    recessed folded suction-maw interior, pseudopod slime, and surface-snapped sickly green-yellow eye-pustules."""
    m, p, n = surf.mask, surf.pos, surf.nrm
    on_pod_m = np.isin(surf.bone[m], list(pod_bone_indices))

    # Sample Tripo texture luminance for organic bubble/crease micro-variation (no raw green eye blotches)
    col = np.zeros(p.shape, float)
    raw_q = np.stack([p[m, 0] / xz_scale, p[m, 1] / y_scale, p[m, 2] / xz_scale], -1)
    tri_rgb = raw_body.colour(raw_q)
    lum = tp.luma(tri_rgb)

    # Iridescent wet obsidian-black & dark oil-tar foundation with petrol-green and cool midnight-slate sheen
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

    # Wet glossy specular sky-facing bubble glints (reads clearly by both moon and lantern)
    ridge = tp.ramp(0.32, 0.85, np.where(on_pod_m, micro[m], tex_var * 0.68 + micro[m] * 0.32))
    up_glint = np.clip(n[m, 1], 0.0, 1.0) ** 1.8
    base_col = base_col + np.array([0.28, 0.32, 0.31]) * (ridge * up_glint)[:, None]

    # Pseudopods: slick obsidian-petrol tentacle skin with subtle iridescent oil sheen (zero stray eyes)
    if on_pod_m.any():
        pod_col = dark_tar * 1.15 + sheen_col * (0.30 + 0.35 * micro[m, None])
        pod_col += np.array([0.26, 0.30, 0.29]) * (ridge * up_glint)[:, None]
        base_col[on_pod_m] = pod_col[on_pod_m]

    # Resting suction-maw pit stays glistening tar-black outside, with subtle deep plum-obsidian only in innermost core
    d_maw_xy = np.hypot(p[m, 0] - maw_center[0], p[m, 1] - maw_center[1])
    in_maw = tp.ramp(maw_r * 0.52, maw_r * 0.16, d_maw_xy) * tp.ramp(maw_center[2] * 0.45, maw_center[2] * 0.85, p[m, 2]) * (~on_pod_m)
    maw_flesh = np.array([0.12, 0.048, 0.062]) * (0.55 + 0.45 * fold[m])[:, None]
    base_col = base_col + (maw_flesh - base_col) * (0.75 * in_maw)[:, None]

    base_col *= (0.74 + 0.30 * surf.ao[m])[:, None]
    col[m] = base_col
    glow = np.zeros(m.shape, float)

    # Curated spherical/tangent-snapped eye-pustules across the protoplasmic mass -> faint sickly greenish-yellow glow
    eye_col = np.array([0.56, 0.76, 0.36])
    pupil_col = np.array([0.04, 0.055, 0.04])
    pm = p[m]
    nm = n[m]
    mass_idx = np.nonzero(~on_pod_m)[0]
    pm_sub = pm[mass_idx[::4]]
    nm_sub = nm[mass_idx[::4]]
    if len(pm_sub):
        for ex, ey, ez, er_scale in eye_spots:
            c = np.array([ex, ey, ez], float)
            j = int(np.argmin(np.linalg.norm(pm_sub - c, axis=1)))
            c_snap = pm_sub[j]
            n_c = nm_sub[j] / max(float(np.linalg.norm(nm_sub[j])), 1e-6)
            t_side = np.cross(np.array([0.0, 1.0, 0.0]), n_c)
            if np.linalg.norm(t_side) < 1e-4:
                t_side = np.array([1.0, 0.0, 0.0])
            else:
                t_side /= np.linalg.norm(t_side)
            t_up = np.cross(n_c, t_side)
            rad = eye_radius * er_scale
            dv = pm - c_snap
            u_s = dv @ t_side
            u_v = dv @ t_up
            u_n = dv @ n_c
            r_t = np.hypot(u_s, u_v)
            in_ball = (r_t < rad) & (np.abs(u_n) < rad * 0.90) & (~on_pod_m)
            if not in_ball.any():
                continue
            rim_ring = (r_t >= rad * 0.82) & (r_t < rad * 1.38) & (np.abs(u_n) < rad * 1.00) & (~on_pod_m)
            cur_m = col[m]
            cur_m[rim_ring] *= 0.48
            if er_scale >= 1.05:
                pupil = (np.abs(u_s) < rad * 0.16) & (np.abs(u_v) < rad * 0.48) & in_ball
            else:
                pupil = (r_t < rad * 0.25) & in_ball
            iris = in_ball & ~pupil
            u_eye = tp.ramp(rad, 0.0, r_t)
            cur_m[iris] = eye_col * (0.72 + 0.28 * u_eye[iris])[:, None]
            cur_m[pupil] = pupil_col
            col[m] = cur_m
            g_m = glow[m]
            g_m[iris] = np.maximum(g_m[iris], 0.38 * (0.50 + 0.50 * u_eye[iris]))
            glow[m] = g_m

    return np.clip(col, 0.0, 1.0) * m[..., None], np.clip(glow, 0.0, 0.46) * m


# --- Solver & clip helpers for pseudopods + peristaltic mound ---

def aim_pod_pose(sk, wq_parent, wp_parent, spec, target_body: np.ndarray, bow_up: float = 0.22, bow_out: float = 0.18):
    """Compute (rot dict, pos dict) turning and extending a pod's bones so its tip reaches `target_body`,
    always arching outward away from the creature's central vertical axis so pods never slice through `mass`."""
    bones = spec['bones']
    n = len(bones)
    rest = spec['joints']
    h_idx = sk.index(spec['parent'])
    hq, hp = wq_parent[h_idx], wp_parent[h_idx]
    root = hp + qrot(hq, rest[0] - sk.head[h_idx])
    span = target_body - root
    dist = max(float(np.linalg.norm(span)), 1e-4)
    fwd = span / dist
    mid_xz = np.array([root[0] + 0.5 * span[0], 0.0, root[2] + 0.5 * span[2]], float)
    rad = mid_xz - fwd * float(mid_xz @ fwd)
    rad_n = float(np.linalg.norm(rad))
    rad = (rad / rad_n) if rad_n > 1e-4 else np.array([np.sign(root[0]) or 1.0, 0.0, 0.0])
    up = np.array([0.0, 1.0, 0.0])
    perp_up = up - fwd * float(up @ fwd)
    pu_n = float(np.linalg.norm(perp_up))
    perp_up = (perp_up / pu_n) if pu_n > 1e-4 else np.array([0.0, 1.0, 0.0])

    pts = [root]
    for k in range(1, n + 1):
        t = k / n
        arc = sin(pi * t)
        pts.append(root + span * t + perp_up * (bow_up * dist * arc) + rad * (abs(bow_out) * dist * arc))
    pts = np.asarray(pts, float)

    rot_out, pos_out = {}, {}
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
                pos_out[bones[k + 1]] = (rest[k + 1] - rest[k]) * scale_ex
        parent_q = q_world
    return rot_out, pos_out


def curl_pod_pose(spec, yaw_deg: float = 0.0, lift_deg: float = 0.0, curl_deg: float = 0.0, stretch: float = 1.0, phase: float = 0.0):
    """Articulate a pod organically via progressive yaw/lift/curl/stretch angles."""
    bones = spec['bones']
    n = len(bones)
    d = spec['dir']
    side = np.cross([0.0, 1.0, 0.0], d)
    if np.linalg.norm(side) < 1e-4:
        side = np.array([1.0, 0.0, 0.0])
    side /= np.linalg.norm(side)
    up = np.array([0.0, 1.0, 0.0])
    rot_out, pos_out = {}, {}
    for k, bname in enumerate(bones):
        t = (k + 1) / n
        wob = 5.0 * sin(phase + k * 1.1)
        # Turn around local up & tangential side axes
        qy = qnorm(np.array([0.0, sin(np.radians(yaw_deg * (0.6 if k == 0 else 0.16)) / 2), 0.0,
                             cos(np.radians(yaw_deg * (0.6 if k == 0 else 0.16)) / 2)]))
        ang_s = np.radians((lift_deg if k == 0 else curl_deg * (0.2 + 0.28 * t) + wob))
        qs = np.append(side * sin(ang_s / 2), cos(ang_s / 2))
        rot_out[bname] = qnorm(qmul(qy, qs))
        if k > 0 and abs(stretch - 1.0) > 1e-4:
            pos_out[bname] = (spec['joints'][k] - spec['joints'][k - 1]) * (stretch - 1.0)
    return rot_out, pos_out


def solve_shoggoth(sk, ch, pods):
    """Generic clip channel solver supporting Euler bone turns, `<bone>_at` translations,
    `<pod>` angle/stretch control, and `<pod>_aim` 3D hit-target aiming."""
    rot, pos = {}, {}
    for name in sk.names:
        if name in ch:
            rot[name] = euler(*ch.v(name))
        if name + '_at' in ch:
            pos[name] = ch.v(name + '_at')

    stowed_w = float(np.asarray(ch.get('morph_stowed', 0.0)).ravel()[0])
    # While pods are hidden/stowed inside mass (`stowed_w >= 0.99`), leave pods cleanly at rest
    if stowed_w < 0.995:
        aimed = [sp for sp in pods if f"{sp['part']}_aim" in ch]
        for sp in pods:
            pname = sp['part']
            if pname in ch and f'{pname}_aim' not in ch:
                v = np.asarray(ch.get(pname), float).ravel()
                yaw_d = float(v[0]) if len(v) > 0 else 0.0
                lift_d = float(v[1]) if len(v) > 1 else 0.0
                curl_d = float(v[2]) if len(v) > 2 else 0.0
                str_v = float(v[3]) if len(v) > 3 else 1.0
                ph_v = float(v[4]) if len(v) > 4 else 0.0
                pr, pp = curl_pod_pose(sp, yaw_d, lift_d, curl_d, str_v, ph_v)
                rot.update(pr)
                pos.update(pp)
        if aimed:
            wq, wp = sk.world(rot, pos)
            for sp in aimed:
                pname = sp['part']
                target = ch.v(f'{pname}_aim')
                bow_u = float(ch.get(f'{pname}_bow', (0.25, 0.12))[0])
                bow_s = float(ch.get(f'{pname}_bow', (0.25, 0.12))[1])
                pr, pp = aim_pod_pose(sk, wq, wp, sp, target, bow_u, bow_s)
                rot.update(pr)
                pos.update(pp)
    return rot, pos, []
