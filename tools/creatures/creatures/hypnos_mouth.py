"""
Hypnos's mouth cut open (docs/creature_models/hypnos.md): the head Tripo made has its lips closed in one skin ("curved, smiling lips"),
and the tale has them part once, "as if for a scream too frightful to be uttered". So the finished mesh is cut along the line between the
lips, from corner to corner, and a dark pocket sewn in behind it: the upper lip and the roof ride the head, the lower lip and the floor
the jaw. Shut, the two lips lie a hair apart on the one line and the pocket is folded flat in the head; as the jaw falls, it opens.

    parted(P, T)      the mesh with the mouth cut and its pocket sewn in
    inside(points)    how much each point is of the mouth's inside, for the paint
"""

from __future__ import annotations

import numpy as np

import hypnos_body as made

LINE = 0.2905  # the line between the lips, a height of the head as Tripo made it (measured: the crease holds it from corner to corner)
CORNER = 0.099  # the mouth's corners, across from the middle, in the same units
DEEP = 0.030  # how far back the pocket goes, metres
HALF = 0.0028  # its roof and its floor, shut, this far from the line
APART = 0.00022  # the lips, shut, this far from it


def line():
    """The line between the lips in the world: its height and how far across its corners stand."""
    return float(made.unit(LINE)), CORNER * made.SIZE


def lip(x):
    """How far ahead the lips' crease stands at `x` (measured on the head as Tripo made it)."""
    u = np.abs(np.asarray(x, float)) / made.SIZE
    z = np.interp(u, [0.0, 0.02, 0.04, 0.06, 0.075, 0.09, 0.1, 0.11, 0.12], [0.388, 0.387, 0.377, 0.367, 0.358, 0.336, 0.327, 0.322, 0.32])
    return z * made.SIZE + made.AHEAD


def _split(P, T, y, corner, ahead):
    """The triangles that cross the line cut along it: points (with the new ones), triangles, and which points lie on the line."""
    P = P.copy()
    front = P[:, 2] > ahead
    snap = front & (np.abs(P[:, 1] - y) < 0.0011) & (np.abs(P[:, 0]) < corner)
    P[snap, 1] = y
    pts, new, tris = list(P), {}, []
    on = set(np.nonzero(snap)[0].tolist())

    def crossing(a, b):
        if a in on or b in on or not (front[a] and front[b]) or (P[a, 1] - y) * (P[b, 1] - y) >= 0.0:
            return None
        k = (min(a, b), max(a, b))
        if k in new:
            return new[k]
        t = (y - P[k[0], 1]) / (P[k[1], 1] - P[k[0], 1])
        p = P[k[0]] + (P[k[1]] - P[k[0]]) * t
        if abs(p[0]) >= corner:
            return None
        pts.append(p)
        new[k] = len(pts) - 1
        return new[k]
    for a, b, c in np.asarray(T, int):
        ab, bc, ca = crossing(a, b), crossing(b, c), crossing(c, a)
        cuts = [v is not None for v in (ab, bc, ca)]
        if sum(cuts) == 0:
            tris.append((a, b, c))
        elif sum(cuts) == 1:
            i = cuts.index(True)
            u, v, w, m = [(a, b, c, ab), (b, c, a, bc), (c, a, b, ca)][i]
            tris += [(u, m, w), (m, v, w)]
        else:
            i = cuts.index(False)  # (the corner across from the uncut edge stands alone)
            u, v, w, uv, uw = [(c, a, b, ca, bc), (a, b, c, ab, ca), (b, c, a, bc, ab)][i]
            tris += [(u, uv, uw), (uv, v, w), (uv, w, uw)]
    return np.array(pts), np.array(tris), sorted(on | set(new.values()))


