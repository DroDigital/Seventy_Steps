"""
The nimbus of 'Umr at-Tawil (docs/creature_models/umr_at_tawil.md, Phase 19c; formveil.py): "a potent nimbus", which "blazed frozenly over the shrouded skull
of the terrible Guide". Tongues of light that stand up from behind the head, to the full height of him, each pointed, and flat across a way of its own, so
that some of them face whoever looks.
"""

from __future__ import annotations

import numpy as np

import umr_rig as rig
from formkit import Ribbon

ROWS = 9


def ribbons(sk):
    out = []
    for k in range(rig.RAYS):
        way, long, across = rig.ray(k)
        middle, halves = rig.BLAZE + way * 0.10, {-1: [], 1: []}
        bow = np.cross(way, across) * 0.05 * np.sin(1.3 * k)
        for i in range(ROWS):
            t = i / (ROWS - 1)
            at = middle + way * long * t + bow * np.sin(np.pi * t)
            half = 0.125 * (0.35 + 0.65 * np.sin(np.pi * min(1.0, 0.18 + 0.9 * t))) * (1.0 - t) ** 0.55 + 0.002
            part = float(np.clip((t - 0.30) / 0.30, 0.0, 1.0))
            skin = {f'ray{k:02d}a': 1.0 - part, **({f'ray{k:02d}b': part} if part > 0 else {})}
            veil = 1.75 * min(1.0, 0.25 + t / 0.18) * (1.0 - t) ** 0.7  # (over one: its middle is solid, and only its sides and its tip are frayed)
            core = (at, skin, veil, t)
            halves[-1].append(((at - across * half, skin, 0.0, t), core))
            halves[1].append((core, (at + across * half, skin, 0.0, t)))
        out += [Ribbon(f'ray{k:02d}{side}', 'nimbus', halves[sign], light=True) for side, sign in (('a', -1), ('b', 1))]
    return out
