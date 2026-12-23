"""What he wears over the coat, made as the coat is: part of his one skin and painted on his one page. The satchel at the back of his right hip, the strap it hangs by (over
the left shoulder, down his chest, round his right side), the holster at the front of his left hip, the loop on his right the oil flask hangs in, the brass on them, and the
iron the lantern hangs from.

A strap is laid along the coat's own surface and goes with it, a point of it on the bones the cloth beneath it is on; the bag, the holster and the flask's loop have a bone each
(src/render/playerCloth.ts swings them), and the revolver's grip and the flask itself, which are parts of their own (tools/player/model.py), sit where `made` says. Every point knows how far along its nearest edge it lies and how far in from it (metres, under nothing on the side of the
leather), by which surface.py stitches and burnishes it, and its place on the page.
"""
import bpy  # noqa: F401  (Blender's module: mathutils comes with it)
import numpy as np
from scipy.spatial import cKDTree
from mathutils import Vector
from mathutils.bvhtree import BVHTree

import pieces as Q
import shapes as K
import skirt
from bindpose import ramp

PIECES = ['strap', 'satchel', 'holster', 'brass', 'iron']
LEVELS = {'strap': (0, 620, 190), 'satchel': (0, 620, 200), 'holster': (0, 420, 130), 'brass': (0, 520, 90), 'iron': (0, 150, 44)}
STRAP = 0.040  # its breadth, metres
BAG = (0.226, 0.166)  # the satchel's breadth and height
BAG_AT = (-2.60, 1.074)  # the bearing it faces from his middle, and the height of its top
HOLSTER_AT = (0.70, 1.118)  # the holster's mouth: its bearing and its height
FLASK_AT = (-0.075, 1.080)  # the ring the oil flask's neck hangs in: how far across him, and its height
PIVOT = np.array([0.29, 0.915, 0.02])  # where the lantern hangs (tools/player/frame.py `lantern`)


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def spline(points, step):
    """A line through the points at even steps."""
    p = np.asarray(points, float)
    e = np.r_[0, np.cumsum(np.sqrt(np.linalg.norm(np.diff(p, axis=0), axis=1)))]
    from scipy.interpolate import CubicSpline
    q = CubicSpline(e, p, bc_type='natural')(np.linspace(0, e[-1], 400))
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
    n = max(3, int(round(s[-1] / step)) + 1)
    return np.stack([np.interp(np.linspace(0, s[-1], n), s, q[:, i]) for i in range(3)], 1)


def spline_even(c, step):
    """The same line at even steps."""
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]
    n = max(3, int(round(s[-1] / step)) + 1)
    return np.stack([np.interp(np.linspace(0, s[-1], n), s, c[:, i]) for i in range(3)], 1)


def eased(f, rounds, ends=True):
    f = f.copy()
    for _ in range(rounds):
        g = f.copy()
        g[1:-1] = 0.25 * f[:-2] + 0.5 * f[1:-1] + 0.25 * f[2:]
        if not ends:
            g[0], g[-1] = 0.5 * (f[0] + f[1]), 0.5 * (f[-1] + f[-2])
        f = g
    return f


def edge_of(outline, q):
    """For points on an outline's plane: (how far along it their nearest place on it is, how far in from it they lie)."""
    a, b = outline, np.roll(outline, -1, 0)
    e = b - a
    n = np.linalg.norm(e, axis=1)
    s = np.r_[0, np.cumsum(n)[:-1]]
    t = np.clip(((q[:, None] - a[None]) * e[None]).sum(-1) / np.maximum(n ** 2, 1e-15)[None], 0, 1)
    d = np.linalg.norm(q[:, None] - (a[None] + e[None] * t[..., None]), axis=-1)
    i = d.argmin(1)
    r = np.arange(len(q))
    cross = (a[None, :, 1] > q[:, None, 1]) != (b[None, :, 1] > q[:, None, 1])
    with np.errstate(divide='ignore', invalid='ignore'):
        x = a[None, :, 0] + (q[:, None, 1] - a[None, :, 1]) / (b - a)[None, :, 1] * (b - a)[None, :, 0]
    inside = (cross & (q[:, None, 0] < x)).sum(1) % 2 == 1
    return s[i] + t[r, i] * n[i], np.where(inside, d[r, i], -d[r, i])


class Made:
    """Pieces of one matter gathered: points, triangles, the page's corner of each (or a place on it for each point), how each point lies by its edge, and the bones it is on."""

    def __init__(self):
        self.P, self.T, self.uv, self.at, self.W, self.fine, self.n = [], [], [], [], [], [], 0

    def add(self, P, T, uv, at, W, fine=1.0):
        """`fine`: how finely it is drawn on the page, beside the rest of its matter (a number, or one for each triangle)."""
        W, T, uv = np.asarray(W, float), np.asarray(T), np.asarray(uv, float)
        self.P.append(P)
        self.T.append(T + self.n)
        self.uv.append((uv if uv.ndim == 3 else uv[T]) + [7.0 * len(self.P), 0])  # (its islands its own)
        self.at.append(np.asarray(at, float))
        self.W.append(np.repeat(W[None], len(P), 0) if W.ndim == 1 else W)
        self.fine.append(np.broadcast_to(np.asarray(fine, float), (len(T),)))
        self.n += len(P)
        return self

    def done(self, boost):
        P, T, uv, at, W, fine = (np.concatenate(v) for v in (self.P, self.T, self.uv, self.at, self.W, self.fine))
        return (P, T, uv, fine * boost, at), W


def on(name):
    w = np.zeros(len(Q.NAMES))
    w[Q.COL[name]] = 1
    return w


