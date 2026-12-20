"""The upright god brought forward onto its two feeding hands."""

from __future__ import annotations

from math import cos, pi, radians, sin
import numpy as np

from rig import Skeleton, euler, qinv, qmul, qrot
import tripo

ID = 'colossus_pyramids'
HEIGHT, RADIUS = 14.000, 4.200

_CACHE = {}

# Scaled Sphinx anatomical joint anchors (13.84 m tall, forepaws seated inward within cane reach, symmetric X, facing +Z)
WRIST_L = np.array([2.28, 1.26, 3.30], float)
WRIST_R = np.array([-2.28, 1.26, 3.30], float)


def paw_head_specs(side: str, wrist: np.ndarray):
    """5 graduated beast-head digits splayed forward-outward from `wrist` (`L` or `R`), each with
    articulated neck+head (`h0..4`), hinged lower jaw (`j0..4`), and twin darting 2-bone tentacles (`t0..4`)."""
    sx = 1.0 if side == 'L' else -1.0
    # Exact Lovecraftian ratio: inner and outer smallest, central and next inner largest
    layout = [
        (0, -28.0 * sx, 0.62, 1.24),  # inner digit (small)
        (1, -5.0 * sx, 0.84, 1.44),   # second inner digit
        (2, 18.0 * sx, 1.04, 1.62),   # central dominant hippo-head (largest)
        (3, 41.0 * sx, 1.04, 1.56),   # next inner digit (co-dominant largest)
        (4, 64.0 * sx, 0.74, 1.26),   # outer digit (small)
    ]
    specs = []
    for k, deg, sc, dist in layout:
        ang = radians(deg)
        fwd = np.array([sin(ang), 0.0, cos(ang)], float)
        side_v = np.array([cos(ang), 0.0, -sin(ang)], float)
        base = wrist + fwd * 0.45 + side_v * (sx * (k - 2) * 0.30)
        base[1] = 0.62
        head_p = wrist + fwd * dist
        head_p[1] = 0.78 + 0.16 * sc
        snout = head_p + fwd * (0.82 * sc) + np.array([0.0, -0.04, 0.0])
        jaw_p = head_p + fwd * (0.28 * sc) + np.array([0.0, -0.26 * sc, 0.0])
        jaw_tip = jaw_p + fwd * (0.56 * sc) + np.array([0.0, -0.05 * sc, 0.0])
        t_root = head_p + fwd * (0.56 * sc) + np.array([0.0, -0.08 * sc, 0.0])
        t_mid = t_root + fwd * (0.80 * sc) + np.array([0.0, 0.04 * sc, 0.0])
        t_tip = t_mid + fwd * (0.82 * sc) + np.array([0.0, -0.02 * sc, 0.0])
        specs.append({
            'k': k,
            'side': side,
            'deg': deg,
            'scale': sc,
            'fwd': fwd,
            'side_v': side_v,
            'h_name': f'paw{side}_h{k}',
            'j_name': f'paw{side}_j{k}',
            'ta_name': f'paw{side}_t{k}a',
            'tb_name': f'paw{side}_t{k}b',
            'base': base,
            'head': head_p,
            'snout': snout,
            'jaw': jaw_p,
            'jaw_tip': jaw_tip,
            't_root': t_root,
            't_mid': t_mid,
            't_tip': t_tip,
        })
    return specs


PAW_SPECS_L = paw_head_specs('L', WRIST_L)
PAW_SPECS_R = paw_head_specs('R', WRIST_R)
ALL_PAW_SPECS = PAW_SPECS_L + PAW_SPECS_R

