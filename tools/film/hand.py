"""
The hands of everyone in the films, bare or gloved (2026-12-25, src/render/film/handModel.ts). Its form is the right hand of @webxr-input-profiles/assets (MIT, (c) 2019 Amazon:
tools/film/hand/LICENSE.md), smooth and plain; here it is given bones that turn as the game's do, and what a lens a foot away sees of a hand: nails, the folds over the
knuckles and under the joints, the lines of the palm, sinews, veins, and the fine lattice of skin.

    python3 tools/film/hand.py [hand|glove] [--look mesh.json]

writes public/film/hand.bin, hand.jpg (its colour) and hand.form.webp (which way it looks, in the bind's axes, and its gloss), and the same of the investigator's glove.

The hand's frame is the wrist's: its fingers along -y, its palm looking along +x, its thumb on the side of +z. In a bone's own frame it runs along -y, its pad looks along +x,
and it bends about +z.
"""
import json
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.spatial import cKDTree

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / 'public' / 'film'
SIZE = 2048
MM = 0.001
TYPES = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
WIDTH = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
FINGERS = ('index', 'middle', 'ring', 'little')
BONES = ['hand', 'palm', 'thumbBase'] + [f'{f}{k}' for f in FINGERS for k in range(3)] + ['thumb0', 'thumb1', 'fore']  # (fore: the forearm's end, which does not bend with the hand)
HEM = 27 * MM  # how far over the wrist a glove goes


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def bell(x, wide):
    return np.exp(-((x / wide) ** 2))


