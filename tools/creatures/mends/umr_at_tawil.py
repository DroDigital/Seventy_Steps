"""
'Umr at-Tawil's pictures (tools/creatures/wear_retouch.py): his shroud and the sphere he holds.
"""

from __future__ import annotations

from wear_retouch import ramp

CLOTH = (150, 146, 139)  # neutral, a breath of warmth in it: a dead grey goes lilac by the lantern


def _lifted(p, by, where=1.0):
    """The light on the cloth `by` times as strong, in its deep folds less by two thirds, so that they stay deep."""
    p.light(1.0 + (by - 1.0) * (0.33 + 0.67 * ramp(0.26, 0.46, p.L)), where, about=0.74)


def _shroud(p):
    """“some neutral-coloured fabric”: one cloth all round, and pale. The generator lit him from before and from his left, dimly; behind him and on his right
    the same grey was near black."""
    x, y, z = p.at[0][..., 0], p.at[0][..., 1], p.at[0][..., 2]
    behind = ramp(0.0, -0.11, z)
    p.light(1.32, behind, about=0.60)
    _lifted(p, 1.30, 1.0 - behind)
    p.light(1.18, ramp(-0.04, -0.14, x) * (1.0 - behind), about=0.40)
    p.light(1.10, ramp(0.50, 0.25, y) * (1.0 - behind) * ramp(0.50, 0.66, p.L))  # (the ridges of his skirt, which the light on him hardly reached)
    p.dye(CLOTH, 0.85)


def _fold(p):
    """The two folds thrown out before him are of the shroud's cloth, as pale. Their grooves were black to the edge, slots cut in the robe where they cross
    before him: they are a deep grey, and run out into the light softly."""
    dark = ramp(0.46, 0.26, p.L)
    p.L = p.L + (0.45 - p.L) * 0.80 * dark
    _lifted(p, 1.30)
    p.dye(CLOTH, 0.85)


def _sphere(p):
    """“of some obscurely iridescent metal”: the red, the blue and the green there are in it already, drawn out until they are seen; and as dark as metal is
    between its gleams."""
    mean = p.ab[p.laid].mean(0)
    p.ab = (p.ab - mean) * 3.6
    middle = p.L[p.laid].mean()
    p.L = middle + (p.L - middle) * 1.45


MENDED = {'umr_body_a4': _shroud, 'umr_fold_p1': _fold, 'umr_sphere_p1': _sphere}
