"""
A small life's body made in code (docs/FAUNA_REALMS.md, "How a body is made in code"): clay (tools/creatures/sdf.py) and thin plates (a wing, a fin, a web)
become one fine mesh, which is brought down, laid flat in charts along the body's own parts, and painted texel by texel by where each lies on the body.
What comes out is what the Studio's export is to bake.py: points, triangles, their places on a page, and the page. The weights come of the clay itself, for
every piece of it is some bone's. A kind made so gives `made=` to bake.Kind; its picture and mesh are kept in build/<name>_coded.npz and made again when asked
(`bake.py <name> --remake`) or when the kind's own file, or this one, is newer.

A body by this kit: how it is built is its clay, in the sculptor's order (the masses, then what joins them, then what is cut out); how it is coated is one
function of its texels. Lengths are metres, as it is drawn; +z ahead, +y up, its left +x.
"""

from __future__ import annotations

import inspect
import sys
import time
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
for _p in (HERE, HERE.parent / 'creatures'):
    sys.path.insert(0, str(_p))
import mesh_ops as mo  # noqa: E402
import sdf  # noqa: E402
import soft_skin  # noqa: E402
from sdf import Clay  # noqa: E402, F401

BUILD = HERE / 'build'


def log(*said):
    print('   ', *said, flush=True)


@dataclass
class Plate:
    """
    Something thin: a grid of points (rows, across, 3), the first row at its root, drawn from both sides, `thick` metres through at its root and none at its rim.
    `bones`: for each row its share of each bone, {name: (rows,) or (rows, across)}. `mark`: what the painter knows it by.
    """
    points: np.ndarray
    thick: float
    bones: dict
    mark: str

    def mirrored(self, mark=None) -> 'Plate':
        flip = lambda n: n[:-1] + ('R' if n.endswith('L') else 'L') if n[-1:] in 'LR' else n  # noqa: E731
        return Plate(self.points[:, ::-1] * (-1.0, 1.0, 1.0), self.thick, {flip(b): (np.asarray(w)[:, ::-1] if np.ndim(w) == 2 else w) for b, w in self.bones.items()}, mark or self.mark)


def leaf(root, tip, wide, opens, *, bend=(0.0, 0.0, 0.0), cup=0.35, most=0.45, blunt=0.55, foot=0.5, rows=11, across=7):
    """
    A leaf from `root` to `tip` as a plate's grid: an ear, a feather, a fin. `wide`: metres across where it is widest, which is `most` of the way out; `foot`: how wide
    it is at its root, of that; `blunt`: how round its end is (0: a point). `opens`: the way its hollow side looks, `cup` how deep that is (of half its width);
    `bend`: metres its middle is carried aside.
    """
    root, tip, opens, bend = (np.asarray(v, float) for v in (root, tip, opens, bend))
    u = np.linspace(0, 1, rows)
    way = (tip - root) / np.linalg.norm(tip - root)
    opens = opens - way * (opens @ way)
    opens /= np.linalg.norm(opens)
    side = np.cross(way, opens)
    swell = np.where(u < most, foot + (1 - foot) * np.sin(0.5 * np.pi * u / most), np.maximum(0.0, 1 - np.maximum(0.0, (u - most) / (1 - most)) ** (1.6 + 2.2 * blunt)) ** (0.5 + 0.5 * (1 - blunt)))
    swell[-1] = max(swell[-1], 0.05)
    v = np.linspace(-1, 1, across)
    at = root + (tip - root) * u[:, None] + bend * (4 * u * (1 - u))[:, None]
    half = 0.5 * wide * swell
    return at[:, None] + side * (half[:, None] * v)[..., None] + opens * (cup * half[:, None] * (v * v - 0.35))[..., None]


