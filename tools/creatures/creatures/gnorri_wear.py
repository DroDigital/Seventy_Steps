"""
The gnorri's originals where they lie on it (tools/creatures/wear.py): the brute, its beard along the jaw, and the one fan on both forearms. The mouth cut
under its plate, and the skin between the two sides of its jaw, are the repository's own; so is the block it throws.
"""

from __future__ import annotations

import numpy as np

import gnorri_body as body
import gnorri_parts as parts
from wear_bodies import Body, whole
from wear_laid import laid_by, original
from wear_set import but_for, set_by

DROPPED = {'base': [((-0.140, 1.065, 0.400), 0.040)]}  # the wet of its right eye, which its painter laid on the rim of the socket the generator made
SKIN = 0.003  # metres about the walls of what was cut or stretched that are still taken for them


def _mouth(q):
    """Whether places are in the slit of its mouth, or on the floor of it (gnorri_body.py, `_edit`)."""
    x, y, z = body.raw(q).T
    slit = (np.abs(y - body.lip(z)) < np.interp(z, body.GAPE[:, 0], body.GAPE[:, 1]) + SKIN) & (np.abs(x) < body.MOUTH_SIDE) & (z > body.MOUTH_BACK - SKIN)
    top = body.floor(z) + body.FLOOR_THICK / 0.85
    return slit | ((np.abs(y - top) < 2 * SKIN) & (np.abs(x) < body.FLOOR_SIDE - SKIN) & (z > body.FLOOR[0, 0]) & (z < body.FLOOR[-1, 0]))


def laid(mod, sk):
    mod.MATCHED = True  # (the block is stone and none of its flesh, and what is painted of its jaw has the picture's own colours: gnorri_paint.py)
    fins = [set_by('gnorri_fin', lambda p, s=s: parts.fin_at(p, s)) for s in 'LR']
    return but_for(Body([whole(body.made()), laid_by(original('gnorri_beard'), parts.beard_at), *fins], mod.HEIGHT, apart=True), _mouth)
