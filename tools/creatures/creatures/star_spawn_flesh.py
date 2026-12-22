"""
The star-spawn's flesh made one skin (docs/creature_models/star_spawn.md, "Built"): the body Tripo AI made, its own arms cut away
(star_spawn_source.py); eight arms laid on their rest lines (star_spawn_arms.py), each round its own curve with the relief of the arm
Tripo AI made alone, unrolled (`relief`: its ridges, its warts, its two rows of suckers); a knot of flesh under the head where they
meet; all joined as distance fields, so that an arm grows out of the body with no seam. The eyes' balls are taken out of their lids
(pieces of their own: star_spawn_body.py). What the skin weights and the page need of a point is asked here: which arm it lies on, how
far along it and how far round (`on_arm`), and how far it is from the body's own skin (`off_body`). Metres, left +x, ahead +z.
"""

from __future__ import annotations

import hashlib
import os

import numpy as np

import sdf
import star_spawn_arms as arms
import star_spawn_source as source
import tripo_field
from region_skin import segment, smooth

SHAPE = 'v11'  # (bumped when the making changes: the kept body is made again)
GROWN = 3.80  # how high the download is grown: let down on its arms it is carried under 3.3 m, and rears to 4.18
MIDDLE = 0.0125  # its middle across, in its own size
VOXEL = 0.026
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORK = os.path.join(HERE, 'build', source.ID)

EYES = {'L': ((0.1009, 0.7127, 0.1818), 0.0458), 'R': ((-0.0651, 0.7042, 0.1945), 0.0396)}  # each ball in the download: centre, radius
BALL = 0.210  # metres: the balls it is given, its lids and brow drawn out about them (it was made with smaller ones, not of a size)
BAG = ((0.0125, 0.72, -0.12), (0.0, 0.301, -0.954), 0.30)  # the mantle as made, a globe: its middle, the way it is drawn out behind, by how much
RIDGES, RIDGE = 9, 0.021  # the long folds round it, and how high they stand (its own size)
HANGS = (0.125, 0.26, 0.045, 0.019)  # and hung: how far its end sinks, how much wider it is low down than at its top, how far it lolls to its right, its lumps
KNOT = ((0.0, 1.50, 0.16), (0.60, 0.34, 0.58))  # the flesh the arms grow from, under the head
CHIN = ((0.0, 1.77, 0.66), (0.42, 0.24, 0.32))  # and what the feelers hang from, before it: the hollow under its face filled
WEB, JOIN = 0.10, 0.17  # how softly an arm melts into its neighbour and into the body
UNDER = np.radians(76.0)  # where the middle of the suckered side lies round the arm Tripo made
PATTERN = (0.06, 0.62)  # the stretch of that arm whose relief is clean (its tip is another thing's)
REPEAT = 11.3  # that stretch's length in the arm's own girths

_MADE, _TREES = {}, {}


def grown(q):
    """A point of the download (feet at 0, 1 high) where the model has it."""
    return (np.asarray(q, float) - [MIDDLE, 0.0, 0.0]) * GROWN


def own(p):
    """And back: the model's point in the download's size."""
    return np.asarray(p, float) / GROWN + [MIDDLE, 0.0, 0.0]


def eye(s):
    """An eye's centre."""
    return grown(EYES[s][0])


def made():
    """The download, grown and set on the middle, its mantle drawn out behind and folded, its eyes opened wider (`_drawn`)."""
    if 'body' not in _MADE:
        b = source.made(1.0)
        b.P = grown(_drawn(b.P, b.T))
        b.k = b.k * GROWN
        _MADE['body'] = b
    return _MADE['body']


def _hang(q):
    """How far each point of the mantle, drawn out, is moved as it hangs: a sack and not a ball, its end sunk, heavy below, lolling over."""
    d = q - BAG[0]
    a = d @ np.array(BAG[1])
    on = smooth(-0.06, 0.26, a)
    sink, pear, loll, lump = HANGS
    low = np.clip(-d[:, 1] / 0.30, -1.0, 1.0)
    out = np.zeros_like(q)
    out[:, 0] = on * (pear * low * d[:, 0] - loll * smooth(0.0, 0.42, a))
    out[:, 1] = -sink * on * smooth(0.02, 0.46, a)
    out[:, 2] = -0.35 * pear * on * np.maximum(low, 0.0) * 0.30
    swell = np.sin(9.0 * d[:, 0] + 1.1) * np.sin(8.0 * d[:, 1] - 0.6) + 0.7 * np.sin(13.0 * d[:, 0] - 7.0 * d[:, 1] + 2.0) * np.sin(11.0 * a)
    return out + (on * lump * swell)[:, None] * d / np.maximum(np.linalg.norm(d, axis=1), 1e-6)[:, None]


