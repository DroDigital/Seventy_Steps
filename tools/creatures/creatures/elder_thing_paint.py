"""
The Elder Thing's page ("At the Mountains of Madness", ch. II; docs/creature_models/elder_thing.md). Its body wears the pictures the generator made for it
(tools/creatures/wear.py): what is asked here of the body is their colours, wherever one of its pieces was laid. What is painted is the repository's own
work on it: the wiry cilia of its head, "of various prismatic colours", each wire one of them, dark at its root and catching the light toward its tip, none
so clear a hue that it could be taken for an anomaly's; and its five-sided device, cold dark metal with a pale crystal at its front that does not glow.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import elder_thing_parts as parts
import elder_thing_whole as whole
from shells import smooth

PRISM = np.array([(0.22, 0.42, 0.41), (0.36, 0.29, 0.46), (0.47, 0.29, 0.32), (0.53, 0.44, 0.24), (0.31, 0.43, 0.27), (0.26, 0.34, 0.49)])
METAL, SHEEN, CRYSTAL = np.array([0.17, 0.195, 0.215]), np.array([0.15, 0.16, 0.17]), np.array([0.27, 0.38, 0.39])


def _cilia(p):
    """The colour of places on the wires: each its own of the prism's, running on a little toward the next along it."""
    P, _, of, along = parts.cilia(0)
    d, i = cKDTree(P).query(p, k=4)
    w = 1.0 / (d + 1e-4)
    w = np.where(of[i] == of[i[:, :1]], w, 0.0)
    t = (along[i] * w).sum(1) / w.sum(1)
    hue = (of[i[:, 0]] * 2.618 + 1.6 * t) % len(PRISM)  # (so that no two side by side are alike)
    low = hue.astype(int)
    col = PRISM[low] + (PRISM[(low + 1) % len(PRISM)] - PRISM[low]) * (hue - low)[:, None]
    return col * (0.38 + 0.92 * smooth(0.0, 0.85, t))[:, None]


def _device(p, n):
    shine = np.clip(n[:, 1] * 0.5 + n[:, 2] * 0.4 + 0.35, 0.0, 1.0) ** 3
    front = smooth(0.63, 0.66, p[:, 2])[:, None]
    return (METAL + shine[:, None] * SHEEN) * (1.0 - front) + CRYSTAL * front


def _device_on(surf, sk):
    """Whether each texel is on the device: it alone is carried by the device's bones."""
    return np.char.startswith(np.array(sk.names), 'emitter')[surf.bone]


def paint(surf, kit, skin, mod, sk):
    page, m = np.zeros(surf.pos.shape), surf.mask
    device = m & _device_on(surf, sk)
    which = np.where(device, -1, whole.LAID.which(surf))
    for k, shell in enumerate(whole.SHELLS):
        on = m & (which == k)
        if on.any():
            page[on] = _cilia(surf.pos[on]) if shell.kind == 'cilia' else whole.colour(shell, surf.pos[on])
    if device.any():
        page[device] = _device(surf.pos[device], surf.nrm[device]) * (0.62 + 0.38 * surf.ao[device])[:, None]
    return np.clip(page, 0.0, 1.0), np.zeros(m.shape)
