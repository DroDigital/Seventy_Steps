"""
The four eyes of the HUD's dial (docs/HUD.md "The four eyes"), one for each band of the mind, out of Tripo Studio's sculpts:

    python3 -I tools/eye/bake.py [lucid uneasy fractured unmoored]

It needs `pip install bpy numpy scipy pillow`, `npm ci`, and in tools/eye/build/ the exports that sources.json names (Studio: GLB, texture 2048). Half a
minute for all four; it writes public/eye/<band>.s7m, in the creatures' container (tools/creatures/s7m.py; the game's reader: src/render/instrument/eyeModels.ts).

What is done to a sculpt, and what is not. Its picture is the Studio's own, on the Studio's own unwrap, at half the size: nothing is painted over (the author,
2026-12-27). Its form is made true, because all four have to be one ball that turns behind one glass and one of them comes out of another: the middle is laid at the
origin, the pupil on +z, the radius is one, and what the Studio left flat (it sets an iris on the front like a button) is brought back to the round, while what
stands up from the skin, a vein, a crack's lip, a tentacle, keeps its height. Then it is thinned out by a collapse that leaves every point where it was sculpted.
"""
import hashlib
import io
import json
import struct
import subprocess
import sys
from pathlib import Path

import bpy  # noqa: F401  (mathutils comes with it: mesh_ops.occlusion casts its rays with that)
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
BUILD = HERE / 'build'
CREATURES = HERE.parent / 'creatures'
sys.path.insert(0, str(CREATURES))
import mesh_ops  # noqa: E402
import s7m  # noqa: E402

PAGE = 1024  # the picture's side in the game: an eye is two hundred points across on the largest screen, and its front has a third of the page
CELLS = 46  # the pieces an eye breaks into (src/render/instrument/eyeShaders.ts): small about the pupil, larger behind

