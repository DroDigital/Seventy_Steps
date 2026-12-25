"""
What Rhan-Tegoth's skin does that no bone can (docs/creature_models/rhan_tegoth.md, Phase 18b): the fur stirring in patches (two shapes a
quarter of a wave apart, so that turning their weights round sends the wave over him) and reaching ahead, mouth first, for what is before him;
the gills filled till their folds stand apart; the end of the proboscis spread; the rim of each eye's socket drawn down over it; and the hide he
feeds on wrung to a rope of pleats, or put away. Offsets of the rest pose.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import rhan_tegoth_arc as arc
import rhan_tegoth_fur as fur
import rhan_tegoth_limbs as limbs
import rhan_tegoth_pieces as pieces
import rhan_tegoth_rig as rig_
import rhan_tegoth_whole as whole
from rhan_tegoth_pieces import smooth

SWAY = 0.062  # how far a mouth of the fur goes from its place, metres
REACH = 0.150  # and how far ahead one before him reaches
FILL = 0.075  # how far a fold of gill swells
SPREAD = 0.034  # how much wider the end of the proboscis is spread
LID = 0.070  # how far the rim of a socket comes in over its eye
ROPE = 0.24  # the hide wrung: this much of its breadth is left
AWAY = np.array([0.0, 1.10, 0.10])  # where the hide is when it is put away, deep in him


@lru_cache(maxsize=1)
def _roots():
    rows = fur.strands()
    return np.array([r[0] for r in rows]), np.array([r[5] for r in rows])


_KNOWN = {}


def strands_of(p, tris):
    """Which filament each point of a level is of (-1: none), and how far along it: by the connected shells of its triangles."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    from scipy.spatial import cKDTree
    key = (len(p), len(tris))
    if key in _KNOWN:
        return _KNOWN[key]
    _, at = np.unique(np.round(p, 5), axis=0, return_inverse=True)
    at = at.ravel()
    t = at[tris]
    a, b = np.concatenate([t[:, 0], t[:, 1]]), np.concatenate([t[:, 1], t[:, 2]])
    many = at.max() + 1
    label = connected_components(coo_matrix((np.ones(len(a), np.int8), (a, b)), shape=(many, many)), directed=False)[1][at]
    size = np.bincount(label, minlength=label.max() + 1)
    weld = np.array([len(np.unique(at[label == k])) if size[k] <= 24 else 99 for k in range(len(size))])
    joints, _ = _roots()
    tree = cKDTree(joints[:, [0, 2]].mean(1))
    of, along = np.full(len(p), -1), np.zeros(len(p))
    for k in np.flatnonzero(weld <= 9):
        on = np.flatnonzero(label == k)
        q = p[on]
        near = tree.query(0.5 * (q.min(0) + q.max(0)), k=6)[1]
        off = [np.linalg.norm(np.cross(q - joints[i, 0], arc.unit(joints[i, 2] - joints[i, 0])), axis=1).max() for i in near]
        i = near[int(np.argmin(off))]
        d = joints[i, 2] - joints[i, 0]
        of[on], along[on] = i, np.clip((q - joints[i, 0]) @ d / (d @ d), 0.0, 1.0)
    _KNOWN[key] = of, along
    return of, along


def _strands(offset):
    """A shape of the fur: `offset(joints, the way the hide faces, the number)` for every filament, its root still, its mouth the most."""
    def of(p, n, bones, w, tris):
        which, along = strands_of(p, tris)
        joints, faces = _roots()
        move = offset(joints, faces, np.arange(len(joints)))
        out = np.zeros_like(p)
        on = which >= 0
        out[on] = move[which[on]] * (along[on] ** 1.5)[:, None]
        return out
    return of


def _wave(shift):
    def of(joints, faces, k):
        at = joints[:, 0]
        phase = 2.0 * np.pi * (0.62 * at[:, 0] + 0.85 * at[:, 1] - 0.55 * at[:, 2]) + 1.1 * np.sin(5.1 * k) + shift
        way = joints[:, 2] - joints[:, 0]
        side = np.cross(faces, way)
        side /= np.maximum(np.linalg.norm(side, axis=1, keepdims=True), 1e-9)
        return SWAY * (np.cos(phase)[:, None] * side + 0.55 * np.sin(phase + 0.8)[:, None] * faces)
    return of


def _ahead(joints, faces, k):
    """Every mouth turned to what is before him: the ones on his front the most, those behind hardly."""
    front = smooth(-0.35, 0.75, faces[:, 2])
    way = np.array([0.0, 0.0, 1.0]) - 0.35 * joints[:, 0] * [1.0, 0.0, 0.0] - 0.10 * (joints[:, 0] - [0.0, 1.5, 0.0]) * [0.0, 1.0, 0.0]
    way = way / np.linalg.norm(way, axis=1, keepdims=True)
    long = np.linalg.norm(joints[:, 2] - joints[:, 0], axis=1, keepdims=True)
    return (joints[:, 0] + long * way - joints[:, 2]) * np.minimum(1.0, REACH / (0.55 * long)) * (0.25 + 0.75 * front)[:, None]


