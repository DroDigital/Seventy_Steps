"""
Other ways to do a stage of a creature's mesh, tried against the first ghoul's on the author's own Blender (docs/CREATURE_MODELS.md,
"What a full Blender adds"). build.py takes them with `--alt mesh=..,unwrap=..,pack=..,weights=..`; a stage not named is done
as build.py's WAYS says (since 2026-12-02 the charts' unwrap and Blender's packer, which are this file's).

    mesh     joints      the collapse, told to spare the vertices about each fold (Blender's own; any bpy)
             rings       the collapse, then a ring of edges cut across each fold (bmesh; any bpy)
             quadriflow  Blender's own quad remesher on the clay, then triangulated (any bpy)
             mmg         the MMG library's surface remesher (the MMGpy extension's wheel: this machine)
    unwrap   smartNN     the smart projection at NN degrees (the build's own is 66)
             slimNN      the same islands, each laid flat again by the minimum-stretch unwrap (SLIM; Blender 4.3 on)
             charts      few, large charts: cut where the parts meet, laid flat by SLIM, cut again where stretched (uv_charts.py; Blender 4.3 on)
             own         the creature's own (its module's `unwrap(points, tris)`)
             zeeks       the Zeeks Auto UV Unwrap extension's seams and unwrap (this machine, its add-ons on)
    pack     blender     Blender's own packer on the islands' true outlines, turned freely (Blender 3.6 on)
    weights  smooth, heat: weights_alt.py
"""

from __future__ import annotations

import numpy as np

import mesh_ops
from mesh_ops import _apply, _bpy, _drop, _object, _read


# ---- the mesh ----

def bends(sk, clay):
    """Where a limb folds: a bone with clay of its own that is its parent's only child. Each as (name, the joint, the plane across the fold)."""
    owning = {p.bone for p in clay.prims if not p.cut}
    out = []
    for i, name in enumerate(sk.names):
        p = sk.parent[i]
        if p < 0 or sk.parent[p] < 0 or len(sk.children(p)) != 1 or name not in sk.tail or name not in owning:
            continue
        a, b = sk.head[i] - sk.head[p], sk.tail[name] - sk.head[i]
        n = a / np.linalg.norm(a) + b / np.linalg.norm(b)
        out.append((name, sk.head[i], n / np.linalg.norm(n)))
    return out


def _girth(points, joints):
    """How far the hide is from each joint: the limb's radius there."""
    from scipy.spatial import cKDTree
    return cKDTree(points).query(np.array([at for _, at, _ in joints]))[0]


def decimate(kind, points, faces, target, sk, clay, smooth=2):
    joints = bends(sk, clay)
    radius = _girth(points, joints)
    if kind == 'joints':
        return _spare_joints(points, faces, target, joints, radius, smooth)
    if kind == 'rings':
        return _with_rings(points, faces, target, joints, radius, smooth)
    if kind == 'quadriflow':
        return _quadriflow(points, faces, target, smooth)
    if kind == 'mmg':
        return _mmg(points, faces, target, smooth)
    raise SystemExit(f'--alt mesh={kind}: not a way this file knows')


def _spare_joints(points, faces, target, joints, radius, smooth, factor=3.0):
    obj = _object(points, faces)
    if smooth:
        m = obj.modifiers.new('smooth', 'SMOOTH')
        m.iterations, m.factor = smooth, 0.5
        _apply(obj, m)
    _apply(obj, obj.modifiers.new('tri', 'TRIANGULATE'))
    p = np.array([v.co[:] for v in obj.data.vertices])
    near = np.zeros(len(p))
    for (_, at, _), r in zip(joints, radius):
        near = np.maximum(near, np.exp(-(np.linalg.norm(p - at, axis=1) / (1.5 * r)) ** 2))
    group = obj.vertex_groups.new(name='folds')
    for i in np.nonzero(near > 0.02)[0]:
        group.add([int(i)], float(near[i]), 'REPLACE')
    dec = obj.modifiers.new('dec', 'DECIMATE')
    dec.decimate_type, dec.ratio, dec.use_collapse_triangulate = 'COLLAPSE', min(1.0, target / max(len(obj.data.polygons), 1)), True
    dec.vertex_group, dec.invert_vertex_group, dec.vertex_group_factor = 'folds', True, factor
    _apply(obj, dec)
    out = _read(obj)
    _drop(obj)
    return out