def turn(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def read(path):
    raw = path.read_bytes()
    n = struct.unpack('<I', raw[12:16])[0]
    doc, data = json.loads(raw[20:20 + n]), raw[28 + n:]

    def view(i):
        a = doc['accessors'][i]
        c = WIDTH[a['type']]
        at = doc['bufferViews'][a['bufferView']].get('byteOffset', 0) + a.get('byteOffset', 0)
        return np.frombuffer(data, TYPES[a['componentType']], a['count'] * c, at).reshape(a['count'], c)

    prim = doc['meshes'][0]['primitives'][0]
    at = {k: view(v) for k, v in prim['attributes'].items()}
    joints = {doc['nodes'][j]['name']: (np.array(doc['nodes'][j]['translation']), turn(doc['nodes'][j]['rotation'])) for j in doc['skins'][0]['joints']}
    order = [doc['nodes'][j]['name'] for j in doc['skins'][0]['joints']]
    return at['POSITION'].astype(float), at['TEXCOORD_0'].astype(float), at['JOINTS_0'].astype(int), at['WEIGHTS_0'].astype(float), view(prim['indices']).reshape(-1, 3).astype(int), joints, order


def bones_of(joints):
    """Where each of the game's bones is and which way it is turned, in the wrist's frame."""
    half = np.diag([-1.0, 1.0, -1.0])  # (theirs looks the other way)
    wrist = joints['wrist'][0]
    place = lambda name: half @ (joints[name][0] - wrist)
    own = {b: (np.zeros(3), np.eye(3)) for b in ('hand', 'palm', 'fore')}

    def bone(name, at, to, back):
        y = place(at) - place(to)
        y /= np.linalg.norm(y)
        x = -(half @ joints[back][1] @ np.array([0.0, 1.0, 0.0]))  # (the nail's side is theirs' up)
        x -= y * (x @ y)
        x /= np.linalg.norm(x)
        own[name] = (place(at), np.stack([x, y, np.cross(x, y)], 1))

    parts = ('phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip')
    for f in FINGERS:
        theirs = 'pinky' if f == 'little' else f
        for k in range(3):
            bone(f'{f}{k}', f'{theirs}-finger-{parts[k]}', f'{theirs}-finger-{parts[k + 1]}', f'{theirs}-finger-{parts[k]}')
    bone('thumbBase', 'thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-metacarpal')
    bone('thumb0', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-phalanx-proximal')
    bone('thumb1', 'thumb-phalanx-distal', 'thumb-tip', 'thumb-phalanx-distal')
    return own


def whose(name):
    if name.startswith('thumb'):
        return {'thumb-metacarpal': 'thumbBase', 'thumb-phalanx-proximal': 'thumb0'}.get(name, 'thumb1')
    f = name.split('-')[0].replace('pinky', 'little')
    for part, k in (('proximal', 0), ('intermediate', 1), ('distal', 2), ('tip', 2)):
        if name.endswith(part) and f in FINGERS:
            return f'{f}{k}'
    return 'palm' if f in FINGERS else 'hand'


def finer(pos, weight, face, uv, uv_face):
    """One of Loop's subdivisions: the skin and its bones drawn smooth, its page only halved."""
    def halves(f):
        e = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1)
        both, which = np.unique(e, axis=0, return_inverse=True)
        return both, which.reshape(3, -1).T

    edge, of = halves(face)
    n, m = len(pos), len(edge)
    third = np.concatenate([face[:, 2], face[:, 0], face[:, 1]])
    flat = np.concatenate([of[:, 0], of[:, 1], of[:, 2]])
    uses = np.bincount(flat, minlength=m)
    inner = uses == 2

    def drawn(v):
        far = np.zeros((m, v.shape[1]))
        np.add.at(far, flat, v[third])
        mid = 0.5 * (v[edge[:, 0]] + v[edge[:, 1]])
        odd = np.where(inner[:, None], 0.75 * mid + 0.125 * far, mid)
        near, count = np.zeros_like(v), np.zeros(n)
        for a, b in ((0, 1), (1, 0)):
            np.add.at(near, edge[:, a], v[edge[:, b]])
            np.add.at(count, edge[:, a], 1)
        beta = (0.625 - (0.375 + 0.25 * np.cos(2 * np.pi / count)) ** 2) / count
        even = v * (1 - count * beta)[:, None] + near * beta[:, None]
        rim = edge[~inner]
        side, on = np.zeros_like(v), np.zeros(n, bool)
        for a, b in ((0, 1), (1, 0)):
            np.add.at(side, rim[:, a], v[rim[:, b]])
            on[rim[:, a]] = True
        even[on] = 0.75 * v[on] + 0.125 * side[on]
        return np.concatenate([even, odd])

    def split(f, h, base):
        a, b, c = f.T
        x, y, z = (h + base).T
        return np.concatenate([np.stack(t, 1) for t in ((a, x, z), (x, b, y), (z, y, c), (x, y, z))])

    uv_edge, uv_of = halves(uv_face)
    return drawn(pos), drawn(weight), split(face, of, n), np.concatenate([uv, uv[uv_edge].mean(1)]), split(uv_face, uv_of, len(uv))


def normals(pos, face):
    a, b, c = pos[face[:, 0]], pos[face[:, 1]], pos[face[:, 2]]
    each = np.cross(b - a, c - a)
    n = np.zeros_like(pos)
    for k in range(3):
        np.add.at(n, face[:, k], each)
    return n / np.linalg.norm(n, axis=1, keepdims=True)


def baked(values, uv, face, uv_face):
    """What stands at each point of the skin, laid over its page: (the values, whether there is skin there)."""
    out = np.zeros((SIZE, SIZE, values.shape[1]))
    there = np.zeros((SIZE, SIZE), bool)
    at = uv[uv_face] * SIZE - 0.5
    for t in range(len(face)):
        (ax, ay), (bx, by), (cx, cy) = at[t]
        det = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
        if abs(det) < 1e-9:
            continue
        x0, x1 = int(np.ceil(min(ax, bx, cx) - 0.6)), int(np.floor(max(ax, bx, cx) + 0.6))
        y0, y1 = int(np.ceil(min(ay, by, cy) - 0.6)), int(np.floor(max(ay, by, cy) + 0.6))
        x, y = np.meshgrid(np.arange(max(x0, 0), min(x1, SIZE - 1) + 1), np.arange(max(y0, 0), min(y1, SIZE - 1) + 1))
        k1 = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / det
        k2 = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / det
        inside = (k1 > -0.04) & (k2 > -0.04) & (k1 + k2 < 1.04)
        k1, k2, x, y = k1[inside], k2[inside], x[inside], y[inside]
        a, b, c = values[face[t]]
        out[y, x] = a + k1[:, None] * (b - a) + k2[:, None] * (c - a)
        there[y, x] = True
    return out, there


class Grain:
    """Noise through the hand's own space, about 0 with a deviation of 1: it meets itself wherever its page is cut."""
    def __init__(self, seed):
        self.rng = np.random.default_rng(seed)

    def __call__(self, p, metres, stretch=(1, 1, 1)):
        box = ndimage.gaussian_filter(self.rng.standard_normal((48, 48, 48)), 0.8, mode='wrap')
        f = ndimage.map_coordinates(box, (p / metres * np.array(stretch) + self.rng.random(3) * 48).T, order=1, mode='grid-wrap')
        return f / box.std()

    def cloud(self, p, metres, octaves=3):
        return sum(self(p, metres / 2 ** k) * 0.6 ** k for k in range(octaves)) / 1.25


def line(p, points):
    """How far each of `p` (y, z) lies from a line drawn smoothly through `points`, and how far along it, 0..1."""
    pts = np.array(points, float)
    t = np.linspace(0, len(pts) - 1, 1200)
    from scipy.interpolate import CubicSpline
    curve = CubicSpline(np.arange(len(pts)), pts)(t)
    far, i = cKDTree(curve).query(p, distance_upper_bound=0.012, workers=-1)
    i = np.minimum(i, 1199)
    return np.minimum(far, 0.012), i / 1199


def sculpt(p, n, w, own, reach):
    """What a hand has over a smooth one, at each of the points: its height in metres (coarse, and fine), its colour, its gloss."""
    g = Grain(7)
    share = {b: w[:, i] for i, b in enumerate(BONES)}
    share['hand'] = share['hand'] + share['fore']
    wob = np.stack([g(p, 0.006), g(p, 0.006), g(p, 0.006)], 1)
    rough = g.cloud(p, 0.012, 4)
    coarse, fine = np.zeros(len(p)), np.zeros(len(p))
    red = np.zeros(len(p))
    dark = np.zeros(len(p))
    back = smooth(0.15, 0.75, -n[:, 0])
    palm = smooth(0.15, 0.7, n[:, 0])
    body = share['hand'] + share['palm'] + share['thumbBase']

    # sinews and veins over the back
    for f, k in zip(FINGERS, (1.0, 1.0, 0.85, 0.6)):
        to = own[f + '0'][0]
        far, along = line(p[:, 1:], [(-0.004, 0.2 * to[2]), (0.5 * to[1], 0.66 * to[2]), (to[1], to[2])])
        coarse += 0.75 * MM * k * bell(far, 2.3 * MM) * smooth(0, 0.25, along) * back * (0.4 + 0.6 * body)
    blue = np.zeros(len(p))
    for course in ([(0.012, -0.010), (-0.014, -0.012), (-0.034, -0.008), (-0.052, -0.020), (-0.076, -0.026)], [(-0.034, -0.008), (-0.050, 0.004), (-0.064, 0.008), (-0.080, 0.010)],
                   [(0.012, 0.014), (-0.012, 0.019), (-0.036, 0.018), (-0.050, 0.004)], [(-0.036, 0.018), (-0.056, 0.026), (-0.074, 0.030)], [(-0.052, -0.020), (-0.058, -0.034), (-0.070, -0.042)]):
        far, along = line(p[:, 1:] + 1.6 * MM * wob[:, 1:], course)
        v = bell(far, 1.5 * MM) * back * smooth(1.0, 0.8, along)
        coarse += 0.36 * MM * v
        blue = np.maximum(blue, bell(far, 2.2 * MM) * back * smooth(1.0, 0.8, along))

    # the lines of the palm
    lines = np.zeros(len(p))
    for course, deep in (([(-0.071, 0.040), (-0.067, 0.020), (-0.053, 0.007), (-0.032, 0.001), (-0.010, 0.004)], 1.0), ([(-0.071, 0.038), (-0.066, 0.012), (-0.057, -0.012), (-0.046, -0.034)], 0.85),
                         ([(-0.088, 0.008), (-0.077, -0.004), (-0.069, -0.022), (-0.066, -0.046)], 0.95), ([(-0.060, -0.004), (-0.040, -0.010), (-0.018, -0.008)], 0.4), ([(0.000, 0.026), (0.001, 0.000), (0.000, -0.026)], 0.8)):
        far, along = line(p[:, 1:] + 0.7 * MM * wob[:, 1:], course)
        cut = deep * palm * np.minimum(1, 0.25 + 4 * np.minimum(along, 1 - along) + (deep > 0.9) * 0.3)
        fine -= 0.42 * MM * bell(far, 0.55 * MM) * cut
        coarse -= 0.5 * MM * bell(far, 2.6 * MM) * cut
        lines = np.maximum(lines, bell(far, 0.8 * MM) * cut)

    nail = np.zeros(len(p))
    bed, moon, edge = np.zeros(len(p)), np.zeros(len(p)), np.zeros(len(p))
    knuckled = np.zeros(len(p))
    for f in FINGERS + ('thumb',):
        chain = [f'{f}{k}' for k in range(3)] if f != 'thumb' else ['thumb0', 'thumb1']
        on = np.clip(sum(share[b] for b in chain) * 1.6, 0, 1)
        for j, b in enumerate(chain):
            at, frame = own[b]
            q = (p - at) @ frame
            m = n @ frame
            along, side = -q[:, 1], q[:, 2] + 0.5 * MM * wob[:, 0]
            half = reach[b][1]
            nailward, padward = smooth(0.0, 0.65, -m[:, 0]), smooth(0.0, 0.6, m[:, 0])
            first = j == 0 and f != 'thumb'
            # over a joint: slack skin in folds, bowed away from its middle
            span = 9 * MM if first else 5.2 * MM if j < len(chain) - 1 or f == 'thumb' else 3.6 * MM
            near = bell(along + (1.5 * MM if not first else 0), span) * nailward * (0.55 if first else 1.0) * np.clip(on + 0.7 * first, 0, 1)
            coarse += (1.1 if first else 0.5) * MM * bell(along, 1.25 * span) * bell(side, 0.75 * half) * nailward * np.clip(on + first, 0, 1)
            knuckled = np.maximum(knuckled, near)
            red += (0.3 if first else 0.42) * near * bell(side, 0.8 * half)
            for k in range(-3, 4):
                gap = (2.4 if first else 1.75 if span > 5 * MM else 1.35) * MM
                bow = np.sign(k) * 0.055 * side ** 2 / half + 0.38 * MM * wob[:, 2] + 0.25 * MM * g(p, 0.0021)
                fold = bell(along - k * gap - bow, (0.3 + 0.12 * (k % 2)) * MM) * smooth(1.05 * half, 0.45 * half, np.abs(side))
                fine -= (0.32 if k % 2 == 0 else 0.2) * MM * fold * near * (0.6 if first else 1.0)
                dark += 0.34 * fold * near * (0.5 if first else 1.0)
            # under it: the creases it bends at
            for off, deep in {True: ((21 * MM, 0.9), (23.4 * MM, 0.5)), False: ((0.6 * MM, 1.0), (-2.0 * MM, 0.6)) if j == 1 and f != 'thumb' else ((0.4 * MM, 1.0),)}[first]:
                fold = bell(along - off - 0.2 * MM * wob[:, 1] - 0.02 * side ** 2 / half, 0.42 * MM) * padward * on
                fine -= 0.36 * MM * deep * fold
                coarse -= 0.55 * MM * deep * bell(along - off, 1.9 * MM) * padward * on
                lines = np.maximum(lines, 0.8 * deep * fold)
        at, frame = own[chain[-1]]
        q, m = (p - at) @ frame, n @ frame
        long, half = reach[chain[-1]]
        a0, a1 = (0.40 if f != 'thumb' else 0.36) * long, 0.985 * long
        u, v = (-q[:, 1] - a0) / (a1 - a0), q[:, 2] / (0.80 * half)
        round_ = np.where(u < 0.32, np.sqrt(np.clip(1 - ((0.32 - np.clip(u, -1, 0.32)) / 0.36) ** 2, 0, 1)), 1.0) * (1 - 0.06 * smooth(0.6, 1.0, u))
        wide = 0.80 * half
        inside = np.minimum.reduce([(round_ - np.abs(v)) * wide, (u + 0.04) * (a1 - a0), (1.0 - u) * (a1 - a0) + 0.0002])  # metres within its edge
        facing = smooth(-0.05, 0.3, -m[:, 0]) * smooth(0.5, 0.9, share[chain[-1]])
        plate = smooth(-0.12 * MM, 0.12 * MM, inside) * facing
        nail = np.maximum(nail, plate)
        rim = bell(inside, 0.34 * MM) * facing
        fine -= 0.3 * MM * rim * smooth(1.04, 0.86, u)
        coarse += 0.42 * MM * bell(inside + 1.1 * MM, 1.0 * MM) * facing * smooth(1.0, 0.75, u)  # the fold of skin it lies in
        coarse += plate * (0.42 * smooth(0.55, 1.0, u) - 0.28 * smooth(0.5, 0.1, u)) * MM
        fine += plate * 0.016 * MM * np.sin(v * 24 + 2 * rough)  # (ridged along its length)
        dark += 0.5 * rim
        edge = np.maximum(edge, plate * smooth(0.885, 0.925, u + 0.05 * v * v))
        moon = np.maximum(moon, plate * smooth(0.02, -0.02, np.hypot(u - 0.02, 0.42 * v) - 0.2) * (0.35 if f == 'little' else 0.8))
        bed = np.maximum(bed, plate)
        red += 0.5 * smooth(0.5 * long, long, -q[:, 1]) * share[chain[-1]] * (1 - plate)

    # the lattice of the skin: small cells between crossing creases, finer in the palm; and pores where they cross
    rng = np.random.default_rng(3)
    skin = 1 - nail
    cells = np.zeros(len(p))
    for spacing, deep, where in ((1.25, 0.075, 1 - palm), (0.6, 0.03, 1 - 0.4 * palm), (0.95, 0.035, palm)):
        sites = p[rng.choice(len(p), min(len(p), int(0.055 / (spacing * MM) ** 2)), replace=False)]
        d, _ = cKDTree(sites + rng.normal(0, 0.05 * MM, sites.shape)).query(p + 0.12 * MM * wob, k=2, workers=-1)
        groove = 1 - smooth(0.0, 0.3 * spacing * MM, d[:, 1] - d[:, 0])
        fine -= deep * MM * groove * where * skin * (0.7 + 0.8 * knuckled)
        cells += groove * where * (0.55 if spacing > 1 else 0.25)
    fine += 0.018 * MM * g(p, 0.0007) * skin + 0.05 * MM * rough * skin

    tone = np.array([0.795, 0.595, 0.475])
    c = np.broadcast_to(tone, (len(p), 3)).copy()
    c *= (1 + 0.035 * rough + 0.02 * g(p, 0.0016))[:, None]
    c *= 1 + np.clip(red + 0.35 * palm * body + 0.12 * g.cloud(p, 0.02, 3), -0.3, 1.2)[:, None] * np.array([0.035, -0.115, -0.13])
    c *= 1 - blue[:, None] * np.array([0.085, 0.035, 0.012])
    c *= 1 - np.clip(0.11 * cells * skin + 0.3 * lines + 0.4 * dark * skin, 0, 0.65)[:, None] * np.array([0.72, 0.95, 1.0])
    spots = smooth(1.75, 2.3, g(p, 0.0032)) * smooth(0.2, 1.4, g(p, 0.02)) * (1 - palm)
    c *= 1 - spots[:, None] * np.array([0.10, 0.17, 0.2])
    plate = np.array([0.83, 0.625, 0.545]) * (1 + 0.02 * rough)[:, None]
    plate = plate * (1 - moon[:, None]) + np.array([0.87, 0.755, 0.685]) * moon[:, None]
    plate = plate * (1 - edge[:, None]) + np.array([0.86, 0.79, 0.68]) * edge[:, None]
    c = c * (1 - bed[:, None]) + plate * (1 - 0.4 * dark[:, None]) * bed[:, None]
    gloss = np.clip(0.40 + 0.05 * rough - 0.14 * cells - 0.25 * lines + 0.06 * palm, 0.12, 0.6) * (1 - nail) + (0.72 - 0.25 * edge) * nail
    return coarse, fine, np.clip(c, 0, 1), gloss


STITCH = 2.7 * MM  # from one stitch of a glove to the next


def gloved(p, n, w, own, reach):
    """And what a glove has (2027-01-01: it was a brown skin, with the lines of a palm): a dark hide a millimetre thick, cut in pieces and sewn. Its fingers' two sides, the thumb let in at its root and
    the edge of the hand are each a raised seam with a row of stitches, three ribs run down its back, its end is turned over in a roll; and what there is of folds is a hide's, that gives where a hand
    bends: wide, soft and few."""
    g = Grain(19)
    share = {b: w[:, i] for i, b in enumerate(BONES)}
    share['hand'] = share['hand'] + share['fore']
    wob = np.stack([g(p, 0.009), g(p, 0.009), g(p, 0.009)], 1)
    rough = g.cloud(p, 0.014, 4)
    coarse, fine = np.full(len(p), 0.75 * MM), np.zeros(len(p))
    fold, seam, thread, tight = np.zeros(len(p)), np.zeros(len(p)), np.zeros(len(p)), np.zeros(len(p))
    back, palm = smooth(0.15, 0.75, -n[:, 0]), smooth(0.15, 0.7, n[:, 0])

    def sewn(far, along, where, high=0.55, wide=0.95):
        """Two hides' edges sewn together: `far` from the seam and `along` it, metres."""
        nonlocal coarse, fine, seam, thread
        coarse += high * MM * bell(far, wide * MM) * where
        for s in (-1, 1):  # (sunk on either side of it, where the thread draws it down)
            fine -= 0.2 * MM * bell(far - s * 1.75 * wide * MM, 0.5 * MM) * where
            seam = np.maximum(seam, 0.75 * bell(far - s * 1.75 * wide * MM, 0.6 * MM) * where)
        beat = np.sin(along / STITCH * 2 * np.pi)
        laid = bell(far - 0.25 * MM * beat, 0.42 * MM) * smooth(-0.35, 0.15, beat) * where
        fine += 0.16 * MM * laid - 0.14 * MM * bell(far, 0.5 * MM) * smooth(-0.45, -0.85, beat) * where
        thread = np.maximum(thread, laid)

    def give(d, deep, wide, where):
        """The hide folded across: a valley as wide as a pencil's line is not, and a roll on either side of it."""
        nonlocal coarse, fine, fold
        k = deep * where
        coarse += MM * k * (0.5 * bell(d - 2.3 * wide, 1.5 * wide) + 0.5 * bell(d + 2.3 * wide, 1.5 * wide) - 0.45 * bell(d, 1.3 * wide))
        fine -= 0.12 * MM * bell(d, 0.55 * wide) * k
        fold = np.maximum(fold, bell(d, 0.8 * wide) * k)

    def crazed(q, metres, stretch, thin, deep, where):
        """What a hide has where it has been bent ten thousand times: fine creases that wander, meet and break off, each as long as it happens to be."""
        nonlocal fine, coarse, worn
        runs = 1 - np.abs(g(q, metres, stretch) + 0.35 * g(q, 0.45 * metres, stretch)) / thin
        breaks = smooth(-0.5, 0.7, g(q, 1.9 * metres))
        k = smooth(0.0, 1.0, runs) * breaks * where
        fine -= deep * MM * k
        coarse += 0.4 * deep * MM * smooth(-1.6, 0.0, runs) * (1 - smooth(0.0, 0.6, runs)) * breaks * where  # (and it stands up a little on either side of one)
        worn = np.maximum(worn, k)

    worn = np.zeros(len(p))
    # it is a loose thing on a hand: it bulges and lies hollow, across a finger more than along one, and a light on it is never one clean streak
    loose = smooth(HEM - 7 * MM, HEM - 15 * MM, p[:, 1])
    coarse += (0.2 * g(p, 0.0085, (1, 1.5, 0.8)) + 0.11 * g(p, 0.0042, (1, 1.35, 0.8))) * MM * loose
    fine += 0.045 * g(p, 0.0021, (1, 1.3, 0.8)) * MM * loose
    # three ribs down the back, from between the knuckles
    for a, b in zip(FINGERS, FINGERS[1:]):
        at = 0.5 * (own[a + '0'][0] + own[b + '0'][0])
        course = [(at[1] - 0.002, at[2]), (0.62 * at[1], 0.86 * at[2]), (0.3 * at[1], 0.62 * at[2])]
        far, along = line(p[:, 1:], course)
        ends = smooth(0, 0.3, along) * smooth(1, 0.62, along) * back  # (each rises out of the hide and is lost in it again)
        long = sum(np.hypot(x1 - x0, y1 - y0) for (x0, y0), (x1, y1) in zip(course, course[1:]))
        sewn(far, along * long, ends, 0.95, 1.35)
    # the thumb, let in at its root; and the edge of the hand, from the little finger to the hem
    at, frame = own['thumbBase']
    q, m = (p - at) @ frame, n @ frame
    d = -q[:, 1] - 0.42 * reach['thumbBase'][0] + 0.45 * q[:, 2] - 0.12 * q[:, 0] + 0.8 * MM * wob[:, 0]
    sewn(d, np.arctan2(q[:, 2], q[:, 0]) * 0.019, smooth(0.3, 0.55, share['thumbBase'] + share['thumb0']) * (1 - smooth(0.2, 0.6, share['thumb1'])))
    edge = (n[:, 0] - 0.02) * 0.014
    sewn(edge, p[:, 1], smooth(-0.5, -0.8, n[:, 2]) * smooth(-0.068, -0.055, p[:, 1]) * smooth(HEM - 7 * MM, HEM - 9 * MM, p[:, 1]) * np.clip(1.4 * (share['hand'] + share['palm']), 0, 1))
    # where the palm closes, and where the wrist bends
    for course, deep, wide in (([(-0.066, 0.030), (-0.060, 0.006), (-0.052, -0.022), (-0.046, -0.040)], 0.6, 1.7), ([(0.006, 0.030), (0.010, 0.0), (0.005, -0.030)], 0.75, 1.9), ([(0.015, 0.024), (0.0185, -0.002), (0.016, -0.026)], 0.5, 1.5)):
        far, along = line(p[:, 1:] + 1.6 * MM * wob[:, 1:], course)
        give(far, deep, wide * MM, (palm if course[0][0] < 0 else 0.45 + 0.55 * palm) * smooth(0, 0.2, along) * smooth(1, 0.8, along) * (0.45 + 0.55 * smooth(-0.9, 0.5, g(p, 0.011))))
    flat = palm * np.clip(1.3 * (share['hand'] + share['palm'] + share['thumbBase']), 0, 1) * smooth(HEM - 9 * MM, HEM - 16 * MM, p[:, 1])
    crazed(p, 0.0105, (1, 1.5, 0.75), 0.13, 0.15, flat * (0.3 + 0.7 * smooth(0.035, 0.012, np.abs(p[:, 1] + 0.052))))
    crazed(p, 0.0052, (1, 1.2, 0.8), 0.15, 0.085, flat * 0.9)
    crazed(p, 0.0062, (1, 2.1, 0.6), 0.14, 0.09, back * np.clip(share['hand'] + share['palm'], 0, 1) * 0.55)
    # its end, turned over in a roll and sewn down
    coarse += 0.85 * MM * np.sqrt(np.clip(1 - ((p[:, 1] - HEM + 3.1 * MM) / (3.1 * MM)) ** 2, 0, 1))
    around = np.arctan2(p[:, 2], p[:, 0]) * 0.027
    down = p[:, 1] - HEM + 7.6 * MM
    fine -= 0.2 * MM * bell(down - 1.1 * MM, 0.45 * MM)
    seam = np.maximum(seam, 0.8 * bell(down - 1.2 * MM, 0.55 * MM))
    beat = np.sin(around / STITCH * 2 * np.pi)
    laid = bell(down, 0.38 * MM) * smooth(-0.35, 0.15, beat)
    fine += 0.13 * MM * laid
    thread = np.maximum(thread, laid)

    lot = np.random.default_rng(41)

    def fans(along, side, half, deep, where, j):
        """A finger's fold: no ring, but some that set out from either side by turns, lean toward each other and are lost about the middle; none goes the whole way across."""
        turned, first = side / half, lot.choice([-1, 1])
        count = 5 if j else 4
        for k in range(count):
            s = first * (1 if k % 2 else -1)
            off = ((k + 0.5) / count - 0.5) * 6.4 * MM + lot.uniform(-0.5, 0.5) * MM
            lean, bow = -0.24 * off / (3.2 * MM) * s + lot.uniform(-0.13, 0.13), lot.uniform(-0.2, 0.2)
            mid = 1 - 0.55 * abs(off) / (3.2 * MM)  # (the one where it bends is the deepest and the longest)
            ends = lot.uniform(-0.35, 0.1) + 0.5 * mid
            across = smooth(-1.25, -0.85, s * turned) * smooth(ends, ends - 0.7, s * turned) * (0.45 + 0.55 * smooth(-0.8, 0.6, g(p, 0.0055)))
            way = along - off - lean * (side + s * half) - bow * (turned ** 2) * half + lot.uniform(0.8, 1.3) * MM * g(p, 0.0068)
            give(way, deep * mid * lot.uniform(0.75, 1.1), lot.uniform(0.85, 1.45) * MM, where * across)

    for f in FINGERS + ('thumb',):
        chain = [f'{f}{k}' for k in range(3)] if f != 'thumb' else ['thumb0', 'thumb1']
        on = np.clip(sum(share[b] for b in chain) * 1.6, 0, 1)
        for j, b in enumerate(chain):
            at, frame = own[b]
            q, m = (p - at) @ frame, n @ frame
            along, side, half = -q[:, 1], q[:, 2], reach[b][1]
            mine = smooth(0.35, 0.65, share[b])
            first = j == 0 and f != 'thumb'
            # sewn along both its sides
            sewn((m[:, 0] - 0.1) * 0.9 * half, along + 0.021 * j, mine * smooth(0.45, 0.75, np.abs(m[:, 2])) * (smooth(0.004, 0.014, along) if first else 1.0), 0.5, 0.85)
            nailward, padward = smooth(0.0, 0.65, -m[:, 0]), smooth(0.0, 0.6, m[:, 0])
            if first:
                coarse += 1.1 * MM * bell(along, 0.011) * bell(side, 0.75 * half) * nailward
                tight = np.maximum(tight, 0.8 * bell(along, 0.009) * bell(side, 0.7 * half) * nailward)
                fans(along - 0.0205, side, half, 0.7, padward * on, j)
            else:
                coarse += 0.35 * MM * bell(along, 0.006) * nailward * on
                tight = np.maximum(tight, 0.65 * bell(along, 0.0065) * bell(side, 0.8 * half) * nailward * on)
                fans(along, side, half, 0.85, padward * on, j)
                crazed(q, 0.0068, (0.8, 2.4, 0.5), 0.15, 0.1, nailward * on * bell(along, 0.0075))
            crazed(q, 0.0056, (0.8, 2.2, 0.55), 0.16, 0.1, padward * mine * (0.45 + 0.55 * bell(along, 0.008)))

    # the grain of the hide: pebbles, stretched smooth over a knuckle
    rng = np.random.default_rng(3)
    for spacing, deep in ((1.3, 0.075), (0.7, 0.04)):
        sites = p[rng.choice(len(p), min(len(p), int(0.055 / (spacing * MM) ** 2)), replace=False)]
        d, _ = cKDTree(sites).query(p + 0.12 * MM * wob, k=2, workers=-1)
        fine -= deep * MM * (1 - smooth(0.0, 0.4 * spacing * MM, d[:, 1] - d[:, 0])) * (1 - 0.7 * tight)
    fine += 0.05 * MM * rough
    # where he takes hold of things it is rubbed: paler, and with a shine; and what rubs off stays in its folds
    pads = np.zeros(len(p))
    for f in FINGERS + ('thumb',):
        last = f'{f}2' if f != 'thumb' else 'thumb1'
        at, frame = own[last]
        q, m = (p - at) @ frame, n @ frame
        pads = np.maximum(pads, smooth(0.0, 0.5, m[:, 0]) * smooth(0.25 * reach[last][0], 0.7 * reach[last][0], -q[:, 1]) * smooth(0.35, 0.65, share[last]))
    rubbed = np.clip(pads * (0.75 + 0.3 * rough) + 0.4 * flat * smooth(0.2, 1.3, g(p, 0.016)), 0, 1)
    c = np.broadcast_to(np.array([0.40, 0.245, 0.15]), (len(p), 3)) * (1 + 0.075 * rough + 0.04 * g(p, 0.0021) + 0.1 * tight + 0.13 * rubbed)[:, None]
    c = c * (1 - 0.5 * np.clip(0.5 * fold + seam + 0.42 * worn, 0, 1))[:, None]
    c = c * (1 - 0.9 * thread)[:, None] + np.array([0.60, 0.45, 0.30]) * (0.9 * thread)[:, None]
    gloss = np.clip(0.5 + 0.06 * rough + 0.07 * tight + 0.07 * rubbed - 0.14 * fold - 0.12 * worn - 0.18 * seam - 0.22 * thread, 0.1, 0.68)
    # and out of it the bare wrist
    bare = smooth(HEM - 0.2 * MM, HEM + 0.2 * MM, p[:, 1])
    skin = sculpt(p, n, w, own, reach)
    coarse, fine, gloss = (a * (1 - bare) + b * bare for a, b in ((coarse, skin[0]), (fine, skin[1]), (gloss, skin[3])))
    c = c * (1 - bare)[:, None] + skin[2] * bare[:, None] * (1 - 0.6 * bell(p[:, 1] - HEM, 2.5 * MM))[:, None]
    return coarse, fine, np.clip(c, 0, 1), gloss


def pressed(coarse, pos, n):
    """A glove's form where it takes hold of things: there the hide is pressed to the hand, and its seams and rolls are on its page alone (or what was fitted into the bare palm would go into them)."""
    holds = smooth(0.0, 0.4, n[:, 0]) * smooth(HEM - 8 * MM, HEM - 14 * MM, pos[:, 1])
    return np.minimum(coarse, (0.8 + 3 * (1 - holds)) * MM)


def fill(img, there):
    """What lies beside the skin on its page takes the nearest of it, so nothing foreign is read over an edge."""
    near = ndimage.distance_transform_edt(~there, return_distances=False, return_indices=True)
    return img[tuple(near)]


def forearm(pos, w, face, uv, uv_face):
    """The lid over its wrist taken off, and the end of a forearm put there, as long as goes up a sleeve; its page lies where the lid's did."""
    lid = (uv[uv_face].mean(1) < (0.37, 0.29)).all(1)
    face, uv_face = face[~lid], uv_face[~lid]
    edges = np.concatenate([face[:, [0, 1]], face[:, [1, 2]], face[:, [2, 0]]])
    twice = {(b, a) for a, b in edges}
    after = {b: a for a, b in edges if (a, b) not in twice}  # (round the rim the other way: its faces are to lie as the hand's do)
    rim = [next(iter(after))]
    while after[rim[-1]] != rim[0]:
        rim.append(after[rim[-1]])
    assert len(rim) == len(after)
    at, k = pos[rim], len(rim)
    mid = at.mean(0)
    round_ = np.concatenate([[0], np.cumsum(np.linalg.norm(np.roll(at, -1, 0) - at, axis=1))])
    rows, top = 12, 0.118
    n, points, places, more, more_uv = len(pos), [], [], [], []
    for i in range(rows + 1):
        h = i / rows
        y = at[:, 1] + (top - at[:, 1]) * h
        wide = 1 + 0.2 * h + 0.05 * h * h
        points.append(np.stack([mid[0] + (at[:, 0] - mid[0]) * (wide + 0.12 * h), y, mid[2] + (at[:, 2] - mid[2]) * wide], 1))
        places.append(np.stack([0.014 + 0.335 * round_ / round_[-1], np.full(k + 1, 0.014 + 0.25 * h)], 1))
    row = lambda i, j: rim[j % k] if i == 0 else n + (i - 1) * k + j % k
    place = lambda i, j: len(uv) + i * (k + 1) + j
    for i in range(rows):
        for j in range(k):
            for t in (((i, j), (i, j + 1), (i + 1, j)), ((i + 1, j), (i, j + 1), (i + 1, j + 1))):
                more.append([row(*q) for q in t])
                more_uv.append([place(*q) for q in t])
    pos = np.concatenate([pos] + points[1:])
    arm = np.zeros((rows * k, len(BONES)))
    arm[:, 0] = 1
    return pos, np.concatenate([w, arm]), np.concatenate([face, more]), np.concatenate([uv] + places), np.concatenate([uv_face, more_uv])


def form():
    """The hand smooth and plain, with its bones, and the places of its page."""
    pos, uv, bone, weight, face, joints, order = read(HERE / 'hand' / 'generic-hand-right.glb')
    own = bones_of(joints)
    pos = (pos - joints['wrist'][0]) * np.array([-1, 1, -1])
    w = np.zeros((len(pos), len(BONES)))
    for k in range(4):
        np.add.at(w, (np.arange(len(pos)), [BONES.index(whose(order[b])) for b in bone[:, k]]), weight[:, k])
    # one point where its page is cut in two
    _, first, same = np.unique(np.round(pos * 1e5), axis=0, return_index=True, return_inverse=True)
    same = same.ravel()
    uv_face, face = face, same[face]
    pos, w = pos[first], w[first]
    pos, w, face, uv, uv_face = forearm(pos, w, face, uv, uv_face)
    for _ in range(2):
        pos, w, face, uv, uv_face = finer(pos, w, face, uv, uv_face)
    n = normals(pos, face)
    pos = pos + n * 0.0004  # (what the smoothing took of it)
    w = np.where(w < 0.02, 0, w)
    w /= w.sum(1, keepdims=True)
    still = smooth(-0.014, 0.024, pos[:, 1])
    w *= 1 - still[:, None]
    w[:, BONES.index('fore')] += still
    reach = {}
    for b in BONES[2:-1]:
        q = (pos - own[b][0]) @ own[b][1]
        mine = w[:, BONES.index(b)] > 0.6
        reach[b] = (float((-q[mine, 1]).max()), float(np.abs(q[mine, 2]).max()) if b != 'thumbBase' else 0.015)

    laid, there = baked(np.concatenate([pos, n, w], 1), uv, face, uv_face)
    return pos, n, w, face, uv, uv_face, own, reach, laid, there


def make(name, worked, made):
    pos, n, w, face, uv, uv_face, own, reach, laid, there = made
    coarse, _, _, _ = worked(pos, n, w, own, reach)
    P, N, W = laid[there][:, :3], laid[there][:, 3:6], laid[there][:, 6:]
    N /= np.linalg.norm(N, axis=1, keepdims=True)
    big, small, colour, gloss = worked(P, N, W, own, reach)

    # which way it looks: its own smooth way, less the slope of what is laid on it
    page = lambda v: fill(spread(v, there), there)
    h, at, way = page(big + small)[..., 0], page(P), page(N)
    hu, hv = np.gradient(h, axis=1), np.gradient(h, axis=0)
    pu, pv = np.gradient(at, axis=1), np.gradient(at, axis=0)
    a, b = np.cross(pv, way), np.cross(way, pu)
    det = (pu * a).sum(-1)
    det = np.where(np.abs(det) < 1e-12, 1e-12, det)
    slope = (hu[..., None] * a + hv[..., None] * b) / det[..., None]
    size = np.linalg.norm(slope, axis=-1, keepdims=True)
    slope *= np.minimum(1, 1.4 / np.maximum(size, 1e-9))
    seen = way - slope
    seen /= np.linalg.norm(seen, axis=-1, keepdims=True)

    OUT.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(1)
    byte = lambda x: np.clip(np.round(x * 255 + (rng.random(x.shape) - 0.5) * 0.9), 0, 255).astype(np.uint8)
    Image.fromarray(byte(page(colour))).save(OUT / f'{name}.jpg', quality=92, subsampling=0)
    Image.fromarray(np.dstack([byte(fill(seen, there) * 0.5 + 0.5), byte(page(gloss))]), 'RGBA').save(OUT / f'{name}.form.webp', quality=93, method=3, exact=True)

    # the mesh: a point for each of its places on the page
    pos = pos + n * (pressed(coarse, pos, n) if name == 'glove' else coarse)[:, None]
    n = normals(pos, face)
    pair, index = np.unique(np.stack([face.ravel(), uv_face.ravel()], 1), axis=0, return_inverse=True)
    v, t = pair.T
    top = np.argsort(-w[v], axis=1)[:, :4]
    share = np.take_along_axis(w[v], top, 1)
    share = np.round(share / share.sum(1, keepdims=True) * 255).astype(int)
    share[:, 0] += 255 - share.sum(1)
    head = json.dumps(dict(
        verts=len(v), faces=len(face), tone=[round(float(x), 4) for x in colour.mean(0)],
        bones=[dict(name=b, parent=-1 if b in ('hand', 'fore') else BONES.index('hand' if b == 'palm' else 'thumbBase' if b == 'thumb0' else f'{b[:-1]}{int(b[-1]) - 1}' if b[-1] in '12' and b != 'thumb0' else 'palm'),
                    at=[round(float(x), 6) for x in own[b][0]], axes=[round(float(x), 6) for x in own[b][1].T.ravel()]) for b in BONES],
    ), separators=(',', ':')).encode()
    head += b' ' * (-len(head) % 4)
    with open(OUT / f'{name}.bin', 'wb') as f:
        f.write(struct.pack('<4sI', b'HAND', len(head)) + head)
        f.write(pos[v].astype('<f4').tobytes() + n[v].astype('<f4').tobytes() + uv[t].astype('<f4').tobytes())
        f.write(top.astype(np.uint8).tobytes() + share.astype(np.uint8).tobytes() + index.astype('<u4').tobytes())
    print(len(v), 'points', len(face), 'faces', *(f'{q.name} {q.stat().st_size // 1024} KB' for q in sorted(OUT.glob(f'{name}.*'))))
    if '--look' in sys.argv:
        Path(sys.argv[sys.argv.index('--look') + 1]).write_text(json.dumps(dict(pos=pos[v].ravel().round(6).tolist(), nor=n[v].ravel().round(4).tolist(), uv=uv[t].ravel().round(6).tolist(), index=index.ravel().tolist())))


def spread(v, there):
    out = np.zeros((SIZE, SIZE, 1 if v.ndim == 1 else v.shape[1]))
    out[there] = v[:, None] if v.ndim == 1 else v
    return out


if __name__ == '__main__':
    made = form()
    for name, worked in (('hand', sculpt), ('glove', gloved)):
        if name in sys.argv[1:] or not {'hand', 'glove'} & set(sys.argv[1:]):
            make(name, worked, made)
