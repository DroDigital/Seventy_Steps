"""Forms the weapons need and kit.py's hulls and lathes do not give (2026-12-09): a flat outline that is not convex (an axe's bearded bit, a razor's blade)
extruded across x with its own thickness at each point; a tube swept along a path (a knuckle-bow, a quillon, a razor's scale); a ribbon (a cutlass's shell);
and the cross-sections of blades: a diamond for a sword with two edges, a wedge with a spine for one. Game axes as kit.py's: a weapon's line is y, its edge +z.
2026-12-23: a smooth curve through a few points (`curve`), so what is turned or swept is round however few points it is written with; a solid turned with lobes round it
(`gadrooned`); an outline with its edges broken (`pillow`).
"""
import numpy as np
from kit import Shape, lathe, loft, outward


# ---- curves ------------------------------------------------------------------------------------------------------------------------------------------

def curve(points, k=4):
    """A smooth curve through points of any size, `k` steps to a stretch (centripetal Catmull-Rom, so it neither loops nor overshoots much between points unevenly set)."""
    p = np.asarray(points, float)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for i in range(1, len(p) - 2):
        a, b, c, d = p[i - 1:i + 3]
        t = np.cumsum([0, *(max(np.linalg.norm(v), 1e-9) ** 0.5 for v in (b - a, c - b, d - c))])
        for u in np.linspace(t[1], t[2], k, endpoint=False):
            at = lambda v, w, s, e: v + (w - v) * (u - s) / (e - s)
            a1, a2, a3 = at(a, b, t[0], t[1]), at(b, c, t[1], t[2]), at(c, d, t[2], t[3])
            out.append(at(at(a1, a2, t[0], t[2]), at(a2, a3, t[1], t[3]), t[1], t[2]))
    return np.array([*out, p[-2]])


def turned(profile, c, g=0.0, n=20, k=3, cz=0.0):
    """A lathe's work through a smooth curve: `profile` (y, radius) from the bottom up, its gloss `g`."""
    q = curve(profile, k)
    return lathe([(y, max(r, 0.0)) for y, r in q], c, n=n, cz=cz).glossy(g)


def gadrooned(profile, c, lobes, deep, g=0.0, n=44, k=3, cz=0.0):
    """The same with lobes beaten up round it: `profile` (y, radius, how much of the lobes there are there)."""
    a = 2 * np.pi * np.arange(n) / n
    cut = 1 - np.abs(np.cos(lobes * a / 2))
    rings = [np.column_stack([(max(r, 0) - deep * w * cut) * np.cos(a), np.full(n, y), cz + (max(r, 0) - deep * w * cut) * np.sin(a)]) for y, r, w in curve(profile, k)]
    return outward(loft(rings, c)).glossy(g)


# ---- outlines extruded ------------------------------------------------------------------------------------------------------------------------------

def _area(p):
    return 0.5 * np.sum(p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1])


def ear_clip(p):
    """Triangles (index triples) of a simple polygon given as (n, 2) points, in either order."""
    p = np.asarray(p, float)
    idx = list(range(len(p)))
    if _area(p) < 0:
        idx.reverse()
    cross = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    out, guard = [], 0
    while len(idx) > 3 and guard < 10000:
        guard += 1
        for k in range(len(idx)):
            i0, i1, i2 = idx[k - 1], idx[k], idx[(k + 1) % len(idx)]
            a, b, c = p[i0], p[i1], p[i2]
            if cross(a, b, c) <= 1e-12:
                continue
            if any(cross(a, b, p[j]) >= 0 and cross(b, c, p[j]) >= 0 and cross(c, a, p[j]) >= 0 for j in idx if j not in (i0, i1, i2)):
                continue
            out.append((i0, i1, i2))
            idx.pop(k)
            break
        else:
            raise ValueError('ear_clip: no ear (the outline crosses itself)')
    out.append(tuple(idx))
    return out


