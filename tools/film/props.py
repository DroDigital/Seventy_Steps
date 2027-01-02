"""
Scanned things for the films' sets (2026-12-26, src/render/film/propModel.ts): glTF models of Poly Haven's (polyhaven.com, CC0) made into what the films draw, a form and two pages in
the measure of the sets' own fine materials: its colour with the shade of its hollows in it, and the slope of its surface with how glossy it is there and, in its alpha, whether it is metal (render/film/fine.ts).

    python3 -I tools/film/props.py <folder of downloads> [name ...]

Each download is a folder of its own named as Poly Haven names it. Writes public/film/props/<name>.bin, .jpg and .form.webp for what props.json names: which download each is `from`, how wide a page (and its `colour`'s, where that is seen from nearer than its form needs), how well they are kept (`keep`), which of its pieces (by what their nodes are called, or by the box one
of its islands of faces lies in: `cut`) move by themselves, and `about` what.
"""
import json
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

OUT = Path(__file__).resolve().parents[2] / 'public' / 'film' / 'props'
SLOPE = 0.7  # data/filmMatter.ts FINE_SLOPE
KIND = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
WIDE = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}


def turn(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def read(folder, name):
    g = json.loads((folder / f'{name}.gltf').read_text())
    blobs = [(folder / b['uri']).read_bytes() for b in g['buffers']]

    def of(i):
        a = g['accessors'][i]
        v = g['bufferViews'][a['bufferView']]
        kind, wide = KIND[a['componentType']], WIDE[a['type']]
        at = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        step = v.get('byteStride', 0) or wide * np.dtype(kind).itemsize
        raw = np.frombuffer(blobs[v['buffer']], np.uint8, step * (a['count'] - 1) + wide * np.dtype(kind).itemsize, at)
        rows = np.lib.stride_tricks.as_strided(raw, (a['count'], wide * np.dtype(kind).itemsize), (step, 1))
        return np.ascontiguousarray(rows).view(kind).reshape(a['count'], wide)

    parts = []

    def walk(i, m):
        n = g['nodes'][i]
        local = np.eye(4)
        if 'matrix' in n:
            local = np.array(n['matrix']).reshape(4, 4).T
        else:
            local[:3, :3] = turn(n.get('rotation', [0, 0, 0, 1])) * np.array(n.get('scale', [1, 1, 1]))
            local[:3, 3] = n.get('translation', [0, 0, 0])
        m = m @ local
        if 'mesh' in n:
            for p in g['meshes'][n['mesh']]['primitives']:
                a = p['attributes']
                pos = of(a['POSITION']) @ m[:3, :3].T + m[:3, 3]
                nor = of(a['NORMAL']) @ np.linalg.inv(m[:3, :3])
                nor /= np.maximum(np.linalg.norm(nor, axis=1, keepdims=True), 1e-9)
                parts.append((n.get('name', ''), g['materials'][p['material']], pos, nor, of(a['TEXCOORD_0']), of(p['indices']).reshape(-1, 3).astype(np.uint32)))
        for c in n.get('children', []):
            walk(c, m)

    for r in g['scenes'][g.get('scene', 0)]['nodes']:
        walk(r, np.eye(4))
    return g, parts


def cut(parts, boxes):
    """Parts taken out of a mesh by the islands of its faces that lie whole in a box ([its low corner, its high one]) and are as large as is said, by the name each piece is given."""
    out = []
    for node, mat, pos, nor, uv, idx in parts:
        key = np.unique(np.round(pos, 5), axis=0, return_inverse=True)[1].ravel()
        f, n = key[idx], int(key.max()) + 1
        of = connected_components(coo_matrix((np.ones(len(f) * 2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), (n, n)), directed=False)[1][key]
        lows = np.stack([np.full(of.max() + 1, np.inf)] * 3, 1)
        highs = -lows
        np.minimum.at(lows, of, pos)
        np.maximum.at(highs, of, pos)
        label = np.zeros(of.max() + 1, int)
        for i, (low, high, least) in enumerate(boxes.values()):
            label[(lows >= np.array(low) - 1e-3).all(1) & (highs <= np.array(high) + 1e-3).all(1) & (highs - lows >= np.array(least)).all(1)] = i + 1
        for i, name in enumerate([node, *boxes]):
            mine = idx[label[of[idx[:, 0]]] == i]
            if len(mine):
                used, again = np.unique(mine, return_inverse=True)
                out.append((name, mat, pos[used], nor[used], uv[used], again.reshape(-1, 3).astype(np.uint32)))
    return out


def page(folder, g, ref, mode='RGB'):
    return Image.open(folder / g['images'][g['textures'][ref['index']]['source']]['uri']).convert(mode) if ref else None


def main():
    there = Path(sys.argv[1])
    table = json.loads((Path(__file__).resolve().parent / 'props.json').read_text())
    OUT.mkdir(parents=True, exist_ok=True)
    for name in sys.argv[2:] or table:
        want = table[name]
        folder = there / want['from']
        g, parts = read(folder, want['from'])
        glass = [p for p in parts if p[1].get('alphaMode') == 'BLEND' or 'glass' in p[1]['name']]
        solid = [p for p in parts if not any(p is q for q in glass)]
        only = want.get('only')
        if only:
            solid = [p for p in solid if any(o in p[0] for o in only)]
        mats = []
        for p in solid:
            if not any(p[1] is m for m in mats):
                mats.append(p[1])
        # one page for all of its materials, side by side
        size = want.get('size', 1024)
        wide = want.get('colour', size)
        many = len(mats)
        colour, form = Image.new('RGB', (wide * many, wide)), Image.new('RGBA', (size * many, size))
        for i, m in enumerate(mats):
            pbr = m['pbrMetallicRoughness']
            base = page(folder, g, pbr.get('baseColorTexture'))
            arm = page(folder, g, pbr.get('metallicRoughnessTexture'))
            nor = page(folder, g, m.get('normalTexture'))
            c = np.asarray(base.resize((wide, wide), Image.LANCZOS), np.float32) / 255
            a = np.asarray(arm.resize((size, size), Image.LANCZOS), np.float32) / 255 if arm else np.dstack([np.ones((size, size)), np.full((size, size), 0.6), np.zeros((size, size))])
            hollow = np.asarray(arm.getchannel(0).resize((wide, wide), Image.LANCZOS), np.float32)[..., None] / 255 if arm else 1
            c = c * (0.35 + 0.65 * hollow) * want.get('tone', 1)
            tint = want.get('tint')
            if tint:
                c = c * np.array(tint)
            colour.paste(Image.fromarray((np.clip(c, 0, 1) * 255 + 0.5).astype(np.uint8)), (i * wide, 0))
            n = np.asarray(nor.resize((size, size), Image.LANCZOS), np.float32) / 127.5 - 1 if nor else np.dstack([np.zeros((size, size)), np.zeros((size, size)), np.ones((size, size))])
            z = np.maximum(n[..., 2], 0.25)
            su, sv = -n[..., 0] / z, n[..., 1] / z
            k = want.get('relief', 1)
            f = np.dstack([(su * k / SLOPE + 1.004) / 2, (sv * k / SLOPE + 1.004) / 2, 1 - np.clip(a[..., 1] * want.get('rough', 1), 0, 1), 0.5 + 0.5 * a[..., 2]])
            form.paste(Image.fromarray((np.clip(f, 0, 1) * 255 + 0.5).astype(np.uint8)), (i * size, 0))
        colour.save(OUT / f'{name}.jpg', quality=88)
        form.save(OUT / f'{name}.form.webp', quality=want.get('keep', 86), alpha_quality=80, exact=True)  # (what is smooth and glossy shows the blocks of one kept badly: a clock's dial)
        if 'cut' in want:
            solid = cut(solid, want['cut'])
        groups = want.get('parts', {**{k: [k] for k in want.get('cut', {})}, '': ['']})  # its pieces that move by themselves, by what the names of their nodes hold
        out, body = [], b''
        for kind, some in (('solid', solid), ('glass', glass)):
            for label, holds in (groups.items() if kind == 'solid' else [('glass', [''])]):
                pos, nor, uv, idx, base = [], [], [], [], 0
                for p in some:
                    first = next((k for k, h in groups.items() if any(x in p[0] for x in h)), None) if kind == 'solid' else 'glass'
                    if first != label:
                        continue
                    i = next((j for j, m in enumerate(mats) if m is p[1]), 0)
                    u = p[4].copy() % 1.0 if p[4].min() < -0.01 or p[4].max() > 1.01 else p[4].copy()
                    u[:, 0] = (u[:, 0] + i) / many
                    pos.append(p[2]); nor.append(p[3]); uv.append(u); idx.append(p[5] + base)
                    base += len(p[2])
                if not pos:
                    continue
                pos, nor, uv, idx = np.concatenate(pos), np.concatenate(nor), np.concatenate(uv), np.concatenate(idx)
                scale = want.get('scale', 1)
                about = np.array(want.get('about', {}).get(label, [0, 0, 0]), np.float32)  # (where it hangs or turns)
                pos = (pos - about) * scale
                out.append({'part': label or 'whole', 'glass': kind == 'glass', 'verts': len(pos), 'faces': len(idx), 'about': (about * scale).round(5).tolist()})
                body += pos.astype('<f4').tobytes() + np.clip(np.round(nor * 127), -127, 127).astype(np.int8).tobytes()
                body += b'\0' * (-len(body) % 4)
                body += uv.astype('<f4').tobytes() + idx.astype('<u4').tobytes()
        head = json.dumps({'parts': out}, separators=(',', ':')).encode()
        head += b' ' * (-len(head) % 4)
        (OUT / f'{name}.bin').write_bytes(b'PROP' + struct.pack('<I', len(head)) + head + body)
        kb = sum((OUT / f'{name}{x}').stat().st_size for x in ('.bin', '.jpg', '.form.webp')) // 1024
        print(name, [(o['part'], o['faces']) for o in out], f'{many} materials, {kb} KB')


main()
