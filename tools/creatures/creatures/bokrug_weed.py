"""
The lake-weed Bokrug wears (docs/creature_models/bokrug.md, Phase 16d): "an exceedingly ancient idol coated with seaweed" ("The Doom That
Came to Sarnath"). Tripo AI made one hanging bunch of it alone (the sheet has its task; brought to build/bokrug_weed): the twig it hung
from is cut away and four of its fronds taken singly, each straightened on its own line (tube_dress.py) and laid out, its broad side
outward: a beard of them along the jaw, hanging free on chains of three bones, one from the back of the skull, and the rest thrown over
the shoulders, the flanks and the root of the tail, where they lie on the hide and go with it, only their ends swinging loose.

    STRANDS           {name: (which frond, the bone it hangs from, how wide, its joints or how it lies)}
    line(name)        how the whole of it runs at rest, root first
    joints(name)      its chain's joints at rest: all of one that hangs, the loose end of one that lies; `bones(name)` its bones
    pieces()          {name: (points, triangles)}, each brought to its share of the triangles
    weights(name, p)  each point's share of the chain's bones, and of what it hangs from or lies on: (N, bones + 1), that one last
    hung(sk, rot, pos) a solved pose with its loose weed let hang, and laid along the ground where it would go under it
"""

from __future__ import annotations

import os

import numpy as np

from rig import IDENT, between, qinv, qmul, qrot
from tube_dress import _project

TWIG = 0.80  # the bunch is cut across here: over it the twig, under it the fronds, each by itself
ROWS = 11  # how many times across each frond is cut, as it is worn: 84 triangles
SINK = 0.10  # how far its cut end is set into the hide (metres)
OFF = 0.05  # and how far off the hide what lies on it lies
WET = 0.5  # how much of its ruffles a frond keeps: it hangs wet, and lies flat
LOOSE = (0.64, 0.82, 1.0)  # from what share of its length on a strand that lies on him swings loose: its bones' joints
HANGS = {True: 0.35, False: 0.80}  # how far toward straight down a loose bone hangs from how it lies at rest: the end of one that lies on him, and all of one that hangs
KINDS = 'abcd'
_KEPT = {}


def _hanging(x, y, z, long, out=0.10, back=0.0):
    """A chain that hangs from a point: out a little from the middle and straight down."""
    m = np.sign(x) if x else 0.0
    return [(x, y, z), (x + 0.6 * out * m, y - 0.30 * long, z - 0.3 * back), (x + out * m, y - 0.64 * long, z - 0.7 * back), (x + out * m, y - long, z - back)]


STRANDS = {
    # along the lower jaw, from the chin to the corners of the mouth: the beard
    'beard1': ('a', 'jaw', 0.20, _hanging(0.30, 1.47, 3.46, 1.02)),
    'beard2': ('b', 'jaw', 0.18, _hanging(-0.24, 1.47, 3.50, 0.74)),
    'beard3': ('c', 'jaw', 0.21, _hanging(0.64, 1.56, 3.06, 0.80)),
    'beard4': ('d', 'jaw', 0.20, _hanging(-0.66, 1.56, 3.10, 1.10)),
    'beard5': ('b', 'jaw', 0.22, _hanging(0.90, 1.92, 2.62, 1.12)),
    'beard6': ('a', 'jaw', 0.20, _hanging(-0.90, 1.92, 2.56, 0.90)),
    'beard7': ('c', 'jaw', 0.17, _hanging(-0.04, 1.47, 3.05, 0.62)),
    # from the back of the skull, down beside the right cheek
    'lock': ('d', 'head', 0.24, (-1.0, 2.34, 0.34, 3.02, 1.30, 0.45)),
    # over the shoulders, the flanks and the tail's root, two by two from one root and parting as they fall: (side, along, from how
    # far off the middle, from what height, to what height, how far it trails back as it falls), laid on the hide
    'shoulderweedL': ('b', 'chest', 0.27, (1.0, 1.55, 0.08, 3.02, 1.45, 0.15)),
    'shoulderweedR': ('a', 'chest', 0.25, (-1.0, 0.95, 0.08, 3.02, 1.70, -0.65)),
    'flankweedL': ('c', 'spine', 0.29, (1.0, 1.32, 0.08, 2.96, 1.10, 1.85)),
    'flankweedR1': ('d', 'spine', 0.27, (-1.0, 0.70, 0.08, 2.96, 1.30, 1.30)),
    'flankweedR2': ('b', 'hips', 0.27, (-1.0, -1.15, 0.08, 2.82, 0.95, 0.35)),
    'tailweedL': ('a', 'tail1', 0.23, (1.0, -2.62, 0.06, 2.24, 0.80, 0.70)),
    'tailweedR': ('d', 'tail2', 0.21, (-1.0, -3.30, 0.06, 2.12, 0.86, 0.75)),
}


