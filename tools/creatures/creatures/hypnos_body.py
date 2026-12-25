"""
Hypnos's body made one (docs/creature_models/hypnos.md): the "slight black-clad body" and the "godlike head" of the tale ("Hypnos") were two
generations of Tripo AI, and are joined here. The coated body's own plainer head is cut off at its high collar; the marble faun's head
takes its place, a little larger than life, its thick neck slimmed and carried down into the collar on a column of its own; the coat, which
Tripo made open down the front, is lapped over and closed, so that no one looks through it at his legs. Both are drawn again from their
distance fields (tripo_field.py), each kept in its work folder by a key of what made it, and brought to triangles here, piece by piece,
so that the face and the hands have their share.

The hands are shells of their own too (hypnos_hands.py), and the lips are cut apart (hypnos_mouth.py).

    placed(P)          the head's points as Tripo made them, set on the body
    coat(), head()     each the Tripo body itself, moved as its mesh is: what the weights and the page are read from
    joined()           the whole mesh: points, triangles, which shell each point is of (PARTS)
    sharpened(P, T)    the points moved so that the builder's smoothing gives them back as they were
"""

from __future__ import annotations

import hashlib
import os

import numpy as np

import tripo
import tripo_field

HERE = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(os.path.dirname(HERE), 'build')

COAT = 2.0  # the coated body as made, its own head and all, metres: the shoulders' line at 1.6
SIZE = 0.375  # the head: Tripo's one unit to metres (about 1.12 of a man's as tall as he is)
TOP = 2.045  # the top of the locks (his crown of poppies stands to HEIGHT)
AHEAD = 0.028  # the head set this far forward of its own middle, over the collar
FOOT = 1.605  # where the neck's column ends, in the collar
NAPE = 1.762  # the hair's lower edge behind: under it the neck is the column's own
VOXEL = {'coat': 0.003, 'head': 0.0022}
TRIS = {'coat': 4960, 'head': 6420, 'hand': 620}  # each piece's share of the budget (hypnos.TRIS less the poppies' and the mouth's)

COLLAR = np.array([-0.007, 0.012])  # the collar's middle (x, z) as made
WIDER = 1.15  # the collar opened by this much for a neck that carries such a head
INSIDE = (0.0655, 0.063, 0.069)  # the opening within the collar: half across, behind its middle and before it


def smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def unit(y):
    """A height of the head as Tripo made it (0 to 1) in the world."""
    return TOP - SIZE * (1.0 - np.asarray(y, float))


def placed(P):
    """The head's points as Tripo made them, set on the body: grown, moved, and the neck slimmed about its own axis (behind the beard,
    from under the jaw down)."""
    P = np.asarray(P, float)
    slim = 1.0 - 0.26 * smooth(0.36, 0.16, P[:, 1]) * smooth(0.25, 0.05, P[:, 2])
    out = np.empty_like(P)
    out[:, 0] = P[:, 0] * slim * SIZE
    out[:, 1] = unit(P[:, 1])
    out[:, 2] = (-0.06 + (P[:, 2] + 0.06) * slim) * SIZE + AHEAD
    return out


def rim(z):
    """The height of the collar's edge: higher behind, sloping to the throat (z as the opened collar has it)."""
    z0 = COLLAR[1] + (np.asarray(z, float) - COLLAR[1]) / WIDER
    return np.minimum(1.7054 - 0.36 * z0, 1.725)


def _opening(g):
    """The distance outside the opening within the collar (negative inside)."""
    x, z = g[:, 0] - COLLAR[0], g[:, 2] - COLLAR[1]
    deep = np.where(z < 0.0, INSIDE[1], INSIDE[2])
    return (np.hypot(x / INSIDE[0], z / deep) - 1.0) * INSIDE[1]


