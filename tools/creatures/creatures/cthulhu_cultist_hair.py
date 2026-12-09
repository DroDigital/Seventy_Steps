"""The cultist's hair, which swings (2026-12-09): "long wild matted hair" hanging past its shoulders.

Tripo's rig binds the hair to the head above the ears and to the shoulders and the chest below: it went where the trunk went and never
swung. Here it hangs from the head on three chains of two links each (CHAINS, motion in the game: modelPose.ts): a lock either side of
the face, falling before the shoulders, and the curtain down its back. The body is one surface, the strands fused to the scalp and, at the
back, to one another: a strand is told from the skin by being thin (its far side within 2.5 cm, the skull's and the trunk's are not),
and that is eased over 1.5 cm so nothing tears where they meet. Each hair point is given to the chains by its height (nothing at the
scalp, all of it 12 cm below) and by where it hangs about the head (the locks before the ears, the curtain behind them).

Behind, the hair is the back's own surface: there is no skin under it, and where the curtain swung the back's outline went with it. A
back is laid under it (`back`, 2026-12-09): a sheet 2.5 cm within the curtain from the shoulder blades to the nape, on the trunk's
weights as Tripo gave them, so the curtain lifts off a back that stays. The curtain hangs from the nape (the neck), not the head: hair
lying on a back goes where the back goes, and hung from the head it was carried into the back whenever the head went back.
"""
from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

#    name: (parent, head, tail) (its left, the right mirrored)
BONES = {
    'hairL1': ('head', (0.09, 1.62, 0.02), (0.1, 1.44, 0.05)), 'hairL2': ('hairL1', (0.1, 1.44, 0.05), (0.1, 1.24, 0.09)),
    'hairR1': ('head', (-0.09, 1.62, 0.02), (-0.1, 1.44, 0.05)), 'hairR2': ('hairR1', (-0.1, 1.44, 0.05), (-0.1, 1.24, 0.09)),
    'hairB1': ('neck', (0.0, 1.53, -0.09), (0.0, 1.39, -0.14)), 'hairB2': ('hairB1', (0.0, 1.39, -0.14), (0.0, 1.24, -0.17)),
}
KIN = ('head', 'neck', 'jaw', 'chest', 'spine', 'clavL', 'clavR', 'armL', 'armR')  # what it lies on (selfhit.py counts no touch of these)
THIN, EASE = 0.025, 0.015  # a strand's depth at most, metres; the share eased over this
REST = (1.36, 1.48)  # a lock lies on the chest below the first, hangs free above the second: where it lies it is the chest's
ROWS, AROUND, DEPTH = 9, 9, 0.025  # the back under the curtain: its rows from 1.24 m up to the nape, its columns, how far within the hair
SPAN, HIGH = 38.0, (1.24, 1.56)  # degrees either side of straight behind; its lowest and highest rows, metres
BACK_TRIS = 2 * (ROWS - 1) * (AROUND - 1)  # (the last triangles of the body's nearest level: cthulhu_cultist_paint.py finds them so)
CHAINS = [  # the locks a little quicker than the heavy curtain; each at its own pace
    {'bones': ['hairL1', 'hairL2'], 'stiff': 46.0, 'damp': 5.0, 'weight': 0.35, 'sway': [2.5, 0.43]},
    {'bones': ['hairR1', 'hairR2'], 'stiff': 46.0, 'damp': 5.0, 'weight': 0.35, 'sway': [2.5, 0.37]},
    {'bones': ['hairB1', 'hairB2'], 'stiff': 40.0, 'damp': 5.5, 'weight': 0.4, 'sway': [1.5, 0.31]},
]


def add(sk):
    for name, (parent, head, tail) in BONES.items():
        sk.bone(name, parent, head, tail, kin=KIN + tuple(b for b in BONES if b != name))


