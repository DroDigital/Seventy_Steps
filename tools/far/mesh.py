"""
A far body's mesh as it is made (docs/HORIZON.md): places in metres (x to the right, y up, z toward whoever looks at it: a body faces +z), normals,
and to each vertex the light its hollow gets, how far it is covered, and four bytes: what it is made of (MAT), its tint, its windows, its seed.
"""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np
from numba import njit, prange

# What a far body is made of: src/data/farLooks.ts MATTER names the same numbers, and says how each is lit in each realm.
MAT = {name: i for i, name in enumerate(['rock', 'snow', 'turf', 'wood', 'marble', 'basalt', 'metal', 'hide', 'roof', 'wall', 'glow', 'sand', 'wet', 'water', 'cloth', 'web'])}


@dataclass
class Mesh:
    pos: np.ndarray  # (n, 3) float
    nrm: np.ndarray  # (n, 3)
    tri: np.ndarray  # (m, 3) int
    ao: np.ndarray  # (n,) 0..1
    cover: np.ndarray  # (n,) 0..1
    mat: np.ndarray  # (n, 4) 0..255: matter, tint, windows, seed
    bone: np.ndarray | None = None  # (n, 4): two bones, their two weights
    uv: np.ndarray | None = None  # (n, 2) 0..1: its places on its own picture, u to the right and v down (what was sculpted in the Studio: studio_sculpt.py)

    @staticmethod
    def of(pos, tri, nrm=None, mat='rock', tint=128, win=0, seed=0, ao=None, cover=None) -> 'Mesh':
        pos = np.asarray(pos, np.float64).reshape(-1, 3)
        tri = np.asarray(tri, np.int64).reshape(-1, 3)
        n = len(pos)
        m = np.zeros((n, 4), np.float64)
        m[:, 0] = MAT[mat] if isinstance(mat, str) else mat
        m[:, 1], m[:, 2], m[:, 3] = tint, win, seed
        out = Mesh(pos, np.zeros((n, 3)) if nrm is None else np.asarray(nrm, np.float64), tri, np.ones(n) if ao is None else np.asarray(ao, np.float64), np.zeros(n) if cover is None else np.asarray(cover, np.float64), m)
        if nrm is None:
            out.smooth()
        return out

    def smooth(self) -> 'Mesh':
        """Normals from the faces about each vertex, by their areas."""
        a, b, c = (self.pos[self.tri[:, k]] for k in range(3))
        f = np.cross(b - a, c - a)
        n = np.zeros_like(self.pos)
        for k in range(3):
            np.add.at(n, self.tri[:, k], f)
        self.nrm = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
        return self

    def moved(self, by=(0, 0, 0), yaw=0.0, scale=1.0, pitch=0.0, roll=0.0) -> 'Mesh':
        """Scaled, rolled (about z), pitched (about x), turned (yaw, radians, +z toward +x) and moved."""
        s = np.broadcast_to(np.asarray(scale, np.float64), (3,))
        r = turn(yaw, pitch, roll)
        pos = (self.pos * s) @ r.T + np.asarray(by, np.float64)
        n = (self.nrm / s) @ r.T
        n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
        return Mesh(pos, n, self.tri.copy(), self.ao.copy(), self.cover.copy(), self.mat.copy(), None if self.bone is None else self.bone.copy(), None if self.uv is None else self.uv.copy())

    def ordered(self) -> 'Mesh':
        """The same mesh with its vertices in the order its triangles first use them (and those none uses left out): it packs far better."""
        flat = self.tri.ravel()
        _, first = np.unique(flat, return_index=True)
        used = flat[np.sort(first)]
        to = np.full(len(self.pos), -1, np.int64)
        to[used] = np.arange(len(used))
        return Mesh(self.pos[used], self.nrm[used], to[self.tri], self.ao[used], self.cover[used], self.mat[used], None if self.bone is None else self.bone[used], None if self.uv is None else self.uv[used])

    def kept(self, faces: np.ndarray) -> 'Mesh':
        return Mesh(self.pos, self.nrm, self.tri[faces], self.ao, self.cover, self.mat, self.bone, self.uv).ordered()


def turn(yaw: float, pitch: float = 0.0, roll: float = 0.0) -> np.ndarray:
    cy, sy, cp, sp, cr, sr = np.cos(yaw), np.sin(yaw), np.cos(pitch), np.sin(pitch), np.cos(roll), np.sin(roll)
    ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    rx = np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]])
    rz = np.array([[cr, -sr, 0], [sr, cr, 0], [0, 0, 1]])
    return ry @ rx @ rz


def join(parts) -> Mesh:
    parts = [p for p in parts if p is not None and len(p.pos)]
    at = np.cumsum([0] + [len(p.pos) for p in parts])
    jointed = any(p.bone is not None for p in parts)
    return Mesh(
        np.concatenate([p.pos for p in parts]), np.concatenate([p.nrm for p in parts]), np.concatenate([p.tri + at[i] for i, p in enumerate(parts)]),
        np.concatenate([p.ao for p in parts]), np.concatenate([p.cover for p in parts]), np.concatenate([p.mat for p in parts]),
        np.concatenate([p.bone if p.bone is not None else np.tile([0, 0, 255, 0], (len(p.pos), 1)) for p in parts]) if jointed else None,
        np.concatenate([p.uv for p in parts]) if any(p.uv is not None for p in parts) else None)  # (of a painted body every part is: studio_sculpt.py `wears`)


