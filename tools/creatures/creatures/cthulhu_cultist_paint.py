"""
The cultist's page (docs/creature_models/cthulhu_cultist.md): the tale's worshipper, "Void of clothing", one of the ring that "leaped and
twisted" about "a monstrous ring-shaped bonfire" in "the black morass" south of New Orleans ("The Call of Cthulhu", II). Remade
2026-12-08: the texture Tripo AI painted on the body it made from the sheet's words (the swamp's mud caked thick on the legs, the hips
and the groin and dried pale where it is thin, the soot, the long matted hair, the open screaming mouth), found again on the baked mesh.
What Tripo left a living pink of bare skin is taken most of the way to the morass's grey (the sheet: "coated in the morass's grey mud").
The painted frames' charcoal is kept as his darkness, not as cloth: the whole page is brought to the frames' own mean (`MATTER`, the
colour its realm tone is measured on), as the clay body's was. Nothing keeps its own light.

2026-12-09: by the moon it read paler than its sprite's robe (its pale chest, arms and hair): the page is brought lower (`EXPOSURE`) and
its pale end eased down (`PALE`). Its "staring mad eyes" (the sheet's words) were Tripo's pale ones in a pale face, nothing at the game's
distance: the sockets are sooted dark about them and the whites painted over Tripo's, pale against it (no light of their own). The back
laid under the hair's curtain (cthulhu_cultist_hair.py) takes the mud of the back below the hair, shaded.
"""

from __future__ import annotations

import numpy as np

import cthulhu_cultist_hair as hair
import tripo_paint as tp

MUD = np.array([0.98, 0.97, 0.93])  # the morass's grey, a little warm: what the pink of bare skin is taken toward (times its own lightness)
MATTER = np.array([0.121, 0.112, 0.109])  # the painted frames' mean (src/data/reviewedLook.ts REVIEWED_MATTER): what its realm tone is measured on
EXPOSURE = 0.85  # the page's mean brought to this share of it (1.1 was the clay body's; this pale body read paler than the robe by it)
UNDER = 0.7  # the back under the hair's curtain: the mud below it, this much of its light (in the hair's shade)
PALE = 0.55  # how much of its lightness above the page's mean is kept: its pale chest and hair brought nearer its mud
EYES = ((0.027, 1.634, 0.066), (-0.036, 1.632, 0.066))  # each eye's middle, a little behind the surface (Tripo's painted eyes)
EYE_R, WHITE = 0.0145, np.array([0.78, 0.75, 0.66])  # the ball's radius (a disc 2.1 cm across on the face); its white, a little yellowed
SOCKET = (0.024, 0.017, 0.8)  # each socket's half-width and half-height, metres, and how much of its light the soot there takes


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    m = surf.mask
    col = np.zeros(surf.pos.shape)
    col[m] = body.colour(surf.pos[m])
    under = m & (surf.tri >= len(surf.lod['tris']) - hair.BACK_TRIS)  # the back laid under the hair's curtain: the last triangles
    low = surf.pos[under] * [1.0, 0.0, 1.0] + [0.0, 1.0, 0.0] * (1.12 + (surf.pos[under][:, 1:2] - 1.24) * 0.3)
    p = surf.pos[under]
    band = np.round((p[:, 1] - hair.HIGH[0]) * 100).astype(int)  # its centimetre rows, each as wide as its widest texel
    o = np.argsort(band, kind='stable')
    rows, first = np.unique(band[o], return_index=True)
    side = np.abs(p[:, 0]) / np.maximum.reduceat(np.abs(p[o, 0]), first)[np.searchsorted(rows, band)]
    shade = tp.ramp(hair.HIGH[0], hair.HIGH[0] + 0.1, p[:, 1]) * tp.ramp(1.0, 0.6, side)  # none at its edges, where the back meets it
    col[under] = body.colour(low) * (1.0 - (1.0 - UNDER) * shade)[:, None]  # the mud of its back below, in the hair's shade
    lum = tp.luma(col)
    pink = tp.reds(col) * tp.ramp(0.12, 0.25, lum)  # bare skin between the mud
    grey = lum[..., None] * MUD
    col = col + (grey - col) * (0.7 * pink)[..., None]
    col *= (0.8 + 0.26 * surf.ao)[..., None]  # shade in the folds, as a texture of its time carries
    lum = tp.luma(col)
    mid = lum[m].mean()
    col = col * np.where(lum > mid, (mid + (lum - mid) * PALE) / np.maximum(lum, 1e-6), 1.0)[..., None]
    mean = tp.luma(col[m]).mean()
    col = col * (tp.luma(MATTER) * EXPOSURE / max(mean, 1e-6))
    p = surf.pos
    for c in EYES:  # the sockets sooted dark, then the whites over them
        ring = np.hypot((p[..., 0] - c[0]) / SOCKET[0], (p[..., 1] - c[1]) / SOCKET[1])
        col *= (1.0 - SOCKET[2] * tp.ramp(1.0, 0.55, ring) * (p[..., 2] > 0.05))[..., None]
    col, _ = tp.eyes(col, np.zeros(m.shape), surf, EYES, EYE_R, WHITE, None, shine=0.0)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