class Cloth:
    """The coat as it was made (the upper and the skirt's two outsides): what lies over it is laid on this."""

    def __init__(self, parts, shares, red):
        import mesh_ops as mo
        P, T, W, N, bare = [], [], [], [], []
        base = 0
        for n in ('upper', 'skirtR', 'skirtL'):
            p, t = parts[n][0], parts[n][1]
            P.append(p)
            N.append(mo.normals(p, t))
            W.append(shares(n))
            T.append(t + base)
            bare.append(~red(p[t].mean(1)) if n == 'upper' else np.ones(len(t), bool))  # (his scarf's end hangs over the strap, not under it)
            base += len(p)
        self.P, self.T, self.N, self.W = np.concatenate(P), np.concatenate(T), np.concatenate(N), np.concatenate(W)
        self.k = np.flatnonzero(np.concatenate(bare))
        self.tree = BVHTree.FromPolygons([tuple(p) for p in self.P], [tuple(int(i) for i in self.T[k]) for k in self.k])

    def near(self, q):
        """(the nearest place on the coat, its normal, the bones there) for each point."""
        at, tri = np.zeros((len(q), 3)), np.zeros(len(q), int)
        for i, p in enumerate(q):
            h = self.tree.find_nearest(Vector(p))
            at[i], tri[i] = h[0], self.k[h[2]]
        s = self._shares(at, tri)[:, :, None]
        c = self.T[tri]
        return at, unit((self.N[c] * s).sum(1)), (self.W[c] * s).sum(1)

    def height(self, q, way, reach=0.05):
        """How far the coat stands out toward `way` over each point (nothing found: nan)."""
        out = np.full(len(q), np.nan)
        for i in range(len(q)):
            h = self.tree.ray_cast(Vector(q[i] + way[i] * reach), Vector(-way[i]), 2 * reach)
            if h[0] is not None:
                out[i] = reach - h[3]
        return out

    def _shares(self, at, tri):
        a, b, c = (self.P[self.T[tri, i]] for i in range(3))
        ab, ac, aq = b - a, c - a, at - a
        d00, d01, d11, d20, d21 = (ab * ab).sum(1), (ab * ac).sum(1), (ac * ac).sum(1), (aq * ab).sum(1), (aq * ac).sum(1)
        den = np.maximum(d00 * d11 - d01 * d01, 1e-20)
        v, w = (d11 * d20 - d01 * d21) / den, (d00 * d21 - d01 * d20) / den
        s = np.clip(np.stack([1 - v - w, v, w], 1), 0, None)
        return s / np.maximum(s.sum(1, keepdims=True), 1e-12)


def taut(cloth, c, rounds, clear=0.0015):
    """A line drawn tight between its two ends: it lies on the coat where the coat stands in its way and runs free where it does not."""
    c = c.copy()
    for _ in range(rounds):
        c[1:-1] += 0.5 * (0.5 * (c[:-2] + c[2:]) - c[1:-1])
        at, n, _ = cloth.near(c)
        d = ((c - at) * n).sum(1) - clear
        c[1:-1] -= (n * np.minimum(d, 0)[:, None])[1:-1]
    return c


def lay(cloth, c, width, free=0.012):
    """How a strap lies along a line: (its middle, across it toward the right as it is looked at with the line running down, out) for each point. It leans with the cloth across it
    and is lifted over what stands up under any part of its breadth; where the line has left the coat by more than `free` it is left as it is."""
    at, n, _ = cloth.near(c)
    t = unit(np.gradient(c, axis=0))
    n = unit(eased(n, 10, False))
    n = unit(n - (n * t).sum(1, keepdims=True) * t)
    b = np.cross(n, t)
    u = np.linspace(-0.5, 0.5, 7) * width
    h = np.stack([cloth.height(c + b * v, n) for v in u], 1)
    bad = np.isnan(h) | (h < -free)
    h = np.where(bad, 0, h)
    ok = (~bad).astype(float)
    some = ok.sum(1) > 3
    mean = (h * ok).sum(1) / np.maximum(ok.sum(1), 1)
    lean = np.where(some, ((h - mean[:, None]) * u * ok).sum(1) / np.maximum((u ** 2 * ok).sum(1), 1e-9), 0)
    lean = np.clip(eased(lean, 12, False), -0.5, 0.5)
    over = np.where(some, np.where(bad, -9, h - lean[:, None] * u).max(1), 0)
    over = np.maximum(eased(np.maximum(over, 0), 5, False), np.maximum(over, 0) * 0.6)
    c = c + n * over[:, None]
    n = unit(n - b * lean[:, None])
    return c, np.cross(n, t), n


def ribbon(c, b, n, width, thick, sink=0.006, taper=None, tip=False):
    """A strap along a line: its two edges rounded, its sides going into what it lies on."""
    half = width / 2
    e = min(0.0020 / half, 0.3)
    prof = np.array([(-1, -sink), (-1, thick * 0.30), (-1 + 0.35 * e, thick * 0.78), (-1 + e, thick), (-0.4, thick * 1.05), (0.4, thick * 1.05), (1 - e, thick), (1 - 0.35 * e, thick * 0.78), (1, thick * 0.30), (1, -sink)])
    m, k = len(c), len(prof)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]
    g = np.ones(m) if taper is None else taper(s, s[-1])
    u = prof[None, :, 0] * half * g[:, None]
    P = c[:, None] + b[:, None] * u[..., None] + n[:, None] * prof[None, :, 1:2]
    inn = half * g[:, None] - np.abs(u) - np.where(prof[None, :, 1] < thick * 0.5, thick * 0.6 - np.minimum(prof[None, :, 1], thick * 0.6), 0)
    across = np.sign(prof[:, 0]) * (np.abs(prof[:, 0]) * half + np.where(prof[:, 1] < thick * 0.5, thick - prof[:, 1], 0))
    uv = np.stack([np.repeat(across[None], m, 0), np.repeat(-s[:, None], k, 1)], -1)
    at = np.stack([np.repeat(s[:, None], k, 1), inn], -1)
    if tip:  # its end goes down into what it lies on
        P = np.concatenate([P, (c[-1] + b[-1] * u[-1][:, None] * 0.96 + n[-1] * -sink)[None]])
        uv = np.concatenate([uv, uv[-1:] - [0, thick + sink]])
        at = np.concatenate([at, np.stack([at[-1, :, 0], np.full(k, -0.004)], -1)[None]])
        m += 1
    return P.reshape(-1, 3), K.sheet(m, k), uv.reshape(-1, 2), at.reshape(-1, 2)