def _unhung(q):
    """Where a point of the hung mantle was before it hung (`_hang` undone, by rounds)."""
    q = np.asarray(q, float).reshape(-1, 3)
    p = q.copy()
    for _ in range(8):
        p = q - _hang(p)
    return p


def globe(q):
    """A point's distance from the mantle's middle as it was made: a globe again."""
    d = _unhung(q) - BAG[0]
    a = d @ np.array(BAG[1])
    return np.linalg.norm(d - np.outer(np.where(a > 0.0, a - a / (1.0 + BAG[2]), 0.0), BAG[1]), axis=1)


def folds(q):
    """The mantle's long ridges (1 on a crest, 0 in a furrow), running from the brow to the end of the bag and wandering as they go."""
    return _folds(_unhung(q))


def _folds(q):
    d = q - BAG[0]
    a = d @ np.array(BAG[1])
    up = np.cross([1.0, 0.0, 0.0], BAG[1])
    turn = np.arctan2(d[:, 0], d @ up)
    wave = turn * RIDGES / 2 + 0.9 * np.sin(9.0 * a + 2.0 * np.sin(turn * 2)) + 0.5 * np.sin(21.0 * a + 3.0 * turn)
    return (1.0 - np.abs(np.sin(wave)) ** 0.7) * (0.78 + 0.22 * np.sin(2.0 * turn + 1.3))  # (no two stand alike)


def _drawn(P, T):
    from mesh_ops import normals
    q = P.copy()
    d = q - BAG[0]
    a = d @ np.array(BAG[1])
    q += np.outer(np.maximum(a, 0.0) * BAG[2], BAG[1])
    aside = np.linalg.norm(d - np.outer(a, BAG[1]), axis=1)
    on = smooth(0.0, 0.10, a) * smooth(0.36, 0.30, np.linalg.norm(d, axis=1)) * smooth(0.05, 0.22, aside)  # (they die out before the end of the bag)
    q += normals(q, T) * (on * RIDGE * (_folds(q) - 0.36))[:, None]
    q += _hang(q)
    for c, r in EYES.values():
        d = q - c
        far = np.linalg.norm(d, axis=1)
        q = c + d * (1.0 + (BALL / GROWN / r - 1.0) * smooth(3.4 * r, 1.4 * r, far))[:, None]
    return q


def _kept(name, key, make):
    """Arrays kept in the work folder under a key of what made them."""
    path = os.path.join(WORK, f'{name}_{hashlib.sha1(repr(key).encode()).hexdigest()[:12]}.npz')
    if os.path.exists(path):
        d = np.load(path)
        return [d[k] for k in d.files]
    out = make()
    np.savez(path, *out)
    return out


# --- the arm made alone, unrolled ---

def relief():
    """The generated arm unrolled: how far its skin stands from its own girth (A, U), its colour (A, U, 3), and the first again with its
    suckers smoothed away (they are finer than the mesh: the page has them); its root at column 0, the middle of its suckered side at
    row A / 2."""
    if 'relief' not in _MADE:
        _MADE['relief'] = _kept('relief', ('v3', UNDER), _unroll)
    return _MADE['relief']


def _unroll(U=200, A=72):
    from scipy.ndimage import distance_transform_edt, gaussian_filter
    from tube_dress import Tube
    t = Tube('star_spawn_arm', 0.185, light=30000, cut=0.14, root=np.array([0, 0.1, -0.5]))
    a = (np.arctan2(t.y, t.x) - UNDER + np.pi) % (2 * np.pi)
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


def _pattern(phase, round_):
    """Where on the unrolled arm a point lies: `phase` in girths along, `round_` in turns from the middle of its back (0..1)."""
    from numpy import interp
    f = np.abs((phase / REPEAT + 1.0) % 2.0 - 1.0)  # (there and back again: no seam where the stretch is used twice)
    u = PATTERN[0] + (PATTERN[1] - PATTERN[0]) * interp(f, (0, 1), (0, 1))
    return u, round_ % 1.0


