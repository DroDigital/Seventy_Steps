"""
What is sculpted (docs/HORIZON.md): the great ones, the statues and the carven mountains. A body is a list of simple solids run together: limbs
that taper, ellipsoids, blocks, each joined to what is there before it (or cut out of it) over a breadth of its own, then roughened, and
skinned by marching cubes. Its joints are its bones: each vertex goes with the two whose solids lie nearest it.
"""

from __future__ import annotations

import numpy as np
from numba import njit, prange
from skimage.measure import marching_cubes

from mesh import MAT, Mesh
from noise import fbm3, ridge3

LIMB, ORB, BLOCK, DRUM = 0, 1, 2, 3
JOIN, CUT, KEEP = 0, 1, 2
COLS = 26


class Body:
    """Solids in the order they are joined. Everything is in metres; +z is the way it faces."""

    def __init__(self):
        self.rows: list[list[float]] = []
        self.mat, self.bone, self.k = 'hide', 0, 2.0

    def using(self, mat=None, bone=None, k=None) -> 'Body':
        self.mat = self.mat if mat is None else mat
        self.bone = self.bone if bone is None else bone
        self.k = self.k if k is None else k
        return self

    def _add(self, kind, op, k, mat, bone, a, b, ra, rb, rot, s):
        self.rows.append([kind, op, self.k if k is None else k, MAT[mat or self.mat], self.bone if bone is None else bone, *a, *b, ra, rb, *np.asarray(rot).ravel(), *s, 0][:COLS])

    def limb(self, a, b, ra, rb, op=JOIN, k=None, mat=None, bone=None):
        self._add(LIMB, op, k, mat, bone, a, b, ra, rb, np.eye(3), (1, 1, 1))
        return self

    def drum(self, a, b, ra, rb, op=JOIN, k=None, mat=None, bone=None):
        """A cone with flat ends."""
        self._add(DRUM, op, k, mat, bone, a, b, ra, rb, np.eye(3), (1, 1, 1))
        return self

    def orb(self, at, r, turn=np.eye(3), op=JOIN, k=None, mat=None, bone=None):
        s = (r, r, r) if np.isscalar(r) else r
        self._add(ORB, op, k, mat, bone, at, at, 0, 0, np.asarray(turn).T, s)
        return self

    def block(self, at, half, turn=np.eye(3), round=1.0, op=JOIN, k=None, mat=None, bone=None):
        self._add(BLOCK, op, k, mat, bone, at, at, round, 0, np.asarray(turn).T, half)
        return self

    def chain(self, points, radii, n=14, k=None, mat=None, bones=None, op=JOIN):
        """A limb that bends through `points` (a smooth curve), thinning as `radii` say; `bones` as many as its joints, spread along it."""
        p = curve(np.asarray(points, float), n + 1)
        r = np.interp(np.linspace(0, 1, n + 1), np.linspace(0, 1, len(radii)), radii)
        for i in range(n):
            bone = None if bones is None else bones[min(len(bones) - 1, int(i / n * len(bones)))]
            self.limb(p[i], p[i + 1], r[i], r[i + 1], op, k, mat, bone)
        return self

    def array(self) -> np.ndarray:
        return np.array(self.rows, np.float64)


def curve(p: np.ndarray, n: int) -> np.ndarray:
    """`n` places along a smooth curve through `p`."""
    q = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]])
    out = []
    for t in np.linspace(0, len(p) - 1 - 1e-9, n):
        i = int(t)
        f = t - i
        a, b, c, d = q[i], q[i + 1], q[i + 2], q[i + 3]
        out.append(0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3))
    return np.array(out)


@njit(cache=True, inline='always')
def _solid(r, x, y, z):
    kind = int(r[0])
    if kind == 0 or kind == 3:
        ax, ay, az, bx, by, bz, ra, rb = r[5], r[6], r[7], r[8], r[9], r[10], r[11], r[12]
        dx, dy, dz = bx - ax, by - ay, bz - az
        px, py, pz = x - ax, y - ay, z - az
        ll = dx * dx + dy * dy + dz * dz + 1e-9
        t = (px * dx + py * dy + pz * dz) / ll
        if kind == 3:
            ln = np.sqrt(ll)
            tc = min(1.0, max(0.0, t))
            qx, qy, qz = px - dx * t, py - dy * t, pz - dz * t
            side = np.sqrt(qx * qx + qy * qy + qz * qz) - (ra + (rb - ra) * tc)
            end = abs(t - 0.5) * ln - ln * 0.5
            return min(max(side, end), 0.0) + np.sqrt(max(side, 0.0) ** 2 + max(end, 0.0) ** 2)
        t = min(1.0, max(0.0, t))
        qx, qy, qz = px - dx * t, py - dy * t, pz - dz * t
        return np.sqrt(qx * qx + qy * qy + qz * qz) - (ra + (rb - ra) * t)
    px, py, pz = x - r[5], y - r[6], z - r[7]
    qx = r[13] * px + r[14] * py + r[15] * pz
    qy = r[16] * px + r[17] * py + r[18] * pz
    qz = r[19] * px + r[20] * py + r[21] * pz
    sx, sy, sz = r[22], r[23], r[24]
    if kind == 1:
        k0 = np.sqrt((qx / sx) ** 2 + (qy / sy) ** 2 + (qz / sz) ** 2)
        k1 = np.sqrt((qx / sx ** 2) ** 2 + (qy / sy ** 2) ** 2 + (qz / sz ** 2) ** 2)
        return k0 * (k0 - 1.0) / (k1 + 1e-9)
    rd = r[11]
    ex, ey, ez = abs(qx) - sx + rd, abs(qy) - sy + rd, abs(qz) - sz + rd
    return np.sqrt(max(ex, 0.0) ** 2 + max(ey, 0.0) ** 2 + max(ez, 0.0) ** 2) + min(max(ex, max(ey, ez)), 0.0) - rd


