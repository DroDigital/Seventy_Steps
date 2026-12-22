"""
Where the Venusian man-lizard's stumps are while the game carries it (docs/creature_models/venusian_man_lizard.md: "each sucker lands
flat, holds, and has to be peeled off the ground from the heel"). A blow that carries it over the ground moves the model evenly over the
move's own frames (systems/movement.ts), so a stump that stands has to slide back under it by as much: here each stump is keyed by where
it stands in the world and `trodden` takes the carry off again, so nothing that is down ever slides. A stump leaves the ground as a
sucker does: the heel first, the fore rim last (`peel`, biped_gait.Footwork.rolled).
"""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np

import biped_gait as gaitkit


@dataclass
class Step:
    """One key of a stump's way: the frame, how far it stands ahead of (and beside, and above) where it stood at first in the world, how
    far it is peeled onto its fore rim, how it is tipped in the air (toes down +), and how it is gone to."""
    f: float
    z: float = 0.0
    y: float = 0.0
    x: float = 0.0
    peel: float = 0.0
    tip: float = 0.0
    ease: str = 'smooth'


def carried(window, distance):
    """How far the game has carried the body by a frame."""
    w0, w1 = window
    return lambda f: distance * min(1.0, max(0.0, (f - w0) / max(1e-6, w1 - w0)))


def _at(steps, f):
    from keykit import EASE
    if f <= steps[0].f:
        return np.array([steps[0].x, steps[0].y, steps[0].z, steps[0].peel, steps[0].tip])
    for a, b in zip(steps, steps[1:]):
        if f <= b.f:
            u = EASE[b.ease]((f - a.f) / max(1e-6, b.f - a.f))
            p, q = (np.array([s.x, s.y, s.z, s.peel, s.tip]) for s in (a, b))
            return p + (q - p) * u
    s = steps[-1]
    return np.array([s.x, s.y, s.z, s.peel, s.tip])


def trodden(c, mod, go, paths, sides='LR'):
    """`c`'s stumps by where they stand in the world: `go` how far the body has been carried by each frame (carried), `paths`
    {side: [Step]}; the stumps' own keys, if the clip has any, are laid under it."""
    home = {s: np.asarray(c.base['foot' + s], float) for s in sides}
    work = {s: gaitkit.Footwork(mod.J, s, home[s]) for s in sides}
    yaw = {s: float(np.asarray(c.base.get('foot' + s + '_rot', (0.0, 0.0, 0.0)))[1]) for s in sides}

    def layer(f, ch):
        back = go(f)
        for s in sides:
            x, y, z, peel, tip = _at(paths[s], f) if s in paths else np.zeros(5)
            at = np.array([x, y, z - back])
            if peel > 0.0:
                at = at + work[s].rolled(peel, yaw[s]) - home[s]
                ch.add('foot' + s + '_rot', (peel, 0.0, 0.0))
                ch.add('toe' + s, (peel,))
            ch.add('foot' + s, at)
            if tip:
                ch.add('foot' + s + '_rot', (tip, 0.0, 0.0))
    c.layer(layer)
    return c
