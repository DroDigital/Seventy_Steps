"""Forms the weapons need and kit.py's hulls and lathes do not give (2026-12-09): a flat outline that is not convex (an axe's bearded bit, a razor's blade)
extruded across x with its own thickness at each point; a tube swept along a path (a knuckle-bow, a quillon, a razor's scale); a ribbon (a cutlass's shell);
and the cross-sections of blades: a diamond for a sword with two edges, a wedge with a spine for one. Game axes as kit.py's: a weapon's line is y, its edge +z.
"""
import numpy as np
from kit import Shape, loft, outward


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


def blade(sections, c, tip=None, cols=None):
    """A blade lofted through sections from the hilt down; `tip`: the point (x, y, z) its last section closes to."""
    rings = [np.asarray(s, float) for s in sections]
    if tip is not None:
        rings.append(np.tile(np.asarray(tip, float), (len(rings[0]), 1)))
    return outward(loft(rings, c, caps=(True, tip is None), cols=cols))