@njit(cache=True)
def _field(rows, x, y, z, rough, grain, folds, seed):
    d = 1e9
    for i in range(len(rows)):
        r = rows[i]
        e = _solid(r, x, y, z)
        k = max(r[2], 1e-3)
        op = int(r[1])
        if op == 0:
            h = max(k - abs(d - e), 0.0) / k
            d = min(d, e) - h * h * k * 0.25
        elif op == 1:
            h = max(k - abs(d + e), 0.0) / k
            d = max(d, -e) + h * h * k * 0.25
        else:
            h = max(k - abs(d - e), 0.0) / k
            d = max(d, e) + h * h * k * 0.25
    if rough > 0 and abs(d) < rough * 3:
        d += rough * fbm3(x / grain, y / grain, z / grain, 4, seed)
    if folds > 0 and abs(d) < folds * 3:
        d += folds * (ridge3(x / (grain * 0.5), y / (grain * 2.4), z / (grain * 0.5), 3, seed + 9) - 0.45)
    return d


@njit(cache=True, parallel=True)
def _grid(rows, lo, cell, nx, ny, nz, rough, grain, folds, seed):
    out = np.empty((nx, ny, nz), np.float32)
    for i in prange(nx):
        for j in range(ny):
            for k in range(nz):
                out[i, j, k] = _field(rows, lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell, rough, grain, folds, seed)
    return out


@njit(cache=True, parallel=True)
def _finish(rows, p, rough, grain, folds, seed, reach, bones):
    """At each vertex: its normal (the field's own slope), how open it lies, what it is made of, and how near each bone's solids are."""
    n = len(p)
    nrm = np.empty((n, 3))
    ao = np.empty(n)
    mat = np.empty(n)
    near = np.full((n, bones), 1e9)
    e = grain * 0.02 + 0.05
    for i in prange(n):
        x, y, z = p[i, 0], p[i, 1], p[i, 2]
        gx = _field(rows, x + e, y, z, rough, grain, folds, seed) - _field(rows, x - e, y, z, rough, grain, folds, seed)
        gy = _field(rows, x, y + e, z, rough, grain, folds, seed) - _field(rows, x, y - e, z, rough, grain, folds, seed)
        gz = _field(rows, x, y, z + e, rough, grain, folds, seed) - _field(rows, x, y, z - e, rough, grain, folds, seed)
        ln = np.sqrt(gx * gx + gy * gy + gz * gz) + 1e-9
        gx, gy, gz = gx / ln, gy / ln, gz / ln
        nrm[i, 0], nrm[i, 1], nrm[i, 2] = gx, gy, gz
        o, w = 0.0, 0.0
        for s in range(6):  # out along its normal, and up from there: the hollows of the whole body, and what overhangs it
            q = reach * (0.04 + s * s * 0.035)
            v = _field(rows, x + gx * q, y + gy * q, z + gz * q, 0.0, 1.0, 0.0, 0) / q
            u = _field(rows, x + gx * q * 0.6, y + gy * q * 0.6 + q, z + gz * q * 0.6, 0.0, 1.0, 0.0, 0) / q
            a = 1.0 / (1 + s * 0.5)
            o += a * (0.55 * min(1.0, max(0.0, v)) + 0.45 * min(1.0, max(0.0, u * 0.9 + 0.1)))
            w += a
        ao[i] = o / w
        best = 1e9
        mat[i] = rows[0, 3]
        for r in range(len(rows)):
            if int(rows[r, 1]) == 1:
                continue
            d = _solid(rows[r], x, y, z)
            if d < best:
                best = d
                mat[i] = rows[r, 3]
            b = int(rows[r, 4])
            if d < near[i, b]:
                near[i, b] = d
    return nrm, ao, mat, near