def _ring_cuts(points, tris, joints, radius, offsets=(-0.42, 0.0, 0.42), snap=0.012):
    """A ring of edges across each fold and one to each side of it: the mesh cut by planes, only where it is within reach of the joint."""
    import bmesh
    from mathutils import Vector
    bm = bmesh.new()
    verts = [bm.verts.new(p) for p in points]
    for t in tris:
        bm.faces.new([verts[int(i)] for i in t])
    for (_, at, n), r in zip(joints, radius):
        for off in offsets:
            co, no = Vector(at + n * off * r), Vector(n)
            faces = [f for f in bm.faces if (f.calc_center_median() - Vector(at)).length < 2.2 * r]
            near = {v for f in faces for v in f.verts}
            for v in near:  # a point a hair off the plane is put on it, so the cut leaves no sliver beside it
                d = (v.co - co).dot(no)
                if abs(d) < snap:
                    v.co -= no * d
            geom = list(near) + list({e for f in faces for e in f.edges}) + faces
            bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-5, plane_co=co, plane_no=no, clear_inner=False, clear_outer=False)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.002)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.verts.index_update()
    out = np.array([v.co[:] for v in bm.verts], float), np.array([[v.index for v in f.verts] for f in bm.faces], np.int64)
    bm.free()
    return out


def _with_rings(points, faces, target, joints, radius, smooth):
    reserve, best = 45 * 3 * len(joints), None
    for _ in range(5):  # the cuts' cost in triangles is only known once they are made
        p, t = _ring_cuts(*mesh_ops.decimate(points, faces, target - reserve, smooth), joints, radius)
        if len(t) <= target and (best is None or len(t) > len(best[1])):
            best = (p, t)
        if target - 30 <= len(t) <= target:
            break
        reserve += len(t) - target + 15
    assert best is not None, 'the rings would not fit the budget'
    return best


def _quadriflow(points, faces, target, smooth):
    bpy = _bpy()
    src = _object(points, faces, 'dense')
    # it refuses a mesh with an edge three faces share (the clay has a few, where fingers meet) or an edge of no length (the voxels
    # leave a few): voxels first, then the smoothing
    src.data.remesh_voxel_size = 0.012
    with bpy.context.temp_override(object=src, active_object=src, selected_objects=[src], selected_editable_objects=[src]):
        bpy.ops.object.voxel_remesh()
    m = src.modifiers.new('smooth', 'SMOOTH')
    m.iterations, m.factor = max(smooth, 2), 0.5
    _apply(src, m)
    want, best = target // 2, None
    for _ in range(8):  # it lands near the count asked, not on it, and not evenly
        obj = bpy.data.objects.new('quads', src.data.copy())
        bpy.context.scene.collection.objects.link(obj)
        with bpy.context.temp_override(object=obj, active_object=obj, selected_objects=[obj], selected_editable_objects=[obj]):
            bpy.ops.object.quadriflow_remesh(use_mesh_symmetry=False, use_preserve_sharp=False, use_preserve_boundary=False, mode='FACES', target_faces=int(want), seed=0)
        _apply(obj, obj.modifiers.new('tri', 'TRIANGULATE'))
        p, t = _read(obj)
        _drop(obj)
        if len(t) <= target and (best is None or len(t) > len(best[1])):
            best = (p, t)
        if 0.95 * target <= len(t) <= target:
            break
        want = max(100, round(want * 0.975 * target / max(len(t), 1)))
    _drop(src)
    assert best is not None, 'quadriflow never came under the budget'
    return best


