"""
The sculpts among the realms' wonders (docs/SKIES.md, Part II), out of Tripo Studio:

    python3 -I tools/wonders/bake.py [dream_fungi foxfire lamp_flower celebrant gardens | skunk_cabbage nurse_log ...]

It needs `pip install bpy numpy scipy pillow`, `npm ci`, and in tools/wonders/build/ the exports that sources.json names (tools/wonders/fetch.mjs). Some twenty seconds each; it writes
public/wonders/<name>.s7m, in the creatures' container (tools/creatures/s7m.py; the game's reader: src/render/wonders/sculpts.ts).

A sculpt keeps the Studio's own picture on the Studio's own unwrap (the author, 2026-12-27). What is done to it is what lets it live: its fungi are told from one another so that each
cluster may have them taller, shorter or not at all; the flower's petals are each laid out along their own middle line, so that they can arch shut; the lantern hangs from its ring. Then it is
thinned out (tools/eye/thin.mjs), which leaves every point where it was sculpted: once for near, once for far.

What merely stands in a land's planting (STANDS; docs/FLORA.md) is told nothing but how high it is and how far each point of it gives to the wind.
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
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components, dijkstra

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
BUILD = HERE / 'build'
CREATURES = HERE.parent / 'creatures'
sys.path.insert(0, str(CREATURES))
import mesh_ops  # noqa: E402
import s7m  # noqa: E402


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


class Sculpt:
    """The export's points in the game's axes (+y up, +z ahead), its triangles, its uv (v down), its picture and the picture's colour at each point; and the same skin with its seams closed."""

    def __init__(self, name):
        source = json.loads((HERE / 'sources.json').read_text())['sculpts'][name]
        path, plain = BUILD / f'{name}.glb', BUILD / f'{name}.plain.glb'
        if not path.exists():
            raise SystemExit(f"{path} is not here: export model {source['model_id']} from the Studio as a GLB, texture 1024 (tools/wonders/fetch.mjs)")
        if hashlib.sha256(path.read_bytes()).hexdigest() != source['sha256']:
            print(f'   {path.name} is not the export sources.json records: the Studio writes a model in other bytes at each export; look at the result')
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
        self.picture = Image.open(io.BytesIO(view(glb['images'][glb['textures'][tex]['source']]['bufferView']))).convert('RGB')
        self.points = points[:, [2, 1, 0]] * [-1, 1, 1]
        self.tris = array(prim['indices'], 1).reshape(-1, 3).astype(np.int64)
        self.uv = array(prim['attributes']['TEXCOORD_0'], 2).astype(float)
        page = np.asarray(self.picture).astype(float) / 255
        side = len(page)
        self.colour = page[np.clip((self.uv[:, 1] * side).astype(int), 0, side - 1), np.clip((self.uv[:, 0] * side).astype(int), 0, side - 1)]
        _, one = np.unique(np.round(self.points, 5), axis=0, return_inverse=True)
        self.one = one.ravel()
        self.count = self.one.max() + 1
        self.skin = self.shut(self.points)
        self.hue = self.shut(self.colour)
        self.faces = self.one[self.tris]
        a = np.concatenate([self.faces[:, [0, 1]], self.faces[:, [1, 2]], self.faces[:, [2, 0]]])
        a = np.unique(np.sort(a, 1), axis=0)
        a = a[a[:, 0] != a[:, 1]]
        far = np.linalg.norm(self.skin[a[:, 0]] - self.skin[a[:, 1]], axis=1) + 1e-9
        self.ways = coo_matrix((np.r_[far, far], (np.r_[a[:, 0], a[:, 1]], np.r_[a[:, 1], a[:, 0]])), shape=(self.count, self.count)).tocsr()
        self.next = self.ways.copy()
        self.next.data[:] = 1
        self.many = np.maximum(np.asarray(self.next.sum(1)).ravel(), 1)
        self.normals = mesh_ops.normals(self.skin, self.faces)

    def shut(self, values):
        out = np.zeros((self.count, *values.shape[1:]))
        out[self.one] = values
        return out

    def eased(self, v, rounds):
        for _ in range(rounds):
            v = 0.5 * v + 0.5 * (self.next @ v) / self.many
        return v

    def pieces(self, mask, least):
        """The joined pieces of what `mask` takes, the largest first."""
        at = np.flatnonzero(mask)
        _, label = connected_components(self.next[mask][:, mask], False)
        sizes = np.bincount(label)
        return [at[label == i] for i in np.argsort(-sizes) if sizes[i] >= least]

    def nearest(self, pieces, among):
        """For each point that `among` takes, the piece it lies nearest to along the skin."""
        where = np.flatnonzero(among)
        back = np.full(self.count, -1)
        back[where] = np.arange(len(where))
        ways = self.ways[among][:, among]
        far = np.stack([dijkstra(ways, False, back[p[back[p] >= 0]], min_only=True) for p in pieces])
        out = np.full(self.count, -1)
        out[where] = np.where(np.isfinite(far.min(0)), far.argmin(0), -1)
        return out


