"""
A far level of detail for a body whose surface is full of handles (2026-12-08): a Tripo body's strands of hair and flakes of mud make
loops, and a collapse can take no triangle off a loop, so it stalls far above its target (the cultist's stopped at 2,382 of 1,150:
a genus of about 200). Such a level is closed first by Blender's voxel remesh, which fills a loop narrower than a voxel, and then
collapsed; mesh_ops.lighter gives its corners the page's uv where they lie on the finer level. A body whose collapse reaches its target
is collapsed as it was, untouched.
"""

from __future__ import annotations

VOXEL = 0.022  # metres: wider than a strand's gap and a flake's, narrower than a finger


def collapse(points, tris, target_tris, voxel=VOXEL, slack=1.1):
    """`points`, `tris` collapsed to about `target_tris`; closed by voxels first if the collapse alone stalls above `slack` times it."""
    import mesh_ops as mo
    p2, t2 = _collapsed(mo, points, tris, target_tris)
    if len(t2) <= target_tris * slack:
        return p2, t2
    obj = mo._object(points, tris)
    obj.data.remesh_voxel_size = voxel
    bpy = mo._bpy()
    with bpy.context.temp_override(object=obj, active_object=obj, selected_objects=[obj]):
        bpy.ops.object.voxel_remesh()
    closed = mo._read(obj)
    mo._drop(obj)
    return _collapsed(mo, *closed, target_tris)


def _collapsed(mo, points, tris, target_tris):
    obj = mo._object(points, tris)
    dec = obj.modifiers.new('dec', 'DECIMATE')
    dec.decimate_type = 'COLLAPSE'
    dec.ratio = min(1.0, target_tris / max(len(tris), 1))
    mo._apply(obj, dec)
    out = mo._read(obj)
    mo._drop(obj)
    return out
