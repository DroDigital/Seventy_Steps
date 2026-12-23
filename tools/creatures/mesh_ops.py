"""
What Blender does for a creature's mesh (docs/CREATURE_MODELS.md): brings the dense clay down to a triangle budget, unwraps it,
makes the lighter levels of detail with their UVs kept, and casts rays for the occlusion baked into the vertices. `bpy` is a
tool only (pip install bpy); nothing here is read by the game.
"""

from __future__ import annotations

import numpy as np


def _bpy():
    import bpy
    return bpy


def _object(points, faces, name='clay'):
    bpy = _bpy()
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([tuple(p) for p in points], [], [tuple(int(i) for i in f) for f in faces])
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def _drop(obj):
    bpy = _bpy()
    mesh = obj.data
    bpy.data.objects.remove(obj)
    bpy.data.meshes.remove(mesh)


def _read(obj, uv=False):
    mesh = obj.data
    mesh.calc_loop_triangles()
    points = np.array([v.co[:] for v in mesh.vertices], float)
    tris = np.array([t.vertices[:] for t in mesh.loop_triangles], np.int64)
    if not uv:
        return points, tris
    layer = mesh.uv_layers.active.data
    loops = np.array([t.loops[:] for t in mesh.loop_triangles], np.int64)
    uvs = np.array([layer[i].uv[:] for i in range(len(layer))], float)
    return points, tris, uvs[loops]  # a uv for each corner of each triangle


def _apply(obj, modifier):
    bpy = _bpy()
    with bpy.context.temp_override(object=obj, active_object=obj, selected_objects=[obj]):
        bpy.ops.object.modifier_apply(modifier=modifier.name)


def decimate(points, faces, target_tris: int, smooth=0, spare=None, factor=1.0, first=2.0):
    """The mesh collapsed to about `target_tris` triangles, keeping its shape where it turns most. `spare`, a weight for each point,
    keeps what it names (a face: what the eye goes to) at the density it has once the whole is collapsed to `first` times the budget,
    paid for elsewhere (Blender's collapse keeps a group's points almost whole whatever its weight, so the first pass sets how much);
    none given, none spared."""
    obj = _object(points, faces)
    if smooth:
        m = obj.modifiers.new('smooth', 'SMOOTH')
        m.iterations, m.factor = smooth, 0.5
        _apply(obj, m)
    tri = obj.modifiers.new('tri', 'TRIANGULATE')
    _apply(obj, tri)
    if spare is not None:  # (as mesh_alt.py spares the folds: the group's weight inverted, so what it names is collapsed last)
        group = obj.vertex_groups.new(name='spare')
        for i in np.nonzero(spare > 0.02)[0]:
            group.add([int(i)], float(spare[i]), 'REPLACE')
        pre = obj.modifiers.new('pre', 'DECIMATE')
        pre.decimate_type, pre.ratio, pre.use_collapse_triangulate = 'COLLAPSE', min(1.0, first * target_tris / max(len(obj.data.polygons), 1)), True
        _apply(obj, pre)
    have = len(obj.data.polygons)
    dec = obj.modifiers.new('dec', 'DECIMATE')
    dec.decimate_type = 'COLLAPSE'
    dec.ratio = min(1.0, target_tris / max(have, 1))
    dec.use_collapse_triangulate = True
    if spare is not None:
        dec.vertex_group, dec.invert_vertex_group, dec.vertex_group_factor = 'spare', True, factor
    _apply(obj, dec)
    out = _read(obj)
    _drop(obj)
    return out


def unwrap(points, tris, angle=66.0, gutter=2.0 / 256, boost=None):
    """UVs for each corner of each triangle: islands cut where the surface turns (Blender's smart projection), then each brought to
    one texel density (`boost`, a number for each triangle, gives some more: a face, a hand), turned to its narrowest box and packed
    here, low and left along a skyline (Blender's own packer left most of a page empty)."""
    bpy = _bpy()
    obj = _object(points, tris)
    obj.data.uv_layers.new(name='uv')
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    with bpy.context.temp_override(object=obj, active_object=obj, selected_objects=[obj], selected_editable_objects=[obj]):
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=np.radians(angle), island_margin=0.002, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
        bpy.ops.object.mode_set(mode='OBJECT')
    points, tris, cuv = _read(obj, uv=True)
    _drop(obj)
    return points, tris, pack(points, tris, cuv, gutter, boost)


def islands_of(tris, cuv, tol=1e-5):
    """Which island each triangle belongs to: triangles that share a point at the same place of the page."""
    parent = list(range(len(tris)))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x
    seen = {}
    for t in range(len(tris)):
        for c in range(3):
            k = (int(tris[t, c]), round(float(cuv[t, c, 0]) / tol), round(float(cuv[t, c, 1]) / tol))
            if k in seen:
                parent[find(t)] = find(seen[k])
            else:
                seen[k] = t
    roots = np.array([find(t) for t in range(len(tris))])
    _, island = np.unique(roots, return_inverse=True)
    return island