def skin(body: Body, cell: float, rough: float = 0.0, grain: float = 20.0, folds: float = 0.0, seed: int = 1, reach: float = 60.0, most: int = 90000, floor: float | None = None, bones: int = 1, blend: float = 8.0, tint: float = 0.0) -> Mesh:
    """The body's skin, looked for every `cell` metres; `rough` and `folds` metres of lumps and of long folds `grain` wide; `floor`: cut away under it."""
    rows = body.array()
    joined = rows[rows[:, 1] != CUT]
    reaches = np.maximum(np.maximum(joined[:, 11], joined[:, 12]), 0) + np.where(joined[:, 0] >= 1, np.where(joined[:, 0] < 3, np.linalg.norm(joined[:, 22:25], axis=1), 0), 0)
    pad = 3 * cell + rough + folds + joined[:, 2].max() * 0.3
    lo = np.minimum(joined[:, 5:8], joined[:, 8:11]).__sub__(reaches[:, None]).min(0) - pad
    hi = np.maximum(joined[:, 5:8], joined[:, 8:11]).__add__(reaches[:, None]).max(0) + pad
    if floor is not None:
        lo[1] = max(lo[1], floor - cell)
    n = np.ceil((hi - lo) / cell).astype(int) + 1
    g = _grid(rows, lo, cell, n[0], n[1], n[2], rough, grain, folds, seed)
    g[0], g[-1], g[:, -1], g[:, :, 0], g[:, :, -1] = 1, 1, 1, 1, 1
    v, f, _, _ = marching_cubes(g, 0.0, spacing=(cell,) * 3)
    pos = v + lo
    f = f[:, ::-1] if _inside_out(pos, f) else f
    if len(f) > most:
        import fast_simplification
        pos, f = fast_simplification.simplify(pos.astype(np.float32), f.astype(np.int32), target_count=most, agg=5)
        pos = pos.astype(np.float64)
    nrm, ao, mat, near = _finish(rows, pos, rough, grain, folds, seed, reach, bones)
    m = Mesh.of(pos, f, nrm, 'hide', ao=np.clip(0.12 + 0.88 * smooth(0.18, 0.95, ao), 0, 1))
    m.mat[:, 0] = mat
    if tint > 0:
        from noise import fbm_at
        m.mat[:, 1] = np.clip(128 + 127 * tint * fbm_at(pos, np.array([grain * 3.0] * 3), 3, seed + 5), 0, 255)
    if bones > 1:
        w = np.exp(-(near - near.min(1, keepdims=True)) / blend)
        two = np.argsort(-w, axis=1)[:, :2]
        a, b = w[np.arange(len(w)), two[:, 0]], w[np.arange(len(w)), two[:, 1]]
        s = np.round(255 * a / (a + b)).astype(int)
        m.bone = np.stack([two[:, 0], two[:, 1], s, 255 - s], 1)
    return m


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def _inside_out(p, f) -> bool:
    a, b, c = p[f[:, 0]], p[f[:, 1]], p[f[:, 2]]
    return bool(np.einsum('ij,ij->i', a, np.cross(b, c)).sum() < 0)


def web(fingers, sag: float = 0.12, across: int = 7, along: int = 26, mat='web', ragged: float = 0.0, seed: int = 2, bones=None, thin: float = 0.4) -> Mesh:
    """The skin stretched between a wing's fingers (each a list of places from the wrist out): it hangs `sag` of its breadth between them, and its edge is `ragged`."""
    from noise import noise3
    parts = []
    rng = np.random.default_rng(seed)
    for q in range(len(fingers) - 1):
        a, b = curve(np.asarray(fingers[q], float), along), curve(np.asarray(fingers[q + 1], float), along)
        pos = np.empty((along, across, 3))
        for j in range(across):
            t = j / (across - 1)
            edge = 1 - 0.3 * (4 * t * (1 - t)) - ragged * (4 * t * (1 - t)) ** 0.5 * (0.5 + 0.5 * noise3(q * 3.1 + t * 4, 0.3, seed * 1.7, seed))
            for i in range(along):
                s = i / (along - 1) * edge
                k = s * (along - 1)
                i0 = min(along - 2, int(k))
                pa, pb = a[i0] + (a[i0 + 1] - a[i0]) * (k - i0), b[i0] + (b[i0 + 1] - b[i0]) * (k - i0)
                p = pa * (1 - t) + pb * t
                w = np.linalg.norm(pb - pa)
                pos[i, j] = p + np.array([0, -0.55, -0.85]) * w * sag * 4 * t * (1 - t)
        i = np.arange(along * across).reshape(along, across)
        u, v, w_, z = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel()
        tri = np.concatenate([np.stack([u, w_, v], 1), np.stack([v, w_, z], 1)])
        keep = rng.random(len(tri)) > ragged * 0.02
        front = Mesh.of(pos.reshape(-1, 3), tri[keep], mat=mat, tint=110)
        if bones is not None:
            front.bone = np.tile([bones[q], bones[q + 1], 128, 127], (len(front.pos), 1))
            t = np.tile(np.arange(across) / (across - 1), along)
            front.bone[:, 2] = np.round(255 * (1 - t))
            front.bone[:, 3] = 255 - front.bone[:, 2]
        front.ao[:] = 0.75
        back = Mesh(front.pos - front.nrm * thin, -front.nrm, front.tri[:, ::-1].copy(), front.ao * 0.8, front.cover, front.mat, front.bone)
        parts += [front, back]
    from mesh import join
    return join(parts)
