"""
The Great One's body made one (docs/creature_models/great_ones.md, Phase 16d). Three generations of Tripo AI are joined here: the gowned
dancer gives the trunk, the bare arms with their armlets and the hands; the second dancer, who stands on the balls of her bare feet, the
wrapped shins and the feet that the gown hides on the first; and the face of Ngranek, "those long narrow eyes and long-lobed ears, and
that thin nose and pointed chin" ("The Dream-Quest of Unknown Kadath"), its own head. The dancer's own head, and the six faces Tripo set
round the back of it, go with its neck; the head's long neck is shortened, and the fall of hair behind it cut away (great_ones_hair.py
lays it again in locks). The two are drawn as one distance field about the neck alone, so that the throat runs into the breast without a
seam, and what is drawn there is sewn to the body as Tripo made it; the breast is flattened to a dancer's, neither man's nor woman's, and
the forearms and the hands made longer than any man's.

    gowned(), head(), legs()    each the Tripo body itself, moved as its mesh is: what the weights and the page are read from
    trunk()                     the head, the neck, the arms and the bodice, closed under the belt: points, triangles
    leg(s)                      one leg from within the gown to the toes
"""

from __future__ import annotations

import hashlib
import os

import numpy as np

import mesh_sew
import tripo
import tripo_field

HERE = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(os.path.dirname(HERE), 'build')

K = 4.25  # the gowned body as made, its own head and all, metres: the shoulders at 3.35, the belt from 2.70 to 2.80
MOVE = np.array([0.0085, 0.0, -0.060])  # its middle brought over the ground's
SIZE = 1.263  # the head: Tripo's one unit to metres (0.50 from the chin to the top of the skull)
CHIN = (0.604, 3.72)  # the chin's height as made, and in the world
AHEAD = 0.074  # the head set this far forward of its own middle, over the neck

ARM = 1.12  # the forearms grown by so much along themselves
HAND = 1.25  # and the hands, every way
BREAST = 0.55  # how much of what stands out before the breastbone's own line is taken off
BELT = 0.6395  # the trunk is cut across here, at the belt's lower edge (a height as made)

LEG = 4.28  # the barefoot dancer as made: her knees come where the gowned one's are
BARE = 0.300  # her leg is cut across here, under her tunic's hem (a height as made), and carried on up into the gown
HIP = np.array([0.185, 2.43, 0.030])  # to here
KNEE = np.array([0.1505, 1.329, -0.0015])

DRAWN = 8  # bumped when how the neck is drawn changes: the kept file is made anew
VOXEL = 0.0022
BOX = ((-0.25, 3.33, -0.27), (0.25, 4.255, 0.345))  # where the neck and the head are drawn again
NECK = (np.array([0.0, 3.545, -0.030]), 0.188)  # what lies within this of the neck's foot is the drawn one's, the rest Tripo's own
TRIS = {'trunk': 8300, 'legL': 560, 'legR': 560}  # each part's share of the budget
_KEPT = {}


def smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


# ---- the three as Tripo made them, each set where it goes

def gowned():
    """The gowned dancer, its arms lengthened and its breast flattened (read once)."""
    if 'gowned' not in _KEPT:
        b = tripo.Body('great_ones', K)
        for a in (b.P, b.head, b.tail):
            a += MOVE
        _lengthened(b)
        b.P = _flattened(b.P)
        _KEPT['gowned'] = b
    return _KEPT['gowned']


def _lengthened(b):
    """Each forearm grown along itself from the elbow, and each hand from the wrist, by the share Tripo's rig gives each point of them."""
    fingers = [f + k for f in ('Thumb', 'Index', 'Mid', 'Ring', 'Pinky') for k in '123']
    for s in 'LR':
        elbow, wrist = b.at(s + '_Forearm').copy(), b.at(s + '_Hand').copy()
        along = (wrist - elbow) / np.linalg.norm(wrist - elbow)
        to = elbow + ARM * (wrist - elbow)

        def fore(p):
            return p + (ARM - 1.0) * ((p - elbow) @ along).clip(0.0)[..., None] * along

        def hand(p):
            return to + HAND * (p - wrist)
        parts = {fore: ('Forearm', 'ForearmTwist01', 'ForearmTwist02', 'ElbowShareBone'), hand: ('Hand', *fingers)}
        out = b.P.copy()
        for move, names in parts.items():
            idx = [b.names.index(f'{s}_{n}') for n in names]
            share = (b.SW * np.isin(b.SI, idx)).sum(1) / np.maximum(b.SW.sum(1), 1e-9)
            on = share > 1e-4
            out[on] += share[on, None] * (move(b.P[on]) - b.P[on])
        b.P = out
        for move, names in parts.items():
            for n in names:
                i = b.names.index(f'{s}_{n}')
                b.head[i], b.tail[i] = move(b.head[i]), move(b.tail[i])


