"""
A far level of detail for a body whose surface is full of handles (2026-12-08): a Tripo body's strands of hair and flakes of mud make
loops, and a collapse can take no triangle off a loop, so it stalls far above its target (the cultist's stopped at 2,382 of 1,150:
a genus of about 200). Such a level is closed first by Blender's voxel remesh, which fills a loop narrower than a voxel, and then
collapsed; mesh_ops.lighter gives its corners the page's uv where they lie on the finer level. A body whose collapse reaches its target
is collapsed as it was, untouched.

2026-12-09: closed at the finest voxel of a ladder at which the collapse reaches its target (6 mm first: the strands' clumps and the
fingers kept, where 2.2 cm left the hair one smooth mass), and a level may be closed whether or not the bare collapse stalls (`close`:
the cultist's middle level reached its count, but its loops held most of its triangles and its limbs were slabs).
"""

from __future__ import annotations

VOXELS = (0.006, 0.008, 0.011, 0.015, 0.022)  # metres, the finest first: the widest closes a strand's gap and a flake's, narrower than a finger


def collapse(points, tris, target_tris, close=False, voxels=VOXELS, slack=1.1):
    """`points`, `tris` collapsed to about `target_tris`; closed by voxels first if `close`, or if the collapse alone stalls above `slack`
    times it: at the finest voxel at which the collapse then reaches it (else the widest)."""
    import mesh_ops as mo
    if not close:
        p2, t2 = _collapsed(mo, points, tris, target_tris)
        if len(t2) <= target_tris * slack:
            return p2, t2
    for voxel in voxels:
        p2, t2 = _collapsed(mo, *_closed(mo, points, tris, voxel), target_tris)
        if len(t2) <= target_tris * slack:
            break
    return p2, t2


def _closed(mo, points, tris, voxel):
    obj = mo._object(points, tris)
    obj.data.remesh_voxel_size = voxel
    bpy = mo._bpy()
    with bpy.context.temp_override(object=obj, active_object=obj, selected_objects=[obj]):
        bpy.ops.object.voxel_remesh()
    out = mo._read(obj)
    mo._drop(obj)
    return out


def _collapsed(mo, points, tris, target_tris):
    obj = mo._object(points, tris)
    dec = obj.modifiers.new('dec', 'DECIMATE')
    dec.decimate_type = 'COLLAPSE'
    dec.ratio = min(1.0, target_tris / max(len(tris), 1))
    mo._apply(obj, dec)
    out = mo._read(obj)
    mo._drop(obj)
    return out