def thin(name, points, normals, uv, weight, tris, target, loose=False):
    src, out = BUILD / f'{name}.in.bin', BUILD / f'{name}.out.bin'
    with src.open('wb') as f:
        f.write(struct.pack('<II', len(points), len(tris)))
        f.write(np.column_stack([points, normals, uv, weight]).astype('<f4').tobytes())
        f.write(tris.astype('<u4').tobytes())
    print('  ', subprocess.run(['node', str(HERE.parent / 'eye' / 'thin.mjs'), str(src), str(out), str(target), *(['loose'] if loose else [])], check=True, capture_output=True, text=True).stdout.strip())
    raw = np.frombuffer(out.read_bytes(), '<u4')
    src.unlink()
    out.unlink()
    return raw[1:].reshape(-1, 3).astype(np.int64)


def write(name, s, keep, own, part, told, targets, reach=0.3, laid=None, weight=None, loose=False):
    """Thins it out and writes it. By the closed skin's points: `keep`, which are kept at all; `own`, four shares told of each (0..1); `part`, what it is of; `laid`, where it is laid (and how it faces) in the file, if not
    where it was sculpted."""
    tris = s.tris[keep[s.faces].all(1)]
    normals = s.normals[s.one]
    weigh = (np.ones(s.count) if weight is None else weight)[s.one]
    open_ = mesh_ops.occlusion(s.skin, s.normals, s.faces, rays=26, reach=reach)
    at, face = (s.skin, s.normals) if laid is None else laid
    box = np.concatenate([at[keep].min(0), at[keep].max(0)])
    blob = s7m.Blob()
    lods = []
    for n, target in enumerate(targets):
        left = thin(name, s.points, normals, s.uv, weigh, tris, target, loose and n > 0)
        used, back = np.unique(left, return_inverse=True)
        one = s.one[used]
        lod = {'pos': at[one], 'nrm': face[one], 'uv': np.column_stack([s.uv[used, 0], 1 - s.uv[used, 1]]), 'ao': open_[one], 'bi': np.round(np.clip(own[one], 0, 1) * 255), 'bw': np.tile([1.0, 0, 0, 0], (len(used), 1)), 'part': part[one], 'tris': back.reshape(-1, 3)}
        lods.append(s7m.mesh_block(blob, lod, box))
    packed = io.BytesIO()
    s.picture.save(packed, 'WEBP', quality=90, method=6)
    meta = {
        'id': name, 'plan': 'sculpt', 'height': round(float(box[4]), 4), 'radius': round(float(np.abs(box[[0, 2, 3, 5]]).max()), 4), 'box': box.round(5).tolist(), 'bones': [{'name': 'all', 'parent': -1, 'at': [0, 0, 0]}],
        'lods': lods, 'pages': [], 'clips': [],
        'sculpt': {**told, 'picture': {'type': 'image/webp', 'size': s.picture.size[0], 'bytes': len(packed.getvalue()), 'at': blob.add(np.frombuffer(packed.getvalue(), np.uint8))}},
    }
    data = s7m.pack(meta, blob)
    assert not s7m.TOKEN.search(data), 'its bytes spell what a host reads as a secret: change the quality of the picture'
    out = ROOT / 'public' / 'wonders' / f'{name}.s7m'
    out.parent.mkdir(exist_ok=True)
    out.write_bytes(data)
    print(f"   {[l['tris'] for l in lods]} triangles, picture {len(packed.getvalue()) // 1024} KB, file {len(data) // 1024} KB")