def rod(path, half, thick, up, closed=False, sides=8, flat=0.55):
    """A bar swept along a line, `half` broad each way across it and `thick` along `up`, its corners rounded."""
    path = np.asarray(path, float)
    m = len(path)
    t = unit(np.roll(path, -1, 0) - np.roll(path, 1, 0)) if closed else unit(np.gradient(path, axis=0))
    up = unit(np.broadcast_to(up, path.shape) - (np.broadcast_to(up, path.shape) * t).sum(1, keepdims=True) * t)
    side = np.cross(up, t)
    a = (np.arange(sides) + 0.5) / sides * 2 * np.pi
    x, y = np.cos(a), np.sin(a)
    k = np.maximum(np.abs(x), np.abs(y))
    x, y = x * (1 - flat) + x / k * flat, y * (1 - flat) + y / k * flat
    half = np.broadcast_to(half, (m,))
    P = path[:, None] + side[:, None] * (x[None] * half[:, None])[..., None] + up[:, None] * (y[None] * thick)[..., None]
    P = P.reshape(-1, 3)
    r, c = np.meshgrid(np.arange(m if closed else m - 1), np.arange(sides), indexing='ij')
    i = lambda rr, cc: (rr % m) * sides + cc % sides
    A, B, C, D = i(r, c), i(r, c + 1), i(r + 1, c + 1), i(r + 1, c)
    T = np.concatenate([np.stack([A, B, C], -1).reshape(-1, 3), np.stack([A, C, D], -1).reshape(-1, 3)])
    if not closed:
        P = np.concatenate([P, path[[0, -1]]])
        T = np.concatenate([T, np.stack([np.roll(np.arange(sides), -1), np.arange(sides), np.full(sides, m * sides)], 1),
                            np.stack([(m - 1) * sides + np.arange(sides), (m - 1) * sides + np.roll(np.arange(sides), -1), np.full(sides, m * sides + 1)], 1)])
    v = np.einsum('ij,ij->i', P[T[:, 0]], np.cross(P[T[:, 1]], P[T[:, 2]])).sum()
    return P, (T if v > 0 else T[:, ::-1])


def frame(o, x, y, z):
    m = np.eye(4)
    m[:3, 0], m[:3, 1], m[:3, 2], m[:3, 3] = x, y, z, o
    return m


def put(m, P):
    return P @ m[:3, :3].T + m[:3, 3]


def rounded(w, top, bottom, rt, rb, n=7):
    """A box's outline with its corners rounded, from its top's middle round by the right (x to the right, y up)."""
    out = []
    for cx, cy, r, a0 in ((w / 2 - rt, top - rt, rt, 90), (w / 2 - rb, bottom + rb, rb, 0), (-w / 2 + rb, bottom + rb, rb, -90), (-w / 2 + rt, top - rt, rt, -180)):
        a = np.radians(np.linspace(a0, a0 - 90, n))
        out.append(np.stack([cx + np.cos(a) * r, cy + np.sin(a) * r], 1))
    return np.concatenate(out)


def reach(outline, c, way):
    """How far the outline is from its middle along each way."""
    a, b = outline - c, np.roll(outline, -1, 0) - c
    e = b - a
    den = way[:, None, 0] * e[None, :, 1] - way[:, None, 1] * e[None, :, 0]
    den = np.where(np.abs(den) < 1e-12, 1e-12, den)
    r = (a[None, :, 0] * e[None, :, 1] - a[None, :, 1] * e[None, :, 0]) / den
    s = (a[None, :, 0] * way[:, None, 1] - a[None, :, 1] * way[:, None, 0]) / den
    return np.where((r > 0) & (s >= -1e-6) & (s <= 1 + 1e-6), r, np.inf).min(1)


def plate(outline, nx, ny, front, rim):
    """A shape filled in from an outline, seen from in front: a grid within it, `front` its height at each place, then rings out over its edge, `rim` = [(how far in, height)]; a height
    may be a function of the place. (points, triangles, page, edge) with the page's axes the plane's own."""
    c = 0.5 * (outline.min(0) + outline.max(0))
    size = np.ptp(outline, axis=0) / 2
    gx, gy = np.meshgrid(np.linspace(-1, 1, nx), np.linspace(1, -1, ny))
    g = np.stack([gx, gy], -1).reshape(-1, 2)
    t = np.abs(g).max(1)
    way = unit(np.where(t[:, None] > 0, g * size, [1.0, 0.0]))
    far = reach(outline, c, way)
    q = c + way * ((far - rim[0][0]) * t)[:, None]
    P = np.concatenate([q, front(q)[:, None]], 1)
    T = K.sheet(ny, nx)
    loop = K.loops(T)[0]
    w, r = way[loop], far[loop]
    along, inn = edge_of(outline, q)
    uv, at = [q], [np.stack([along, inn], 1)]
    rings, last, gone = [], P[loop], np.zeros(len(loop))
    start = edge_of(outline, c + w * (r - 1e-5)[:, None])[0]
    for inset, z in rim[1:]:
        p = c + w * (r - inset)[:, None]
        new = np.concatenate([p, (z(p) if callable(z) else np.full(len(p), z))[:, None]], 1)
        gone = gone + np.linalg.norm(new - last, axis=1)
        rings.append(new)
        uv.append(q[loop] + w * gone[:, None])
        at.append(np.stack([start, rim[0][0] - gone], 1))
        last = new
    P, T = K.drawn(P, T, loop, rings)
    return P, T, np.concatenate(uv), np.concatenate(at)


