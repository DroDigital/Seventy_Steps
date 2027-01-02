"""
The picture of the Order's priest (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

from wear_retouch import ramp

GOLD = (220, 178, 98)  # whitish gold: deeper than it is to be seen, for a lantern takes the yellow out of what is bright
BRIM = 0.763, 0.0100, 0.010, 0.10  # the tiara sits on the head aslant, the body one high: its edge behind, how much higher it is before, from where to how far on


def _dagon_priest(p):
    """“some of them had tall tiaras of that nameless whitish-gold metal”; “The material seemed to be predominantly gold, though a weird lighter lustrousness
    hinted at some strange alloy” (The Shadow over Innsmouth). The rim and the chased figures came gold and the ground they stand on a white enamel: all of it
    is the one pale metal, the ground paler than the rest, every light on it as it was, and what lies deep between the figures a little deeper, so that they
    are seen on its lit half too. The brow under it stays green."""
    y, z = p.at[0][..., 1], p.at[0][..., 2]
    edge = BRIM[0] + BRIM[1] * ((z - BRIM[2]) / BRIM[3]).clip(0.0, 1.0)
    tiara = ramp(edge - 0.001, edge + 0.002, y)
    p.light(0.80, tiara * ramp(0.72, 0.50, p.L))
    p.dye(GOLD, 0.80, tiara * (1.0 - 0.75 * ramp(0.07, 0.11, p.strength)))


MENDED = {'dagon_priest': _dagon_priest}
