"""
How the eldritch serpent man's skin hangs on its bones (docs/creature_models/serpent_man.md, "Its eldritch form"). The trunk, the neck and the skull are one
line, each place held by the two bones it lies between on it; the shoulders, the arms and each finger by region (region_skin.py); the jaw by what is under the
line its mouth was cut along; the tail by the place along its length. All of it is then run together over the skin, but for the claws and the lips, so that no
two bones meet at an edge. Read on the body as generated (serpent_man_eldritch_body.back). His left is +x, he faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import region_skin as rs
import serpent_man_eldritch_body as made_by
import serpent_man_eldritch_lie as lie

LINE = ('hips', 'spine', 'chest', 'neck', 'nape', 'head')
SOFT = (0.09, 0.09, 0.08, 0.06, 0.055)  # half the length two of them share where they meet, metres
DIGITS = ('f1', 'f2', 'f3', 'th')


def _along(p, line):
    """How far each place is along a line of joints, by the nearest place on it."""
    best, s, run = np.full(len(p), np.inf), np.zeros(len(p)), 0.0
    for a, b in zip(line, line[1:]):
        d = b - a
        long = np.linalg.norm(d)
        t = np.clip((p - a) @ d / long ** 2, 0.0, 1.0)
        far = np.linalg.norm(p - (a + t[:, None] * d), axis=1)
        on = far < best
        best[on], s[on] = far[on], (run + t * long)[on]
        run += long
    return s


def _trunk(sk, p, w):
    heads = [sk.head[sk.index(n)] for n in LINE] + [sk.tail['snout'] if 'snout' in sk.tail else sk.tail['head']]
    at = np.concatenate([[0.0], np.cumsum([np.linalg.norm(b - a) for a, b in zip(heads, heads[1:])])])
    s = _along(p, heads)
    past = np.ones((len(p), len(LINE) + 1))
    for k, soft in enumerate(SOFT):
        past[:, k + 1] = rs.smooth(at[k + 1] - soft, at[k + 1] + soft, s)
    past[:, -1] = 0.0
    for k, n in enumerate(LINE):
        w[:, sk.index(n)] = past[:, k] - past[:, k + 1]


def _arms(sk, p, q, w):
    """The shoulder's, the arm's and the hand's skin taken from the trunk's."""
    for s, sx in (('L', 1.0), ('R', -1.0)):
        i = {n: sk.index(n + s) for n in ('clav', 'arm', 'fore', 'hand', *DIGITS)}
        seg = {n: rs.segment(p, sk.head[i[n]], sk.head[i['arm']] if n == 'clav' else sk.head[i['fore']] if n == 'arm' else sk.head[i['hand']] if n == 'fore'
                             else sk.tail[n + s]) for n in ('clav', 'arm', 'fore', *DIGITS)}
        side, y = q[:, 0] * sx + (0.018 if sx > 0 else -0.018), q[:, 1]
        line = [sk.head[i[n]] for n in ('clav', 'arm', 'fore', 'hand')] + [sk.tail['hand' + s]]
        at = np.concatenate([[0.0], np.cumsum([np.linalg.norm(b - a) for a, b in zip(line, line[1:])])])
        run = _along(p, line)
        # out along the arm: how much of each place is the limb's and not the trunk's
        limb = rs.smooth(0.115, 0.205, side) * rs.smooth(1.66, 1.76, y + 0.9 * np.clip(side - 0.17, 0.0, 0.2))
        limb = np.maximum(limb, rs.smooth(0.27, 0.33, side))
        limb = np.where(y < 1.60, rs.smooth(0.36, 0.42, side), limb)
        past = np.ones((len(p), 5))
        for k, soft in enumerate((0.055, 0.050, 0.035)):
            past[:, k + 1] = rs.smooth(at[k + 1] - soft, at[k + 1] + soft, run)
        past[:, 4] = 0.0
        own = np.zeros((len(p), len(sk.names)))
        for k, n in enumerate(('clav', 'arm', 'fore', 'hand')):
            own[:, i[n]] = past[:, k] - past[:, k + 1]
        beyond = {d: ((p - sk.head[i[d]]) @ (sk.tail[d + s] - sk.head[i[d]])) / np.linalg.norm(sk.tail[d + s] - sk.head[i[d]]) for d in DIGITS}
        dist = np.stack([seg[d] for d in DIGITS], 1)
        which = dist.argmin(1)
        for k, d in enumerate(DIGITS):
            on = (which == k) & (dist[:, k] < 0.05)
            share = np.where(on, rs.smooth(-0.010, 0.022, beyond[d]), 0.0) * (own[:, i['hand']] > 0.5)
            own[:, i[d]] = own[:, i['hand']] * share
            own[:, i['hand']] *= 1.0 - share
        w *= (1.0 - limb)[:, None]
        w += own * limb[:, None]


def jaw_share(q):
    """How much of each place is the jaw's: what lies under the line of the mouth, let go toward the throat behind the hinge."""
    x, y, z = q.T
    under = np.where(z > made_by.HINGE - 0.005, (y < made_by.lips(z)).astype(float), rs.smooth(0.004, -0.030, y - made_by.lips(np.maximum(z, 0.60))))
    return under * rs.smooth(0.560, 0.640, z) * rs.smooth(0.17, 0.13, np.abs(x)) * (y > 1.98)


