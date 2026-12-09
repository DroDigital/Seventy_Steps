"""
The Exham troglodyte's body as generated and as changed by hand, and its skin's weights (the sheet: docs/creature_models/exham_troglodyte.md,
"Remade with Tripo"). Tripo AI made it from the tale's words (2026-12-09): tripo_body.py brought the download to
build/exham_troglodyte/body.npz unrigged, turned to face +z (`--ahead x`). It is a man in a bear crawl: the hands flat on the ground under
the shoulders, the hips sunk in a deep squat, the knees forward under the belly, the shins near level and the heels raised behind. Here it
is grown, and one hand change is made to it: Tripo set the right foot further back than the left, so the right shin and foot are drawn
forward onto the left's mirror (`RIGHT_FOOT`, eased in along the shin), as the kit's two sides are alike. Its skeleton is the biped kit's
(exham_troglodyte.py); each point is weighted to the bones of the region it lies in (a hand, an arm, a leg, the head, the trunk), by how
near it lies to each, and the jaw takes what lies below the open mouth.
"""

from __future__ import annotations

import numpy as np

import tripo

GROWN = 0.95  # the top of its back as made (its crown 0.82): a man's arms (0.63 m to the wrist, the clay body's 0.64) on the clay's reach
HUMP = (0.62, 0.3, 0.15, 0.32)  # the back above this height pressed down by this share, most over this depth, easing to none this far off
SAG = (0.07, 0.0, 0.34)  # metres the belly hangs further, most at this depth, easing to none this far off
SOFT = (30, 0.5, -0.53)  # rounds of smoothing (Taubin's: each a step in, then one back out), so the body keeps its size
RIGHT_FOOT = 0.07  # metres the right shin's lower end and foot are drawn forward
SHIN_Z = (-0.25, -0.55)  # where that eases in along the shin, from none (below the knee) to all of it (the ankle and the foot)
_BODY = []


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _hand(p):
    """The right shin and foot drawn forward onto the left's mirror (only the leg: below the rump, outside the middle)."""
    k = (p[:, 0] < -0.06) & (p[:, 1] < 0.36) & (p[:, 2] < -0.15)
    out = p.copy()
    out[:, 2] += RIGHT_FOOT * k * _smooth(SHIN_Z[0], SHIN_Z[1], p[:, 2])
    return out


def _bell(v, at, off):
    return _smooth(off, 0.0, np.abs(np.asarray(v, float) - at))


def _hump(p):
    """The shoulders' hump pressed down: the back over them carried nearer the rump's height (only the trunk, not the arms)."""
    base, share, at, off = HUMP
    out = p.copy()
    over = np.maximum(p[:, 1] - base, 0.0)
    out[:, 1] -= over * share * _bell(p[:, 2], at, off) * _smooth(0.45, 0.3, np.abs(p[:, 0]))
    return out


def _sag(p):
    """The belly hanging lower: the trunk's underside drawn down, most at its middle and its lowest (not the thighs nor the arms)."""
    drop, at, off = SAG
    out = p.copy()
    out[:, 1] -= (drop * _bell(p[:, 2], at, off) * _smooth(0.48, 0.3, p[:, 1]) * _smooth(0.3, 0.16, np.abs(p[:, 0]))
                  * _smooth(-0.32, -0.2, p[:, 2]))
    return out


def _soft(p):
    """How far each point is smoothed: the trunk and the limbs wholly, not the face, the hands nor the feet."""
    x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
    face = _smooth(0.4, 0.5, z) * _smooth(0.5, 0.56, y) * _smooth(0.22, 0.16, x)
    hand = _smooth(0.24, 0.16, y) * _smooth(0.3, 0.36, x) * _smooth(0.1, 0.18, z)
    foot = _smooth(0.24, 0.18, y) * _smooth(-0.38, -0.46, z)
    return (1 - face) * (1 - hand) * (1 - foot)


def _soften(p, body):
    """The muscle Tripo cut smoothed into a soft, fat skin (`SOFT`): over the mesh with its texture seams welded, so they stay shut."""
    from scipy.sparse import coo_matrix, diags
    key = np.round(p / (body.k * 1e-5)).astype(np.int64)
    _, first, inverse = np.unique(key, axis=0, return_index=True, return_inverse=True)
    inverse = inverse.reshape(-1)
    tris = inverse[body.T]
    q = p[first]
    i = np.concatenate([tris[:, 0], tris[:, 1], tris[:, 2], tris[:, 1], tris[:, 2], tris[:, 0]])
    j = np.concatenate([tris[:, 1], tris[:, 2], tris[:, 0], tris[:, 0], tris[:, 1], tris[:, 2]])
    a = coo_matrix((np.ones(len(i)), (i, j)), shape=(len(q), len(q))).tocsr()
    a.data[:] = 1.0
    a = diags(1.0 / np.maximum(np.asarray(a.sum(1)).ravel(), 1.0)) @ a
    w = _soft(q)[:, None]
    rounds, lam, mu = SOFT
    for _ in range(rounds):
        for k in (lam, mu):
            q = q + k * w * (a @ q - q)
    return q[inverse]