def _ring(nx, ny):
    """How many points go round a plate's grid."""
    return 2 * (nx + ny) - 4


def _shut(P, T, uv, at, ring, spine):
    """A ring closed on to a short line within it: each of its points joined to the nearest of the line's. What closes it has a place of its own on the page (`uv` comes back for each
    corner of each triangle), and its share there (the last thing returned) is small, for it lies against him."""
    q = np.linalg.norm(P[ring][:, None] - spine[None], axis=2).argmin(1)
    base = len(P)
    k, r = len(ring), []
    for i in range(k):
        a, b = ring[i], ring[(i + 1) % k]
        c, d = base + q[i], base + q[(i + 1) % k]
        r.append((a, b, d))
        if c != d:
            r.append((a, d, c))
    all_, r = np.concatenate([P, spine]), np.array(r)
    fine = np.r_[np.ones(len(T)), np.full(len(r), 0.4)]
    return all_, np.concatenate([T, r]), np.concatenate([uv[T], all_[r][:, :, :2] * [-1, 1] + [3.0, 0]]), np.concatenate([at, np.tile([0.0, 0.05], (len(spine), 1))]), fine


# ---- the satchel -------------------------------------------------------------------------------------------------------------------------------------

HIP = 0.27  # the round of the hip it is bent to


def bent(P):
    """The bag bent round his hip: across it (x) goes round a circle of his hip's breadth."""
    a = P[:, 0] / HIP
    return np.stack([np.sin(a) * (HIP + P[:, 2]), P[:, 1], np.cos(a) * (HIP + P[:, 2]) - HIP], 1)


def bag_front(q):
    """How far out the bag's front stands: fuller low down, where what is in it lies, and in the middle."""
    w, h = BAG
    x, y = q[:, 0] / (w / 2), q[:, 1] / h
    return 0.044 + 0.016 * ramp(0.05, -0.75, y) + 0.009 * (1 - x ** 2) * np.clip(1 - (2 * y + 1) ** 2, 0, 1)


def flap_line(x, rows):
    """The flap's run at a place across the bag: from behind its top, over and down the front; (rows, 2) of (y, z) with even steps, and its whole length."""
    y = np.linspace(-0.010, -FLAP, 26)
    front = bag_front(np.stack([np.full(len(y), x), y], 1)) + 0.0034
    d = bag_front(np.array([[x, -0.006]]))[0]
    p = np.concatenate([[(-0.012, 0.0008), (-0.001, 0.0008), (0.0040, 0.0040), (0.0062, 0.012), (0.0070, d * 0.5), (0.0060, d - 0.006), (0.0024, d + 0.0012), (-0.0036, d + 0.0034)], np.stack([y, front], 1)])
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    t = np.linspace(0, s[-1], rows)
    return np.stack([np.interp(t, s, p[:, 0]), np.interp(t, s, p[:, 1])], 1), s[-1]


FLAP = 0.112  # how far down the front it comes


