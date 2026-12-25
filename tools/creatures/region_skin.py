"""
A skin's weights by region, for a body Tripo AI made unrigged whose skeleton is its module's own (2026-12-21, Phase 16a: the five
Dreamlands bodies weighted the way gyaa_yothn_body.py weights its own). A module names its regions, first come first served: a mask of
the body's points, the bones that share it and how soft their joints bend; each point's weight goes to the nearest of them, blended by
the distance to each bone. Shares given by hand (a jaw, a throat) are then moved from one bone to another.
"""

from __future__ import annotations

import numpy as np


def smooth(lo, hi, v):
    """0 at `lo`, 1 at `hi`, smoothly between (either way round)."""
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def segment(p, a, b):
    """Each point's distance to the segment a-b."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((p - a) @ d) / max(d @ d, 1e-12), 0.0, 1.0)
    return np.linalg.norm(p - (a + t[:, None] * d), axis=1)


def segments(sk, names, p):
    """Each bone's distance from every point: head to tail (or to its first child)."""
    seg = {}
    for n in names:
        i = sk.index(n)
        kids = sk.children(i)
        tail = sk.tail.get(n, sk.head[kids[0]] if kids else sk.head[i])
        seg[n] = segment(p, sk.head[i], tail)
    return seg


def weights(p, sk, names, regions, shares=()):
    """Per-point weights (N, B). `regions(p, seg)`: [(mask, bones, fall)]; `shares`: [(share (N,), to bone, from bones)]."""
    seg = segments(sk, names, p)
    col = {n: k for k, n in enumerate(names)}
    w = np.zeros((len(p), len(names)))
    taken = np.zeros(len(p), bool)
    for mask, bones, fall in regions(p, seg):
        mask = mask & ~taken
        if not mask.any():
            continue
        d = np.stack([seg[b][mask] for b in bones], 1)
        k = np.exp(-((d - d.min(1, keepdims=True)) / fall) ** 2)
        for j, b in enumerate(bones):
            w[mask, col[b]] += k[:, j]
        taken |= mask
    left = ~taken
    if left.any():  # (a point no region took: the nearest bone's)
        d = np.stack([seg[n][left] for n in names], 1)
        w[np.flatnonzero(left), d.argmin(1)] = 1.0
    w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
    for share, to, froms in shares:
        for f in froms:
            moved = w[:, col[f]] * np.clip(share, 0.0, 1.0)
            w[:, col[f]] -= moved
            w[:, col[to]] += moved
    return w / np.maximum(w.sum(1, keepdims=True), 1e-9)