def parted(P, T, y=None, corner=None, lip=lip, deep=DEEP, half=HALF, apart=APART):
    """The head's mesh with the lips cut apart along their line and the pocket sewn in behind them: Hypnos's, or another's by the line of
    its own lips (the Great One's: great_ones_mouth.py)."""
    if y is None:
        y, corner = line()
    pts, tris, on = _split(P, T, y, corner, lip(0.0) - 0.05)
    path = np.array(on)[np.argsort(pts[on, 0])]
    keep = [path[0]]
    for k in path[1:]:  # (one point where two lie all but together)
        if pts[k, 0] - pts[keep[-1], 0] > 0.0004:
            keep.append(k)
        else:
            tris[tris == k] = keep[-1]
    path = np.array(keep)
    tris = tris[(tris[:, 0] != tris[:, 1]) & (tris[:, 1] != tris[:, 2]) & (tris[:, 0] != tris[:, 2])]
    mid = path[1:-1]
    pts = list(pts)
    low = {}
    for k in mid:  # the lower lip's own copy of each point of the line; the upper keeps the first
        low[k] = len(pts)
        pts.append(pts[k] - [0.0, apart, 0.0])
        pts[k] = pts[k] + [0.0, apart, 0.0]
    pts = np.array(pts)
    centre = pts[tris].mean(1)[:, 1]
    for t in np.nonzero(np.isin(tris, mid).any(1))[0]:
        if centre[t] < y:
            tris[t] = [low.get(v, v) for v in tris[t]]
    n = len(path)
    x = pts[path, 0]
    back = lip(0.0) - deep
    roof = np.stack([x * 0.82, np.full(n, y + half), np.minimum(pts[path, 2] - 0.006, back + 0.006 * np.abs(np.linspace(-1, 1, n)))], 1)
    floor = roof * [1.0, 0.0, 1.0] + [0.0, y - half, 0.0]
    r0 = len(pts)
    f0 = r0 + n
    pts = np.concatenate([pts, roof, floor])
    more = []
    for i in range(n - 1):
        u0, u1 = path[i], path[i + 1]
        l0, l1 = low.get(u0, u0), low.get(u1, u1)
        r_0, r_1, f_0, f_1 = r0 + i, r0 + i + 1, f0 + i, f0 + i + 1
        more += [(u0, u1, r_1), (u0, r_1, r_0)]  # the roof, facing down
        more += [(r_0, r_1, f_1), (r_0, f_1, f_0)]  # the back, facing out
        more += [(f_0, f_1, l1), (f_0, l1, l0)]  # the floor, facing up
    more = np.array(more)
    more = more[(more[:, 0] != more[:, 1]) & (more[:, 1] != more[:, 2]) & (more[:, 0] != more[:, 2])]
    return pts, _facing(pts, np.concatenate([tris, more]), len(tris), y)


def _facing(P, T, first, y):
    """The pocket's triangles (from `first` on) turned to face into it: its roof down, its floor up, its back ahead."""
    n = np.cross(P[T[first:, 1]] - P[T[first:, 0]], P[T[first:, 2]] - P[T[first:, 0]])
    c = P[T[first:]].mean(1)
    back = np.abs(n[:, 2]) > np.abs(n[:, 1]) * 4.0
    want = np.where(back, n[:, 2] > 0.0, np.where(c[:, 1] > y, n[:, 1] < 0.0, n[:, 1] > 0.0))
    out = T.copy()
    flip = np.nonzero(~want)[0] + first
    out[flip] = out[flip][:, ::-1]
    return out


def inside(points):
    """How much each point is of the mouth's inside: behind the lips' crease, near their line (0 on the lips, 1 in the pocket)."""
    p = np.asarray(points, float)
    y, corner = line()
    deep = lip(p[..., 0]) - p[..., 2]
    return (made.smooth(0.0012, 0.0045, deep) * (np.abs(p[..., 1] - y) < HALF + 0.002) * (np.abs(p[..., 0]) < corner)
            * (p[..., 2] > lip(0.0) - DEEP - 0.012))