def bag_parts():
    """The satchel in its own frame: x along it, y up from its top, z away from him. [(points, triangles, page, edge, its share of the page), ...] of leather, and of brass (points, triangles)."""
    w, h = BAG
    leather, brass = [], []
    line = rounded(w, -0.002, -h, 0.016, 0.040)
    d = lambda k: (lambda p: bag_front(p) * k)
    piped = [(0.010, bag_front), (0.0045, lambda p: bag_front(p) - 0.0010), (0.0005, lambda p: bag_front(p) - 0.0016), (-0.0022, lambda p: bag_front(p) - 0.0040), (-0.0006, lambda p: bag_front(p) - 0.0075),
             (0.0050, d(0.66)), (0.0065, d(0.42)), (0.0010, d(0.19)), (-0.0018, d(0.12)), (0.0002, d(0.04)), (0.008, lambda p: np.zeros(len(p))), (0.030, lambda p: np.zeros(len(p))), (0.056, lambda p: np.zeros(len(p)))]  # a bead of piping at each seam, the side drawn in between
    P, T, uv, at = plate(line, 13, 10, bag_front, piped)
    last = np.arange(len(P) - _ring(13, 10), len(P))  # its back, shut: from the last ring to a line along its middle
    mid = np.array([[x, -h / 2, 0.0] for x in np.linspace(-1, 1, 5) * (w / 2 - 0.058)])
    leather.append(_shut(P, T, uv, at, last, mid))
    # the flap: laid in rows over the top and down
    rows, cols, half = 19, 15, w / 2 + 0.0030
    u = np.linspace(-1, 1, cols)
    runs = [flap_line(x * half * 0.97, 400) for x in u]
    long = np.mean([r[1] for r in runs])
    v = np.linspace(0, 1, rows)
    r = 0.046  # its lower corners' round
    from_end = (1 - v) * long
    x_half = np.where(from_end < r, half - r + np.sqrt(np.clip(r ** 2 - (r - from_end) ** 2, 0, None)), half)
    X = u[None] * x_half[:, None]
    lowered = 0.010 * (1 - u ** 2)[None] * ramp(0.6, 1.0, v)[:, None]  # its lower edge a shallow curve
    P = np.zeros((rows, cols, 3))
    for i in range(cols):
        for j in range(rows):
            run, _ = flap_line(X[j, i], 200)
            s = v[j] * 199
            k = min(int(s), 198)
            y, z = run[k] * (1 - (s - k)) + run[k + 1] * (s - k)
            P[j, i] = (X[j, i], y, z)
    P[..., 1] -= lowered
    flat = np.stack([X, -v[:, None] * long - lowered], -1).reshape(-1, 2)
    T = K.sheet(rows, cols)
    P = P.reshape(-1, 3)
    loop = K.loops(T)[0]
    import mesh_ops as mo
    N = mo.normals(P, T)
    out = flat[loop] - np.array([0, -long * 0.5])
    out = unit(out * [1, 0.9])
    outline = flat[loop][::-1]
    along, inn = edge_of(outline, flat)
    grow = np.concatenate([out, np.zeros((len(loop), 1))], 1)
    rings = [P[loop] + grow * 0.0011 - N[loop] * 0.0009, P[loop] + grow * 0.0012 - N[loop] * 0.0026, P[loop] - grow * 0.002 - N[loop] * 0.0060]
    P, T = K.drawn(P, T, loop, rings)
    uv = np.concatenate([flat, flat[loop] + out * 0.0014, flat[loop] + out * 0.0032, flat[loop] + out * 0.0070])
    at = np.concatenate([np.stack([along, np.maximum(inn, 0)], 1)] + [np.stack([along[loop], np.full(len(loop), -k)], 1) for k in (0.0014, 0.0032, 0.0070)])
    leather.append((P, T, uv, at))
    # the two straps that shut it, each through its buckle
    for x in (-0.058, 0.058):
        y = np.linspace(-0.012, -0.143, 28)
        over = ramp(-FLAP - 0.004, -FLAP + 0.006, y + 0.010 * (1 - (x / half) ** 2)) * 0.0036
        z = bag_front(np.stack([np.full(28, x), y], 1)) + eased(over, 2, False) + 0.0006
        c = np.stack([np.full(28, x), y, z], 1)
        t = unit(np.gradient(c, axis=0))
        b = np.tile([1.0, 0, 0], (28, 1))
        n = unit(np.cross(t, b) * -1)
        n = np.where(n[:, 2:] < 0, -n, n)
        leather.append(ribbon(c, np.cross(n, t), n, 0.021, 0.0030, 0.004, taper=lambda s, l: np.sqrt(np.clip(1 - np.clip((s - l + 0.012) / 0.0125, 0, 1) ** 2, 0.02, 1)), tip=True))
        k = 20
        o = c[k] + n[k] * 0.0026
        loop3 = rounded(0.031, 0.013, -0.013, 0.006, 0.006, 4)
        brass.append(rod(o + loop3[:, :1] * b[k] + loop3[:, 1:] * -t[k], 0.0024, 0.0021, n[k], closed=True, sides=6))
        brass.append(rod([o + t[k] * -0.013 + n[k] * 0.002, o + n[k] * 0.0044, o + t[k] * 0.0125 + n[k] * 0.0030], 0.0016, 0.0014, n[k], sides=5))
    # the rings it hangs by, on a lug of leather at each top corner
    rings3 = []
    for sign in (-1, 1):
        o = np.array([sign * (w / 2 - 0.004), 0.004, 0.026])
        a = np.linspace(0, 2 * np.pi, 14, endpoint=False)
        ring = np.stack([sign * (np.maximum(np.cos(a), -0.35) * 0.0165), np.sin(a) * 0.0175, np.zeros(14)], 1)
        tilt = np.array([[np.cos(0.6), sign * -np.sin(0.6), 0], [sign * np.sin(0.6), np.cos(0.6), 0], [0, 0, 1]])
        ring = ring @ tilt.T + o + np.array([sign * 0.008, 0.012, 0])
        brass.append(rod(ring, 0.0026, 0.0026, [0, 0, 1], closed=True, sides=6, flat=0.0))
        rings3.append(o + np.array([sign * 0.019, 0.022, 0]))
        c = np.stack([np.full(8, sign * (w / 2 + 0.0015)), np.linspace(0.012, -0.050, 8), np.full(8, 0.026)], 1)
        n = np.tile([sign * 1.0, 0, 0], (8, 1))
        t = np.tile([0, -1.0, 0], (8, 1))
        leather.append(ribbon(c, np.cross(n, t), n, 0.024, 0.0032, 0.008, taper=lambda s, l: np.sqrt(np.clip(1 - np.clip((s - l + 0.012) / 0.0125, 0, 1) ** 2, 0.02, 1)), tip=True))
    return leather, brass, rings3


def seated(cloth, back, bearing, top, lean=0.8, turn=0.0, press=0.90):
    """Where a thing with a bent back sits on the coat: its middle at a bearing, leaning and (by `turn`) turning as the cloth does under it, its back against what stands out furthest."""
    z = np.array([np.sin(bearing), 0.0, np.cos(bearing)])
    up = np.array([0.0, 1.0, 0.0])
    way = z.copy()
    o = skirt.MID + z * 0.12 + up * top
    for _ in range(7):
        x = unit(np.cross(up, z))
        y = np.cross(z, x)
        p = put(frame(o, x, y, z), back)
        h = cloth.height(p, np.repeat(z[None], len(p), 0), 0.12)  # how far the cloth is out past its back
        ok = ~np.isnan(h)
        f = np.linalg.lstsq(np.stack([back[ok, 0], back[ok, 1], np.ones(ok.sum())], 1), h[ok], rcond=None)[0]
        z = unit(z - x * f[0] * turn * 0.7 - y * f[1] * lean * 0.7)
        o = o + way * np.quantile(h[ok], press) / max(way @ z, 0.5)
    x = unit(np.cross(up, z))
    return frame(o + z * 0.003, x, np.cross(z, x), z)


# ---- the holster and the iron ------------------------------------------------------------------------------------------------------------------------

CANT = 0.20  # radians: its foot a little to the rear
POUCH = ((0.004, -0.0245, 0.0335, 0.0190), (-0.012, -0.0250, 0.0345, 0.0205), (-0.035, -0.0245, 0.0335, 0.0205), (-0.058, -0.0225, 0.0270, 0.0185), (-0.080, -0.0205, 0.0205, 0.0165),
         (-0.108, -0.0190, 0.0175, 0.0150), (-0.136, -0.0178, 0.0160, 0.0140), (-0.160, -0.0165, 0.0145, 0.0128), (-0.174, -0.0145, 0.0125, 0.0108), (-0.182, -0.0095, 0.0080, 0.0070), (-0.1845, -0.002, 0.002, 0.002))