def on_pattern(field, phase, round_):
    """A field of the unrolled arm (A, U[, 3]) read there, smoothly."""
    A, U = field.shape[:2]
    u, r = _pattern(phase, round_)
    x, y = u * U - 0.5, r * A - 0.5
    x0, y0 = np.clip(np.floor(x).astype(int), 0, U - 2), np.floor(y).astype(int)
    fx, fy = x - x0, y - y0
    if field.ndim == 3:
        fx, fy = fx[:, None], fy[:, None]
    a, b = field[y0 % A, x0], field[y0 % A, x0 + 1]
    c, d = field[(y0 + 1) % A, x0], field[(y0 + 1) % A, x0 + 1]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


# --- the arms on their rest lines ---

FINE = 24  # points of an arm's curve to a bone


def spline(joints, m=FINE):
    """The curve an arm's skin keeps as its bones turn (a quadratic B-spline of its joints, as `share` weights it): points, t in bones."""
    n = len(joints) - 1
    t = np.linspace(0.0, n, n * m + 1)
    out = np.zeros((len(t), 3))
    for b, w in _basis(t, n):
        d = joints[b + 1] - joints[b]
        out += w[:, None] * (joints[b] + (t - b)[:, None] * d)
    return out, t


def _basis(t, n):
    """The three bones a place `t` along an arm rides, each with its weight: [(bone (N,), weight (N,))]."""
    i = np.clip(np.floor(t).astype(int), 0, n - 1)
    f = np.clip(t - i, 0.0, 1.0)
    before, after = 0.5 * (1 - f) ** 2, 0.5 * f ** 2
    before[i == 0], after[i == n - 1] = 0.0, 0.0
    return [(np.maximum(i - 1, 0), before), (i, 1.0 - before - after), (np.minimum(i + 1, n - 1), after)]


def _lines():
    """Every arm's curve at rest, with the way its suckers face and how many girths of skin lie behind it, and one tree of them all."""
    if 'tree' not in _TREES:
        from scipy.spatial import cKDTree
        P, own_arm, T, down, way, gone = [], [], [], [], [], []
        for k, a in enumerate(arms.NAMES):
            j = arms.rest(a)
            n = len(j) - 1
            c, t = spline(j)
            d = np.gradient(c, axis=0)
            d /= np.linalg.norm(d, axis=1, keepdims=True)
            u = np.array([arms.under(a, i) for i in range(n)])
            v = sum(w[:, None] * u[b] for b, w in _basis(t, n))
            v -= d * (v * d).sum(1, keepdims=True)
            v /= np.linalg.norm(v, axis=1, keepdims=True)
            g = arms.girth(a, t / n)
            step = arms.kind(a)['length'] / n * np.gradient(t)
            P.append(c), T.append(t), down.append(v), way.append(d)
            own_arm.append(np.full(len(c), k))
            gone.append(np.cumsum(step / g))
        _TREES['line'] = [np.concatenate(x) for x in (P, own_arm, T, down, way, gone)]
        _TREES['tree'] = cKDTree(_TREES['line'][0])
    return _TREES['tree'], _TREES['line']


def _near(points, k=None):
    """For each point, its place about the arm `k` (or the nearest by skin): arm, t in bones, distance from the arm's middle, girth there,
    turns round it from the middle of its back, girths along it."""
    _, (P, own_arm, T, down, way, gone) = _lines()
    p = np.asarray(points, float)
    best = None
    for a in (range(len(arms.NAMES)) if k is None else (k,)):
        on = own_arm == a
        if ('t', a) not in _TREES:
            from scipy.spatial import cKDTree
            _TREES['t', a] = (cKDTree(P[on]), np.flatnonzero(on))
        t_, idx = _TREES['t', a]
        i = idx[t_.query(p, workers=-1)[1]]
        off = p - P[i]
        along = (off * way[i]).sum(1)  # (between two points of the curve: the rest of the way to the foot of the perpendicular)
        ends = (T[i] <= 0.0) | (T[i] >= arms.kind(arms.NAMES[a])['n'])
        off = off - np.where(ends, 0.0, along)[:, None] * way[i]
        n = arms.kind(arms.NAMES[a])['n']
        step = arms.kind(arms.NAMES[a])['length'] / n
        t = np.clip(T[i] + np.where(ends, 0.0, along) / step, 0.0, n)
        r = np.linalg.norm(off, axis=1)
        g = arms.girth(arms.NAMES[a], t / n)
        side = np.cross(way[i], down[i])
        turn = np.arctan2((off * side).sum(1), (off * down[i]).sum(1)) / (2 * np.pi) + 0.5
        got = np.stack([np.full(len(p), float(a)), t, r, g, turn, gone[i]], 1)
        if best is None:
            best = got
        else:
            better = got[:, 2] - got[:, 3] < best[:, 2] - best[:, 3]
            best[better] = got[better]
    return best