def cut_away(g):
    """The distance outside what is taken off the coated body: all above the collar's edge, and what fills the collar (negative inside)."""
    above = rim(g[:, 2]) - g[:, 1]
    floor = 1.602 + 0.052 * smooth(-0.02, 0.055, g[:, 2])  # (higher before, where the collar's foot is thin)
    well = np.maximum(_opening(g), floor - g[:, 1])
    about = (1.0 - np.hypot((g[:, 0] - COLLAR[0]) / 0.0895, (g[:, 2] - COLLAR[1] - 0.001) / 0.0915)) * 0.0895
    fringe = np.maximum(about, 1.678 - g[:, 1])  # (the locks Tripo ran into the collar's edge, spread out past it)
    return np.minimum(np.minimum(above, well), fringe)


def _lap(g):
    """The distance to the strip that closes the coat's front: from the left skirt's free edge across to the right skirt's fold."""
    y = np.clip(g[:, 1], 0.368, 0.95)
    u = y / COAT
    a = np.stack([0.021 - (u - 0.19) * 0.0975 + 0.006, np.full(len(g), 0.0765)], 1) * COAT
    b = np.stack([-0.060 + (u - 0.19) * 0.055, 0.0705 - (u - 0.19) * 0.035], 1) * COAT
    d = b - a
    q = g[:, [0, 2]] - a
    t = np.clip((q * d).sum(1) / (d * d).sum(1), 0.0, 1.0)
    side = np.linalg.norm(q - t[:, None] * d, axis=1) - 0.0056
    return np.maximum(side, np.maximum(0.368 - g[:, 1], g[:, 1] - 0.95))


def _column(g):
    """The distance to the neck's column, from within the skull, where it spreads, down into the collar, where it draws in."""
    y = np.clip(g[:, 1], FOOT, NAPE + 0.05)
    k = smooth(FOOT, 1.70, y)
    wide = 1.0 + 0.14 * smooth(NAPE - 0.035, NAPE + 0.03, y)
    x, z = g[:, 0] / ((0.045 + 0.0145 * k) * wide), (g[:, 2] - (0.0045 * k - 0.004)) / ((0.039 + 0.0115 * k) * wide)
    side = (np.hypot(x, z) - 1.0) * 0.05
    return np.maximum(side, np.maximum(FOOT - g[:, 1], g[:, 1] - NAPE - 0.05))


def _blend(a, b, k):
    """Two shapes made one, the crease between them filled over `k` metres."""
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0.0, 1.0)
    return b + (a - b) * h - k * h * (1.0 - h)


def _field(work, name, body):
    """The signed distance to `body`, closed, on a grid of VOXEL (kept: the slow step): the grid's low corner, the values. Measured only
    within a few voxels of its skin; what lies further is outside if it can be reached from the grid's corner, and inside if not."""
    from scipy import ndimage
    voxel = VOXEL[name]
    tag = hashlib.sha1(repr((voxel, body.P.shape, round(float(np.abs(body.P).sum()), 3))).encode()).hexdigest()[:12]
    path = os.path.join(BUILD, work, f'field_{name}_{tag}.npz')
    if os.path.exists(path):
        d = np.load(path)
        return d['lo'], d['values']
    Q, _, N = tripo_field.closed(*body.welded(), voxel * 0.5)
    lo, hi = Q.min(0) - 6 * voxel, Q.max(0) + 6 * voxel
    if name == 'head':
        lo[1] = min(lo[1], FOOT - 6 * voxel)
    else:
        hi[1] = 1.76
    n = tuple(np.ceil((hi - lo) / voxel).astype(int) + 1)
    at = np.round((Q - lo) / voxel).astype(int)
    at = at[np.all((at >= 0) & (at < n), axis=1)]
    near = np.zeros(n, bool)
    near[tuple(at.T)] = True
    near = ndimage.binary_dilation(near, np.ones((3, 3, 3), bool), iterations=4)
    values = np.full(n, 0.03, np.float32)
    values[near] = tripo_field.signed(Q, N, lo + np.argwhere(near) * voxel)
    away, count = ndimage.label(~near)
    outside = away[0, 0, 0]
    values[(away != outside) & (away > 0)] = -0.03
    np.savez(path, lo=lo, values=values)
    return lo, values


