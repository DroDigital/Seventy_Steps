"""
The gug's paw made ready to work (docs/creature_models/gug.md, Phase 16b): the forearm part as Tripo AI made it (gug_body.py `arm`) is a
right hand with a good palm and five fingers, but its four fingers stand close together, its talons curl over the back of the hand and two
more grew out of its back by mistake. Here the two stray ones are cut away, each finger is turned a little about its knuckle so that the
paw is spread ("fully two feet and a half across") and its own talon is taken off; the middle finger's talon, the best of them, is
measured (its line and its girth), turned half round so that it hooks toward the palm, bent a little further and set into the end of
every finger as a small shell of its own (`talons`: they stay sharp whatever the body's triangles come to). All in the part's own frame:
fingers down -y, the palm +z, the thumb -x, metres as grown; gug_body.py lays it in its four places.
"""

from __future__ import annotations

import numpy as np

import gug_body as gb
import region_skin as rs
import tripo_field

FINE = 0.011  # the part's own grid, metres
WEB = 0.025  # how softly a finger runs into the palm
TOP = 0.655  # a long finger's piece begins under the palm's fur here
FINGERS = {  # its column across the hand, its knuckle, how far it is spread toward +x (degrees), where its talon is set, that talon's length
    'index': {'x': (-0.215, -0.03), 'knuckle': (-0.11, 0.60, 0.00), 'spread': -11.0, 'end': (-0.112, 0.300, 0.075), 'talon': 0.22},
    'middle': {'x': (-0.03, 0.118), 'knuckle': (0.05, 0.60, 0.02), 'spread': -1.0, 'end': (0.052, 0.228, 0.112), 'talon': 0.26},
    'ring': {'x': (0.118, 0.255), 'knuckle': (0.185, 0.60, 0.01), 'spread': 8.0, 'end': (0.186, 0.352, 0.080), 'talon': 0.23},
    'little': {'x': (0.255, 0.45), 'knuckle': (0.31, 0.74, 0.03), 'spread': 15.0, 'end': (0.316, 0.580, 0.065), 'talon': 0.18},
}
THUMB = {'root': (-0.21, 0.86, 0.06), 'knuckle': (-0.29, 0.78, 0.12), 'end': (-0.328, 0.705, 0.150), 'way': (-0.10, -0.93, 0.34), 'talon': 0.20}
WRIST = (0.0, 0.89, -0.02)
HOOK = 14.0  # how much further each talon is bent toward the palm along its length, degrees
SPURS = (  # the two talons grown out of the hand's back: what is cut away, as (column x, below y, behind z)
    ((-0.03, 0.118), 0.33, 0.016), ((0.255, 0.45), 0.66, -0.03))
SHAPE = 'v2'


def _turn(deg):
    """A turn about the palm's own way that carries a finger's end toward +x."""
    a = np.radians(deg)
    return np.array([[np.cos(a), -np.sin(a), 0.0], [np.sin(a), np.cos(a), 0.0], [0.0, 0.0, 1.0]])


def spread(finger, p):
    """Points of a finger as made, where the spread paw has them."""
    f = FINGERS[finger]
    k = np.asarray(f['knuckle'])
    return k + (np.asarray(p, float) - k) @ _turn(f['spread']).T


def gather(finger, p):
    """The spread paw's points where the finger as made has them."""
    f = FINGERS[finger]
    k = np.asarray(f['knuckle'])
    return k + (np.asarray(p, float) - k) @ _turn(f['spread'])


def line(finger):
    """A finger's line in the spread paw: its knuckle, its middle joint, its end."""
    if finger == 'thumb':
        return [np.asarray(THUMB[k], float) for k in ('root', 'knuckle', 'end')]
    f = FINGERS[finger]
    k, e = np.asarray(f['knuckle'], float), np.asarray(f['end'], float)
    bow = np.array([0.0, 0.0, 0.012])
    return [k, spread(finger, 0.5 * (k + e) + bow), spread(finger, e)]


def finger_of(p):
    """Which finger each point of the spread paw is nearest (0 none: the palm, the wrist, the thumb; 1.. as FINGERS), its share 0..1."""
    p = np.asarray(p, float)
    d = np.full((len(p), len(FINGERS)), 9.0)
    for i, name in enumerate(FINGERS):
        a, b, c = line(name)
        c = c + (c - b)  # (its talon too)
        d[:, i] = np.minimum(rs.segment(p, a, b), rs.segment(p, b, c))
    near = d.argmin(1)
    top = np.array([FINGERS[n]['knuckle'][1] for n in FINGERS])[near]
    share = rs.smooth(top + 0.03, top - 0.05, p[:, 1]) * (p[:, 0] > -0.24)
    return np.where(share > 0, near + 1, 0), share


