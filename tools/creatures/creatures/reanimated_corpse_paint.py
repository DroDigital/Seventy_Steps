"""
The reanimated corpse's page (docs/creature_models/reanimated_corpse.md): the body is Halsey's, brought back when "it wasn't quite
fresh enough" ("Herbert West—Reanimator", II), and the tale says what it is to look at: "it was white" (half seen in the dark), "the
nauseous eyes", its face fouled until "the monster's face was cleaned", the walls of a padded cell it beat its head against for
sixteen years, the bullet that stopped it and the wound they dressed. Remade 2026-12-09: the texture Tripo AI painted on the body it
made from the sheet's words (the dead white skin, the staring yellowed eyes, the blood about the mouth and down the chin and on the
hands, the grey smock torn down its front and soaked, the dressing on the left upper arm, the bare dirty feet), found again on the
baked mesh. What it wears below the smock is taken toward the painted frames' dark trousers (`WOOL`): Tripo greyed them like the smock.
The whole page is then brought to the frames' mean (`MATTER`, what its realm tone is measured on) by one share, as the clay body's was,
its light skin taken to the sheet's cold dead white (`DEAD`), and its pale end eased down (`PALE`), so the white skin stays the palest of it without burning. Nothing keeps its own light.

Since 2026-12-28 it wears the generator's own picture (wear.py) as it came, and of this page nothing is seen: it is only what build.py lays on the undressed
model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

MATTER = np.array([0x45, 0x3e, 0x38]) / 255  # the painted frames' mean: what its realm tone is measured on
EXPOSURE = 1.05  # the page's mean brought to this share of it (the clay body's: its white skin then the palest of it, and not burnt out)
WOOL = np.array([0x37, 0x36, 0x35]) / 255  # the painted trousers' tone, which the trousers are taken toward
TROUSERS = 0.7  # how far
SKIN = 0.42  # the dead white skin is told from the grey cloth by being at least this light (before the level), and nearly grey
DEAD = np.array([0xb0, 0xac, 0xa4]) / 255  # the sheet's dead white (`#b0aca4`): what Tripo's pinkish light skin is taken toward, its own lightness kept
LIVID = 0.8  # how far (by the lantern it read pink and lilac on the arms: the sheet's skin is "never pink")
PALE = 0.42  # how much of its lightness above the page's mean is kept, once levelled: Tripo's skin is near white (0.66 to 0.88) and by
#   the moon its lit front glowed, haloed, twice its sprite's light; so the white skin stays the palest of it, and no longer burns


def _trousers(p, col, mod):
    """How much a point is the trousers: below the smock's hem and above the bare shins, on the legs, not the white skin."""
    hem = np.where(p[..., 2] > -0.06, mod.TAILS[0][3][1], mod.TAILS[1][3][1]) - 0.02
    leg = tp.ramp(hem, hem - 0.03, p[..., 1]) * tp.ramp(0.16, 0.2, p[..., 1])
    pale = tp.ramp(SKIN - 0.06, SKIN + 0.06, tp.luma(col))
    return leg * (1.0 - pale)


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    m = surf.mask
    col = np.zeros(surf.pos.shape)
    col[m] = body.colour(surf.pos[m])
    lum = tp.luma(col)
    t = TROUSERS * _trousers(surf.pos, col, mod) * m
    col = col + (WOOL * (lum / max(tp.luma(WOOL), 1e-6) * 0.5)[..., None] - col) * t[..., None]
    lum = tp.luma(col)
    white = DEAD * (lum / tp.luma(DEAD))[..., None]
    col = col + (white - col) * (LIVID * tp.ramp(0.38, 0.52, lum) * m)[..., None]  # (its light skin only: the blood and the cloth are darker)
    col *= (0.82 + 0.24 * surf.ao)[..., None]  # shade in the folds, as a texture of its time carries
    mean = tp.luma(col[m]).mean()
    col = col * (tp.luma(MATTER) * EXPOSURE / max(mean, 1e-6))
    lum, mid = tp.luma(col), tp.luma(MATTER) * EXPOSURE
    col = col * np.where(lum > mid, (mid + (lum - mid) * PALE) / np.maximum(lum, 1e-6), 1.0)[..., None]
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