def _drawn(work, name, body, key, edits):
    """`body`'s field edited, each of `edits` taking (the field, its low corner, the voxel) and giving the field, and its surface drawn again
    (as tripo_shaped.shaped, but left at the height it stands): points, quads."""
    import sdf
    voxel = VOXEL[name]
    tag = hashlib.sha1(repr((key, voxel, body.P.shape, round(float(np.abs(body.P).sum()), 3))).encode()).hexdigest()[:12]
    path = os.path.join(BUILD, work, f'drawn_{name}_{tag}.npz')
    if os.path.exists(path):
        d = np.load(path)
        return d['P'], d['Q']
    lo, values = _field(work, name, body)
    for edit in edits:
        values = edit(values, lo, voxel)
    pts, quads = tripo_field.largest(*sdf.surface_nets(values, lo, voxel))
    np.savez(path, P=pts, Q=quads)
    return pts, quads


def _slabs(values, lo, voxel, fn):
    """`fn(the values, their places)` over the grid, a slab at a time (the coat's has some fourteen million points)."""
    out = np.empty_like(values)
    for i in range(len(values)):
        g = tripo_field.grid(lo + [i * voxel, 0.0, 0.0], (1, *values.shape[1:]), voxel)
        out[i] = fn(values[i].reshape(-1), g).reshape(values.shape[1:])
    return out


def _closed_by(f, voxel, r):
    """The field with every gap narrower than twice `r` filled (the shape grown by it, and drawn in again)."""
    from scipy import ndimage
    grown = f > r  # (outside the shape grown)
    d = ndimage.distance_transform_edt(~grown) * voxel  # inside it: how far to its edge
    closed = ndimage.gaussian_filter(np.where(grown, 0.5 * voxel, -d + r + 0.5 * voxel).astype(np.float32), 0.8)
    return np.minimum(f, closed)


def _untunnelled(f, voxel, cells):
    """The field with its small tunnels filled: in each slice, along each axis in turn, every hole of fewer than `cells` cells."""
    from scipy import ndimage
    f = f.copy()
    for axis in (0, 1, 2):
        g = np.moveaxis(f, axis, 0)
        for i in range(len(g)):
            empty, n = ndimage.label(g[i] > 0.0)
            if n < 2:
                continue
            size = np.bincount(empty.reshape(-1))
            size[0] = cells
            for e in np.unique(np.concatenate([empty[0], empty[-1], empty[:, 0], empty[:, -1]])):
                size[e] = cells
            g[i][size[empty] < cells] = -0.4 * voxel
    return f


def _bare(u):
    """How much a point of the head (in Tripo's units) is of the bare face or the neck, where no hair is."""
    wide = np.interp(u[:, 1], [0.12, 0.2, 0.26, 0.36, 0.45, 0.62, 0.74, 0.82, 0.86], [0.0, 0.1, 0.16, 0.215, 0.245, 0.245, 0.2, 0.1, 0.0])
    face = smooth(0.03, -0.015, np.abs(u[:, 0]) - wide) * smooth(0.06, 0.13, u[:, 2])
    neck = smooth(0.36, 0.3, u[:, 1]) * smooth(0.12, 0.06, u[:, 2])
    return np.maximum(face, neck)


SKULL = (0.0, 0.52, -0.05)  # the middle the hair is seen from, in Tripo's units


