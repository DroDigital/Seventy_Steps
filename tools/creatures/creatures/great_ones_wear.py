"""
The Great One's originals where they lie on it (tools/creatures/wear.py): the gowned dancer's bodice and arms with the face of Ngranek set on her neck, one
skin; its left ear, which was made hidden in hair, the right one's looking-glass self; the barefoot dancer's legs; the gown, the mantle, the sash's two ends
(cut from the mantle, and dyed as the girdle is) and the seven locks, each as it was laid from what was made; the crown and the halo. The inside of its mouth is the repository's own.
"""

from __future__ import annotations

import numpy as np

import great_ones_body as body
import great_ones_cloth as cloth
import great_ones_mouth as mouth
import great_ones_paint as paint
import great_ones_regalia as regalia
import great_ones_shells as shells
from wear_bodies import Body, whole
from wear_laid import laid_by, original
from wear_set import Lacking, as_told, bent, but_for, fused
from wear_source import Source

FINE = {'skirt': (360, 200), 'mantle': (160, 200), 'sashA': (24, 160), 'sashB': (24, 160)}  # how finely a sheet's places are told, across and down
STRAND = (12, 160)  # and a lock's
MIRROR = np.array([-1.0, 1.0, 1.0])


def _ear():
    b = body.head()
    P = b.P * MIRROR
    mine = paint._twin(P[b.T].mean(1))
    return Lacking(Source(b.creature, P, b.T[mine][:, ::-1], b.UV[mine][:, ::-1]), lambda q: ~paint._twin(q))


def _sheet(name, source):
    """A sheet of cloth or of hair as it was laid from the outside of what was made."""
    s = shells.sheet(name)
    across, down = FINE.get(name, STRAND)
    P, T = cloth.Sheet(across, down, s.closed, s.at, s.of, s.source, s.turned).mesh()
    return bent(source, s.source().P[s.of(*s.grid(across, down))], P, T)


def laid(mod, sk):
    gown, head, legs, cloak = whole(body.gowned()), whole(body.head()), whole(body.legs()), original('great_ones_mantle')
    out = [Lacking(gown, paint.headed), Lacking(head, lambda q: ~paint.headed(q) | paint._twin(q)), _ear()]
    P = body.gowned().P
    parts = [(P[body._above_belt(P) > 0.0], 0), (body.head().P, 0)]

    def more(source, points=None):
        parts.append((source.L if points is None else points, len(out)))
        out.append(source)
    for s, m in (('L', 1.0), ('R', -1.0)):
        more(laid_by(legs, lambda p, s=s: body.slimmed(p, s), keep=lambda p, m=m: (p[:, 1] < body.BARE * body.LEG + 0.02) & (m * p[:, 0] > 0.0)))
    more(_sheet('skirt', gown))
    for name in cloth.NAMES[1:]:
        more(_sheet(name, original('great_ones_sash') if name.startswith('sash') else cloak))
    for name in shells.hair.LOCKS:
        more(_sheet(name, head))
    for name in ('crown', 'halo'):
        more(laid_by(original('great_ones_' + name), lambda p, name=name: regalia.placed(name, p)))
    return but_for(fused(as_told(Body(out, mod.HEIGHT, apart=True), parts), (0, 1, 2)), lambda q: mouth.inside(q) > 0.5)
