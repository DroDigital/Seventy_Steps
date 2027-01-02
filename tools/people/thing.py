"""
A small thing somebody works with (a trowel, a bucket), from the generator's file to the game: fewer faces, its real size and the frame a hand or a floor has it
by, in the generator's own picture.

    python3 -I tools/people/thing.py [<id> ...] [--raw <dir of the downloads>] [--out <dir>]

It writes public/people/things/<id>.s7m (the creatures' container, tools/creatures/s7m.py: one bone, one level) and public/people/textures/<id>.jpg: the picture as it
came, made smaller where the thing never fills so many dots of the screen, and otherwise untouched. The game reads both in src/render/personThings.ts; whose they are
stands in src/data/personThings.ts. The downloads are named by their checksum in sources.json, under `things`.
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent / 'creatures')]

import bpy  # noqa: E402
import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402

import s7m  # noqa: E402
from source import Source  # noqa: E402

PEOPLE = HERE.parents[1] / 'public' / 'people'


def trowel(p):
    """Along +y, the middle of its handle at 0, the butt below, the blade above, the face that carries the mortar to +z. The generator's: its point to -z, its face up."""
    x, y, z = p.T
    grip = z > 0.14
    at = np.array([x[grip].mean(), (y[grip].min() + y[grip].max()) / 2, 0.29])
    q = (p - at) * 0.38  # metres long
    return np.stack([q[:, 0], -q[:, 2], q[:, 1]], 1)


def bucket(p):
    """Standing on the floor, the board across it along x, the lump of mortar on the end of the board at +x."""
    x, y, z = p.T
    foot = y < 0.1
    middle = [(x[foot].min() + x[foot].max()) / 2, 0, (z[foot].min() + z[foot].max()) / 2]
    return (p - middle) * 0.42


def case(p):
    """Hung from the middle of its handle, which goes along x; the catch to +z, the lid up. One lower corner has been struck in: fingers go back to it, so it must be there to find."""
    x, y, z = p.T
    grip = y > 0.9
    at = np.array([(x[grip].min() + x[grip].max()) / 2, 0.967, (z[grip].min() + z[grip].max()) / 2])
    corner = np.array([0.44, 0.0, 0.4])  # at its left, in front
    far = np.linalg.norm((p - corner) * [1, 0.8, 1], axis=1) / 0.24
    dent = np.clip(1 - far, 0, 1) ** 1.5 * 0.12
    return (p + dent[:, None] * np.array([-0.62, 0.45, -0.64]) - at) * 0.385


THINGS = {
    # id: (its frame, faces, texels of its picture a side)
    'trowel': (trowel, 2200, 1024),
    'mortar_bucket': (bucket, 6500, 1024),
    'black_case': (case, 6500, 1024),
}


def lighter(points, tris, uv, faces):
    """Fewer faces: the edges that say least go first, and the seams of the unwrap stay where they are."""
    welded, one = np.unique(np.round(points / 1e-6).astype(np.int64), axis=0, return_inverse=True)
    one = one.reshape(-1)
    at = np.zeros((len(welded), 3))
    at[one] = points
    t = one[tris]
    whole = (t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])
    t, uv = t[whole], uv[whole]
    mesh = bpy.data.meshes.new('thing')
    mesh.from_pydata(at.tolist(), [], t.tolist())
    layer = mesh.uv_layers.new(name='uv')
    layer.data.foreach_set('uv', uv.reshape(-1))
    ob = bpy.data.objects.new('thing', mesh)
    bpy.context.scene.collection.objects.link(ob)
    less = ob.modifiers.new('less', 'DECIMATE')
    less.ratio = faces / len(t)
    less.use_collapse_triangulate = True
    done = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    done.calc_loop_triangles()
    n = len(done.loop_triangles)
    corners = np.zeros(n * 3, int)
    done.loop_triangles.foreach_get('loops', corners)
    names = np.zeros(len(done.loops), int)
    done.loops.foreach_get('vertex_index', names)
    out = np.zeros(len(done.vertices) * 3)
    done.vertices.foreach_get('co', out)
    laid = np.zeros(len(done.loops) * 2)
    done.uv_layers[0].data.foreach_get('uv', laid)
    return out.reshape(-1, 3), names[corners].reshape(-1, 3), laid.reshape(-1, 2)[corners].reshape(-1, 3, 2)