def _outer():
    """How far the head's skin stands from its middle in every direction, to the outermost curl: a map a degree across, and its reader."""
    from scipy import ndimage
    raw = tripo.Body('hypnos_head', 1.0)
    q = raw.P[raw.P[:, 1] > 0.03] - SKULL
    r = np.linalg.norm(q, axis=1)
    lat = np.degrees(np.arccos(np.clip(q[:, 1] / r, -1, 1)))
    lon = np.degrees(np.arctan2(q[:, 0], q[:, 2])) % 360.0
    out = np.zeros((181, 360))
    np.maximum.at(out, (np.round(lat).astype(int), np.round(lon).astype(int) % 360), r)
    out = np.where(out > 0, out, ndimage.maximum_filter(out, 5, mode=('nearest', 'wrap')))
    out = ndimage.gaussian_filter(out, 0.7, mode=('nearest', 'wrap'))

    def read(u):
        d = u - SKULL
        rr = np.maximum(np.linalg.norm(d, axis=1), 1e-9)
        a, b = np.degrees(np.arccos(np.clip(d[:, 1] / rr, -1, 1))), np.degrees(np.arctan2(d[:, 0], d[:, 2])) % 360.0
        return rr - ndimage.map_coordinates(out, [a, b], order=1, mode='grid-wrap')
    return read


_KEPT = {}


def coat():
    """The coated body as Tripo made it, its collar opened (read once)."""
    if 'coat' not in _KEPT:
        b = tripo.Body('hypnos', COAT)
        for a in (b.P, b.head, b.tail):
            a[:, 0] -= 0.004  # (its rig stands that far to its left of the middle)
        k = 1.0 + (WIDER - 1.0) * smooth(1.6, 1.68, b.P[:, 1]) * smooth(0.2, 0.12, np.abs(b.P[:, 0]))
        b.P[:, 0] = COLLAR[0] + (b.P[:, 0] - COLLAR[0]) * k
        b.P[:, 2] = COLLAR[1] + (b.P[:, 2] - COLLAR[1]) * k
        _KEPT['coat'] = b
    return _KEPT['coat']


def head():
    """The head as Tripo made it, set on the body (read once)."""
    if 'head' not in _KEPT:
        b = tripo.Body('hypnos_head', 1.0)
        b.P = placed(b.P)
        b.k = SIZE
        _KEPT['head'] = b
    return _KEPT['head']


CLEAR = 0.745  # a height under the finger tips, where nothing touches the skirt


def _handless(f, g):
    """The coat's field without Tripo's hands: whatever is nearest their pale skin taken away, and what they ran into the skirt with, the
    cloth made whole there; and each sleeve hollowed about the hand set in it (hypnos_hands.py), 4 mm clear of it."""
    import hypnos_hands
    near = (np.abs(g[:, 0]) > 0.12) & (g[:, 1] > CLEAR + 0.006) & (g[:, 1] < 1.01) & (f < 0.029)
    if not near.any():
        return f
    out = f.copy()
    q = g[near]
    mine = np.where(_by_skin(q), np.maximum(out[near], 0.004), out[near])
    hand = hypnos_hands.field(q * [np.sign(q[0, 0]), 1.0, 1.0])
    mine = np.maximum(mine, -np.maximum(hand - 0.004, q[:, 1] - 0.975))
    past = np.hypot(q[:, 0], q[:, 2]) - _skirt(q)
    beside = np.maximum(CLEAR + 0.008 - q[:, 1], q[:, 1] - 0.925)
    mine = np.maximum(mine, np.minimum(past - 0.002, -beside))
    touched = np.maximum(np.maximum(CLEAR + 0.012 - q[:, 1], q[:, 1] - 0.9), np.maximum(-0.05 - q[:, 2], q[:, 2] - 0.13))
    cloth = np.maximum(np.abs(past + 0.0045) - 0.0045, touched)
    out[near] = np.minimum(mine, _blend(mine, cloth, 0.005))
    return out


