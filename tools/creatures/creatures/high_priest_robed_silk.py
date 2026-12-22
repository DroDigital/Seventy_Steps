"""
The robed High Priest's silk cut into its garments (docs/creature_models/high_priest.md; Phase 16c, 2026-12-22). Tripo AI made his robed
body one closed shell, with nothing inside (high_priest_cloth.py): the mask, the cape, the two sleeves and the robe stop where the next
lies over them. At the change of phase the cape and the sleeves fall away from what wore them, so each is a sheet of its own here, cut
where one garment meets the next, and what a sheet leaves open behind it is closed: a robe under the robe, drawn in close under the
cape and across behind the sleeves (`under`), an inner side to each sleeve (`wallL`, `wallR`), a lining to the cape, and the cape itself
where the mask lies over it, up over the neck (`yoke`: it falls without the mask, and would lie there with a hole in it). None of these
is seen while he stands; each is the same silk when a fold lifts. What lies under the mask is pressed in, clear of it
(high_priest_robed_room.py).

The shares of high_priest_cloth.py are put right where a strip of one garment was counted to its neighbour, and drawn smooth along the
skin, so that a cut runs clean. Tripo gave each covered paw a thumb: it is drawn in under the silk, and the mitten filled out, for
"shapeless paws" have none. `made()` gives the joined sheets and each point's garment (an index of SHEETS). His left is +x; he faces +z;
metres.
"""

from __future__ import annotations

import copy
import hashlib
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..'))
import high_priest_cloth as cloth  # noqa: E402
import high_priest_mask as mask  # noqa: E402
import high_priest_robed_room as room  # noqa: E402
from region_skin import segment, smooth  # noqa: E402

SHEETS = ('mask', 'cape', 'sleeveL', 'sleeveR', 'robe', 'under', 'wallL', 'wallR', 'lining', 'yoke')  # the first five in the order of cloth.PIECES
VERSION = 12  # bumped when what is made here changes: the kept file is made anew
FINE = 420000  # triangles the whole shell is first collapsed to; every cut is made in these
AXIS = (0.0, -0.03)  # the lump's own middle on the floor (x, z): its angles are measured about it
THUMBS = (  # the covered thumbs: the side, where each springs from the glove, its tip
    ('sleeveL', (0.532, 1.005, 0.340), (0.495, 0.885, 0.390)),
    ('sleeveR', (-0.487, 0.998, 0.340), (-0.428, 0.885, 0.387)),
)
FULLER = 0.013  # metres the silk stands off the covered paws once the thumb is in
TUCK = (0.05, 0.035)  # the robe goes on this far past a sleeve's hinder edge, and is turned in by so much
DRAWN = (0.30, 0.04)  # metres from that edge: the robe's side, which stood out about the arm, is drawn in to the under-robe between these
EVEN = (10, 34)  # rounds the robe is smoothed: its body, and its crumpled hem
UNDER = {'low': 0.74, 'high': 1.79, 'levels': 15, 'round': 48, 'in': 0.022, 'neck': 0.23, 'pleats': 13, 'deep': 0.010}
LINING = 300  # triangles of the cape's inner side
YOKE = {'levels': (1.42, 1.50, 1.58, 1.66, 1.73, 1.785), 'round': 32, 'out': 0.010}  # just over the under-robe there
CORD = ((0.111, 1.334, -0.370), 0.175, 0.285)  # Tripo hung a loose cord along the mask's hinder hem: its lowest point, and how far along it the hem is, to his left and right
TEETH = 0.012  # metres: what is narrower than twice this at the mask's sides and behind is trimmed off
_kept = {}
_shells = {}


def _file():
    text = f'{VERSION}:{CORD}:{TEETH}:{FINE}:{THUMBS}:{FULLER}:{TUCK}:{DRAWN}:{EVEN}:{sorted(UNDER.items())}:{LINING}:{sorted(YOKE.items())}'
    return os.path.join(HERE, '..', 'build', cloth.BODY, f'sheets_{hashlib.sha1(text.encode()).hexdigest()[:10]}.npz')


