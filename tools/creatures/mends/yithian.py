"""
The cone, the limbs and the feelers of a Yithian, the archivist's too (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

# what the hide turns to as a place on it turns away, each as bright as the hide itself is: the petrol, the violet and the brass that the generator gave
# it here and there
SHEEN = ((52, 112, 116), (118, 92, 132), (142, 118, 62))


def _about(q, v, much, wide=26):
    """What `v` is at each texel in the large: its mean by how far round the cone and how high up it a place is, in soft steps `wide` degrees across."""
    from scipy.ndimage import gaussian_filter, map_coordinates
    turn = np.degrees(np.arctan2(q[..., 2], q[..., 0])) % 360.0
    size = (45, 25)
    at = np.stack([turn.ravel() / 8.0, np.clip(q[..., 1].ravel(), 0.0, 1.0) * 24.0])
    cell = np.ravel_multi_index((at[0].astype(int) % 45, np.round(at[1]).astype(int)), size)
    by_cell = [np.bincount(cell, w.ravel(), size[0] * size[1]).reshape(size) for w in (v * much, much)]
    total, count = (gaussian_filter(w, (wide / 16.0, 1.2), mode=('wrap', 'nearest')) for w in by_cell)
    return map_coordinates(total / np.maximum(count, 1e-6), np.stack([at[0] - 0.5, at[1]]), order=1, mode='grid-wrap').reshape(v.shape)


def _sheen(q, n):
    """How far each texel shines petrol, violet and brass (as oil on water does: by the way it faces and how high it is), 0..1 each."""
    turn = 1.5 * n[..., 1] + 0.9 * np.sin(2.0 * np.arctan2(q[..., 2], q[..., 0]) + 5.0 * q[..., 1]) + 2.4 * q[..., 1]
    return [ramp(0.35, 0.95, 0.5 + 0.5 * np.cos(np.pi * (turn - 2.0 * k / 3.0))) for k in range(3)]


def _cone(p):
    """“enormous, iridescent cones”, “the great scaly, iridescent bulk” (The Shadow Out of Time). It came pale and grey on one side and dark and blue on the
    other: one creature all round now, the blue shared out, and the petrol, the violet and the brass of its own folds on every side of it."""
    q, n = p.at
    much = np.ones(p.L.shape, np.float32)
    light = _about(q, p.L, much)
    level = np.stack([light[np.abs(q[..., 1] - y) < 0.03].mean() for y in np.linspace(0.0, 1.0, 21)])
    p.light((np.interp(q[..., 1], np.linspace(0.0, 1.0, 21), level) / np.maximum(light, 0.05)) ** 0.55)
    low = np.stack([_about(q, p.ab[..., k], much) for k in range(2)], -1)
    p.ab = 0.45 * low + 2.6 * (p.ab - low) + np.array([0.0, 0.010], np.float32)
    crest = ramp(-0.04, 0.12, p.L - _about(q, p.L, much))
    for colour, on in zip(SHEEN, _sheen(q, n)):
        p.dye(colour, 0.56, on * crest)
    # three folds that read, from ahead, as a small smiling face
    slit = ramp(0.86, 0.90, q[..., 1]) * ramp(0.10, 0.20, q[..., 0]) * ramp(0.30, 0.20, np.abs(q[..., 2])) * ramp(0.42, 0.28, p.L)
    p.healed(slit, lambda at, way: (at - np.array([0.0, 0.05, 0.0]), way))


def _limb(p):
    """“four flexible, cylindrical members, each a foot thick, and of a ridgy substance like the cones themselves”: the cone's sheen along their
    ridges, fainter."""
    q, n = p.at
    p.ab = p.ab.mean((0, 1)) + 1.5 * (p.ab - p.ab.mean((0, 1)))
    for colour, on in zip(SHEEN, _sheen(q * np.array([1.0, 4.0, 1.0], np.float32), n)):
        p.dye(colour, 0.34, on * ramp(0.38, 0.62, p.L))


def _feeler(p):
    """“eight greenish antennae or tentacles”: its rot holes, black, healed over."""
    hole = ramp(0.34, 0.24, p.L)
    p.healed(hole, lambda at, way: (at + np.array([0.0, 0.0, 0.12]), way))


MENDED = {'yithian_cone': _cone, 'yithian_feeler': _feeler, 'yithian_limb3': _limb}
