"""
Hoses laid on a body as one skin (2026-12-22, the star-spawn's arms and Ghatanothoa's skirt and trunk; docs/CREATURE_MODELS.md §13, parts
on their own). A body Tripo AI made is closed into a distance field; each limb is a tube round its own rest line, with the relief of a
limb Tripo AI made alone, unrolled (`Relief`); all are joined as fields, so that a limb grows out of the body with no seam, and the skin
drawn again from the whole. What the weights, the triangles and the page then ask of a point is answered here: which limb it lies on, how
far along it and how far round (`Limbs.on`), and how far it is from the body's own skin (`signed`). Left +x, ahead +z; metres.
"""

from __future__ import annotations

import hashlib
import os

import numpy as np

import hose

HERE = os.path.dirname(os.path.abspath(__file__))


def kept(creature, name, key, make):
    """Arrays kept in a creature's work folder under a key of what made them."""
    path = os.path.join(HERE, 'build', creature, f'{name}_{hashlib.sha1(repr(key).encode()).hexdigest()[:12]}.npz')
    if os.path.exists(path):
        d = np.load(path)
        return [d[k] for k in d.files]
    out = make()
    np.savez(path, *out)
    return out


# --- a limb made alone, unrolled ---

class Relief:
    """A generated limb unrolled: how far its skin stands from its own girth (`high`, A by U), its colour (`colour`, A by U by 3) and the
    first with what is finer than a mesh smoothed away (`low`); its root at column 0, the middle of its underside at row A / 2. `tube` makes
    the straightened tube (tube_dress.Tube), `under` is where the middle of its underside lies round it (radians); `stretch`, the part of it
    whose relief is clean; `repeat`, that part's length in the limb's own girths. A limb longer than that reads it there and back again."""

    def __init__(self, creature, key, tube, under, stretch, repeat, size=(72, 200)):
        self.stretch, self.repeat = stretch, repeat
        self._make = lambda: kept(creature, 'relief', key, lambda: self._unroll(tube(), under, *size))
        self._got = None

    def _arrays(self):
        if self._got is None:
            self._got = self._make()
        return self._got

    high = property(lambda self: self._arrays()[0])
    colour = property(lambda self: self._arrays()[1])
    low = property(lambda self: self._arrays()[2])

    @staticmethod
    def _unroll(t, under, A, U):
        from scipy.ndimage import distance_transform_edt, gaussian_filter
        a = (np.arctan2(t.y, t.x) - under + np.pi) % (2 * np.pi)
        ui, ai = np.clip((t.u * U).astype(int), 0, U - 1), (a / (2 * np.pi) * A).astype(int) % A
        n, high, col = np.zeros((A, U)), np.zeros((A, U)), np.zeros((A, U, 3))
        np.add.at(n, (ai, ui), 1)
        np.add.at(high, (ai, ui), t.r / np.maximum(t.own_girth(t.u), 1e-4))
        np.add.at(col, (ai, ui), t.colour(t.P))
        near = distance_transform_edt(np.concatenate([n] * 3, 0) == 0, return_distances=False, return_indices=True)
        whole = lambda m: np.concatenate([m] * 3, 0)[near[0], near[1]][A:2 * A]  # noqa: E731
        high, col = whole(high / np.maximum(n, 1)), whole(col / np.maximum(n, 1)[..., None])
        high = high / gaussian_filter(high, (A, 6), mode=('wrap', 'nearest'))  # (its own bends taken out: the relief alone)
        wide = lambda a, u: gaussian_filter(high, (a, u), mode=('wrap', 'nearest'))  # noqa: E731
        return [wide(0.6, 0.6), col, wide(3.5, 5.0)]

    def at(self, field, phase, round_):
        """A field of the unrolled limb (A, U[, 3]) read smoothly at `phase` girths along and `round_` turns from the middle of its back."""
        A, U = field.shape[:2]
        f = np.abs((phase / self.repeat + 1.0) % 2.0 - 1.0)  # (there and back again: no seam where the stretch is used twice)
        u = self.stretch[0] + (self.stretch[1] - self.stretch[0]) * np.interp(f, (0, 1), (0, 1))
        x, y = u * U - 0.5, (round_ % 1.0) * A - 0.5
        x0, y0 = np.clip(np.floor(x).astype(int), 0, U - 2), np.floor(y).astype(int)
        fx, fy = x - x0, y - y0
        if field.ndim == 3:
            fx, fy = fx[:, None], fy[:, None]
        a, b = field[y0 % A, x0], field[y0 % A, x0 + 1]
        c, d = field[(y0 + 1) % A, x0], field[(y0 + 1) % A, x0 + 1]
        return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


# --- limbs on their rest lines ---

FINE = 24  # points of a limb's curve to a bone


