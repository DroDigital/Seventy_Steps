"""
Takes one Tripo model in which several things stand in a row, and makes of each a model of its own: the pieces that hang together or lie nearest to each other are one thing, until as many are left as were
named; each gets its own pictures, on which only its own pieces lie. If a file of parts lies beside it (Tripo's "split into parts" of the whole row), each thing gets its own file of parts too.
  python -I split_row.py <folder of the row, with whole_plain.glb and perhaps parts_plain.glb> <out dir> <id from the left, as the front shows them> ...   [--flip: they came out the other way round]
The front of Tripo's models looks along +x, so a row runs along z, and its left end, seen from the front, lies at the greatest z.
"""
import io
import json
import os
import struct
import sys

import numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import ConvexHull, cKDTree

sys.path.insert(0, '/tmp/claude-0/s/191717298338/scratchpad/wt/finish/tools/props')
from glb import Glb  # noqa: E402

PAD = 6


def joined(n, tris):
    """The number of the piece each point belongs to."""
    a = np.concatenate([tris[:, 0], tris[:, 1]])
    b = np.concatenate([tris[:, 1], tris[:, 2]])
    return connected_components(coo_matrix((np.ones(len(a), bool), (a, b)), (n, n)), directed=False)[1]


def packed(sizes, wide):
    """Shelves: where each box goes on a page `wide` broad, and how high the page must be."""
    order = np.argsort(-sizes[:, 1])
    at = np.zeros((len(sizes), 2), int)
    x = y = row = 0
    for i in order:
        w, h = sizes[i]
        if x + w > wide:
            x, y, row = 0, y + row, 0
        at[i] = x, y
        x += w
        row = max(row, h)
    return at, y + row


def paged(uv, tris, pictures):
    """The thing's own pages: each island of its unwrap cut out of the shared ones, and set close."""
    any_ = next(iter(pictures.values()))
    high, wide = any_.shape[:2]
    isle = joined(len(uv), tris)
    used = np.zeros(len(uv), bool)
    used[tris.reshape(-1)] = True
    ids, isle_of = np.unique(isle[used], return_inverse=True)
    px = np.stack([uv[:, 0] * wide, (1 - uv[:, 1]) * high], 1)
    lo = np.full((len(ids), 2), 1e9)
    hi = np.full((len(ids), 2), -1e9)
    np.minimum.at(lo, isle_of, px[used])
    np.maximum.at(hi, isle_of, px[used])
    lo = np.floor(lo).astype(int) - PAD
    hi = np.ceil(hi).astype(int) + PAD
    sizes = hi - lo
    area = int((sizes[:, 0] * sizes[:, 1]).sum())
    even = lambda v: int(np.ceil(v / 64) * 64)  # (a side that divides well: what is left over stays empty, and nothing is resampled)
    side = even(max(256, np.sqrt(area * 1.04), sizes[:, 0].max()))
    while True:
        at, need = packed(sizes, side)
        if need <= side:
            break
        side += 64
    out = {}
    for k, pic in pictures.items():
        h, w = pic.shape[:2]
        s = w / wide
        page = np.zeros((side, side, 3), np.uint8)
        page[:] = pic.reshape(-1, 3).mean(0) if k != 'normal' else (128, 128, 255)
        for i in range(len(ids)):
            (x0, y0), (x1, y1), (tx, ty) = lo[i], hi[i], at[i]
            xs = np.clip((np.arange(x0, x1) * s).astype(int), 0, w - 1)
            ys = np.clip((np.arange(y0, y1) * s).astype(int), 0, h - 1)
            page[ty:ty + y1 - y0, tx:tx + x1 - x0] = pic[np.ix_(ys, xs)]
        out[k] = page
    new = np.zeros_like(uv)
    moved = px[used] - lo[isle_of] + at[isle_of]
    new[used] = np.stack([moved[:, 0] / side, 1 - moved[:, 1] / side], 1)
    return new, out, side, len(ids), area / side / side