def lies(name):
    return len(STRANDS[name][3]) == 6


def bones(name):
    return [f'{name}_{k + 1}' for k in range(len(LOOSE) - 1 if lies(name) else 3)]


def _hull(side, along):
    """The hide's outline across at one place along him, one side: how far out it stands at each height."""
    if ('hull', side, along) not in _KEPT:
        _KEPT['hull', side, along] = _outline(side, along)
    return _KEPT['hull', side, along]


def _outline(side, along):
    import bokrug_body as made
    P, _ = made.dense()
    near = P[(np.abs(P[:, 2] - along) < 0.07) & (P[:, 0] * side > 0.0)]
    ys = np.arange(0.2, 3.3, 0.05)
    x = np.array([max([0.0, *(near[np.abs(near[:, 1] - y) < 0.05][:, 0] * side)]) for y in ys])
    return ys, x


def _lain(side, along, first, top, low, trail, n=9):
    """A strand thrown over the hide: from beside the ridge out over the back's round and down the flank, `OFF` it, to the height `low`,
    trailing back `trail` as it goes and wavering a little."""
    hang = [(first, top + OFF, along)]
    for y in np.arange(top - 0.04, low - 0.01, -0.04):
        down = ((top - y) / (top - low)) ** 0.6  # (most of the way is over the round of the back)
        z = along - trail * down + 0.11 * np.sin(7.0 * down + 5.0 * along)
        x = float(np.interp(y, *_hull(side, round(z, 1))))
        x = max(x + OFF, hang[-1][0])  # (past the flank's widest it hangs straight)
        hang.append((x, y, z))
    run = np.array(hang)
    at = _measured(run)
    return [(side * float(np.interp(s, at, run[:, 0])), float(np.interp(s, at, run[:, 1])), float(np.interp(s, at, run[:, 2]))) for s in np.linspace(0.0, at[-1], n)]


def line(name):
    if name not in _KEPT:
        how = STRANDS[name][3]
        _KEPT[name] = np.array(_lain(*how) if lies(name) else how, float)
    return _KEPT[name]


def _measured(run):
    """How far along a line each of its points stands."""
    return np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(run, axis=0), axis=1))])


def joints(name):
    run = line(name)
    if not lies(name):
        return run
    at = _measured(run)
    return np.stack([np.interp(np.array(LOOSE) * at[-1], at, run[:, k]) for k in range(3)], 1)


def _frond(kind):
    """One of the bunch's fronds by itself, straightened (tube_dress.Tube); cut out of it into a work folder of its own once."""
    if kind not in _KEPT:
        import tripo
        from scipy.sparse import coo_matrix
        from scipy.sparse.csgraph import connected_components
        from tube_dress import Tube
        work = f'bokrug_weed_{kind}'
        path = os.path.join(tripo.HERE, 'build', work, 'body.npz')
        if not os.path.exists(path):
            d = np.load(os.path.join(tripo.HERE, 'build', 'bokrug_weed', 'body.npz'))
            P, T = d['P'].astype(float), d['T']
            under = (P[T][:, :, 1] < TWIG).all(1)
            T, UV = T[under], d['UV'][under]
            key = np.round(P / 1e-5).astype(np.int64)
            one = np.unique(key, axis=0, return_inverse=True)[1].reshape(-1)
            t = one[T]
            e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]]])
            piece = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(one.max() + 1,) * 2), directed=False)[1][t[:, 0]]
            singles = np.argsort(-np.bincount(piece))[1:1 + len(KINDS)]  # (the greatest is two fronds grown together: left out)
            mine = piece == singles[KINDS.index(kind)]
            used, tris = np.unique(T[mine], return_inverse=True)
            os.makedirs(os.path.dirname(path), exist_ok=True)
            np.savez(path, P=P[used].astype(np.float32), T=tris.reshape(-1, 3).astype(np.int32), UV=UV[mine], tex=d['tex'], names=np.array([], '<U1'))
        _KEPT[kind] = Tube(work, float(np.load(path)['P'][:, 1].max()), light=2400, largest=True, root=np.array([0.0, 1.0, 0.0]))
    return _KEPT[kind]


