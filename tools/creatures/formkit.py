"""
The bodiless plan, `form` (docs/CREATURE_MODELS.md, "The formats": "no mesh, a list of layers (light, matter, distortion, ribbon) with
the same clips and markers"). A form has a skeleton and clips like any model; in place of a skin it has ribbons: strips of rows, each
row two points that ride their bones (at most four, with weights), with how much of it is there (`veil`: 1 whole, 0 gone) and how far
along its strip it is. The game lays each strip out as two triangles a row and skins it as a body is skinned
(src/render/models/formRibbons.ts); nothing of a mesh is in the file. Pure numpy.

    Ribbon(name, part, rows, light=False, glow=0.0)    rows: [((point, {bone: weight}, veil, along), (point, {bone: weight}, veil, along)), ...]
"""

from __future__ import annotations

from dataclasses import dataclass, field

import numpy as np

import s7m


@dataclass
class Ribbon:
    name: str
    part: str
    rows: list
    light: bool = False  # a layer of light: its texels are lit of themselves (where a face would be)
    glow: float = 0.0  # the share of its length, from its tip, whose texels glow (a hand)
    uv: tuple = field(default=(0.0, 0.0, 1.0, 1.0))  # its rectangle of the page: u0, v0, u1, v1


def ellipse_at(rings, y, angle):
    """A point of the round at height `y` (the rings: (y, half across x, half along z), highest first), `angle` from ahead toward its left."""
    ys = [r[0] for r in rings]
    if y >= ys[0]:
        rx, rz = rings[0][1:]
    elif y <= ys[-1]:
        rx, rz = rings[-1][1:]
    else:
        i = next(i for i in range(len(rings) - 1) if ys[i] >= y >= ys[i + 1])
        t = (ys[i] - y) / (ys[i] - ys[i + 1])
        rx = rings[i][1] + (rings[i + 1][1] - rings[i][1]) * t
        rz = rings[i][2] + (rings[i + 1][2] - rings[i][2]) * t
    return np.array([rx * np.sin(angle), y, rz * np.cos(angle)])


def stations(table):
    """Bones by height, highest first: a point between two stations is shared by their bones by how near it is to each."""
    table = sorted(table, key=lambda s: -s[0])

    def skin(y):
        if y >= table[0][0]:
            return {table[0][1]: 1.0}
        if y <= table[-1][0]:
            return {table[-1][1]: 1.0}
        i = next(i for i in range(len(table) - 1) if table[i][0] >= y >= table[i + 1][0])
        t = (table[i][0] - y) / (table[i][0] - table[i + 1][0])
        a, b = table[i][1], table[i + 1][1]
        return {a: 1.0} if a == b else {a: 1.0 - t, b: t}
    return skin


def _veil(veil, t):
    """How much of a strip is there at `t` of its length: (at its top, at its middle, at its tip)."""
    top, mid, tip = veil
    return top + (mid - top) * (t / 0.5) if t < 0.5 else mid + (tip - mid) * ((t - 0.5) / 0.5) ** 0.8


def panel_rows(rings, angle, half, top, tip, trunk, rows, veil, seed=0, point=0.28):
    """A panel of a gown hung round the rings: centred at `angle`, `half` an angle each side, from height `top` down to `tip`, narrowing
    to a point over its last `point` of its length; each edge rides the bones `trunk(y, angle)` names where it is. A skin that blends the panels'
    own bones by the angle round the body moves the facing edges of two neighbours alike, so the gap between them is kept (formhit.py)."""
    rng = np.random.default_rng(1000 + seed)
    out = []
    for i in range(rows):
        t = i / (rows - 1)
        y = top + (tip - top) * t
        h = half * max(0.06, min(1.0, (1.0 - t) / point) ** 0.75) * (1.0 + 0.03 * rng.uniform(-1, 1))
        a, b = ellipse_at(rings, y, angle - h), ellipse_at(rings, y, angle + h)
        v = _veil(veil, t)
        out.append(((a, trunk(y, angle - h), v, t), (b, trunk(y, angle + h), v, t)))
    return out


def path_rows(points, widths, across, skin, veil, seed=0):
    """A strip along `points` (`widths` across at each), laid flat across the direction `across` (squared to the path), each row riding
    the bones `skin` names for its middle."""
    p = np.asarray(points, float)
    across = np.asarray(across, float)
    length = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
    out = []
    for i in range(len(p)):
        t = length[i] / length[-1]
        tangent = p[min(i + 1, len(p) - 1)] - p[max(i - 1, 0)]
        tangent /= np.linalg.norm(tangent)
        side = across - tangent * (across @ tangent)
        side /= np.linalg.norm(side)
        w = 0.5 * widths[i] * side
        v = _veil(veil, t)
        s = skin(p[i])
        out.append(((p[i] - w, s, v, t), (p[i] + w, s, v, t)))
    return out


