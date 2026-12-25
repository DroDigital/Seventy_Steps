"""
The Other Gods' skin on its bones (docs/creature_models/other_gods.md): which bone holds each point of the flesh other_gods_flesh.py makes.
The trunk is one chain from the hips through the sack to the blunt end of the snout, bending as a hose does, with no joint shown; its legs
are two short stumps, their joints hidden in the folds; five masses of hide that hang on it (the belly, the rump, the hide of either flank
and of the back) lag behind what carries them. An arm's skin rides two or three bones of its own at a time and is shared with the body where
it grows from it; a paw is stiff but for its pad, which bends. Left +x, ahead +z; metres.
"""

from __future__ import annotations

import numpy as np

import one_skin
import other_gods_flesh as flesh
import other_gods_limbs as parts
from region_skin import smooth

TRUNK = ('hips', 't1', 't2', 't3', 't4', 't5', 'snout', 'tip')  # the sack's three and the neck's five
SACK = np.array([(0.0, 1.62, -0.02), (0.0, 2.34, -0.04), (0.0, 3.04, -0.06)])  # the joints of the first three
LEG = {'thigh': (0.72, 1.42, 0.02), 'shin': (0.84, 0.92, 0.12), 'foot': (0.90, 0.44, -0.12), 'toes': (0.90, 0.16, 0.40)}  # its left leg's joints
TOE = (0.88, 0.10, 1.00)
HANGS = {  # what hangs and lags: its middle, how far it is felt (across, up, through), what carries it, and the most of the skin it holds
    'belly': ((0.0, 2.05, 0.95), (1.05, 0.95, 0.85), 't1', 0.62),
    'rump': ((0.0, 2.00, -0.95), (1.05, 0.80, 0.70), 'hips', 0.55),
    'flankL': ((1.15, 2.80, -0.10), (0.60, 0.85, 1.00), 't2', 0.50),
    'flankR': ((-1.15, 2.80, -0.10), (0.60, 0.85, 1.00), 't2', 0.50),
    'back': ((0.0, 3.05, -1.05), (1.00, 0.95, 0.60), 't2', 0.45),
}
ROOTED = (-0.16, 0.14)  # how far into the body an arm's pull is felt, and how far out along it it is wholly the arm's (metres of skin apart)


def trunk_at(p):
    """Where along the trunk's chain each point is, in bones from the hips: by its height in the sack, by the nearest place on its middle
    line in the neck."""
    line = np.concatenate([SACK[2:], parts.NECK])
    fine = np.linspace(0.0, len(line) - 1.0, 241)
    c = np.stack([np.interp(fine, np.arange(len(line)), line[:, k]) for k in range(3)], 1)
    from scipy.spatial import cKDTree
    d, i = cKDTree(c).query(p)
    neck = 2.0 + fine[i]
    ys = np.array([SACK[0, 1], SACK[1, 1], SACK[2, 1], parts.NECK[0, 1], parts.NECK[1, 1]])
    sack = np.interp(p[:, 1] + 0.10 * p[:, 2], ys, np.arange(5.0))
    own = np.maximum(smooth(3.45, 4.15, p[:, 1] + 0.25 * np.minimum(p[:, 2], 0.0)), smooth(1.30, 1.55, p[:, 2]) * smooth(3.2, 3.5, p[:, 1]))
    return sack + (neck - sack) * own


def _trunk(p):
    n = len(TRUNK)
    out = {b: np.zeros(len(p)) for b in TRUNK}
    for bone, w in one_skin.basis(np.clip(trunk_at(p), 0.0, n - 1e-6), n):
        for k, b in enumerate(TRUNK):
            out[b] += np.where(bone == k, w, 0.0)
    return out


def _legs(p):
    """Each leg's hold on each point: {bone: share}."""
    out = {}
    high = p[:, 1] + 0.45 * smooth(0.45, 0.95, p[:, 2]) * smooth(0.9, 1.4, p[:, 1])  # (the front of the belly hangs low before them)
    for s, m in (('L', 1.0), ('R', -1.0)):
        x = p[:, 0] * m
        hold = smooth(1.85, 1.02, high) * np.where(p[:, 1] < 0.8, (x > 0.0) * 1.0, smooth(0.02, 0.42, x))
        y = p[:, 1]
        foot = smooth(0.78, 0.44, y)
        shin = smooth(1.18, 0.86, y) * (1.0 - foot)
        toes = foot * smooth(0.18, 0.55, p[:, 2] - 0.4 * np.maximum(y - 0.25, 0.0))
        for b, w in (('thigh', 1.0 - foot - shin), ('shin', shin), ('foot', foot - toes), ('toes', toes)):
            out[b + s] = hold * np.maximum(w, 0.0)
    return out


def sack_shares(p):
    """The body's own bones' hold on each point (its arms left out): {bone: share}, summing to 1."""
    legs = _legs(p)
    left = np.maximum(1.0 - sum(legs.values()), 0.0)
    hung = {}
    for b, (c, size, _, most) in HANGS.items():
        hung[b] = most * smooth(1.0, 0.25, np.linalg.norm((p - c) / size, axis=1))
    total = np.maximum(sum(hung.values()), 1e-9)
    hung = {b: w * np.minimum(1.0, 0.7 / total) * left for b, w in hung.items()}
    left = left - sum(hung.values())
    return {**{b: w * left for b, w in _trunk(p).items()}, **hung, **legs}


def weights(names, points):
    """Per-point weights over the skeleton's bones (N, B)."""
    p = np.asarray(points, float)
    col = {n: k for k, n in enumerate(names)}
    w = np.zeros((len(p), len(names)))
    x, f = flesh.arms(), flesh.feelers()
    off = flesh.off_body(p)
    each = [x.on(p, k) for k in range(len(x))]
    paws = np.stack([flesh.paw_off(a, p) for a in parts.ARMS], 1)
    out = np.stack([e[:, 2] for e in each], 1)
    out = np.where(out < paws, out, paws)
    near = np.exp(-(out - out.min(1, keepdims=True)) / 0.06)
    near /= near.sum(1, keepdims=True)
    left = np.ones(len(p))
    for k, limb in enumerate(x.all):
        share = smooth(*ROOTED, off - out[:, k]) * near[:, k]
        a = limb.name
        q = flesh.in_paw(a, p)[:, 1]  # (its own height in the paw: 1 past its wrist, 0 the end of the pad)
        hand = smooth(parts.CUFF + 0.12, parts.CUFF - 0.02, q) * (paws[:, k] < 0.12)
        pad = smooth(0.36, 0.16, q)
        left -= share
        w[:, col['paw' + a]] += share * hand * (1.0 - pad)
        w[:, col['pad' + a]] += share * hand * pad
        mine = np.array([col[b] for b in parts.bones(a)])
        for bone, b in one_skin.basis(each[k][:, 1], limb.n):
            np.add.at(w, (np.arange(len(p)), mine[bone]), b * share * (1.0 - hand))
    fe = f.on(p)
    on = (fe[:, 2] < 0.012) & (off > -0.03)  # a feeler's own shell, sunk a little in the neck
    for b, v in sack_shares(p).items():
        w[:, col[b]] += v * np.maximum(left, 0.0)
    if on.any():
        i = np.flatnonzero(on)
        w[i] = 0.0
        for bone, b in one_skin.basis(fe[i, 1], parts.FEELER):
            np.add.at(w, (i, [col[parts.feeler_bones(int(l))[int(k)]] for l, k in zip(fe[i, 0], bone)]), b)
    return w / np.maximum(w.sum(1, keepdims=True), 1e-9)
