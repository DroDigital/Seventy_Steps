"""
The Innsmouth man's page (docs/creature_models/innsmouth_hybrid.md): the texture Tripo AI painted on the body it made from the sheet's
words, found again on the baked mesh and brought to the tale's: Joe Sargent's "coarse-pored, greyish cheeks" (Tripo painted the skin a
living pink: it is greyed), his "shabby blue civilian clothes" (Tripo's blue dulled to a worn grey-blue and darkened), "some sparse
yellow hairs" (kept), and "bulging, watery-blue eyes that seemed never to wink" (Tripo's own, with a wet gleam on each). The lantern
takes its own colours (innsmouth_hybrid_lantern.py). Its eldritch skin is the far stage the tale names, "all aout o' shape" (invented,
fitting: the sheet): the skin gone to its kind's greyish-green, darker and mottled, the eyes clouded over like a dead fish's.
"""

from __future__ import annotations

import numpy as np

import innsmouth_hybrid_lantern as lantern
import tripo_paint as tp

EYE_R = 0.022
GLEAM = np.array([-0.18, 0.40, 0.90])  # which way from an eye's middle its wet gleam is
CLOUDED = np.array([0.74, 0.80, 0.76])  # the eldritch skin's eyes, as light as they get


def _skin(col):
    """How much a colour is Tripo's living skin (a pink or a ruddy flesh), 0..1."""
    m = col.mean(-1)
    return tp.reds(col) * tp.ramp(0.18, 0.3, m)


def _eyes(surf, mod, own):
    """How much each place is of Tripo's own eyes, 0..1 (what is no flesh, as far from where each one is as it reaches), and which of it is wet: a gleam
    above the pupil of each."""
    share, wet = np.zeros(surf.mask.shape), np.zeros(surf.mask.shape, bool)
    for k in ('eyeL', 'eyeR'):
        at = np.array(mod.ANCHORS[k][1])
        share = np.maximum(share, tp.ramp(0.027, 0.023, np.linalg.norm(surf.pos - at, axis=-1)))
        to = surf.pos - (at - [0.0, 0.0, EYE_R])
        wet |= to @ GLEAM > 0.97 * np.maximum(np.linalg.norm(to, axis=-1), 1e-9)
    share = share * tp.ramp(0.06, 0.0, own[..., 0] - own[..., 2]) * surf.mask
    return share, wet & (share > 0.5)


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    col = np.zeros(surf.pos.shape)
    m = surf.mask
    col[m] = body.colour(surf.pos[m])
    eyes, wet = _eyes(surf, mod, col)
    eye = col.copy()
    skin = _skin(col)
    grey = tp.luma(col)[..., None] * np.array([0.98, 1.0, 0.96])
    col = col * (1.0 - 0.75 * skin[..., None]) + grey * (0.75 * skin[..., None])  # "greyish cheeks"
    blue = tp.ramp(0.02, 0.08, col[..., 2] - np.maximum(col[..., 0], col[..., 1]) * 0.9)
    cloth = tp.luma(col)[..., None] * np.array([0.98, 0.99, 1.03])  # a worn grey-blue: the tale's blue, washed and faded nearly out (the
    col = (col * (1.0 - 0.95 * blue[..., None]) + cloth * (0.95 * blue[..., None])) * (1.0 - 0.22 * blue[..., None])  # arena's moon lifts any)
    if skin_name == 'eldritch':  # its kind's hide coming through the man's: grey-green, darker, mottled; a film over the eyes
        hide = tp.kin(col, 1.0, 0.06) * (0.72 + 0.18 * np.sin(surf.pos[..., 0] * 90.0) * np.sin(surf.pos[..., 1] * 70.0))[..., None]
        col = col * (1.0 - skin[..., None]) + hide * skin[..., None]
        eye = CLOUDED * (0.40 + 0.60 * tp.ramp(0.05, 0.65, tp.luma(eye)))[..., None]
    col *= (0.8 + 0.28 * surf.ao)[..., None]
    carried = m & (surf.bone == sk.index('lantern'))
    col[carried] = lantern.colour(surf.pos[carried]) * (0.85 + 0.2 * surf.ao[carried])[..., None]
    col = col + (eye - col) * eyes[..., None]
    col[wet] = 0.92
    return np.clip(col, 0, 1) * m[..., None], 0.4 * wet
