"""
The star-spawn's originals where they lie on it (tools/creatures/wear.py): the body as it was made, its mantle drawn out and hung, without the arms it was
made standing on, and the hide of its mantle on what the code drew over the feelers, where two of those were; and the one arm made alone, along each of the
eight it goes on. Its eyes, the beak and the feelers are the repository's own.
"""

from __future__ import annotations

import numpy as np

import last_build
import star_spawn_body as made_by
import star_spawn_flesh as flesh
import star_spawn_source as source
import wear_relief
from region_skin import segment
from wear_bodies import Body
from wear_pelt import Pelt
from wear_set import as_told
from wear_source import Carried, Source

LOW = 0.45  # of its height: its own arms are all under this
BARE, CHIN = 0.04, (1.2, 2.15)  # metres off everything generated from which its skin is the code's; and between what heights that is, over the feelers
ASIDE = 0.9, -0.9  # from there to the stretch of its mantle that is worn there: up, and back along its side
MANTLE = ('star_spawn', 180, (-0.05, 0.20, 0.50, 0.68), 0)  # a stretch of the back of its mantle that has neither folds nor the pale marks of its crown
MATCHED = True  # what is made by hand here is painted from the same pictures (star_spawn_paint.py)


def _trunk():
    b = flesh.made()
    mid = flesh.own(b.P[b.T].mean(1))
    keep = np.ones(len(mid), bool)
    low = np.flatnonzero(mid[:, 1] < LOW)
    for line, r in source.tubes():
        for a, c in zip(line[:-1], line[1:]):
            keep[low] &= segment(mid[low], a, c) > r
    return Source(b.creature, b.P, b.T[keep], b.UV[keep])


def _chin(sk, trunk, limbs):
    """The skin over its feelers in the hide of its mantle's right side: a stretch that has no folds, was unwrapped nearly in one piece, and is as light."""
    d = last_build.mesh('star_spawn')
    P, T = d['pos0'].astype(float), d['tris0'].astype(int)
    hide = [k for k, name in enumerate(sk.names) if not name.startswith(('eye', 'lid', 'beak', 'feel'))]
    mid = P[T].mean(1)
    T = T[np.isin(d['bi0'][T[:, 0], 0], hide) & (mid[:, 1] > CHIN[0]) & (mid[:, 1] < CHIN[1]) & (mid[:, 2] > 0.5)]
    flat = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    area, r = np.linalg.norm(flat, axis=1), np.random.default_rng(3)
    who = r.choice(len(T), 16000, p=area / area.sum())
    q, n = np.einsum('nk,nkd->nd', r.dirichlet(np.ones(3), len(who)), P[T[who]]), flat[who] / area[who, None]
    bare = (np.min([s.rough(q) for s in [trunk, *limbs]], 0) > BARE) & (n[:, 2] > 0.1) & (np.abs(q[:, 0]) < 0.45)
    q, n = q[bare], n[bare]
    on = np.stack([np.full(len(q), -2.0), q[:, 1] + ASIDE[0], q[:, 0] + ASIDE[1]], 1)
    for _ in range(6):  # (straight in from its right, not to whatever is nearest: a bulge would draw a hand's breadth together to a point)
        at, share, _ = trunk.near(on, np.tile([-1.0, 0.0, 0.0], (len(q), 1)))
        place = np.einsum('nk,nkd->nd', share, trunk.tri[at])
        on[:, 0] = place[:, 0]
    return Carried(trunk, q, n, place, trunk.N[at])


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
    limbs, tube, trunk = flesh.limbs(), flesh._tube(), _trunk()
    arms = [part for k in range(len(limbs)) for part in wear_relief.limb(limbs, k, tube, flesh.UNDER)]
    out = [trunk, _chin(sk, trunk, arms)] + arms
    skin = np.concatenate([np.asarray(s.rough.tree.data) for s in out])
    body = as_told(Body(out, mod.HEIGHT), [(skin, -1), (_own(), -2)])
    of = tuple(range(len(out)))
    body.laid.pelts = [Pelt(MANTLE, 3.4, (0.0, -1.0, 0.0), 0.22, of=of, kin=0.045)]  # (over the thick roots of its arms, where the one arm's is drawn out to go round)
    return body
