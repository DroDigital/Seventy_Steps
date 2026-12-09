"""The cultist's hair, which swings (2026-12-09): "long wild matted hair" hanging past its shoulders.

Tripo's rig binds the hair to the head above the ears and to the shoulders and the chest below: it went where the trunk went and never
swung. Here it hangs from the head on three chains of two links each (CHAINS, motion in the game: modelPose.ts): a lock either side of
the face, falling before the shoulders, and the curtain down its back. The body is one surface, the strands fused to the scalp and, at the
back, to one another: a strand is told from the skin by being thin (its far side within 2.5 cm, the skull's and the trunk's are not),
and that is eased over 1.5 cm so nothing tears where they meet. Each hair point is given to the chains by its height (nothing at the
scalp, all of it 12 cm below) and by where it hangs about the head (the locks before the ears, the curtain behind them).
"""
from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

#    name: (parent, head, tail) (its left, the right mirrored)
BONES = {
    'hairL1': ('head', (0.09, 1.62, 0.02), (0.1, 1.44, 0.05)), 'hairL2': ('hairL1', (0.1, 1.44, 0.05), (0.1, 1.24, 0.09)),
    'hairR1': ('head', (-0.09, 1.62, 0.02), (-0.1, 1.44, 0.05)), 'hairR2': ('hairR1', (-0.1, 1.44, 0.05), (-0.1, 1.24, 0.09)),
    'hairB1': ('head', (0.0, 1.64, -0.09), (0.0, 1.45, -0.15)), 'hairB2': ('hairB1', (0.0, 1.45, -0.15), (0.0, 1.24, -0.17)),
}
KIN = ('head', 'neck', 'jaw', 'chest', 'spine', 'clavL', 'clavR', 'armL', 'armR')  # what it lies on (selfhit.py counts no touch of these)
THIN, EASE = 0.025, 0.015  # a strand's depth at most, metres; the share eased over this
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
    low = _s(1.47, 1.40, y)
    to = {'hairB1': back * (1 - low), 'hairB2': back * low}
    for s, side in (('L', _s(-0.01, 0.01, x)), ('R', _s(0.01, -0.01, x))):
        to[f'hair{s}1'], to[f'hair{s}2'] = (1 - back) * side * (1 - low), (1 - back) * side * low
    w = w * (1.0 - soft)[:, None]
    for name, share in to.items():
        w[:, names.index(name)] += soft * share
    return w / w.sum(1, keepdims=True)