def made():
    """The joined sheets: points `P`, triangles `T`, each point's sheet `of`; and the garment (`label`) of each point of the shell as made (`plain`)."""
    if not _kept:
        path = _file()
        if not os.path.exists(path):
            np.savez(path, **_build())
        _kept.update(np.load(path))
    return _kept


def _build():
    p, t, share = _fine()
    plain = p
    share = _mended(p, _one_mask(p, t, share.argmax(1)))
    veil = share[:, cloth.PIECES.index('mask')]
    share = _along(p, t, share)
    # (the mask is cut as high_priest_mask.py cuts it; the others go on a little way under its edge)
    share[:, cloth.PIECES.index('mask')] = np.where(_along(p, t, veil[:, None], 4)[:, 0] > 0.8, 2.0, 0.0)
    p = _filled(p, t, _thumbless(p, share.argmax(1)), share)
    sheets = {'mask': _trimmed(*mask.made())}
    for i, name in enumerate(cloth.PIECES):
        if name != 'mask':
            edge = share[:, i] - np.delete(share, i, 1).max(1)
            sheets[name] = _whole(*clipped(p, t, edge)[:2])
    sheets['robe'] = _open_below(*sheets['robe'])
    girth = _girth(sheets)
    whole = _joined([sheets['robe'], _tucked(p, t, share, sheets['robe'])])
    sheets['robe'] = _evened(*_drawn(*whole, sheets['robe'], girth))
    sheets['under'] = _under(girth)
    sheets['wallL'] = _wall(*sheets['sleeveL'], 1.0)
    sheets['wallR'] = _wall(*sheets['sleeveR'], -1.0)
    sheets['lining'] = _lining(*sheets['cape'])
    sheets['yoke'] = _yoke(girth)
    sheets = room.made(sheets)
    at, points, tris, of = 0, [], [], []
    for i, name in enumerate(SHEETS):
        q, f = sheets[name]
        points.append(q)
        tris.append(np.asarray(f) + at)
        of.append(np.full(len(q), i))
        at += len(q)
    return {'P': np.concatenate(points), 'T': np.concatenate(tris), 'of': np.concatenate(of), 'plain': plain, 'label': share.argmax(1)}


def _fine():
    """The shell collapsed to FINE triangles, and each point's shares of cloth.PIECES."""
    from scipy.spatial import cKDTree

    import mesh_ops
    body = cloth.made()
    p, t = mesh_ops.decimate(*body.welded(), FINE)
    return p, t, cloth.shares()[cKDTree(body.P).query(p)[1]]


