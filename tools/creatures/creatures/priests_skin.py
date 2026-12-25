"""
What carries each point of the two priests (docs/creature_models/nasht_kaman_thah.md, Phase 21c), told by where it is on a man in his own frame as
measured (priests_plan.py): the trunk by its height; an arm by which side of the groove cut along the robe it lies on (priests_pieces.GROOVES); its
sleeve's mouth by how far it stands off the forearm; the beard by its lock in front of the cut; the skirts by the two columns either side of them, the
upper bones above the fold and the lower below it (drape.py). His left is +x, he faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import region_skin as rs
from priests_pieces import ARMPIT, BEARD, plane
from priests_plan import COLUMNS, HEM, J, ROBE_Z, TOP, beards, digit, side

LIPS = {'n': 1.602, 'k': 1.572}  # the line the lips meet on, under the moustache
THROAT = {'n': 0.092, 'k': 0.088}  # how far from the neck's line the neck goes: the collar past it is the breast's


def _unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


def _seg(p, a, b):
    """How far each point is from the line between two joints."""
    return rs.segment(p, a, b)


def _column(m, p):
    """The trunk's shares, from the hips up; the collar the chest's, the nape the neck's."""
    j, y, z = J[m], p[:, 1], p[:, 2]
    out = {'hips': np.ones(len(p))}
    below = 'hips'
    for name, soft in (('spine', 0.075), ('chest', 0.080)):
        at = j[name][1]
        out[name] = out[below] * rs.smooth(at - soft, at + soft, y)
        out[below] = out[below] - out[name]
        below = name
    off = np.hypot(p[:, 0], z - np.interp(y, [j['neck'][1], j['head'][1]], [j['neck'][2], j['head'][2]]))
    slim = np.maximum(rs.smooth(THROAT[m] + 0.018, THROAT[m] - 0.012, off), rs.smooth(j['head'][1] - 0.05, j['head'][1] - 0.02, y + 0.5 * (z - 0.02)))
    neck = rs.smooth(j['neck'][1] - 0.040, j['neck'][1] + 0.035, y - 0.35 * z) * slim
    head = rs.smooth(j['head'][1] - 0.030, j['head'][1] + 0.030, y + 0.62 * (z - 0.02)) * slim
    out['neck'] = out['chest'] * neck * (1.0 - head)
    out['head'] = out['chest'] * neck * head
    out['chest'] = out['chest'] * (1.0 - neck)
    return out


def _beard(m, p, out):
    """The jaw below the lips, and the beard on it: what hangs before the cut is its locks', out of the head, the neck and the breast."""
    x, y, z = p.T
    line, half = BEARD[m]
    up, ahead = np.array(line).T
    before = rs.smooth(-0.003, 0.003, z - np.interp(y, up, ahead)) * (np.abs(x) < half + 0.006) * (y > up[0] - 0.05) * (y < up[-1] + 0.004)
    face = rs.smooth(LIPS[m] + 0.010, LIPS[m] - 0.012, y) * rs.smooth(0.045, 0.085, z) * rs.smooth(0.100, 0.075, np.abs(x)) * (y >= up[-1] - 0.004)
    hangs = np.maximum(before, face)
    for n in out:
        out[n] = out[n] * (1.0 - hangs)
    joints = [q[1] for q in J[m]['beard']]
    left = hangs
    names = ['jaw'] + [b.split('_')[1] for b in beards(m)]
    for k, name in enumerate(names[:-1]):
        over = rs.smooth(joints[k] + 0.030, joints[k] - 0.030, y)
        out[name] = left * (1.0 - over)
        left = left * over
    out[names[-1]] = left


def _past(m, p, tris, s):
    """Which points below the armpit are the `s` arm's and not the robe's. Brought down to few points, a sleeve's or a robe's may lie a hair over the groove
    between them, so where the triangles are known it is told by what each is joined to: under the armpit the two are apart."""
    away = plane(m, p, s)
    over = away > 0.0
    if tris is None:
        return over
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    low = p[:, 1] < ARMPIT[m] - 0.040
    e = np.concatenate([tris[:, [0, 1]], tris[:, [1, 2]], tris[:, [2, 0]]])
    e = e[low[e].all(1)]
    threads = (np.abs(away[e]) > 0.006).all(1) & (over[e[:, 0]] != over[e[:, 1]])

    def pieces(e):
        """How much of the piece each point is on lies over the groove."""
        _, label = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(p), len(p))), directed=False)
        return (np.bincount(label, weights=over) / np.bincount(label))[label]
    much = pieces(e)
    both = (much > 0.10) & (much < 0.90)  # (the coarsest leaves a thread from the one to the other: they are told apart without it)
    if both[low].any():
        much = np.where(both, pieces(e[~threads]), much)
    return np.where(low, much > 0.5, over)


