"""
The ribbons of the window (docs/creature_models/zann_window_thing.md, Phase 19b; formveil.py): the strings, "what the music looks like from here",
strung across the dark well past the sill, so that they slide behind its edge as one goes by; and the dark that comes in over it.
"""

from __future__ import annotations

import numpy as np

import zann_rig as rig
from formkit import Ribbon

WIDE = 0.017  # metres to half a string at its loudest


def _strings():
    out = []
    for k in range(rig.STRINGS):
        lo, hi = rig.string_at(k)
        rows = []
        for t in np.linspace(0.0, 1.0, 11):
            mid = lo + (hi - lo) * t
            shake = float(np.sin(np.pi * t)) ** 0.8
            skin = {f'str{k}v': shake, f'str{k}': 1.0 - shake} if 0.0 < t < 1.0 else {f'str{k}': 1.0}
            rows.append(((mid - [WIDE, 0, 0], skin, 1.0, t), (mid + [WIDE, 0, 0], skin, 1.0, t)))
        out.append((f'string{k}', 'strings', rows, True))
    return out


def _fumes():
    """Each strand in two halves joined down its middle, where it is thickest, and gone at its two edges: laid as one, its sides were cut off square."""
    out = []
    for j in range(rig.FUMES):
        halves, n = {-1: [], 1: []}, 10
        for i in range(n + 1):
            t = i / n
            along = t * (rig.PUFFS - 0.2)
            at = rig.fume_at(j, 0) + (rig.fume_at(j, 1) - rig.fume_at(j, 0)) * along
            half = 0.095 * (0.55 + 0.9 * t) * (1.0 - 0.75 * max(0.0, t - 0.7) / 0.3)
            k = min(rig.PUFFS - 1, int(along))
            part = min(1.0, max(0.0, (along - k - 0.6) / 0.4)) if k < rig.PUFFS - 1 else 0.0
            skin = {f'fume{j}{k}': 1.0 - part, **({f'fume{j}{k + 1}': part} if part > 0 else {})}
            veil = 0.95 * min(1.0, t / 0.12) * (1.0 - t) ** 0.7
            middle = (at + [0.0, 0.006, 0.0], skin, veil, t)
            halves[-1].append(((at - [half, 0, 0], skin, 0.0, t), middle))
            halves[1].append((middle, (at + [half, 0, 0], skin, 0.0, t)))
        out += [(f'fume{j}{side}', 'fumes', halves[sign], False) for side, sign in (('a', -1), ('b', 1))]
    return out


def ribbons(sk):
    return [Ribbon(name, part, rows, light=light) for name, part, rows, light in (*_strings(), *_fumes())]
