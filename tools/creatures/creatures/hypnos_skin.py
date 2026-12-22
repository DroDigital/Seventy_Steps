"""
How Hypnos's joined body (hypnos_body.py) is bound to his bones (hypnos.py), each of its shells by a rule of its own:

    the coat     Tripo's own rig, carried onto the kit's bones; the sleeves end at the wrist; the collar on a bone that gives with half the
                 neck's bend; the skirts off the legs Tripo bound them to and onto the garment's eight columns (drape.py)
    the head     the neck's column, the skull, the jaw below the line between the lips, the locks and the beard (hypnos_hair.py)
    the hands    each finger's three bones (hypnos_hands.py)

What is cloth and what is leg within it, and which lip a point is of, no distance tells (they all but touch): the mesh's own triangles do
(`spread`: known here and there, and carried over the skin to the rest). So the weights are asked for with the mesh's faces.

    weights(names, points, faces)    (N, bones)
"""

from __future__ import annotations

import numpy as np
from scipy.sparse import coo_matrix, diags, identity
from scipy.sparse.csgraph import connected_components
from scipy.sparse.linalg import splu
from scipy.spatial import cKDTree

import biped
import drape
import hypnos_body as made
import hypnos_hair as hair
import hypnos_hands
import hypnos_mouth
import tripo

smooth = made.smooth

# the coat's skirts: each row a height and its half breadths across and along, from the hips to the hem over the shins
ROWS = [(1.0, 0.178, 0.131), (0.9, 0.19, 0.136), (0.7, 0.214, 0.157), (0.5, 0.234, 0.160), (0.40, 0.248, 0.165), (0.36, 0.248, 0.166)]
ROBE_Z = 0.0
TOP, HEM = 0.98, 0.36
TAILS = drape.tails(ROWS, ROBE_Z, 0.96, 0.37)

HINGE = (1.820, 0.036)  # the jaw's hinge: height, ahead
_KEPT = {}


def _links(n, faces):
    """Which points an edge joins: a sparse table of ones."""
    e = np.unique(np.sort(np.concatenate([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]]), axis=1), axis=0)
    return coo_matrix((np.ones(2 * len(e)), (e.reshape(-1), e[:, ::-1].reshape(-1))), shape=(n, n)).tocsr()


def spread(faces, value, known):
    """`value` kept where it is `known`, and elsewhere every point the mean of those its edges join it to."""
    if faces is None or known.all():
        return value
    A = _links(len(value), faces)
    free = ~known
    many = np.asarray(A.sum(1)).reshape(-1)[free]
    K = diags(many) - A[free][:, free] + 1e-6 * identity(int(free.sum()))
    out = value.copy()
    out[free] = splu(K.tocsc()).solve(A[free][:, known] @ value[known] + 1e-6 * value[free])
    return out


def _softened(w, faces, rounds):
    """Weights evened a little along the skin."""
    if faces is None:
        return w
    A = _links(len(w), faces)
    many = np.maximum(np.asarray(A.sum(1)).reshape(-1), 1.0)
    for _ in range(rounds):
        w = 0.5 * w + 0.5 * (diags(1.0 / many) @ (A @ w))
    return w


def shells(points, faces):
    """Which of hypnos_body.PARTS each point is of: the shell its whole connected piece lies on."""
    P, _, part = made.joined()
    near = part[cKDTree(P).query(points)[1]]
    if faces is None:
        return near
    n, piece = connected_components(_links(len(points), faces), directed=False)
    votes = np.zeros((n, len(made.PARTS)))
    np.add.at(votes, (piece, near), 1.0)
    return votes.argmax(1)[piece]


def _q(P):
    """How far out each point stands in the skirts' ring (1 on ROWS' line) and its bearing round it, degrees."""
    ys = np.clip(P[:, 1], ROWS[-1][0], ROWS[0][0])
    ax = np.interp(ys, [r[0] for r in ROWS][::-1], [r[1] for r in ROWS][::-1])
    az = np.interp(ys, [r[0] for r in ROWS][::-1], [r[2] for r in ROWS][::-1])
    z = P[:, 2] - ROBE_Z
    return np.hypot(P[:, 0] / ax, z / az), np.degrees(np.arctan2(P[:, 0], z)) % 360.0


