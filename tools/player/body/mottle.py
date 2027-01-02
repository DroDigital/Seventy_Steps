"""Smooth noise through space: what the investigator's grime, his mud and his wear go by (surface.py; tools/people/mend.py)."""

import numpy as np
from scipy.ndimage import map_coordinates

_LATTICE = np.random.default_rng(70).random((64, 64, 64))


def noise(p, size, seed=0):
    """Smooth noise through space, 0..1, its cells `size` metres."""
    q = np.asarray(p) / size + np.array([17.3, 5.9, 41.1]) * (seed + 1)
    i = np.floor(q)
    f = q - i
    f = f * f * (3 - 2 * f)
    return map_coordinates(_LATTICE, (i + f).T % 64, order=1, mode='grid-wrap')


def fbm(p, size, seed=0, octaves=4):
    return sum(noise(p, size / 2 ** k, seed + k) * 0.5 ** k for k in range(octaves)) / sum(0.5 ** k for k in range(octaves))