def _skirt(q):
    """How far the skirt's outline stands from the axis at each point's height and bearing: measured at CLEAR, and drawn in as a cone from
    there up."""
    if 'skirt' not in _KEPT:
        lo, values = _field('hypnos', 'coat', coat())
        voxel = VOXEL['coat']
        level = values[:, int(round((CLEAR - lo[1]) / voxel)), :]
        turn = np.linspace(-np.pi, np.pi, 361)
        r = np.arange(0.08, 0.215, 0.001)
        i = np.round((r[:, None] * np.sin(turn) - lo[0]) / voxel).astype(int)
        k = np.round((r[:, None] * np.cos(turn) - lo[2]) / voxel).astype(int)
        inside = level[np.clip(i, 0, level.shape[0] - 1), np.clip(k, 0, level.shape[1] - 1)] < 0
        out = np.where(inside, r[:, None], 0.0).max(0)
        soft = np.stack([np.roll(out, n) for n in range(-3, 4)]).mean(0)
        _KEPT['skirt'] = (turn, soft)
    turn, out = _KEPT['skirt']
    return np.interp(np.arctan2(q[:, 0], q[:, 2]), turn, out) * (1.0 - 0.57 * (q[:, 1] - CLEAR))


def _by_skin(q):
    """Which points are nearest a pale triangle of Tripo's hands (either side)."""
    from scipy.spatial import cKDTree
    if 'skin' not in _KEPT:
        b = coat()
        c = b.P[b.T].mean(1)
        c = c[(np.abs(c[:, 0]) > 0.14) & (c[:, 1] > 0.74) & (c[:, 1] < 1.03)]
        lum = b.colour(c) @ np.array([0.2126, 0.7152, 0.0722])
        _KEPT['skin'] = (cKDTree(c), (lum > 0.2) & (c[:, 1] < 0.985))
    tree, light = _KEPT['skin']
    return light[tree.query(q, k=3)[1]].sum(1) >= 2


GAP = 0.0026  # half the least room left between a sleeve and the coat's side
PIT = 1.385  # the armpits, 15 cm under the shoulders: Tripo ran each sleeve and the coat's side into one from 1.30 up
FLANK = {1: (0.141, 0.143), -1: (0.156, 0.152)}  # and where the way between them goes on, across, at 1.28 and at PIT, by side


def _sleeves_free(f, lo, voxel):
    """The field with each sleeve parted again from the coat's side, which hang a few millimetres apart (closing the cloth's gaps ran them
    together): a thin way kept open along what lies as far from Tripo's arm as from the coat, and on straight up to the armpit (PIT)."""
    from scipy.spatial import cKDTree
    b = coat()
    of_arm = np.array([n[:2] in ('L_', 'R_') and any(k in n for k in ('arm', 'Elbow', 'Hand', 'Pinky', 'Ring', 'Mid', 'Index', 'Thumb')) for n in b.names])
    share = (np.asarray(b.SW) * of_arm[np.asarray(b.SI)]).sum(1)
    beside = (np.abs(b.P[:, 0]) > 0.10) & (b.P[:, 1] > 0.88) & (b.P[:, 1] < 1.36)
    arm, trunk = cKDTree(b.P[beside & (share > 0.5)]), cKDTree(b.P[beside & (share <= 0.5)])
    out = f.copy()
    j0, j1 = (int(round((y - lo[1]) / voxel)) for y in (0.925, PIT))
    for i in range(len(f)):
        x = lo[0] + i * voxel
        if not 0.10 < abs(x) < 0.27:
            continue
        over = np.interp(lo[1] + np.arange(j0, j1) * voxel, (1.28, PIT), FLANK[1 if x > 0 else -1]) - abs(x)  # (from the straight way)
        low = lo[1] + np.arange(j0, j1) * voxel < 1.285
        j, k = np.nonzero(np.where(low[:, None], np.abs(f[i, j0:j1]) < 0.02, (np.abs(over)[:, None] < 0.03) & (f[i, j0:j1] < 0.02)))
        g = lo + np.stack([np.full(len(j), i), j + j0, k], 1) * voxel
        a, t = np.minimum(arm.query(g)[0], 0.06), np.minimum(trunk.query(g)[0], 0.06)
        straight = smooth(1.285, 1.315, g[:, 1])
        off = np.abs(0.5 * (a - t) * (1.0 - straight) + over[j] * straight)
        off = np.where((g[:, 1] < 1.285) & ((a > 0.03) | (t > 0.03)), 9.0, off)
        out[i, j + j0, k] = np.maximum(out[i, j + j0, k], GAP * smooth(PIT, PIT - 0.012, g[:, 1]) - off)
    return out