def _flattened(P):
    """The breast drawn in to a dancer's: most of what stands out before the breastbone's own line, taken off."""
    y = P[:, 1] / K
    line = np.interp(y, (0.66, 0.70, 0.735, 0.77, 0.80, 0.815), (0.083, 0.079, 0.0745, 0.0655, 0.044, 0.034)) * K + MOVE[2]
    wide = np.sqrt(np.clip(1.0 - (P[:, 0] / (0.079 * K)) ** 2, 0.0, 1.0))
    base = MOVE[2] + (line - MOVE[2]) * (0.35 + 0.65 * wide)
    out = np.array(P)
    trunk = (np.abs(P[:, 0]) < 0.076 * K) * smooth(0.665, 0.70, y) * smooth(0.812, 0.795, y)
    out[:, 2] -= BREAST * trunk * np.maximum(P[:, 2] - base, 0.0)
    return out


def head():
    """The head as Tripo made it, set on the body (read once)."""
    if 'head' not in _KEPT:
        b = tripo.Body('great_ones_head', 1.0)
        b.P = placed(b.P)
        b.k = SIZE
        _KEPT['head'] = b
    return _KEPT['head']


def placed(P):
    """The head's points as Tripo made them, in the world."""
    return (np.asarray(P, float) - [0.0, CHIN[0], 0.0]) * SIZE + [0.0, CHIN[1], AHEAD]


def own(points):
    """Points of the world in the units the head was made in."""
    return (np.asarray(points, float) - [0.0, CHIN[1], AHEAD]) / SIZE + [0.0, CHIN[0], 0.0]


# ---- the neck drawn, and sewn to the body

def _near(name, body, lo, shape):
    """The signed distance to a Tripo body's skin on the grid, exact within a few voxels of it (kept)."""
    from scipy import ndimage
    path = os.path.join(BUILD, 'great_ones', f'near_{name}_{_tag()}.npy')
    if os.path.exists(path):
        return np.load(path).astype(np.float32)
    Q, N = _skin(body, BOX)
    at = np.round((Q - lo) / VOXEL).astype(int)
    at = at[np.all((at >= 0) & (at < shape), axis=1)]
    skin = np.zeros(shape, bool)
    skin[tuple(at.T)] = True
    out = ndimage.distance_transform_edt(~skin).astype(np.float32)  # (in voxels: near enough away from the skin)
    near = out < 7.0
    away, _ = ndimage.label(~near)
    out *= np.where((away != away[0, -1, 0]) & (away > 0), -VOXEL, VOXEL)
    share = smooth(3.5, 7.0, np.abs(out[near]) / VOXEL)
    exact = _off(Q, N, lo + np.argwhere(near) * VOXEL)
    out[near] = exact * (1.0 - share) + np.sign(exact) * np.abs(out[near]) * share
    np.save(path, out.astype(np.float16))
    return out


def _off(Q, N, points):
    """How far points stand off a skin that lies close to them, by the planes of the nearest of its own points (negative within)."""
    from scipy.spatial import cKDTree
    tree, out = cKDTree(Q), np.empty(len(points), np.float32)
    for a in range(0, len(points), 400000):
        q = points[a:a + 400000]
        d, i = tree.query(q, k=6, workers=2)
        w = 1.0 / (d * d + 1e-7)
        out[a:a + 400000] = (np.einsum('nkd,nkd->nk', q[:, None, :] - Q[i], N[i]) * w).sum(1) / w.sum(1)
    return out


def _tag():
    return hashlib.sha1(repr((2, K, MOVE.tolist(), BREAST, SIZE, CHIN, AHEAD, VOXEL, BOX)).encode()).hexdigest()[:10]


def _skin(body, box):
    """The points and the normals of a Tripo body's skin within a box."""
    from mesh_ops import normals
    P, T = body.welded()
    N = normals(P, T)
    on = np.all((P > np.array(box[0]) - 0.05) & (P < np.array(box[1]) + 0.05), axis=1)
    return P[on], N[on]