def fungi(name, s, found, targets, light=None):
    """A cluster on its root: every point's part is the fungus it is of (0: the root), its own[0] how much it shines (`light`, or by where it lies: its gills most)."""
    part = np.zeros(s.count, int)
    feet, tops, shine = [[0, 0, 0]], [0], np.zeros(s.count)
    for k, at in enumerate(found):
        q = s.skin[at]
        foot = q[q[:, 1] < q[:, 1].min() + 0.03].mean(0)
        high = (q[:, 1] - foot[1]) / (q[:, 1].max() - foot[1])
        part[at] = k + 1
        feet.append(foot.round(4).tolist())
        tops.append(round(float(q[:, 1].max() - foot[1]), 4))
        under = smooth(0.05, -0.35, s.normals[at, 1]) * smooth(0.45, 0.6, high)  # its gills shine most...
        stem = 0.06 + 0.5 * smooth(0.25, 0.75, high)
        shine[at] = np.maximum(stem, under) if light is None else light[at]
    own = np.zeros((s.count, 4))
    own[:, 0] = s.eased(shine, 2)
    print('  ', len(found), 'fungi', tops[1:])
    write(name, s, np.ones(s.count, bool), own, part, {'feet': feet, 'tops': tops}, targets)


def dream_fungi():
    s = Sculpt('dream_fungi')
    lum = s.hue @ [0.299, 0.587, 0.114]
    green = s.hue[:, 1] - np.maximum(s.hue[:, 0], s.hue[:, 2])
    pale = s.eased(smooth(0.3, 0.4, lum) * (green < 0.03), 25)
    fungi('dream_fungi', s, s.pieces(pale > 0.5, 300), (9000, 2700))


def foxfire():
    """The dream fungi's caps once more, made over into the shelves that shine on New England's dead wood: each cut from its stem and in half where it meets the trunk (z = 0), pressed flat,
    drawn out wide, its hem lifted to show the gills beneath; the larger under the smaller, aslant, as such shelves grow."""
    s = Sculpt('dream_fungi')
    lum = s.hue @ [0.299, 0.587, 0.114]
    green = s.hue[:, 1] - np.maximum(s.hue[:, 0], s.hue[:, 2])
    pale = s.eased(smooth(0.3, 0.4, lum) * (green < 0.03), 25)
    at, face = s.skin.copy(), s.normals.copy()
    keep, part = np.zeros(s.count, bool), np.zeros(s.count, int)
    own = np.zeros((s.count, 4))
    feet, tops = [[0, 0, 0]], [0]
    # where each goes: across the trunk, up it; how wide from side to side; and how far it is turned about its own middle
    places = [(0.03, 0.26, 0.5, 0.4), (-0.13, 0.56, 0.42, 2.5), (0.14, 0.8, 0.34, 4.4), (-0.2, 0.3, 0.2, 1.1), (0.21, 0.56, 0.19, 3.3), (-0.02, 0.98, 0.17, 5.2)]
    for k, (piece, (x, y, wide, turned)) in enumerate(zip(s.pieces(pale > 0.5, 300), places)):
        q = s.skin[piece]
        upper = q[q[:, 1] > 0.45 * q[:, 1].max() + 0.55 * q[:, 1].min()]
        middle = (upper.min(0) + upper.max(0)) / 2
        for _ in range(6):  # the round its hem is
            r = np.hypot(upper[:, 0] - middle[0], upper[:, 2] - middle[2])
            rim = upper[r > 0.82 * r.max()]
            middle = np.r_[(rim.min(0) + rim.max(0)) / 2]
        hem = np.quantile(rim[:, 1], 0.1)
        far = np.hypot(q[:, 0] - middle[0], q[:, 2] - middle[2]) / r.max()
        high = (q[:, 1] - hem) / (q[:, 1].max() - hem)
        cap = np.zeros(s.count, bool)
        cap[piece[(high > -0.12 * (far > 0.4)) & ((far > 0.32) | (high > 0.62))]] = True
        cap = s.pieces(cap, 1)[0]  # (and not the crumbs its stem leaves)
        middle[1] = hem
        d, n = s.skin[cap] - middle, s.normals[cap]
        c, w = np.cos(turned), np.sin(turned)
        spin = np.array([[c, 0, w], [0, 1, 0], [-w, 0, c]])
        d, n = d @ spin.T, n @ spin.T
        reach = np.abs(d[:, 0]).max()
        scale = np.array([wide / 2 / reach, 0.5 * wide / 2 / reach, 0.92 * wide / 2 / reach])
        d, n = d * scale, n / scale
        half = d[:, 2] > -0.02
        tip = np.radians(13)  # its hem is higher than its root
        lean = np.array([[1, 0, 0], [0, np.cos(tip), np.sin(tip)], [0, -np.sin(tip), np.cos(tip)]])
        d, n = d @ lean.T, n @ lean.T
        mine = cap[half]
        at[mine] = d[half] + [x, y, 0]
        face[mine] = n[half] / np.linalg.norm(n[half], axis=1, keepdims=True)
        keep[mine] = True
        part[mine] = k + 1
        own[mine, 0] = np.maximum(0.42, smooth(0.1, -0.4, face[mine][:, 1]))
        feet.append([x, y, 0])
        tops.append(round(wide, 4))
    write('foxfire', s, keep, own, part, {'feet': feet, 'tops': tops}, (6000, 1100), laid=(at, face))