def pack(points, tris, cuv, gutter, boost=None, columns=512):
    cuv = cuv.copy()
    island = islands_of(tris, cuv)
    count = int(island.max()) + 1
    a3 = 0.5 * np.linalg.norm(np.cross(points[tris[:, 1]] - points[tris[:, 0]], points[tris[:, 2]] - points[tris[:, 0]]), axis=1)
    e1, e2 = cuv[:, 1] - cuv[:, 0], cuv[:, 2] - cuv[:, 0]
    a2 = 0.5 * np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0])
    sizes = []
    for i in range(count):
        of = island == i
        uv = cuv[of].reshape(-1, 2)
        want = a3[of].sum() * (float(np.mean(boost[of])) ** 2 if boost is not None else 1.0)
        scale = np.sqrt(want / max(a2[of].sum(), 1e-12)) if a2[of].sum() > 1e-12 else 0.0
        uv = (uv - uv.mean(0)) * scale
        best = None
        for deg in range(0, 90, 6):  # the turn that makes its box smallest
            a = np.radians(deg)
            r = uv @ np.array([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]])
            w, h = np.ptp(r, axis=0)
            if best is None or w * h < best[0]:
                best = (w * h, r)
        r = best[1]
        if np.ptp(r[:, 0]) < np.ptp(r[:, 1]):
            r = r[:, ::-1] * [1, -1]  # lying down: a row of the page holds more of them
        r = r - r.min(0)
        cuv[of] = r.reshape(-1, 3, 2)
        sizes.append(np.ptp(r, axis=0))
    sizes = np.array(sizes)
    order = np.argsort(-sizes[:, 1])

    def lay(k):
        """Places every island at `k` times its size on a skyline: their corners' offsets, or None if the page is too small."""
        sky = np.zeros(columns)
        at = np.zeros((count, 2))
        for i in order:
            w, h = sizes[i] * k + gutter
            cols = int(np.ceil(w * columns))
            if cols > columns:
                return None
            tops = np.lib.stride_tricks.sliding_window_view(sky, cols).max(1)
            x = int(np.argmin(tops))
            if tops[x] + h > 1.0:
                return None
            at[i] = (x / columns + gutter / 2, tops[x] + gutter / 2)
            sky[x:x + cols] = tops[x] + h
        return at
    lo, hi = 0.0, 1.0 / max(sizes.max(), 1e-9)
    for _ in range(18):
        mid = (lo + hi) / 2
        if lay(mid) is None:
            hi = mid
        else:
            lo = mid
    at = lay(lo)
    for i in range(count):
        of = island == i
        cuv[of] = cuv[of] * lo + at[i]
    return cuv


def lighter(points, tris, corner_uv, target_tris: int, seams=True, close=False):
    """A lighter level of detail of an unwrapped mesh, its UVs carried through the collapse (across the charts' seams too when `seams` is
    False: a body so small its far levels are a few pixels, where a smear along a seam is never seen, but the seams leave nothing to collapse;
    `close`: its loops closed first, mesh_close.py)."""
    if not seams:  # collapsed as a bare mesh, each corner then given the page's uv where it lies on the finer one (Blender's collapse keeps every seam)
        import mesh_close
        p2, t2 = mesh_close.collapse(points, tris, target_tris, close)  # (closed by voxels first if `close`, or if its loops stall the collapse)
        return p2, t2, _uvs_from(points, tris, corner_uv, p2, t2)
    bpy = _bpy()
    obj = _object(points, tris)
    layer = obj.data.uv_layers.new(name='uv')
    flat = corner_uv.reshape(-1, 2)
    for i, loop in enumerate(obj.data.loops):
        layer.data[i].uv = flat[i]
    dec = obj.modifiers.new('dec', 'DECIMATE')
    dec.decimate_type = 'COLLAPSE'
    dec.ratio = min(1.0, target_tris / max(len(tris), 1))
    dec.delimit = {'UV'} if seams else set()
    _apply(obj, dec)
    out = _read(obj, uv=True)
    _drop(obj)
    return out


def _closest(q, a, b, c):
    """The point of each triangle (a, b, c: (T, 3)) nearest q, as barycentric weights (T, 3) and its distance (T)."""
    ab, ac, aq = b - a, c - a, q - a
    d00, d01, d11 = (ab * ab).sum(1), (ab * ac).sum(1), (ac * ac).sum(1)
    d20, d21 = (aq * ab).sum(1), (aq * ac).sum(1)
    den = np.maximum(d00 * d11 - d01 * d01, 1e-18)
    v = (d11 * d20 - d01 * d21) / den
    w = (d00 * d21 - d01 * d20) / den
    bary = np.clip(np.stack([1 - v - w, v, w], 1), 0, None)
    bary /= np.maximum(bary.sum(1, keepdims=True), 1e-12)
    at = bary[:, :1] * a + bary[:, 1:2] * b + bary[:, 2:] * c
    return bary, np.linalg.norm(at - q, axis=1)


