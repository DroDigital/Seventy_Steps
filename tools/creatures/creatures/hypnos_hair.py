"""
Hypnos's hair and beard as they move (docs/creature_models/hypnos.md): "his shadowing hair", "dense locks waving". Ten locks of two bones
each stand out from the skull and a beard of two hangs from the chin, all swung by the game (CHAINS) slowly and with next to no weight, as
if he stood under water; the marble of the face never stirs with them. The poppies of the crown (hypnos_crown.py) ride the lock each is
set in and nod on their own stalks.

    bones(sk)          the locks, the beard and the poppies added to the skeleton
    locks(P)           each point's share of each lock's bones, by how far it stands off the scalp: {bone: (N,)}
    beard(P)           each point's share of the beard's two
    CHAINS, TIPS       how the game swings them, and the end of each that has no bone beyond it
"""

from __future__ import annotations

import numpy as np

import hypnos_body as made
import hypnos_crown as crown
from rig import qmul, qrot, quat

MIDDLE = np.array([0.0, 1.865, 0.009])  # the skull's middle (hypnos_body.SKULL in the world)
SCALP = (0.098, 0.128, 0.138, 0.115)  # how far the scalp stands from it: aside, up or down, ahead, behind
ROOT, KNEE, END = 0.006, 0.032, 0.066  # each lock's joint, its second and its end, this far off the scalp

LOCKS = {  # each lock's bearing about the head (from straight ahead, + to his left) and its height above the level, degrees
    'lockA': (24.0, 50.0), 'lockB': (-22.0, 54.0), 'lockC': (72.0, 38.0), 'lockD': (-74.0, 41.0), 'lockE': (128.0, 42.0),
    'lockF': (-124.0, 40.0), 'lockG': (97.0, 2.0), 'lockH': (-99.0, 5.0), 'lockI': (152.0, -9.0), 'lockJ': (-150.0, -6.0),
}
SPREAD = 26.0  # degrees within which a point is a lock's
BEARD = ((0.0, 1.729, 0.138), (0.0, 1.706, 0.151), (0.0, 1.682, 0.156))
BEARDS = ('beard', 'beard2')

smooth = made.smooth


def way(bearing, up):
    b, e = np.radians(bearing), np.radians(up)
    return np.array([np.sin(b) * np.cos(e), np.sin(e), np.cos(b) * np.cos(e)])


def scalp(d):
    """How far the scalp stands from the skull's middle along each direction `d` (N, 3)."""
    x, y, z = d[:, 0], d[:, 1], d[:, 2]
    deep = np.where(z > 0.0, SCALP[2], SCALP[3])
    return 1.0 / np.sqrt((x / SCALP[0]) ** 2 + (y / SCALP[1]) ** 2 + (z / deep) ** 2)


def line(name):
    """A lock's joint, its knee and its end: out from the scalp, falling a little as it goes."""
    d = way(*LOCKS[name])
    r = float(scalp(d[None])[0])
    fall = np.array([0.0, -1.0, 0.0]) * (1.0 - d[1])
    return [MIDDLE + d * (r + k) + fall * k * 0.35 for k in (ROOT, KNEE, END)]


def _nearest(i):
    """The lock the i-th poppy is set in."""
    d = crown.seat(i) - MIDDLE
    d /= np.linalg.norm(d)
    return max(LOCKS, key=lambda n: way(*LOCKS[n]) @ d)


def bones(sk):
    for name in LOCKS:
        a, b, c = line(name)
        sk.bone(name, 'head', a, b, kin=('head', *(n for n in LOCKS if n != name and n in sk.names)))
        sk.bone(name + '2', name, b, c)
    for i, name in enumerate(BEARDS):
        sk.bone(name, 'jaw' if i == 0 else BEARDS[i - 1], BEARD[i], BEARD[i + 1], kin=('head', 'neck'))
    for i, name in enumerate(crown.BONES):
        at, axes, size = crown.frame(i)
        sk.bone(name, _nearest(i), at, at + axes[2] * 0.03, kin=('head',))


