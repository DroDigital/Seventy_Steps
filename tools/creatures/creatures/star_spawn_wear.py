"""
The star-spawn's originals where they lie on it (tools/creatures/wear.py): the body as it was made, its mantle drawn out and hung, without the arms it was
made standing on; and the one arm made alone, along each of the eight it goes on. Its eyes, the beak and the feelers are the repository's own.
"""

from __future__ import annotations

import numpy as np

import star_spawn_body as made_by
import star_spawn_flesh as flesh
import star_spawn_source as source
import wear_relief
from region_skin import segment
from wear_bodies import Body
from wear_set import as_told
from wear_source import Source

LOW = 0.45  # of its height: its own arms are all under this


def _trunk():
    b = flesh.made()
    mid = flesh.own(b.P[b.T].mean(1))
    keep = np.ones(len(mid), bool)
    low = np.flatnonzero(mid[:, 1] < LOW)
    for line, r in source.tubes():
        for a, c in zip(line[:-1], line[1:]):
            keep[low] &= segment(mid[low], a, c) > r
    return Source(b.creature, b.P, b.T[keep], b.UV[keep])


def _own():
    """Points of its eyes, its beak and its feelers. (Its lids lie on the brow it was made with, and wear that.)"""
    r = np.random.default_rng(5)
    out = []
    for e in made_by.pieces():
        if not e['bones'][0].startswith('lid'):
            tri = np.asarray(e['points'], float)[np.asarray(e['tris'], int)]
            out.append(np.einsum('tnk,tkd->tnd', r.dirichlet(np.ones(3), (len(tri), 20)), tri).reshape(-1, 3))
    return np.concatenate(out)


def laid(mod, sk):
    mod.MATCHED = True  # (what is made by hand here is painted from the same pictures: star_spawn_paint.py)
    limbs, tube = flesh.limbs(), flesh._tube()
    out = [_trunk()] + [part for k in range(len(limbs)) for part in wear_relief.limb(limbs, k, tube, flesh.UNDER)]
    skin = np.concatenate([np.asarray(s.rough.tree.data) for s in out])
    return as_told(Body(out, mod.HEIGHT), [(skin, -1), (_own(), -2)])