def basis(t, n):
    """The three bones a place `t` along a limb of `n` rides, each with its weight: [(bone (N,), weight (N,))]. A quadratic B-spline of its
    joints: the skin bends as a hose does and shows no joint."""
    i = np.clip(np.floor(t).astype(int), 0, n - 1)
    f = np.clip(t - i, 0.0, 1.0)
    before, after = 0.5 * (1 - f) ** 2, 0.5 * f ** 2
    before[i == 0], after[i == n - 1] = 0.0, 0.0
    return [(np.maximum(i - 1, 0), before), (i, 1.0 - before - after), (np.minimum(i + 1, n - 1), after)]


def spline(joints, m=FINE):
    """The curve a limb's skin keeps as its bones turn (as `basis` weights it): points, t in bones."""
    n = len(joints) - 1
    t = np.linspace(0.0, n, n * m + 1)
    out = np.zeros((len(t), 3))
    for b, w in basis(t, n):
        d = joints[b + 1] - joints[b]
        out += w[:, None] * (joints[b] + (t - b)[:, None] * d)
    return out, t


class Limb:
    """One hose: its name, its joints as made (n + 1, 3), its length, its girth at a share of it, the relief laid on it (`Relief`) and how much
    of that is kept at a share of its length (`deep`; toward a tip it would be finer than the mesh)."""

    def __init__(self, name, joints, length, girth, relief=None, deep=lambda t: 1.0):
        self.name, self.joints, self.length, self.girth, self.relief, self.deep = name, np.asarray(joints, float), float(length), girth, relief, deep
        self.n = len(self.joints) - 1


class Limbs:
    """A creature's hoses at rest, and any point's place about them."""

    def __init__(self, limbs):
        self.all = list(limbs)
        self.names = [x.name for x in self.all]
        self._line = {}
        self._tree = {}

    def __len__(self):
        return len(self.all)

    def line(self, k):
        """Limb `k`'s curve at rest: points, t in bones, the way its underside faces, the way it goes, girths of skin behind each point."""
        if k not in self._line:
            x = self.all[k]
            c, t = spline(x.joints)
            d = np.gradient(c, axis=0)
            d /= np.linalg.norm(d, axis=1, keepdims=True)
            u = np.array([hose.under(x.joints, i) for i in range(x.n)])
            v = sum(w[:, None] * u[b] for b, w in basis(t, x.n))
            v -= d * (v * d).sum(1, keepdims=True)
            v /= np.linalg.norm(v, axis=1, keepdims=True)
            step = x.length / x.n * np.gradient(t)
            self._line[k] = (c, t, v, d, np.cumsum(step / x.girth(t / x.n)))
        return self._line[k]

    def near(self, points, k=None):
        """For each point, its place about limb `k` (or the nearest by skin): limb, t in bones, distance from the limb's middle, girth there,
        turns round it from the middle of its back, girths along it."""
        from scipy.spatial import cKDTree
        p = np.asarray(points, float)
        best = None
        for a in (range(len(self.all)) if k is None else (k,)):
            x = self.all[a]
            P, T, down, way, gone = self.line(a)
            if a not in self._tree:
                self._tree[a] = cKDTree(P)
            i = self._tree[a].query(p, workers=-1)[1]
            off = p - P[i]
            along = (off * way[i]).sum(1)  # (between two points of the curve: the rest of the way to the foot of the perpendicular)
            ends = (T[i] <= 0.0) | (T[i] >= x.n)
            off = off - np.where(ends, 0.0, along)[:, None] * way[i]
            t = np.clip(T[i] + np.where(ends, 0.0, along) / (x.length / x.n), 0.0, x.n)
            r = np.linalg.norm(off, axis=1)
            g = x.girth(t / x.n)
            side = np.cross(way[i], down[i])
            turn = np.arctan2((off * side).sum(1), (off * down[i]).sum(1)) / (2 * np.pi) + 0.5
            got = np.stack([np.full(len(p), float(a)), t, r, g, turn, gone[i]], 1)
            if best is None:
                best = got
            else:
                better = got[:, 2] - got[:, 3] < best[:, 2] - best[:, 3]
                best[better] = got[better]
        return best

    def on(self, points, k=None):
        """(limb, t in bones, how far outside its skin, girth, turns round from its back, girths along) for each point."""
        b = self.near(points, k)
        out = b.copy()
        out[:, 2] = b[:, 2] - b[:, 3] * self.stands(b)
        return out

    def stands(self, b):
        """How far the skin stands from a limb's middle at places `near` gives, in its girth there: 1 and its relief."""
        out = np.ones(len(b))
        for k in np.unique(b[:, 0].astype(int)):
            x = self.all[k]
            if x.relief is None:
                continue
            of = b[:, 0] == k
            out[of] = 1.0 + x.deep(b[of, 1] / x.n) * (np.clip(x.relief.at(x.relief.low, b[of, 5], b[of, 4]), 0.72, 1.30) - 1.0)
        return out

    def ring(self, k, t, n):
        """Ring `t` (in bones) of limb `k`: `n` points on its skin, the first on the middle of its back; and their turns round it."""
        x = self.all[k]
        P, T, down, way, gone = self.line(k)
        at = lambda a: np.array([np.interp(t, T, a[:, i]) for i in range(3)])  # noqa: E731
        c, d, v = at(P), at(way), at(down)
        d /= np.linalg.norm(d)
        v -= d * (v @ d)
        v /= np.linalg.norm(v)
        turn = np.arange(n) / n
        a = (turn - 0.5) * 2 * np.pi
        out = np.cos(a)[:, None] * v + np.sin(a)[:, None] * np.cross(d, v)
        g = float(x.girth(t / x.n))
        b = np.stack([np.full(n, float(k)), np.full(n, t), np.full(n, g), np.full(n, g), turn, np.full(n, np.interp(t, T, gone))], 1)
        return c + out * (g * self.stands(b))[:, None], turn


