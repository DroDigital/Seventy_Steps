"""
The three pieces the Daemon Pipers are laid of (tools/creatures/wear_retouch.py): the mass, the paws, the flutes. They came lilac, blue-grey and orange,
and the flute whole.
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter

from wear_retouch import ramp

CLAY = np.array([0.0062, 0.0105], np.float32)  # (Oklab's colour) the grey of wet clay with a little violet in it
BRIGHT = 0.90  # how light the flute is before its gleams are held back
IVORY, GLEAM = (222, 192, 124), (252, 242, 205)  # the flute where it is dull, and where it is polished: by a lantern their colour tells them apart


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
    """“the high, thin whining / Of a cracked flute clutched in a monstrous paw” (Azathoth): it came whole, and the orange of bamboo. Old ivory, yellow also
    where it is brightest (a white there is blue by the moon, and the flute “is read first, always”: docs/creature_models/daemon_pipers.md), its darker
    sides let up toward the lit one, its polish and the light along its grain paler than the rest; and down
    one side of it, from its foot to half its length, the crack as it goes in bone: black, and its edges pale."""
    p.L = np.where(p.L > 0.25, BRIGHT * (np.maximum(p.L, 0.25) / BRIGHT) ** 0.70, p.L * 1.45)
    much = p.laid.astype(np.float32)
    broad, wide = np.where(much > 0, p.L, 0.0), 0.004 * p.L.shape[0]
    broad = gaussian_filter(broad, wide) / np.maximum(gaussian_filter(much, wide), 1e-2)
    polished = np.clip(ramp(0.70, 0.90, 0.6 * broad + 0.4 * p.L) + 4.0 * np.clip(p.L - broad, -0.05, 0.05), 0.0, 1.0)
    p.light(1.0 + 0.10 * polished)
    p.L = np.where(p.L > BRIGHT, BRIGHT + 0.6 * (p.L - BRIGHT), p.L)
    p.dye(IVORY, 0.74, 1.0 - polished).dye(GLEAM, 0.9, polished)
    q = p.at[0]
    middle = 0.5 * (q.reshape(-1, 3).min(0) + q.reshape(-1, 3).max(0))
    x, up, z = q[..., 0] - middle[0], q[..., 1], q[..., 2] - middle[2]
    goes = 0.62 + 0.16 * np.sin(23.0 * up) + 0.10 * np.sin(61.0 * up + 1.0) + 0.05 * np.sin(139.0 * up)
    off = np.abs((np.arctan2(z, x) - goes + np.pi) % (2.0 * np.pi) - np.pi) * np.hypot(x, z)
    wide = 0.0062 * ramp(0.56, 0.10, up)
    p.light(1.08, ramp(wide + 0.0070, wide + 0.0015, off) * (up < 0.55))
    split = ramp(wide + 0.0012, wide - 0.0004, off) * (up < 0.55)
    p.over(0.10, np.array([0.002, 0.004], np.float32), split)


MENDED = {'daemon_pipers_a4': _mass, 'daemon_pipers_paw3': _paw, 'daemon_pipers_flute': _flute}
