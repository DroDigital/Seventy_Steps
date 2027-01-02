"""
Mother Hydra's pictures (tools/creatures/wear_retouch.py): three pieces made one by one, brought to the one hide of her kind: “I think their predominant
colour was a greyish-green, though they had white bellies” (The Shadow over Innsmouth).
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter

from wear_retouch import ramp

SEA = (79, 104, 75)  # the greyish-green of her back, arms, necks and tendrils
BONE = (196, 186, 164)  # her belly's own
BALLS = ((0.0524, 0.7881, 0.1335), (-0.0362, 0.7905, 0.1330))  # the fronts of her two eyes, her left's first, the body one high


def _torso(p):
    """Her back and arms came out a blue near violet, the scales of her breast an emerald that nothing else on her has; the reds of fins and mouth and the
    bone of the belly are left alone. Her hide came near black, and the green of it was seen on its gleams alone: it is let up by a quarter, and the plates of
    her “white belly” a little, and made one bone. “Prodigious bulging eyes that never closed”: the balls came the grey of old glass, and are let up until they
    are found in the dark, one small wet light on each."""
    q, n = p.at
    red = p.hue(15, 45) * ramp(0.035, 0.065, p.strength)
    belly = ramp(0.075, 0.050, np.abs(q[..., 0])) * ramp(0.40, 0.44, q[..., 1]) * ramp(0.72, 0.69, q[..., 1])
    belly = belly * ramp(0.0, 0.03, q[..., 2]) * ramp(0.1, 0.4, n[..., 2])
    plates = belly * ramp(0.42, 0.58, p.L) * (1.0 - red)
    p.light(1.25, (1.0 - red) * (1.0 - plates), about=0.45).light(1.12, plates, about=0.80)
    p.dye(SEA, 0.88, p.hue(235, 95) * (1.0 - plates)).dye(SEA, 0.6, p.hue(150, 45) * (1.0 - plates)).dye(BONE, 0.45, plates)
    for x, y, z in BALLS:
        ball = p.ball((x, y, z), (0.0135, 0.0145, 0.014), 0.25) * (1.0 - p.hue(20, 50) * ramp(0.03, 0.06, p.strength))
        p.light(1.30, ball, about=0.62)
        glint = p.ball((x + 0.0035, y + 0.0062, z + 0.001), (0.0030, 0.0036, 0.009), 0.45) * ramp(0.2, 0.5, p.at[1][..., 2])
        p.L = p.L + (0.96 - p.L) * glint
        p.ab = p.ab * (1.0 - 0.8 * glint)[..., None]


def _tendril(p):
    """Turquoise as painted china: the scales take her back's hue, their lights and darks and the gold of the suckers' rims stay. “They were mostly shiny and
    slippery”: each scale has its wet edge, and the gaps between them are as dark as they are deep."""
    p.light(1.12, about=0.45).dye(SEA, 0.82, p.hue(200, 85))
    scale = ramp(0.10, 0.25, p.L) * p.hue(150, 85)
    fine = p.L - gaussian_filter(p.L, 9)
    p.L = np.clip(p.L * (1.0 - 0.10 * scale) + scale * (2.6 * np.maximum(fine - 0.012, 0.0) + 1.1 * np.minimum(fine, 0.0)), 0.0, 0.97)
    p.ab = p.ab * (1.0 - 0.55 * scale * ramp(0.03, 0.10, fine))[..., None]  # (a wet light is paler than the scale)


def _neck(p):
    """The eel's yellow belly is as pale as hers and its blue back is hers; the red of the mouth stays. Its tail half was cut away (mother_hydra_pieces.CUT):
    what was its middle is rooted in her back, and is a little darker there; the shade its own coils had left on it in dark patches is out. (No more than a little: a ring of it wears the hide from nearer the head, which is not
    darkened, and half as dark the two met in a torn edge. The dark between her shoulders is the game's own.)"""
    p.dye(BONE, 0.72, p.hue(100, 55)).dye(SEA, 0.82, p.hue(215, 85))
    middle = 1.0 - ramp(0.35, 2.1, p.at[0][..., 0])
    p.light(0.82, 1.0 - ramp(0.0, 1.0, p.at[0][..., 0])).dye(SEA, 0.85, np.minimum(1.6 * middle, 1.0))
    rooted = ramp(1.7, 0.7, p.at[0][..., 0]) * (1.0 - p.hue(20, 45) * ramp(0.03, 0.06, p.strength))
    p.evened(0.33, 0.85, rooted, wide=0.07, most=2.0)  # (on each of her four necks those patches stood between her shoulders)


MENDED = {'mother_hydra_torso': _torso, 'mother_hydra_tendril': _tendril, 'mother_hydra_neck': _neck}
