"""
The Black Man's robe below the waist, made by hand on the finished body (black_man.extras): "a shapeless robe of some heavy black fabric"
("The Dreams in the Witch House"), falling from the hips to the ground in four panels round him, before, behind and at each side, each
two-sided and riding its skirt bone; the thighs push the front and the back as he strides (biped.Rig), and the sides a little. "His
feet were indistinguishable": the hem lies a finger above the ground, and the shoes under it are hardly seen.
"""

from __future__ import annotations

import biped
import black_man as body
from charles_le_sorcier_tunic import _flap as flap  # (the same panel: a ring of points round the hips, two-sided)

S = body.S

# the skirts' rows: from the hips, widening a little to a hem just off the ground (each a height, its half breadths)
ROWS = [(0.93 * S, 0.2, 0.172), (0.62 * S, 0.236, 0.206), (0.32 * S, 0.258, 0.226), (0.03, 0.274, 0.24)]


def _cut(name, around):
    """A panel's rows cut again at the knee, where the skirt folds, its angles across, and the bone each row rides (biped.skirt_rows)."""
    rows, bones = biped.skirt_rows(ROWS, body.TAILS, name)
    return rows, around, bones


def skirts():
    """The four panels: the front and the back over the legs, the two sides between, overlapping each a little."""
    front = flap(*_cut('tailF', (-52.0, -26.0, 0.0, 26.0, 52.0)))
    back = flap(*_cut('tailB', (-52.0, -26.0, 0.0, 26.0, 52.0)), back=True)
    left = flap(*_cut('tailL', (40.0, 65.0, 90.0, 115.0, 140.0)), inset=0.985)
    right = flap(*_cut('tailR', (-140.0, -115.0, -90.0, -65.0, -40.0)), inset=0.985)
    return [front, back, left, right]