# Where each looks (degrees right and up from the Studio's own front), how far from the middle its pupil and its iris end (degrees as they are sculpted), and how many triangles it keeps.
EYES = {
    'lucid': {'looks': (0.0, 1.5), 'pupil': 14.0, 'limbus': 31.0, 'tris': 22000},
    'uneasy': {'looks': (-4.5, 4.5), 'pupil': 14.5, 'limbus': 34.0, 'tris': 26000},
    'fractured': {'looks': (1.5, 3.0), 'pupil': 13.2, 'limbus': 32.0, 'tris': 28000},
    # (the small eyes that have opened in it: about where each lies, degrees right and up from its front; `watchers` finds its middle and its width)
    'unmoored': {
        'looks': (-0.8, 1.9), 'pit': 31.0, 'tris': 34000,
        'watchers': [(-40, 23), (-46, 2), (-44, -20), (18, 53), (46, 10), (41, -9), (41, -30), (2, -55), (-120, -5)],
    },
}


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def read(name):
    """The export's points in the game's axes (+y up, +z ahead), its triangles, its uv (v down) and its picture."""
    source = json.loads((HERE / 'sources.json').read_text())['eyes'][name]
    path, plain = BUILD / f'{name}.glb', BUILD / f'{name}.plain.glb'
    if not path.exists():
        raise SystemExit(f"{path} is not here: export model {source['model_id']} from the Studio as a GLB, texture 2048")
    if hashlib.sha256(path.read_bytes()).hexdigest() not in (source['sha256'], source['again']):
        raise SystemExit(f'{path} is not the export sources.json records (the Studio writes a model in other bytes at each export: if it is the same model, record this one)')
    if not plain.exists() or plain.stat().st_mtime < path.stat().st_mtime:
        subprocess.run(['node', str(CREATURES / 'glb_plain.mjs'), str(path), str(plain)], check=True, stdout=subprocess.DEVNULL)
    with plain.open('rb') as f:
        f.seek(12)
        length, _ = struct.unpack('<II', f.read(8))
        glb = json.loads(f.read(length))
        f.read(8)
        data = f.read()

    def view(i):
        v = glb['bufferViews'][i]
        at = v.get('byteOffset', 0)
        return data[at:at + v['byteLength']]

    def array(i, width):
        a = glb['accessors'][i]
        dtype = {5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']]
        return np.frombuffer(view(a['bufferView']), dtype, count=a['count'] * width, offset=a.get('byteOffset', 0)).reshape(-1, width)
    node, = [n for n in glb['nodes'] if 'mesh' in n]
    prim, = glb['meshes'][node['mesh']]['primitives']
    points = array(prim['attributes']['POSITION'], 3).astype(float) + node.get('translation', [0, 0, 0])
    tex = glb['materials'][prim['material']]['pbrMetallicRoughness']['baseColorTexture']['index']
    picture = Image.open(io.BytesIO(view(glb['images'][glb['textures'][tex]['source']]['bufferView']))).convert('RGB')
    return points[:, [2, 1, 0]] * [-1, 1, 1], array(prim['indices'], 1).reshape(-1, 3).astype(np.int64), array(prim['attributes']['TEXCOORD_0'], 2).astype(float), picture


def areas(points, tris):
    """How much of the skin each point stands for."""
    size = np.linalg.norm(np.cross(points[tris[:, 1]] - points[tris[:, 0]], points[tris[:, 2]] - points[tris[:, 0]]), axis=1) / 6
    out = np.zeros(len(points))
    for k in range(3):
        np.add.at(out, tris[:, k], size)
    return np.maximum(out, 1e-12)


def ball(points):
    """The middle and the radius of the sphere most of the points lie on."""
    keep = np.ones(len(points), bool)
    for _ in range(14):
        rows = np.column_stack([2 * points[keep], np.ones(keep.sum())])
        s = np.linalg.lstsq(rows, (points[keep] ** 2).sum(1), rcond=None)[0]
        middle, radius = s[:3], np.sqrt(s[3] + s[:3] @ s[:3])
        off = np.abs(np.linalg.norm(points - middle, axis=1) - radius)
        keep = off < max(0.012 * radius, np.quantile(off, 0.55))
    return middle, radius


def turned(points, looks):
    """The points with the way it looks brought to +z, upright."""
    right, up = np.radians(looks)
    z = np.array([np.sin(right) * np.cos(up), np.sin(up), np.cos(right) * np.cos(up)])
    x = np.cross([0, 1, 0], z)
    x /= np.linalg.norm(x)
    return points @ np.column_stack([x, np.cross(z, x), z])


def directions(n):
    """`n` directions spread evenly over the sphere."""
    i = np.arange(n) + 0.5
    z, turn = 1 - 2 * i / n, np.pi * (1 + 5 ** 0.5) * i
    r = np.sqrt(1 - z * z)
    return np.column_stack([r * np.cos(turn), r * np.sin(turn), z])


def even(d, values, weight, wide, at=None):
    """`values` over the directions `d`, smoothed over `wide` degrees, read at `at` (at `d` itself if none is given)."""
    knots = directions(5000)
    tree = cKDTree(d)
    s = np.radians(wide)
    out = np.zeros(len(knots))
    for i, near in enumerate(tree.query_ball_point(knots, 2.6 * s)):
        if near:
            w = weight[near] * np.exp(-((d[near] - knots[i]) ** 2).sum(1) / (2 * s * s))
            out[i] = (w @ values[near]) / w.sum()
        else:
            out[i] = np.nan
    good = ~np.isnan(out)
    far, near = cKDTree(knots[good]).query(d if at is None else at, 6)
    w = 1 / np.maximum(far, 1e-6) ** 2
    return (out[good][near] * w).sum(1) / w.sum(1)


def human(points, weight, eye):
    """A person's eye made true: the ball round, the iris let into it a little hollow under where the cornea stands, the step about it gone."""
    rad = np.linalg.norm(points, axis=1)
    d = points / rad[:, None]
    a = np.arccos(np.clip(d[:, 2], -1, 1))
    limbus = np.radians(eye['limbus'])
    relief = np.clip(rad - even(d, rad, weight, 5.0), -0.035, 0.05)
    relief *= 1 - 0.55 * smooth(limbus * 1.02, limbus * 0.9, a) - np.exp(-(((a - limbus * 1.12) / (limbus * 0.16)) ** 2))  # (nothing of the step; half of the iris's own)
    out = rad * np.sin(a)  # how far from the axis it was sculpted: the button and its edge keep to that, the rest is told by its direction
    out += (np.sin(a) - out) * smooth(limbus * 1.2, limbus * 1.55, a) * (a < np.pi / 2)
    edge = float(np.interp(limbus, np.sort(a), np.maximum.accumulate((rad * np.sin(a))[np.argsort(a)])))
    lie = np.sqrt(1 - edge * edge) - 0.012
    b = np.where(a < limbus * 1.55, np.arcsin(np.clip(out, 0, 1)), a)
    r = np.ones(len(points)) + np.maximum(relief, -0.03)
    round_ = np.column_stack([np.sin(b) * np.cos(np.arctan2(d[:, 1], d[:, 0])), np.sin(b) * np.sin(np.arctan2(d[:, 1], d[:, 0])), np.cos(b)]) * r[:, None]
    inside = (out < edge) & (a < np.pi / 2)
    share = np.clip(out / edge, 0, 1)
    dish = np.column_stack([out * np.cos(np.arctan2(d[:, 1], d[:, 0])), out * np.sin(np.arctan2(d[:, 1], d[:, 0])), lie + 0.055 * (1 - share ** 2) + relief])
    k = smooth(1.0, 0.94, share)[:, None] * inside[:, None]
    ratio = np.tan(np.radians(eye['pupil'])) / np.tan(limbus)
    return round_ * (1 - k) + dish * k, {'pupil': round(float(edge * ratio), 4), 'limbus': round(edge, 4)}


def abyss(points, weight, eye):
    """What is left at the end: the front brought to the round, the pit and all that stands on the ball with it."""
    rad = np.linalg.norm(points, axis=1)
    d = points / rad[:, None]
    a = np.degrees(np.arccos(np.clip(d[:, 2], -1, 1)))
    skin = (a > eye['pit']) & (rad > 0.72) & (rad < 1.06)
    low = even(d[skin], rad[skin], weight[skin], 9.0, at=d)
    return points / low[:, None], {'pit': round(float(np.sin(np.radians(eye['pit']))), 4)}


def pieces(seed=11):
    """The middles of the cells it breaks into: many about the pupil, few behind."""
    rng = np.random.default_rng(seed)
    out = [np.array([0.02, -0.03, 1.0])]
    size = lambda v: 0.62 + 0.75 * (1 - v[2]) / 2  # noqa: E731
    while len(out) < CELLS:
        tries = rng.normal(size=(90, 3))
        tries /= np.linalg.norm(tries, axis=1, keepdims=True)
        tries = tries[rng.random(90) < 0.28 + 0.72 * (tries[:, 2] > -0.2)]
        away = np.array([min(np.linalg.norm(t - o) / (size(t) + size(o)) for o in out) for t in tries])
        out.append(tries[int(away.argmax())])
    out = np.array(out)
    return out / np.linalg.norm(out, axis=1, keepdims=True)


def cell_of(d, middles):
    """Which cell each direction lies in, the borders between them jagged as a glaze breaks."""
    def crooked(v, k):
        return np.sin(v @ [7.1, 3.3, -5.7] * k + 1.3) + np.sin(v @ [-4.9, 8.3, 2.9] * k + 4.1) + 0.6 * np.sin(v @ [12.7, -9.1, 10.3] * k + 0.7)
    bent = d + 0.035 * np.column_stack([crooked(d, 1.0), crooked(d[:, [1, 2, 0]], 1.1), crooked(d[:, [2, 0, 1]], 0.9)])
    return cKDTree(middles).query(bent)[1]


def watchers(seeds, points, uv, weight, picture):
    """The small eyes that have opened in it: where the middle of each lies, and how wide its white is. They are the palest things on the skin."""
    d = points / np.linalg.norm(points, axis=1, keepdims=True)
    tex = np.asarray(picture)
    side = len(tex)
    pale = tex[np.clip((uv[:, 1] * side).astype(int), 0, side - 1), np.clip((uv[:, 0] * side).astype(int), 0, side - 1)].min(1) > 50
    out = []
    for right, up in np.radians(seeds):
        middle = np.array([np.sin(right) * np.cos(up), np.sin(up), np.cos(right) * np.cos(up)])
        for reach in (0.2, 0.16, 0.13, 0.13):
            near = np.flatnonzero(pale & (np.linalg.norm(d - middle, axis=1) < reach))
            middle = (d[near] * weight[near, None]).sum(0)
            middle /= np.linalg.norm(middle)
        off = np.linalg.norm(d[near] - middle, axis=1)
        out.append([*middle.round(4).tolist(), round(float(np.quantile(off, 0.9)), 4)])
    return out


def thin(name, points, normals, uv, weight, tris, target):
    src, out = BUILD / f'{name}.in.bin', BUILD / f'{name}.out.bin'
    with src.open('wb') as f:
        f.write(struct.pack('<II', len(points), len(tris)))
        f.write(np.column_stack([points, normals, uv, weight]).astype('<f4').tobytes())
        f.write(tris.astype('<u4').tobytes())
    print('  ', subprocess.run(['node', str(HERE / 'thin.mjs'), str(src), str(out), str(target)], check=True, capture_output=True, text=True).stdout.strip())
    raw = np.frombuffer(out.read_bytes(), '<u4')
    src.unlink()
    out.unlink()
    return raw[1:].reshape(-1, 3).astype(np.int64)


def bake(name):
    eye = EYES[name]
    print(name)
    points, tris, uv, picture = read(name)
    middle, radius = ball(points)
    points = turned((points - middle) / radius, eye['looks'])
    weight = areas(points, tris)
    is_abyss = 'pit' in eye
    points, told = (abyss if is_abyss else human)(points, weight, eye)
    if is_abyss:
        told['watchers'] = watchers(eye['watchers'], points, uv, weight, picture)
        print('   small eyes, their width:', [w[3] for w in told['watchers']])
    _, one = np.unique(np.round(points, 5), axis=0, return_inverse=True)  # (the Studio's seams part a point in two: they share one way of facing)
    one = one.ravel()
    welded = np.zeros((one.max() + 1, 3))
    welded[one] = points
    normals = mesh_ops.normals(welded, one[tris])[one]
    d = points / np.linalg.norm(points, axis=1, keepdims=True)
    front = smooth(-0.1, 0.75, d[:, 2])
    left = thin(name, points, normals, uv, 1 + 1.6 * front, tris, eye['tris'])
    used, back = np.unique(left, return_inverse=True)
    points, normals, uv, left = points[used], normals[used], uv[used], back.reshape(-1, 3)

    middles = pieces()
    centre = points[left].mean(1)
    cell = cell_of(centre / np.linalg.norm(centre, axis=1, keepdims=True), middles)  # a triangle is of one piece, and a piece has its own points, so that it may fall
    key, corner = np.unique(np.column_stack([left.reshape(-1), np.repeat(cell, 3)]), axis=0, return_inverse=True)
    _, place = np.unique(np.round(points[key[:, 0]], 5), axis=0, return_inverse=True)
    pairs = np.unique(np.column_stack([place.ravel(), key[:, 1]]), axis=0)
    border = np.bincount(pairs[:, 0])[place.ravel()] > 1
    points, normals, uv, part, left = points[key[:, 0]], normals[key[:, 0]], uv[key[:, 0]], key[:, 1], corner.reshape(-1, 3)
    open_ = mesh_ops.occlusion(points, normals, left, rays=26, reach=0.3)

    page = picture.resize((PAGE, PAGE), Image.LANCZOS)
    packed = io.BytesIO()
    page.save(packed, 'WEBP', quality=93, method=6)
    whose = np.zeros((len(points), 4))  # (a creature's bones: here the small eye a point belongs to, from one up, and whether it lies on the border of a piece)
    whose[:, 1] = border * 255
    ahead = points / np.linalg.norm(points, axis=1, keepdims=True)
    for i, (*at, wide) in enumerate(told.get('watchers', [])):
        whose[np.linalg.norm(ahead - at, axis=1) < wide * 1.6, 0] = i + 1

    box = np.concatenate([points.min(0), points.max(0)])
    blob = s7m.Blob()
    n = len(points)
    lod = {'pos': points, 'nrm': normals, 'uv': np.column_stack([uv[:, 0], 1 - uv[:, 1]]), 'ao': open_, 'bi': whose, 'bw': np.tile([1.0, 0, 0, 0], (n, 1)), 'part': part, 'tris': left}
    meta = {
        'id': name, 'plan': 'eye', 'height': 2, 'radius': 1, 'box': box.round(5).tolist(), 'bones': [{'name': 'ball', 'parent': -1, 'at': [0, 0, 0]}],
        'lods': [s7m.mesh_block(blob, lod, box)], 'pages': [], 'clips': [],
        'eye': {**told, 'cells': middles.round(4).tolist(), 'picture': {'type': 'image/webp', 'size': PAGE, 'bytes': len(packed.getvalue()), 'at': blob.add(np.frombuffer(packed.getvalue(), np.uint8))}},
    }
    data = s7m.pack(meta, blob)
    assert not s7m.TOKEN.search(data), 'its bytes spell what a host reads as a secret: change the quality of the picture'
    out = ROOT / 'public' / 'eye' / f'{name}.s7m'
    out.parent.mkdir(exist_ok=True)
    out.write_bytes(data)
    print(f"   {n} points, {len(left)} triangles, picture {len(packed.getvalue()) // 1024} KB, file {len(data) // 1024} KB, {({k: v for k, v in told.items() if k != 'watchers'})}")


if __name__ == '__main__':
    for eye_ in sys.argv[1:] or EYES:
        bake(eye_)