def locks(P):
    """Each point's share of each lock's two bones: {bone: (N,)}; the rest is the head's. Nought at the scalp, all at the locks' ends."""
    q = P - MIDDLE
    r = np.maximum(np.linalg.norm(q, axis=1), 1e-9)
    d = q / r[:, None]
    off = r - scalp(d)
    turn = np.stack([np.degrees(np.arccos(np.clip(d @ way(*v), -1.0, 1.0))) for v in LOCKS.values()], 1)
    near = np.exp(-(turn / SPREAD) ** 2)
    second = -np.sort(-near, 1)[:, 1:2]
    near = np.where(near >= second, near, 0.0)
    near /= np.maximum(near.sum(1, keepdims=True), 1e-9)
    first, far = 0.92 * smooth(0.008, 0.045, off), smooth(0.03, 0.062, off)
    out = {}
    for k, name in enumerate(LOCKS):
        out[name] = near[:, k] * first * (1.0 - far)
        out[name + '2'] = near[:, k] * first * far
    return out


def beard(P):
    """Each point's share of the beard's two bones: the full beard on the chin, from its root to its end."""
    x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]
    share = smooth(1.735, 1.702, y) * smooth(0.078, 0.045, x) * smooth(0.075, 0.105, z)
    low = smooth(1.713, 1.692, y)
    return {'beard': share * (1.0 - low), 'beard2': share * low}


NAPE = {'lockI': 0.9, 'lockJ': 0.9}  # the locks that hang against the collar, and how much of the head's leaning back lifts each
LIES = 5.0  # degrees the head leans back upon the breast before they touch it


def lifted(rot):
    """The locks of the nape turned up as the head leans back: they lie out over the collar, never through it."""
    if 'neck' not in rot or 'head' not in rot:
        return
    back = qrot(qmul(rot['neck'], rot['head']), np.array([0.0, 0.0, -1.0]))
    leans = np.degrees(np.arcsin(np.clip(-back[1], -1.0, 1.0))) - LIES
    if leans <= -8.0:
        return
    leans = 4.0 * np.log1p(np.exp(leans / 4.0))  # (from nothing, without a corner)
    for name, share in NAPE.items():
        d = way(*LOCKS[name])
        axis = np.cross(d, [0.0, 1.0, 0.0])
        rot[name] = qmul(quat(axis / np.linalg.norm(axis), share * leans), rot.get(name, np.array([0.0, 0.0, 0.0, 1.0])))


def _chain(names, stiff, damp, weight, sway):
    return {'bones': list(names), 'stiff': stiff, 'damp': damp, 'weight': weight, 'sway': list(sway)}


CHAINS = [  # each at a pace of its own; soft and all but weightless: hair under water
    *(_chain((n, n + '2'), 24.0, 4.6, 0.05, (3.6, round(0.105 + 0.011 * ((k * 7) % 10), 3))) for k, n in enumerate(LOCKS)),
    _chain(BEARDS, 40.0, 6.0, 0.25, (1.8, 0.14)),
    *(_chain((n,), 34.0, 5.2, 0.15, (3.0, round(0.17 + 0.017 * ((k * 3) % 8), 3))) for k, n in enumerate(crown.BONES)),
]


def tips():
    """An anchor at the end of each chain, which tells the game the way its last bone points (render/models/modelPose.ts restDir)."""
    out = {n + 'tip': (n + '2', tuple(float(v) for v in line(n)[2])) for n in LOCKS}
    out['beardtip'] = (BEARDS[-1], BEARD[-1])
    for i, name in enumerate(crown.BONES):
        at, axes, _ = crown.frame(i)
        out[name + 'tip'] = (name, tuple(float(v) for v in at + axes[2] * 0.03))
    return out
