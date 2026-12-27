"""A net for the coat of each of the world's people (2026-12-27; tools/film_nets.mjs): what a film's cloth is solved on (tools/film_lay.page.js) and drawn by (src/render/film/clothNet.ts).
They were modelled as one closed skin, some faces of it a hand's breadth long and others a finger's, so nothing could be let fall that was made of those. This reads how far out the coat
reaches, every way round and all the way up, with the arms held out as it was modelled; makes one smooth body of the trunk and the sleeves; opens it down the front, about the neck, at the
wrists and along the hem, where the coat is open; and has it covered with four-cornered meshes as wide as they are high (QuadriFlow, by Blender).

    pip install bpy numpy scipy scikit-image
    python3 -I tools/film/cloth/nets.py <folder of tools/film_nets.page.js's answers> <nets.bin> <trunks.json> [--look <folder>] [who ...]

Of every one it tells: where the net's points rest, what would carry each if it were skin, how hard each is held by what it is sewn to, of which part of the coat it is; the meshes; and how much of
each corner of the body's own skin is of the coat, and how much of the collar that stands about the neck past the net. And for whoever lets it fall (tools/film/cloth/body.js) how far out the trunk itself reaches, under it.
"""

import json
import struct
import sys
from pathlib import Path

import numpy as np
from scipy import ndimage
from scipy.spatial import cKDTree

MESH = 0.0135  # metres, from one of its points to the next
ROUND = 240  # ways round the trunk its outline is read at
LOW, HIGH, ROW = 0.40, 1.64, 0.005  # ...and heights
CLOSED = {'zamacona'}  # whose coat has no opening
# What stands about a neck is told from the skin and the hair there by this: metres up where it may be, and round the neck's middle, behind the throat (`front`: the higher the further back, or it is a
# beard); how much two faces side by side may differ in how light they are painted (by e) and in any colour, to be of one thing; and how far from the middle there is nothing else, nor any ear.
COLLAR = {'from': 1.45, 'to': (1.655, 1.74), 'neck': -0.025, 'front': (0.055, 0.7), 'light': 0.42, 'colour': 0.13, 'past': (0.1, 0.112)}
ARM = ('arm', 'elbow', 'fore', 'hand', 'palm', 'thumb', 'index', 'middle', 'ring', 'little')
MOUTH = 0.012  # metres over the wrist: how far down a sleeve is cloth
NECK = 0.088  # metres round the neck that are the collar's own
FREE = 1.02  # metres up: under this the two fronts are apart
CAP = 0.03  # metres down the arm that its shoulder reaches
VOXEL = 0.005
SPLINTER = 0.0006
BIG = 1000  # what it is meshed at: Blender takes an edge under a tenth of a millimetre for none


class Body:
    def __init__(self, path: Path):
        d = json.loads(path.read_text())
        self.who, self.names = d['who'], d['names']
        self.p = np.array(d['places']).reshape(-1, 3)
        self.joints = np.array(d['joints']).reshape(-1, 4)
        self.shares = np.array(d['shares']).reshape(-1, 4)
        self.f = np.array(d['faces']).reshape(-1, 3)
        self.tones = np.array(d['tones']).reshape(-1, 3)
        self.at = {n: np.array(a) for n, a in zip(self.names, d['at']) if a}
        arm = np.array([n.startswith(ARM) for n in self.names])
        self.arm = (self.shares * arm[self.joints]).sum(1)
        self.head = (self.shares * np.array([n in ('head', 'hat') for n in self.names])[self.joints]).sum(1)


def scattered(p: np.ndarray, f: np.ndarray, step: float) -> np.ndarray:
    """Places all over these faces, no two neighbours farther apart than `step`."""
    a, b, c = p[f[:, 0]], p[f[:, 1]], p[f[:, 2]]
    long = np.max([np.linalg.norm(a - b, axis=1), np.linalg.norm(b - c, axis=1), np.linalg.norm(c - a, axis=1)], axis=0)
    out = []
    for n in np.unique(np.ceil(long / step).astype(int)):
        its = np.ceil(long / step).astype(int) == n
        i, j = np.meshgrid(np.arange(n + 1), np.arange(n + 1))
        ok = i + j <= n
        u, v = (i[ok] / n)[None, :, None], (j[ok] / n)[None, :, None]
        out.append((a[its][:, None] * (1 - u - v) + b[its][:, None] * u + c[its][:, None] * v).reshape(-1, 3))
    return np.concatenate(out)