def _rim(P):
    """How far out the skirts' outside stands at each point's height and bearing, in `_q`'s measure (read off the drawn coat)."""
    from scipy import ndimage
    if 'rim' not in _KEPT:
        D, _ = made.coat_dense()
        D = D[(D[:, 1] > 0.366) & (D[:, 1] < 0.92)]
        q, a = _q(D)
        ok = q < 1.15
        table = np.zeros((28, 36))
        np.maximum.at(table, (((D[ok, 1] - 0.36) / 0.02).astype(int), (a[ok] / 10.0).astype(int) % 36), q[ok])
        _KEPT['rim'] = ndimage.gaussian_filter(table, 0.6, mode=('nearest', 'wrap'))
    q, a = _q(P)
    at = [np.clip((P[:, 1] - 0.36) / 0.02 - 0.5, 0, 27), a / 10.0 - 0.5]
    return ndimage.map_coordinates(_KEPT['rim'], at, order=1, mode='grid-wrap')


def _cloth(P, faces, arms):
    """How much of each point of the coat's shell is the skirts' cloth (0 the legs within it, the trunk, the sleeves)."""
    y = P[:, 1]
    q, _ = _q(P)
    outside = (q > 0.955 * _rim(P)) & (y > HEM - 0.002) & (y < 0.97)
    leg = (y < HEM - 0.012) | ((q < 0.66) & (y < 0.86))
    value = np.where(outside, 1.0, 0.0)
    c = smooth(0.25, 0.7, spread(faces, value, outside | leg | (arms > 0.5) | (y > 1.02)))
    return c * smooth(TOP, TOP - 0.09, y) * (1.0 - arms)


ARMPIT = (made.PIT - 0.065, made.PIT - 0.025)  # under the first height each sleeve goes with its arm alone, under the second it hangs free
OVER = 0.10  # above the armpits the arm's share of the cloth opens like a fan, over this height, into what Tripo bound


def _sleeves(P, faces):
    """Which points of the coat's shell under the armpits are a sleeve's: what hangs there apart from the coat's side
    (hypnos_body._sleeves_free)."""
    if faces is None:  # (points asked for by themselves: as the nearest of the joined body's)
        D, T, part = made.joined()
        if 'sleeves' not in _KEPT:
            coat = part == made.PARTS.index('coat')
            _KEPT['sleeves'] = coat & _sleeves(D, T[coat[T].all(1)])
        return _KEPT['sleeves'][cKDTree(D).query(P)[1]]
    low = P[:, 1] < ARMPIT[1]
    n, piece = connected_components(_links(len(P), faces[low[faces].all(1)]), directed=False)
    size = np.bincount(piece, minlength=n)
    out = np.bincount(piece, np.abs(P[:, 0]), minlength=n) / size
    return low & (size[piece] > 5) & (out[piece] > 0.17)


def _fanned(names, P, w):
    """Round the armpits the arm's share by where each point stands: none on the coat's side of the way between them, all on the sleeve's,
    and over the armpit the change from one to the other wider the higher it is."""
    y = P[:, 1]
    ours = smooth(made.PIT + OVER, made.PIT + 0.4 * OVER, y) * (y > 1.27)
    wide = 0.006 + 0.62 * np.maximum(y - made.PIT, 0.0)
    for s, m in (('L', 1), ('R', -1)):
        x = P[:, 0] * m
        at = np.interp(y, (1.28, made.PIT), made.FLANK[m])
        arms = [names.index(b + s) for b in ('arm', 'fore')]
        had = w[:, arms].sum(1)
        want = had + (smooth(at - 0.6 * wide, at + 1.4 * wide, x) - had) * ours * (x > 0)
        rest = np.setdiff1d(np.arange(w.shape[1]), arms)
        left = w[:, rest].sum(1)
        w[:, names.index('chest')] += np.where(left < 1e-6, 1.0, 0.0) * (want < 1.0)
        w[:, arms[0]] += np.where(had < 1e-6, 1.0, 0.0) * (want > 0.0)
        w[:, arms] *= (want / np.maximum(w[:, arms].sum(1), 1e-9))[:, None]
        w[:, rest] *= ((1.0 - want) / np.maximum(w[:, rest].sum(1), 1e-9))[:, None]