def _on(name, s):
    """The strand's line at `s` metres along it: the points there, and two ways from each: across the strand and off its broad side (off the
    hide it lies on; of one that hangs, away from his middle)."""
    run = line(name)
    at = _measured(run)
    along = np.gradient(run, at, axis=0)
    on, t = (np.stack([np.interp(s, at, of[:, k]) for k in range(3)], 1) for of in (run, along))
    t /= np.linalg.norm(t, axis=1, keepdims=True)
    on = on + np.minimum(s, 0.0)[:, None] * t
    if lies(name):
        off = STRANDS[name][3][0] * np.stack([-t[:, 1], t[:, 0], np.zeros(len(t))], 1)
    elif name in ('beard1', 'beard2', 'beard7'):
        off = np.tile([0.0, 0.0, 1.0], (len(t), 1))
    else:
        mid = run.mean(0)
        off = np.tile([mid[0], 0.0, 0.35 * (mid[2] - 2.4) if name.startswith('beard') else 0.0], (len(t), 1))
    off -= np.einsum('ij,ij->i', off, t)[:, None] * t
    off /= np.linalg.norm(off, axis=1, keepdims=True)
    return on, np.cross(t, off), off


def _told(name, points):
    """Each point by the strand: how far along it, how far across it from its line, how far off its broad side."""
    points = np.asarray(points, float)
    s = np.clip(_project(line(name), points), -SINK, _measured(line(name))[-1])
    on, across, off = _on(name, s)
    return s, np.einsum('ij,ij->i', points - on, across), np.einsum('ij,ij->i', points - on, off)


def facing(name, points):
    """Which way a strand's broad side looks at each of these points."""
    return _on(name, np.maximum(_told(name, points)[0], 0.0))[2]


def flat(name, points):
    """Where each of its points lies when the strand is laid out flat (metres): by its length and its breadth."""
    return np.stack(_told(name, points)[:2], 1)


def _dressed(name):
    """The frond as Tripo made it, laid along its line with its broad side out and pressed: each of its points by the strand (`_told`), and
    the point of Tripo's it was."""
    if ('dressed', name) not in _KEPT:
        kind, _, wide, _ = STRANDS[name]
        tube, run = _frond(kind), line(name)

        def lay(turn):
            return tube.dress(run, lambda t: 0.40 * wide * (1.0 - 0.45 * np.clip(t, 0.0, 1.0) ** 2), sink=SINK, twist=turn, flip=list(STRANDS).index(name) % 2 == 1)
        P, _, _, src = lay(min(range(0, 180, 15), key=lambda turn: float(np.abs(_told(name, lay(turn)[0])[2]).mean())))
        s, y, d = _told(name, P)
        _KEPT['dressed', name] = np.stack([s, y, WET * d], 1), src
    return _KEPT['dressed', name]


def colour(name, points):
    """Tripo's own colour of the frond at each of these points of the strand."""
    from scipy.spatial import cKDTree
    of, src = _dressed(name)
    if ('colour', name) not in _KEPT:
        _KEPT['colour', name] = cKDTree(of * [1.0, 1.0, 0.5]), _frond(STRANDS[name][0]).colour(src)
    tree, col = _KEPT['colour', name]
    return col[tree.query(np.stack(_told(name, points), 1) * [1.0, 1.0, 0.5])[1]]


