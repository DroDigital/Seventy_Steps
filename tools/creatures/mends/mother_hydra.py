"""
Mother Hydra's pictures (tools/creatures/wear_retouch.py): three pieces made one by one, brought to the one hide of her kind: “I think their predominant
colour was a greyish-green, though they had white bellies” (The Shadow over Innsmouth).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

SEA = (74, 98, 89)  # the greyish-green of her back, arms, necks and tendrils
BONE = (196, 186, 164)  # her belly's own


def _torso(p):
    """Her back and arms came out a blue near violet, the scales of her breast an emerald that nothing else on her has; the reds of fins and mouth and the
    bone of the belly are left alone."""
    p.dye(SEA, 0.72, p.hue(275, 75)).dye(SEA, 0.5, p.hue(150, 45))


def _tendril(p):
    """Turquoise as painted china: the scales take her back's hue, their lights and darks and the gold of the suckers' rims stay."""
    p.dye(SEA, 0.68, p.hue(190, 70))


def _neck(p):
    """The eel's yellow belly is as pale as hers and its blue back is hers; the red of the mouth stays. Its tail half was cut away (mother_hydra_pieces.CUT):
    what was its middle is rooted in her back, and goes into the dark of it."""
    p.dye(BONE, 0.72, p.hue(100, 55)).dye(SEA, 0.68, p.hue(215, 75))
    root = 1.0 - ramp(0.35, 2.1, p.at[0][..., 0])
    p.light(0.26, root).dye(SEA, 0.85, np.minimum(1.6 * root, 1.0))


MENDED = {'mother_hydra_torso': _torso, 'mother_hydra_tendril': _tendril, 'mother_hydra_neck': _neck}