def depth(points: np.ndarray, step: float, xs: tuple[float, float]) -> np.ndarray:
    """How far to the front each spot of the front is: rows up from LOW, columns from xs[0]."""
    cols = int((xs[1] - xs[0]) / step)
    out = np.full((int((HIGH - LOW) / ROW), cols), -1.0)
    c, r = ((points[:, 0] - xs[0]) / step).astype(int), ((points[:, 1] - LOW) / ROW).astype(int)
    ok = (c >= 0) & (c < cols) & (r >= 0) & (r < len(out))
    np.maximum.at(out, (r[ok], c[ok]), points[ok, 2])
    return out


def path(worth: np.ndarray, stiff: float) -> np.ndarray:
    """The way down a picture, a column to each row, that is worth the most and never leaps."""
    best = worth[0].copy()
    came = []
    for row in worth[1:]:
        ways = np.stack([np.roll(best, s) - stiff * abs(s) for s in (-2, -1, 0, 1, 2)])
        came.append(ways.argmax(0))
        best = ways.max(0) + row
    out = [int(best.argmax())]
    for step in reversed(came):
        out.append((out[-1] - (-2, -1, 0, 1, 2)[step[out[-1]]]) % worth.shape[1])
    return np.array(out[::-1])


def fronts(points: np.ndarray, hem: float) -> tuple[np.ndarray, np.ndarray]:
    """Where the coat's two edges run down the front: x at each height from LOW, the right one and the left."""
    step, xs = 0.002, (-0.2, 0.2)
    z = depth(points, step, xs)
    z = np.where(z < -0.5, -0.12, z)
    out = []
    rows = np.arange(len(z)) * ROW + LOW
    its = (rows > hem + 0.02) & (rows < 1.24)
    for side in (-1, 1):
        drop = np.zeros_like(z)
        for far in (2, 3, 4):  # from the coat to what is behind its edge, within a finger's breadth
            inner = np.roll(z, side * far, 1)  # what lies `far` columns nearer to the middle
            drop = np.maximum(drop, np.clip(z - inner, 0, 0.03))
        x = np.arange(z.shape[1]) * step + xs[0]
        drop[:, (x * side < 0.005) | (x * side > 0.18)] = -1
        way = path(drop[its], 0.004) * step + xs[0] + step / 2
        whole = np.interp(np.arange(len(z)), np.flatnonzero(its), way)
        out.append(ndimage.gaussian_filter1d(ndimage.median_filter(whole, 9), 4))
    return out[0], out[1]


def outline(points: np.ndarray, z0: float) -> np.ndarray:
    """How far out it is, by height and way round (0: to the front, over the left side); nothing where there is none."""
    out = np.full((int((HIGH - LOW) / ROW), ROUND), np.nan)
    x, y, z = points[:, 0], points[:, 1], points[:, 2] - z0
    r = ((y - LOW) / ROW).astype(int)
    w = np.floor((np.arctan2(x, z) / (2 * np.pi) % 1) * ROUND).astype(int) % ROUND
    ok = (r >= 0) & (r < len(out))
    flat = np.full(out.size, -1.0)
    np.maximum.at(flat, r[ok] * ROUND + w[ok], np.hypot(x, z)[ok])
    flat = flat.reshape(out.shape)
    out[flat > 0] = flat[flat > 0]
    return out


def filled(m: np.ndarray, round_: bool = True) -> np.ndarray:
    """What nothing was read at, bridged from all about it."""
    ok = ~np.isnan(m)
    tiled = np.concatenate([m, m, m], 1) if round_ else m
    good = np.concatenate([ok, ok, ok], 1) if round_ else ok
    near = ndimage.distance_transform_edt(~good, return_distances=False, return_indices=True)
    out = tiled[tuple(near)]
    for _ in range(300):
        out = np.where(good, out, ndimage.uniform_filter(out, 3, mode='nearest'))
    n = m.shape[1]
    return out[:, n:2 * n] if round_ else out