def _mmg(points, faces, target, smooth, start=24000):
    from mmgpy._mmgpy import MmgMeshS  # the MMGpy extension's wheel
    p, t = mesh_ops.decimate(points, faces, start, smooth)  # it wants triangles; a lighter start is quicker and no worse
    lo, hi, best = 0.004, 0.4, None
    for _ in range(16):  # the allowed distance from the true surface, searched for the budget
        mid = float(np.sqrt(lo * hi))
        mesh = MmgMeshS(np.ascontiguousarray(p, np.float64), np.ascontiguousarray(t, np.int32))
        mesh.remesh(hausd=mid, hmin=0.012, hmax=0.4, hgrad=1.3, verbose=-1)
        tris = np.asarray(mesh.get_triangles(), np.int64)
        if len(tris) > target:
            lo = mid
        else:
            hi = mid
            if best is None or len(tris) > len(best[1]):
                best = (np.asarray(mesh.get_vertices(), float), tris)
            if len(tris) >= 0.97 * target:
                break
    assert best is not None, 'MMG never came under the budget'
    return best


# ---- the unwrap and the page ----

def _uv_session(points, tris, fn, cuv=None, seams=None):
    """A mesh in Blender's edit mode with everything selected, `fn(bpy, obj)` run on it, its corners' UVs read back."""
    bpy = _bpy()
    obj = _object(points, tris)
    layer = obj.data.uv_layers.new(name='uv')
    if cuv is not None:
        layer.data.foreach_set('uv', np.asarray(cuv, np.float32).reshape(-1))
    if seams is not None:
        obj.data.edges.foreach_set('use_seam', seams)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    with bpy.context.temp_override(object=obj, active_object=obj, selected_objects=[obj], selected_editable_objects=[obj]):
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        fn(bpy, obj)
        if obj.mode != 'OBJECT':
            bpy.ops.object.mode_set(mode='OBJECT')
    out = _read(obj, uv=True)[2]
    _drop(obj)
    return out


def _seams(edges, tris, cuv, tol=1e-5):
    """Which of a mesh's edges part two islands: the two triangles on it do not agree where its ends lie on the page."""
    seen, cut = {}, set()
    for t in range(len(tris)):
        for c in range(3):
            a, b = int(tris[t, c]), int(tris[t, (c + 1) % 3])
            ua, ub = cuv[t, c], cuv[t, (c + 1) % 3]
            key = (a, b) if a < b else (b, a)
            at = (ua, ub) if a < b else (ub, ua)
            if key in seen:
                if np.abs(np.array(seen[key]) - np.array(at)).max() > tol:
                    cut.add(key)
            else:
                seen[key] = at
    return np.array([e in cut for e in edges], bool)


def shared(alt, points, tris, twins, boost=None, body=None):
    """The unwrap of a body that lays one piece many times (Rhan-Tegoth's limbs, locks and fur: Phase 18b): only the triangles that are their
    own twin are laid on the page, and each copy takes the place of the one it copies. `twins`: (that triangle for each, which of its
    corners each corner is), the module's `twins`."""
    which, corner = twins
    own = np.flatnonzero(which == np.arange(len(tris)))
    used, local = np.unique(tris[own], return_inverse=True)
    mod, sk, clay, fixed = body
    _, t, cuv = unwrap(alt, points[used], local.reshape(-1, 3), None if boost is None else boost[own], body=(mod, sk, clay, fixed[used]))
    assert (t == local.reshape(-1, 3)).all(), 'the unwrap reordered the mesh'
    at = np.full(len(tris), -1)
    at[own] = np.arange(len(own))
    print(f'  page: {len(own)} of {len(tris)} triangles have a place of their own', flush=True)
    return points, tris, cuv[at[which][:, None], corner]


