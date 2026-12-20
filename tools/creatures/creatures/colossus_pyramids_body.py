"""The god of the dead and the feeding hands that bear its weight."""
from __future__ import annotations

import numpy as np
from rig import Skeleton
import tripo

ID = 'colossus_pyramids'
HEIGHT, RADIUS = 14., 4.2
_CACHE = {}
WRIST_L = np.array([2.48, 1.26, 3.30])
WRIST_R = np.array([-2.48, 1.26, 3.30])


def hooks(start, k, sign, size):
    """Two tips seen at different heights, converging a little towards the meal."""
    out = []
    for j in (-1, 1):
        az = sign * ((k - 2) * .095 + .12 * j)
        slope = [.16, -.11, .13, -.025, .24][k] + j * .115
        root = start + np.array([j * .074 * size, .025 * j, 0])
        reach = (.91 + .58 * size) * (1 + j * .12)
        out.append((root, root + reach * np.array([az, slope, 1.])))
    return out



def paw_head_specs(side, wrist):
    # The small first digit is on the inside. The two large mouths share a size,
    # but rise at different heights from the same horizontal bed of hair.
    sign = 1 if side == 'L' else -1
    layout = [(-1.78, .43, .83, -.23, .15), (-1.18, .91, 1.33, -.17, -.10),
              (-.22, 1.24, 1.07, .06, .13), (.89, 1.24, 1.59, .14, -.13),
              (1.80, .66, 1.06, .30, .11)]
    specs = []
    for k, (offset, sc, y, yaw, pitch) in enumerate(layout):
        fwd = np.array([yaw * sign, pitch, 1.])
        fwd /= np.linalg.norm(fwd)
        side_v = np.cross([0, 1, 0], fwd)
        side_v /= np.linalg.norm(side_v)
        up = np.cross(fwd, side_v)
        height = y + .09 * sign * (-1) ** k
        head = np.array([wrist[0] + sign * offset, height, wrist[2] + 1.26 - .063 * offset ** 2])
        mouth = head + fwd * (.59 * sc) - up * (.074 * sc)
        base = head - fwd * (.37 * sc)
        jaw = head + fwd * (.17 * sc) - [0, .21 * sc, 0]
        specs.append(dict(k=k, side=side, scale=sc, fwd=fwd, side_v=side_v, up=up,
                          h_name=f'paw{side}_h{k}', j_name=f'paw{side}_j{k}',
                          ta_name=f'paw{side}_t{k}a', tb_name=f'paw{side}_t{k}b',
                          base=base, head=head, snout=mouth, jaw=jaw, jaw_tip=jaw + fwd * (.47 * sc),
                          hooks=hooks(mouth - .16 * sc * fwd, k, sign, sc)))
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
    'jaw': ('head', (0.0, 10.05, 4.02), (0.0, 9.72, 5.72)),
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


def _crouch(raw):
    """Raise the shoulders above the haunches. The source's muzzle turns to its
    left. Centre it, take the horns back to the nasal ridge and broaden the bite.
    The original front feet sink inside the padded wrists.
    """
    x, y, z = raw.P.T
    face = np.clip((z - .44) / .23, 0, 1)
    foot = np.clip((.31 - y) / .18, 0, 1)
    front = np.clip((z - .04) / .12, 0, 1)
    tail = np.clip((-z - .69) / .11, 0, 1) * np.clip((y - .29) / .1, 0, 1)
    x0 = x - np.interp(z, [.44, .6, .75, .9], [0, .038, .098, .138])
    width = np.interp(z, [-.7, -.4, 0, .3, .5, .7, .91], [8, 9.5, 10.4, 10.9, 12, 16, 17])
    xx = x0 * width
    xx -= np.sign(x) * foot * (.49 * (1 - front) + .27 * front)
    zz = np.interp(z, [-1, -.8, -.61, -.36, .05, .34, .52, .69, .88, 1],
                   [-6.9, -5.3, -4.06, -2.35, .15, 2.35, 3.42, 4.48, 6.42, 6.56])
    zz += front * foot * .94
    yy = np.interp(y, [0, .11, .23, .46, .74, 1], [0, 1.35, 3.55, 6.1, 9.35, 13.87])
    yy += 1.1 * foot * front
    yy -= np.clip((-z - .04) / .48, 0, 1) * np.clip((y - .25) / .31, 0, 1) * 1.4
    yy += tail * (4.65 - yy) * .63
    ridge = np.interp(z, [.61, .71, .8, .89, 1], [.87, .68, .64, .585, .55])
    yy = yy * (1 - face) + (9.55 + 12.5 * (np.minimum(y, ridge) - .48)) * face
    # Lift the shoulder girdle over the planted wrists. Hollow the face out
    # between the cheek ridges, leaving the two tooth-bearing edges forward.
    yy += front * np.interp(yy, [1.8, 6, 9.55, 11., 13.87], [0, .85, .75, .72, 0])
    lip = np.exp(-((yy - 10.28) / .56) ** 2)
    mask = np.clip((zz - 4.1) / 1.6, 0, 1)
    xx *= 1 + .21 * mask
    zz -= mask * (.52 + .99 * np.exp(-(xx / 1.23) ** 2)) * (1 - .63 * lip)
    raw.P = np.stack((xx, yy, zz), axis=1)
    return raw.P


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
    raw = tripo.Body('colossus_source3', 1.0)
    P, T = shell(_crouch(raw), raw.T, .091)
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


