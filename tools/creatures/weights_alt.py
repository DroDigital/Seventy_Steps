"""
Other ways to weight a creature's skin, tried against the first ghoul's (docs/CREATURE_MODELS.md, "What a full Blender adds";
build.py --alt weights=smooth|heat). With none named the build never reads this file.

    smooth   the clay's weights eased along the mesh's own edges (numpy)
    heat     Blender's automatic weights, by bone heat (any bpy)
"""

from __future__ import annotations

import numpy as np

from mesh_ops import _bpy, _drop, _object


def weights(kind, sk, points, tris, bi, bw, free, limit=4):
    """A vertex's bones and weights another way, from the clay's (`bi`, `bw`); `free` marks the vertices that are not fixed to one bone."""
    n, bones = len(points), len(sk.names)
    dense = np.zeros((n, bones))
    np.add.at(dense, (np.repeat(np.arange(n), bi.shape[1]), bi.reshape(-1)), bw.reshape(-1))
    if kind == 'smooth':
        dense = _eased(dense, tris, free)
    elif kind == 'heat':
        dense = _heat(sk, points, tris, dense, free)
    else:
        raise SystemExit(f'--alt weights={kind}: not a way this file knows')
    order = np.argsort(-dense, 1)[:, :limit]
    top = np.take_along_axis(dense, order, 1)
    top[top < 0.02] = 0.0
    top /= top.sum(1, keepdims=True)
    return order.astype(np.uint8), top


def _eased(dense, tris, free, rounds=4, share=0.5):
    """Each vertex takes half its neighbours' weights, a few times over: a fold's weights fall over a few rings, never across a gap."""
    e = np.concatenate([tris[:, [0, 1]], tris[:, [1, 2]], tris[:, [2, 0]]])
    e = np.unique(np.sort(e, 1), axis=0)
    e = e[free[e[:, 0]] & free[e[:, 1]]]
    for _ in range(rounds):
        total, count = np.zeros_like(dense), np.zeros(len(dense))
        np.add.at(total, e[:, 0], dense[e[:, 1]])
        np.add.at(total, e[:, 1], dense[e[:, 0]])
        np.add.at(count, e[:, 0], 1)
        np.add.at(count, e[:, 1], 1)
        has = count > 0
        dense[has] = (1 - share) * dense[has] + share * total[has] / count[has, None]
    return dense


def _heat(sk, points, tris, dense, free):
    """Blender's automatic weights (bone heat) for the body; a vertex it finds nothing for keeps the clay's."""
    bpy = _bpy()
    keep = np.nonzero(free)[0]
    remap = np.full(len(points), -1)
    remap[keep] = np.arange(len(keep))
    body = tris[free[tris].all(1)]
    obj = _object(points[keep], remap[body], 'body')
    arm = bpy.data.armatures.new('rig')
    rig = bpy.data.objects.new('rig', arm)
    bpy.context.scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    with bpy.context.temp_override(object=rig, active_object=rig, selected_objects=[rig], selected_editable_objects=[rig]):
        bpy.ops.object.mode_set(mode='EDIT')
        made = {}
        for i, name in enumerate(sk.names):
            b = arm.edit_bones.new(name)
            kids = sk.children(i)
            tail = sk.tail.get(name, sk.head[kids[0]] if kids else sk.head[i] + [0.0, 0.05, 0.0])
            if np.linalg.norm(tail - sk.head[i]) < 1e-4:
                tail = sk.head[i] + [0.0, 0.05, 0.0]
            b.head, b.tail = sk.head[i], tail
            if sk.parent[i] >= 0:
                b.parent = made[sk.parent[i]]
            b.use_deform = sk.parent[i] >= 0 and bool(dense[free, i].sum() > 0)  # (only the bones the clay gives hide to)
            made[i] = b
        bpy.ops.object.mode_set(mode='OBJECT')
    with bpy.context.temp_override(object=rig, active_object=rig, selected_objects=[obj, rig], selected_editable_objects=[obj, rig]):
        bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    index = {g.index: sk.index(g.name) for g in obj.vertex_groups}
    found = np.zeros((len(keep), len(sk.names)))
    for v in obj.data.vertices:
        for g in v.groups:
            found[v.index, index[g.group]] = g.weight
    _drop(obj)
    bpy.data.objects.remove(rig)
    bpy.data.armatures.remove(arm)
    ok = found.sum(1) > 1e-6
    print(f'  bone heat: {int((~ok).sum())} of {len(keep)} vertices found no bone and keep the clay\'s weights', flush=True)
    out = dense.copy()
    out[keep[ok]] = found[ok] / found[ok].sum(1, keepdims=True)
    return out