def on_arm(points, k=None):
    """(arm, t in bones, how far outside its skin, girth, turns round from its back, girths along) for each point."""
    b = _near(points, k)
    out = b.copy()
    out[:, 2] = b[:, 2] - b[:, 3] * _relief_at(b)
    return out


def _relief_at(b):
    n = np.array([arms.kind(a)['n'] for a in arms.NAMES])[b[:, 0].astype(int)]
    deep = 0.85 * smooth(1.0, 0.75, b[:, 1] / n)  # (less of it toward the tip, where it would be finer than the mesh)
    return 1.0 + deep * (np.clip(on_pattern(relief()[2], b[:, 5], b[:, 4]), 0.72, 1.30) - 1.0)


# --- the body made one ---

def _signed(Q, N, points, far):
    """tripo_field.signed on every core, and a point deep inside told from one far outside (`far` either way)."""
    from scipy.spatial import cKDTree
    tree = _TREES.setdefault(('q', len(Q)), None) or cKDTree(Q)
    _TREES['q', len(Q)] = tree
    d, i = tree.query(points, k=4, distance_upper_bound=far, workers=-1)
    miss, found = ~np.isfinite(d[:, 0]), np.isfinite(d)
    i = np.where(found, i, 0)
    side = (np.einsum('nkd,nkd->nk', points[:, None, :] - Q[i], N[i]) * found).sum(1)
    return np.where(miss, far, np.sign(side) * np.where(miss, 0.0, d[:, 0]))


def _trunk():
    """The download closed, its arms and its own eyes cut away: the points of its skin and their normals, triangles."""
    return _kept('trunk', (SHAPE, GROWN, VOXEL, BALL, BAG, HANGS, RIDGES, RIDGE, KNOT, CHIN), _cut)


def _cut():
    from scipy.ndimage import binary_fill_holes
    from mesh_ops import normals
    Q, _, N = tripo_field.closed(*made().welded(), VOXEL * 0.6)
    v = VOXEL
    lo = np.array([-1.30, 0.95, -1.95])
    n = tuple(np.ceil((np.array([1.30, 4.05, 1.25]) - lo) / v).astype(int))
    g = tripo_field.grid(lo, n, v)
    f = _signed(Q, N, g, 0.10)
    solid = binary_fill_holes(np.pad((f < 0).reshape(n), 1))[1:-1, 1:-1, 1:-1].ravel()
    f = np.where(solid & (f > 0), -0.10, f)
    for line, r in source.tubes():
        line, r = grown(line), r * GROWN
        box = ((g > line.min(0) - r - 0.12) & (g < line.max(0) + r + 0.12)).all(1)
        d = np.min([segment(g[box], a, b) for a, b in zip(line[:-1], line[1:])], 0) - r
        f[box] = -sdf.smin(-f[box], d, 0.08)
    for c, h in (KNOT, CHIN):
        f = sdf.smin(f, (np.linalg.norm((g - c) / np.array(h), axis=1) - 1.0) * min(h), 0.14)
    P, F = sdf.surface_nets(f.astype(np.float32).reshape(n), lo, v)
    P, F = tripo_field.largest(P, F)
    T = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]])
    return [P, normals(P, T), T]


def off_body(points, far=0.9):
    """How far each point is outside the body's own skin (its arms not counted), negative inside."""
    P, N, _ = _trunk()
    return _signed(P, N, np.asarray(points, float), far)


def shaped():
    """The whole skin: points and quads."""
    if 'skin' not in _MADE:
        key = (SHAPE, GROWN, VOXEL, KNOT, CHIN, WEB, JOIN, BALL, BAG, HANGS, RIDGES, RIDGE, EASE, STOP, tuple(np.round(np.concatenate([arms.rest(a) for a in arms.NAMES]), 4).ravel()),
               tuple(tuple(k['girth']) + (k['taper'],) for k in arms.KIND.values()))
        _MADE['skin'] = _kept('skin', key, _joined)
    return _MADE['skin']


def _ahead(s):
    """The way an eye faces out of the head, level."""
    out = np.array([eye(s)[0], 0.0, 0.42])
    return out / np.linalg.norm(out)