def made():
    """The body as made, grown and changed by hand (built once)."""
    if not _BODY:
        b = tripo.Body('exham_troglodyte', GROWN)
        b.P = _soften(_sag(_hump(_hand(b.P))), b)
        _BODY.append(b)
    return _BODY[0]


def _segment(p, a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((p - a) @ d) / max(d @ d, 1e-12), 0.0, 1.0)
    return np.linalg.norm(p - (a + t[:, None] * d), axis=1)


def _regions(p, J):
    """Which bones each point may be weighted to: (mask, bones, falloff in metres); the first region that claims a point keeps it."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    out = []
    for s, sx in (('L', 1.0), ('R', -1.0)):
        ax = x * sx
        out.append(((ax > 0.27) & (y < J['wrist'][1] + 0.02) & (z > 0.15), ['hand' + s, 'f1' + s, 'f2' + s, 'th' + s, 'fore' + s], 0.025))
        out.append(((ax > 0.3) & (z > 0.05) & (y < 0.66), ['clav' + s, 'arm' + s, 'fore' + s, 'hand' + s], 0.04))
        out.append(((ax > 0.06) & (y < 0.36) & (z < -0.1), ['thigh' + s, 'shin' + s, 'foot' + s, 'toe' + s], 0.035))
    out.append(((z > J['neck'][2] + 0.02) & (y > 0.4) & (np.abs(x) < 0.2), ['neck', 'head', 'chest'], 0.05))
    out.append((y > -1.0, ['hips', 'spine', 'chest', 'neck', 'clavL', 'clavR', 'armL', 'armR', 'thighL', 'thighR'], 0.06))
    return out


def weights(names, sk, J):
    """Each point of the body's weights over `names` (N, B): within its region, every bone eased by how much nearer the nearest is."""
    p = made().P
    seg = {}
    for n in names:
        i = sk.index(n)
        kids = sk.children(i)
        tail = sk.tail.get(n, sk.head[kids[0]] if kids else sk.head[i])
        seg[n] = _segment(p, sk.head[i], tail)
    col = {n: k for k, n in enumerate(names)}
    w = np.zeros((len(p), len(names)))
    taken = np.zeros(len(p), bool)
    for mask, bones, fall in _regions(p, J):
        mask = mask & ~taken
        d = np.stack([seg[b][mask] + _off(b, p[mask]) for b in bones], 1)
        k = np.exp(-((d - d.min(1, keepdims=True)) / fall) ** 2)
        for j, b in enumerate(bones):
            w[mask, col[b]] += k[:, j]
        taken |= mask
    w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
    jaw = _jaw(p, J)
    for src in ('head', 'neck'):
        moved = w[:, col[src]] * jaw
        w[:, col[src]] -= moved
        w[:, col['jaw']] += moved
    return w / w.sum(1, keepdims=True)


def _off(bone, p):
    """Metres added to a bone's reach over the belly: the hanging belly is the trunk's, not the thighs' nor the arms' (the arms' reached
    under the chest and the thighs' up the belly, so a folding gallop drove one into the other)."""
    belly = _smooth(0.55, 0.45, p[:, 1]) * _smooth(0.28, 0.2, np.abs(p[:, 0]))
    if bone.startswith('thigh'):
        return 0.2 * belly * _smooth(-0.24, -0.1, p[:, 2])
    if bone.startswith(('arm', 'clav')):
        return 0.2 * belly
    return 0.0


def _jaw(p, J):
    """The lower jaw: below the open mouth's line (`GAPE`), from just behind the hinge forward to the chin, between the cheeks, and the
    soft under the chin down to the throat's fold."""
    hinge = np.asarray(J['jaw'])
    below = _smooth(J['gape'] + 0.006, J['gape'] - 0.008, p[:, 1])
    return (below * _smooth(hinge[2] - 0.06, hinge[2] + 0.02, p[:, 2]) * _smooth(J['chin'][1] - 0.05, J['chin'][1] - 0.01, p[:, 1])
            * _smooth(0.095, 0.07, np.abs(p[:, 0])))