def cut(p: np.ndarray, f: np.ndarray, keep: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """What of a form `keep` (metres) is over nought at, cut clean through its faces: but no closer by a corner than would leave a splinter."""
    keep = np.where(abs(keep) < SPLINTER, 0.0, keep)
    p, new, at = list(p), [], {}

    def between(a: int, b: int) -> int:
        k = (min(a, b), max(a, b))
        if k not in at:
            t = keep[k[0]] / (keep[k[0]] - keep[k[1]])
            at[k] = len(p)
            p.append(p[k[0]] * (1 - t) + p[k[1]] * t)
        return at[k]

    whole = (keep[f] >= 0).all(1)
    some = (keep[f] > 0).any(1) & ~whole
    for tri in f[some]:
        round_ = []
        for a, b in zip(tri, np.roll(tri, -1)):
            if keep[a] >= 0:
                round_.append(a)
            if keep[a] * keep[b] < 0:
                round_.append(between(a, b))
        new += [(round_[0], round_[i - 1], round_[i]) for i in range(2, len(round_))]
    f = np.concatenate([f[whole & (keep[f] > 0).any(1)], np.array(new, int).reshape(-1, 3)])
    used, f = np.unique(f, return_inverse=True)
    return np.array(p)[used], f.reshape(-1, 3)


def welded(p: np.ndarray, f: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """The same without its splinters: corners that all but lie on each other are one, wherever that leaves two faces to an edge."""
    p = p.copy()
    e, faces = np.unique(np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1), axis=0, return_counts=True)
    by = [set() for _ in p]
    for a, b in e.tolist():
        by[a].add(b)
        by[b].add(a)
    now = np.arange(len(p))
    long = np.linalg.norm(p[e[:, 0]] - p[e[:, 1]], axis=1)
    for i in np.argsort(long)[:int((long < SPLINTER).sum())]:
        a, b = e[i]
        while now[a] != a:
            a = now[a]
        while now[b] != b:
            b = now[b]
        if a == b or len(by[a] & by[b]) != faces[i]:
            continue
        for n in by[b] - {a}:
            by[n].discard(b)
            by[n].add(a)
        by[a] = (by[a] | by[b]) - {a, b}
        p[a] = (p[a] + p[b]) / 2
        now[b] = a
    while (now[now] != now).any():
        now = now[now]
    f = now[f]
    return p, f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 2] != f[:, 0])]