def _one_mask(p, t, label):
    """The mask's label kept for the one piece high_priest_mask.py keeps: crumbs of it about the shoulders go to the cape or the robe."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    veil = label == cloth.PIECES.index('mask')
    shred = veil & (p[:, 1] < 1.62) & (p[:, 2] > -0.05) & (p[:, 2] < 0.345) & (np.abs(p[:, 0] - 0.02) > 0.13)
    kept = veil & ~shred
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])
    e = e[kept[e].all(1)]
    part = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(p), len(p))), directed=False)[1]
    main = np.bincount(part[kept]).argmax()
    lost = veil & (part != main)
    out = np.array(label)
    out[lost] = cloth.PIECES.index('cape')
    return out


def _mended(p, label):
    """The labels put right: the strips of the robe that went to a sleeve or to the cape given back to it (N, 5, one a row)."""
    x, y, z = p.T
    names = {n: i for i, n in enumerate(cloth.PIECES)}
    label = np.array(label)
    cape = label == names['cape']
    lip = np.where(x > 0.0, 1.395, np.where(x < -0.33, 1.40, 1.345))  # the cape's lower edge before, on either side of the mask
    label[cape & (z > 0.05) & (y < lip)] = names['robe']
    crease = np.where(x > 0.0, 1.10 + 0.5 * x, 1.02 - 0.85 * x) + 0.015  # behind: the robe's own silk goes up under the cape's edge as far as this,
    label[cape & (z <= 0.05) & (y < crease) & (z > -0.345 + 0.35 * np.abs(x))] = names['robe']  # and lies nearer in than it
    left = label == names['sleeveL']
    label[left & (x < 0.475) & (z < 0.30) & (y < 1.12)] = names['robe']  # his left flank, under the arm
    label[left & (x < 0.55) & (z < 0.27) & (y < 0.98)] = names['robe']
    return np.eye(len(cloth.PIECES))[label]


def _along(p, t, share, rounds=70):
    """The shares drawn smooth along the skin, all but stopped where it folds inward, as cloth._walk's are: a cut between two then runs
    clean where the silk is smooth, and stays in the crease where there is one."""
    from scipy.sparse import coo_matrix, diags
    n = _normals(p, t)
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])
    e = np.unique(np.sort(e, 1), axis=0)
    d = p[e[:, 1]] - p[e[:, 0]]
    fold = np.clip(-((n[e[:, 1]] - n[e[:, 0]]) * d).sum(1) / (np.linalg.norm(d, axis=1) + 1e-9), 0.0, 2.0)
    w = np.exp(-cloth.CREASE * fold) + 0.002
    a = coo_matrix((np.r_[w, w], (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (len(p), len(p))).tocsr()
    step = diags(1.0 / np.asarray(a.sum(1)).ravel()) @ a
    for _ in range(rounds):
        share = 0.4 * share + 0.6 * (step @ share)
    return share


def _trimmed(p, t):
    """The mask without what hangs loose at its rim: the cord under its hinder hem, which stood off it in a loop when he bowed, and the
    threads and teeth of the cut along its sides, through which the light came. The fringe of its fall is left as it is."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import dijkstra

    def far(p, t, start):  # along the silk
        e = np.unique(np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1), axis=0)
        long = np.linalg.norm(p[e[:, 0]] - p[e[:, 1]], axis=1)
        both = coo_matrix((np.r_[long, long], (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (len(p), len(p))).tocsr()
        return np.minimum(dijkstra(both, indices=start, min_only=True), 9.0)
    low, left, right = CORD
    along = far(p, t, [int(np.linalg.norm(p - low, axis=1).argmin())])
    p, t = _whole(*clipped(p, t, along - np.where(p[:, 0] > low[0], left, right))[:2])
    broad = np.flatnonzero(far(p, t, rim(p, t)[0]) > TEETH)
    keep = np.where(p[:, 2] < 0.28, 1.6 * TEETH - far(p, t, broad), 1.0)
    return _whole(*clipped(p, t, keep)[:2])


def _thumbless(p, label):
    """The covered thumbs drawn up into the glove each springs from."""
    p = np.array(p, float)
    for name, root, tip in THUMBS:
        a, b = np.asarray(root), np.asarray(tip)
        along = (p - a) @ (b - a) / ((b - a) @ (b - a))
        own = (label == cloth.PIECES.index(name)) & (along > 0.05) & (segment(p, a, b + 0.3 * (b - a)) < 0.047)
        on = a + along[:, None] * (b - a)
        kept = a + (0.05 + 0.04 * (along - 0.05) - 0.12 * smooth(0.05, 1.0, along))[:, None] * (b - a)
        p[own] = (kept + (p - on) * 0.8)[own]
    return p


def _filled(p, t, q, share):
    """The covered paws filled out: the silk of each stands FULLER off what it lay on, fading at the cuff."""
    n = _normals(q, t)
    for side, name in ((1.0, 'sleeveL'), (-1.0, 'sleeveR')):
        own = share[:, cloth.PIECES.index(name)] > 0.5
        low = smooth(1.0, 0.92, p[:, 1]) * smooth(0.18, 0.26, p[:, 2]) * own
        q = q + n * (FULLER * low)[:, None]
    return q


def _normals(p, t):
    fn = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    n = np.zeros_like(p, dtype=float)
    for i in range(3):
        np.add.at(n, t[:, i], fn)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)


def clipped(p, t, g, more=()):
    """The part of a mesh where `g`, a number a point, is above nought, cut clean through its triangles: points, triangles, then each of
    `more` (arrays a point) carried along."""
    into = g[t] > 0.0
    count = into.sum(1)
    odd = np.where(count == 1, into.argmax(1), (~into).argmax(1))  # the corner that lies alone on its side
    turned = np.stack([t[np.arange(len(t)), (odd + k) % 3] for k in range(3)], 1)
    one, two = turned[count == 1], turned[count == 2]
    edges = np.concatenate([one[:, [0, 1]], one[:, [0, 2]], two[:, [0, 1]], two[:, [0, 2]]])
    pairs, back = np.unique(np.sort(edges, 1), axis=0, return_inverse=True)
    ga, gb = g[pairs[:, 0]], g[pairs[:, 1]]
    f = np.clip(ga / np.where(np.abs(ga - gb) < 1e-12, 1e-12, ga - gb), 0.0, 1.0)
    new = back.reshape(-1) + len(p)
    k, m = len(one), len(two)
    ab1, ac1, ab2, ac2 = new[:k], new[k:2 * k], new[2 * k:2 * k + m], new[2 * k + m:]
    tris = np.concatenate([t[count == 3], np.stack([one[:, 0], ab1, ac1], 1), np.stack([ab2, two[:, 1], two[:, 2]], 1), np.stack([ab2, two[:, 2], ac2], 1)])
    used, local = np.unique(tris, return_inverse=True)
    out = [local.reshape(-1, 3)]
    for a in (p, *more):
        a = np.asarray(a, float)
        cut = a[pairs[:, 0]] + (a[pairs[:, 1]] - a[pairs[:, 0]]) * (f[:, None] if a.ndim > 1 else f)
        out.append(np.concatenate([a, cut])[used])
    return (out[1], out[0], *out[2:])


def _whole(p, t, least=0.03):
    """A sheet without its crumbs: the connected parts that hold at least `least` of its triangles."""
    label = _parts(p, t)
    count = np.bincount(label[t[:, 0]])
    keep = (count >= least * len(t))[label[t[:, 0]]]
    used, local = np.unique(t[keep], return_inverse=True)
    return p[used], local.reshape(-1, 3)


def _parts(p, t):
    """The connected part each point lies on."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]]])
    return connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(p), len(p))), directed=False)[1]


def _joined(sheets):
    at, points, tris = 0, [], []
    for p, t in sheets:
        points.append(p)
        tris.append(t + at)
        at += len(p)
    p, t = np.concatenate(points), np.concatenate(tris)
    first, inverse = np.unique(np.round(p / 2e-5).astype(np.int64), axis=0, return_index=True, return_inverse=True)[1:]
    t = inverse.reshape(-1)[t]
    return p[first], t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]


def rim(p, t):
    """The points of a sheet's open edges, and those edges (pairs)."""
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])
    _, first, count = np.unique(np.sort(e, 1), axis=0, return_index=True, return_counts=True)
    open_ = e[first[count == 1]]
    return np.unique(open_), open_