def pouch(sides=22):
    """The holster's case in its own frame (y up from its mouth, z away from him, x to the rear): round before, flat behind, a flange along its rear edge, open at the top."""
    a = np.arange(sides) / sides * 2 * np.pi
    rows, page, edge = [], [], []
    def section(y, lo, hi, thick, inset=0.0):
        mid, half = (lo + hi) / 2, (hi - lo) / 2 - inset
        x = mid + np.cos(a) * half
        z = np.where(np.sin(a) > 0, np.abs(np.sin(a)) ** 0.75 * (thick * 2 - 0.004 - inset) + 0.004, 0.004 - np.abs(np.sin(a)) ** 0.5 * (0.004 - inset))
        z = np.where(x > hi - 0.010, 0.004 + (z - 0.004) * np.clip((hi - x) / 0.010, 0.22, 1) ** 0.5, z)  # the flange its seam runs in
        return np.stack([x - np.sin(CANT) * y, np.full(sides, y), z], 1)
    lip = POUCH[0]
    stations = [(-0.050, *lip[1:], 0.0045), (-0.004, *lip[1:], 0.0042), (0.0065, *lip[1:], 0.0032), (0.0075, *lip[1:], 0.0012), (0.0055, *lip[1:], 0.0)] + [(*s, 0.0) for s in POUCH[1:]]
    for i, (y, lo, hi, thick, inset) in enumerate(stations):
        rows.append(section(y, lo, hi, thick, inset))
    R = np.stack(rows)
    m = len(R)
    r, c = np.meshgrid(np.arange(m - 1), np.arange(sides), indexing='ij')
    i = lambda rr, cc: rr * sides + cc % sides
    T = np.concatenate([np.stack([i(r, c), i(r, c + 1), i(r + 1, c)], -1).reshape(-1, 3), np.stack([i(r, c + 1), i(r + 1, c + 1), i(r + 1, c)], -1).reshape(-1, 3)])
    P = R.reshape(-1, 3)
    body = T[(T >= 4 * sides).all(1)]
    v = np.einsum('ij,ij->i', P[body[:, 0]], np.cross(P[body[:, 1]], P[body[:, 2]])).sum()
    if v < 0:
        T = T[:, ::-1]
    T = np.concatenate([T, np.stack([np.roll(np.arange(sides), -1), np.arange(sides), np.full(sides, m * sides)], 1) if v < 0 else np.stack([np.arange(sides), np.roll(np.arange(sides), -1), np.full(sides, m * sides)], 1)[:, ::-1]])  # (shut within)
    P = np.concatenate([P, P[:sides].mean(0, keepdims=True)])
    # its edge: how far in from the rear seam on the front, and from the mouth
    hi = np.array([s[2] for s in stations])[:, None]
    x = R[..., 0] + np.sin(CANT) * R[..., 1]
    seam = np.where(np.sin(a)[None] > -0.05, hi - x, 9.0)
    mouth = 0.0075 - R[..., 1]
    mouth = np.where(np.arange(m)[:, None] < 3, -0.004, mouth)
    along = np.where(seam < mouth, -R[..., 1], np.repeat(np.cumsum(np.full(sides, 0.006))[None], m, 0))
    return P, T, np.concatenate([np.stack([along, np.minimum(seam, mouth)], -1).reshape(-1, 2), [[0.0, -0.01]]])


def hanger(cloth, foot, x, z, top, width):
    """A loop's front, straight up from a place on the coat to over the belt, `x` across it and `z` out: (middle, across, out) for a ribbon, drawn from its foot up and in over the belt's edge."""
    y = np.linspace(foot[1], top, 12)
    x, z = unit(x * [1, 0, 1]), unit(z * [1, 0, 1])
    c = foot[None] * [1, 0, 1] + y[:, None] * [0, 1.0, 0]
    h = np.stack([cloth.height(c + x * u, np.repeat(z[None], len(c), 0), 0.06) for u in np.linspace(-0.5, 0.5, 5) * width], 1)
    out = np.nanmax(np.where(np.isnan(h), -0.05, h), 1)
    belt = (y > 1.148) & (y < 1.186)
    out[belt] = out[belt].max()  # (flat over the belt)
    out = np.maximum(out, 0)
    out[y >= 1.186] = out[belt].max() - 0.004 - 0.030 * ramp(1.186, top, y[y >= 1.186])
    c = c + z * eased(out, 1, False)[:, None]
    t = unit(np.gradient(c, axis=0))
    n = unit(z - (t @ z)[:, None] * t)
    return c, np.cross(n, t), n