# Rigid core skeleton joints (~23 torso/head/limb/tail bones)
CORE_BONES = {
    'pelvis': ('root', (0.0, 4.35, -2.70), (0.0, 5.20, -1.59)),
    'spine': ('pelvis', (0.0, 5.20, -1.59), (0.0, 6.20, 0.48)),
    'chest': ('spine', (0.0, 6.20, 0.48), (0.0, 7.60, 2.30)),
    'neck': ('chest', (0.0, 7.60, 2.30), (0.0, 9.65, 3.45)),
    'head': ('neck', (0.0, 9.65, 3.45), (0.0, 12.10, 5.12)),
    'jaw': ('head', (0.0, 9.15, 3.77), (0.0, 8.65, 5.28)),
    # Tail (4 bones along -Z)
    'tail0': ('pelvis', (0.0, 4.95, -3.65), (0.0, 4.70, -4.65)),
    'tail1': ('tail0', (0.0, 4.70, -4.65), (0.0, 4.35, -5.52)),
    'tail2': ('tail1', (0.0, 4.35, -5.52), (0.0, 4.20, -6.23)),
    'tail3': ('tail2', (0.0, 4.20, -6.23), (0.0, 4.45, -6.79)),
    # Left & right forelegs ending at wrists where twin 5-headed forepaws mount
    'clavL': ('chest', (0.89, 7.40, 2.18), (2.10, 7.15, 2.48)),
    'armL': ('clavL', (2.10, 7.15, 2.48), (2.46, 4.40, 1.55)),
    'foreL': ('armL', (2.46, 4.40, 1.55), tuple(WRIST_L)),
    'clavR': ('chest', (-0.89, 7.40, 2.18), (-2.10, 7.15, 2.48)),
    'armR': ('clavR', (-2.10, 7.15, 2.48), (-2.46, 4.40, 1.55)),
    'foreR': ('armR', (-2.46, 4.40, 1.55), tuple(WRIST_R)),
    # Left & right hindlegs grounded at Y=0
    'thighL': ('pelvis', (1.36, 4.65, -2.82), (1.54, 2.55, -4.17)),
    'shinL': ('thighL', (1.54, 2.55, -4.17), (1.66, 0.95, -4.09)),
    'footL': ('shinL', (1.66, 0.95, -4.09), (1.73, 0.20, -3.30)),
    'thighR': ('pelvis', (-1.36, 4.65, -2.82), (-1.54, 2.55, -4.17)),
    'shinR': ('thighR', (-1.54, 2.55, -4.17), (-1.66, 0.95, -4.09)),
    'footR': ('shinR', (-1.66, 0.95, -4.09), (-1.73, 0.20, -3.30)),
}

BONE_RADII = {
    'pelvis': (1.95, 1.35),
    'spine': (2.05, 1.40),
    'chest': (2.15, 1.45),
    'neck': (1.85, 1.35),
    'head': (1.60, 1.50),
    'jaw': (1.00, 1.30),
    'tail0': (0.82, 1.1),
    'tail1': (0.70, 1.1),
    'tail2': (0.60, 1.1),
    'tail3': (0.50, 1.1),
    'clavL': (1.25, 1.05),
    'armL': (1.12, 1.40),
    'foreL': (1.05, 1.45),
    'clavR': (1.25, 1.05),
    'armR': (1.12, 1.40),
    'foreR': (1.05, 1.45),
    'thighL': (1.30, 1.35),
    'shinL': (1.00, 1.40),
    'footL': (1.08, 1.45),
    'thighR': (1.30, 1.35),
    'shinR': (1.00, 1.40),
    'footR': (1.08, 1.45),
}


def _lower(raw):
    """Fold the hips back over the heels and bring the long arms down ahead of the chest.
    Coordinates on the source are fractions of standing height. Keep the UV triangles
    in the same space as the remeshed skin for the texture transfer.
    """
    x, y, z = raw.P.T
    arm = (abs(x) > .245) & (y < .72)
    tail = (z < .15) & ((z < .08) | ((abs(x) < .065) & (y > .28))) & (y < .51)
    body_y = np.interp(y, [0, .13, .32, .51, .65, .82, 1], [0, .95, 2.55, 4.65, 6, 8.3, 13.86])
    body_z = np.interp(y, [0, .16, .33, .51, .65, .82, 1], [-4, -4.1, -4.4, -2.7, -.2, 2.25, 3.8])
    pts = np.stack((x * np.interp(y, [0, .3, .65, .84, 1], [13, 11, 10, 10, 19]),
                    body_y, body_z + (z - .21) * 11), axis=1)
    # Widen the hood around the upper mouth, preserving the outline of each shoulder.
    hood = np.clip((y - .81) / .12, 0, 1) * np.clip((.27 - abs(x)) / .13, 0, 1)
    pts[:, 0] *= 1 + .26 * hood
    pts[:, 2] += hood * (z - .34) * 10
    # The taper ends inside the palm. Keep the thorny elbows.
    ax = np.interp(y, [.275, .55, .72], [2.28, 2.65, 3.2])
    az = np.interp(y, [.275, .55, .72], [3.3, 1.55, .9])
    taper = np.interp(y, [.18, .275, .4, .55, .72], [1, 21, 22, 14, 11])
    center_z = np.interp(y, [.275, .4, .55, .72], [.275, .24, .18, .21])
    center_x = np.interp(y, [.275, .4, .55, .72], [.34, .34, .32, .28])
    pts[arm, 0] = (np.sign(x) * (ax + (abs(x) - center_x) * taper))[arm]
    pts[arm, 1] = np.interp(y[arm], [.05, .275, .55, .72], [1.12, 1.3, 4.4, 7])
    pts[arm, 2] = (az + (z - center_z) * taper)[arm]
    # The tail bends sideways. Preserve its cross-section around the curved centreline.
    tz = z[tail]
    mid = np.interp(tz, [-.39, -.3, -.22, -.14, -.06, .02, .10, .15],
                    [.2, .15, .15, .175, .23, .30, .39, .46])
    pts[tail, 0] = x[tail] * 11
    pts[tail, 1] = 4.1 + 1.8 * mid + (y[tail] - mid) * 10
    pts[tail, 2] = -3.2 + (tz - .15) * 6.6
    raw.P = pts
    return pts