def write(path, meshes, pictures):
    """A plain binary glTF: each mesh a node of its name, one material with the pictures (none: none)."""
    parts, views, accessors, images, nodes, drawn = [], [], [], [], [], []

    def view(data, target=None):
        at = sum(len(p) for p in parts)
        parts.append(data + b'\0' * (-len(data) % 4))
        views.append({'buffer': 0, 'byteOffset': at, 'byteLength': len(data), **({'target': target} if target else {})})
        return len(views) - 1

    def numbers(a, kind, type_, target, **more):
        accessors.append({'bufferView': view(a.tobytes(), target), 'componentType': kind, 'count': len(a), 'type': type_, **more})
        return len(accessors) - 1

    for m in meshes:
        p = m['pos'].astype(np.float32)
        at = {'POSITION': numbers(p, 5126, 'VEC3', 34962, min=p.min(0).tolist(), max=p.max(0).tolist()), 'NORMAL': numbers(m['nrm'].astype(np.float32), 5126, 'VEC3', 34962),
              'TEXCOORD_0': numbers(np.stack([m['uv'][:, 0], 1 - m['uv'][:, 1]], 1).astype(np.float32), 5126, 'VEC2', 34962)}
        nodes.append({'mesh': len(drawn), 'name': m['name']})
        drawn.append({'primitives': [{'attributes': at, 'indices': numbers(m['tris'].astype(np.uint32).reshape(-1), 5125, 'SCALAR', 34963), 'material': 0}]})
    tex = {}
    for k, pic in pictures.items():
        f = io.BytesIO()
        Image.fromarray(pic).save(f, 'PNG')
        images.append({'bufferView': view(f.getvalue()), 'mimeType': 'image/png'})
        tex[k] = {'index': len(images) - 1}
    flat = {}
    if 'colour' in tex:
        flat['baseColorTexture'] = tex['colour']
    if 'rm' in tex:
        flat['metallicRoughnessTexture'] = tex['rm']
    m = {'pbrMetallicRoughness': flat, **({'normalTexture': tex['normal']} if 'normal' in tex else {})}
    body = b''.join(parts)
    said = {'asset': {'version': '2.0', 'generator': 'split_row.py'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': drawn, 'materials': [m],
            **({'textures': [{'source': i} for i in range(len(images))], 'images': images} if images else {}), 'accessors': accessors, 'bufferViews': views, 'buffers': [{'byteLength': len(body)}]}
    j = json.dumps(said).encode()
    j += b' ' * (-len(j) % 4)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(j) + 8 + len(body)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(body), b'BIN\0') + body)


def gathered(pos, tris, piece, area, many):
    """Which thing each piece belongs to: slips join what lies nearest, then the two nearest are joined until `many` are left. Also how far apart the nearest two of what is left stand."""
    number = piece.max() + 1
    big = np.bincount(piece[tris[:, 0]], area, number)
    rng = np.random.default_rng(1)
    points = []
    for i in range(number):
        own = np.flatnonzero(piece == i)
        points.append(pos[own if len(own) <= 3000 else rng.choice(own, 3000, False)])
    trees = [cKDTree(p) for p in points]
    far = np.full((number, number), np.inf)
    for i in range(number):
        for j in range(i):
            far[i, j] = far[j, i] = trees[i].query(points[j], workers=-1)[0].min()
    # a thing is measured by what it covers: the two nearest are joined first, but a cluster that is small beside the rest always before two that are large
    of = np.arange(number)
    while True:
        alive = np.unique(of)
        if len(alive) <= many:
            break
        much = {a: big[of == a].sum() for a in alive}
        gap = {(a, b): far[np.ix_(of == a, of == b)].min() for x, a in enumerate(alive) for b in alive[:x]}
        fair = big.sum() / many * .12  # (what is less than an eighth of a fair share is no thing of its own)
        small = [a for a in alive if much[a] < fair]
        if small:
            a = min(small, key=lambda s: much[s])
            b = min((o for o in alive if o != a), key=lambda o: gap.get((a, o), gap.get((o, a))))
        else:
            a, b = min(gap, key=gap.get)
        of[of == a] = b
    alive = np.unique(of)
    left = min((far[np.ix_(of == a, of == b)].min() for x, a in enumerate(alive) for b in alive[:x]), default=np.inf)
    return of, left, len(alive)