def largest(p: np.ndarray, f: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """What of a form hangs together, the greatest piece of it."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    e = np.concatenate([f[:, [k, k + 1]] for k in range(f.shape[1] - 1)])
    _, its = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(p), len(p))), directed=False)
    f = f[its[f[:, 0]] == np.bincount(its).argmax()]
    used, at = np.unique(f, return_inverse=True)
    return p[used], at.reshape(f.shape)


def shell(b: Body) -> tuple[np.ndarray, np.ndarray, dict]:
    """The coat's outer side as one smooth form, open where it is open; and what was read on the way."""
    from skimage.measure import marching_cubes
    plain = (b.arm[b.f] < 0.5).all(1)
    points = scattered(b.p, b.f[plain], 0.004)
    cap = scattered(b.p, b.f[~plain & (b.p[b.f][:, :, 1] > 1.2).all(1)], 0.004)
    for side in 'RL':  # the shoulder's cap is the trunk's as far as where the arm hangs from
        down = b.at['hand' + side] - b.at['arm' + side]
        cap = cap[(cap - b.at['arm' + side]) @ (down / np.linalg.norm(down)) < CAP]
    points = np.concatenate([points, cap])
    band = points[abs(points[:, 1] - 1.18) < 0.1]
    z0 = (np.quantile(band[:, 2], 0.99) + np.quantile(band[:, 2], 0.01)) / 2
    r = outline(points, z0)
    under = ndimage.gaussian_filter(filled(outline(scattered(b.p, b.f[plain & (b.head[b.f] < 0.5).all(1)], 0.004), z0)), (1.5, 2.0), mode=('nearest', 'wrap'))
    rows = LOW + (np.arange(len(r)) + 0.5) * ROW
    full = filled(r)
    # the hem: where, going down, it falls in from the coat to the legs
    low = (rows > 0.42) & (rows < 0.80)
    even = ndimage.gaussian_filter(full, (0.6, 1.5), mode=('nearest', 'wrap'))
    fall = np.clip(even[5:] - even[:-5], 0, 0.06)
    fall = np.pad(fall, ((2, 3), (0, 0)))
    front = np.abs((np.arange(ROUND) + ROUND // 2) % ROUND - ROUND // 2) < 24
    worth = fall[low].T.copy()
    worth[front] = 0  # (in the opening there is none)
    way = path(np.concatenate([worth, worth, worth]), 0.006)[ROUND:2 * ROUND]
    hem = ndimage.gaussian_filter1d(rows[low][way], 3, mode='wrap')
    parted = b.who not in CLOSED
    edges = fronts(points, float(np.median(hem))) if parted else None
    a = (np.arange(ROUND) + 0.5) / ROUND * 2 * np.pi
    x = full * np.sin(a)
    if parted:  # where the fronts are apart, as if they were not
        for i, y in enumerate(rows):
            gap = (np.cos(a) > 0) & (x[i] > edges[0][i] - 0.004) & (x[i] < edges[1][i] + 0.004)
            if y < FREE + 0.03 and gap.any():
                r[i, gap] = np.nan
    r[rows < 0.40 + 0.0] = np.nan
    for i, h in enumerate(hem):  # and it goes on down, past its hem
        r[rows < h + 0.012, i] = np.nan
    full = filled(r)
    full = ndimage.median_filter(np.concatenate([full[:, -4:], full, full[:, :4]], 1), (5, 5), mode='nearest')[:, 4:-4]
    full = ndimage.gaussian_filter(full, (2.0, 1.6), mode=('nearest', 'wrap'))
    # the sleeves, each about its own bone
    tubes = {}
    for side, out in (('R', -1), ('L', 1)):
        s0, wrist = b.at['arm' + side], b.at['hand' + side]
        down = (wrist - s0) / np.linalg.norm(wrist - s0)
        ahead = np.array([0, 0, 1.0])
        beside = np.cross(ahead, down) * -out
        its = scattered(b.p, b.f[(b.arm[b.f] > 0.5).all(1) & (b.p[b.f][:, :, 0] * out > 0).all(1)], 0.003) - s0
        s, u, v = its @ down, its @ beside, its @ ahead
        long = np.linalg.norm(wrist - s0)
        count, first = 64, -0.04
        n = int((long + 0.05 - first) / ROW)
        k = ((s - first) / ROW).astype(int)
        mid = np.zeros((n, 2))
        for i in range(n):
            here = abs(k - i) <= 2
            if here.sum() > 40 and s[here].mean() > 0.09:
                mid[i] = [(np.quantile(u[here], 0.99) + np.quantile(u[here], 0.01)) / 2, (np.quantile(v[here], 0.99) + np.quantile(v[here], 0.01)) / 2]
            else:
                mid[i] = np.nan
        ok = ~np.isnan(mid[:, 0])
        mid = np.stack([ndimage.gaussian_filter1d(np.interp(np.arange(n), np.flatnonzero(ok), mid[ok, e]), 6) for e in (0, 1)], 1)
        inside = (k >= 0) & (k < n)
        k, uu, vv = k[inside], u[inside] - mid[k[inside], 0], v[inside] - mid[k[inside], 1]
        w = np.floor((np.arctan2(vv, uu) / (2 * np.pi) % 1) * count).astype(int) % count
        flat = np.full(n * count, -1.0)
        np.maximum.at(flat, k * count + w, np.hypot(uu, vv))
        tube = np.where(flat > 0, flat, np.nan).reshape(n, count)
        fist = long - 0.05  # under that the sleeve was drawn in about a fist: it goes on as it was above
        tube[int((fist - first) / ROW):] = np.nan
        tube = ndimage.gaussian_filter(filled(tube), (3.2, 1.6), mode=('nearest', 'wrap'))
        tubes[side] = (s0, down, beside, ahead, first, mid, tube, long)
    # one body of them, and its side
    half = 0.86
    gx, gy, gz = np.arange(-half, half, VOXEL), np.arange(LOW + 0.02, HIGH, VOXEL), np.arange(-0.34, 0.36, VOXEL)
    X, Y, Z = np.meshgrid(gx, gy, gz, indexing='ij')
    rho, ang = np.hypot(X, Z - z0), (np.arctan2(X, Z - z0) / (2 * np.pi) % 1) * ROUND - 0.5
    field = ndimage.map_coordinates(np.concatenate([full, full[:, :2]], 1), [((Y - LOW) / ROW - 0.5), ang % ROUND], order=1, mode='nearest') - rho
    for side, (s0, down, beside, ahead, first, mid, tube, long) in tubes.items():
        q = np.stack([X - s0[0], Y - s0[1], Z - s0[2]], -1)
        s, u, v = q @ down, q @ beside, q @ ahead
        k = np.clip((s - first) / ROW - 0.5, 0, len(tube) - 1)
        mu, mv = (np.interp(k, np.arange(len(mid)), mid[:, e]) for e in (0, 1))
        w = (np.arctan2(v - mv, u - mu) / (2 * np.pi) % 1) * 64 - 0.5
        its = ndimage.map_coordinates(np.concatenate([tube, tube[:, :2]], 1), [k, w % 64], order=1, mode='nearest') - np.hypot(u - mu, v - mv)
        its = np.minimum(its, s - (first + 0.02))  # (it begins within the shoulder)
        soft = 0.02
        h = np.clip(0.5 + 0.5 * (its - field) / soft, 0, 1)
        field = field * (1 - h) + its * h + soft * h * (1 - h) * 0.6
    field = ndimage.gaussian_filter(np.clip(field, -0.04, 0.04), 1.9)
    p, f, _, _ = marching_cubes(field, 0.0, spacing=(VOXEL,) * 3)
    p = p + [gx[0], gy[0], gz[0]]
    f = f[:, ::-1] if np.einsum('ij,ij->', np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]), p[f].mean(1) - [0, 1.1, z0]) < 0 else f
    # open where the coat is
    for side, (s0, down, *_, long) in tubes.items():
        beyond = (p - s0) @ down
        far = np.where(p[:, 0] * (1 if side == 'L' else -1) > 0.3, (long - MOUTH) - beyond, 1.0)
        p, f = cut(p, f, far)
    way = (np.arctan2(p[:, 0], p[:, 2] - z0) / (2 * np.pi) % 1) * ROUND - 0.5
    p, f = cut(p, f, np.where(abs(p[:, 0]) < 0.33, p[:, 1] - np.interp(way % ROUND, np.arange(ROUND + 1), np.append(hem, hem[0])), 1.0))
    neck = np.hypot(p[:, 0], (p[:, 2] + 0.012) / 1.12) - NECK
    p, f = cut(p, f, np.where(p[:, 1] > 1.40, neck, 1.0) if parted else np.where(p[:, 1] > 1.42, neck, 1.0))
    p, f = largest(p, f)
    if parted:
        i = (p[:, 1] - LOW) / ROW - 0.5
        right, left = (np.interp(i, np.arange(len(e)), e) for e in edges)
        inside = np.minimum(p[:, 0] - right, left - p[:, 0])  # how far it is into the opening
        round_ = FREE - p[:, 1]  # its top
        p, f = cut(p, f, np.where(p[:, 2] > z0, -np.minimum(inside, round_), 1.0))
        p, f = largest(p, f)
    return *largest(*welded(p, f)), {'z0': z0, 'hem': hem, 'edges': edges, 'under': under, 'long': {side: tubes[side][-1] for side in tubes}}


def meshed(p: np.ndarray, f: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    import bpy
    area = np.linalg.norm(np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]), axis=1).sum() / 2
    for seed in range(8):  # (it gives up on some, or leaves a hole of another shape: asked otherwise, it does not)
        data = bpy.data.meshes.new('coat')
        data.from_pydata((p * BIG).tolist(), [], f.tolist())
        data.update()
        o = bpy.data.objects.new('coat', data)
        bpy.context.collection.objects.link(o)
        bpy.context.view_layer.objects.active = o
        o.select_set(True)
        done = bpy.ops.object.quadriflow_remesh(use_mesh_symmetry=False, use_preserve_sharp=False, use_preserve_boundary=True, mode='FACES', target_faces=int(area / MESH**2) + 40 * seed, seed=seed)
        q = np.array([v.co[:] for v in o.data.vertices]) / BIG
        faces = [tuple(x.vertices) for x in o.data.polygons]
        bpy.data.objects.remove(o)
        if done == {'FINISHED'} and all(len(x) == 4 for x in faces):
            break
    else:
        raise ValueError('no net came of it')
    quads = np.array(faces)
    used, quads = np.unique(quads, return_inverse=True)
    q = q[used]
    return largest(q, quads.reshape(-1, 4))


