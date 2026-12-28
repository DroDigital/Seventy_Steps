"""
The three pieces the Daemon Pipers are laid of (tools/creatures/wear_retouch.py): the mass, the paws, the flutes. They came lilac, blue-grey and orange.
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

CLAY = np.array([0.0062, 0.0105], np.float32)  # (Oklab's colour) the grey of wet clay with a little violet in it


def _clay(p, share):
    """The colour of the piece in the mean brought to the clay's, and what differs about it `share` as strong."""
    p.ab = CLAY + (p.ab - p.ab.mean((0, 1))) * share


def _mass(p):
    """The sheet's “grey of wet clay, a little violet low down”: grey above, and the lilac it came in kept low."""
    was = p.ab.copy()
    _clay(p, 0.8)
    low = 0.45 * ramp(0.40, 0.05, p.at[0][..., 1])
    p.ab = p.ab + (was - p.ab) * low[..., None]


def _paw(p):
    """“grey of wet clay”: the paws are of the mass they come out of."""
    _clay(p, 0.7)


def _flute(p):
    """“the flutes old ivory, the crack black with a pale edge”: they came the orange of bamboo."""
    p.dye((214, 198, 158), 0.72).light(1.10, ramp(0.25, 0.5, p.L), about=0.80)


MENDED = {'daemon_pipers_a4': _mass, 'daemon_pipers_paw3': _paw, 'daemon_pipers_flute': _flute}
