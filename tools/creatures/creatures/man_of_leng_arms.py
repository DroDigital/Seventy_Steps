"""
The Man of Leng's spear and torch (docs/creature_models/man_of_leng.md: "a torch in the left hand, an iron spear in the right"; on the
moon its kind bear torches and heat "curious iron spears in the leaping flames"). Each was generated alone with Tripo AI (the sheet has
the prompts and the task ids) and brought unrigged (tripo_body.py man_of_leng_spear, man_of_leng_torch): an iron spear with a leaf head
at each end, its shaft bound below the longer head; a short wooden torch with a wrapped, charred head. Here each is collapsed to a few
score triangles, grown to the body, the spear's shaft thinned to an iron rod, and set in its fist on a bone of its own (`spear` in the
right hand, `torch` in the left), rigid, so a cut that takes the hand takes it too; their colour is read from their own textures
(man_of_leng_paint.py). Each bone runs from the grip in the fist out of its thumb side to the spear's longer head and the torch's head.
Left +x, faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import tripo

SPEAR_TRIS, TORCH_TRIS = 150, 110
# the spear as brought: a line across its box from the longer head's point (t 0) to the other's, its grip a little behind its middle
SPEAR_A, SPEAR_B = np.array([0.317, 0.0, 0.641]), np.array([-0.317, 1.0, -0.641])
SPEAR_GRIP = 0.55  # along it from the longer head's point
SPEAR_LONG = 1.9  # its length on the body, point to point
SPEAR_THIN = 0.6  # its breadth to its length, of the brought one's (a rod of iron, not a pole)
# the torch as brought: upright in its box, the handle's foot at 0, the head's top at 1
TORCH_GRIP = 0.3
TORCH_LONG = 0.62
_SOURCES = {}


def source(name):
    """A part as brought, its texture read (once): 'spear' or 'torch'."""
    if name not in _SOURCES:
        _SOURCES[name] = tripo.Body('man_of_leng_' + name, 1.0)
    return _SOURCES[name]


def _fist(J, s):
    """The fist of side `s` ('L' +x, 'R' mirrored) at rest: the middle of the closed hand, and the way out of its thumb side (across the
    hand's length and its palm's facing: where a held shaft leaves it)."""
    m = np.array([1.0 if s == 'L' else -1.0, 1.0, 1.0])
    w, k, n = (np.asarray(J[q], float) * m for q in ('wrist', 'knuckle', 'palm'))
    h = (k - w) / np.linalg.norm(k - w)
    grip = w + h * 0.07 + n * 0.03
    way = np.cross(n, h) if s == 'L' else np.cross(h, n)
    return grip, way / np.linalg.norm(way)


def bones(J):
    """The two bones' heads and tails at rest: (spear head, tail), (torch head, tail)."""
    gr, wr = _fist(J, 'R')
    gl, wl = _fist(J, 'L')
    return (gr, gr + wr * SPEAR_LONG * SPEAR_GRIP), (gl, gl + wl * TORCH_LONG * (1.0 - TORCH_GRIP))


def _basis(way):
    """An orthonormal frame with `way` its first axis."""
    d = way / np.linalg.norm(way)
    up = np.array([0.0, 1.0, 0.0]) if abs(d[1]) < 0.9 else np.array([1.0, 0.0, 0.0])
    u = np.cross(up, d)
    u /= np.linalg.norm(u)
    return d, u, np.cross(d, u)


def _place(kind, J):
    """The map from the brought part to the body: (from, along, across, scale along, scale across, at, d, u, v)."""
    if kind == 'spear':
        grip, way = _fist(J, 'R')
        a = SPEAR_A + (SPEAR_B - SPEAR_A) * SPEAR_GRIP
        along = (SPEAR_A - SPEAR_B) / np.linalg.norm(SPEAR_A - SPEAR_B)  # toward the longer head
        k = SPEAR_LONG / np.linalg.norm(SPEAR_A - SPEAR_B)
        return a, along, k, k * SPEAR_THIN, grip, way
    grip, way = _fist(J, 'L')
    a = np.array([0.0, TORCH_GRIP, 0.0])
    return a, np.array([0.0, 1.0, 0.0]), TORCH_LONG, TORCH_LONG, grip, way


def _src_frame(along):
    d = along / np.linalg.norm(along)
    _, u, v = _basis(d)
    return d, u, v


def place(points, kind, J):
    """Points on the brought part set in its fist."""
    a, along, ka, kc, grip, way = _place(kind, J)
    sd, su, sv = _src_frame(along)
    d, u, v = _basis(way)
    q = np.asarray(points, float).reshape(-1, 3) - a
    return grip + np.outer(q @ sd * ka, d) + np.outer(q @ su * kc, u) + np.outer(q @ sv * kc, v)