@dataclass
class Skin:
    """What a painter is given: each texel of the page that is some of the body, as flat rows."""
    p: np.ndarray  # (N, 3) where it is, metres
    n: np.ndarray  # (N, 3) which way it faces
    ao: np.ndarray  # (N,) 0..1: how open it lies
    flow: np.ndarray  # (N, 3) along the limb or the back it is on, from its root to its end: how hair lies
    bone: np.ndarray  # (N,) the bone whose clay it is, by number
    names: list  # the bones' names
    mark: np.ndarray  # (N,) 0: clay; else which plate, by number from 1
    marks: list  # the plates' marks, '' first
    st: np.ndarray  # (N, 2) on a plate: how far out from its root, and across it (0..1)

    def on(self, *names) -> np.ndarray:
        """1 on the clay of these bones (a name that ends in no L or R: both sides)."""
        at = [i for i, n in enumerate(self.names) if n in names or (n[-1:] in 'LR' and n[:-1] in names)]
        return np.isin(self.bone, at) & (self.mark == 0)

    def plate(self, *marks) -> np.ndarray:
        return np.isin(self.mark, [i for i, m in enumerate(self.marks) if m in marks])

    def near(self, at, r0, r1=0.0) -> np.ndarray:
        """1 within r1 of a point, 0 past r0, eased."""
        return ramp(r0, r1, np.linalg.norm(self.p - np.asarray(at, float), axis=1))