@njit(cache=True)
def _fill(pos, tri, lo, cell, shape):
    """Marks the cells of a box that the triangles pass through."""
    g = np.zeros(shape, np.uint8)
    for t in range(len(tri)):
        a, b, c = pos[tri[t, 0]], pos[tri[t, 1]], pos[tri[t, 2]]
        e = max(np.sqrt(((b - a) ** 2).sum()), np.sqrt(((c - a) ** 2).sum()), np.sqrt(((c - b) ** 2).sum()))
        n = min(400, int(e / (cell * 0.7)) + 1)
        for i in range(n + 1):
            for j in range(n + 1 - i):
                u, v = i / n, j / n
                p = a + (b - a) * u + (c - a) * v
                x, y, z = int((p[0] - lo[0]) / cell), int((p[1] - lo[1]) / cell), int((p[2] - lo[2]) / cell)
                if 0 <= x < shape[0] and 0 <= y < shape[1] and 0 <= z < shape[2]:
                    g[x, y, z] = 1
    return g


@njit(cache=True, parallel=True)
def _open(pos, nrm, g, lo, cell, reach, ways):
    """The share of the sky over each vertex that no filled cell hides within `reach`, looking `ways` ways out of the hemisphere about its normal and up."""
    out = np.empty(len(pos), np.float64)
    steps = int(reach / cell)
    for i in prange(len(pos)):
        n = nrm[i]
        seen = 0.0
        total = 0.0
        for k in range(ways):
            y = 1.0 - (k + 0.5) / ways * 1.15  # mostly up: it is the sky that lights it, and a little of what lies about
            r = np.sqrt(max(0.0, 1.0 - y * y))
            a = k * 2.399963
            dx, dy, dz = r * np.cos(a), y, r * np.sin(a)
            w = dx * n[0] + dy * n[1] + dz * n[2]
            if w <= 0.02:
                continue
            total += w
            px, py, pz = pos[i, 0] + n[0] * cell * 1.8, pos[i, 1] + n[1] * cell * 1.8, pos[i, 2] + n[2] * cell * 1.8
            hit = 0.0
            for s in range(1, steps + 1):
                q = s * cell
                x, yy, z = int((px + dx * q - lo[0]) / cell), int((py + dy * q - lo[1]) / cell), int((pz + dz * q - lo[2]) / cell)
                if x < 0 or yy < 0 or z < 0 or x >= g.shape[0] or yy >= g.shape[1] or z >= g.shape[2]:
                    break
                if g[x, yy, z]:
                    hit = 1.0 - 0.6 * s / steps
                    break
            seen += w * (1.0 - hit)
        out[i] = seen / total if total > 0 else 0.3
    return out


def occlude(m: Mesh, cell: float, reach: float, ways: int = 48, least: float = 0.12) -> Mesh:
    """Bakes how open each vertex lies into `m.ao`, from the cells `cell` metres wide that its faces pass through, as far as `reach` metres off."""
    lo = m.pos.min(0) - cell * 2
    shape = tuple(int(v) for v in np.ceil((m.pos.max(0) + cell * 2 - lo) / cell))
    g = _fill(m.pos, m.tri, lo, cell, shape)
    m.ao = np.clip(least + (1 - least) * _open(m.pos, m.nrm, g, lo, cell, reach, ways), 0, 1)
    return m


def evened(m: Mesh, r: float, keen: float = 0.0, seed: int = 11) -> Mesh:
    """
    Evens its light out over `r` metres: the way each place faces and how open it lies become what they are on the whole about it, of what faces the
    same way, `keen` of its own kept. A thing a mile off is drawn with a pixel to several metres of it; relief finer than that (carving, rigging, the
    weave of weed) would else be a different pixel at every step, bright beside black, and be seen as grit.
    """
    from scipy.spatial import cKDTree
    a, b, c = (m.pos[m.tri[:, k]] for k in range(3))
    area = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2
    many = int(np.clip(area.sum() / (r * r) * 9, 4000, 900000))
    q = np.random.default_rng(seed)
    f = q.choice(len(area), many, p=area / area.sum())
    u, v = q.random(many), q.random(many)
    over = u + v > 1
    u[over], v[over] = 1 - u[over], 1 - v[over]
    w = np.stack([1 - u - v, u, v], 1)
    at = np.einsum('ij,ijk->ik', w, m.pos[m.tri[f]])
    nrm = np.einsum('ij,ijk->ik', w, m.nrm[m.tri[f]])
    ao = np.einsum('ij,ij->i', w, m.ao[m.tri[f]])
    d, k = cKDTree(at).query(m.pos, k=28, distance_upper_bound=r, workers=-1)
    none = ~np.isfinite(d)
    k = np.where(none, 0, k)
    same = np.maximum(np.einsum('ijk,ik->ij', nrm[k], m.nrm) + 0.15, 0)
    g = np.where(none, 0, np.exp(-2 * (np.where(none, 0, d) / r) ** 2)) * same
    g[:, 0] += 1e-6
    n = np.einsum('ij,ijk->ik', g, nrm[k]) / g.sum(1, keepdims=True)
    lone = none.all(1)
    n[lone] = m.nrm[lone]
    n = keen * m.nrm + (1 - keen) * n
    m.nrm = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    o = (g * ao[k]).sum(1) / g.sum(1)
    m.ao = np.where(lone, m.ao, keen * m.ao + (1 - keen) * o)
    return m