def _tucked(p, t, share, robe):
    """The strip of silk the robe has under a sleeve's hinder edge, where the two were one smooth cloth: turned in toward the lump."""
    from scipy.spatial import cKDTree
    names = cloth.PIECES.index
    edge = robe[0][rim(*robe)[0]]
    edge = edge[(edge[:, 2] < 0.10) & (np.abs(edge[:, 0]) > 0.36)]
    sleeve = np.maximum(share[:, names('sleeveL')], share[:, names('sleeveR')])
    other = np.maximum(share[:, names('cape')], share[:, names('mask')])
    mine = share[:, names('robe')] - np.delete(share, names('robe'), 1).max(1)
    q, f, over = clipped(p, t, -mine, (sleeve - other,))[:3]  # (all that is not the robe's, cut where the robe was cut, so that the two are one)
    far = cKDTree(edge).query(q)[0]
    q, f, far = clipped(q, f, np.where((over > 0.0) & (q[:, 2] < 0.14), 1.0 - far / TUCK[0], -1.0), (far,))
    into = TUCK[1] * smooth(0.0, TUCK[0], far)
    out = q[:, [0, 2]] - AXIS
    out /= np.linalg.norm(out, axis=1, keepdims=True)
    return q - np.stack([out[:, 0] * into, 0.3 * into, out[:, 1] * into], 1), f


