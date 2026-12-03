"""
Clay for a creature (docs/CREATURE_MODELS.md): a body is described as round cones, ellipsoids and cuts, each tied to a bone,
blended into one signed distance field and turned into a dense mesh by surface nets. The dense mesh is material only: Blender
(mesh_ops.py) brings it down to the game's triangle budget. Pure numpy; the game's axes (+y up, +z ahead, its right is -x), metres.
"""

from __future__ import annotations

from dataclasses import dataclass, field

import numpy as np


@dataclass
class Prim:
    kind: str  # 'cone' (a to b, radii ra and rb), 'ball' (an ellipsoid at a, radii r, turned by rot), 'cut' forms of both
    bone: str
    a: np.ndarray
    b: np.ndarray | None = None
    ra: float = 0.05
    rb: float = 0.05
    r: np.ndarray | None = None
    rot: np.ndarray | None = None  # 3x3, the ellipsoid's own axes as columns
    k: float = 0.02  # how softly it melts into what is already there, metres
    cut: bool = False  # carved out of the body instead of added
    squash: tuple[float, float] = (1.0, 1.0)  # a cone's section: its breadth and depth across `across`
    across: np.ndarray | None = None  # the direction a squashed cone is broad in


@dataclass
class Clay:
    prims: list[Prim] = field(default_factory=list)

    def cone(self, bone, a, b, ra, rb=None, k=0.02, squash=(1.0, 1.0), across=None, cut=False):
        self.prims.append(Prim('cone', bone, np.asarray(a, float), np.asarray(b, float), ra, ra if rb is None else rb, k=k, squash=squash,
                               across=None if across is None else np.asarray(across, float), cut=cut))
        return self

    def ball(self, bone, at, r, rot=None, k=0.02, cut=False):
        r = np.asarray([r, r, r] if np.isscalar(r) else r, float)
        self.prims.append(Prim('ball', bone, np.asarray(at, float), r=r, rot=None if rot is None else np.asarray(rot, float), k=k, cut=cut))
        return self

    def mirrored(self, flip_bone=lambda n: n[:-1] + ('R' if n.endswith('L') else 'L') if n[-1:] in 'LR' else n) -> 'Clay':
        """The same clay across the body's middle (x to -x), its bones renamed left for right."""
        out = Clay()
        m = np.array([-1.0, 1.0, 1.0])
        for p in self.prims:
            rot = None if p.rot is None else (p.rot * m[:, None]) * np.array([-1.0, 1.0, 1.0])[None, :]
            out.prims.append(Prim(p.kind, flip_bone(p.bone), p.a * m, None if p.b is None else p.b * m, p.ra, p.rb, p.r, rot, p.k, p.cut, p.squash,
                                  None if p.across is None else p.across * m))
        return out

    def extend(self, other: 'Clay') -> 'Clay':
        self.prims.extend(other.prims)
        return self

    def bounds(self, pad=0.06):
        lo, hi = np.full(3, np.inf), np.full(3, -np.inf)
        for p in self.prims:
            if p.cut:
                continue
            l, h = _box(p)
            lo, hi = np.minimum(lo, l), np.maximum(hi, h)
        return lo - pad, hi + pad


def _box(p: Prim):
    if p.kind == 'cone':
        r = max(p.ra, p.rb) * max(p.squash)
        return np.minimum(p.a, p.b) - r, np.maximum(p.a, p.b) + r
    r = float(np.max(p.r))
    return p.a - r, p.a + r


def dist(p: Prim, q: np.ndarray) -> np.ndarray:
    """Signed distance (near enough) from the points q (N, 3) to one primitive."""
    if p.kind == 'ball':
        d = q - p.a
        if p.rot is not None:
            d = d @ p.rot  # into the ellipsoid's own axes
        k0 = np.linalg.norm(d / p.r, axis=1)
        k1 = np.linalg.norm(d / (p.r * p.r), axis=1)
        return np.where(k1 > 1e-9, k0 * (k0 - 1.0) / np.maximum(k1, 1e-9), -float(np.min(p.r)))
    ab = p.b - p.a
    length = float(np.linalg.norm(ab)) or 1e-6
    axis = ab / length
    d = q - p.a
    t = np.clip(d @ axis / length, 0.0, 1.0)
    radial = d - np.outer(t * length, axis)
    if p.squash != (1.0, 1.0):
        side = p.across if p.across is not None else np.array([1.0, 0.0, 0.0])
        side = side - axis * (side @ axis)
        side /= np.linalg.norm(side) or 1.0
        other = np.cross(axis, side)
        u, v, w = radial @ side / p.squash[0], radial @ other / p.squash[1], radial @ axis / min(p.squash)  # (w: past an end)
        r = np.sqrt(u * u + v * v + w * w) * min(p.squash)  # a conservative distance: exact on the narrow axis
        return r - (p.ra + (p.rb - p.ra) * t) * min(p.squash)
    return np.linalg.norm(radial, axis=1) - (p.ra + (p.rb - p.ra) * t)