def shell(scaled, triangles, voxel):
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    from mesh_ops import _apply, _drop, _object, normals

    obj = _object(scaled, triangles)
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

    return P, T


def _build_state():
    from mesh_ops import normals
    raw = tripo.Body(ID, 1.0)
    P, T = shell(_lower(raw), raw.T, .085)
    # Flatten hind foot bottoms to Y=0 and keep overall Y strictly <= 13.90 < 14.0
    P[:, 1] -= P[:, 1].min()
    hind_floor = (P[:, 1] < 0.25) & (P[:, 2] < 0.0)
    P[hind_floor, 1] *= 0.20
    P[:, 1] -= P[:, 1].min()
    cur_h = float(P[:, 1].max())
    if cur_h > 13.88:
        P[:, 1] *= 13.88 / cur_h
    N = normals(P, T)

    _CACHE['raw'] = raw
    _CACHE['mesh'] = (P, T)
    _CACHE['nrm'] = N
    return _CACHE


def state():
    return _CACHE if 'mesh' in _CACHE else _build_state()


def whole():
    return state()['raw']


def body():
    return state()['mesh']


def add_paw_bones(sk: Skeleton):
    """Mount 21 bones per custom 5-headed forepaw (`pawL`, `pawR`) under `foreL` and `foreR`."""
    for side, wrist, specs in (('L', WRIST_L, PAW_SPECS_L), ('R', WRIST_R, PAW_SPECS_R)):
        w_name = f'paw{side}'
        sk.bone(w_name, f'fore{side}', tuple(wrist), tuple(wrist + [0.0, -0.35, 1.15]))
        for sp in specs:
            sk.bone(sp['h_name'], w_name, sp['base'], sp['snout'], kin=(f'fore{side}',))
            sk.bone(sp['j_name'], sp['h_name'], sp['jaw'], sp['jaw_tip'])
            sk.bone(sp['ta_name'], sp['h_name'], sp['t_root'], sp['t_mid'])
            sk.bone(sp['tb_name'], sp['ta_name'], sp['t_mid'], sp['t_tip'])


def weights_dense(sk, pts: np.ndarray | None = None):
    """Compute top-4 analytical weights on `CORE_BONES` (splitting front lower muzzle gently onto `jaw`)."""
    P = state()['raw'].P if pts is None else np.asarray(pts, float)
    w_full = np.zeros((len(P), len(sk.names)), float)
    for b, (sig, gain) in BONE_RADII.items():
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
        w = gain * np.exp(-0.5 * (dist / sig) ** 2) + 1e-6
        if b == 'jaw':
            # Restrict hinged jaw weights strictly to lower-front muzzle (`Y < 9.55, Z > 3.69`)
            m_jaw = np.clip((9.55 - P[:, 1]) / 0.85, 0.0, 1.0) * np.clip((P[:, 2] - 3.69) / 0.85, 0.0, 1.0)
            w *= m_jaw
        elif b == 'head':
            # Head excludes lower-front muzzle so jaw opens cleanly without tearing upper skull
            m_jaw = np.clip((9.55 - P[:, 1]) / 0.85, 0.0, 1.0) * np.clip((P[:, 2] - 3.69) / 0.85, 0.0, 1.0)
            w *= np.maximum(1.0 - 0.85 * m_jaw, 0.15)
        w_full[:, idx] = w

    top_idx = np.argsort(-w_full, axis=1)[:, :4]
    top_w = np.take_along_axis(w_full, top_idx, axis=1)
    top_w /= np.maximum(top_w.sum(1, keepdims=True), 1e-9)
    out = np.zeros_like(w_full)
    np.put_along_axis(out, top_idx, top_w, axis=1)
    return out
