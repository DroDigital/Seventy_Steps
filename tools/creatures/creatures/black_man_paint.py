"""
The Black Man's page (docs/creature_models/black_man.md): the tale's figure ("The Dreams in the Witch House"), "a tall, lean man of
dead black colouration ... wholly devoid of either hair or beard, and wearing as his only garment a shapeless robe of some heavy black
fabric." Remade 2026-12-10: the texture Tripo AI painted on the body it made from the sheet's words, found again on the baked mesh and
shaded by its occlusion, but its greys taken to a flat, dead black: its hue dropped for a little cold (no warmth), its mottling halved
(`FLAT`: no sheen, no marks), the folds of the robe and the hollows of the small face kept as shade. The skin (the bare head, the
neck above the robe, the long hands) a shade darker than the robe, so the head and hands read against it (`SKIN`, `ROBE`). His feet
unseen under the hem, and shod: as the robe. No mark on him at all (2026-12-04, the author: "don't invent anything"). The whole page
is brought to the frames' own mean (`MATTER`). Nothing keeps its own light.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

SKIN = np.array([0x1a, 0x19, 0x1c]) / 255  # dead black: flat, a little cold
ROBE = np.array([0x24, 0x22, 0x28]) / 255  # heavy black fabric, a shade lighter than the skin
MATTER = np.array([0.086, 0.08, 0.095])  # the painted frames' mean (src/data/reviewedLook.ts REVIEWED_MATTER)
EXPOSURE = 1.0
FLAT = 0.5  # how much of Tripo's lightness about its mean is kept: the folds' shade, half its mottling


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    m = surf.mask
    y = surf.pos[..., 1]
    bone = np.array(sk.names)[surf.bone]
    is_ = lambda *names: np.isin(bone, names)  # noqa: E731
    skin = is_('head', 'jaw', 'handL', 'handR', 'f1L', 'f2L', 'thL', 'f1R', 'f2R', 'thR') | (is_('neck') & (y > 1.6))
    lum = np.zeros(m.shape)
    lum[m] = tp.luma(body.colour(surf.pos[m]))
    mean = lum[m].mean()
    lum = mean + (lum - mean) * np.where(skin, FLAT * 0.6, FLAT)  # (the face flatter still: its painted eye sockets read as a band)
    hue = np.where(skin[..., None], SKIN / tp.luma(ROBE), ROBE / tp.luma(ROBE))
    col = lum[..., None] * hue
    col *= np.where(skin, 0.9 + 0.13 * surf.ao, 0.8 + 0.26 * surf.ao)[..., None]  # shade in the folds, as a texture of its time carries; in the
    # face's hollows half as much (by the moon the eyes' band and the ears read as a hat's brim)
    level = tp.luma(col[m]).mean()
    col = col * (tp.luma(MATTER) * EXPOSURE / max(level, 1e-6))
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