def back(points, kind, J):
    """Points on the body's part taken back to the brought one (for its texture)."""
    a, along, ka, kc, grip, way = _place(kind, J)
    sd, su, sv = _src_frame(along)
    d, u, v = _basis(way)
    q = np.asarray(points, float).reshape(-1, 3) - grip
    return a + np.outer(q @ d / ka, sd) + np.outer(q @ u / kc, su) + np.outer(q @ v / kc, sv)


def along(points, kind, J):
    """How far along each point is from the part's grip toward its head (metres; negative toward the butt or the handle's foot)."""
    _, _, _, _, grip, way = _place(kind, J)
    return (np.asarray(points, float).reshape(-1, 3) - grip) @ way


_MADE = {}
VOXEL = {'spear': 0.007, 'torch': 0.006}  # the shell's grain, in metres on the body: finer than the spear's iron rod is thick


def _local(kind):
    """The brought part grown to the body in its own frame (metres; the grip at the origin, its head along +x), its triangles."""
    b = source(kind)
    a, along, ka, kc, _, _ = _place(kind, {'wrist': (0.3, 1.0, 0.0), 'knuckle': (0.3, 0.9, 0.0), 'palm': (-1.0, 0.0, 0.0)})
    sd, su, sv = _src_frame(along)
    q = b.P - a
    return np.stack((q @ sd * ka, q @ su * kc, q @ sv * kc), axis=1), b.T


def _shell(points, tris, voxel):
    """One closed skin over the part's pieces (its heads, its shaft and its bindings are separate shells as brought, which no collapse
    can take below a few hundred triangles): remeshed on a grid of `voxel` metres, its largest piece kept."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    import mesh_ops
    obj = mesh_ops._object(points, tris)
    m = obj.modifiers.new('voxels', 'REMESH')
    m.mode, m.voxel_size = 'VOXEL', voxel
    mesh_ops._apply(obj, m)
    mesh_ops._apply(obj, obj.modifiers.new('tri', 'TRIANGULATE'))
    P = np.array([v.co[:] for v in obj.data.vertices], float)
    T = np.array([p.vertices[:] for p in obj.data.polygons], int)
    mesh_ops._drop(obj)
    edges = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
    label = connected_components(coo_matrix((np.ones(len(edges)), (edges[:, 0], edges[:, 1])), shape=(len(P), len(P))), directed=False)[1]
    keep = label[T[:, 0]] == np.bincount(label[T[:, 0]]).argmax()
    used, local = np.unique(T[keep], return_inverse=True)
    return P[used], local.reshape(-1, 3)


def _collapsed(kind, budget):
    """The part shelled and collapsed to at most `budget` triangles in its own frame: kept in build/man_of_leng (a minute's work)."""
    import os
    import mesh_ops
    here = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'build', 'man_of_leng', f'arms_{kind}.npz')
    sign = np.array([budget, VOXEL[kind], SPEAR_LONG, SPEAR_GRIP, SPEAR_THIN, TORCH_LONG, TORCH_GRIP])
    if os.path.exists(here):
        d = np.load(here)
        if d['sign'].shape == sign.shape and np.allclose(d['sign'], sign):
            return d['points'], d['tris']
    p, t = _shell(*_local(kind), VOXEL[kind])
    aim = budget
    while True:  # the collapse lands near its aim, not under it: aim lower until it fits
        q, u = mesh_ops.decimate(p, t, aim)
        if len(u) <= budget or aim < budget // 2:
            break
        aim -= max(2, len(u) - budget)
    os.makedirs(os.path.dirname(here), exist_ok=True)
    np.savez(here, points=q, tris=np.asarray(u), sign=sign)
    return q, np.asarray(u)


def _set(local, kind, J):
    """Points in a part's own frame set in its fist."""
    _, _, _, _, grip, way = _place(kind, J)
    d, u, v = _basis(way)
    return grip + np.outer(local[:, 0], d) + np.outer(local[:, 1], u) + np.outer(local[:, 2], v)


def made(J):
    """The two parts, shelled, collapsed and set in the fists: [{points, tris, bones}] (build.py `extras`)."""
    out = []
    for kind, budget in (('spear', SPEAR_TRIS), ('torch', TORCH_TRIS)):
        if kind not in _MADE:
            _MADE[kind] = _collapsed(kind, budget)
        p, t = _MADE[kind]
        out.append({'points': _set(p, kind, J), 'tris': t, 'bones': [kind] * len(p)})
    return out