def _arm(m, p, s, tris=None):
    """How far each point is the `s` arm's (0..1), how far the shoulder's, and the arm's own shares."""
    sh, el, wr, kn = (side(m, n, s) for n in ('shoulder', 'elbow', 'wrist', 'knuckle'))
    x, y = p[:, 0] * (1.0 if s == 'L' else -1.0), p[:, 1]
    away = plane(m, p, s)
    up = rs.smooth(ARMPIT[m], ARMPIT[m] + 0.10, y)  # (over the armpit the cloth is one with the robe's, and gives over a hand's breadth)
    gives = np.clip((away + 0.030 + 0.020 * up) / (0.080 + 0.115 * up), 0.0, 1.0)
    out = np.where(y < ARMPIT[m] - 0.004, _past(m, p, tris, s).astype(float), gives * gives * (3.0 - 2.0 * gives) * rs.smooth(-0.075, 0.045, (p - sh) @ _unit(el - sh)))
    hang = rs.smooth(0.66, 0.67, y)  # (nothing of an arm is lower than the fingers' ends)
    out = out * np.where(x > 0.12, hang, 0.0)
    clav = rs.smooth(0.05, 0.15, x) * rs.smooth(sh[1] - 0.16, sh[1] - 0.04, y) * rs.smooth(THROAT[m] - 0.01, THROAT[m] + 0.03, np.hypot(p[:, 0], p[:, 2])) * (1.0 - out)
    bend = _unit(_unit(el - sh) + _unit(wr - el))
    fore = rs.smooth(-0.070, 0.070, (p - el) @ bend)
    # the hand and the forearm in the sleeve, and the sleeve's mouth about them
    way = _unit(wr - el)
    along = (p - el) @ way / np.linalg.norm(wr - el)
    bare = np.minimum(_seg(p, el + (wr - el) * 0.5, wr), _seg(p, wr, kn))
    hangs = rs.smooth(0.40, 0.72, along) * rs.smooth(0.030, 0.042, bare) * (y > J[m]['cuff'][1] - 0.045)
    fold = _unit(way + _unit(kn - wr))
    hand = rs.smooth(-0.022, 0.026, (p - wr) @ fold) * (1.0 - hangs)
    w = {'arm': 1.0 - fore, 'sleeve': fore * hangs, 'fore': fore * (1.0 - hangs) * (1.0 - hand), 'hand': fore * hand}
    line = {}
    for f in ('fa', 'fb'):
        a, b, c = digit(m, f, s)
        line[f] = np.minimum(_seg(p, a, b), _seg(p, b, c))
    a, b = digit(m, 'th', s)
    line['th'] = _seg(p, a, b)
    near = np.stack([line[f] for f in ('fa', 'fb', 'th')], 1)
    which = near.argmin(1)
    for k, f in enumerate(('fa', 'fb')):
        a, b, c = digit(m, f, s)
        on = rs.smooth(-0.014, 0.018, (p - a) @ _unit(b - a)) * (which == k) * w['hand']
        tip = rs.smooth(-0.013, 0.013, (p - b) @ _unit(_unit(b - a) + _unit(c - b)))
        w[f + '1'], w[f + '2'] = on * (1.0 - tip), on * tip
        w['hand'] = w['hand'] - on
    a, b = digit(m, 'th', s)
    on = rs.smooth(-0.012, 0.022, (p - a) @ _unit(b - a)) * (which == 2) * w['hand']
    w['th'], w['hand'] = on, w['hand'] - on
    return out, 0.80 * clav, w


def _skirts(m, p, out):
    """The skirts off the hips and onto the garment's columns, each point the two either side of it by its angle."""
    y = p[:, 1]
    share = out['hips'] * rs.smooth(TOP[m] + 0.010, TOP[m] - 0.110, y)
    out['hips'] = out['hips'] - share
    fold = TOP[m] + (HEM - TOP[m]) * biped.FOLD
    low = rs.smooth(fold + 0.07, fold - 0.07, y)
    a = np.degrees(np.arctan2(p[:, 0], p[:, 2] - ROBE_Z[m])) % 360.0
    j, k = (a // 45.0).astype(int) % 8, (a % 45.0) / 45.0
    for c, name in enumerate(COLUMNS):
        by = (j == c) * (1.0 - k) + ((j + 1) % 8 == c) * k
        out[f'tail{name}'], out[f'tail{name}2'] = share * by * (1.0 - low), share * by * low


def man(m, p, tris=None):
    """{bone: each point's share} for points of man `m`, in his own frame (the names without his letter)."""
    p = np.asarray(p, float)
    out = _column(m, p)
    _beard(m, p, out)
    for s in 'LR':
        arm, clav, w = _arm(m, p, s, tris)
        for n in out:
            out[n] = out[n] * (1.0 - arm - clav)
        out['clav' + s] = clav
        for n, v in w.items():
            out[n + s] = v * arm
    _skirts(m, p, out)
    return out


def feet(m, p):
    """The bare feet and the shins they stand on."""
    out = {}
    for s in 'LR':
        on = (p[:, 0] > 0.0) if s == 'L' else (p[:, 0] <= 0.0)
        kn, an, ba = (side(m, n, s) for n in ('knee', 'ankle', 'ball'))
        foot = rs.smooth(-0.030, 0.030, (p - an) @ _unit(_unit(an - kn) + _unit(ba - an)))
        toe = rs.smooth(-0.014, 0.018, p[:, 2] - ba[2])
        out['shin' + s] = on * (1.0 - foot)
        out['foot' + s], out['toe' + s] = on * foot * (1.0 - toe), on * foot * toe
    return out