def _sleeves_alone(names, P, w, faces):
    """Under the armpits each sleeve bound to its own arm and the rest of the coat to neither: Tripo bound the sleeves' inner sides to
    the trunk, the coat's sides to the arms, and the skirts beside the hands to the forearms."""
    _fanned(names, P, w)
    sleeve = _sleeves(P, faces)
    free = smooth(ARMPIT[1], ARMPIT[0], P[:, 1])
    fore = smooth(1.272, 1.156, P[:, 1])  # (over the elbow)
    for s, m in (('L', 1.0), ('R', -1.0)):
        mine = sleeve & (P[:, 0] * m > 0)
        alone = np.zeros((int(mine.sum()), w.shape[1]))
        alone[:, names.index('fore' + s)] = fore[mine]
        alone[:, names.index('arm' + s)] = 1.0 - fore[mine]
        w[mine] += (alone - w[mine]) * free[mine, None]
        for b in ('arm', 'fore'):
            w[~sleeve & (P[:, 1] < ARMPIT[1]), names.index(b + s)] = 0.0
    left = w.sum(1)
    w[left < 0.05, names.index('hips')] += 0.05
    w /= w.sum(1, keepdims=True)


def _coat(names, P, faces):
    body = made.coat()
    if 'coat' not in _KEPT:
        _KEPT['coat'] = cKDTree(body.P)
    near = _KEPT['coat'].query(P, k=3)[1]
    ours = {'neck': 'chest', 'head': 'chest'}
    for s in 'LR':
        ours.update({b + s: 'fore' + s for b in ('hand', *biped.DIGITS)})
    kit = tripo.bone_map()
    col = np.array([names.index(ours.get(kit[t], kit[t])) for t in body.names])
    w = np.zeros((len(P), len(names)))
    rows = np.repeat(np.arange(len(P)), near.shape[1] * body.SI.shape[1])
    np.add.at(w, (rows, col[body.SI[near]].reshape(-1)), body.SW[near].reshape(-1))
    w /= w.sum(1, keepdims=True)
    w = _softened(w, faces, 2)
    at = np.hypot(P[:, 0] - made.COLLAR[0], P[:, 2] - made.COLLAR[1])
    stands = smooth(1.628, 1.685, P[:, 1]) * smooth(0.13, 0.105, at)
    w *= 1.0 - stands[:, None]
    w[:, names.index('collar')] += stands
    _sleeves_alone(names, P, w, faces)
    arms = w[:, [names.index(b + s) for b in ('arm', 'fore') for s in 'LR']].sum(1)
    cloth = _cloth(P, faces, arms)
    _, a = _q(P)
    fold = TAILS[0][1][1] + (TAILS[0][2][1] - TAILS[0][1][1]) * biped.FOLD
    low = smooth(fold + 0.05, fold - 0.05, P[:, 1])
    j, k = (a // 45.0).astype(int) % 8, (a % 45.0) / 45.0
    w *= 1.0 - cloth[:, None]
    for c, by in ((j, 1.0 - k), ((j + 1) % 8, k)):
        for tail, part in (('', 1.0 - low), ('2', low)):
            idx = np.array([names.index(f'tail{n}{tail}') for n in drape.NAMES])[c]
            np.add.at(w, (np.arange(len(P)), idx), cloth * by * part)
    return w


CORNERS = 0.45  # how far the mouth's corners go with the jaw: between the two lips, which part in an arch


def jaw_share(P, faces):
    """How much of each point of the head is the jaw's: all below the line from its hinge through the mouth's corners, eased over the
    cheek; between the corners by which lip it is of, the lower the more the nearer the middle, so that the mouth opens round."""
    x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]
    a = np.degrees(np.arctan2(y - HINGE[0], z - HINGE[1]))
    soft = smooth(-14.0, -38.0, a) * smooth(0.03, 0.07, z)
    ly, corner = hypnos_mouth.line()
    known = ~((x < corner * 1.02) & (np.abs(y - ly) < 0.0075) & (z > 0.125))
    low = smooth(0.35, 0.65, spread(faces, smooth(-0.004, 0.004, ly - y), known))  # (a point of the pocket: the lip it hangs from)
    arch = np.sqrt(np.clip(1.0 - (x / corner) ** 2, 0.0, 1.0))
    under, over = smooth(0.004, 0.030, ly - y), smooth(0.004, 0.022, y - ly)
    lower = CORNERS + (1.0 - CORNERS) * arch
    lower += (1.0 - lower) * under
    upper = CORNERS * (1.0 - arch) * (1.0 - over)
    mouth = smooth(1.45 * corner, 1.0 * corner, x) * smooth(0.10, 0.12, z)
    return soft + (upper + (lower - upper) * low - soft) * mouth