def gardens():
    """Yuggoth's: told from one another where their stems have come apart; what shines is the coral of their pores, their folds and their seams."""
    s = Sculpt('gardens')
    found = None
    for cut in np.arange(0.1, 0.5, 0.01):
        apart = s.pieces(s.skin[:, 1] > cut, 1200)
        if found is None or len(apart) > len(found):
            found, at = apart, cut
    print(f'   apart at {at:.2f}')
    coral = s.hue[:, 0] - 0.5 * (s.hue[:, 1] + s.hue[:, 2])
    fungi('gardens', s, found, (11000, 2800), s.eased(smooth(0.12, 0.38, coral), 1))


def celebrant():
    """The lantern (part 1) hangs from its ring; own: how freely the cloth hangs there, how much of a light's own it is."""
    s = Sculpt('celebrant')
    p = s.skin
    warm = s.eased(((s.hue[:, 0] - s.hue[:, 2]) > 0.1).astype(float) * (np.abs(p[:, 0] + 0.018) < 0.075) * (p[:, 1] > 0.3) * (p[:, 1] < 0.56) * (p[:, 2] > 0.22), 3)
    drum = s.pieces(warm > 0.5, 400)[0]
    part = np.zeros(s.count, int)
    part[drum] = 1
    q = p[drum]
    ring = [float(np.median(q[:, 0])), float(q[:, 1].max() - 0.012), float(np.median(q[:, 2]))]
    lit = np.zeros(s.count)
    lit[drum] = smooth(0.42, 0.62, s.hue[drum, 0] - s.hue[drum, 2])
    own = np.zeros((s.count, 4))
    own[:, 0] = smooth(0.72, 0.0, p[:, 1]) * (part == 0)
    own[:, 1] = lit
    print('   lantern', len(drum), 'hangs at', np.round(ring, 3), 'its foot', q[:, 1].min().round(3), 'lit', int((lit > 0.5).sum()))
    write('celebrant', s, np.ones(s.count, bool), own, part, {'ring': np.round(ring, 4).tolist(), 'lantern': [round(float(v), 4) for v in (*q.min(0), *q.max(0))]}, (11000, 2200), weight=1 + 0.8 * (part == 1))