def _tail(sk, p, w):
    """The tail's own: each place by how far along it lies, its bones blended half a bone's length to either side."""
    s, _, _ = made_by.along(p)
    mids = 0.5 * (lie.SHARES[1:] + lie.SHARES[:-1])
    k = np.clip((s - mids[0]) / (mids[1] - mids[0]), 0.0, len(mids) - 1.0)
    lo = np.minimum(np.floor(k).astype(int), len(mids) - 2)
    t = rs.smooth(0.0, 1.0, k - lo)
    first = sk.index(lie.NAMES[0])
    w[np.arange(len(p)), first + lo] += 1.0 - t
    w[np.arange(len(p)), first + lo + 1] += t
    top = rs.smooth(0.055, 0.010, s)  # (its root goes with the hips it hangs from, inside the cloth)
    w *= (1.0 - top)[:, None]
    w[:, sk.index('hips')] += top


def _run(w, T, give, rounds):
    """The weights run together over the skin, each place's drawn toward its neighbours' mean as far as `give` lets it."""
    from scipy.sparse import coo_matrix
    a = np.concatenate([T[:, 0], T[:, 1], T[:, 2]])
    b = np.concatenate([T[:, 1], T[:, 2], T[:, 0]])
    near = coo_matrix((np.ones(2 * len(a)), (np.concatenate([a, b]), np.concatenate([b, a]))), shape=(len(w), len(w))).tocsr()
    near.data[:] = 1.0
    near = near.multiply(1.0 / np.maximum(np.asarray(near.sum(1)), 1.0)).tocsr()
    held = w.any(0)
    v = w[:, held]
    for _ in range(rounds):
        v = v + give[:, None] * (near @ v - v)
    w[:, held] = v
    return w / np.maximum(w.sum(1, keepdims=True), 1e-9)


def weights(sk, P, T, n):
    """Per-point weights over all the skeleton's bones: the first `n` points the upper body's, the rest the tail's."""
    w = np.zeros((len(P), len(sk.names)))
    p = P[:n]
    q = made_by.back(p)
    up = np.zeros((n, len(sk.names)))
    _trunk(sk, p, up)
    _arms(sk, p, q, up)
    side = np.abs(q[:, 0])
    give = 1.0 - 0.75 * rs.smooth(0.30, 0.45, side)
    give = np.minimum(give, 1.0 - 0.97 * rs.smooth(0.60, 0.66, side) * rs.smooth(1.40, 1.33, q[:, 1]))
    up = _run(up, T[:np.searchsorted(T.min(1) >= n, True)], give, 40)
    jaw = jaw_share(q)
    up *= (1.0 - jaw)[:, None]
    up[:, sk.index('jaw')] += jaw
    w[:n] = up
    low = np.zeros((len(P) - n, len(sk.names)))
    _tail(sk, P[n:], low)
    w[n:] = low
    return w / w.sum(1, keepdims=True)
