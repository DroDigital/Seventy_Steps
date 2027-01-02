"""
Father Dagon's page (docs/creature_models/father_dagon.md, Rework): the texture Tripo AI painted on the body it made from the one
design (dark scales, a pale plated belly, bone-ochre fin webs, barnacles on the shoulders, glassy white eyes), found again on the baked
mesh and kept as his own: deepened a little toward a dark sea-olive, so the whole reads as one hide in the temple's light, but for the
mouth's inside and the pale of the eyes, which are left as painted; the pale of the belly, the throat and the teeth is drawn to a
sickly yellow-grey and capped (as painted it went white in the game's moonlight, as Mother Hydra's white belly does). Not his kin's shared greyish-green of 2026-12-06
(tripo_paint.kin): Mother Hydra and he are to look nothing alike (the author, 2026-12-20). The eyes, "glassy, bulging", are Tripo's own;
each keeps a little light of its own, as a glassy eye catches the lantern's (invented, fitting: the sheet).

Since 2026-12-28 he wears the generator's own picture (mends/father_dagon.py), slate grey as it came, its eyes lit a little as they are
(father_dagon_wear.py), and of this page nothing is seen: it is only what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

OLIVE = np.array([0.40, 0.47, 0.33])  # the dark sea-olive his hide is drawn toward
PULL = 0.4  # by this share, where the hide is neither pale nor red
EYE_R = 0.34  # how near an eye's middle its light is looked for (m)
SHINE = 0.4
SICKLY = np.array([0.60, 0.57, 0.40])  # the belly's "sickly pale yellowish-grey" (the one design)
SICK_TOP = 0.5  # the brightest the pale of him is painted
DULL = 0.85  # how far the pale is drawn to it


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    col = np.zeros(surf.pos.shape)
    m = surf.mask
    col[m] = body.colour(surf.pos[m])
    light = tp.luma(col)
    mouth = np.array(mod.ANCHORS['mouth'][1])
    keep = np.maximum(tp.reds(col) * tp.ramp(1.1, 0.5, np.linalg.norm(surf.pos - mouth, axis=-1)), tp.ramp(0.5, 0.72, light))  # the mouth's inside; the pale belly, teeth and eyes
    hide = light[..., None] * OLIVE / tp.luma(OLIVE)
    pull = (PULL * (1.0 - keep))[..., None]
    col = col * (1.0 - pull) + hide * pull
    glow, eyes = np.zeros(m.shape), np.zeros(m.shape)
    for k in ('eyeL', 'eyeR'):
        near = tp.ramp(EYE_R, 0.5 * EYE_R, np.linalg.norm(surf.pos - np.array(mod.ANCHORS[k][1]), axis=-1))
        glow = np.maximum(glow, SHINE * near * tp.ramp(0.5, 0.75, light))
        eyes = np.maximum(eyes, near)
    pale = (DULL * tp.ramp(0.42, 0.66, light) * (1.0 - eyes))[..., None]  # the belly, the throat and the teeth: a sickly yellow-grey and no brighter (as painted they went white under the moon, as Mother Hydra's belly does)
    col = col * (1.0 - pale) + (np.minimum(light, SICK_TOP)[..., None] * SICKLY / tp.luma(SICKLY)) * pale
    col *= (0.8 + 0.28 * surf.ao)[..., None]
    return np.clip(col, 0, 1) * m[..., None], glow * m