def _s(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _thin(P, T):
    """Each point's depth to the body's far side along its inward normal, up to 4 cm (9 where none): a strand's is a centimetre or two."""
    n = np.zeros_like(P)
    face = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    for k in range(3):
        np.add.at(n, T[:, k], face)
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
    tree, depth = cKDTree(P), np.full(len(P), 9.0)
    for i in np.where(P[:, 1] > 1.15)[0]:
        nb = np.array(tree.query_ball_point(P[i], 0.04))
        d = P[nb] - P[i]
        back = (d @ -n[i] > 0.002) & (n[nb] @ n[i] < -0.3)
        if back.any():
            depth[i] = np.linalg.norm(d[back], axis=1).min()
    return depth


def shared(names, P, T, w):
    """The body's weights (N, B) with the hair's share given to its chains."""
    x, y, z = P[:, 0], P[:, 1], P[:, 2]
    own = np.array(names)[w.argmax(1)]
    hair = (_thin(P, T) < THIN) & (y > 1.2) & (np.abs(x) < 0.2) & ~np.isin(own, ['armL', 'armR', 'foreL', 'foreR', 'handL', 'handR'])
    hair &= ~((z > 0.04) & (np.abs(x) < 0.055) & (y < 1.72))  # the face, the throat and the chest between the locks: its own
    tree = cKDTree(P)
    near = tree.query_ball_point(P, EASE)
    soft = np.array([hair[k].mean() for k in near]) * _s(1.63, 1.51, y)
    soft = np.clip(soft * 1.6, 0.0, 1.0)  # (a strand's middle wholly the hair's)
    turn = np.degrees(np.abs(np.arctan2(x, z + 0.02)))  # 0 before the face, 180 behind
    back = _s(95.0, 135.0, turn)
    soft *= back + (1 - back) * _s(*REST, y)  # (a lock carried off the chest by the head would tear what Tripo fused there)
    low = _s(1.47, 1.40, y)
    to = {'hairB1': back * (1 - low), 'hairB2': back * low}
    for s, side in (('L', _s(-0.01, 0.01, x)), ('R', _s(0.01, -0.01, x))):
        to[f'hair{s}1'], to[f'hair{s}2'] = (1 - back) * side * (1 - low), (1 - back) * side * low
    w = w * (1.0 - soft)[:, None]
    for name, share in to.items():
        w[:, names.index(name)] += soft * share
    return w / w.sum(1, keepdims=True)


def back(names, weights, P):
    """The back under the curtain (build.py `extras`): a sheet DEPTH within the body's surface behind, each point on the two bones that
    weigh most where that surface is (`weights`: the body's weights without the hair's chains, over `names`)."""
    from scipy.spatial import cKDTree
    tree, pts, blend = cKDTree(P), [], []
    trunk = np.isin(names, ['spine', 'chest', 'clavL', 'clavR', 'neck', 'head'])  # (not the arms Tripo gave the hair over the shoulders)
    near = np.abs(P[:, 0]) < 0.2
    for y in np.linspace(*HIGH, ROWS):
        band = P[near & (np.abs(P[:, 1] - y) < 0.012)]
        mid = band[np.abs(band[:, 0]) < 0.02, 2]
        c = np.array([0.0, y, (mid.max() + mid.min()) / 2])  # the trunk's (the neck's) middle at this height
        rel = band - c
        turn = np.degrees(np.arctan2(rel[:, 0], rel[:, 2])) % 360
        for t in np.linspace(180 - SPAN, 180 + SPAN, AROUND):
            d = np.array([np.sin(np.radians(t)), 0.0, np.cos(np.radians(t))])
            ray = np.abs((turn - t + 180) % 360 - 180) < 4
            along = rel[ray] @ d
            out = along[along > 0.02].min()  # the first surface out along it: the skin under strands, or the curtain where it is all there is
            pts.append(c + d * (out - DEPTH))
            w = weights[tree.query(c + d * out)[1]] * trunk
            two = np.argsort(-w)[:2]
            blend.append(tuple((names[k], float(w[k] / w[two].sum())) for k in two))
    tris = []
    for r in range(ROWS - 1):
        for a in range(AROUND - 1):
            q = r * AROUND + a
            tris += [(q, q + AROUND, q + 1), (q + 1, q + AROUND, q + AROUND + 1)]
    p, t = np.array(pts), np.array(tris)
    n = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    if (n[:, 2] > 0).mean() > 0.5:  # (facing out of the back: -z)
        t = t[:, [0, 2, 1]]
    return {'points': p, 'tris': t, 'bones': [b[0][0] for b in blend], 'blend': blend}

