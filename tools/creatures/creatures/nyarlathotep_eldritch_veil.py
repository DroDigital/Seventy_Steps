"""
What is in the hollow of the Crawling Chaos (docs/creature_models/nyarlathotep.md, Phase 20e: "blind, voiceless, tenebrous, mindless"): three arms of a slow
black wind going round and in, on the bone `whirl`; and, for as long as a glance lasts, three lobes of something burning far down in it, on the bone `lobes`,
that is nothing till a clip lets it be. Metres, off the hollow as it is made.
"""

from __future__ import annotations

import numpy as np

import nyarlathotep_eldritch_pieces as at
from formkit import Ribbon

PAGE = 128
FORM = {'light': [], 'distortion': {'kind': 'shimmer', 'parts': ['hood']}}
ARMS, ROWS = 3, 11
IN = at.OPENS / np.linalg.norm(at.OPENS)  # the way out of it
UP = np.array([0.0, 1.0, 0.0]) - IN * IN[1]
UP /= np.linalg.norm(UP)
SIDE = np.cross(UP, IN)
EYE = at.HOLLOW - IN * 0.27  # where the three lobes are, behind the wind


def _on(r, a, deep, middle=at.HOLLOW):
    return middle + (SIDE * np.sin(a) + UP * np.cos(a)) * r - IN * deep


def ribbons(sk):
    out = []
    for k in range(ARMS):
        rows = []
        for i in range(ROWS):
            t = i / (ROWS - 1)
            r, a, deep = 0.40 - 0.26 * t ** 0.9, 2 * np.pi * k / ARMS + 4.4 * t, 0.06 + 0.16 * t ** 1.5
            wide = 0.030 + 0.060 * np.sin(np.pi * min(1.0, 0.25 + 0.75 * (1 - t)))
            there = 0.50 * np.sin(np.pi * (0.10 + 0.86 * t)) ** 0.8
            rows.append(tuple((tuple(float(v) for v in _on(r + s * wide, a, deep + 0.02 * s)), {'whirl': 1.0}, there * (1.0 if s < 0 else 0.25), t) for s in (-1.0, 1.0)))
        out.append(Ribbon(f'wind{k}', 'hood', rows))
    for k in range(3):
        a = 2 * np.pi * k / 3
        mid = _on(0.105, a, 0.0, EYE)
        rows = []
        for i in range(6):
            t = i / 5
            r = 0.030 + 0.150 * t
            wide = 0.058 * np.sin(np.pi * (0.10 + 0.84 * t)) ** 0.8
            side = SIDE * np.cos(a) - UP * np.sin(a)
            mid = _on(r, a, 0.0, EYE)
            rows.append(tuple((tuple(float(v) for v in mid + side * s * wide), {'lobes': 1.0}, 0.9, t) for s in (-1.0, 1.0)))
        out.append(Ribbon(f'lobe{k}', 'hood', rows, light=True))
    return out


def capsules(sk):
    p, q = (tuple(float(v) for v in at.HOLLOW - IN * d) for d in (0.05, 0.30))
    return {'whirl': (p, q, 0.40), 'lobes': (p, q, 0.12)}