def _angle(p):
    """Each point's angle about the lump's middle: nought ahead, growing toward his left, radians."""
    return np.arctan2(p[:, 0] - AXIS[0], p[:, 2] - AXIS[1])


def _open_below(p, t):
    """The robe without the floor Tripo closed it with: a skirt let down or flung out would show it."""
    turns = 72
    r = np.hypot(p[:, 0] - AXIS[0], p[:, 2] - AXIS[1])
    a = np.round(_angle(p) / (2 * np.pi) * turns).astype(int) % turns
    low = p[:, 1] < 0.10
    hem = np.zeros(turns)
    np.maximum.at(hem, a[low], r[low])
    n = _normals(p, t)
    under = (p[:, 1] < 0.16) & (r < hem[a] - 0.05) & ((n[:, 1] < -0.35) | (r < hem[a] * 0.62))
    keep = ~under[t].any(1)
    return _whole(p, t[keep])


def _girth(sheets):
    """How far out the under-robe lies, by height and angle: just within what lies over it, straight across behind the sleeves."""
    from scipy.ndimage import gaussian_filter1d, minimum_filter
    turns, step = 96, 0.025
    levels = np.arange(UNDER['low'], UNDER['high'] + step, step)
    near = np.full((len(levels), turns), np.inf)
    for name in ('robe', 'cape', 'mask'):
        p = sheets[name][0]
        r = np.hypot(p[:, 0] - AXIS[0], p[:, 2] - AXIS[1])
        i = np.round((p[:, 1] - UNDER['low']) / step).astype(int)
        j = np.round(_angle(p) / (2 * np.pi) * turns).astype(int) % turns
        ok = (i >= 0) & (i < len(levels))
        np.minimum.at(near, (i[ok], j[ok]), r[ok])
    near = minimum_filter(near, size=(3, 3), mode=('nearest', 'wrap'))
    a = np.arange(turns) * 2 * np.pi / turns
    flank = np.where(np.cos(a) > 0.0, 0.47, 0.50)  # (behind a sleeve it goes no farther out than this, sideways)
    side = np.where(np.abs(np.sin(a)) > 0.55, flank / np.maximum(np.abs(np.sin(a)), 1e-6), np.inf)
    out = np.zeros_like(near)
    for i in range(len(levels)):
        row = np.minimum(near[i], side)
        have = np.isfinite(row)
        out[i] = np.interp(np.arange(turns), np.flatnonzero(have), row[have], period=turns)
    out = gaussian_filter1d(gaussian_filter1d(out, 1.6, axis=1, mode='wrap'), 1.3, axis=0, mode='nearest')
    return levels, a, out - UNDER['in']


def _far(girth, y, a):
    """The under-robe's distance from the middle at heights `y` and angles `a`."""
    from scipy.ndimage import map_coordinates
    levels, turns, out = girth
    i = (np.clip(y, levels[0], levels[-1]) - levels[0]) / (levels[1] - levels[0])
    j = (a / (2 * np.pi) * len(turns)) % len(turns)
    return map_coordinates(np.concatenate([out, out[:, :1]], 1), [i, j], order=1, mode='nearest')


def _under(girth):
    """The robe under the robe, up to the neck: rings of points in shallow pleats, facing out."""
    y = np.linspace(UNDER['low'], UNDER['high'], UNDER['levels'])
    b = np.arange(UNDER['round']) * 2 * np.pi / UNDER['round']
    grid = np.stack([_far(girth, np.full(len(b), v), b) for v in y])
    pleat = 0.5 + 0.5 * np.cos(UNDER['pleats'] * b + 1.4 * np.sin(2 * b))
    grid = grid - UNDER['deep'] * pleat[None, :] * smooth(UNDER['high'], 1.2, y)[:, None]
    neck = smooth(1.52, UNDER['high'], y)[:, None]
    grid = np.minimum(grid, grid * (1.0 - neck) + UNDER['neck'] * neck)
    p = np.stack([AXIS[0] + grid * np.sin(b)[None], np.repeat(y[:, None], len(b), 1), AXIS[1] + grid * np.cos(b)[None]], -1).reshape(-1, 3)
    n, t = UNDER['round'], []
    for i in range(len(y) - 1):
        for j in range(n):
            q, r = i * n + j, i * n + (j + 1) % n
            t += [(q, r, q + n), (r, r + n, q + n)]
    return p, np.asarray(t)


