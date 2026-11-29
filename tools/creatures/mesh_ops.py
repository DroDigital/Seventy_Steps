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


def decimate(points, faces, target_tris: int, smooth=0):
    """The mesh collapsed to about `target_tris` triangles, keeping its shape where it turns most."""
    obj = _object(points, faces)
    if smooth:
        m = obj.modifiers.new('smooth', 'SMOOTH')
        m.iterations, m.factor = smooth, 0.5
        _apply(obj, m)
    tri = obj.modifiers.new('tri', 'TRIANGULATE')
    _apply(obj, tri)
    have = len(obj.data.polygons)
    dec = obj.modifiers.new('dec', 'DECIMATE')
    dec.decimate_type = 'COLLAPSE'
    dec.ratio = min(1.0, target_tris / max(have, 1))
    dec.use_collapse_triangulate = True
    _apply(obj, dec)
    out = _read(obj)
    _drop(obj)
    return out


def unwrap(points, tris, angle=66.0, margin=0.004):
    """UVs for each corner of each triangle: islands cut where the surface turns, scaled to one texel density, packed."""
    bpy = _bpy()
    obj = _object(points, tris)
    obj.data.uv_layers.new(name='uv')
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    with bpy.context.temp_override(object=obj, active_object=obj, selected_objects=[obj], selected_editable_objects=[obj]):
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=np.radians(angle), island_margin=margin, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
        bpy.ops.uv.select_all(action='SELECT')
        bpy.ops.uv.average_islands_scale()
        bpy.ops.uv.pack_islands(margin=margin, rotate=True)
        bpy.ops.object.mode_set(mode='OBJECT')
    out = _read(obj, uv=True)
    _drop(obj)
    return out


def lighter(points, tris, corner_uv, target_tris: int):
    """A lighter level of detail of an unwrapped mesh, its UVs carried through the collapse."""
    bpy = _bpy()
    obj = _object(points, tris)
    layer = obj.data.uv_layers.new(name='uv')
    flat = corner_uv.reshape(-1, 2)
    for i, loop in enumerate(obj.data.loops):
        layer.data[i].uv = flat[i]
    dec = obj.modifiers.new('dec', 'DECIMATE')
    dec.decimate_type = 'COLLAPSE'
    dec.ratio = min(1.0, target_tris / max(len(tris), 1))
    dec.delimit = {'UV'}
    _apply(obj, dec)
    out = _read(obj, uv=True)
    _drop(obj)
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
