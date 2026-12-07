"""
A body generated with Tripo AI (docs/CREATURE_MODELS.md §5; docs/ASSETS.md) brought to the creature tools: its dense mesh, its texture,
and the skeleton and weights Tripo's own rigging gave it, as plain arrays in the creature's work folder, which is never committed
(the download is not put in the repository; only what build.py bakes from it is):

    node tools/creatures/glb_plain.mjs <download.glb> <plain.glb>          (Tripo's glb is meshopt-packed; Blender's importer wants it plain)
    python3 -I tools/creatures/tripo_body.py <id> <plain.glb> [--page 2048]   -> tools/creatures/build/<id>/body.npz

The glb is the rigged model's (tripo_rig_model, its native download). The arrays are in the game's axes (its left +x, up +y, ahead
+z), feet on the ground, in the download's own size (a creature's module grows it: tripo.py). Run with -I: it reads a download.
A body no biped's rig fits (the Horror at Martin's Beach: a fish) is brought unrigged, its skeleton the module's own: `--ahead x` names
the download's axis its head points along (Blender's, after the import: x, -x, y or -y), and no bones or weights are kept.
"""

from __future__ import annotations

import argparse
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('creature')
    ap.add_argument('glb')
    ap.add_argument('--page', type=int, default=2048, help='the texture kept at most this many texels square')
    ap.add_argument('--ahead', help='an unrigged body: the axis its head points along (x, -x, y, -y)')
    a = ap.parse_args()
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=a.glb)
    arm = next((o for o in bpy.data.objects if o.type == 'ARMATURE'), None)
    meshes = [o for o in bpy.data.objects if o.type == 'MESH' and len(o.vertex_groups)]
    if a.ahead:
        meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    if (arm is None and not a.ahead) or not meshes:
        raise SystemExit('no rigged mesh in it: give the download of the rigged model (tripo_rig_model), or --ahead for an unrigged body')
    ob = max(meshes, key=lambda o: len(o.data.vertices))
    me = ob.data
    world = np.array(ob.matrix_world)
    p = np.array([v.co[:] for v in me.vertices]) @ world[:3, :3].T + world[:3, 3]
    me.calc_loop_triangles()
    tris = np.array([t.vertices[:] for t in me.loop_triangles], np.int32)
    loops = np.array([t.loops[:] for t in me.loop_triangles])
    uv = np.array([d.uv[:] for d in me.uv_layers[0].data], np.float32)[loops]
    if a.ahead:
        return _unrigged(a, p, tris, uv)
    aw = np.array(arm.matrix_world)
    names = [b.name for b in arm.data.bones]
    parent = [names.index(b.parent.name) if b.parent else -1 for b in arm.data.bones]
    head = np.array([b.head_local[:] for b in arm.data.bones]) @ aw[:3, :3].T + aw[:3, 3]
    tail = np.array([b.tail_local[:] for b in arm.data.bones]) @ aw[:3, :3].T + aw[:3, 3]
    group = {g.index: names.index(g.name) for g in ob.vertex_groups if g.name in names}
    si, sw = np.zeros((len(p), 4), np.int16), np.zeros((len(p), 4), np.float32)
    for i, v in enumerate(me.vertices):
        top = sorted(((g.weight, group[g.group]) for g in v.groups if g.group in group), reverse=True)[:4]
        for k, (w, b) in enumerate(top):
            si[i, k], sw[i, k] = b, w
    sw /= np.maximum(sw.sum(1, keepdims=True), 1e-9)

    # the game's axes from the body itself: up is Blender's z; ahead is the way the toes point; its left is up x ahead
    at = lambda n: head[names.index(n)]  # noqa: E731
    ahead = (at('L_ToeBase') + at('R_ToeBase') - at('L_Foot') - at('R_Foot')) * [1.0, 1.0, 0.0]
    ahead /= np.linalg.norm(ahead)
    ahead = np.round(ahead)  # (Tripo stands its models square to an axis)
    up = np.array([0.0, 0.0, 1.0])
    left = np.cross(up, ahead)
    if (at('L_Upperarm') - at('R_Upperarm')) @ left < 0:
        raise SystemExit("its L_ bones are on its right: not a rig this tool knows")
    axes = np.stack([left, up, ahead])
    floor = float((p @ up).min())
    turn = lambda q: q @ axes.T - [0.0, floor, 0.0]  # noqa: E731
    p, head, tail = turn(p), turn(head), turn(tail)

    px = _page(a)
    _save(a, p, tris, uv, px, names=np.array(names), parent=np.array(parent), head=head, tail=tail, SI=si, SW=sw)


def _page(a):
    """The download's texture, row 0 at the top, at most `--page` texels square."""
    import bpy
    img = max((i for i in bpy.data.images if i.size[0] > 0), key=lambda i: i.size[0])
    w, h = img.size
    px = (np.array(img.pixels[:], np.float32).reshape(h, w, 4)[::-1, :, :3] * 255 + 0.5).astype(np.uint8)  # (row 0 at the top)
    if max(w, h) > a.page:
        from PIL import Image
        px = np.array(Image.fromarray(px).resize((a.page, a.page), Image.LANCZOS))
    return px


def _unrigged(a, p, tris, uv):
    """A body without Tripo's rig: turned so its head is ahead (+z) and its back up, its lowest point on the ground."""
    ahead = {'x': (1.0, 0.0, 0.0), '-x': (-1.0, 0.0, 0.0), 'y': (0.0, 1.0, 0.0), '-y': (0.0, -1.0, 0.0)}[a.ahead]
    up = np.array([0.0, 0.0, 1.0])
    axes = np.stack([np.cross(up, ahead), up, np.array(ahead)])
    p = p @ axes.T
    p[:, 1] -= p[:, 1].min()
    _save(a, p, tris, uv, _page(a), names=np.array([], str))


def _save(a, p, tris, uv, px, **rig):
    work = os.path.join(HERE, 'build', a.creature)
    os.makedirs(work, exist_ok=True)
    out = os.path.join(work, 'body.npz')
    np.savez_compressed(out, P=p.astype(np.float32), T=tris, UV=uv, tex=px, **rig)
    print(f'{out}: {len(p)} points, {len(tris)} triangles, {len(rig.get("names", []))} bones, a {px.shape[1]} px texture; {p[:, 1].max():.3f} high, '
          f'{np.ptp(p[:, 0]):.3f} across, {np.ptp(p[:, 2]):.3f} deep')


if __name__ == '__main__':
    sys.exit(main())