def extrude(outline, half, c, cols=None, x=0.0):
    """A flat outline in the (y, z) plane, `outline` as [(y, z), ...] round its edge, given a half-thickness across x at each point (`half`: a number, a list,
    or a function of (y, z)), so a blade is thick at its spine and fine at its edge. `cols`: a colour for each point, the faces taking their first point's."""
    p = np.asarray(outline, float)
    n = len(p)
    h = np.array([half(*q) for q in p]) if callable(half) else np.broadcast_to(np.asarray(half, float), (n,)).copy()
    pc = [np.asarray(c, float)] * n if cols is None else [np.asarray(k, float) for k in cols]
    if _area(p) < 0:  # counter-clockwise in (y, z), so each side's outward normal is its edge turned clockwise and the +x cap faces +x
        p, h, pc = p[::-1], h[::-1], pc[::-1]
    v = np.vstack([np.column_stack([x + h, p[:, 0], p[:, 1]]), np.column_stack([x - h, p[:, 0], p[:, 1]])])
    f, col = [], []
    for a, b, d in ear_clip(p):
        f += [(a, b, d), (n + a, n + d, n + b)]
        col += [pc[a], pc[a]]
    for i in range(n):
        j = (i + 1) % n
        f += [(i, n + i, j), (j, n + i, n + j)]
        col += [pc[i], pc[i]]
    return outward(Shape(v, f, col))


