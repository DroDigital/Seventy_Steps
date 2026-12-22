"""
What the bhole's skin does of itself (docs/creature_models/dhole.md, Phase 16b): "a great slippery length which grew alternately convex
and concave with wriggling". Four waves, a quarter of a swell apart, which its clips weigh in turn so that the swelling and the pinching
run along the whole of it; six lumps up the raised length, for what is swallowed or brought up; the mouth, opened wide, or drawn in and
pushed out, and three lobes of its lip that feel about one after another; and the length gone slack and flat where it lies. Offsets of
the rest pose, from the place along the line (dhole_body.py).
"""

from __future__ import annotations

import numpy as np

import dhole_body as made
from dhole_rig import BASE, DEEP, LINE, LONG, LUMP, LUMP_WIDE, LUMPS

LIP = LINE.lip


def _at(p):
    """Each point's place along the line, and its offset from it."""
    s, _ = LINE.near(p)
    return s, np.asarray(p, float) - LINE.at(s)


def _sides(s, off):
    a, b = made._unit(LINE.at(s, 'Al')), made._unit(LINE.at(s, 'Bl'))
    return a, b, np.einsum('ij,ij->i', off, a), np.einsum('ij,ij->i', off, b)


def wave(quarter):
    def of(p, n, bones, w):
        s, off = _at(p)
        k = DEEP * np.cos(2 * np.pi * s / LONG - quarter * np.pi / 2) * (1.0 - 0.6 * made.smooth(LIP - 0.7, LIP - 0.1, s))
        return off * k[:, None]
    return of


def lump(i):
    """A swallowed thing's bulge, most on the back and the sides (in the crook of a bend it would stand up as a ruff)."""
    def of(p, n, bones, w):
        s, off = _at(p)
        crook = np.clip(np.einsum('ij,ij->i', made._unit(off), made._unit(LINE.at(s, 'Bl'))), 0.0, 1.0)
        return off * (LUMP * np.exp(-((s - LUMPS[i]) / LUMP_WIDE) ** 2) * (1.0 - 0.55 * crook))[:, None]
    return of


def gape(p, n, bones, w):
    """The mouth wide, its lip turned a little back."""
    s, off = _at(p)
    T = LINE.at(s, 'T')
    return off * (0.26 * made.smooth(LIP - 0.75, LIP - 0.05, s))[:, None] - T * (0.07 * made.smooth(LIP - 0.2, LIP, s))[:, None]


def purse(p, n, bones, w):
    """The end drawn in blunt and round, like a bag's neck, the mouth all but closed."""
    s, off = _at(p)
    T = LINE.at(s, 'T')
    x = np.clip((s - (LIP - 0.5)) / 0.5, 0.0, 1.0)
    return off * (np.sqrt(1.0 - (0.96 * x) ** 2) - 1.0)[:, None] + T * (0.05 * made.smooth(LIP - 0.42, LIP, s))[:, None]


def lobe(turn):
    """A third of the lip reached out and curled in, `turn` degrees round from its upper side."""
    def of(p, n, bones, w):
        s, off = _at(p)
        _, _, a, b = _sides(s, off)
        round_ = np.degrees(np.arctan2(a, -b)) - turn
        near = np.clip(np.cos(np.radians(round_)), 0.0, 1.0) ** 1.5 * made.smooth(LIP - 0.42, LIP - 0.02, s)
        return LINE.at(s, 'T') * (0.2 * near)[:, None] - off * (0.2 * near)[:, None]
    return of


def slump(p, n, bones, w):
    """The length slack where it lies: its underside flat, its flanks spread."""
    s, off = _at(p)
    A, B, a, b = _sides(s, off)
    on = made.smooth(BASE + 0.5, BASE + 1.4, s) * (1.0 - 0.45 * made.smooth(LIP - 0.5, LIP, s))
    down = np.where(b > 0.0, -0.36 * b, -0.08 * b)
    return A * (0.13 * a * on)[:, None] + B * (down * on)[:, None]


TABLE = {**{f'wave{k}': wave(k) for k in range(4)}, **{f'lump{i}': lump(i) for i in range(6)}, 'gape': gape, 'purse': purse,
         **{f'lobe{i}': lobe(120.0 * i) for i in range(3)}, 'slump': slump}