def shaded(points, tris, sharp=48):
    """A normal for each corner: the mean of the faces about its point that are turned less than `sharp` degrees from its own."""
    n = np.cross(points[tris[:, 1]] - points[tris[:, 0]], points[tris[:, 2]] - points[tris[:, 0]])
    unit = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    about = [[] for _ in points]
    for f, t in enumerate(tris):
        for v in t:
            about[v].append(f)
    limit = np.cos(np.radians(sharp))
    out = np.zeros((len(tris), 3, 3))
    for f, t in enumerate(tris):
        for c, v in enumerate(t):
            near = np.array(about[v])
            out[f, c] = n[near[unit[near] @ unit[f] > limit]].sum(0) if len(near) else unit[f]
    return out / np.maximum(np.linalg.norm(out, axis=2, keepdims=True), 1e-12)


def page(picture, side=128):
    """The small page the file holds: what the thing wears until its picture is in."""
    small = picture.resize((side, side), Image.LANCZOS).quantize(255)
    colours = np.array(small.getpalette()[:255 * 3], np.uint8).reshape(-1, 3)
    texels = np.asarray(small)
    used = int(texels.max()) + 1
    return np.concatenate([colours[:used], np.zeros((used, 1), np.uint8)], 1), texels


def made(name, raw, out):
    frame, faces, side = THINGS[name]
    row = json.loads((HERE / 'sources.json').read_text())['things'][name]
    path = Path(raw) / f'{row["selected"]}.glb'
    if not path.exists():
        path = Path(raw) / row['selected'] / f'{row["selected"]}.glb'
    if hashlib.sha256(path.read_bytes()).hexdigest() != row['sha256']:
        raise SystemExit(f'{name}: {path} is not the download sources.json names')
    body = Source(path)
    points, tris, uv = lighter(frame(body.P / body.k), body.T, body.UV, faces)
    if np.einsum('ij,ij->i', points[tris[:, 0]], np.cross(points[tris[:, 1]], points[tris[:, 2]])).sum() < 0:  # (a frame that mirrors it turns its faces inside out)
        tris, uv = tris[:, ::-1], uv[:, ::-1]
    normals = shaded(points, tris)
    rows = np.concatenate([points[tris].reshape(-1, 3), normals.reshape(-1, 3), uv.reshape(-1, 2)], 1)
    _, first, one = np.unique(np.round(rows, 5), axis=0, return_index=True, return_inverse=True)
    rows = rows[first]
    n = len(rows)
    lo, hi = rows[:, :3].min(0), rows[:, :3].max(0)
    box = [round(float(v), 5) for v in [*(lo - 1e-4), *(hi + 1e-4)]]
    blob = s7m.Blob()
    level = {'pos': rows[:, :3], 'nrm': rows[:, 3:6], 'uv': rows[:, 6:8], 'ao': np.ones(n), 'bi': np.zeros((n, 4), int), 'bw': np.tile([1.0, 0, 0, 0], (n, 1)), 'part': np.zeros(n, int),
             'tris': one.reshape(-1, 3)}
    picture = Image.open(io.BytesIO(body.picture)).convert('RGB')
    meta = {
        'id': name, 'plan': 'thing', 'height': round(float(hi[1] - lo[1]), 4), 'radius': round(float(np.linalg.norm(rows[:, :3], axis=1).max()), 4), 'box': box,
        'bones': [{'name': 'thing', 'parent': -1, 'at': [0, 0, 0]}], 'lods': [s7m.mesh_block(blob, level, box)], 'pages': [s7m.page_block(blob, 'base', *page(picture))], 'clips': [],
        'sheet': {'size': [side, side], 'grain': [side, side], 'pieces': [{'texture': name, 'at': [0, 0], 'size': [side, side]}], 'patches': [], 'from': 'people'},
    }
    for folder in ('things', 'textures'):
        (out / folder).mkdir(parents=True, exist_ok=True)
    (out / 'things' / f'{name}.s7m').write_bytes(s7m.pack(meta, blob))
    kept = out / 'textures' / f'{name}.jpg'
    if picture.width == side:
        kept.write_bytes(body.picture)
    else:
        picture.resize((side, side), Image.LANCZOS).save(kept, quality=93, subsampling=0)
    print(f'{name}: {len(tris)} faces of {len(body.T)}, {n} points; from {lo.round(3).tolist()} to {hi.round(3).tolist()} m; {kept.stat().st_size // 1000} kB of picture')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('ids', nargs='*')
    ap.add_argument('--raw', default=str(HERE / 'build'))
    ap.add_argument('--out', type=Path, default=PEOPLE)
    a = ap.parse_args()
    for name in a.ids or THINGS:
        made(name, a.raw, a.out)


if __name__ == '__main__':
    main()