def _blend(a, b, k):
    """Two shapes made one, the crease between them filled over `k` metres."""
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0.0, 1.0)
    return b + (a - b) * h - k * h * (1.0 - h)


def _drawn():
    """The head on its neck, and the breast about the neck's foot, as one skin: points, quads (kept)."""
    import sdf
    path = os.path.join(BUILD, 'great_ones', f'drawn_{_tag()}_{DRAWN}.npz')
    if os.path.exists(path):
        d = np.load(path)
        return d['P'], d['Q']
    lo = np.array(BOX[0])
    shape = tuple(np.ceil((np.array(BOX[1]) - lo) / VOXEL).astype(int) + 1)
    top, bust = _near('head', head(), lo, shape), _near('bust', gowned(), lo, shape)
    out = np.empty(shape, np.float32)
    for i in range(shape[0]):
        g = tripo_field.grid(lo + [i * VOXEL, 0.0, 0.0], (1, *shape[1:]), VOXEL)
        k = smooth(3.455, 3.625, g[:, 1])  # (the dancer's thick neck goes over into the slender one as it rises)
        f = bust[i].reshape(-1) * (1.0 - k) + _column(g) * k
        out[i] = _blend(f, np.maximum(_lobed(top[i].reshape(-1), g), -_fall(g)), 0.014).reshape(shape[1:])
    P, Q = tripo_field.largest(*sdf.surface_nets(out, lo, VOXEL))
    np.savez(path, P=P, Q=Q)
    return P, Q


def _axis(y):
    """The neck's middle at a height (its z)."""
    return np.interp(y, (3.45, 3.53, 3.66, 3.76), (-0.052, -0.035, -0.004, 0.012))


def _column(g):
    """The distance to the neck's column, from the breast up into the skull: slender under the jaw."""
    y = g[:, 1]
    k = smooth(3.72, 3.54, y)
    x, z = g[:, 0] / (0.078 + 0.016 * k), (g[:, 2] - _axis(y)) / (0.077 + 0.011 * k)
    return np.maximum((np.hypot(x, z) - 1.0) * 0.078, y - 3.80)


def _lobed(f, g):
    """The ears' lobes made what the tale says, "long-lobed": Tripo drew each out into two thin strands, which are grown together here into one
    soft lobe that runs on from the ear, narrows, and hangs heavy at its end, a little under the chin's height."""
    u = own(g)
    x, y, z = np.abs(u[:, 0]), u[:, 1], u[:, 2]
    strand = (x > 0.088) * smooth(-0.066, -0.056, z) * smooth(0.006, -0.004, z) * smooth(0.738, 0.712, y)
    deep = np.interp(y, (0.560, 0.585, 0.610, 0.650, 0.690, 0.730), (0.010, 0.0165, 0.0175, 0.0125, 0.0145, 0.0230))  # (half its breadth from front to back)
    thick = np.interp(y, (0.560, 0.590, 0.650, 0.730), (0.007, 0.0095, 0.0075, 0.0085))
    lobe = np.hypot((x - 0.1055) / thick, (z + 0.034 - 0.006 * np.sin(12.0 * (0.72 - y))) / deep)
    lobe = np.maximum((lobe - 1.0) * thick, 0.562 - y) * SIZE
    strands = np.maximum(f, (0.700 - y) * SIZE)  # (what Tripo hung there is taken off under the ear)
    return np.where(strand > 0.0, f + (_blend(strands, lobe, 0.016) - f) * np.minimum(1.0, 4.0 * strand), f)


def _fall(g):
    """The distance outside what is cut away of the head as made (negative within it): its own long neck, and the fall of hair behind."""
    u = own(g)
    hair = np.maximum(u[:, 1] - 0.655, u[:, 2] + 0.052)
    neck = np.maximum(u[:, 1] - 0.565, np.abs(u[:, 0]) - 0.078)
    return np.minimum(hair, neck) * SIZE


def _above_belt(P):
    """How far each point is above the cut under the belt, or out in an arm, that hangs on past it."""
    y = P[:, 1] / K
    beside = np.abs(P[:, 0]) - np.interp(y, (0.47, 0.56, 0.60, 0.64), (0.118, 0.100, 0.081, 0.076)) * K
    return np.maximum(P[:, 1] - BELT * K, np.minimum(beside, P[:, 1] - 0.30 * K))


