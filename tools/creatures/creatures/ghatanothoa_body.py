"""
Ghatanothoa's skin on its bones (docs/creature_models/ghatanothoa.md): which bone holds each point of the flesh ghatanothoa_flesh.py makes.

The heap has no skeleton to have: a chain of five masses one on another (`CHAIN`) that lean, slide and swell; eight lobes in its flanks
that roll outward as it hauls itself on; and before it the face, which carries the three eyes and the trunk's root and is stiff about
them. A tentacle's skin and the trunk's ride three bones at a time, so that they bend as a hose does (one_skin.basis), and are shared
with the heap where they grow from it. What is made by hand is ghatanothoa_pieces.py's. Left +x, ahead +z; metres.
"""

from __future__ import annotations

import numpy as np

import ghatanothoa_flesh as flesh
import ghatanothoa_limbs as parts
import ghatanothoa_source as source
import one_skin
from region_skin import smooth

CHAIN = (('body', 0.0), ('mass0', 1.7), ('mass1', 4.3), ('mass2', 6.8), ('crown', 9.0))  # each mass and the height its joint is at
TOP = 11.0
FACE = (0.0, 6.0, 2.6)  # the face's joint
FRONT = ((0.0, 6.7, 4.4), (5.0, 3.1, 2.6, 3.2))  # what it carries: its middle, and how far that goes aside, up, down and in
SOCKETS = (1.25, 0.40)  # metres off an eye's ball: where its hold on the skin about it begins, and where it is whole
SWELLS = {  # the lobes of its flanks: bearing (degrees out from ahead), how far out, how high; and which mass each hangs on
    0: ((78.0, 4.9, 2.9), 'mass0'), 1: ((72.0, 4.6, 6.0), 'mass1'), 2: ((140.0, 4.9, 3.0), 'mass0'), 3: ((132.0, 4.5, 6.3), 'mass1'),
}
LOBE = (2.9, 0.7, 0.62)  # how far from its middle a lobe is felt, how far it is whole, and how much of the skin it holds there
ROOTED = (-1.10, 0.70)  # how far into the heap a limb's pull is felt, and how far out along it it is wholly the limb's (metres of skin apart)


def swell(side, k):
    """A lobe's middle."""
    (b, out, up), _ = SWELLS[k]
    return parts.polar((1.0 if side == 'L' else -1.0) * b, out, up)


def _masses(p):
    """The chain's hold on each point: {bone: share}."""
    at = np.array([h for _, h in CHAIN] + [TOP])
    t = np.interp(p[:, 1], at, np.arange(len(at), dtype=float))
    out = {b: np.zeros(len(p)) for b, _ in CHAIN}
    for bone, w in one_skin.basis(np.clip(t, 0.0, len(CHAIN) - 1e-6), len(CHAIN)):
        for k, (b, _) in enumerate(CHAIN):
            out[b] += np.where(bone == k, w, 0.0)
    return out


def _face(p):
    """How much of each point the face carries."""
    c, (aside, up, down, back) = FRONT
    d = p - c
    q = np.stack([d[:, 0] / aside, d[:, 1] / np.where(d[:, 1] > 0, up, down), np.where(d[:, 2] > 0, 0.0, d[:, 2] / back)], 1)
    hold = smooth(1.12, 0.45, np.linalg.norm(q, axis=1))
    for s, r in source.BALL.items():
        hold = np.maximum(hold, smooth(*SOCKETS, np.linalg.norm(p - source.eye(s), axis=1) - r))
    return hold


def heap_shares(p):
    """The heap's own bones' hold on each point (its limbs left out): {bone: share}, summing to 1."""
    out = _masses(p)
    face = _face(p)
    lobes = {}
    for s in 'LR':
        for k in SWELLS:
            lobes[f'swell{s}{k}'] = LOBE[2] * smooth(LOBE[0], LOBE[1], np.linalg.norm(p - swell(s, k), axis=1)) * (1.0 - face)
    left = np.maximum(1.0 - face - sum(lobes.values()), 0.0)
    out = {b: w * left for b, w in out.items()}
    return {**out, 'face': face, **lobes}


def weights(names, points):
    """Per-point weights over the skeleton's bones (N, B)."""
    p = np.asarray(points, float)
    col = {n: k for k, n in enumerate(names)}
    w = np.zeros((len(p), len(names)))
    x = flesh.limbs()
    off = flesh.off_body(p)
    each = [x.on(p, k) for k in range(len(x))]
    out = np.stack([e[:, 2] for e in each], 1)
    near = np.exp(-(out - out.min(1, keepdims=True)) / 0.30)
    near /= near.sum(1, keepdims=True)
    left = np.ones(len(p))
    for k, limb in enumerate(x.all):
        share = smooth(*ROOTED, off - out[:, k]) * near[:, k]
        left -= share
        mine = np.array([col[b] for b in parts.bones(limb.name)])
        for bone, b in one_skin.basis(each[k][:, 1], limb.n):
            np.add.at(w, (np.arange(len(p)), mine[bone]), b * share)
    for b, v in heap_shares(p).items():
        w[:, col[b]] += v * left
    return w / np.maximum(w.sum(1, keepdims=True), 1e-9)