def as_made(p):
    """Points of the spread, stout paw where the part as Tripo made it has them (to read its colours)."""
    out = np.asarray(p, float).copy()
    which, share = finger_of(out)
    for i, name in enumerate(FINGERS):
        on = which == i + 1
        if on.any():
            out[on] += (gather(name, out[on]) - out[on]) * share[on][:, None]
    return slim(out)


GIRTH = 0.38  # how much stouter the forearm is made at its elbow, where it leaves the great arm


def _girth(y):
    return 1.0 + GIRTH * rs.smooth(0.52 * gb.ARM, 0.84 * gb.ARM, y)


def stout(p):
    out = np.asarray(p, float).copy()
    k = _girth(out[:, 1])
    out[:, 0] *= k
    out[:, 2] *= k
    return out


def slim(p):
    """`stout` undone."""
    out = np.asarray(p, float).copy()
    k = _girth(out[:, 1])
    out[:, 0] /= k
    out[:, 2] /= k
    return out


def signed(Q, N, g, far):
    """The signed distance to a closed shell (Q its points, N their normals), no farther than `far`, told by the neighbours within it."""
    from scipy.spatial import cKDTree
    tree = cKDTree(Q)
    out = np.full(len(g), far, np.float32)
    for a in range(0, len(g), 400000):
        q = g[a:a + 400000]
        d, i = tree.query(q, k=4, distance_upper_bound=far, workers=2)
        near = np.isfinite(d)
        on = near[:, 0]
        i = np.where(near, i, 0)[on]
        side = (np.einsum('nkd,nkd->nk', q[on][:, None, :] - Q[i], N[i]) * near[on]).sum(1)
        out[a:a + 400000][on] = np.sign(side) * d[on, 0]
    return out


def _box(x0, x1, p):
    return np.maximum(x0 - p[:, 0], p[:, 0] - x1)


def shell(near, smin, smax):
    """The part remade: points, normals. `near(name, make)` keeps the slow steps (gug_field.py)."""
    from scipy.ndimage import map_coordinates
    import sdf
    from mesh_ops import normals

    def made():
        P, T = gb.body('arm').welded()
        Q, _, N = tripo_field.closed(stout(P), T, FINE)
        return Q, N
    Q, N = near('closed', made)
    lo = Q.min(0) - 0.12
    n = tuple(np.ceil((Q.max(0) + 0.12 - lo) / FINE).astype(int) + 1)
    g = tripo_field.grid(lo, n, FINE)
    F = signed(Q, N, g, 0.10)
    F = filled(F.reshape(n), 0.10)

    def at(p):
        return map_coordinates(F, ((p - lo) / FINE).T, order=1, mode='nearest')
    # the palm, the thumb and the forearm: what is left above the fingers' knuckles
    f = at(g)
    ends = np.where(g[:, 0] > 0.255, 0.70, 0.585) - g[:, 1]
    f = np.where(g[:, 0] > -0.215, smax(f, ends, 0.02), f)
    c, way = np.asarray(THUMB['end']), gb.unit((0.12, 1.0, -0.25))
    f = np.where((g[:, 0] < -0.25) & (g[:, 1] < 0.85), smax(f, -((g - c) @ way) - 0.01, 0.03), f)
    f = _unspurred(f, g)
    for name, w in FINGERS.items():
        p = gather(name, g)
        d = at(p)
        d = np.maximum(d, _box(*w['x'], p))
        d = smax(d, p[:, 1] - (0.80 if name == 'little' else TOP), 0.03)
        d = smax(d, w['end'][1] - 0.012 - p[:, 1], 0.035)
        d = _unspurred(d, p)
        f = smin(f, d, WEB)
    pts, quads = sdf.surface_nets(f.reshape(n).astype(np.float32), lo, FINE)
    pts, quads = tripo_field.largest(pts, quads)
    tris = np.concatenate([quads[:, [0, 1, 2]], quads[:, [0, 2, 3]]])
    return pts, normals(pts, tris)


def _unspurred(f, p):
    for (x0, x1), y, z in SPURS:
        inside = np.maximum(np.maximum(p[:, 2] - z, p[:, 1] - y), _box(x0, x1, p))
        f = np.maximum(f, -inside)
    return f


