"""
How the being of Ib's skin hangs on its bones (docs/creature_models/being_of_ib.md): its weights by region (region_skin.py), measured on
the grown body (its two sides differ a little: each has its own joints, being_of_ib.J). The paws are weighted finger by finger; the eyes
turn as balls in their lids; the mouth is slit, so the jaw takes the lower lip and the long flabby chin, and each lip has a bone that
pushes it out. The joints bend soft and wide everywhere: its flesh is "soft as jelly". Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import region_skin as rs

import being_of_ib_body as made_by

FINGERS = ('f1', 'f2', 'f3')
TRUNK = ('hips', 'spine', 'chest', 'neck', 'head')


def _digits(sk, s, p):
    """Each digit's distance from every point (its two bones), and each bone's own."""
    out, bones = {}, {}
    for d in (*FINGERS, 'th'):
        a, b = sk.index(d + s), sk.index(d + 'b' + s)
        bones[d] = rs.segment(p, sk.head[a], sk.head[b])
        bones[d + 'b'] = rs.segment(p, sk.head[b], sk.tail[d + 'b' + s])
        out[d] = np.minimum(bones[d], bones[d + 'b'])
    return out, bones


def _regions(sk):
    def regions(p, seg):
        x, y, z = p.T
        out = []
        near = lambda *names: np.minimum.reduce([seg[n] for n in names])  # noqa: E731
        trunk = near(*TRUNK)
        for s, sx in (('L', 1.0), ('R', -1.0)):
            side = x * sx
            i = {n: sk.index(n + s) for n in ('arm', 'fore', 'tw', 'hand', *FINGERS, 'th', 'thigh', 'shin', 'foot', 'toe')}
            wrist, knuckle = sk.head[i['hand']], sk.head[i['f2']]
            along = (knuckle - wrist) / np.linalg.norm(knuckle - wrist)
            t = (p - wrist) @ along / np.linalg.norm(knuckle - wrist)  # down the paw: the wrist 0, the knuckles 1
            digits, _ = _digits(sk, s, p)
            seg['hand' + s] = np.minimum.reduce([rs.segment(p, wrist, sk.head[i[f]]) for f in FINGERS]
                                                + [rs.segment(p, wrist, wrist + 0.75 * (sk.head[i['th']] - wrist))])
            paw = (side > 0.26) & (y < 0.80) & (np.minimum.reduce([seg['hand' + s], *digits.values()]) < 0.09)
            nearest = np.stack([digits[d] for d in (*FINGERS, 'th')], 1).argmin(1)
            for k, d in enumerate((*FINGERS, 'th')):
                beyond = t > (0.80 if d != 'th' else 0.36)
                if d == 'th':
                    beyond &= digits['th'] < seg['hand' + s] + 0.004
                out.append((paw & (nearest == k) & beyond, ['hand' + s, d + s, d + 'b' + s], 0.013))
            out.append((paw & (t > -0.35), ['hand' + s, 'tw' + s], 0.028))
            arm = near('arm' + s, 'fore' + s, 'tw' + s)
            out.append(((side > 0.24) & (arm < 0.10) & (y < 1.30), ['arm' + s, 'fore' + s, 'tw' + s, 'hand' + s], 0.045))
            out.append(((side > 0.205 + 0.35 * np.clip(1.30 - y, 0.0, 1.0)) & (y > 1.05) & (arm < 0.13), ['arm' + s, 'scap' + s, 'fore' + s], 0.055))
            out.append(((side > 0.11) & (near('scap' + s, 'arm' + s) < 0.15) & (y > 1.24) & (z < 0.10), ['scap' + s, 'arm' + s, 'chest'], 0.075))
            out.append(((side > 0.05) & (y < 0.11) & (z > -0.17), ['foot' + s, 'toe' + s], 0.022))
            out.append(((side > 0.03) & (y < 0.24), ['shin' + s, 'foot' + s], 0.035))
            legs = near('thigh' + s, 'shin' + s)
            out.append(((side > 0.0) & (y < 0.80), ['thigh' + s, 'shin' + s], 0.060))
            out.append(((side > 0.0) & (y < 0.99) & (legs < 0.16), ['thigh' + s, 'hips'], 0.080))
        # the head is carried forward on hardly a neck: the skull ahead, the hump behind
        out.append(((y > 1.20) & (z > -0.08 + 0.35 * np.clip(1.44 - y, 0.0, 0.2)) & (trunk - seg['head'] > -0.10) & ~((y < 1.36) & (z < 0.16)),
                    ['head', 'neck'], 0.060))
        out.append((y > 1.17, ['chest', 'neck'], 0.10))
        out.append((y > -1.0, ['hips', 'spine', 'chest'], 0.10))
        return out
    return regions


def _mouth_line(x, z):
    """The slit's height: from the jaw's hinge under the ear forward to between the lips."""
    t = np.clip((z - 0.20) / 0.22, 0.0, 1.2)
    return 1.415 - 0.055 * t


def _shares(sk, p):
    """What the jaw, the lips and the eyes take of the head, given by hand."""
    x, y, z = p.T
    line = _mouth_line(x, z)
    soft = 0.006 + 0.10 * np.clip(0.36 - z, 0.0, 0.16)  # (sharp at the lips, where the skin is slit; soft in the cheek)
    jaw = rs.smooth(soft, -soft, y - line) * rs.smooth(0.18, 0.27, z) * rs.smooth(0.16, 0.12, np.abs(x))
    jaw = np.maximum(jaw, rs.smooth(1.34, 1.29, y) * rs.smooth(0.24, 0.31, z))  # (the whole of the chin that hangs)
    lips = made_by._lips(p)
    reach = np.clip(1.35 * lips, 0.0, 1.0) * rs.smooth(0.33, 0.37, z)
    out = [(jaw, 'jaw', ['head', 'neck', 'chest']), (reach * (y >= line), 'lipU', ['head', 'jaw']), (reach * (y < line), 'lipD', ['jaw', 'head'])]
    for s, c in made_by.EYES.items():
        d = np.linalg.norm(p - np.asarray(c), axis=1)
        out.append((rs.smooth(made_by.EYE_R * 1.10, made_by.EYE_R * 0.88, d), 'eye' + s, ['head']))
    return out


def _give(p):
    """How freely each place's weights run into its neighbours': the trunk and the limbs' roots all the way, the paws, the feet, the eyes and
    the lips hardly."""
    side, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
    out = np.ones(len(p))
    out = np.minimum(out, 1.0 - 0.72 * rs.smooth(0.30, 0.36, side) * rs.smooth(1.14, 0.98, y))
    out = np.minimum(out, 1.0 - 0.965 * rs.smooth(0.26, 0.30, side) * rs.smooth(0.74, 0.66, y))
    out = np.minimum(out, 1.0 - 0.90 * rs.smooth(0.20, 0.10, y))
    out = np.minimum(out, 1.0 - 0.60 * rs.smooth(0.80, 0.60, y))
    return np.minimum(out, 1.0 - 0.97 * rs.smooth(0.27, 0.35, z) * rs.smooth(1.22, 1.30, y) * rs.smooth(0.20, 0.16, side))


def _run(w, p, quads, rounds=90):
    """The weights run together over the skin (each place's drawn toward its neighbours' mean, as far as `_give` lets it), so no two regions
    meet at an edge: a jelly has no seams."""
    from scipy.sparse import coo_matrix
    q = np.asarray(quads, int)
    a = np.concatenate([q[:, k] for k in range(4)])
    b = np.concatenate([q[:, (k + 1) % 4] for k in range(4)])
    n = len(p)
    near = coo_matrix((np.ones(2 * len(a)), (np.concatenate([a, b]), np.concatenate([b, a]))), shape=(n, n)).tocsr()
    near.data[:] = 1.0
    near = near.multiply(1.0 / np.maximum(np.asarray(near.sum(1)), 1.0)).tocsr()
    give = _give(p)[:, None]
    for _ in range(rounds):
        w = w + give * (near @ w - w)
    return w / np.maximum(w.sum(1, keepdims=True), 1e-9)


def _ear(names, sk, p, s):
    """An ear's own weights: its foot to the head, its first half to one bone and its rim to the next."""
    a, b = sk.index('ear' + s), sk.index('ear2' + s)
    way = sk.tail['ear2' + s] - sk.head[a]
    t = (p - sk.head[a]) @ way / (way @ way)
    mid = float((sk.head[b] - sk.head[a]) @ way / (way @ way))
    out = np.zeros((len(p), len(names)))
    head = rs.smooth(0.16, -0.06, t)
    rim = rs.smooth(mid - 0.20, mid + 0.22, t)
    out[:, names.index('head')] = head
    out[:, names.index('ear2' + s)] = (1.0 - head) * rim
    out[:, names.index('ear' + s)] = (1.0 - head) * (1.0 - rim)
    return out