# --- the field and the skin drawn from it ---

def signed(Q, N, points, far, trees={}):  # noqa: B006  (one tree to a shell, kept)
    """tripo_field.signed on every core, and a point deep inside told from one far outside (`far` either way)."""
    from scipy.spatial import cKDTree
    tree = trees.get(len(Q))
    if tree is None:
        tree = trees[len(Q)] = cKDTree(Q)
    d, i = tree.query(points, k=4, distance_upper_bound=far, workers=-1)
    miss, found = ~np.isfinite(d[:, 0]), np.isfinite(d)
    i = np.where(found, i, 0)
    side = (np.einsum('nkd,nkd->nk', points[:, None, :] - Q[i], N[i]) * found).sum(1)
    return np.where(miss, far, np.sign(side) * np.where(miss, 0.0, d[:, 0]))


def stopped(f, voxel, stop):
    """The field with its cracks and the holes that run through its folds stopped (a gap narrower than twice `stop` voxels between two folds
    is flesh): no page and no collapse can carry them."""
    from scipy.ndimage import distance_transform_edt
    solid = np.pad(f < 0, stop + 1)
    grown = distance_transform_edt(~solid) <= stop
    shut = distance_transform_edt(grown) > stop
    k = stop + 1
    new = shut[k:-k, k:-k, k:-k] & (f >= 0)
    return np.where(new, -0.35 * voxel, f).astype(np.float32)


def unpinched(f, least=0.002):
    """The field with no square of four corners that is in, out, in, out: two sheets of the skin would meet there along one edge, which
    neither unwraps nor collapses. The corner nearest the skin changes sides."""
    f = f.copy()
    for _ in range(12):
        changed = 0
        for a, b in ((0, 1), (0, 2), (1, 2)):
            at = lambda i, j: tuple(slice(i if x == a else j if x == b else 0, (i if x == a else j if x == b else 0) - 1 or None) if x in (a, b) else slice(None) for x in range(3))  # noqa: E731,B023
            q = np.stack([f[at(0, 0)], f[at(0, 1)], f[at(1, 1)], f[at(1, 0)]])
            s = q < 0
            bad = np.argwhere((s[0] == s[2]) & (s[1] == s[3]) & (s[0] != s[1]))
            if not len(bad):
                continue
            changed += len(bad)
            vals = q[:, bad[:, 0], bad[:, 1], bad[:, 2]]
            who = np.abs(vals).argmin(0)
            step = np.array([(0, 0), (0, 1), (1, 1), (1, 0)])[who]
            to = bad.copy()
            to[:, a] += step[:, 0]
            to[:, b] += step[:, 1]
            to = np.unique(to, axis=0)
            i = tuple(to.T)
            f[i] = np.where(f[i] < 0, least, -least)
        if not changed:
            return f
    return f


def eased(P, F, rounds, on):
    """The skin with what is finer than its mesh will be eased out of it (Taubin's two steps: it does not shrink); `on` (N,): how much of it
    each point takes (0 where an edge is to stay sharp)."""
    from scipy.sparse import coo_matrix
    a, b = F.ravel(), np.roll(F, -1, 1).ravel()
    A = coo_matrix((np.ones(2 * len(a)), (np.r_[a, b], np.r_[b, a])), shape=(len(P), len(P))).tocsr()
    A.data[:] = 1.0
    deg = np.asarray(A.sum(1)).ravel()[:, None]
    P = P.copy()
    for _ in range(rounds):
        for step in (0.5, -0.53):
            P += step * on[:, None] * ((A @ P) / deg - P)
    return P