def filled(F, far):
    """The far cells of a field measured only near its shell: those shut in are inside."""
    from scipy.ndimage import label
    away = F >= far * 0.999
    marks, _ = label(away)
    out = marks[0, 0, 0]
    F = F.copy()
    F[away & (marks != out)] = -far
    return F


def horn(points, root, way, length, rings=(0.0, 0.5), sides=3, stoutness=1.18):
    """A talon's or a fang's own line and girth, measured on Tripo's: [(place along 0..1, its middle's offset from the root's line (3,),
    its radius)] and the tip's offset, all for a length of 1."""
    way = gb.unit(way)
    r = np.asarray(points, float) - np.asarray(root, float)
    along = (r @ way) / length
    out = []
    for t in rings:
        m = np.abs(along - max(t, 0.06)) < 0.06
        mid = r[m].mean(0)
        mid = mid - (mid @ way) * way
        off = r[m] - mid
        rad = np.linalg.norm(off - np.outer(off @ way, way), axis=1).mean()
        out.append((t, mid / length, stoutness * rad / length))
    tip = r[along > 0.95].mean(0)
    return out, (tip - (tip @ way) * way) / length


_TALON = {}


def talon_line():
    """The middle finger's talon measured once: (rings, tip's offset toward the palm)."""
    if not _TALON:
        P = gb.body('arm').P
        on = (P[:, 0] > -0.005) & (P[:, 0] < 0.112) & (P[:, 1] < 0.215) & (P[:, 2] > 0.04)
        rings, tip = horn(P[on], (0.056, 0.212, 0.120), (0.0, -1.0, 0.0), 0.212)
        _TALON['rings'] = [(t, float(r)) for t, _, r in rings]
        _TALON['middles'] = [float(-m[2]) for _, m, _ in rings]  # (turned half round: what curled over the hand's back curls to the palm)
        _TALON['tip'] = float(-tip[2])
    return _TALON


def talon(end, way, palm, length, sides=3):
    """One talon as a shell of 9 triangles: from `end` along `way`, hooking toward `palm`: points, tris."""
    t = talon_line()
    way = gb.unit(way)
    palm = np.asarray(palm, float)
    palm = gb.unit(palm - (palm @ way) * way)
    side = np.cross(way, palm)

    def bent(u, off):
        """The line's own place at `u`, bent by HOOK over its length."""
        a = np.radians(HOOK) * u
        s = u if a < 1e-6 else np.sin(a) / np.radians(HOOK)
        c = 0.0 if a < 1e-6 else (1.0 - np.cos(a)) / np.radians(HOOK)
        ahead = np.cos(a) * way + np.sin(a) * palm
        out = -np.sin(a) * way + np.cos(a) * palm
        return s * way + c * palm + off * out, ahead, out
    pts = []
    for (u, r), off in zip(t['rings'], t['middles']):
        mid, ahead, out = bent(u, off - t['middles'][0])
        for k in range(sides):
            a = 2 * np.pi * (k + 0.5) / sides  # (an edge along the outer curve's middle)
            pts.append(mid + r * (np.cos(a) * -out + np.sin(a) * side))
    pts.append(bent(1.0, t['tip'] - t['middles'][0])[0])
    pts = np.asarray(end, float) + length * np.array(pts)
    tris = []
    rows = len(t['rings'])
    for j in range(rows - 1):
        for k in range(sides):
            a, b = j * sides + k, j * sides + (k + 1) % sides
            tris += [(a, b, b + sides), (a, b + sides, a + sides)]
    last = (rows - 1) * sides
    tris += [(last + k, last + (k + 1) % sides, rows * sides) for k in range(sides)]
    tris = np.array(tris)
    # wound outward whichever way the frame turned
    m = pts.mean(0)
    n = np.cross(pts[tris[:, 1]] - pts[tris[:, 0]], pts[tris[:, 2]] - pts[tris[:, 0]])
    if (np.einsum('ij,ij->i', n, pts[tris].mean(1) - m) > 0).mean() < 0.5:
        tris = tris[:, ::-1]
    return pts, tris


def talons():
    """The five talons in the part's own frame: [(finger, points, tris)]."""
    out = []
    for name, f in FINGERS.items():
        way = _turn(f['spread']) @ gb.unit((0.0, -0.95, 0.32))
        end = spread(name, f['end']) - 0.030 * way
        out.append((name, *talon(end, way, (0.0, 0.0, 1.0), f['talon'] + 0.030)))
    way = gb.unit(THUMB['way'])
    out.append(('thumb', *talon(np.asarray(THUMB['end']) - 0.030 * way, way, (0.55, 0.0, 0.83), THUMB['talon'] + 0.030)))
    return out