SKINNED = ('hips', 'spine', 'chest', 'neck', 'head', *[b + s for b in ('scap', 'arm', 'fore', 'tw', 'hand', 'f1', 'f1b', 'f2', 'f2b', 'f3', 'f3b',
                                                                         'th', 'thb', 'thigh', 'shin', 'foot', 'toe') for s in 'LR'])
GIVEN = ('jaw', 'lipU', 'lipD', 'eyeL', 'eyeR')  # the bones that hold only what `_shares` gives them


def weights(names, sk, points, n_body, n_ear):
    """Per-point skin weights over all of the skeleton's bones: the body's points by region, then the left ear's and the right's."""
    p = np.asarray(points, float)
    q = p[:n_body]
    col = list(SKINNED) + list(GIVEN)
    regions = _regions(sk)

    def by_region(points_, seg):
        seg.update({g: np.full(len(points_), 9.0) for g in GIVEN})
        return regions(points_, seg)
    w = _run(rs.weights(q, sk, col, by_region, _shares(sk, q)), q, made_by.shaped()[1])
    out = np.zeros((len(p), len(names)))
    for k, n in enumerate(col):
        out[:n_body, names.index(n)] = w[:, k]
    out[n_body:n_body + n_ear] = _ear(names, sk, p[n_body:n_body + n_ear], 'L')
    out[n_body + n_ear:] = _ear(names, sk, p[n_body + n_ear:], 'R')
    return out