def _strip(name):
    """That frond on as few triangles as keep its ruffled edges: cut across `ROWS` times, each edge taken by turns where it stands farthest out
    and where it is drawn in, one edge out where the other is in; the rib a little proud on both its sides."""
    of, _ = _dressed(name)
    s, y, d = of.T
    long = _measured(line(name))[-1]
    step = long / ROWS
    rows = []
    for k in range(ROWS):
        middle = max(k * step, 0.25 * step)
        bins = [np.abs(s - (middle + u * step)) < 0.13 * step for u in (-0.4, -0.2, 0.0, 0.2, 0.4)]
        near = np.abs(s - middle) < 0.5 * step
        edge = {}
        for m in (-1.0, 1.0):
            reach = [float((m * y[b]).max()) if b.any() else -1.0 for b in bins]
            seen = [i for i, r in enumerate(reach) if r > 0.0]
            out = (k % 2 == 0) == (m > 0.0)
            i = (max if out else min)(seen, key=lambda i: reach[i])
            rim = bins[i] & (m * y > 0.7 * reach[i])
            edge[m] = (middle + (-0.4 + 0.2 * i) * step if k else -SINK, m * reach[i] * (1.10 if out else 0.72), float(d[rim].mean()))
        rib = near & (np.abs(y) < 0.03)
        high = float(d[rib].mean()) if rib.any() else 0.0
        rows.append([edge[-1.0], (middle if k else -SINK, 0.0, high + 0.018), edge[1.0], (middle if k else -SINK, 0.0, high - 0.018)])
    told = np.array([p for row in rows for p in row] + [(long, 0.0, 0.0)])
    on, across, off = _on(name, told[:, 0])
    P = on + told[:, 1:2] * across + told[:, 2:3] * off
    T = []
    for k in range(ROWS - 1):
        for a, b in ((0, 1), (1, 2), (2, 3), (3, 0)):
            p, q, r, t = 4 * k + a, 4 * k + b, 4 * k + 4 + b, 4 * k + 4 + a
            T += [(p, q, r), (p, r, t)] if (k + a) % 2 else [(p, q, t), (q, r, t)]
    T += [(4 * ROWS - 4 + a, 4 * ROWS - 4 + b, 4 * ROWS) for a, b in ((0, 1), (1, 2), (2, 3), (3, 0))]
    T = np.array(T)
    face = np.cross(P[T[0, 1]] - P[T[0, 0]], P[T[0, 2]] - P[T[0, 0]]) @ off[0]
    return P, T if face > 0.0 else T[:, ::-1]


def pieces():
    if 'pieces' not in _KEPT:
        _KEPT['pieces'] = {name: _strip(name) for name in STRANDS}
    return _KEPT['pieces']


def weights(name, points):
    run, n = line(name), len(bones(name))
    ends = _measured(run)
    s = np.clip(_project(run, np.asarray(points, float)), -1.0, ends[-1])
    at = np.array(LOOSE) * ends[-1] if lies(name) else ends
    long = np.diff(at)
    out = np.zeros((len(s), n + 1))
    i = np.clip(np.searchsorted(at, s, side='right') - 1, 0, n - 1)
    u = np.clip((s - at[i]) / long[i], 0.0, 1.0)
    before, after = np.clip(0.5 - u, 0.0, 0.5), np.clip(u - 0.5, 0.0, 0.5)
    after[i == n - 1] = 0.0
    rows = np.arange(len(s))
    out[rows, i] = 1.0 - before - after
    out[rows, np.where(i == 0, n, i - 1)] += before
    out[rows, np.minimum(i + 1, n - 1)] += after
    out[s <= at[0]] = np.eye(n + 1)[n]
    return out


def hung(sk, rot, pos, floor=0.05, soft=0.05):
    """A solved pose's weed as it hangs of its own weight: each loose bone goes toward straight down whichever way what it hangs from is turned,
    and one that would go under the ground is laid along it, out from him and back."""
    wq, wp = sk.world(rot, pos)
    rot = dict(rot)
    for name in STRANDS:
        line, chain = joints(name), bones(name)
        first = sk.index(chain[0])
        q = wq[sk.parent[first]]
        at = wp[first]
        out = qrot(q, np.array([0.8 * (np.sign(line[0, 0]) or 1.0), 0.0, -0.6]))
        for k, b in enumerate(chain):
            grown = line[k + 1] - line[k]
            long = float(np.linalg.norm(grown))
            was = qmul(q, rot.get(b, IDENT))
            v = qrot(was, grown)
            down = (1.0 - HANGS[lies(name)]) * v + HANGS[lies(name)] * np.array([0.0, -long, 0.0])
            down *= long / np.linalg.norm(down)
            y = floor + soft * np.logaddexp(0.0, (at[1] + down[1] - floor) / soft) - at[1]
            y = float(np.clip(y, -long, 0.9 * long))
            flat = np.array([down[0] + 0.35 * long * out[0], 0.0, down[2] + 0.35 * long * out[2]]) if y > down[1] + 1e-6 else np.array([down[0], 0.0, down[2]])
            flat *= np.sqrt(max(long * long - y * y, 0.0)) / (np.linalg.norm(flat) or 1.0)
            goes = flat + [0.0, y, 0.0]
            now = qmul(between(v / long, goes / long), was)
            rot[b] = qmul(qinv(q), now)
            at, q = at + goes, now
    return rot