def grained(shape, n, tones=(0.72, 0.84, 0.93, 1.0, 1.08), run=5, seed=3):
    """The grain of a sawn and shaved stick on a lofted shape of `n` sides: each side its own streaks, `run` rings to a streak or so."""
    rng = np.random.default_rng(seed)
    rows = (len(shape.f) - 2 * n) // (2 * n)
    k = np.ones(len(shape.f))
    for i in range(n):
        at, tone = 0, rng.integers(len(tones))
        while at < rows:
            to = min(rows, at + int(rng.integers(max(1, run // 2), run * 2)))
            for r in range(at, to):
                k[2 * (r * n + i):2 * (r * n + i) + 2] = tones[tone]
            tone = int(np.clip(tone + rng.integers(-2, 3), 0, len(tones) - 1))
            at = to
    shape.c = shape.c * k[:, None]
    return shape


def pillow(outline, half, inset, c, g=0.0, x=0.0):
    """An outline in the (y, z) plane as thick as `half` either side, its edges broken all round: the faces drawn in by `inset`, the flank between them upright."""
    p = np.asarray(outline, float)
    if _area(p) < 0:
        p = p[::-1]
    along = np.roll(p, -1, 0) - p
    along /= np.linalg.norm(along, axis=1, keepdims=True)
    out = np.column_stack([along[:, 1], -along[:, 0]])  # each side's own way out
    miter = out + np.roll(out, 1, 0)
    miter /= np.maximum((miter * miter).sum(1, keepdims=True) / 2, 0.5)
    small = p - miter * inset
    n = len(p)
    layers = [(small, half), (p, half - inset), (p, inset - half), (small, -half)]
    v = np.vstack([np.column_stack([np.full(n, x + h), q]) for q, h in layers])
    f = []
    for a, b, d in ear_clip(small):
        f += [(a, b, d), (3 * n + a, 3 * n + d, 3 * n + b)]
    for r in range(3):
        for i in range(n):
            j = (i + 1) % n
            f += [(r * n + i, (r + 1) * n + i, r * n + j), (r * n + j, (r + 1) * n + i, (r + 1) * n + j)]
    return outward(Shape(v, f, np.tile(np.asarray(c, float), (len(f), 1)))).glossy(g)


# ---- sweeps -----------------------------------------------------------------------------------------------------------------------------------------

def _frames(path):
    """A tangent and two normals at each point of a path, carried along it without twisting (parallel transport)."""
    path = np.asarray(path, float)
    tan = np.gradient(path, axis=0)
    tan /= np.maximum(np.linalg.norm(tan, axis=1, keepdims=True), 1e-12)
    seed = np.array([1.0, 0, 0]) if abs(tan[0][0]) < 0.9 else np.array([0, 0, 1.0])
    nrm = [np.cross(tan[0], seed)]
    nrm[0] /= np.linalg.norm(nrm[0])
    for i in range(1, len(path)):
        m = nrm[-1] - tan[i] * np.dot(nrm[-1], tan[i])
        nrm.append(m / max(np.linalg.norm(m), 1e-12))
    nrm = np.array(nrm)
    return tan, nrm, np.cross(tan, nrm)


def sweep(path, section, c, caps=(True, True), cols=None):
    """A section swept along a path: `section(i)` gives the section at point i as [(a, b), ...] in the path's two normals, the same count and order each time."""
    path = np.asarray(path, float)
    _, nrm, bin_ = _frames(path)
    rings = [np.array([path[i] + a * nrm[i] + b * bin_[i] for a, b in section(i)]) for i in range(len(path))]
    return outward(loft(rings, c, caps=caps, cols=cols))


def tube(path, r, c, n=6, caps=(True, True)):
    """A round bar of radius `r` (a number, or one for each point) along a path."""
    rs = np.broadcast_to(np.asarray(r, float), (len(path),))
    return sweep(path, lambda i: [(rs[i] * np.cos(2 * np.pi * k / n), rs[i] * np.sin(2 * np.pi * k / n)) for k in range(n)], c, caps)


def arc(centre, radius, a0, a1, n, plane='yz'):
    """Points on a circle about `centre`: in the (y, z) plane angle 0 is +z and 90 degrees +y; in the (x, z) plane 0 is +z and 90 degrees +x."""
    a = np.radians(np.linspace(a0, a1, n))
    cx, cy, cz = centre
    if plane == 'yz':
        return np.column_stack([np.full(n, cx), cy + radius * np.sin(a), cz + radius * np.cos(a)])
    return np.column_stack([cx + radius * np.sin(a), np.full(n, cy), cz + radius * np.cos(a)])


# ---- blade sections ---------------------------------------------------------------------------------------------------------------------------------

def diamond(y, hw, hd, cz, rib=0.0):
    """A two-edged blade's section at y: its edges at cz +- hd, its flat faces meeting at a ridge hw thick (a `rib` > 0 flattens the ridge into a narrow
    face of that half-width, as a ricasso's)."""
    if rib > 0:
        return np.array([[hw, y, cz - rib], [hw, y, cz + rib], [0, y, cz + hd], [-hw, y, cz + rib], [-hw, y, cz - rib], [0, y, cz - hd]])
    return np.array([[hw, y, cz], [0, y, cz + hd], [-hw, y, cz], [0, y, cz - hd]])


def wedge_section(y, back, edge, spine, cz=0.0):
    """A one-edged blade's section at y: a spine `spine` thick (half) at z = cz + back, falling to its edge at z = cz + edge (forward of the back)."""
    mid = back + (edge - back) * 0.35
    return np.array([[spine, y, cz + back], [spine * 0.8, y, cz + mid], [0, y, cz + edge], [-spine * 0.8, y, cz + mid], [-spine, y, cz + back]])


def fullered_section(y, back, edge, spine, cz=0.0, groove=1.0):
    """The same with a groove run down each side under the spine, `groove` of its depth."""
    w = edge - back
    half = lambda k: spine * (1 - 0.9 * max(0.0, k - 0.12))  # the plain wedge
    side = [(0.0, spine * 0.72), (0.05, spine), (0.14, half(0.14)), (0.20, half(0.20) - groove * spine * 0.42), (0.28, half(0.28) - groove * spine * 0.42), (0.34, half(0.34)), (0.80, half(0.80)), (1.0, 0.0)]
    right = [[h, y, cz + back + k * w] for k, h in side]
    return np.array(right + [[-x, y_, z] for x, y_, z in reversed(right[:-1])])


def blade(sections, c, tip=None, cols=None):
    """A blade lofted through sections from the hilt down; `tip`: the point (x, y, z) its last section closes to."""
    rings = [np.asarray(s, float) for s in sections]
    if tip is not None:
        rings.append(np.tile(np.asarray(tip, float), (len(rings[0]), 1)))
    return outward(loft(rings, c, caps=(True, tip is None), cols=cols))
