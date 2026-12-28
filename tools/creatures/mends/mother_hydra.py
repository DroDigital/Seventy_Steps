"""
Mother Hydra's pictures (tools/creatures/wear_retouch.py): three pieces made one by one, brought to the one hide of her kind: “I think their predominant
colour was a greyish-green, though they had white bellies” (The Shadow over Innsmouth).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

SEA = (74, 98, 89)  # the greyish-green of her back, arms, necks and tendrils
BONE = (196, 186, 164)  # her belly's own
BALLS = ((0.0524, 0.7881, 0.1335), (-0.0362, 0.7905, 0.1330))  # the fronts of her two eyes, her left's first, the body one high


def _torso(p):
    """Her back and arms came out a blue near violet, the scales of her breast an emerald that nothing else on her has; the reds of fins and mouth and the
    bone of the belly are left alone. “Prodigious bulging eyes that never closed”: the balls came the grey of old glass, and are let up until they are found in
    the dark, one small wet light on each."""
    p.dye(SEA, 0.72, p.hue(275, 75)).dye(SEA, 0.5, p.hue(150, 45))
    for x, y, z in BALLS:
        ball = p.ball((x, y, z), (0.0135, 0.0145, 0.014), 0.25) * (1.0 - p.hue(20, 50) * ramp(0.03, 0.06, p.strength))
        p.light(1.45, ball, about=0.62)
        glint = p.ball((x + 0.0035, y + 0.0062, z + 0.001), (0.0030, 0.0036, 0.009), 0.45) * ramp(0.2, 0.5, p.at[1][..., 2])
        p.L = p.L + (0.96 - p.L) * glint
        p.ab = p.ab * (1.0 - 0.8 * glint)[..., None]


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