def ramp(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    a, b = np.broadcast_to(np.asarray(a, float), (len(t), 3)), np.broadcast_to(np.asarray(b, float), (len(t), 3))
    return a + (b - a) * np.asarray(t, float)[:, None]


# ---- noise ----

def _hash(c, seed):
    h = (c[..., 0] * 374761393 + c[..., 1] * 668265263 + c[..., 2] * 2147483647 + seed * 1274126177).astype(np.int64)
    h = (h ^ (h >> 13)) * 1274126177 & 0xFFFFFFFF
    return ((h ^ (h >> 16)) & 0xFFFFFF) / 0xFFFFFF


def noise(p, seed=0):
    """Smooth noise over points, 0..1, a lump to a unit."""
    i = np.floor(p).astype(np.int64)
    f = p - i
    f = f * f * (3 - 2 * f)
    out = 0.0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = np.abs(1 - dx - f[:, 0]) * np.abs(1 - dy - f[:, 1]) * np.abs(1 - dz - f[:, 2])
                out = out + w * _hash(i + np.array([dx, dy, dz]), seed)
    return out


def fbm(p, seed=0, octaves=4, gain=0.5):
    out, amp, total = 0.0, 1.0, 0.0
    for k in range(octaves):
        out = out + amp * noise(p * 2.03 ** k + 17.1 * k, seed + k)
        total += amp
        amp *= gain
    return out / total


def hair(s: Skin, fine=0.0035, long=0.03, seed=0, lie=None, ruffle=0.5):
    """
    A coat's hairs, 0..1 about a half: a fine noise drawn out along the way they lie (`lie`: another way than the limb's), locks of it bent aside here and there
    (`ruffle`). `fine`: how thick a lock is; `long`: how long, metres.
    """
    way = s.flow if lie is None else np.broadcast_to(np.asarray(lie, float), s.p.shape)
    bend = np.stack([fbm(s.p / (long * 1.8), seed + 31 + k, 2) - 0.5 for k in range(3)], 1)
    way = way + 2.2 * ruffle * bend
    way = way - s.n * (way * s.n).sum(1, keepdims=True)
    way /= np.maximum(np.linalg.norm(way, axis=1, keepdims=True), 1e-6)
    steps = np.linspace(-0.5, 0.5, 9)
    w = np.cos(np.pi * steps * 0.9)
    out = sum(k * noise((s.p + way * long * t) / fine, seed) for k, t in zip(w, steps)) / w.sum()
    return np.clip(0.5 + 2.1 * (out - 0.5), 0.0, 1.0)


def coat(rgb, s: Skin, hairs, deep=0.34, tips=0.22):
    """A colour with its hairs in it: dark between the locks, light at their tips, and the skin's own hollows shaded a little."""
    k = (1 - deep * (1 - hairs) ** 1.5 + tips * np.maximum(0, hairs - 0.55) ** 1.0) * (0.72 + 0.28 * s.ao)
    return np.asarray(rgb, float) * k[:, None]


def eye(rgb, s: Skin, at, r, iris=(0.16, 0.09, 0.05), lid=(0.10, 0.08, 0.07), look=(1.0, 0.25, 0.25), pale=None):
    """An eye at a point of the head, as it is in the dark: wet and all but black, with a glint where the sky is, in a dark lid (`pale`: a ring of hair about that)."""
    d = np.linalg.norm(s.p - np.asarray(at, float), axis=1)
    if pale is not None:
        rgb = mix(rgb, pale, 0.8 * ramp(2.1 * r, 1.5 * r, d))
    rgb = mix(rgb, lid, ramp(1.55 * r, 1.2 * r, d))
    rgb = mix(rgb, iris, ramp(1.12 * r, 0.95 * r, d))
    rgb = mix(rgb, (0.02, 0.018, 0.02), ramp(0.72 * r, 0.55 * r, d))
    side = np.sign(at[0]) or 1.0
    lit = np.asarray(at, float) + r * 0.45 * np.array([0.0, 0.75, 0.55]) + np.array([side * 0.4 * r, 0, 0])
    return mix(rgb, (0.62, 0.63, 0.66), 0.85 * ramp(0.42 * r, 0.2 * r, np.linalg.norm(s.p - lit, axis=1)))


def almond(rgb, s: Skin, at, along, w, h, *, iris=(0.20, 0.11, 0.05), lid=(0.055, 0.045, 0.042), pupil=(0.42, 0.95), rim=0.34, corner=0.9, lit=(0.66, 0.67, 0.70)):
    """
    An eye with corners: `along` the way from its outer corner to its inner one, `w` and `h` half its length and height (metres). `pupil`: how wide and how high, of
    its height; `rim`: how thick its lid is, of its height; `corner`: how far the lid runs on past the inner corner. Wet and dark under the brow, a small light in it.
    """
    at, along = np.asarray(at, float), np.asarray(along, float)
    near = np.linalg.norm(s.p - at, axis=1) < 1.6 * w
    if not near.any():
        return rgb
    n = s.n[near].mean(0)
    n /= np.linalg.norm(n)
    u = along - n * (along @ n)
    u /= np.linalg.norm(u)
    v = np.cross(n, u)
    v = v if v[1] > 0 else -v
    d = s.p - at
    on = ramp(-0.2, 0.1, s.n @ n) * (np.abs(d @ n) < 1.2 * w)
    a, b = (d @ u) / w, (d @ v) / h
    lens = np.abs(b) - np.sqrt(np.maximum(1 - a * a * np.where(a > 0, 0.85, 1.0), 0.0))  # below zero: the eye's ball
    lids = np.abs(b) - np.sqrt(np.maximum((1 + rim) ** 2 - (a / (1 + rim * h / w * (1 + corner * (a > 0)))) ** 2 * (1 + rim) ** 2, 0.0))
    inner = np.abs(a) < 1 + 0.5 * corner
    rgb = mix(rgb, lid, on * inner * ramp(0.10, -0.10, lids))
    ball = on * (np.abs(a) < 1.0) * ramp(0.06, -0.10, lens)
    dark = mix(np.asarray(iris, float), np.asarray(iris, float) * 0.42, ramp(0.1, 0.9, b))  # (the brow's shade on it)
    rgb = rgb + (dark - rgb) * ball[:, None]
    rgb = mix(rgb, (0.018, 0.016, 0.018), ball * ramp(1.15, 0.85, np.hypot(a * w / (pupil[0] * h), b / pupil[1])))
    return mix(rgb, lit, 0.9 * ball * ramp(0.30, 0.16, np.hypot((a - 0.22) * w / h, b - 0.42)))


# ---- the mesh ----

def _smoothed(p, quads, rounds):
    """The steps the grid leaves taken off: in, and out again by as much (Taubin), so that it does not shrink."""
    from scipy.sparse import coo_matrix
    a = np.concatenate([quads[:, k] for k in range(4)])
    b = np.concatenate([quads[:, (k + 1) % 4] for k in range(4)])
    n = len(p)
    m = coo_matrix((np.ones(2 * len(a)), (np.concatenate([a, b]), np.concatenate([b, a]))), shape=(n, n)).tocsr()
    m.data[:] = 1.0
    d = np.maximum(np.asarray(m.sum(1)).ravel(), 1)[:, None]
    for _ in range(rounds):
        p = p + 0.55 * (m @ p / d - p)
        p = p - 0.57 * (m @ p / d - p)
    return p


def _closed(plate: Plate):
    """A plate as a closed thing: its two faces and the rim between. (points, triangles, st, which face's chart each triangle is of, each point's row and column)"""
    g = np.asarray(plate.points, float)
    rows, across = g.shape[:2]
    du = np.gradient(g, axis=0)
    dv = np.gradient(g, axis=1)
    n = np.cross(du, dv)
    n /= np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-9)
    u = np.linspace(0, 1, rows)[:, None]
    v = np.linspace(0, 1, across)[None, :]
    half = 0.5 * plate.thick * (1 - 0.85 * u) * np.sin(np.pi * np.clip(0.08 + 0.84 * v, 0, 1)) ** 0.5
    top, under = g + n * half[..., None], g - n * half[..., None]
    at = np.arange(rows * across).reshape(rows, across)
    a, b, c, d = at[:-1, :-1].ravel(), at[1:, :-1].ravel(), at[1:, 1:].ravel(), at[:-1, 1:].ravel()
    up = np.concatenate([np.stack([a, b, c], 1), np.stack([a, c, d], 1)])
    down = up[:, ::-1] + rows * across
    rim = np.concatenate([at[:, 0][::-1], at[0, 1:], at[1:, -1], at[-1, -2:0:-1]])
    nxt = np.roll(rim, -1)
    far = rows * across
    wall = np.concatenate([np.stack([rim, rim + far, nxt + far], 1), np.stack([rim, nxt + far, nxt], 1)])
    st = np.stack([np.broadcast_to(u, (rows, across)).ravel(), np.broadcast_to(v, (rows, across)).ravel()], 1)
    tris = np.concatenate([up, down, wall])
    of = np.concatenate([np.zeros(len(up), int), np.ones(len(down), int), np.zeros(len(wall), int)])
    return np.concatenate([top.reshape(-1, 3), under.reshape(-1, 3)]), tris, np.concatenate([st, st]), of