def _joined():
    from scipy.ndimage import binary_fill_holes
    v = VOXEL
    ends = np.concatenate([arms.rest(a) for a in arms.NAMES])
    P, N, _ = _trunk()
    lo = np.minimum(ends.min(0) - 0.45, P.min(0) - 0.15)
    hi = np.maximum(ends.max(0) + 0.45, P.max(0) + 0.15)
    lo[1] = -0.10
    n = np.ceil((hi - lo) / v).astype(int) + 1
    limbs = np.full(tuple(n), 0.5, np.float32)
    for k, a in enumerate(arms.NAMES):  # the arms, each on the grid about it
        j = arms.rest(a)
        r = arms.kind(a)['girth'][0] * 1.35 + WEB
        i0 = np.clip(np.floor((j.min(0) - r - lo) / v).astype(int), 0, n - 1)
        i1 = np.clip(np.ceil((j.max(0) + r - lo) / v).astype(int) + 1, 1, n)
        q = tripo_field.grid(lo + v * i0, i1 - i0, v)
        d = on_arm(q, k)[:, 2].astype(np.float32).reshape(tuple(i1 - i0))
        box = limbs[i0[0]:i1[0], i0[1]:i1[1], i0[2]:i1[2]]
        box[...] = sdf.smin(box, d, WEB)
    i0 = np.clip(np.floor((P.min(0) - 0.35 - lo) / v).astype(int), 0, n - 1)
    i1 = np.clip(np.ceil((P.max(0) + 0.35 - lo) / v).astype(int) + 1, 1, n)
    q = tripo_field.grid(lo + v * i0, i1 - i0, v)
    m = tuple(i1 - i0)
    f = _signed(P, N, q, 0.25).reshape(m)
    solid = binary_fill_holes(np.pad(f < 0, 1))[1:-1, 1:-1, 1:-1]
    f = np.where(solid & (f > 0), -0.25, f).astype(np.float32)
    whole = limbs.copy()
    box = whole[i0[0]:i1[0], i0[1]:i1[1], i0[2]:i1[2]]
    box[...] = sdf.smin(box, f, JOIN)
    for s in 'LR':  # (the sockets Tripo left run back into the head and meet there: flesh behind each ball)
        back = np.linalg.norm(q - (eye(s) - 0.10 * _ahead(s)), axis=1) - (BALL + 0.05)
        box[...] = sdf.smin(box, back.reshape(m).astype(np.float32), 0.03)
    box[...] = _stopped(box)
    for s in 'LR':  # the balls taken out of their lids
        c, r = eye(s), BALL
        near = (np.linalg.norm(q - c, axis=1) - (r + 0.012)).reshape(m).astype(np.float32)
        box[...] = -sdf.smin(-box, near, 0.01)
    pts, quads = tripo_field.largest(*sdf.surface_nets(_unpinched(whole), lo, v))
    return [_eased(pts, quads), quads]


STOP = 3  # voxels: a gap narrower than twice this between two folds is flesh


def _stopped(f):
    """The field with its cracks and the holes that run through its folds stopped: no page and no collapse can carry them."""
    from scipy.ndimage import distance_transform_edt
    solid = np.pad(f < 0, STOP + 1)
    grown_ = distance_transform_edt(~solid) <= STOP
    shut = distance_transform_edt(grown_) > STOP
    k = STOP + 1
    new = shut[k:-k, k:-k, k:-k] & (f >= 0)
    return np.where(new, -0.35 * VOXEL, f).astype(np.float32)


def _unpinched(f, least=0.002):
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


EASE = (45, 0.25)  # rounds of easing, and the metres about an eye that keep their edges


def _eased(P, F):
    """The skin with what is finer than its mesh will be eased out of it (Taubin's two steps: it does not shrink), the lids left sharp."""
    from scipy.sparse import coo_matrix
    rounds, keep = EASE
    a, b = F.ravel(), np.roll(F, -1, 1).ravel()
    A = coo_matrix((np.ones(2 * len(a)), (np.r_[a, b], np.r_[b, a])), shape=(len(P), len(P))).tocsr()
    A.data[:] = 1.0
    deg = np.asarray(A.sum(1)).ravel()[:, None]
    near = np.min([np.linalg.norm(P - eye(s), axis=1) for s in 'LR'], 0)
    on = smooth(keep, keep + 0.25, near)[:, None]
    P = P.copy()
    for _ in range(rounds):
        for step in (0.5, -0.53):
            P += step * on * ((A @ P) / deg - P)
    return P
