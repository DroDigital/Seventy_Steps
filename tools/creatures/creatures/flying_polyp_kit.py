"""
Shared geometry, surface-snapped skeleton (core conical mound, 5 basal circular suction pads `pad0..pad4`,
blind whistling siphon `throat`, gradually extruding `SCALES` tendrils `pods`, and disjoint meridional +
floor-vortex wind veils `veils`/`creep` via `formveil`), morphs, unseen opacity schedules, and solver
for both Flying Polyps:
- `flying_polyp.py`: 2.520 m tall, 0.792 m radius, 8 tendrils, 256 px page (greater enemy)
- `flying_polyp_boss.py`: 5.840 m tall (OVER=0 hard ceiling), 2.000 m radius, 14 tendrils, 1024 px page (Swarm of Flying Polyps)
"""

from __future__ import annotations

from math import cos, pi, radians, sin, tau
import numpy as np

from formkit import Ribbon
from rig import Skeleton, between, euler, qinv, qmul, qnorm, qrot
from sdf import Clay
import tripo
import tripo_paint as tp


def smooth01(x: float | np.ndarray):
    t = np.clip(x, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def way(deg: float) -> np.ndarray:
    a = radians(deg)
    return np.array([sin(a), 0.0, cos(a)], float)


def across(deg: float) -> np.ndarray:
    a = radians(deg)
    return np.array([cos(a), 0.0, -sin(a)], float)


# --- Tripo body loading & unbroken conical hull with grounded 5-pad footprint ---

def closed_tripo(creature_id: str, height: float, radius: float,
                 voxel_frac: float = 0.0095, siphon_at=(0.0, 0.64, 0.72),
                 extra_lobes=None):
    """Load Tripo raw polyp, fit inside `height * 0.978` and `radius * 0.97`, optionally fuse
    `extra_lobes` `(P, T)` in target meter coordinates via voxel remeshing into one manifold
    conical body with flattened basal pads at Y=0, returning `(P, T, N, (sx, sy), siphon_pt)`."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    from mesh_ops import _apply, _drop, _object, normals

    raw = tripo.Body(creature_id, 1.0)
    pts = raw.P.copy()
    pts[:, 1] -= pts[:, 1].min()
    raw_h = max(float(pts[:, 1].max()), 1e-6)
    raw_r = max(float(np.percentile(np.hypot(pts[:, 0], pts[:, 2]), 99.5)), 1e-6)
    sy = (height * 0.972) / raw_h
    sx = min((radius * 0.96) / raw_r, sy * 0.92)
    scaled = np.stack([pts[:, 0] * sx, pts[:, 1] * sy, pts[:, 2] * sx], -1)

    all_p = [scaled]
    all_t = [np.asarray(raw.T, int)]
    v_off = len(scaled)
    if extra_lobes:
        for lp, lt in extra_lobes:
            lp_arr = np.asarray(lp, float)
            lt_arr = np.asarray(lt, int)
            all_p.append(lp_arr)
            all_t.append(lt_arr + v_off)
            v_off += len(lp_arr)
    comb_p = np.vstack(all_p) if len(all_p) > 1 else all_p[0]
    comb_t = np.vstack(all_t) if len(all_t) > 1 else all_t[0]

    voxel = voxel_frac * height
    obj = _object(comb_p, comb_t)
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
    floor_band = P[:, 1] < voxel * 0.65
    P[floor_band, 1] *= 0.22
    P[:, 1] -= P[:, 1].min()
    cur_h = float(P[:, 1].max())
    if cur_h > height * 0.978:
        P[:, 1] *= (height * 0.978) / cur_h
    cur_r = float(np.hypot(P[:, 0], P[:, 2]).max())
    if cur_r > radius * 0.965:
        k = (radius * 0.965) / cur_r
        P[:, 0] *= k
        P[:, 2] *= k
    N = normals(P, T)

    # Locate front upper siphon / whistling orifice anchor
    sc = np.array([siphon_at[0], siphon_at[1] * height, siphon_at[2] * radius * 0.55], float)
    front_pts = P[P[:, 2] > 0.12 * radius]
    if len(front_pts):
        near = front_pts[
            (np.abs(front_pts[:, 1] - sc[1]) < 0.14 * height)
            & (np.abs(front_pts[:, 0]) < 0.22 * radius)
        ]
        if len(near):
            best = near[np.argmax(near[:, 2])]
            sc[0], sc[1], sc[2] = float(best[0]), float(best[1]), float(best[2])
    return P, T, N, (sx, sy), sc


# --- Five circular basal suction pads (`pad0..pad4`) matching "round five-toed prints" ---

PAD_ANGLES = (0.0, 72.0, 144.0, 216.0, 288.0)


def pad_heads(height: float, radius: float):
    """Joint positions `(5, 3)` for the five circular basal suction pads radially splayed at Y=0..0.05*H."""
    out = []
    r_pad = radius * 0.66
    y_pad = 0.032 * height
    for deg in PAD_ANGLES:
        w = way(deg)
        out.append((w[0] * r_pad, y_pad, w[2] * r_pad))
    return out


def build_pad_meshes(height: float, radius: float, sides: int = 8):
    """Closed circular basal suction-pad discs/cushions under the five base lobes (weighted to `pad0..pad4`)."""
    pieces, caps = [], []
    r_disc = radius * 0.23
    h_disc = 0.046 * height
    r_center = radius * 0.66
    for k, deg in enumerate(PAD_ANGLES):
        w = way(deg)
        cx, cz = w[0] * r_center, w[2] * r_center
        bname = f'pad{k}'
        pts = [
            [cx, 0.002 * height, cz],          # 0: bottom suction concavity center
            [cx, h_disc * 0.92, cz],           # 1: upper cushion apex
        ]
        r_outer = []
        r_upper = []
        for a in range(sides):
            ang = 2.0 * pi * a / sides
            dx, dz = r_disc * cos(ang), r_disc * sin(ang)
            r_outer.append(len(pts))
            pts.append([cx + dx, 0.008 * height, cz + dz])
            r_upper.append(len(pts))
            pts.append([cx + dx * 0.80, h_disc * 0.72, cz + dz * 0.80])
        tris = []
        for a in range(sides):
            a1 = (a + 1) % sides
            o0, o1 = r_outer[a], r_outer[a1]
            u0, u1 = r_upper[a], r_upper[a1]
            tris.append((0, o1, o0))
            tris += [(o0, u0, u1), (o0, u1, o1)]
            tris.append((u0, 1, u1))
        pts_arr = np.asarray(pts, float)
        tris_arr = np.asarray(tris, int)
        ctr = pts_arr.mean(0)
        fixed = []
        for tri in tris_arr:
            c = pts_arr[tri].mean(0)
            nrm = np.cross(pts_arr[tri[1]] - pts_arr[tri[0]], pts_arr[tri[2]] - pts_arr[tri[0]])
            fixed.append(tri if nrm @ (c - ctr) >= 0.0 else tri[::-1])
        pieces.append({
            'points': pts_arr,
            'tris': np.asarray(fixed, int),
            'bones': [bname] * len(pts_arr),
            'blend': [((bname, 1.0),)] * len(pts_arr),
        })
        a_cap = np.array([cx, 0.024 * height, cz]) - w * (r_disc * 0.55)
        b_cap = np.array([cx, 0.024 * height, cz]) + w * (r_disc * 0.55)
        caps.append((bname, a_cap, b_cap, r_disc * 0.48))
    return pieces, caps


# --- Core bones & mass weights ---

def make_core_bones(height: float, radius: float, siphon_pt: np.ndarray):
    """Return ordered `(CORE_BONES, BONE_RADII)` for `'mass'` (always fits inside `height`)."""
    pads = pad_heads(height, radius)
    core = {
        'base': ('root', (0.0, 0.02 * height, 0.0), (0.0, 0.24 * height, 0.0)),
        'core': ('base', (0.0, 0.24 * height, 0.0), (0.0, 0.52 * height, 0.0)),
        'mid': ('core', (0.0, 0.52 * height, 0.0), (0.0, 0.76 * height, 0.0)),
        'crown': ('mid', (0.0, 0.76 * height, 0.0), (0.0, 0.94 * height, 0.0)),
        'siphon': ('mid', (float(siphon_pt[0]), float(siphon_pt[1]) * 0.88, float(siphon_pt[2]) * 0.55),
                   (float(siphon_pt[0]), float(siphon_pt[1]), float(siphon_pt[2]) * 1.02)),
    }
    radii = {
        'base': (0.28 * height, 1.4),
        'core': (0.26 * height, 1.45),
        'mid': (0.24 * height, 1.45),
        'crown': (0.22 * height, 1.35),
        'siphon': (0.14 * height, 1.15),
    }
    for k, ph in enumerate(pads):
        core[f'pad{k}'] = ('base', (ph[0] * 0.55, 0.03 * height, ph[2] * 0.55), ph)
        radii[f'pad{k}'] = (0.16 * radius, 0.9)
    return core, radii


def mass_weights(P: np.ndarray, sk, bone_radii: dict[str, tuple[float, float]]):
    """Top-4 normalized analytical Gaussian weights across `'mass'` bones only."""
    w_full = np.zeros((len(P), len(sk.names)), float)
    for b, (sig, gain) in bone_radii.items():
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
        w_full[:, idx] = gain * np.exp(-0.5 * (dist / sig) ** 2) + 1e-6

    top_idx = np.argsort(-w_full, axis=1)[:, :4]
    top_w = np.take_along_axis(w_full, top_idx, axis=1)
    top_w /= np.maximum(top_w.sum(1, keepdims=True), 1e-9)
    out = np.zeros_like(w_full)
    np.put_along_axis(out, top_idx, top_w, axis=1)
    return out


# --- Gradually extruding tentacles/whips (`SCALES` pods) ---

def _resample(points: np.ndarray, n: int) -> np.ndarray:
    p = np.asarray(points, float)
    seg = np.linalg.norm(np.diff(p, axis=0), axis=1)
    at = np.concatenate([[0.0], np.cumsum(seg)])
    want = np.linspace(0.0, at[-1], n + 1)
    return np.array([np.interp(want, at, p[:, k]) for k in range(3)]).T


def make_pod_spec(part_name: str, parent_bone: str, root: tuple[float, float, float],
                  direction: tuple[float, float, float], length: float, n_bones: int,
                  r0: float, r1: float, droop: float = 0.18, sweep: float = 0.0):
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
        r + d * (0.28 * length) + perp_up * (0.08 * droop * length) + side * (0.05 * sweep * length),
        r + d * (0.58 * length) + perp_up * (-0.06 * droop * length) + side * (0.10 * sweep * length),
        r + d * (0.84 * length) + perp_up * (-0.16 * droop * length) + side * (0.04 * sweep * length),
        r + d * length + perp_up * (-0.10 * droop * length),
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
    """Snap each tendril root onto closed mound surface (`y <= 0.72*height`) with outward normal clearance."""
    valid = (P_mound[:, 1] >= 0.22 * height) & (P_mound[:, 1] <= 0.74 * height)
    P_sub = P_mound[valid]
    N_sub = N_mound[valid]
    out = []
    for sp in pods:
        sp = dict(sp)
        r_hint = sp['joints'][0]
        idx = int(np.argmin(np.linalg.norm(P_sub - r_hint, axis=1)))
        surf = P_sub[idx].copy()
        n_c = N_sub[idx].copy()
        n_c /= max(float(np.linalg.norm(n_c)), 1e-6)
        root = surf + n_c * (0.018 * height)
        d = sp['dir'].copy()
        if float(d @ n_c) < 0.60:
            d = d - (float(d @ n_c) - 0.60) * n_c
            d /= max(float(np.linalg.norm(d)), 1e-6)
        up = np.array([0.0, 1.0, 0.0])
        side = np.cross(up, d)
        if np.linalg.norm(side) < 1e-4:
            side = np.array([1.0, 0.0, 0.0])
        side /= np.linalg.norm(side)
        perp_up = np.cross(d, side)
        L = sp['length']
        droop, sweep = sp.get('droop', 0.18), sp.get('sweep', 0.0)
        ctrl = [
            root,
            root + d * (0.28 * L) + perp_up * (0.08 * droop * L) + side * (0.05 * sweep * L),
            root + d * (0.58 * L) + perp_up * (-0.06 * droop * L) + side * (0.10 * sweep * L),
            root + d * (0.84 * L) + perp_up * (-0.16 * droop * L) + side * (0.04 * sweep * L),
            root + d * L + perp_up * (-0.10 * droop * L),
        ]
        # Clamp tendril rest coordinates comfortably below ceiling height * 0.94
        arr = _resample(np.array(ctrl), len(sp['bones']))
        arr[:, 1] = np.minimum(arr[:, 1], height * 0.92)
        sp['surface'] = surf
        sp['normal'] = n_c
        sp['dir'] = d
        sp['joints'] = arr
        out.append(sp)
    return out


def pod_radius(spec, t: float) -> float:
    base = spec['r0'] + (spec['r1'] - spec['r0']) * (t ** 0.72)
    rib = 1.0 + 0.10 * sin(t * pi * (len(spec['bones']) + 1.0))
    return float(base * rib)


def build_pod_meshes(pods, sides: int = 5):
    pieces, caps = [], []
    for sp in pods:
        j = sp['joints']
        n = len(sp['bones'])
        bones = sp['bones']
        rings = [k / n for k in range(n + 1)]
        seg_t = np.linspace(0.0, 1.0, len(j))
        pts, owner, blend = [], [], []
        base_c = len(pts)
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
                ang = 2.0 * pi * a / sides + 0.2 * q
                pts.append(c + r * (cos(ang) * u + sin(ang) * v))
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


# --- Disjoint radial wind veils (`veils`) + low floor vortices (`creep`) -> 0 formHit faults ---

def make_veil_layout(height: float, radius: float, n_gust: int = 8, n_vort: int = 6):
    """Build disjoint meridional wind blades (`gust*`, Y in `[0.22*H, 0.94*H]`) and floor vortex blades
    (`vort*`, Y in `[0.025*H, 0.10*H]`, outside each other's angular sectors) guaranteeing zero crossings."""
    gust_degs = [round(360.0 * k / n_gust + 12.0, 2) for k in range(n_gust)]
    vort_degs = [round(360.0 * k / n_vort, 2) for k in range(n_vort)]
    y_bot, y_top = 0.22 * height, 0.94 * height
    y_mid = 0.5 * (y_bot + y_top)
    gusts = []
    for k, deg in enumerate(gust_degs):
        r_in = 0.28 * radius
        r_out = radius * (1.10 + 0.10 * sin(k * 1.9))
        gusts.append({
            'name': f'gust{k}',
            'part': 'veils',
            'deg': deg,
            'y_bot': y_bot,
            'y_mid': y_mid,
            'y_top': y_top,
            'r_in': r_in,
            'r_out': r_out,
            'seed': k * 1.37,
        })
    vorts = []
    for k, deg in enumerate(vort_degs):
        vorts.append({
            'name': f'vort{k}',
            'part': 'creep',
            'deg': deg,
            'half': 16.0,
            'r0': radius * 0.45,
            'r1': radius * 1.24,
            'y0': 0.085 * height,
            'y1': 0.028 * height,
        })
    return {'gusts': gusts, 'vorts': vorts}


def add_veils_and_pods_to_skeleton(sk: Skeleton, core_bones: dict, pod_specs, layout: dict, height: float):
    all_mass = tuple(core_bones.keys())
    in_mass = tuple(n for n in all_mass if n in sk.names)

    for p in pod_specs:
        parent = p['parent']
        kin = tuple(x for x in in_mass if x != parent)
        j = p['joints']
        for k, bname in enumerate(p['bones']):
            sk.bone(bname, parent, j[k], j[k + 1], kin=kin if k == 0 else ())
            parent = bname

    # Vertical wind veil hub (parented to 'base' so it sits in 'veils')
    sk.bone('v_hub', 'base', (0.0, 0.24 * height, 0.0))
    for g in layout['gusts']:
        d = way(g['deg'])
        p_a = np.array([0.0, g['y_bot'], 0.0]) + d * g['r_out']
        p_b = np.array([0.0, g['y_mid'], 0.0]) + d * (g['r_out'] * 0.92)
        p_top = np.array([0.0, g['y_top'], 0.0]) + d * (g['r_out'] * 0.65)
        sk.bone(g['name'] + 'a', 'v_hub', p_a, p_b)
        sk.bone(g['name'] + 'b', g['name'] + 'a', p_b, p_top)

    # Low floor vortex hub (parented to 'root' so its Y stays strictly below 0.10*H)
    sk.bone('v_vort', 'root', (0.0, 0.02 * height, 0.0))
    for v in layout['vorts']:
        d = way(v['deg'])
        r_mid = 0.5 * (v['r0'] + v['r1'])
        p_a = np.array([0.0, v['y0'], 0.0]) + d * v['r0']
        p_b = np.array([0.0, 0.5 * (v['y0'] + v['y1']), 0.0]) + d * r_mid
        p_end = np.array([0.0, v['y1'], 0.0]) + d * v['r1']
        sk.bone(v['name'] + 'a', 'v_vort', p_a, p_b)
        sk.bone(v['name'] + 'b', v['name'] + 'a', p_b, p_end)


def build_ribbons(layout: dict, height: float):
    """Return disjoint vertical gust blades + floor vortex blades for `formveil`."""
    ribs = []
    for g in layout['gusts']:
        deg = g['deg']
        d = way(deg)
        rows = []
        n_rows = 7
        for i in range(n_rows):
            t = i / (n_rows - 1)
            y = g['y_bot'] + (g['y_top'] - g['y_bot']) * t
            bell = sin(pi * t) ** 0.72
            r_in = g['r_in'] + 0.04 * height * (1.0 - bell)
            r_out = max(r_in + 0.05 * height, g['r_out'] * (0.45 + 0.55 * bell) + 0.03 * height * sin(9.0 * t + g['seed']))
            v = 0.10 + 0.44 * bell
            w_a = 1.0 - smooth01((t - 0.15) / 0.55)
            edge_skin = {g['name'] + 'a': round(float(w_a), 4), g['name'] + 'b': round(float(1.0 - w_a), 4)} if 0.0 < w_a < 1.0 else (
                {g['name'] + 'a': 1.0} if w_a >= 1.0 else {g['name'] + 'b': 1.0}
            )
            p_in = np.array([0.0, y, 0.0]) + d * r_in
            p_out = np.array([0.0, y, 0.0]) + d * r_out
            rows.append(((p_in, {'v_hub': 1.0}, v, t), (p_out, edge_skin, 0.25 * v, t)))
        ribs.append(Ribbon(g['name'], g['part'], rows, light=True))

    for v in layout['vorts']:
        a0 = radians(v['deg'])
        half_rad = radians(v['half'])
        rows = []
        n_rows = 6
        for i in range(n_rows):
            t = i / (n_rows - 1)
            r = v['r0'] + (v['r1'] - v['r0']) * t
            y = v['y0'] + (v['y1'] - v['y0']) * t
            h = half_rad * (1.0 - 0.62 * t)
            left = np.array([sin(a0 + h) * r, y + 0.006 * height, cos(a0 + h) * r])
            right = np.array([sin(a0 - h) * r, y, cos(a0 - h) * r])
            skin = {v['name'] + 'a': 1.0} if t < 0.5 else {v['name'] + 'b': 1.0}
            there = 0.50 * (1.0 - t ** 2.0)
            rows.append(((left, skin, there, t), (right, skin, there, t)))
        ribs.append(Ribbon(v['name'], v['part'], rows, light=True))
    return ribs


def build_veil_capsules(layout: dict, height: float):
    r_v = 0.04 * height
    out = {'v_hub': ((0.0, 0.24 * height, 0.0), (0.0, 0.72 * height, 0.0), 0.08 * height),
           'v_vort': ((0.0, 0.02 * height, 0.0), (0.0, 0.05 * height, 0.0), 0.06 * height)}
    for g in layout['gusts']:
        d = way(g['deg'])
        p_a = np.array([0.0, g['y_bot'], 0.0]) + d * g['r_out']
        p_b = np.array([0.0, g['y_mid'], 0.0]) + d * (g['r_out'] * 0.92)
        p_top = np.array([0.0, g['y_top'], 0.0]) + d * (g['r_out'] * 0.65)
        out[g['name'] + 'a'] = (tuple(np.round(p_a, 4)), tuple(np.round(p_b, 4)), round(r_v, 4))
        out[g['name'] + 'b'] = (tuple(np.round(p_b, 4)), tuple(np.round(p_top, 4)), round(r_v * 0.85, 4))
    for v in layout['vorts']:
        d = way(v['deg'])
        r_mid = 0.5 * (v['r0'] + v['r1'])
        p_a = np.array([0.0, v['y0'], 0.0]) + d * v['r0']
        p_b = np.array([0.0, 0.5 * (v['y0'] + v['y1']), 0.0]) + d * r_mid
        p_end = np.array([0.0, v['y1'], 0.0]) + d * v['r1']
        out[v['name'] + 'a'] = (tuple(np.round(p_a, 4)), tuple(np.round(p_b, 4)), round(r_v * 0.75, 4))
        out[v['name'] + 'b'] = (tuple(np.round(p_b, 4)), tuple(np.round(p_end, 4)), round(r_v * 0.65, 4))
    return out


# --- Five surface morphs on `'mass'` ONLY (`quiver`, `quiver2`, `swell`, `sink`, `squeeze`) ---

def make_morphs(height: float, radius: float, excluded_bones):
    """5 polyp morphs acting solely on `'mass'` vertices (`pods`/`pads` unwarped, staying <= `height`)."""
    excluded = set(excluded_bones)

    def _mass_only(bones, w):
        on_ex = np.isin(bones, list(excluded))
        ex_w = (w * on_ex).sum(1)
        return np.clip(w.sum(1) - ex_w, 0.0, 1.0)

    def _quiver(p, n):
        ang = np.arctan2(p[:, 0], p[:, 2])
        wave = np.sin(5.0 * ang + (9.0 / height) * p[:, 1]) * (0.65 + 0.35 * np.cos(7.0 * p[:, 1] / height - 2.0 * ang))
        top_fade = np.clip((0.95 * height - p[:, 1]) / (0.14 * height), 0.15, 1.0)
        return n * (0.018 * height * wave * top_fade)[:, None]

    def _quiver2(p, n):
        ang = np.arctan2(p[:, 0], p[:, 2])
        wave = np.cos(5.0 * ang + (9.0 / height) * p[:, 1]) * (0.65 + 0.35 * np.sin(7.0 * p[:, 1] / height - 2.0 * ang))
        top_fade = np.clip((0.95 * height - p[:, 1]) / (0.14 * height), 0.15, 1.0)
        return n * (0.018 * height * wave * top_fade)[:, None]

    def _swell(p, n):
        t = np.clip(p[:, 1] / height, 0.0, 1.0)
        bell = np.sin(pi * t) ** 0.85
        r_xz = np.hypot(p[:, 0], p[:, 2])
        u_x = np.where(r_xz > 1e-5, p[:, 0] / np.maximum(r_xz, 1e-5), 0.0)
        u_z = np.where(r_xz > 1e-5, p[:, 2] / np.maximum(r_xz, 1e-5), 0.0)
        expand = 0.14 * radius * bell
        return np.stack([u_x * expand, 0.012 * height * bell * (1.0 - t), u_z * expand], -1)

    def _sink(p, n):
        t = np.clip(p[:, 1] / height, 0.0, 1.0)
        floor_hold = np.clip((p[:, 1] - 0.04 * height) / (0.14 * height), 0.0, 1.0)
        return np.stack([0.16 * p[:, 0] * floor_hold, -0.34 * p[:, 1] * floor_hold, 0.16 * p[:, 2] * floor_hold], -1)

    def _squeeze(p, n):
        t = np.clip(p[:, 1] / height, 0.0, 1.0)
        floor_hold = np.clip((p[:, 1] - 0.04 * height) / (0.14 * height), 0.0, 1.0)
        return np.stack([-0.22 * p[:, 0] * floor_hold, 0.018 * height * np.sin(pi * t), -0.22 * p[:, 2] * floor_hold], -1)

    def _wrap(fn):
        return lambda p, n, bones, w: fn(p, n) * _mass_only(bones, w)[:, None]

    disp_fns = [
        ('quiver', _quiver),
        ('quiver2', _quiver2),
        ('swell', _swell),
        ('sink', _sink),
        ('squeeze', _squeeze),
    ]
    morphs = {name: _wrap(fn) for name, fn in disp_fns}

    def eval_mass_point(pt: np.ndarray, nrm: np.ndarray, ch) -> np.ndarray:
        P1 = pt.reshape(1, 3)
        N1 = nrm.reshape(1, 3)
        acc = np.zeros(3, float)
        for mname, dfn in disp_fns:
            w = float(np.asarray(ch.get(f'morph_{mname}', 0.0)).ravel()[0])
            if abs(w) > 1e-5:
                acc += w * dfn(P1, N1)[0]
        return acc

    return morphs, eval_mass_point


# --- Exact surface tracker + gradual tendril solver + safe disjoint veil solver ---

def _ortho_basis(n: np.ndarray):
    n_c = n / max(float(np.linalg.norm(n)), 1e-6)
    t_s = np.cross(np.array([0.0, 1.0, 0.0]), n_c)
    if np.linalg.norm(t_s) < 1e-4:
        t_s = np.array([1.0, 0.0, 0.0])
    else:
        t_s /= np.linalg.norm(t_s)
    t_u = np.cross(n_c, t_s)
    return t_s, t_u, n_c


def make_surface_tracker(sk, bone_radii: dict, height: float, specs: list[dict], eval_morph_pt):
    step = 0.03 * height
    pts, nrms = [], []
    for sp in specs:
        p0 = np.asarray(sp['surface'], float)
        t_s, t_u, n_c = _ortho_basis(np.asarray(sp['normal'], float))
        pts.extend([p0, p0 + t_s * step, p0 + t_u * step])
        nrms.extend([n_c, n_c, n_c])
    pts_arr = np.asarray(pts, float)
    nrms_arr = np.asarray(nrms, float)
    w_all = mass_weights(pts_arr, sk, bone_radii)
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
                 height: float, surf_world: tuple[np.ndarray, np.ndarray],
                 bow_up: float = 0.16, bow_out: float = 0.14):
    bones = spec['bones']
    n = len(bones)
    rest = spec['joints']
    h_idx = sk.index(spec['parent'])
    hq, hp = wq_parent[h_idx], wp_parent[h_idx]
    p0_w, n_w = surf_world
    c_w = wp_parent[sk.index('core')]
    rad_out = p0_w - np.array([c_w[0], c_w[1] * 0.8, c_w[2]], float)
    rad_out[1] = max(rad_out[1], -0.04)
    rad_n = float(np.linalg.norm(rad_out))
    rad_out = (rad_out / rad_n) if rad_n > 1e-4 else np.array([np.sign(p0_w[0]) or 1.0, 0.15, 0.0])
    bud_n = 0.65 * n_w + 0.35 * rad_out
    bud_n[1] = max(bud_n[1], 0.04)
    bud_n /= max(float(np.linalg.norm(bud_n)), 1e-6)
    root_world = p0_w + bud_n * (0.018 * height)
    disp = qrot(qinv(hq), root_world - hp) - (rest[0] - sk.head[h_idx])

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
    base = sk.index('base')
    max_y = height * 0.94 + max(0.0, float(wp_parent[base][1] - sk.head[base][1]) - 0.1)  # (a body borne up off the ground takes its own top with it)
    for k in range(1, n + 1):
        t = k / n
        arc = sin(pi * t)
        bud_vec = bud_n * cum_len[k]
        full_vec = span * t + perp_up * (bow_up * dist * arc) + rad * (abs(bow_out) * dist * arc)
        p_k = root_world + ((1.0 - aim_w) * bud_vec + aim_w * full_vec) * ext_clamped
        if p_k[1] > max_y:
            p_k[1] = max_y
        pts.append(p_k)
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


def apply_swells(pods):
    def layer(f, ch):
        for sp in pods:
            ext = float(np.clip(np.asarray(ch.get(f"{sp['part']}_ext", 0.04)).ravel()[0], 0.04, 1.45))
            s_vec = np.full(3, ext)
            for b in sp['bones']:
                ch[f'scale_{b}'] = s_vec
    return layer


def solve_polyp(sk, ch, pods, layout: dict, eval_morph_pt, siphon_pt: np.ndarray,
                height: float, radius: float, bone_radii: dict, cache: dict):
    rot, pos = {}, {}
    for name in sk.names:
        if name in ch:
            rot[name] = euler(*ch.v(name))
        if name + '_at' in ch:
            pos[name] = ch.v(name + '_at')

    # Keep veils rigidly disjoint inside their vertical/floor bands
    if 'v_hub' in ch:
        rot['v_hub'] = euler(*ch.v('v_hub'))
    flare = float(np.asarray(ch.get('veil_flare', 0.0)).ravel()[0])
    push = float(np.asarray(ch.get('veil_push', 0.0)).ravel()[0])
    for k, g in enumerate(layout['gusts']):
        v_g = ch.get(g['name'])
        ang_a, ang_b = (float(v_g[0]), float(v_g[1])) if v_g is not None else (0.0, 0.0)
        out_a = max(-1.5, min(28.0, ang_a + flare * 12.0))
        out_b = max(-1.5, min(22.0, ang_b + flare * 10.0))
        if abs(out_a) > 1e-4:
            rot[g['name'] + 'a'] = _axis_quat(across(g['deg']), out_a)
        if abs(out_b) > 1e-4:
            rot[g['name'] + 'b'] = _axis_quat(across(g['deg']), out_b)
        if abs(push) > 1e-5:
            pos[g['name'] + 'a'] = way(g['deg']) * (max(0.0, push) * 0.25 * radius)

    vspin = float(np.asarray(ch.get('vort_spin', 0.0)).ravel()[0])
    v_scale = float(np.asarray(ch.get('vort_out', 0.0)).ravel()[0])
    if abs(vspin) > 1e-4:
        rot['v_vort'] = euler(0.0, vspin, 0.0)
    for v in layout['vorts']:
        lift = max(0.0, min(8.0, v_scale * 6.0))
        if lift > 1e-4:
            rot[v['name'] + 'b'] = _axis_quat(across(v['deg']), lift)

    wq, wp = sk.world(rot, pos)
    if 'tracker' not in cache:
        cache['tracker'] = make_surface_tracker(sk, bone_radii, height, list(pods), eval_morph_pt)
    pod_frames = cache['tracker'](ch, wq, wp)

    for sp, sf in zip(pods, pod_frames):
        pname = sp['part']
        ext = float(np.clip(np.asarray(ch.get(f'{pname}_ext', 0.04)).ravel()[0], 0.04, 1.45))
        target = ch.v(f'{pname}_aim') if f'{pname}_aim' in ch else sp['joints'][-1]
        bow_u, bow_s = ch.get(f'{pname}_bow', (0.16, 0.14))
        pr, pp = aim_pod_pose(sk, wq, wp, sp, target, ext, height, sf, bow_up=float(bow_u), bow_out=float(bow_s))
        rot.update(pr)
        pos.update(pp)

    return rot, pos, []


def _axis_quat(axis, deg: float):
    from rig import quat
    return quat(axis, deg)


# --- Spectral Purple-Black Polyp + Whistling Siphon Paint + Wind Veils ---

def paint_polyp(surf, kit, raw_body, xz_scale: float, y_scale: float,
                pod_bone_indices: set[int], pad_bone_indices: set[int],
                siphon_pt: np.ndarray, height: float, radius: float):
    """Weathered purple-black semi-material chitinous sac, dark basal suction cushions, pale pink-grey
    whistling siphon apertures (`siphon_pt`), ZERO eyes, ZERO glow."""
    m, p, n = surf.mask, surf.pos, surf.nrm
    bone_m = surf.bone[m]
    on_pod_m = np.isin(bone_m, list(pod_bone_indices))
    on_pad_m = np.isin(bone_m, list(pad_bone_indices))

    col = np.zeros(p.shape, float)
    raw_q = np.stack([p[m, 0] / xz_scale, p[m, 1] / y_scale, p[m, 2] / xz_scale], -1)
    tri_rgb = raw_body.colour(raw_q)
    lum = tp.luma(tri_rgb)

    fold = kit.noise(3.2, seed=17)
    fine = kit.noise(11.0, seed=41)
    t_var = np.clip((lum - 0.04) / 0.22, 0.0, 1.0)
    rim = np.clip(1.0 - np.abs(n[m, 2]), 0.0, 1.0) * 0.5 + np.clip(n[m, 1], 0.0, 1.0) * 0.5

    deep_plum = np.array([0.095, 0.068, 0.125])
    chitin_violet = np.array([0.235, 0.165, 0.275])
    ashen_ridge = np.array([0.345, 0.285, 0.375])
    sucker_pale = np.array([0.380, 0.310, 0.340])

    base_col = deep_plum + (chitin_violet - deep_plum) * (0.45 * t_var + 0.35 * fold[m] + 0.20 * surf.ao[m])[:, None]
    ridge = tp.ramp(0.36, 0.88, t_var * 0.55 + fine[m] * 0.45)
    base_col = base_col + (ashen_ridge - base_col) * (0.36 * ridge * (0.45 + 0.55 * rim))[:, None]

    # Sinuous pale piping/fluting striations running vertically toward crown
    ang = np.arctan2(p[m, 0], p[m, 2])
    flute = 0.5 + 0.5 * np.sin(5.0 * ang + 2.4 * fold[m])
    h_frac = np.clip(p[m, 1] / height, 0.0, 1.0)
    base_col = base_col + (np.array([0.31, 0.24, 0.35]) - base_col) * (0.28 * (flute ** 2) * np.clip(1.2 - h_frac, 0.2, 1.0))[:, None]

    # Front whistling siphon aperture tint (pale pink-ash lip around siphon_pt, strictly blind/eyeless)
    d_sip = np.linalg.norm(p[m] - siphon_pt, axis=1)
    sip_mask = tp.ramp(0.14 * height, 0.02 * height, d_sip)
    base_col = base_col + (sucker_pale * 0.72 - base_col) * (0.42 * sip_mask)[:, None]

    if on_pad_m.any():
        pad_col = deep_plum * 0.85 + (sucker_pale - deep_plum) * (0.30 * fine[m, None])
        pad_col *= (0.72 + 0.28 * np.clip(p[m, 1] / (0.04 * height), 0.0, 1.0))[:, None]
        base_col[on_pad_m] = pad_col[on_pad_m]

    if on_pod_m.any():
        pod_col = np.array([0.16, 0.11, 0.21]) + np.array([0.22, 0.16, 0.24]) * (0.35 * fine[m] + 0.25 * rim)[:, None]
        base_col[on_pod_m] = pod_col[on_pod_m]

    base_col *= (0.72 + 0.32 * surf.ao[m])[:, None]
    col[m] = np.clip(base_col, 0.0, 1.0)
    glow = np.zeros(m.shape, float)
    return col * m[..., None], glow


def paint_veils(ribs, page: int, seed: int = 23):
    """Paint spectral violet-ash wind blades (`gust*`) and pale dust-vortex wisps (`vort*`)."""
    rgb = np.zeros((page, page, 3), float)
    glow = np.zeros((page, page), float)
    mask = np.zeros((page, page), bool)
    rng = np.random.default_rng(seed)
    wind_core = np.array([0.22, 0.17, 0.30])
    wind_edge = np.array([0.36, 0.31, 0.44])
    dust_col = np.array([0.32, 0.30, 0.35])
    for r in ribs:
        u0, v0, u1, v1 = r.uv
        x0, y0 = int(round(u0 * page - 0.5)), int(round(v0 * page - 0.5))
        x1, y1 = int(round(u1 * page + 0.5)), int(round(v1 * page + 0.5))
        w, h = max(x1 - x0, 1), max(y1 - y0, 1)
        X, Y = np.meshgrid((np.arange(w) + 0.5) / w, (np.arange(h) + 0.5) / h)
        if r.part == 'creep':
            dense = 1.0 - np.abs(X - 0.5) * 2.0
            c = dust_col[None, None] * (0.75 + 0.35 * dense[..., None])
            c += rng.normal(0.0, 0.02, (h, w, 1))
            g = 0.07 * dense * (1.0 - 0.5 * Y)
        else:
            dense = 1.0 - X
            streaks = 0.5 + 0.5 * np.sin(Y * (14.0 + 5.0 * rng.random()) + 6.0 * X + rng.random() * 6.0)
            c = wind_core[None, None] + (wind_edge - wind_core)[None, None] * np.clip(0.6 * X + 0.4 * streaks, 0.0, 1.0)[..., None]
            c += rng.normal(0.0, 0.02, (h, w, 1))
            g = 0.11 * (dense ** 1.4) * (0.7 + 0.3 * streaks)
        rgb[y0:y1, x0:x1] = np.clip(c, 0.0, 1.0)
        glow[y0:y1, x0:x1] = np.clip(g, 0.0, 0.12)
        mask[y0:y1, x0:x1] = True
    return rgb, glow, mask