def coat_dense():
    def cut(f, g):
        return _handless(np.maximum(np.minimum(f, _lap(g)), -cut_away(g)), g)
    return _drawn('hypnos', 'coat', coat(), 'coat 14',
                  (lambda f, lo, v: _slabs(f, lo, v, cut), lambda f, lo, v: _closed_by(f, v, 0.0042), lambda f, lo, v: _untunnelled(f, v, 60), _sleeves_free))


def _own(g):
    """Points of the world in the units the head was made in."""
    return np.stack([g[:, 0] / SIZE, 1.0 - (TOP - g[:, 1]) / SIZE, (g[:, 2] - AHEAD) / SIZE], 1)


def head_dense():
    from scipy import ndimage
    read = _outer()

    def plug(f, g):
        """The curls filled from behind (every hollow one hangs over), so that the hair is one solid mass deep-cut from without: four
        hundred loops held the collapse up."""
        u = _own(g)
        return np.minimum(f, read(u) * SIZE * 0.7 + 0.05 * _bare(u))

    def neck(f, g):
        under = np.maximum(g[:, 1] - NAPE, g[:, 2] - 0.045)  # what hangs behind the jaw under the hair's edge: tufts and Tripo's own neck
        stub = np.maximum(g[:, 1] - unit(0.12), g[:, 2] - 0.098)
        return _blend(np.maximum(f, -np.minimum(under, stub)), _column(g), 0.012)

    def rounded(f, lo, voxel):
        soft = ndimage.gaussian_filter(f, 1.7)
        ear = lambda u: smooth(0.09, 0.06, np.abs(u[:, 1] - 0.46)) * smooth(0.13, 0.1, np.abs(u[:, 2] + 0.05))  # noqa: E731
        share = _slabs(f, lo, voxel, lambda _, g: 1.0 - np.maximum(_bare(_own(g)), ear(_own(g))))
        return f + (soft - f) * share
    return _drawn('hypnos_head', 'head', head(), 'head 7',
                  (lambda f, lo, v: _slabs(f, lo, v, plug), lambda f, lo, v: _slabs(f, lo, v, neck), lambda f, lo, v: _untunnelled(f, v, 160), rounded,
                   lambda f, lo, v: _untunnelled(f, v, 160)))


PARTS = ('coat', 'head', 'handL', 'handR')  # the shells of the joined body, in the order `joined` lays them


def pieces():
    """The four shells, each brought to its share of the triangles with what the eye goes to spared: {name: (points, triangles)}."""
    import hypnos_hands
    import mesh_ops
    P, Q = coat_dense()
    low = mesh_ops.decimate(P, Q, TRIS['coat'], smooth=2, spare=np.where(P[:, 1] > 1.6, 0.35, 0.0), first=1.6)
    R, S = head_dense()
    u = _own(R)
    face = (u[:, 2] > 0.17) & (u[:, 1] > 0.2) & (u[:, 1] < 0.74) & (np.abs(u[:, 0]) < 0.235)
    top = mesh_ops.decimate(R, S, TRIS['head'], smooth=1, spare=np.where(face & (pale(head(), R, eyes=True) > 0.3), 1.0, 0.0), first=2.6)
    H, K = hypnos_hands.drawn()
    hand = mesh_ops.decimate(H, K, TRIS['hand'], smooth=1)
    return {'coat': low, 'head': top, 'handL': hand, 'handR': (hand[0] * [-1.0, 1.0, 1.0], hand[1][:, ::-1])}