def _yoke(girth):
    """The cape under the mask: rings from under its own edge up to the neck, closed over it, facing out."""
    b = np.arange(YOKE['round']) * 2 * np.pi / YOKE['round']
    y = np.asarray(YOKE['levels'])
    grid = np.stack([_far(girth, np.full(len(b), v), b) for v in y]) + YOKE['out']
    p = np.stack([AXIS[0] + grid * np.sin(b)[None], np.repeat(y[:, None], len(b), 1), AXIS[1] + grid * np.cos(b)[None]], -1).reshape(-1, 3)
    n, t = YOKE['round'], []
    for i in range(len(y) - 1):
        for j in range(n):
            q, r = i * n + j, i * n + (j + 1) % n
            t += [(q, r, q + n), (r, r + n, q + n)]
    top = len(p) - n
    p = np.concatenate([p, [p[top:].mean(0) + [0.0, 0.025, 0.0]]])
    t += [(top + j, top + (j + 1) % n, len(p) - 1) for j in range(n)]
    return p, np.asarray(t)


def _drawn(p, t, robe, girth):
    """The robe's sides drawn in where a sleeve covered them: an arm that comes away from him leaves no hollow behind it."""
    from scipy.spatial import cKDTree
    edge = robe[0][rim(*robe)[0]]
    edge = edge[(edge[:, 2] < 0.10) & (np.abs(edge[:, 0]) > 0.36)]
    d = cKDTree(edge).query(p)[0]
    share = smooth(*DRAWN, d) * smooth(0.40, 0.98, p[:, 1])
    q = p[:, [0, 2]] - AXIS
    r = np.maximum(np.linalg.norm(q, axis=1), 1e-6)
    to = np.minimum(r, _far(girth, p[:, 1], _angle(p)) + 0.012)
    out = np.array(p)
    out[:, [0, 2]] = AXIS + q * (1.0 + (to / r - 1.0) * share)[:, None]
    return out, t


def _evened(p, t):
    """The robe's finest crumples smoothed, most at the hem: they took the triangles its folds want."""
    from scipy.sparse import coo_matrix, diags
    e = np.unique(np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1), axis=0)
    ends, open_ = rim(p, t)
    on = np.zeros(len(p), bool)
    on[ends] = True
    e = np.concatenate([e[~on[e].any(1)], open_, e[on[e[:, 0]] & ~on[e[:, 1]]][:, [1, 0]], e[on[e[:, 1]] & ~on[e[:, 0]]]])
    both = np.concatenate([e, e[:, ::-1]])
    both = both[~(on[both[:, 0]] & ~on[both[:, 1]])]  # (a point of the open edge is drawn by its neighbours on that edge alone)
    a = coo_matrix((np.ones(len(both)), (both[:, 0], both[:, 1])), shape=(len(p), len(p))).tocsr()
    a.data[:] = 1.0
    step = diags(1.0 / np.maximum(np.asarray(a.sum(1)).ravel(), 1.0)) @ a
    low = smooth(0.42, 0.22, p[:, 1])[:, None]
    q = np.array(p)
    for k in range(EVEN[1]):
        hold = low if k >= EVEN[0] else 1.0
        q += 0.5 * hold * (step @ q - q)
    q[:, 1] = np.maximum(q[:, 1], 0.0)
    return q, t


