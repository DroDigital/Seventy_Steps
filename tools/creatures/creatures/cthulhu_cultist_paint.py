"""
The cultist's page (docs/creature_models/cthulhu_cultist.md): the tale's worshipper, "Void of clothing", one of the ring that "leaped and
twisted" about "a monstrous ring-shaped bonfire" in "the black morass" south of New Orleans ("The Call of Cthulhu", II). Remade
2026-12-08: the texture Tripo AI painted on the body it made from the sheet's words (the swamp's mud caked thick on the legs, the hips
and the groin and dried pale where it is thin, the soot, the long matted hair, the open screaming mouth), found again on the baked mesh.
What Tripo left a living pink of bare skin is taken most of the way to the morass's grey (the sheet: "coated in the morass's grey mud").
The painted frames' charcoal is kept as his darkness, not as cloth: the whole page is brought to the frames' own mean (`MATTER`, the
colour its realm tone is measured on), as the clay body's was. Nothing keeps its own light.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

MUD = np.array([0.98, 0.97, 0.93])  # the morass's grey, a little warm: what the pink of bare skin is taken toward (times its own lightness)
MATTER = np.array([0.121, 0.112, 0.109])  # the painted frames' mean (src/data/reviewedLook.ts REVIEWED_MATTER): what its realm tone is measured on
EXPOSURE = 1.1  # the page's mean brought to this share of it (the clay body's: a bare body's lit side is its point)


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    m = surf.mask
    col = np.zeros(surf.pos.shape)
    col[m] = body.colour(surf.pos[m])
    lum = tp.luma(col)
    pink = tp.reds(col) * tp.ramp(0.12, 0.25, lum)  # bare skin between the mud
    grey = lum[..., None] * MUD
    col = col + (grey - col) * (0.7 * pink)[..., None]
    col *= (0.8 + 0.26 * surf.ao)[..., None]  # shade in the folds, as a texture of its time carries
    mean = tp.luma(col[m]).mean()
    col = col * (tp.luma(MATTER) * EXPOSURE / max(mean, 1e-6))
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