def extrude(rib):
    """A ribbon's points (2 a row), its triangles, its bones and weights (four each) and its veil and along."""
    pts, bi, bw, veil, along = [], [], [], [], []
    for row in rib.rows:
        for p, skin, v, t in row:
            pts.append(np.asarray(p, float))
            items = sorted(skin.items(), key=lambda kv: -kv[1])[:4]
            total = sum(w for _, w in items)
            bi.append([b for b, _ in items] + [items[0][0]] * (4 - len(items)))
            bw.append([w / total for _, w in items] + [0.0] * (4 - len(items)))
            veil.append(v)
            along.append(t)
    n = len(rib.rows)
    tris = []
    for i in range(n - 1):
        a, b, c, d = 2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 3
        tris += [(a, c, b), (b, c, d)]
    return np.array(pts), np.array(tris, int), bi, np.array(bw), np.array(veil), np.array(along)


def layout(ribs, page):
    """Each ribbon's rectangle of the page, shelf by shelf, sized by its breadth and its length so its texels are near square."""
    sizes = []
    for r in ribs:
        p, _, _, _, _, _ = extrude(r)
        a, b = p[0::2], p[1::2]
        breadth = float(np.linalg.norm(a - b, axis=1).max())
        mid = (a + b) / 2
        length = float(np.linalg.norm(np.diff(mid, axis=0), axis=1).sum())
        sizes.append((max(breadth, 0.03), max(length, 0.03)))
    area = sum(w * h for w, h in sizes)
    steps = np.concatenate([np.linspace(1.6, 0.5, 60), np.linspace(0.48, 0.1, 20)])  # (the last for what is long and thin: a string)
    for k in steps:  # the largest texels to the metre at which every rectangle fits the page
        scale = k * np.sqrt(page * page / area)
        x = y = shelf = 0
        rects, fits = [], True
        for (w, h) in sizes:
            pw, ph = max(2, int(np.ceil(w * scale))), max(2, int(np.ceil(h * scale)))
            if x + pw > page:
                x, y, shelf = 0, y + shelf, 0
            if pw > page or y + ph > page:
                fits = False
                break
            rects.append((x, y, pw, ph))
            x, shelf = x + pw, max(shelf, ph)
        if fits:
            for r, (x, y, pw, ph) in zip(ribs, rects):
                r.uv = ((x + 0.5) / page, (y + 0.5) / page, (x + pw - 0.5) / page, (y + ph - 0.5) / page)
            return scale, rects
    raise SystemExit('the ribbons do not fit the page')


def form_block(blob: s7m.Blob, sk, ribs, parts, extra):
    """The meta's `form`: each ribbon's rows into the blob (its points and veil as float32, its bones and weights as bytes), and the
    layers of light, matter and distortion as they are written (`extra`)."""
    layers = []
    for r in ribs:
        p, _, bi, bw, veil, along = extrude(r)
        verts = np.concatenate([p, veil[:, None], along[:, None]], 1).astype('<f4')
        bones = np.array([[sk.index(b) for b in row] for row in bi], np.uint8)
        weights = s7m.quantise_weights(bw)
        layers.append({'kind': 'ribbon', 'name': r.name, 'part': list(parts).index(r.part), 'rows': len(r.rows), 'light': r.light,
                       'uv': [round(float(v), 5) for v in r.uv], 'verts': blob.add(verts), 'skin': blob.add(np.concatenate([bones, weights], 1))})
    return {'version': 1, 'ribbons': layers, **extra}


_BODIES = {}


def posed_points(sk, ribs, rot, pos):
    """Every ribbon's points as the shader poses them (dual quaternions, selfhit.py's), for one frame's bones."""
    import selfhit
    from types import SimpleNamespace
    q, d = selfhit.dual_quats(sk, rot, pos)
    out = []
    for r in ribs:
        if r.name not in _BODIES or _BODIES[r.name][0] is not r:  # (a ribbon's points at rest, made once: this is asked for on every frame of every clip)
            p, tris, bi, bw, _, _ = extrude(r)
            _BODIES[r.name] = (r, SimpleNamespace(rest=p, bi=np.array([[sk.index(b) for b in row] for row in bi]), bw=bw), tris)
        _, body, tris = _BODIES[r.name]
        out.append((selfhit.skin(body, q, d), tris))
    return out