def neck_share(P):
    """How much of each point of the head's shell is the neck's column, from the collar up to where the skull sits on it."""
    r = np.hypot(P[:, 0], P[:, 2])
    y = P[:, 1]
    under = smooth(0.112, 0.036, P[:, 2]) * smooth(1.765, 1.735, y) * smooth(0.074, 0.056, np.abs(P[:, 0]))  # (the jaw's underside opens as one curve)
    return np.maximum.reduce([smooth(0.081, 0.067, r) * smooth(1.798, 1.728, y), smooth(1.70, 1.68, y) * smooth(0.1, 0.085, P[:, 2]), under])


def hairy(P):
    """How much of each point of the head is hair (the locks, not the beard), by its colour on Tripo's page."""
    dark = 1.0 - made.pale(made.head(), P)
    above = np.maximum(smooth(1.885, 1.915, P[:, 1]), smooth(0.05, 0.02, P[:, 2]))
    return dark * above * smooth(1.755, 1.775, P[:, 1])


def _head(names, P, faces):
    w = np.zeros((len(P), len(names)))
    neck = neck_share(P)
    jaw = jaw_share(P, faces) * (1.0 - neck)
    skull = 1.0 - neck - jaw
    of = _softened(hairy(P)[:, None], faces, 2)[:, 0] * smooth(0.5, 0.95, skull)
    for name, share in hair.locks(P).items():
        w[:, names.index(name)] += share * of * skull
        skull_left = share * of * skull
        w[:, names.index('head')] -= skull_left
    for name, share in hair.beard(P).items():
        w[:, names.index(name)] += share * jaw
        w[:, names.index('jaw')] -= share * jaw
    w[:, names.index('neck')] += neck
    w[:, names.index('head')] += skull
    w[:, names.index('jaw')] += jaw
    return np.maximum(w, 0.0)


def _hand(names, P, s):
    w = np.zeros((len(P), len(names)))
    for bone, share in hypnos_hands.weights(P * biped.SIDES[s]).items():
        w[:, names.index(bone + s)] += share
    return w


def weights(names, points, faces=None):
    """Every point's share of every bone (N, bones), its rows summing to one."""
    P = np.asarray(points, float).reshape(-1, 3)
    of = shells(P, faces)
    out = np.zeros((len(P), len(names)))
    for i, name in enumerate(made.PARTS):
        mine = np.nonzero(of == i)[0]
        if not len(mine):
            continue
        part = None
        if faces is not None:
            back = np.full(len(P), -1)
            back[mine] = np.arange(len(mine))
            part = back[faces[(of[faces] == i).all(1)]]
        if name == 'coat':
            out[mine] = _coat(names, P[mine], part)
        elif name == 'head':
            out[mine] = _head(names, P[mine], part)
        else:
            out[mine] = _hand(names, P[mine], name[-1])
    return out / np.maximum(out.sum(1, keepdims=True), 1e-9)