def joined(raw=False):
    """The whole body: points, triangles, and which of PARTS each point is of: the lips cut apart (hypnos_mouth.py), the locks under the
    poppies pressed down (hypnos_crown.pressed; not yet, if `raw`). Kept."""
    import hypnos_crown
    import hypnos_mouth
    path = os.path.join(BUILD, 'hypnos', 'joined.npz')
    names = ('hypnos_body', 'hypnos_mouth', 'hypnos_hands', 'hypnos_crown')
    key = repr([(name, hashlib.sha1(open(os.path.join(HERE, name + '.py'), 'rb').read()).hexdigest()) for name in names])
    if 'joined' not in _KEPT and os.path.exists(path):
        d = np.load(path)
        if str(d['key']) == key:
            _KEPT['joined'] = {k: d[k] for k in ('raw', 'P', 'T', 'part')}
    if 'joined' not in _KEPT:
        made = pieces()
        made['head'] = hypnos_mouth.parted(*made['head'])
        at = np.cumsum([0] + [len(made[name][0]) for name in PARTS])
        P = np.concatenate([made[name][0] for name in PARTS])
        T = np.concatenate([np.asarray(made[name][1], int) + at[i] for i, name in enumerate(PARTS)])
        part = np.concatenate([np.full(len(made[name][0]), i) for i, name in enumerate(PARTS)])
        P = _throat(P, T, part)
        _KEPT['joined'] = {'raw': P, 'P': P, 'T': T, 'part': part}
        _KEPT['joined']['P'] = hypnos_crown.pressed(P, part)
        np.savez(path, key=key, **_KEPT['joined'])
    d = _KEPT['joined']
    return d['raw' if raw else 'P'], d['T'], d['part']


def _throat(P, T, part, rounds=14):
    """The jaw's underside run round into the throat: the head was Tripo's bust, its neck a post under a flat plate. What lies within some
    three centimetres of the crease between them, bare skin alone, drawn toward its neighbours a few times."""
    from scipy.sparse import coo_matrix, diags
    y, z = P[:, 1], P[:, 2]
    k = smooth(0.118, 0.092, z) * smooth(0.000, 0.022, z) * smooth(1.672, 1.688, y) * smooth(1.768, 1.748, y) * smooth(0.074, 0.056, np.abs(P[:, 0]))
    k = k * (part == PARTS.index('head')) * pale(head(), P)
    e = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), axis=1), axis=0)
    A = coo_matrix((np.ones(2 * len(e)), (e.reshape(-1), e[:, ::-1].reshape(-1))), shape=(len(P), len(P))).tocsr()
    A = diags(1.0 / np.maximum(np.asarray(A.sum(1)).reshape(-1), 1.0)) @ A
    for _ in range(rounds):
        P = P + (A @ P - P) * (0.6 * k)[:, None]
    return P


def sharpened(P, T, passes=2):
    """The points moved so that the builder's smoothing (Blender's, `passes` times: each point drawn a quarter of the way to the mean of its
    neighbours) gives back `P`: the shells come to it finished."""
    from scipy.sparse import coo_matrix, diags, identity
    from scipy.sparse.linalg import splu
    e = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), axis=1), axis=0)
    n = len(P)
    A = coo_matrix((np.ones(2 * len(e)), (e.reshape(-1), e[:, ::-1].reshape(-1))), shape=(n, n)).tocsr()
    many = np.asarray(A.sum(1)).reshape(-1)
    M = (0.75 * identity(n) + 0.25 * diags(1.0 / np.maximum(many, 1)) @ A).tocsc()
    solve = splu(M)
    out = P
    for _ in range(passes):
        out = solve.solve(out)
    return out


def pale(body, points, eyes=False):
    """How much of the skin's each point is, by the nearest texel of Tripo's (1 the marble, 0 the cloth or the hair); the eyes' black
    counted with it if `eyes`."""
    lum = body.colour(points) @ np.array([0.2126, 0.7152, 0.0722])
    out = smooth(0.16, 0.3, lum)
    if eyes:
        u = _own(np.asarray(points, float))
        ball = (np.abs(np.abs(u[:, 0]) - 0.135) < 0.075) & (np.abs(u[:, 1] - 0.56) < 0.045) & (u[:, 2] > 0.2)
        out = np.where(ball, 1.0, out)
    return out