# The upper lip's feelers curl in opposite directions over the sunken face.
# They are anchored to the skull, so the lower jaw can fall clear of them.
CURLS = {}
for side, sign in [('L', 1), ('R', -1)]:
    for i, path in enumerate([
        [(1.48, 11.39, 4.26), (1.38, 11.54, 5.2), (.89, 11.72, 5.73),
         (.43, 11.5, 6.05), (.31, 11.03, 6.15), (.48, 10.83, 6.24), (.69, 10.97, 6.21)],
        [(1.39, 10.96, 4.54), (1.41, 11.02, 5.57), (1.68, 10.81, 6.12),
         (1.97, 10.14, 6.19), (2.16, 9.77, 5.99), (2.47, 9.79, 5.68), (2.49, 10.09, 5.47)],
        [(1.04, 10.76, 4.44), (1.02, 10.76, 5.42), (.94, 10.54, 6.24),
         (1.14, 10.01, 6.47), (1.28, 9.43, 6.39), (1.1, 9.05, 6.3), (.84, 9.09, 6.15)]
    ]):
        CURLS[f'lip{side}{i}'] = np.array(path) * [sign, 1, 1]


def add_paw_bones(sk: Skeleton):
    """Mount 21 bones per custom 5-headed forepaw (`pawL`, `pawR`) under `foreL` and `foreR`."""
    for name, path in CURLS.items():
        sk.bone(name, 'head', path[0], path[3])
        sk.bone(name + 'tip', name, path[3], path[-1])
    for side, wrist, specs in (('L', WRIST_L, PAW_SPECS_L), ('R', WRIST_R, PAW_SPECS_R)):
        w_name = f'paw{side}'
        sk.bone(w_name, f'fore{side}', tuple(wrist), tuple(wrist + [0.0, -0.35, 1.15]))
        for sp in specs:
            sk.bone(sp['h_name'], w_name, sp['base'], sp['snout'], kin=(f'fore{side}',))
            sk.bone(sp['j_name'], sp['h_name'], sp['jaw'], sp['jaw_tip'])
            for hook, (root, tip) in zip(('ta_name', 'tb_name'), sp['hooks']):
                sk.bone(sp[hook], sp['h_name'], root, tip)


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
            # Restrict hinged jaw weights strictly to lower-front muzzle (`Y < 10.30, Z > 3.69`)
            m_jaw = np.clip((10.30 - P[:, 1]) / 0.85, 0.0, 1.0) * np.clip((P[:, 2] - 3.69) / 0.85, 0.0, 1.0)
            w *= m_jaw
        elif b == 'head':
            # Head excludes lower-front muzzle so jaw opens cleanly without tearing upper skull
            m_jaw = np.clip((10.30 - P[:, 1]) / 0.85, 0.0, 1.0) * np.clip((P[:, 2] - 3.69) / 0.85, 0.0, 1.0)
            w *= np.maximum(1.0 - 0.85 * m_jaw, 0.15)
        w_full[:, idx] = w

    # The bare chin rides the hinge. Keep the upper lip independent when it opens.
    x, y, z = P.T
    muzzle = np.clip((z - 4.05) / .85, 0, 1) * np.clip((y - 6.9) / 1.1, 0, 1)
    chin = np.clip((10.43 - y) / .29, 0, 1)
    w_full *= (1 - muzzle[:, None])
    w_full[:, sk.index('jaw')] += muzzle * chin
    w_full[:, sk.index('head')] += muzzle * (1 - chin)
    # Share the wrist with the pad. Both bend about the same joint.
    for sign, side in [(1, 'L'), (-1, 'R')]:
        wrist = np.clip((2.8 - y) / 1.46, 0, 1) * (z > 1) * (x * sign > 0)
        w_full *= 1 - wrist[:, None]
        w_full[:, sk.index('paw' + side)] += wrist

    top_idx = np.argsort(-w_full, axis=1)[:, :4]
    top_w = np.take_along_axis(w_full, top_idx, axis=1)
    top_w /= np.maximum(top_w.sum(1, keepdims=True), 1e-9)
    out = np.zeros_like(w_full)
    np.put_along_axis(out, top_idx, top_w, axis=1)
    return out