def bound(b: Body, p: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """What would carry each point if it were skin: the joints of the skin round it, the nearer the more."""
    points, corner = [], []
    a, c, d = (b.p[b.f[:, k]] for k in range(3))
    n = np.clip(np.ceil(np.max([np.linalg.norm(a - c, axis=1), np.linalg.norm(c - d, axis=1), np.linalg.norm(d - a, axis=1)], axis=0) / 0.012).astype(int), 1, 40)
    dense = np.zeros((len(b.p), len(b.names)))
    np.add.at(dense, (np.arange(len(b.p))[:, None], b.joints), b.shares)
    for k in np.unique(n):
        its = b.f[n == k]
        i, j = np.meshgrid(np.arange(k + 1), np.arange(k + 1))
        ok = i + j <= k
        for u, v in zip(i[ok] / k, j[ok] / k):
            w = (1 - u - v, u, v)
            points.append(sum(b.p[its[:, e]] * w[e] for e in range(3)))
            corner.append(sum(dense[its[:, e]] * w[e] for e in range(3)))
    points, corner = np.concatenate(points), np.concatenate(corner)
    far, near = cKDTree(points).query(p, k=24)
    w = np.exp(-(far / 0.018) ** 2) + 1e-9
    own = (corner[near] * w[..., None]).sum(1) / w.sum(1, keepdims=True)
    head = [i for i, n in enumerate(b.names) if n in ('head', 'hat', 'jaw')]
    own[:, b.names.index('torso')] += own[:, head].sum(1)  # (a collar stays where it is when a head turns in it)
    own[:, head] = 0
    most = np.argsort(-own, 1)[:, :4]
    part = np.take_along_axis(own, most, 1)
    return most, part / part.sum(1, keepdims=True)


def ways(p: np.ndarray, f: np.ndarray) -> np.ndarray:
    """Which way each point of a form of three- or four-cornered faces looks."""
    n = np.zeros_like(p)
    face = np.cross(p[f[:, 2]] - p[f[:, 0]], p[f[:, -1]] - p[f[:, 1]])
    for k in range(f.shape[1]):
        np.add.at(n, f[:, k], face)
    return n / np.maximum(1e-12, np.linalg.norm(n, axis=1, keepdims=True))


def step(x: np.ndarray, a: float, b: float) -> np.ndarray:
    k = np.clip((x - a) / (b - a), 0, 1)
    return k * k * (3 - 2 * k)


def edge_at(read: dict, y: np.ndarray, side: int) -> np.ndarray:
    return np.interp((y - LOW) / ROW - 0.5, np.arange(len(read['edges'][side])), read['edges'][side])


def worn(b: Body, read: dict, q: np.ndarray, quads: np.ndarray) -> np.ndarray:
    """How much of each corner of the skin is of the coat, 0 to 1: its outer side and its lining, and nothing of what is under it or comes out of it."""
    from scipy.sparse import coo_matrix
    look = ways(q, quads)
    far, near = cKDTree(q).query(b.p)
    off = b.p - q[near]
    out = (off * look[near]).sum(1)  # how far out of the net
    beside = np.sqrt(np.maximum(0, far ** 2 - out ** 2))
    face = np.cross(b.p[b.f[:, 1]] - b.p[b.f[:, 0]], b.p[b.f[:, 2]] - b.p[b.f[:, 0]])
    n = np.zeros_like(b.p)
    for k in range(3):
        np.add.at(n, b.f[:, k], face)
    lines = (n * look[near]).sum(1) / np.maximum(1e-12, np.linalg.norm(n, axis=1)) < -0.2  # it looks inward: the lining
    y = b.p[:, 1]
    deep = np.where(lines, 0.034, np.where(y > 1.0, 0.03, 0.013))
    its = step(out, -deep - 0.006, -deep) * (1 - step(beside, 0.012, 0.024)) * (1 - step(out, 0.035, 0.05))  # (nothing stands off a coat by more: that is a chin, or a beard)
    its = np.where(b.arm > 0.5, 1 - step(beside, 0.05, 0.08), its)
    for side in 'RL':  # what comes out of a sleeve is a hand
        s0, wrist = b.at['arm' + side], b.at['hand' + side]
        long = np.linalg.norm(wrist - s0)
        its = np.where((b.arm > 0.5) & (b.p[:, 0] * wrist[0] > 0), its * (1 - step((b.p - s0) @ ((wrist - s0) / long) - long, -MOUTH, 0.02)), its)
    if read['edges'] is not None:
        inside = np.minimum(b.p[:, 0] - edge_at(read, y, 0), edge_at(read, y, 1) - b.p[:, 0])
        its = np.where((b.p[:, 2] > read['z0']) & (b.arm < 0.5), its * (1 - step(inside, 0.001, 0.007)), its)
    # a corner that is alone among others goes with them
    _, place = np.unique(np.round(b.p * 2e4).astype(int), axis=0, return_inverse=True)
    place = place.ravel()
    count = place.max() + 1
    e = np.concatenate([b.f[:, [0, 1]], b.f[:, [1, 2]], b.f[:, [2, 0]]])
    tied = coo_matrix((np.ones(len(e) * 2), (place[np.r_[e[:, 0], e[:, 1]]], place[np.r_[e[:, 1], e[:, 0]]])), (count, count)).tocsr()
    at = np.bincount(place, its, count) / np.bincount(place, minlength=count)
    for _ in range(2):
        about = tied @ at / np.maximum(1, np.asarray(tied.sum(1)).ravel())
        at = np.where((at > 0.5) & (about < 0.25), 0.0, np.where((at < 0.5) & (about > 0.8), 1.0, at))
    return at[place]


def collar(b: Body, cloth: np.ndarray) -> np.ndarray:
    """How much of each corner is of what stands about the neck past the net's own edge there, a collar, a scarf, a fur: from the coat up, face by face, as long as one is painted much like the last."""
    from scipy.sparse import coo_matrix
    _, place = np.unique(np.round(b.p * 2e4).astype(int), axis=0, return_inverse=True)
    place = place.ravel()
    at = place[b.f]
    count = place.max() + 1
    x, up, z = b.p[b.f].mean(1).T
    a, c, d = (b.p[b.f[:, k]] for k in range(3))
    area = np.linalg.norm(np.cross(c - a, d - a), axis=1) / 2 + 1e-12
    r, g, l = b.tones.T
    light = np.log(b.tones @ [0.2126, 0.7152, 0.0722] + 0.04)
    flesh = (r > 0.4) & (r - l > 0.18) & (g / np.maximum(r, 1e-3) > 0.6) & ((r - l) / np.maximum(r, 1e-3) < 0.56)
    round_ = np.hypot(x, z - COLLAR['neck'])
    here = (up > COLLAR['from']) & (up < np.where(round_ > COLLAR['past'][1], COLLAR['to'][1], COLLAR['to'][0])) & (z < COLLAR['front'][0] - COLLAR['front'][1] * np.maximum(0, up - 1.5)) & ~flesh
    whole = (cloth[b.f] > 0.5).all(1)
    taken = (whole & (up > COLLAR['from'])) | (here & (round_ > COLLAR['past'][0]))
    e = np.sort(np.concatenate([at[:, [0, 1]], at[:, [1, 2]], at[:, [2, 0]]]), 1)
    faces = np.tile(np.arange(len(at)), 3)
    sides = np.unique(e[:, 0].astype(np.int64) * count + e[:, 1], return_inverse=True)[1].ravel()
    beside = coo_matrix((np.ones(len(faces)), (faces, sides)), (len(at), sides.max() + 1)).tocsr()
    i, j = (beside @ beside.T).tocoo().coords
    same = (i != j) & here[j] & (abs(light[i] - light[j]) < COLLAR['light']) & (np.abs(b.tones[i] - b.tones[j]).max(1) < COLLAR['colour'])
    i, j = i[same], j[same]
    for _ in range(20):
        more = np.zeros(len(at), bool)
        more[j[taken[i]]] = True
        if not (more & ~taken).any():
            break
        taken |= more
    sum_, part = np.zeros(count), np.zeros(count)
    for k in range(3):
        np.add.at(sum_, at[:, k], area)
        np.add.at(part, at[:, k], area * (taken | whole))
    share = step(part / sum_, 0.2, 0.5)[place]
    near = np.zeros(count, bool)
    near[at[taken & ~whole]] = True
    return np.where(near[place], np.maximum(0, share - cloth), 0)


def held(b: Body, read: dict, q: np.ndarray, quads: np.ndarray, ids: np.ndarray, shares: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """How hard each point is held by what it is sewn to, and what part of the coat it is of: 0 and 1 its sleeves, 2 its body, 3 its skirts."""
    e = np.sort(np.concatenate([quads[:, [k, (k + 1) % 4]] for k in range(4)]), 1)
    e, n = np.unique(e, axis=0, return_counts=True)
    border = np.zeros(len(q), bool)
    border[e[n == 1]] = True
    neck = q[border & (q[:, 1] > 1.35) & (np.abs(q[:, 0]) < 0.2)]
    far, _ = cKDTree(neck).query(q)
    out = np.interp(far, [0.004, 0.016, 0.03, 0.045, 0.06], [1, 0.5, 0.18, 0.05, 0])
    if read['edges'] is not None:
        inside = np.minimum(q[:, 0] - edge_at(read, q[:, 1], 0), edge_at(read, q[:, 1], 1) - q[:, 0])
        front = (q[:, 2] > read['z0']) & (q[:, 1] > FREE - 0.02)
        out = np.maximum(out, np.where(front, 0.16 * step(inside, -0.012, 0.012), 0))
    out[out < 0.012] = 0
    part = np.where(q[:, 1] > 0.98, 2, 3)
    arm = np.array([n.startswith(ARM) for n in b.names])
    part[((shares * arm[ids]).sum(1) > 0.5) & (q[:, 0] < 0)] = 0
    part[((shares * arm[ids]).sum(1) > 0.5) & (q[:, 0] > 0)] = 1
    return out, part


def main() -> None:
    args = sys.argv[1:]
    look = Path(args.pop(args.index('--look') + 1)) if '--look' in args else None
    if look:
        args.remove('--look')
    raw, out, trunks, only = Path(args[0]), Path(args[1]), Path(args[2]), args[3:]
    heads, blocks, told = [], [], {}
    for path_ in sorted(raw.glob('*.json')):
        if only and path_.stem not in only:
            continue
        b = Body(path_)
        p, f, read = shell(b)
        q, quads = meshed(p, f)
        if (ways(q, quads) * (q - [0, 1.1, read['z0']]) * [1, 0, 1]).sum() < 0:
            quads = quads[:, ::-1]
        ids, shares = bound(b, q)
        cloth = worn(b, read, q, quads)
        about = collar(b, cloth)
        hold, part = held(b, read, q, quads, ids, shares)
        edges = np.linalg.norm(q[quads] - q[np.roll(quads, -1, 1)], axis=2)
        print(f'{b.who}: {len(q)} points, {len(quads)} meshes, {edges.mean() * 1000:.1f} mm wide ({np.quantile(edges, 0.01) * 1000:.1f} to {np.quantile(edges, 0.99) * 1000:.1f}), hem at {np.median(read["hem"]):.2f}, '
              f'{(cloth > 0.5).mean() * 100:.0f} in a hundred corners its own', flush=True)
        if look:
            np.savez(look / f'{b.who}.npz', p=p, f=f, q=q, quads=quads, ids=ids, shares=shares, names=np.array(b.names), cloth=cloth, about=about, hold=hold, part=part)
        heads.append({'who': b.who, 'names': b.names, 'points': len(q), 'meshes': len(quads), 'corners': len(b.p)})
        blocks += [np.round(q / 5e-5).astype('<i2').tobytes(), np.round(shares * 255).astype('u1').tobytes(), ids.astype('u1').tobytes(), np.round(hold * 255).astype('u1').tobytes(),
                   part.astype('u1').tobytes(), quads.astype('<u2').tobytes(), np.round(cloth * 255).astype('u1').tobytes(), np.round(about * 255).astype('u1').tobytes()]
        rows = LOW + (np.arange(len(read['under'])) + 0.5) * ROW
        kept = (rows > 0.76) & (rows < 1.56)
        told[b.who] = {'z': round(float(read['z0']), 4), 'low': round(float(rows[kept][0]), 4), 'step': 2 * ROW, 'far': np.round(read['under'][kept][::2, ::3] * 1000).astype(int).tolist()}
    head = json.dumps({'unit': 5e-5, 'nets': heads}, separators=(',', ':')).encode()
    head += b' ' * (-len(head) & 3)
    out.write_bytes(b'NETS' + struct.pack('<I', len(head)) + head + b''.join(x + b'\0' * (-len(x) & 3) for x in blocks))
    if trunks.exists():
        told = {**json.loads(trunks.read_text()), **told}
    trunks.write_text('{\n' + ',\n'.join(f'"{who}":{json.dumps(told[who], separators=(",", ":"))}' for who in sorted(told)) + '\n}\n')


main()