def lamp_flower():
    """Its head alone (the stalk and the blades are made in code: render/wonders/lampFlowers.ts). Each petal is laid out flat in the file: x along its own middle line from its foot, y over it, z across."""
    s = Sculpt('lamp_flower')
    p, c = s.skin, s.hue
    gold = (c[:, 0] > 0.5) & (c[:, 2] < 0.32) & (c[:, 1] > 0.35)
    bulb = p[gold & (p[:, 1] > 0.68)].mean(0)
    upper = p[:, 1] > 0.58
    way = np.array([0.0, 1.0, 0.0])
    for _ in range(12):  # the head's own up: the way the petals' plane faces
        d = p - bulb
        h = d @ way
        r = np.linalg.norm(d - h[:, None] * way, axis=1)
        q = d[upper & (r > 0.13)]
        _, _, v = np.linalg.svd(q - q.mean(0), full_matrices=False)
        way = v[2] * np.sign(v[2] @ way)
    x = np.cross(way, [0, 0, 1])
    x /= np.linalg.norm(x)
    turn = np.column_stack([x, way, np.cross(x, way)])
    at, face = (p - bulb) @ turn, s.normals @ turn
    r = np.hypot(at[:, 0], at[:, 2])
    head = upper & (at[:, 1] > -0.075)
    middle = gold & (r < 0.1)
    middle = s.eased(middle.astype(float), 2) > 0.45
    wide = np.flatnonzero(head & ~middle)
    out = None
    for cut in np.arange(0.1, 0.2, 0.004):  # the circle on which the petals have all come apart
        tips = s.pieces(head & ~middle & (r > cut), 120)
        if out is None or len(tips) > len(out[1]):
            out = (cut, tips)
    cut, tips = out
    print(f'   up {way.round(3)}, {len(tips)} petals apart at {cut:.3f}, head {len(wide)}')
    whose = s.nearest(tips, head & ~middle)
    part = np.zeros(s.count, int)
    own = np.zeros((s.count, 4))
    laid, faced = at.copy(), face.copy()
    petals = []
    order = sorted(range(len(tips)), key=lambda i: -r[tips[i]].max())
    far = np.sort([r[t].max() for t in tips])[::-1]
    split = int(np.argmax(far[:-1] - far[1:])) + 1
    for k, i in enumerate(order):
        mine = np.flatnonzero(whose == i)
        tip = mine[r[mine] > 0.7 * r[mine].max()]
        phi = np.arctan2(at[tip, 2].mean(), at[tip, 0].mean())
        o, side = np.array([np.cos(phi), 0, np.sin(phi)]), np.array([-np.sin(phi), 0, np.cos(phi)])
        a, v = at[mine] @ o, at[mine] @ side
        start, end = 0.045, a.max()
        t = np.clip((a - start) / (end - start), -0.2, 1)
        line = np.polyfit(a, at[mine, 1], 3, w=np.exp(-(v / 0.03) ** 2))  # how its middle line climbs
        up = np.polyval(line, a)
        slope = np.polyval(np.polyder(line), a)
        n = np.hypot(1, slope)
        over = (at[mine, 1] - up) / n
        knots = np.linspace(start, end, 64)
        run = np.r_[0, np.cumsum(np.hypot(np.diff(knots), np.diff(np.polyval(line, knots))))]
        along = np.interp(a, knots, run) + np.minimum(a - start, 0)
        laid[mine] = np.column_stack([along, over, v])
        f = face[mine]
        f1, f2 = f @ o, f[:, 1]
        faced[mine] = np.column_stack([(f1 + slope * f2) / n, (f2 - slope * f1) / n, f @ side])
        part[mine] = k + 1
        own[mine, 0] = t
        petals.append({'ring': int(k >= split), 'turn': round(float(phi / (2 * np.pi)), 4), 'long': round(float(run[-1]), 4), 'rise': [round(float(np.polyval(line, start)), 4), round(float(np.arctan(np.polyval(np.polyder(line), start))), 4), round(float(np.arctan(np.polyval(np.polyder(line), end))), 4)]})
    own[middle, 1] = smooth(0.06, 0.03, np.linalg.norm(at[middle] - [0, 0, 0], axis=1))
    keep = head & (middle | (part > 0))
    for q in petals:
        print('  ', q)
    write('lamp_flower', s, keep, own, part, {'petals': petals, 'foot': 0.045}, (7000, 1500), laid=(laid, faced))


