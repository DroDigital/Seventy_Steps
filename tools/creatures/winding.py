"""
The winding number of a skin about many points, quickly (2026-12-22, Phase 16c): how the self-hit pass (selfhit.py) tells what is inside
a skin, which on a body in close-fitting clothes was nearly all of its time, each point summing every face's solid angle. Here the faces
lie in small knots (`Knots`: faces that are neighbours at rest, and that every bone's points are measured against alike). A knot AWAY of
its own radii off is one sum, its area as a vector and the first change of it across the knot (Barill et al. 2018); a nearer one is
summed face by face, as before. What that comes to is off by a hundredth or so, and only which side of a half it falls is asked: a point
within DOUBT of a half is summed again whole (`whole`), so the answer is the one the whole sum gives. The same knots say which faces
may lie near a point (`near`).
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

AWAY = 3.0  # how many of its radii off a knot is taken as one
KNOT = 10  # faces in a knot, at most
DOUBT = 0.1  # how near a half the quick sum may fall before the whole one is asked (it is off by 0.02 at most, measured on 16c's bodies)
POINTS, PAIRS = 128, 120_000  # how much is held at a time: neither changes what is measured


def whole(p, tri):
    """The winding number of a skin about each point: 1 inside it where it is closed, 0 outside (each face's solid angle summed)."""
    out = np.zeros(len(p))
    for lo in range(0, len(p), 64):
        a, b, c = (tri[None, :, k] - p[lo:lo + 64, None] for k in range(3))
        la, lb, lc = (np.linalg.norm(x, axis=2) for x in (a, b, c))
        det = np.einsum('pfi,pfi->pf', a, np.cross(b, c))
        den = la * lb * lc + np.einsum('pfi,pfi->pf', a, b) * lc + np.einsum('pfi,pfi->pf', a, c) * lb + np.einsum('pfi,pfi->pf', b, c) * la
        out[lo:lo + 64] = (2 * np.arctan2(det, den)).sum(1) / (4 * np.pi)
    return out


def _spread(starts, counts):
    """The runs [start, start + count) one after another, and which run each number is of."""
    run = np.repeat(np.arange(len(counts)), counts)
    first = np.cumsum(counts) - counts
    return np.arange(len(run)) - first[run] + starts[run], run


def _halves(p, tri, i, f):
    """Half the solid angle of face f[k] about point i[k], one by one."""
    out = np.empty(len(i))
    for lo in range(0, len(i), PAIRS):
        at, face = p[i[lo:lo + PAIRS]].T, tri[f[lo:lo + PAIRS]]
        ax, ay, az = face[:, 0, 0] - at[0], face[:, 0, 1] - at[1], face[:, 0, 2] - at[2]
        bx, by, bz = face[:, 1, 0] - at[0], face[:, 1, 1] - at[1], face[:, 1, 2] - at[2]
        cx, cy, cz = face[:, 2, 0] - at[0], face[:, 2, 1] - at[1], face[:, 2, 2] - at[2]
        la, lb, lc = np.sqrt(ax * ax + ay * ay + az * az), np.sqrt(bx * bx + by * by + bz * bz), np.sqrt(cx * cx + cy * cy + cz * cz)
        det = ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx)
        den = la * lb * lc + (ax * bx + ay * by + az * bz) * lc + (ax * cx + ay * cy + az * cz) * lb + (bx * cx + by * cy + bz * cz) * la
        out[lo:lo + PAIRS] = np.arctan2(det, den)
    return out