def _uvs_from(points, tris, corner_uv, p2, t2):
    """Each corner of the lighter mesh: the uv of the finer mesh where it lies, looked for a little inside its own triangle, so a corner
    on a seam takes the chart its triangle mostly covers."""
    a, b, c = points[tris[:, 0]], points[tris[:, 1]], points[tris[:, 2]]
    out = np.zeros((len(t2), 3, 2))
    for t, tri in enumerate(t2):
        mid = p2[tri].mean(0)
        for k in range(3):
            q = 0.85 * p2[tri[k]] + 0.15 * mid
            bary, dist = _closest(q, a, b, c)
            i = int(dist.argmin())
            out[t, k] = bary[i] @ corner_uv[i]
    return out


def uvs_by_chart(points, tris, corner_uv, p2, t2):
    """As `_uvs_from`, but a triangle's three corners are all read from one chart, the one that most of it lies on: a body cut into many charts
    (a robe in its panels) has far triangles that lie across a cut, and corners read from two charts draw all that is between them on the page."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    _, at = np.unique(np.column_stack([tris.reshape(-1), np.round(corner_uv.reshape(-1, 2) * 1e5)]), axis=0, return_inverse=True)
    at = at.reshape(-1, 3)
    a, b = np.concatenate([at[:, 0], at[:, 1]]), np.concatenate([at[:, 1], at[:, 2]])
    chart = connected_components(coo_matrix((np.ones(len(a), np.int8), (a, b)), shape=(at.max() + 1, at.max() + 1)), directed=False)[1][at[:, 0]]
    A, B, C = points[tris[:, 0]], points[tris[:, 1]], points[tris[:, 2]]
    size = np.linalg.norm(np.cross(B - A, C - A), axis=1)
    facing = np.cross(B - A, C - A) / np.maximum(size, 1e-12)[:, None]
    spots = np.array([[1, 1, 1], [4, 1, 1], [1, 4, 1], [1, 1, 4]], float)
    spots /= spots.sum(1, keepdims=True)
    out = np.zeros((len(t2), 3, 2))
    for t, tri in enumerate(t2):
        v = p2[tri]
        n = np.cross(v[1] - v[0], v[2] - v[0])
        away = 0.03 * (1.0 - facing @ (n / max(np.linalg.norm(n), 1e-12)))  # (of two folds as near, the one that faces as it does)
        votes = [chart[int((_closest(s @ v, A, B, C)[1] + away).argmin())] for s in spots]
        on = np.flatnonzero(chart == max(set(votes), key=votes.count))
        for k in range(3):
            bary, dist = _closest(v[k], A[on], B[on], C[on])
            i = int((dist + away[on]).argmin())
            out[t, k] = bary[i] @ corner_uv[on[i]]
    return out


def split_corners(points, tris, corner_uv, tol=1e-5):
    """Vertices the game can draw: one for each (point, uv) pair. Returns (source point of each vertex, uv of each, triangles)."""
    key = {}
    source, uvs = [], []
    out = np.zeros_like(tris)
    for t in range(len(tris)):
        for c in range(3):
            k = (int(tris[t, c]), round(float(corner_uv[t, c, 0]) / tol), round(float(corner_uv[t, c, 1]) / tol))
            if k not in key:
                key[k] = len(source)
                source.append(tris[t, c])
                uvs.append(corner_uv[t, c])
            out[t, c] = key[k]
    return np.array(source), np.array(uvs), out


def normals(points, tris):
    """Smooth normals: each point's faces, weighted by their area."""
    n = np.zeros_like(points)
    fn = np.cross(points[tris[:, 1]] - points[tris[:, 0]], points[tris[:, 2]] - points[tris[:, 0]])
    for c in range(3):
        np.add.at(n, tris[:, c], fn)
    length = np.linalg.norm(n, axis=1, keepdims=True)
    return n / np.where(length > 1e-12, length, 1.0)


def occlusion(points, nrm, tris, rays=48, reach=0.45, seed=7):
    """How open the sky is over each point, 0..1: rays over its hemisphere, stopped by the body within `reach` metres."""
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    tree = BVHTree.FromPolygons([Vector(p) for p in points], [tuple(int(i) for i in t) for t in tris])
    rng = np.random.default_rng(seed)
    dirs = rng.normal(size=(rays, 3))
    dirs /= np.linalg.norm(dirs, axis=1, keepdims=True)
    out = np.ones(len(points))
    for i, (p, n) in enumerate(zip(points, nrm)):
        open_, total = 0.0, 0.0
        origin = Vector(p + n * 0.006)
        for d in dirs:
            c = float(d @ n)
            if c < 0:
                d, c = -d, -c
            total += c
            hit = tree.ray_cast(origin, Vector(d), reach)
            if hit[0] is None:
                open_ += c
            else:
                open_ += c * (hit[3] / reach) ** 0.7 * 0.6
        out[i] = open_ / max(total, 1e-9)
    return out