def fanned(s, angles):
    """The croziers stood all in one plane: each stalk is turned about the crown they share, and a little outward, so that they stand round it. (How each point gives to the wind, too.)"""
    stalks = []
    for cut in np.arange(0.16, 0.4, 0.01):  # where the stalks have all come apart
        found = s.pieces(s.skin[:, 1] > cut, 500)
        if len(found) > len(stalks):
            stalks, at = found, cut
    print(f'   {len(stalks)} stalks apart at {at:.2f}')
    whose = s.nearest(stalks, s.skin[:, 1] > 0.1)
    foot = s.skin[s.skin[:, 1] < 0.06].mean(0)
    give = np.zeros(s.count)
    for k, angle in zip(range(len(stalks)), angles):
        mine = np.flatnonzero(whose == k)
        t = smooth(0.1, 0.3, s.skin[mine, 1])
        a, lean = np.radians(angle) * t, np.radians(7) * t
        d, n = s.skin[mine] - foot, s.normals[mine]
        side = np.sign(d[:, 0].mean()) or 1
        for v in (d, n):
            x, y = v[:, 0].copy(), v[:, 1].copy()
            v[:, 0], v[:, 1] = x * np.cos(lean) + side * y * np.sin(lean), y * np.cos(lean) - side * x * np.sin(lean)
            x, z = v[:, 0].copy(), v[:, 2].copy()
            v[:, 0], v[:, 2] = x * np.cos(a) + z * np.sin(a), z * np.cos(a) - x * np.sin(a)
        s.skin[mine], s.normals[mine] = d + foot, n
        give[mine] = (d[:, 1] / (s.skin[mine, 1].max() - foot[1])).clip(0, 1) ** 2
    s.points = s.skin[s.one]
    return give


def dulled(s, hue, width, by):
    """Its picture with one colour (a hue, 0..1, and how wide) drawn down toward its own grey and darkened: what lies in the air, drying, is no fruit."""
    page = np.asarray(s.picture).astype(float) / 255
    hsv = np.asarray(s.picture.convert('HSV')).astype(float) / 255
    share = (smooth(width, width * 0.5, np.abs((hsv[..., 0] - hue + 0.5) % 1 - 0.5)) * smooth(0.45, 0.65, hsv[..., 1]))[..., None]
    grey = page @ [[0.299], [0.587], [0.114]]
    calm = (grey + (page - grey) * (1 - by)) * (1 - 0.35 * by)
    s.picture = Image.fromarray(np.round(np.clip(page + (calm - page) * share, 0, 1) * 255).astype(np.uint8))


