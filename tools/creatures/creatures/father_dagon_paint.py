"""
Father Dagon's page (docs/creature_models/father_dagon.md, Rework): the texture Tripo AI painted on the body it made from the one design, worn as it
was made (tripo_page.py; the author, 2026-12-24): the dark scales, the pale plated belly, the bone-ochre fin webs, the barnacles on the shoulders. Only
the light painted into it is evened a little (his belly and throat are pale of themselves) and its highlights held: as painted the belly went white in
the game's moonlight. Put right: his hide, a grey brown as it came, goes a third of the way to the "dark sea-olive mottled with blackish-green blotches"
the design asks, its blotches its own; the belly is already the "sickly pale yellowish-grey". The mouth's inside, the fins and the pale are not touched.
His eyes, "glassy, bulging", are Tripo's as they were made; each keeps a little light of its own, as a glassy eye catches the lantern's (invented,
fitting: the sheet).
"""

from __future__ import annotations

import numpy as np

import tripo_page as page
import tripo_paint as tp

MIDDLE = 0.22
OLIVE = np.array([0.40, 0.47, 0.33])  # the dark sea-olive his hide goes toward
PULL = 0.35
EYE_R = 0.34  # how near an eye's middle its light is looked for (m)
SHINE = 0.4


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    m, p = surf.mask, surf.pos
    col, raw = page.worn(surf, lambda at, n: body.colour(at), MIDDLE, reach=0.9, share=0.45, knee=1.5, top=2.2, rich=1.1)
    light = tp.luma(raw)
    warm = tp.ramp(0.10, 0.22, raw[..., 0] - raw[..., 2])  # the belly, the fins' webs and the teeth
    keep = np.maximum(np.maximum(warm, tp.reds(raw)), tp.ramp(0.45, 0.65, light))
    col = page.toward(col, OLIVE, PULL * (1.0 - keep)) * page.shade(surf)
    glow = np.zeros(m.shape)
    for k in ('eyeL', 'eyeR'):
        near = tp.ramp(EYE_R, 0.5 * EYE_R, np.linalg.norm(p - np.array(mod.ANCHORS[k][1]), axis=-1))
        col = page.mixed(col, raw, near)
        glow = np.maximum(glow, SHINE * near * tp.ramp(0.5, 0.75, light))
    return np.clip(col, 0, 1) * m[..., None], glow * m
