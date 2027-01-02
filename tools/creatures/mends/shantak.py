"""
The shantak's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree

from paint import _value_noise
from wear_retouch import ramp

# the upper edge of a wing (the body one high; its right the mirror of its left): along the arm to the wrist, and out along the leading finger to its tip
EDGE = ((0.10, 0.655), (0.17, 0.688), (0.23, 0.738), (0.26, 0.770), (0.29, 0.808), (0.32, 0.866), (0.35, 0.890), (0.41, 0.906), (0.47, 0.919), (0.56, 0.921),
        (0.62, 0.912), (0.66, 0.898))
ICE = ('albino_penguin', 0, (-0.14, 0.14, 0.32, 0.62), 90)  # the lumps of the penguin's breast, white and glazed as a hoar is that has thawed and frozen again
RIME = (222, 231, 236)
EYES = ((0.0405, 0.9010, 0.4510), (-0.0350, 0.9000, 0.4545))  # the fronts of the two balls


def _below(q):
    """How far each place lies below the upper edge of its wing, and how far along that edge from the body."""
    knots = np.array(EDGE)
    at = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(knots, axis=0), axis=1))])
    s = np.linspace(0.0, at[-1], 600)
    line = np.stack([np.interp(s, at, knots[:, k]) for k in range(2)], 1)
    x, y = np.abs(q[..., 0]), q[..., 1]
    far, k = cKDTree(line).query(np.stack([x.ravel(), y.ravel()], 1), workers=-1)
    far, k = far.reshape(x.shape), k.reshape(x.shape)
    return np.where(y > line[k, 1], 0.0, far), s[k]


def _relief(p, wide=9.0):
    """How far each texel stands out in light against what is about it: its ridges over nothing, its hollows under."""
    on = p.laid.astype(np.float32)
    return np.where(p.laid, p.L - gaussian_filter(p.L * on, wide) / np.maximum(gaussian_filter(on, wide), 1e-3), 0.0)


def _rime(p):
    """“a noxious horde of leering shantaks to whose wings still clung the rime and nitre of the nether pits” (The Dream-Quest of Unknown Kadath): of it the
    generator made a few white flecks at the torn hem. It lies here where frost gathers, along the arm, over the wrist and down the leading finger, before and
    behind, and thinner on whatever of the wing faces up; its lower edge runs out in points, and the picture's own ridges carry it farther than its hollows."""
    q, n = p.at
    down, along = _below(q)
    wing = ramp(0.115, 0.175, np.abs(q[..., 0])) * ramp(0.52, 0.60, q[..., 1])
    side = np.stack([along * np.sign(q[..., 0]), np.zeros_like(along), 0.35 * np.sign(n[..., 2])], -1)
    deep = 0.026 + 0.040 * _value_noise(side * 17.0, 11) + 0.034 * _value_noise(side * 61.0, 12)
    relief = _relief(p)
    crust = ramp(0.0, 0.32, 1.12 - down / deep + 3.0 * relief + 0.5 * (_value_noise(q * 70.0, 13) - 0.5)) * wing
    dust = ramp(0.25, 0.70, n[..., 1]) * ramp(0.42, 0.62, _value_noise(q * 16.0, 14)) * ramp(0.30, 0.06, down) * ramp(-0.03, 0.05, relief) * wing
    white = np.maximum(crust, 0.75 * dust).astype(np.float32)
    light, colour = p.covered(white > 0.0, ICE, np.array([0.0, 1.0, 0.0]), size=0.75, wide=0.05, even=0.8)
    p.over(np.clip(0.87 + 1.9 * (light - light[white > 0.5].mean()) + 1.5 * relief, 0.40, 0.98), colour, 0.94 * white)
    p.dye(RIME, 0.95, white)
    flecks = ramp(0.40, 0.58, p.L) * ramp(0.02, 0.09, relief) * ramp(0.20, 0.26, np.abs(q[..., 0])) * (1.0 - white)
    p.light(1.0 + 0.30 * flecks).dye(RIME, 0.6, flecks)


def _eyes(p):
    """“leering shantaks”: its eyes came a dull olive, no lighter and no darker than the face, and no leer was seen. The sockets and the balls go dark, and a
    small cold light is caught in each."""
    for middle in EYES:
        socket = p.ball(middle, 0.0200, 0.60)
        ball = p.ball(middle, 0.0125, 0.25)
        p.light(1.0 - 0.62 * socket).light(0.45, ball).dye((26, 26, 30), 0.85, ball)
        glint = p.ball(np.add(middle, (0.0, 0.0020, 0.0)), 0.0072, 0.35)
        p.L = p.L + (0.95 - p.L) * glint
        p.dye(RIME, 1.0, glint)


def _shantak(p):
    """“a noxious horde of leering shantaks to whose wings still clung the rime and nitre of the nether pits” (The Dream-Quest of Unknown Kadath): rime lies
    along the wings' leading edges, before and behind, where the generator had made a few white flecks at the torn hem; and for the leer, whose eyes had come a
    dull olive, the sockets and the balls go dark with a small cold light caught in each."""
    _rime(p)
    _eyes(p)


MENDED = {'shantak': _shantak}