def _loop(p, t):
    """A sheet's longest open edge as a ring of its points, in order."""
    after = {}
    for a, b in rim(p, t)[1]:
        after.setdefault(int(a), []).append(int(b))
    best, seen = [], set()
    for start in after:
        if start in seen:
            continue
        ring, at = [], start
        while at in after and at not in seen:
            seen.add(at)
            ring.append(at)
            at = next((b for b in after[at] if b not in seen), -1)
        if len(ring) > 1 and np.linalg.norm(np.diff(p[ring], axis=0), axis=1).sum() > (np.linalg.norm(np.diff(p[best], axis=0), axis=1).sum() if best else 0.0):
            best = ring
    return np.asarray(best)


def _inside(ring, q):
    """Which points of the plane lie within a closed ring of them."""
    a, b = ring, np.roll(ring, -1, axis=0)
    over = (a[None, :, 1] > q[:, None, 1]) != (b[None, :, 1] > q[:, None, 1])
    rise = np.where(b[:, 1] == a[:, 1], 1e-9, b[:, 1] - a[:, 1])
    cross = a[None, :, 0] + (q[:, None, 1] - a[None, :, 1]) * (b[:, 0] - a[:, 0])[None] / rise[None]
    return ((over & (q[:, None, 0] < cross)).sum(1) % 2).astype(bool)


def _wall(p, t, side, step=0.05):
    """A sleeve's inner side: a skin drawn across its open edge, slack toward the body: points, triangles, facing in."""
    from scipy.spatial import Delaunay
    ring = p[_loop(p, t)]
    length = np.r_[0.0, np.cumsum(np.linalg.norm(np.diff(ring, axis=0), axis=1))]
    at = np.arange(0.0, length[-1], step)
    ring = np.stack([np.interp(at, length, ring[:, k]) for k in range(3)], 1)
    flat = ring[:, [2, 1]]
    lo, hi = flat.min(0), flat.max(0)
    gx, gy = np.meshgrid(np.arange(lo[0], hi[0], step * 1.4), np.arange(lo[1], hi[1], step * 1.4))
    mid = np.stack([gx.ravel(), gy.ravel()], 1)
    far = np.min(np.linalg.norm(mid[:, None] - flat[None], axis=2), axis=1)
    mid = mid[_inside(flat, mid) & (far > step * 0.7)]
    both = np.concatenate([flat, mid])
    tri = Delaunay(both).simplices
    tri = tri[_inside(flat, both[tri].mean(1))]
    x = np.concatenate([ring[:, 0], np.zeros(len(mid))])
    w = 1.0 / np.maximum(np.linalg.norm(mid[:, None] - flat[None], axis=2), 1e-3) ** 3
    deep = np.min(np.linalg.norm(mid[:, None] - flat[None], axis=2), axis=1)
    x[len(ring):] = (w @ ring[:, 0]) / w.sum(1) - side * 0.35 * deep
    q = np.stack([x, both[:, 1], both[:, 0]], 1)
    n = np.cross(q[tri[:, 1]] - q[tri[:, 0]], q[tri[:, 2]] - q[tri[:, 0]])
    turn = n[:, 0] * side > 0.0  # (its face is toward the body)
    tri[turn] = tri[turn][:, ::-1]
    return q, tri


def _lining(p, t):
    """The cape's inner side: its own sheet, few triangles, a finger in and turned about."""
    import mesh_ops
    q, f = mesh_ops.decimate(p, t, LINING)
    return q - _normals(q, f) * 0.012, f[:, ::-1]


def shell(*names):
    """Tripo's shell, only the triangles of these garments (cloth.PIECES): a tripo.Body to take their own colour from, and no neighbour's."""
    from scipy.spatial import cKDTree
    if names not in _shells:
        body = copy.copy(cloth.made())
        d = made()
        label = d['label'][cKDTree(d['plain']).query(body.P)[1]]
        want = np.isin(label, [cloth.PIECES.index(n) for n in names])
        keep = want[body.T].sum(1) >= 2
        body.T = body.T[keep]
        body.UV = np.asarray(body.UV).reshape(-1, 3, 2)[keep]
        body._tree = body._tris = None
        _shells[names] = body
    return _shells[names]