def _laid(plate: Plate, tris, st, of):
    """A plate's place on the flat: by its own length and breadth, a chart for each face."""
    g = np.asarray(plate.points, float)
    long = np.linalg.norm(np.diff(g, axis=0), axis=2).sum(0).mean()
    wide = np.linalg.norm(np.diff(g, axis=1), axis=2).sum(1).mean()
    uv = st[tris] * (long, wide)
    uv[of == 1] += (long * 3, 0)
    return uv


class Body:
    """A body of clay and plates, as bake.py takes a sculpt: P, T, UV, tex; and the weights of any points of it (`weights`)."""

    def __init__(self, clay: Clay, paint, *, coats=None, plates=(), step=0.005, base=14000, page=1024, charts=None, boost=None, smooth=3, soft=0.018, softs=None, rounds=6, seed=0):
        """
        `coats`: {a name: another painter}, the other coats its kind go in: each a page of its own, laid out as the first.
        `charts`: {a bone's name: a label}, which bones' clay is laid flat as one piece (none: each bone's own, and both halves of a limb together).
        `boost`: {bone: times the texels}, as a head's. `soft`: metres over which one bone's hold goes over into the next one's (`softs`: {bone: its own}, as a long neck's, which is to bend as one line and not as beads); `rounds`: how far that is
        then evened along the skin.
        """
        self.clay, self.plates, self.soft, self.rounds = clay, list(plates), soft, rounds
        self.names = list(dict.fromkeys(p.bone for p in clay.prims))
        self.softs = np.array([(softs or {}).get(n, soft) for n in self.names])
        t0 = time.time()
        f, o = sdf.field_of(clay, step)
        p, quads = sdf.surface_nets(f, o, step)
        p = _smoothed(p, quads, smooth)
        p, t = mo.decimate(p, quads, base)[:2]
        log(f'clay: {len(quads)} quads, brought to {len(t)} triangles ({time.time() - t0:.1f} s)')
        bone, flow = self._held(p)
        t, p, uv, self.chart = self._unwrapped(p, t, bone, charts or {}, boost or {})
        bone, flow = self._held(p)
        P, T, UV, marks, st = [p], [t], [uv], [np.zeros(len(p), int)], [np.zeros((len(p), 2))]
        at = len(p)
        shift = 50.0
        for k, plate in enumerate(self.plates):
            q, qt, qst, of = _closed(plate)
            P.append(q)
            T.append(qt + at)
            UV.append(_laid(plate, qt, qst, of) + (shift, 0))
            marks.append(np.full(len(q), k + 1))
            st.append(qst)
            at += len(q)
            shift += 50.0
        self.P, self.T = np.concatenate(P), np.concatenate(T)
        uv = np.concatenate(UV)
        gain = np.ones(len(self.T))
        for name, k in (boost or {}).items():
            gain[:len(t)] = np.where(np.isin(bone[t[:, 0]], [i for i, n in enumerate(self.names) if n == name or n[:-1] == name]), k, gain[:len(t)])
        self.UV = mo.pack(self.P, self.T, uv, 3.0 / page, gain)
        self.mark, self.st = np.concatenate(marks), np.concatenate(st)
        self.marks = [''] + [q.mark for q in self.plates]
        self._texels = None
        self.tex = self._painted(paint, page)
        self.coats = {name: self._painted(other, page) for name, other in (coats or {}).items()}
        self._texels = None
        log(f'painted ({time.time() - t0:.1f} s)')

    def _held(self, p):
        """Of each point the bone whose clay is nearest, and the way that clay runs there."""
        near = np.full((len(p), len(self.names)), 9.0)
        flow = np.zeros((len(p), 3))
        most = np.full(len(p), 1e-9)
        for c in self.clay.prims:
            if c.cut:
                continue
            d = sdf.dist(c, p)
            i = self.names.index(c.bone)
            near[:, i] = np.minimum(near[:, i], d)
            if c.kind == 'cone':
                way = c.b - c.a
                long = np.linalg.norm(way)
                if long > 1e-6:
                    w = np.exp(-np.maximum(d, 0) / 0.012) * min(1.0, long / 0.02)
                    flow += w[:, None] * way / long
                    most = np.maximum(most, w)
        size = np.linalg.norm(flow, axis=1, keepdims=True)
        flow = np.where(size > 1e-4, flow / np.maximum(size, 1e-9), (0.0, -0.3, -0.95))
        self._near = near
        return near.argmin(1), flow

    def _unwrapped(self, p, t, bone, charts, boost):
        import uv_charts
        label = {}
        of = np.zeros(len(self.names), int)
        for i, n in enumerate(self.names):
            of[i] = label.setdefault(charts.get(n, charts.get(n[:-1] + '?', '').replace('?', n[-1:]) or n), len(label))
        near = np.stack([self._near[:, of == k].min(1) for k in range(len(label))], 1)
        part = near[t].sum(1).argmin(1)
        uv = uv_charts.unwrap(p, t, part)
        return t, p, uv, part

    def weights(self, p, t, sk):
        """Each point's share of each bone of the skeleton: of the clay by how near it is to each bone's, of a plate as it was given."""
        from scipy.spatial import cKDTree
        w = np.zeros((len(p), len(sk.names)))
        mine, _ = self._held(p)
        near = self._near
        k = np.exp(-(near - near.min(1, keepdims=True)) / self.softs)
        k[k < 0.02] = 0
        for i, n in enumerate(self.names):
            w[:, sk.index(n)] += k[:, i]
        if self.plates:
            own = np.zeros((len(self.P), len(sk.names)))
            at = np.count_nonzero(self.mark == 0)
            for plate in self.plates:
                rows, across = np.asarray(plate.points).shape[:2]
                for b, share in plate.bones.items():
                    share = np.broadcast_to(np.asarray(share, float).reshape(rows, -1), (rows, across)).ravel()
                    own[at:at + len(share), sk.index(b)] = share
                    own[at + len(share):at + 2 * len(share), sk.index(b)] = share
                at += 2 * rows * across
            far, i = cKDTree(self.P).query(p)
            on = self.mark[i] > 0
            w[on] = own[i[on]]
        w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
        return soft_skin.softened(w, t, self.rounds, np.ones(len(p))) if self.rounds else w

    def _seen(self, page):
        """Every texel that is some of the body, and where on it that is."""
        p, t, uv = self.P, self.T, self.UV
        n = mo.normals(p, t)
        ao = mo.occlusion(p, n, t, rays=40, reach=0.3 * float(np.ptp(p, axis=0).min()))
        where = np.full((page, page), -1)
        bary = np.zeros((page, page, 3), np.float32)
        q = uv * page
        for k in range(len(t)):  # (each triangle's texels, and where in it they are)
            a, b, c = q[k]
            x0, y0 = np.floor(q[k].min(0) - 1).astype(int)
            x1, y1 = np.ceil(q[k].max(0) + 1).astype(int)
            x0, y0, x1, y1 = max(0, x0), max(0, y0), min(page, x1), min(page, y1)
            den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
            if abs(den) < 1e-12 or x1 <= x0 or y1 <= y0:
                continue
            gx, gy = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
            u = ((b[1] - c[1]) * (gx - c[0]) + (c[0] - b[0]) * (gy - c[1])) / den
            v = ((c[1] - a[1]) * (gx - c[0]) + (a[0] - c[0]) * (gy - c[1])) / den
            on = (u >= -0.02) & (v >= -0.02) & (1 - u - v >= -0.02)
            where[y0:y1, x0:x1][on] = k
            bary[y0:y1, x0:x1][on] = np.stack([u, v, 1 - u - v], -1)[on]
        on = where >= 0
        tri, w = t[where[on]], bary[on]
        over = lambda x: np.einsum('nk,nkc->nc', w, x[tri].reshape(len(tri), 3, -1))  # noqa: E731
        sp, sn = over(p), over(n)
        sn /= np.maximum(np.linalg.norm(sn, axis=1, keepdims=True), 1e-9)
        bone, flow = self._held(sp)
        s = Skin(p=sp, n=sn, ao=over(ao)[:, 0], flow=flow, bone=bone, names=self.names, mark=self.mark[tri[:, 0]], marks=self.marks, st=over(self.st))
        log(f'{on.mean():.0%} of the page is used')
        return s, on

    def _painted(self, paint, page):
        self._texels = self._texels or self._seen(page)
        s, on = self._texels
        out = np.zeros((page, page, 3), np.float32)
        out[on] = np.clip(paint(s), 0.0, 1.0)
        from scipy.ndimage import distance_transform_edt
        _, (iy, ix) = distance_transform_edt(~on, return_indices=True)
        out = out[iy, ix]
        return np.round(out[::-1] * 255).astype(np.uint8)  # (the picture's first row is its top: v = 1)


@dataclass
class Kept:
    """A body as it was made before."""
    P: np.ndarray
    T: np.ndarray
    UV: np.ndarray
    tex: np.ndarray
    body: Body | None = field(default=None)


def sheet(body, out, views=((-1.4, 0.10), (-0.6, 0.35), (0.0, 0.05), (3.1, 0.25)), size=560):
    """The body as it stands, unposed, from a few sides, and its page: to judge the clay and the coat before any bone moves."""
    import bake
    from PIL import Image
    n = mo.normals(body.P, body.T)
    tiles = []
    for yaw, pitch in views:
        tiles.append(bake.drawn(body.P, body.T, body.UV, body.tex, n, yaw, pitch, size))
    tiles.append(Image.fromarray(body.tex).resize((size, size)))
    whole = Image.new('RGB', (size * len(tiles), size))
    for i, tile in enumerate(tiles):
        whole.paste(tile, (i * size, 0))
    whole.save(out)


def newest(kind_module) -> float:
    return max(Path(inspect.getfile(kind_module)).stat().st_mtime, Path(__file__).stat().st_mtime)
