"""
Erich Zann on his chair, his viol and its bow (docs/creature_models/zann_window_thing.md, Phase 19b), of the pieces Tripo AI made: "a small, lean,
bent person, with shabby clothes, blue eyes, grotesque, satyr-like face, and nearly bald head". He came in one with his chair, and is cut from it
here, so that he can bend over the viol and the chair stay where it stands. The viol came with a violoncello's shoulders: a viol's slope to its
neck, so they are drawn in. The bow came as deep as a paddle, and is pressed to what a bow is.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import zann_rig as rig
from pieces import brought, drawn, grid, smooth
from shelled import Shell
from zann_window import MADE

TRIS = {'man': 4300, 'chair': 760, 'viol': 1750, 'bow': 130}
VOXEL = 0.0046
VERSION = 'v2'


# -- the man and his chair, out of one ----------------------------------------------------------------------------------------------------------


def _chair(q):
    """How far outside the chair's own room each place is (below nought: in it), in the piece's measures: its back, its seat, its legs."""
    x, y, z = np.abs(q[..., 0]), q[..., 1], q[..., 2]

    def box(*sides):
        return np.max(sides, 0)
    back = box(z + 0.2135, 0.360 - y)
    under = box(y - 0.3665, z - 0.071)
    lip = np.minimum(box(y - 0.3665, 0.318 - y, z - 0.090, x - 0.058), box(y - 0.3665, z - 0.094, 0.168 - x))
    return np.minimum(np.minimum(back, under), lip)


def _parted():
    def make():
        import mesh_ops
        import tripo_field
        P, T = MADE.piece('man')[3:]
        lo, n, at = grid(P.min(0) - 0.03, P.max(0) + 0.03, VOXEL)
        f = tripo_field.filled(tripo_field.signed(P, mesh_ops.normals(P, T), at, far=0.03), n, 0.03).reshape(n)
        c = _chair(at.reshape(*n, 3))
        out = {}
        out['manP'], out['manT'] = drawn(np.maximum(f, -c), lo, n, VOXEL)
        out['chairP'], out['chairT'] = drawn(np.maximum(f, c), lo, n, VOXEL)
        return out
    d = MADE.kept('parted', (VOXEL, VERSION), make)
    return {k: (np.asarray(v, int) if k[-1] == 'T' else v) for k, v in d.items()}


def _large(P):
    """His head and his hands drawn larger while he is brought down to his triangles: a face and ten fingers are most of what is seen of him."""
    def near(at, r):
        return smooth(r, 0.72 * r, np.linalg.norm(P - np.asarray(at), axis=1))
    face = smooth(0.80, 0.83, P[:, 1]) * smooth(0.13, 0.105, np.abs(P[:, 0])) * smooth(-0.075, -0.05, P[:, 2])
    left, right = near((0.243, 0.845, 0.165), 0.115), near((-0.276, 0.425, 0.125), 0.098)
    return [(np.array([0.0, 0.90, 0.02]), 1.65, face), (np.array([0.243, 0.845, 0.165]), 1.75, left), (np.array([-0.276, 0.425, 0.125]), 1.75, right)]


def _bowed(k):
    d = _parted()
    P, T = d[k + 'P'], d[k + 'T']

    def make():
        import mesh_ops
        p, t = (mesh_ops.decimate(P, T, 60000) if len(T) > 60000 else (P, T))
        p, t = brought(p, t, TRIS[k], _large(p) if k == 'man' else ())
        return {'P': p, 'T': t}
    m = MADE.kept('bowed_' + k, (VOXEL, VERSION, TRIS[k], 'w2'), make)
    return m['P'], np.asarray(m['T'], int)


# -- what carries him ---------------------------------------------------------------------------------------------------------------------------


def _along(p, a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    t = (p - a) @ (b - a) / ((b - a) @ (b - a))
    return t, np.linalg.norm(p - a - np.clip(t, 0, 1)[:, None] * (b - a), axis=1)


def limb(p, names, points, soft=0.16):
    """A limb's points shared down its bones: each bone its own length, blended about the joints (`soft`: a share of the shorter length)."""
    pts = [np.asarray(q, float) for q in points]
    out = {n: np.zeros(len(p)) for n in names}
    far = np.stack([_along(p, a, b)[1] for a, b in zip(pts, pts[1:])], 1)
    nearest = far.argmin(1)
    for i, (n, a, b) in enumerate(zip(names, pts, pts[1:])):
        t, _ = _along(p, a, b)
        size = np.linalg.norm(b - a)
        up = 1.0 if i == 0 else smooth(-soft, soft, t)
        dn = 1.0 if i == len(names) - 1 else smooth(1 + soft, 1 - soft, t)
        near = nearest == i
        if i > 0:
            near |= (nearest == i - 1)
        if i < len(names) - 1:
            near |= (nearest == i + 1)
        out[n] = up * dn * near + 1e-5 * (nearest == i) * size
    return out