class Knots:
    """A body's faces in knots: `far` (bones, faces) says which faces each bone's points are measured against, `rims` the edges of what
    was cut away from them (selfhit._rims), closed by a fan from each rim's middle."""

    def __init__(self, tris, rest, far, rims):
        self.far, self.rims = far, rims
        mid = rest[tris].mean(1)
        _, alike = np.unique(far, axis=1, return_inverse=True)
        lots = []
        for g in range(int(alike.max()) + 1 if len(alike) else 0):
            todo = [np.nonzero(alike.reshape(-1) == g)[0]]
            while todo:  # halved across its longest side until it is small
                lot = todo.pop()
                if len(lot) <= KNOT:
                    lots.append(lot)
                    continue
                side = np.argsort(mid[lot][:, np.ptp(mid[lot], axis=0).argmax()], kind='stable')
                todo += [lot[side[:len(lot) // 2]], lot[side[len(lot) // 2:]]]
        self.order = np.concatenate(lots) if lots else np.zeros(0, int)
        self.count = np.array([len(lot) for lot in lots], int)
        self.start = np.cumsum(self.count) - self.count
        self.clear = far[:, self.order[self.start]] if lots else np.zeros((len(far), 0), bool)  # (bones, knots)
        # every bone's fans, one after another
        edges, middle, self.fan = [], [], np.zeros((len(far), 2), int)
        self.ring, self.ring_of, n = [], [], 0
        for b, runs in rims.items():
            self.fan[b, 0] = n
            for e in runs:
                edges.append(e)
                middle.append(np.full(len(e), len(self.ring)))
                self.ring.append(np.unique(e))
                n += len(e)
            self.fan[b, 1] = n - self.fan[b, 0]
        self.edges = np.concatenate(edges) if edges else np.zeros((0, 2), int)
        self.middle = np.concatenate(middle) if middle else np.zeros(0, int)
        self.ring_n = np.array([len(r) for r in self.ring], int)
        self.ring = np.concatenate(self.ring) if self.ring else np.zeros(0, int)

    def near(self, p, bone, mid, rad, margin):
        """The faces (their middles `mid` and reaches `rad`) that may lie within `margin` of each point, of those its bone is measured
        against: (points, faces), every one that does and some that do not."""
        c, r = mid[self.order], rad[self.order]
        lie = np.repeat(np.arange(len(self.count)), self.count)
        heart = np.add.reduceat(c, self.start) / self.count[:, None]
        reach = np.maximum.reduceat(np.linalg.norm(c - heart[lie], axis=1) + r, self.start) + margin
        found = cKDTree(p).query_ball_point(heart, reach + 1e-6, return_sorted=False)  # (the points about each knot, not each point asked of each)
        which = np.repeat(np.arange(len(found)), [len(at) for at in found])
        who = np.concatenate([np.asarray(at, int) for at in found]) if len(found) else np.zeros(0, int)
        keep = self.clear[bone[who], which]
        who, which = who[keep], which[keep]
        f, run = _spread(self.start[which], self.count[which])
        return who[run], self.order[f]

    def _fans(self, points):
        """What closes the openings, a face from each edge of a rim to its middle: (faces, 3, 3), every bone's after another's."""
        if not len(self.edges):
            return np.zeros((0, 3, 3))
        mid = np.add.reduceat(points[self.ring], np.cumsum(self.ring_n) - self.ring_n, axis=0) / self.ring_n[:, None]
        return np.stack([points[self.edges[:, 1]], points[self.edges[:, 0]], mid[self.middle]], 1)

    def spoken_for(self, points, i, bone, dist, closest):
        """Which of the points `i` need be asked whether they are inside, and which of those speaks for each: (places in `i`, one of them
        for every place). No skin lies nearer a point than `dist` (nor, looked at here, what closes its openings: `closest`, the point of
        a face nearest another), so every point measured against the same skin within that far of it is on the same side of it."""
        fans = self._fans(points)
        mid = fans.mean(1)
        wide = np.linalg.norm(fans - mid[:, None], axis=2).max(1) if len(fans) else np.zeros(0)
        order = np.argsort(bone, kind='stable')
        ends = np.r_[np.nonzero(np.r_[True, bone[order][1:] != bone[order][:-1]])[0], len(order)]
        asked, says, n = [], np.zeros(len(i), int), 0
        for lo, hi in zip(ends[:-1], ends[1:]):
            at = order[lo:hi]
            p, free = points[i[at]], dist[at].copy()
            first, count = self.fan[bone[at[0]]]
            if count:
                near = np.linalg.norm(p[:, None] - mid[None, first:first + count], axis=2) - wide[None, first:first + count]
                k, f = np.nonzero(near < free[:, None])
                if len(k):
                    face = fans[first + f]
                    np.minimum.at(free, k, np.linalg.norm(p[k] - closest(p[k], face[:, 0], face[:, 1], face[:, 2]), axis=1))
            free = free * (1.0 - 1e-6) - 1e-9
            left = np.ones(len(at), bool)
            for k in np.argsort(-free, kind='stable'):
                if not left[k]:
                    continue
                mine = left & (((p - p[k]) ** 2).sum(1) < max(free[k], 0.0) ** 2)
                mine[k] = True
                left &= ~mine
                says[at[mine]] = n
                asked.append(at[k])
                n += 1
        return np.array(asked, int), says

    def inside(self, points, tris, i, bone, gone=None):
        """Whether each of the points `i` of the posed skin (`points`, its faces `tris`) lies inside the skin its own `bone` is measured
        against; `gone`: faces put away on this frame, which are no skin."""
        tri = points[tris][self.order]
        if gone is not None:  # (a face drawn in to one corner has no solid angle)
            put = gone[self.order]
            tri[put] = tri[put][:, :1]
        fans = self._fans(points)
        p, bone = points[i], np.asarray(bone)
        turns = self._quick(p, bone, tri, fans)
        inside = turns > 0.5
        for k in np.nonzero(np.abs(turns - 0.5) < DOUBT)[0]:
            b = bone[k]
            against = self.far[b][self.order]
            inside[k] = whole(p[k:k + 1], np.concatenate([tri[against], fans[self.fan[b, 0]:self.fan[b].sum()]]))[0] > 0.5
        return inside

    def _quick(self, p, bone, tri, fans):
        """The winding number about each point, a knot far enough off taken as one."""
        area = 0.5 * np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
        size = np.linalg.norm(area, axis=1) + 1e-15
        mid = tri.mean(1)
        sums = lambda v: np.add.reduceat(v, self.start, axis=0)
        heart = sums(mid * size[:, None]) / sums(size)[:, None]
        lie = np.repeat(np.arange(len(self.count)), self.count)
        off = tri - heart[lie][:, None]
        reach = np.sqrt(np.maximum.reduceat((off * off).sum(2).max(1), self.start))
        way = sums(area)  # its area, as a vector
        turn = sums(area[:, :, None] * (mid - heart[lie])[:, None, :])  # and how that changes across it
        trace = np.einsum('kii->k', turn)
        both = turn + turn.transpose(0, 2, 1)
        lean = np.einsum('kij,kj->ki', both, heart)
        still = np.einsum('ki,kij,kj->k', heart, turn, heart)
        square = np.stack([turn[:, 0, 0], turn[:, 1, 1], turn[:, 2, 2], both[:, 0, 1], both[:, 0, 2], both[:, 1, 2]])
        near2, heart2, own = (AWAY * reach) ** 2, (heart * heart).sum(1), (heart * way).sum(1)
        out = np.zeros(len(p))
        who, which = [], []
        for lo in range(0, len(p), POINTS):
            q = p[lo:lo + POINTS]
            clear = self.clear[bone[lo:lo + POINTS]]
            d2 = np.maximum((q * q).sum(1)[:, None] + heart2 - 2 * (q @ heart.T), 1e-12)
            far = clear & (d2 >= near2)
            i, k = np.nonzero(clear & ~far)
            who.append(i + lo)
            which.append(k)
            x, y, z = q.T
            bent = still - q @ lean.T + np.stack([x * x, y * y, z * z, x * y, x * z, y * z], 1) @ square
            one = 1.0 / (d2 * np.sqrt(d2))
            out[lo:lo + POINTS] = np.where(far, one * (own - q @ way.T + trace - 3 * bent / d2), 0.0).sum(1) / (4 * np.pi)
        who, which = np.concatenate(who), np.concatenate(which)
        f, run = _spread(self.start[which], self.count[which])
        out += np.bincount(who[run], _halves(p, tri, who[run], f), len(p)) / (2 * np.pi)
        f, run = _spread(self.fan[bone, 0], self.fan[bone, 1])
        out += np.bincount(run, _halves(p, fans, run, f), len(p)) / (2 * np.pi)
        return out