def made(parts, shares, red):
    """The five pieces at their finest: ({name: (points, triangles, page corners, boost, edge)}, {name: the bones of each point}, {bone or rigid thing: its place in the bind})."""
    cloth = Cloth(parts, shares, red)
    strap, bag, case, brass, iron = (Made() for _ in range(5))
    bones = {}
    # the bag on his hip
    leather, metal, rings = bag_parts()
    back = np.stack(np.meshgrid(np.linspace(-0.10, 0.10, 9), np.linspace(-0.155, -0.004, 8)), -1).reshape(-1, 2)
    back = bent(np.concatenate([back, np.zeros((len(back), 1))], 1))
    m = seated(cloth, back, *BAG_AT, turn=0.55)
    for P, T, uv, at, *fine in leather:
        bag.add(put(m, bent(P)), T, uv, at, on('satchel'), *fine)
    small = lambda to, P, T, w: to.add(*_flat(P, T), w)
    for P, T in metal:
        small(brass, put(m, bent(P)), T, on('satchel'))
    bones['satchel'] = frame(put(m, np.array([[0.0, 0.010, 0.02]]))[0], m[:3, 0], m[:3, 1], m[:3, 2])
    hook = put(m, bent(np.array(rings)))
    # which ring is which: the one nearer his back's middle takes the strap up his back
    behind, before = (hook[0], hook[1]) if hook[0][0] > hook[1][0] else (hook[1], hook[0])
    # the strap: up his back, over the left shoulder, under the scarf's end, over the belt and round his right side
    way = [behind, (0.030, 1.165, -0.10), (0.066, 1.30, -0.12), (0.100, 1.44, -0.115), (0.122, 1.525, -0.055), (0.128, 1.545, 0.010), (0.118, 1.500, 0.085), (0.078, 1.405, 0.150),
           (0.005, 1.300, 0.190), (-0.085, 1.205, 0.170), (-0.160, 1.135, 0.100), before]
    c = spline(way, 0.0135)
    at, _, _ = cloth.near(c)
    c[1:-1] = at[1:-1]
    c = taut(cloth, c, 140)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]
    c, b, n = lay(cloth, spline_even(c, 0.0135), STRAP)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]
    _, _, W = cloth.near(c)
    hung = np.maximum(ramp(0.125, 0.03, s), ramp(0.125, 0.03, s[-1] - s))[:, None]
    W = W * (1 - hung) + on('satchel')[None] * hung
    W = eased(W, 3, False)
    across = lambda w, k: np.repeat(w, k, 0)
    narrow = lambda d, l: 1 - 0.36 * np.maximum(ramp(0.030, 0.004, d), ramp(0.030, 0.004, l - d))  # drawn together where it goes through a ring
    P, T, uv, at = ribbon(c, b, n, STRAP, 0.0036, taper=narrow)
    strap.add(P, T, uv, at, across(W, len(P) // len(c)))
    # the buckle high on his chest, and the strap's free end below it, held by a keeper
    front = np.flatnonzero((c[:, 2] > 0.05) & (c[:, 1] < 1.468))
    k = front[0]
    run = np.arange(k - 1, k + 12)
    P, T, uv, at = ribbon(c[run] + n[run] * 0.0034, b[run], n[run], STRAP * 0.94, 0.0034, 0.0030, taper=lambda d, l: np.sqrt(np.clip(1 - np.clip((d - l + 0.020) / 0.0205, 0, 1) ** 2, 0.02, 1)), tip=True)
    strap.add(P, T, uv, at + [5.0, 0], np.concatenate([across(W[run], 10), np.repeat(W[run[-1:]], 10, 0)]))
    for kk, wide in ((k + 4, 0.011),):
        t = unit(np.gradient(c, axis=0))
        q = np.stack([c[kk] + b[kk] * u + n[kk] * h for u, h in ((-0.0205, 0.0), (-0.0200, 0.0062), (-0.012, 0.0080), (0.012, 0.0080), (0.0200, 0.0062), (0.0205, 0.0))])
        up = np.stack([-b[kk], -b[kk] * 0.7 + n[kk] * 0.7, n[kk], n[kk], b[kk] * 0.7 + n[kk] * 0.7, b[kk]])
        P, T, uv, at = ribbon(q, np.cross(up, unit(np.gradient(q, axis=0))), up, wide, 0.0024, 0.004)
        strap.add(P, T, uv, at + [6.0, 0], W[kk])
    o, tk = c[k] + n[k] * 0.0052, unit(np.gradient(c, axis=0))[k]
    loop3 = rounded(0.047, 0.016, -0.016, 0.007, 0.007, 4)
    small(brass, *rod(o + loop3[:, :1] * b[k] + loop3[:, 1:] * tk, 0.0034, 0.0027, n[k], closed=True, sides=6), W[k])
    small(brass, *rod([o - tk * 0.016 + n[k] * 0.001, o + n[k] * 0.0052, o + tk * 0.0165 + n[k] * 0.0036], 0.0021, 0.0018, n[k], sides=5), W[k])
    # the holster, on the belt before his left hip
    P, T, at = pouch()
    a = np.stack(np.meshgrid(np.linspace(-0.018, 0.024, 5), np.linspace(-0.165, -0.004, 7)), -1).reshape(-1, 2)
    a = np.stack([a[:, 0] - np.sin(CANT) * a[:, 1], a[:, 1], np.zeros(len(a))], 1)
    h = seated(cloth, a, *HOLSTER_AT)
    case.add(*_kept(put(h, P), T, at, within=(at[T][:, :, 1] < 0).any(1)), on('holster'))
    bones['holster'] = frame(put(h, np.array([[0.0, 0.045, 0.0]]))[0], h[:3, 0], h[:3, 1], h[:3, 2])
    # the loop it hangs by, up over the belt
    c2, b2, n2 = hanger(cloth, put(h, np.array([[0.004, -0.024, 0.008]]))[0], h[:3, 0], h[:3, 2], 1.198, 0.042)
    P, T, uv, at = ribbon(c2, b2, n2, 0.042, 0.0034, 0.005, tip=True)
    case.add(P, T, uv, at, on('torso'))
    for P, T in (_stud(c2[3] + n2[3] * 0.0036, n2[3], 0.0052), _stud(put(h, np.array([[0.004 + 0.075 * np.sin(CANT), -0.075, 0.0330]]))[0], h[:3, 2], 0.0045)):
        small(brass, P, T, on('holster'))
    # the revolver's grip out of its mouth (model_revolver.py `in_holster`: its muzzle down its own y, its sights to its z): it lies as the case does, its butt to the rear
    c, s = np.cos(CANT), np.sin(CANT)
    bones['holstered'] = h @ frame(np.array([-0.0045 - 0.020 * s, 0.020, 0.0165]), [0, 0, 1], [-s, c, 0], [-c, -s, 0])
    # the loop of the oil flask, over the belt on his right, and the ring its neck goes through
    x, y = FLASK_AT
    lean = 0.10  # radians: its foot out, for its body rests on the coat and its neck hangs close
    o = np.array([x, y, 0.0])
    o[2] = 0.05 + np.nanmax(cloth.height(np.array([[x, v, 0.05] for v in (0.90, 0.94, 0.98, 1.02)]), np.tile([0, 0, 1.0], (4, 1)), 0.25)) + 0.041 - 0.12 * np.sin(lean)
    turn = frame(o, [1, 0, 0], [0, np.cos(lean), -np.sin(lean)], [0, np.sin(lean), np.cos(lean)])
    a = np.linspace(0, 2 * np.pi, 18, endpoint=False)
    P, T = rod(put(turn, np.stack([np.sin(a) * 0.0225, np.zeros(18), np.cos(a) * 0.0225], 1)), 0.0022, 0.0060, turn[:3, 1], closed=True, sides=8, flat=0.6)
    case.add(*_kept(P, T, np.tile([0.0, 0.003], (len(P), 1))), on('flask'))
    c4, b4, n4 = hanger(cloth, np.array([x, y + 0.034, 0.165]), np.array([1.0, 0, 0]), np.array([0, 0, 1.0]), 1.197, 0.023)
    foot = np.array([[x, y - 0.004, o[2] - 0.0245], [x, y + 0.010, o[2] - 0.0235]])
    c4 = spline_even(np.concatenate([foot, c4]), 0.0085)
    n4 = np.cross(unit(np.gradient(c4, axis=0)), [1.0, 0, 0])
    n4 = np.where(n4[:, 2:] < 0, -n4, n4)
    P, T, uv, at = ribbon(c4, np.cross(n4, unit(np.gradient(c4, axis=0))), n4, 0.023, 0.0030, 0.004, tip=True)
    held = ramp(1.138, 1.150, P[:, 1])[:, None]
    case.add(P, T, uv, at, on('torso')[None] * held + on('flask')[None] * (1 - held))
    bones['flask'] = frame(np.array([x, 1.147, c4[np.abs(c4[:, 1] - 1.147).argmin(), 2]]), [1, 0, 0], [0, 1, 0], [0, 0, 1])
    bones['oil'] = turn @ frame(np.array([0, 0.090, -0.020]), [1, 0, 0], [0, 1, 0], [0, 0, 1])  # (its neck is 9 cm below its own middle and its glass 2 cm before it: model_gear.py `oil_flask`)
    # the iron he hangs the lantern by: from a tab on the belt, down his side, and out
    z = PIVOT[2]
    path = spline([(0.171, 1.186, z), (0.186, 1.160, z), (0.198, 1.110, z), (0.209, 1.055, z), (0.224, 1.005, z), (0.248, 0.969, z), (0.275, 0.954, z), (0.290, 0.940, z)], 0.0125)
    broad = 0.0080 - 0.0022 * np.linspace(0, 1, len(path)) ** 1.5
    small(iron, *rod(path, broad, 0.0052, np.cross(unit(np.gradient(path, axis=0)), [0, 0, 1.0]), sides=8, flat=0.7), on('torso'))
    a = np.linspace(0, 2 * np.pi, 14, endpoint=False)
    small(iron, *rod(np.stack([np.zeros(14), np.sin(a) * 0.0135, np.cos(a) * 0.0135], 1) + [0.290, 0.926, z], 0.0030, 0.0030, [1.0, 0, 0], closed=True, sides=6, flat=0.0), on('torso'))
    c3, b3, n3 = hanger(cloth, np.array([0.182, 1.118, z]), np.array([0.0, 0, -1.0]), np.array([1.0, 0, 0]), 1.196, 0.036)
    P, T, uv, at = ribbon(c3, b3, n3, 0.036, 0.0034, 0.008, tip=True)
    case.add(P, T, uv, at, on('torso'))
    out, W = {}, {}
    for name, piece, boost in (('strap', strap, 1.15), ('satchel', bag, 1.15), ('holster', case, 1.2), ('brass', brass, 1.0), ('iron', iron, 0.8)):
        out[name], W[name] = piece.done(boost)
    return out, W, bones


def _stud(o, n, r, sides=10):
    """A round-headed stud on a surface."""
    x = unit(np.cross(n, [0.31, 0.9, 0.2]))
    y = np.cross(n, x)
    a = np.arange(sides) / sides * 2 * np.pi
    ring = lambda k, h: o + (np.cos(a)[:, None] * x + np.sin(a)[:, None] * y) * r * k + n * h
    P = np.concatenate([ring(1, -0.002), ring(1, 0.0008), ring(0.72, 0.0024), (o + n * 0.0031)[None]])
    T = []
    for j in (0, 1):
        for i in range(sides):
            p, q = j * sides + i, j * sides + (i + 1) % sides
            T += [(p, q, q + sides), (p, q + sides, p + sides)]
    T += [(2 * sides + i, 2 * sides + (i + 1) % sides, 3 * sides) for i in range(sides)]
    return P, np.array(T)


def _flat(P, T):
    """A small thing of metal, its page cut by its own turns: (points, triangles, page corners, edge)."""
    import mesh_ops as mo
    P, T, cuv = mo.unwrap(P, T, angle=66.0)
    return P, T, cuv, np.tile([0.0, 0.05], (len(P), 1))


def _kept(P, T, at, within=None):
    """The same for a thing whose points know their edge already. `within`: which triangles are its inside, laid on the page apart from the rest (else the two sides of one wall may
    fall on one another there)."""
    import mesh_ops as mo
    out, n = [], 0
    for i, of in enumerate([np.ones(len(T), bool)] if within is None else [~within, within]):
        used, t = np.unique(T[of], return_inverse=True)
        q, t, cuv = mo.unwrap(P[used], t.reshape(-1, 3), angle=66.0)
        out.append((q, t + n, cuv + [3.0 * i, 0], at[used][cKDTree(P[used]).query(q)[1]]))
        n += len(q)
    return tuple(np.concatenate(v) for v in zip(*out))