def smin(a, b, k):
    if k <= 0:
        return np.minimum(a, b)
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0.0, 1.0)
    return b + (a - b) * h - k * h * (1.0 - h)


def field_of(clay: Clay, h: float):
    """The clay's distance field on a grid of step h: (values (nx, ny, nz), origin)."""
    lo, hi = clay.bounds()
    n = np.ceil((hi - lo) / h).astype(int) + 1
    f = np.full(tuple(n), 1.0, np.float32)
    for p in clay.prims:
        l, u = _box(p)
        pad = p.k + 2 * h
        i0 = np.clip(np.floor((l - pad - lo) / h).astype(int), 0, n - 1)
        i1 = np.clip(np.ceil((u + pad - lo) / h).astype(int) + 1, 1, n)
        xs, ys, zs = (lo[a] + h * np.arange(i0[a], i1[a]) for a in range(3))
        q = np.stack(np.meshgrid(xs, ys, zs, indexing='ij'), -1).reshape(-1, 3)
        d = dist(p, q).reshape(len(xs), len(ys), len(zs)).astype(np.float32)
        box = f[i0[0]:i1[0], i0[1]:i1[1], i0[2]:i1[2]]
        if p.cut:
            box[...] = -smin(-box, d, p.k)  # the body, less the cut
        else:
            box[...] = smin(box, d, p.k)
    return f, lo


_CORNERS = [(0, 0, 0), (1, 0, 0), (0, 1, 0), (1, 1, 0), (0, 0, 1), (1, 0, 1), (0, 1, 1), (1, 1, 1)]
_EDGES = [(0, 1), (2, 3), (4, 5), (6, 7), (0, 2), (1, 3), (4, 6), (5, 7), (0, 4), (1, 5), (2, 6), (3, 7)]


def surface_nets(f: np.ndarray, origin: np.ndarray, h: float):
    """A quad mesh of the field's zero surface: (points (N, 3), quads (M, 4)), wound outward."""
    nx, ny, nz = f.shape
    c = [f[dx:nx - 1 + dx, dy:ny - 1 + dy, dz:nz - 1 + dz] for dx, dy, dz in _CORNERS]
    inside = [v < 0 for v in c]
    count = sum(i.astype(np.int8) for i in inside)
    active = (count > 0) & (count < 8)
    acc = np.zeros(active.shape + (3,), np.float32)
    hits = np.zeros(active.shape, np.float32)
    for a, b in _EDGES:
        cross = inside[a] != inside[b]
        t = np.where(cross, c[a] / np.where(cross, c[a] - c[b], 1.0), 0.0)
        for axis in range(3):
            acc[..., axis] += np.where(cross, _CORNERS[a][axis] + t * (_CORNERS[b][axis] - _CORNERS[a][axis]), 0.0)
        hits += cross
    index = np.full(active.shape, -1, np.int64)
    index[active] = np.arange(int(active.sum()))
    ijk = np.argwhere(active)
    points = origin + h * (ijk + acc[active] / hits[active][:, None])
    quads = []
    solid = f < 0
    for axis in range(3):
        u, v = (axis + 1) % 3, (axis + 2) % 3
        # the grid edge from a point to its neighbour along `axis`, where the sign changes
        sl_a = [slice(None)] * 3
        sl_b = [slice(None)] * 3
        sl_a[axis], sl_b[axis] = slice(0, -1), slice(1, None)
        sa, sb = solid[tuple(sl_a)], solid[tuple(sl_b)]
        e = np.argwhere(sa != sb)
        e = e[(e[:, u] >= 1) & (e[:, v] >= 1) & (e[:, u] < f.shape[u] - 1) & (e[:, v] < f.shape[v] - 1)]
        if not len(e):
            continue
        def cell(du, dv):
            q = e.copy()
            q[:, u] += du
            q[:, v] += dv
            return index[q[:, 0], q[:, 1], q[:, 2]]
        quad = np.stack([cell(-1, -1), cell(0, -1), cell(0, 0), cell(-1, 0)], 1)
        flip = sa[e[:, 0], e[:, 1], e[:, 2]]  # the solid lies behind the edge's start: the face looks along the axis
        quad[~flip] = quad[~flip][:, ::-1]
        quads.append(quad[(quad >= 0).all(1)])
    return points.astype(np.float64), np.concatenate(quads)