def _shell(p, name):
    """Which points lie on the shell `name`, by the nearest point of the few of it."""
    from scipy.spatial import cKDTree
    q = next(s[1] for s in whole.meshes() if s[0] == name)
    return cKDTree(q).query(p)[0] < 0.045


def _head_in(p):
    """Points of the world in the head's own frame as generated."""
    a = pieces.head_place(np.zeros(3))
    m = np.stack([pieces.head_place(np.eye(3)[i]) - a for i in range(3)], 1)
    return (np.asarray(p, float) - a) @ np.linalg.inv(m).T


def gills(p, n, bones, w, tris):
    """Filled: each fold's edge swells out along the way it faces, and stands off what it hangs from."""
    out = np.zeros_like(p)
    for i in range(3):
        for s in 'LR':
            share = (np.asarray(bones) == f'gill{i}{s}').astype(float)
            share = (share * w).sum(1)
            side = np.array([rig_.sign(s), 0.10, 0.45 if i == 0 else 0.20])
            out += (FILL * share)[:, None] * (0.75 * n + 0.55 * side)
    return out


def flare(p, n, bones, w, tris):
    """The end of the proboscis spread like the mouth of a horn."""
    q = _head_in(p)
    t, off = whole.prob_at(q)
    on = smooth(0.70, 1.0, t) * smooth(0.16, 0.12, off) * ((np.asarray(bones) == f'prob{rig_.PROB - 1}') * w).sum(1)
    line = rig_.prob_line()
    d = arc.unit(line[-1] - line[0])
    v = p - line[0]
    away = v - (v @ d)[:, None] * d
    return away / np.maximum(np.linalg.norm(away, axis=1, keepdims=True), 1e-6) * (SPREAD * on)[:, None]


def lid(i):
    """The rim of an eye's socket drawn in over it: down from above the most."""
    def of(p, n, bones, w, tris):
        at, r = pieces.EYES[i]
        q = _head_in(p) - np.asarray(at)
        d = np.linalg.norm(q, axis=1)
        held = ((np.asarray(bones) == rig_.EYES[i]) * w).sum(1) < 0.5
        skin = held & ((np.char.startswith(np.asarray(bones), 'head')) * w).sum(1).astype(bool) & (np.array(strands_of(p, tris)[0]) < 0)
        out = np.asarray(at, float)
        way = out - [0.0, 0.50, -0.30]
        way /= np.linalg.norm(way)
        ahead = q @ way
        flat = q - ahead[:, None] * way
        wide = np.linalg.norm(flat, axis=1)
        on = skin * smooth(1.65 * r, 1.10 * r, d) * smooth(-0.10 * r, 0.35 * r, ahead)
        above = 0.55 + 0.45 * np.clip(flat[:, 1] / np.maximum(wide, 1e-6), -1.0, 1.0)
        move = -flat / np.maximum(wide, 1e-6)[:, None] * np.minimum(LID / rig_.HEAD_K * above, 0.92 * wide)[:, None] + way * (0.030 * above)[:, None]
        a = pieces.head_place(np.zeros(3))
        m = np.stack([pieces.head_place(np.eye(3)[k]) - a for k in range(3)], 1)
        return (move * on[:, None]) @ m.T
    return of


def _hide_in(p):
    """Points of the hide as it is held: (along it from the left hand, across it, off its face), and the ways of those."""
    o = limbs.lay_hide(np.array([[0.0, 0.5, 0.0]]))[0]
    x, y = (arc.unit(limbs.lay_hide(np.array([v]))[0] - o) for v in ([0.0, 1.5, 0.0], [1.0, 0.5, 0.0]))
    z = np.cross(x, y)
    v = np.asarray(p, float) - o
    return v @ x, v @ y, v @ z, (x, y, z)


def _is_hide(bones, w):
    return (np.char.startswith(np.asarray(bones), 'hide') * w).sum(1) > 0.5


def wrung(p, n, bones, w, tris):
    """Drawn to a rope of pleats between the hands, thickest where it is held."""
    x, y, z, (_, b, c) = _hide_in(p)
    end = smooth(0.30, 0.60, np.abs(x))
    left = ROPE + 0.10 * end
    pleat = 0.075 * np.sin(2.0 * np.pi * (y / 0.29) + 1.3 * np.sin(4.0 * x)) * (1.0 - 0.4 * end)
    out = b * ((left - 1.0) * y)[:, None] + c * (pleat + 0.35 * z)[:, None]
    return out * _is_hide(bones, w)[:, None]


def away(p, n, bones, w, tris):
    return (AWAY - p) * _is_hide(bones, w)[:, None]


TABLE = {'swayA': _strands(_wave(0.0)), 'swayB': _strands(_wave(0.5 * np.pi)), 'ahead': _strands(_ahead), 'gill': gills, 'flare': flare,
         'lid0': lid(0), 'lid1': lid(1), 'lid2': lid(2), 'wrung': wrung, 'away': away}