def _arm(p, s):
    """How much of each place is of an arm, and not of the coat: past the seam of the shoulder, along the way the sleeve goes."""
    sign = rig.SIDES[s]
    x = sign * p[:, 0]
    if s == 'L':
        out = smooth(0.128, 0.172, x + 0.25 * np.clip(p[:, 1] - 0.72, -0.05, 0.10))
        return np.maximum(out, smooth(0.14, 0.15, x) * (p[:, 1] > 0.60)) * (p[:, 1] > 0.57)
    out = smooth(0.128, 0.172, x + 0.25 * np.clip(p[:, 1] - 0.72, -0.05, 0.10)) * smooth(0.50, 0.56, p[:, 1])
    J = [np.asarray(rig.JOINTS[k], float) for k in ('foreR', 'handR')] + [np.asarray(rig.FINGERS['fiR'][2], float)]
    off = np.minimum(_along(p, J[0], J[1])[1], _along(p, J[1], J[2])[1])  # (the skirt of his coat hangs under it, over the chair, and is not his arm)
    fore = smooth(0.185, 0.205, x) * (p[:, 1] <= 0.62) * smooth(0.105, 0.080, off)
    return np.maximum(out, fore)


def weights(p):
    """What carries each of his generated places."""
    J = {k: np.asarray(v) for k, v in rig.JOINTS.items()}
    out = {}

    def add(d, share):
        for n, w in d.items():
            out[n] = out.get(n, 0.0) + w * share
    arms = {s: _arm(p, s) for s in 'LR'}
    legs = {}
    for s, sign in rig.SIDES.items():
        x = sign * p[:, 0]
        knee = smooth(0.02, 0.09, p[:, 2]) * smooth(0.475, 0.445, p[:, 1])
        shin = smooth(0.365, 0.345, p[:, 1])
        legs[s] = np.maximum(knee, shin) * (x > 0) * (1.0 - arms[s])
    rest = 1.0 - sum(arms.values()) - sum(legs.values())
    rest = np.maximum(rest, 0.0)
    marks = [0.425, 0.530, 0.655, 0.790, 0.835]
    names = ['hips', 'spine', 'chest', 'neck', 'head']
    y = p[:, 1] + smooth(0.0, 0.08, p[:, 2]) * smooth(0.775, 0.800, p[:, 1]) * 0.05  # (his chin hangs before his collar, and is his head's)
    trunk = {}
    for i, n in enumerate(names):
        soft = (0.0, 0.045, 0.050, 0.028, 0.018)
        up = 1.0 if i == 0 else smooth(marks[i] - soft[i], marks[i] + soft[i], y)
        dn = 1.0 if i == len(names) - 1 else smooth(marks[i + 1] + soft[i + 1], marks[i + 1] - soft[i + 1], y)
        trunk[n] = up * dn + 1e-6
    # his collar stands about his neck, and goes with his breast
    c = np.hypot(p[:, 0], p[:, 2] + 0.03)
    collar = smooth(0.862, 0.835, p[:, 1] - 0.35 * np.clip(-p[:, 2] - 0.03, 0, 0.1)) * np.maximum(smooth(-0.02, -0.055, p[:, 2]), smooth(0.075, 0.092, np.abs(p[:, 0]) + 0.3 * np.clip(-p[:, 2], 0, 0.1)) * (p[:, 1] < 0.845)) * (p[:, 1] > 0.77)
    for n in ('neck', 'head'):
        trunk['chest'] = trunk['chest'] + trunk[n] * collar
        trunk[n] = trunk[n] * (1.0 - collar) + 1e-7 * (c > 0)
    add(trunk, rest)
    for s in 'LR':
        chain = ['arm' + s, 'fore' + s, 'hand' + s]
        tip = np.asarray(rig.FINGERS['f2L' if s == 'L' else 'fiR'][0])
        w = limb(p, chain, [J['arm' + s], J['fore' + s], J['hand' + s], tip], soft=0.20)
        hand = w['hand' + s] / np.maximum(sum(w.values()), 1e-9)
        for f, (a, b, c_) in rig.FINGERS.items():
            if f[-1] != s:
                continue
            a, b, c_ = (np.asarray(v, float) for v in (a, b, c_))
            wide = 0.030 if f == 'fiR' else 0.0125
            t, d0 = _along(p, a, c_ + 0.3 * (c_ - b))
            others = [np.asarray(g) for m, g in rig.FINGERS.items() if m[-1] == s and m != f]
            own = np.ones(len(p), bool)
            for g in others:
                own &= d0 <= _along(p, g[0], g[2] + 0.3 * (g[2] - g[1]))[1]
            on = own * smooth(0.02, 0.22, t) * smooth(2.0 * wide, 1.3 * wide, d0)
            k = float((b - a) @ (c_ - a) / ((c_ - a) @ (c_ - a))) / 1.15
            far = smooth(k - 0.10, k + 0.12, t)
            w[f], w[f + '2'] = hand * on * (1 - far), hand * on * far
            w['hand' + s] = w['hand' + s] * (1 - on)
        total = np.maximum(sum(w.values()), 1e-9)
        add({n: v / total for n, v in w.items()}, arms[s])
        w = limb(p, ['thigh' + s, 'shin' + s, 'foot' + s], [J['thigh' + s], J['shin' + s], J['foot' + s], J['foot' + s] + [0.0, -0.045, 0.11]], soft=0.14)
        shoe = smooth(0.095, 0.075, p[:, 1])
        w['foot' + s] = w['foot' + s] * 0.0 + shoe
        w['shin' + s], w['thigh' + s] = w['shin' + s] * (1 - shoe) + 1e-6, w['thigh' + s] * (1 - shoe)
        total = np.maximum(sum(w.values()), 1e-9)
        add({n: v / total for n, v in w.items()}, legs[s])
    return out


