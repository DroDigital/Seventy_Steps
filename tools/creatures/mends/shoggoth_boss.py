"""
The Elder Shoggoth's pictures (tools/creatures/wear_retouch.py): the mass, and the one tentacle its pseudopods and the lesser shoggoth's are dressed in.
"""

from __future__ import annotations

from mends.shoggoth import PUSTULE, eyes_of, glistening
from wear_retouch import ramp


def _shoggoth_boss(p):
    """“myriads of temporary eyes forming and unforming as pustules of greenish light all over the tunnel-filling front” (At the Mountains of Madness): its eyes
    came the yellow and the rose of old ivory. Its slime is black, and the lesser one's (`glistening`); the white of the backdrop had run into three clefts of its
    foot."""
    foot = ramp(0.20, 0.16, p.at[0][..., 1])
    glistening(p, 0.6 * (1.0 - eyes_of(p, 0.24)))
    p.light(0.35, eyes_of(p, 0.24) * foot)
    p.dye(PUSTULE, 0.72, eyes_of(p, 0.32) * (1.0 - foot))


MENDED = {'shoggoth_boss': _shoggoth_boss}
