"""
The limbs of a body made one skin (one_skin.py), given back the limb the generator made alone, whose relief was unrolled along each of them
(tools/creatures/wear.py, `creatures/<id>_wear.py`). A limb longer than that one reads it there and back again (one_skin.Relief.at), so every such stretch
of it is a part of its own.
"""

from __future__ import annotations

import numpy as np

from wear_laid import original
from wear_source import Carried

PAST = 0.04  # of a stretch: how far past its ends its points are laid too, so that a place at an end has them on both its sides


def _across(v, d):
    """Ways across a line that runs along `d`, of one length."""
    v = v - d * (v * d).sum(1, keepdims=True)
    return v / np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-9)


def limb(limbs, k, tube, under):
    """Limb `k` of `limbs` (one_skin.Limbs) as parts of the original its relief was read from: `tube` that one straightened (tube_dress.Tube, or its like),
    `under` where the middle of its underside lies round it, both as its Relief has them."""
    relief, (c, t, down, way, gone) = limbs.all[k].relief, limbs.line(k)
    from_, to = relief.stretch
    f = (tube.u - from_) / (to - from_)
    on = (f > -PAST) & (f < 1.0 + PAST) & ~getattr(tube, 'is_mouth', np.zeros(len(f), bool))
    round_ = ((np.arctan2(tube.y, tube.x)[on] - under + np.pi) % (2 * np.pi)) / (2 * np.pi)
    source, out = original(tube.body.creature, tube.body.height), []
    for n in range(int(np.ceil(gone[-1] / relief.repeat))):
        phase = relief.repeat * (n + (1.0 - f[on] if n % 2 else f[on]))
        here = (phase >= gone[0]) & (phase <= gone[-1])
        if here.sum() < 100:
            continue
        at = lambda v: np.stack([np.interp(phase[here], gone, v[:, i]) for i in range(3)], 1)  # noqa: E731,B023
        d = at(way)
        d /= np.linalg.norm(d, axis=1, keepdims=True)
        v, turn, place = _across(at(down), d), round_[here], np.interp(phase[here], gone, t)
        a = (turn - 0.5) * 2 * np.pi
        ways = np.cos(a)[:, None] * v + np.sin(a)[:, None] * np.cross(d, v)
        girth = limbs.all[k].girth(place / limbs.all[k].n)
        stands = limbs.stands(np.stack([np.full(len(place), float(k)), place, girth, girth, turn, phase[here]], 1))
        out.append(Carried(source, at(c) + ways * (girth * stands)[:, None], ways, tube.P[on][here]))
    return out
