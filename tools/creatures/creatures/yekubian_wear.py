"""
The Yekubian's originals where they lie on it (tools/creatures/wear.py): the trunk that was made bent in a C, straightened and laid on its own line; the comb
laid twice along its back; the arm's two joints four times and the leg twelve; and the box it holds. The ring of red spikes and the fringe were shaped from
another creature's tentacle and never made red: they are the repository's own.
"""

from __future__ import annotations

import numpy as np

import yekubian_body as trunk_
import yekubian_box as box_
import yekubian_crest as crest_
import yekubian_limbs as limbs_
import yekubian_ring as ring_
from wear_bodies import Body
from wear_laid import laid_by, original
from wear_set import by_place

HANDMADE = tuple(f'cil{k}' for k in range(ring_.CILS))  # the fringe, in its painter's colours: beside the wet white of the disc it was dyed paper white


def _arm(s, upper):
    """One joint of the arm made, as the arm `s` wears it: the hand drawn larger than the arm it is on."""
    def place(p):
        if not upper:
            p = p + (limbs_.HAND - 1.0) * (p - limbs_.WRIST) * trunk_.smooth(-0.02, -0.20, p[:, 0])[:, None]
        return limbs_.lay_arm(s, p, upper)
    return laid_by(original('yekubian_arm'), place, keep=lambda p: limbs_.is_upper(p) == upper)


def laid(mod, sk):
    out = [laid_by(original('yekubian'), trunk_.laid)]
    out += [laid_by(original('yekubian_comb'), lambda p, k=k: crest_.set_down(np.stack(crest_.place(p, k), 1))) for k in (0, 1)]
    out += [_arm(s, upper) for s in limbs_.ARMS for upper in (True, False)]
    out += [laid_by(original('yekubian_leg'), lambda p, s=s: limbs_.lay_leg(s, p)) for s in limbs_.LEGS]
    out.append(laid_by(original('yekubian_box'), box_.lay))
    return by_place(Body(out, mod.HEIGHT, apart=True), *(np.asarray(p, float) for _, p, *_ in ring_.dense()))
