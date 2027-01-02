"""
Lilith's pictures (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates

from wear_retouch import ramp

SKIN = (168, 184, 164)  # her own, where it is neither lit nor scabbed
RIBS = (0.636, 0.674)  # on her right flank, from here up to here, the generator drew them


def _ribs(p):
    """The place of each point among those ribs: about the trunk to her right flank, and down it; they run on as often as is asked."""
    q = p.at[0][p.laid]
    q = q[(np.abs(q[:, 1] - 0.655) < 0.04) & (np.hypot(q[:, 0], q[:, 2]) < 0.135) & (q[:, 0] < 0.02)]
    turn, up = np.degrees(np.arctan2(-q[:, 0], q[:, 2])), (q[:, 1] - 0.615) / 0.002
    at = np.stack([np.clip(turn / 2.0, 0, 89), up], 1).round().astype(int)
    flat = np.ravel_multi_index(np.clip(at, 0, [89, 40]).T, (90, 41))
    far, many = (gaussian_filter(np.bincount(flat, v, 90 * 41).reshape(90, 41), 1.0) for v in (np.hypot(q[:, 0], q[:, 2]), np.ones(len(q))))
    far = far / np.maximum(many, 1e-6)  # (how far out her skin lies there, each way and at each height)

    def place(points, way):
        a = 52.0 + 0.45 * np.degrees(np.arctan2(np.abs(points[:, 0]), points[:, 2]))
        tall = RIBS[1] - RIBS[0]
        step = (points[:, 1] - 0.6555) / tall
        y = RIBS[0] + tall * np.abs(step - 2.0 * np.round(step / 2.0))
        r = map_coordinates(far, [a / 2.0, (y - 0.615) / 0.002], order=1, mode='nearest')
        a = np.radians(a)
        return np.stack([-np.sin(a) * r, y, np.cos(a) * r], 1), 0.0 * way  # (whichever way it faces there)
    return place


def _lilith(p):
    """The sheet has her drawn without sex, and her chest is pressed flat to its ribs (creatures/lilith.py `_flat`): but the generator had painted a bosom on
    it, lit above and shaded beneath. The light and colour of the breastbone and the flanks run on over it, and it has the drawing of the ribs that the generator
    gave her beneath her right arm. So has the fork, plain skin."""
    q, n = p.at
    front = ramp(-0.35, 0.1, n[..., 2] + 0.6 * np.abs(n[..., 0]))
    bosom = np.maximum(*(p.ball((0.056 * side, 0.707, 0.050), (0.066, 0.046, 0.075), 0.35) for side in (1.0, -1.0))) * front
    p.healed(bosom, _ribs(p), 0.02, broad=0.006)
    fork = p.ball((0.0, 0.489, 0.052), (0.036, 0.030, 0.05), 0.5) * front
    p.healed(fork, lambda at, way: (at + np.array([0.0, 0.062, 0.004], np.float32), 0.0 * way), 0.006, broad=0.004)


def _horn(p):
    """It was made alone, as a trophy's; grown out of her it is hers at the root (lilith_parts.HORN_CUT): the ragged rim that lies on her scalp is skin, and
    goes over into the horn's ivory."""
    root = ramp(0.36, 0.17, p.at[0][..., 1])
    p.dye(SKIN, 0.92, root)


def _wing(p):
    """Made alone too, with brown bones and blue folds: drawn half way to her own cold grey-green, so that they are hers; the sheen of the membrane stays."""
    p.dye(SKIN, 0.5).light(1.12, about=0.6)


MENDED = {'lilith': _lilith, 'lilith_horn': _horn, 'lilith_wing': _wing}