def askew(pos):
    """How far, in degrees, a thing is turned from standing square: by the narrowest box round it, seen from above. Nought, if it is as good as round or as square as it stands."""
    flat = pos[:, [0, 2]]
    hull = flat[ConvexHull(flat).vertices]
    e = np.roll(hull, -1, 0) - hull
    best, at = np.inf, 0.0
    for a in np.append(np.arctan2(e[:, 1], e[:, 0]) % (np.pi / 2), 0.0):
        c, s = np.cos(a), np.sin(a)
        box = np.ptp(hull @ np.array([[c, -s], [s, c]]), axis=0).prod()
        if box < best - 1e-12:
            best, at = box, a
    if best > np.ptp(hull, axis=0).prod() * .96:
        return 0.0
    at = np.degrees(at)
    return at - 90 if at > 45 else at


def main():
    args = [a for a in sys.argv[1:] if a != '--flip']
    here, out, ids = args[0], args[1], args[2:]
    g = Glb(here + '/whole_plain.glb')
    pictures = g.pictures()
    pos, nrm, uv, tris, n = [], [], [], [], 0
    for m in g.meshes():
        pos.append(m['pos']); nrm.append(m['nrm']); uv.append(m['uv']); tris.append(m['tris'] + n)
        n += len(m['pos'])
    pos, nrm, uv, tris = (np.concatenate(a) for a in (pos, nrm, uv, tris))
    _, back = np.unique(np.round(pos, 5), axis=0, return_inverse=True)
    back = back.reshape(-1)
    piece = joined(back.max() + 1, back[tris])[back]
    area = np.linalg.norm(np.cross(pos[tris[:, 1]] - pos[tris[:, 0]], pos[tris[:, 2]] - pos[tris[:, 0]]), axis=1) / 2
    of, apart, found = gathered(pos, tris, piece, area, len(ids))
    span = np.ptp(pos, axis=0)
    along = 2 if span[2] >= span[0] else 0
    print(f'{os.path.basename(here.rstrip("/"))}: {len(tris)} triangles in {piece.max() + 1} pieces, spans {np.round(span, 3).tolist()}, runs along {"xyz"[along]}; the nearest two things stand {apart:.3f} apart')
    if found < len(ids):
        print(f'  ONLY {found} THINGS STAND APART, {len(ids)} were named: two have grown together. Name the two as one, or make the row again with wider gaps')
        return 1
    who = of[piece[tris[:, 0]]]
    middles = pos[tris].mean(1)
    things = np.unique(who)
    order = things[np.argsort([np.average(middles[who == k, along], weights=area[who == k]) for k in things])]
    if (along == 2) != ('--flip' in sys.argv):  # seen from +x, z runs to the left
        order = order[::-1]
    parts = Glb(here + '/parts_plain.glb').meshes() if os.path.exists(here + '/parts_plain.glb') else []
    if parts:
        near = cKDTree(middles)
        whose = [who[near.query(p['pos'][p['tris']].mean(1), workers=-1)[1]] for p in parts]
    for k, i in zip(order, ids):
        used, back2 = np.unique(tris[who == k].reshape(-1), return_inverse=True)
        t = back2.reshape(-1, 3)
        p = pos[used]
        new, pages, side, isles, full = paged(uv[used], t, pictures)
        by = askew(p)
        c, s = np.cos(np.radians(by)), np.sin(np.radians(by))
        square = np.array([[c, 0, -s], [0, 1, 0], [s, 0, c]])  # (rows times this: turns the thing back by so much)
        p = p @ square
        write(f'{out}/{i}/whole_plain.glb', [dict(name='whole', pos=p, nrm=nrm[used] @ square, uv=new, tris=t)], pages)
        own = []
        for m, w in zip(parts, whose if parts else []):
            sel = m['tris'][w == k]
            if len(sel):
                u, b = np.unique(sel.reshape(-1), return_inverse=True)
                own.append(dict(name=m['name'], pos=m['pos'][u] @ square, nrm=m['nrm'][u] @ square, uv=m['uv'][u], tris=b.reshape(-1, 3)))
        if own:
            write(f'{out}/{i}/parts_plain.glb', own, {})
        x, y, z = np.ptp(p, axis=0)
        print(f'  {i}: {len(t)} triangles, broad {z:.3f} high {y:.3f} deep {x:.3f}, its page {side} ({isles} islands, {full:.0%} full), set straight by {by:.0f} degrees' + (f', {len(own)} parts' if parts else ''))
    return 0


sys.exit(main())