# what stands in a land's planting: how high (metres) as it is sculpted; its triangles near, in the middle and far; how much of it, from the top, gives to the wind (0: none)
STANDS = {
    'skunk_cabbage': (1.1, (8000, 3200, 1500), 0.5),
    'nurse_log': (1.25, (9000, 3200, 1500), 0),
    'abyss_garden': (1.5, (10000, 4000, 2000), 0),
    'cycad_stump': (1.5, (6500, 2200, 900), 0),
    'calamite': (4.6, (5000, 1800, 700), 0),
    'cave_grove': (9.0, (10000, 4000, 1700), 0),
    'fungus_rods': (1.7, (8500, 3200, 1600), 0.15),
    'croziers': (2.1, (9000, 3400, 1800), 1),
    'wrack_cedar': (2.4, (9500, 3600, 1700), 0),
    'sea_lilies': (2.0, (11000, 4600, 2400), 1),
    'rime_crag': (2.9, (8500, 3000, 1200), 0),
    'black_roots': (1.5, (8500, 3200, 1500), 0),
    'leaf_cowl': (1.85, (9500, 3600, 1700), 0.5),
    'vegetable_brain': (1.25, (11000, 4200, 1900), 0),
    'slumber_priest_nasht': (14.0, (30000, 11000, 4000), 0),  # the Stairs of Slumber (docs/SLUMBER.md): the two are cut out of the cavern's own rock, and looked up at from their feet
    'slumber_priest_kaman': (14.0, (30000, 11000, 4000), 0),
    'slumber_sphinx': (2.6, (16000, 6000, 2400), 0),
    'oak_root': (13.0, (22000, 8000, 3000), 0),
    'laughing_wing': (1.0, (12000, 4500, 1500), 0),
    'hypnos_head': (11.0, (44000, 16000, 5000), 0),
    'lamp_bearer': (1.15, (14000, 4500, 1400), 0),
    'lamp_sleeper': (0.66, (14000, 4500, 1400), 0),
    'flame_kerb': (1.9, (24000, 9000, 3000), 0),
    'stair_titan': (48.0, (30000, 11000, 3600), 0),
    'great_hand': (21.0, (26000, 9000, 3000), 0),
    'gate_oaks': (15.0, (60000, 22000, 8000), 0),
    'adrift_bed': (2.3, (22000, 8000, 2400), 0),
    'adrift_fourposter': (3.6, (26000, 9000, 2800), 0),
    'temple_front': (13.0, (60000, 20000, 6000), 0),
    'sleep_censer': (1.5, (14000, 4500, 1400), 0),
    'fire_bearer': (2.75, (16000, 5000, 1600), 0),
    'dreamer_king': (1.0, (16000, 5000, 1600), 0),
    'dreamer_lady': (0.92, (16000, 5000, 1600), 0),
    'dreamer_clerk': (0.9, (16000, 5000, 1600), 0),
    'fire_rift': (0.85, (10000, 3600, 1200), 0),
    'sky_lobelia': (2.7, (11000, 4400, 2000), 0.6),
    'prism_foot': (1.1, (9000, 3400, 1500), 0),
    'pipe_reeds': (2.1, (12000, 4600, 2000), 0),
    'bat_flower': (1.45, (11000, 4600, 2200), 1),
    'drum_growth': (1.05, (10000, 3800, 1700), 0),
}


# those with many parts that hang together with nothing (hairs, whiskers, buds): farther off the least of them go whole
LOOSE = ('gate_oaks', 'adrift_bed', 'adrift_fourposter', 'oak_root', 'leaf_cowl', 'sky_lobelia', 'pipe_reeds', 'bat_flower', 'drum_growth')


# what of its height one of them has under the ground: the foot of cork is a low dome, as the elephant's foot of the Cape is that it was sculpted from, and not the egg it came as
SUNK = {'prism_foot': 0.42}


def stand(name):
    high, targets, give = STANDS[name]
    s = Sculpt(name)
    if name == 'croziers':
        yields = fanned(s, (8, 78, -64, -128, 150))
    if name == 'abyss_garden':
        dulled(s, 0.07, 0.07, 0.62)
    box = np.r_[s.skin.min(0), s.skin.max(0)]
    under = SUNK.get(name, 0) * (box[4] - box[1])
    size = high / (box[4] - box[1] - under)
    at = s.skin[s.skin[:, 1] < box[1] + 0.1 * (box[4] - box[1])] if give or name in ('calamite', 'cave_grove') else s.skin  # it is turned about its foot, if it stands on one, and about its middle if it lies
    middle = (at.min(0) + at.max(0)) / 2
    s.skin = (s.skin - [middle[0], box[1] + under, middle[2]]) * size
    s.points = s.skin[s.one]
    own = np.zeros((s.count, 4))
    own[:, 0] = give * (yields if name == 'croziers' else (np.maximum(s.skin[:, 1], 0) / high) ** 2)
    write(name, s, s.skin[:, 1] > (-0.14 if under else -1), own, np.zeros(s.count, int), {}, targets, reach=0.3 * size, loose=name in LOOSE)


MAKERS = {'dream_fungi': dream_fungi, 'foxfire': foxfire, 'lamp_flower': lamp_flower, 'celebrant': celebrant, 'gardens': gardens, **{name: (lambda n: lambda: stand(n))(name) for name in STANDS}}

if __name__ == '__main__':
    for which in sys.argv[1:] or MAKERS:
        print(which)
        MAKERS[which]()