def unwrap(alt, points, tris, boost=None, gutter=2.0 / 256, body=None):
    """The corners' UVs by the ways `alt` names; what it does not name is done as mesh_ops does it."""
    how = alt.get('unwrap', 'smart66')
    if how == 'charts':  # few, large charts: the body cut where its parts meet, each laid flat with the least stretch (uv_charts.py)
        import uv_charts
        mod, sk, clay, fixed = body
        owner = (sk.weights(points, clay, faces=tris) if getattr(sk, 'MESHED', False) else sk.weights(points, clay))[2]  # (build.py `_weigh`)
        owner[fixed >= 0] = fixed[fixed >= 0]
        names = list(mod.PARTS)
        of_bone = np.array([next((i for i, n in enumerate(names) if b in mod.PARTS[n]), len(names)) for b in sk.names])
        toward = {names.index(n): way for n, way in getattr(mod, 'SEAMS', {}).items()}  # (a creature's tubes, opened along the side it names)
        part = np.sort(of_bone[owner][tris], 1)[:, 1]
        if hasattr(mod, 'charted'):  # a creature's own first cuts within its parts: a web's two sides, a ribbon's (labels past its parts')
            part = mod.charted(points, tris, part)
        cuv = uv_charts.unwrap(points, tris, part, boost, toward=toward or None, **getattr(mod, 'STRETCH', {}))  # (and how much stretch it bears: uv_charts.py)
    elif how == 'own':  # the creature's own charts, its corners' places in metres (a body of tubes laid out as they were made: star_spawn_uv.py)
        cuv = body[0].unwrap(points, tris)
    elif how == 'zeeks':
        def zeeks(bpy, obj):
            bpy.ops.object.mode_set(mode='OBJECT')
            bpy.ops.uv_fixer.auto_seams_unwrap()
        cuv = _uv_session(points, tris, zeeks)
    else:
        kind = how.rstrip('0123456789')
        angle = float(how[len(kind):] or 66)
        assert kind in ('smart', 'slim'), f'--alt unwrap={how}: not a way this file knows'
        cuv = _uv_session(points, tris, lambda bpy, obj: bpy.ops.uv.smart_project(
            angle_limit=np.radians(angle), island_margin=0.002, area_weight=0.0, correct_aspect=True, scale_to_bounds=False))
        if kind == 'slim':  # the projection's islands kept, each flattened again with the least stretch
            probe = _object(points, tris)
            edges = [tuple(sorted(e.vertices[:])) for e in probe.data.edges]
            _drop(probe)
            cuv = _uv_session(points, tris, lambda bpy, obj: bpy.ops.uv.unwrap(method='MINIMUM_STRETCH', fill_holes=False, correct_aspect=True, margin=0.001, iterations=30),
                              cuv=cuv, seams=_seams(edges, tris, cuv))
    cuv = mesh_ops.pack(points, tris, cuv, gutter, boost)  # each island at its texel density, laid on the skyline
    if alt.get('pack') == 'blender':  # the same islands at the same sizes, packed by their outlines; its best of a few ways (it is uneven)
        def spread(c):
            e1, e2 = c[:, 1] - c[:, 0], c[:, 2] - c[:, 0]
            return float(np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]).sum())
        tries = [cuv] + [_uv_session(points, tris, lambda bpy, obj: bpy.ops.uv.pack_islands(
            udim_source='CLOSEST_UDIM', rotate=True, rotate_method=turn, scale=True, merge_overlap=False, margin_method='FRACTION', margin=gutter / 2, shape_method=shape), cuv=cuv)
            for turn, shape in (('ANY', 'CONCAVE'), ('CARDINAL', 'CONCAVE'), ('AXIS_ALIGNED', 'CONCAVE'), ('ANY', 'CONVEX'))]  # (its margin is about each island: half the gutter)
        tries = [c for c in tries if np.isfinite(c).all() and c.min() >= 0 and c.max() <= 1]
        print('  pack: the skyline and Blender\'s four ways fill ' + ', '.join(f'{100 * spread(c) / 2:.0f}%' for c in tries), flush=True)
        cuv = max(tries, key=spread)
    elif alt.get('pack', 'skyline') != 'skyline':
        raise SystemExit(f"--alt pack={alt['pack']}: not a way this file knows")
    return points, tris, cuv