def trunk():
    """The head, the neck, the arms and the bodice as one closed skin, as finely as Tripo made them (kept once made)."""
    if 'trunk' not in _KEPT:
        P, T = gowned().welded()
        P, T = mesh_sew.whole(*mesh_sew.clipped(P, T, _above_belt(P))[:2])
        middle, r = NECK
        body = mesh_sew.whole(*mesh_sew.clipped(P, T, np.linalg.norm(P - middle, axis=1) - r)[:2])
        Q, F = _drawn()
        F = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]])
        above = mesh_sew.whole(*mesh_sew.clipped(Q, F, np.maximum(r - np.linalg.norm(Q - middle, axis=1), Q[:, 1] - middle[1] - 0.06))[:2])
        P, T = mesh_sew.sewn(body, above)
        _KEPT['trunk'] = P, T
    return _KEPT['trunk']


# ---- the legs, that the gown hides

def legs():
    """The barefoot dancer, moved as her legs are (read once)."""
    if 'legs' not in _KEPT:
        b = tripo.Body('great_ones_legs', LEG)
        for a in (b.P, b.head, b.tail):
            a += [0.0, 0.0, MOVE[2]]  # (her feet either side of the middle)
        _KEPT['legs'] = b
    return _KEPT['legs']


def leg(s):
    """One leg, its foot and its wrapped shin as Tripo made them, the thigh carried on up within the gown and closed at the hip."""
    P, T = legs().welded()
    m = 1.0 if s == 'L' else -1.0
    P, T = mesh_sew.whole(*mesh_sew.clipped(P, T, np.minimum(BARE * LEG - P[:, 1], m * P[:, 0]))[:2])
    rim = P[mesh_sew.rims(T)[0]].mean(0)
    hip = HIP * [m, 1.0, 1.0]

    def ring(u):
        def at(was):
            off = (was - rim) * (1.0 + 0.30 * smooth(0.0, 0.7, u) - 0.12 * smooth(0.8, 1.0, u))
            return rim + (hip - rim) * u + [0.0, 0.0, 0.035 * np.sin(np.pi * u)] + off * [1.0, 0.0, 1.0]
        return at
    return mesh_sew.capped(P, T, [ring(u) for u in (0.12, 0.28, 0.46, 0.64, 0.82, 0.95, 1.0)])


SLIM = ((0.95, 1.0), (1.20, 0.80), (1.60, 0.68), (2.43, 0.66))  # how much of its girth a leg keeps, by height: under the gown nobody sees it


def slimmed(p, s):
    """The `s` leg's points drawn in to its own middle where the gown has it, so that a knee lifted in the skirt fills it and does not come
    through between two of its columns."""
    m = 1.0 if s == 'L' else -1.0
    ys = np.array([b[1] for b in (KNEE, HIP)])
    middle = np.stack([np.interp(p[:, 1], ys, [m * KNEE[0], m * HIP[0]]), p[:, 1], np.interp(p[:, 1], ys, [KNEE[2], HIP[2]])], 1)
    keep = np.interp(p[:, 1], *zip(*SLIM))[:, None]
    return middle + (p - middle) * np.where(p[:, 1:2] > SLIM[0][0], keep, 1.0)


def low(name):
    """A part brought to its share of the triangles, what the eye goes to spared: points, triangles (kept)."""
    import mesh_ops
    path = os.path.join(BUILD, 'great_ones', f'low_{name}_{_tag()}_{DRAWN}_{TRIS[name]}.npz')
    if os.path.exists(path):
        d = np.load(path)
        return d['P'], d['T']
    if name == 'trunk':
        P, T = trunk()
        P, T = mesh_sew.capped(P, T, [lambda r: (r - r.mean(0)) * [0.80, 0.0, 0.80] + r.mean(0) - [0.0, 0.03, 0.0],  # (her hips, within the gown)
                                      lambda r: (r - r.mean(0)) * [0.84, 0.0, 0.84] + r.mean(0) - [0.0, 0.28, 0.0]])
        P, T = mesh_ops.decimate(P, T, 60000, smooth=1)
        u = own(P)
        face = smooth(0.04, 0.06, u[:, 2]) * smooth(0.612, 0.632, u[:, 1]) * smooth(0.875, 0.855, u[:, 1]) * (np.abs(u[:, 0]) < 0.095)
        out = mesh_ops.decimate(P, T, TRIS[name], spare=face, first=2.7)
    else:
        P, T = leg(name[-1])
        out = mesh_ops.decimate(P, T, TRIS[name], smooth=1, spare=smooth(0.42, 0.30, P[:, 1]) * 0.8, first=1.7)
    np.savez(path, P=out[0], T=out[1])
    return out
