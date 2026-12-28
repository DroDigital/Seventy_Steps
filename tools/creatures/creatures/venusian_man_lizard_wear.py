"""
The Venusian man-lizard's originals where they lie on it (tools/creatures/wear.py): the frog-man posed, without its feet; the stump under each calf; the
ringed snout along its line; the tentacle its four are dressed in; and the sword, the tube and the pouch it carries.
"""

from __future__ import annotations

import numpy as np

import venusian_man_lizard_arms as arms
import venusian_man_lizard_body as made_by
import venusian_man_lizard_snout as snout
import venusian_man_lizard_tentacles as grown
from tube_dress import _along, _frames, _project
from wear_bodies import Body
from wear_laid import laid_by, original
from wear_lit import eyeballs
from wear_set import bent
from wear_source import Source

LIT = {'base': eyeballs([((side * 0.184, 1.964, 0.222), 0.056) for side in (1.0, -1.0)], 0.40)}  # a frog's great gold eyes, as the generator made them
INNER = 0.75  # of the snout's girth at a place: what of it is nearer its middle than this is the inside of the sock it was made as


def frog():
    b = made_by.made()
    keep = b.P[b.T].mean(1)[:, 1] > made_by.SHIN_CUT
    return Source(b.creature, b.P, b.T[keep], b.UV[keep])


def stump(side):
    return laid_by(original('eryx_stump', 0.847), lambda p: made_by._stump_place(p) * [side, 1.0, 1.0])


def _about(line, p):
    """Places about a line, its frame carried evenly along it: the share along it, how far to its left and to its upper side."""
    s = _project(line, p)
    way = _frames(line)[0]
    at = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
    d = np.stack([np.interp(s, at, way[:, k]) for k in range(3)], 1)
    off = p - _along(line, s)
    return s / at[-1], off[:, 0], (off * np.cross(d, [1.0, 0.0, 0.0])).sum(1)


def nose():
    girths, mean, line = snout._skin()
    long = float(np.linalg.norm(np.diff(snout.LINE, axis=0), axis=1).sum())
    way = _frames(snout.LINE)[0]
    middle = (np.arange(snout.ROWS) + 0.5) / snout.ROWS

    def place(p):
        t, left, up = _about(line, p)
        d = np.stack([np.interp(t, np.linspace(0.0, 1.0, len(way)), way[:, k]) for k in range(3)], 1)
        grow = (snout.girth(t) / np.interp(t, middle, mean))[:, None]
        return _along(snout.LINE, t * long) + grow * (left[:, None] * [1.0, 0.0, 0.0] + up[:, None] * np.cross(d, [1.0, 0.0, 0.0]))

    def outside(p):
        t, left, up = _about(line, p)
        r = np.hypot(left, up)
        return (t > 0.0) & (t < 1.1) & (r < 0.42) & (r > INNER * snout._read(girths, np.clip(t, 0.0, 1.0), np.arctan2(left, up)))
    return laid_by(original('eryx_snout'), place, keep=outside)


def held(kind, frame):
    def place(p):
        q = p.copy()
        if kind == 'sword':  # (its guard and its pommel drawn in to the grip: arms._brought)
            q[:, ::2] *= np.minimum(1.0, arms._girth(p[:, 1]) / np.maximum(np.hypot(p[:, 0], p[:, 2]), 1e-6))[:, None]
        return arms._set(arms._to_local(kind, q), frame)
    return laid_by(original('eryx_' + kind), place)


def laid(mod, sk):
    tube, frames = grown.TUBES['tentacle'], arms.frames(mod.J)
    ropes = [bent(tube['creature'], p['src'], p['points'], p['tris'], tube['height']) for p in grown.dressed().pieces(sk)]
    return Body([frog(), stump(1.0), stump(-1.0), nose(), *ropes, *(held(kind, frames[kind]) for kind in arms.KINDS)], mod.HEIGHT)