# -- the viol and the bow -----------------------------------------------------------------------------------------------------------------------


def viol_place(q):
    """The viol upright before him, its foot on the sill: its shoulders sloped to its neck, as a viol's are."""
    q = np.asarray(q, float)
    y = q[:, 1]
    slope = smooth(0.43, 0.60, y) * smooth(0.66, 0.61, y)  # (drawn in toward the neck, over the upper bout)
    x = q[:, 0] * (1.0 - 0.52 * slope)
    return np.stack([x, y, q[:, 2]], 1) * rig.VIOL + rig.SEAT + [0.0, 0.0, 0.30]


STICK = 0.10  # how much of the bow's breadth is left: it came as a paddle


def bow_place(q):
    """The bow, level, its hair toward the strings: its frog toward his right hand. The piece's height goes along -x, its depth up."""
    q = np.asarray(q, float)
    p = np.stack([(q[:, 1] - 0.5) * rig.BOW, q[:, 2] * rig.BOW * STICK, q[:, 0] * rig.BOW * 1.05], 1)
    return p + rig.SEAT + [0.0, 0.40, 0.42]


def _laid(name, voxel, target, place, key):
    def make():
        P, T, _ = MADE.closed(name, voxel)
        P, T = brought(place(P), T, target)
        return {'P': P, 'T': T}
    d = MADE.kept('laid_' + name, (voxel, target, key, VERSION, 'v2'), make)
    return d['P'], np.asarray(d['T'], int)


def _cloud(name, place):
    Q, N, C = MADE.seen(name)
    return place(Q), N, C, Q


def _untied(P, T):
    """His left hand let go of his sleeve: he came with the arm folded and the two grown together, and it goes down the neck of the viol when he
    plays. The triangles that join them are taken out, and what is left open is closed on either side."""
    w = weights(P)
    names = list(w)
    share = np.stack([w[n] for n in names], 1)
    hand = share[:, [i for i, n in enumerate(names) if n == 'handL' or (n.rstrip('2') in rig.FINGERS and n.rstrip('2')[-1] == 'L')]].sum(1) > 0.4
    sleeve = share[:, names.index('armL')] > 0.4
    ties = hand[T].any(1) & sleeve[T].any(1)
    kept = T[~ties]
    P, kept = list(P), [tuple(t) for t in kept.tolist()]
    edges = {(t[i], t[(i + 1) % 3]) for t in kept for i in range(3)}
    was = {(t[i], t[(i + 1) % 3]) for t in T.tolist() for i in range(3)}
    after = {}
    for a, b in edges:
        if (b, a) not in edges and (b, a) in was:  # (open now, and it was not)
            after.setdefault(b, []).append(a)
    while after:
        start = next(iter(after))
        loop, at = [start], start
        while after.get(at):
            to = after[at].pop()
            if not after[at]:
                del after[at]
            if to == start:
                break
            loop.append(to)
            at = to
        after.pop(at, None) if not after.get(at) else None
        if len(loop) == 3:
            kept.append(tuple(loop))
        elif len(loop) > 3:
            P.append(np.mean([P[i] for i in loop], 0))
            kept += [(loop[i], loop[(i + 1) % len(loop)], len(P) - 1) for i in range(len(loop))]
    return np.array(P), np.array(kept, int), int(ties.sum())


@lru_cache(maxsize=1)
def shells():
    out = []
    Q, N, C = MADE.seen('man', 150000)
    chair = _chair(Q) < 0.0
    for k, on in (('man', ~chair), ('chair', chair)):
        P, T = _bowed(k)
        if k == 'man':
            P, T, _ = _untied(P, T)
        cloud = (rig.his(Q[on]), N[on], C[on], Q[on])
        out.append(Shell(k, rig.his(P), T, cloud, weights(Q[on]) if k == 'man' else {'seat': 1.0}, far=(0.48, 0.21)))
    P, T = _laid('viol', 0.0050, TRIS['viol'], viol_place, (rig.VIOL, tuple(rig.SEAT)))
    out.append(Shell('viol', P, T, _cloud('viol', viol_place), {'viol': 1.0}, far=(0.42, 0.18)))
    P, T = _laid('bow', 0.0055, TRIS['bow'], bow_place, (rig.BOW, STICK, tuple(rig.SEAT)))
    out.append(Shell('bow', P, T, _cloud('bow', bow_place), {'bow': 1.0}, far=(0.55, 0.30)))
    return out
