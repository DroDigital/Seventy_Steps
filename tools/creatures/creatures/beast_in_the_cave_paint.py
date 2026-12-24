"""
The Beast in the Cave's page (docs/creature_models/beast_in_the_cave.md): the texture Tripo AI painted on the body it made from the sheet's words, worn as
it was made (tripo_page.py; the author, 2026-12-24): the lean ribbed white body, the broken locks, the plain wrap at the hips. The light painted into it
is evened, for Tripo lit it from before and left its back a slate, and its highlights are held low (it burned to a white lamp by moon and lantern alike).
Put right for the tale's sake: Tripo's white is blue all over, and "snow-white" skin goes part of the way to a warmer white than the hair's, so the two
whites part; the eyes are laid again small and black ("deep black", without iris), or the page would lose them.
"""

from __future__ import annotations

import numpy as np

import tripo_page as page
import tripo_paint as tp

MIDDLE = 0.35  # a white body: above this the lantern burns it out
SKIN = np.array([0xda, 0xcd, 0xbf]) / 255  # the skin's white, a living one
HAIR = np.array([0xd6, 0xda, 0xe0]) / 255  # the hair's, cold
WARM = 0.75  # how far each goes to its white
EYE = np.array([0x0a, 0x08, 0x08]) / 255


def _hair(p, neck):
    """The hair's share: on the skull above the brow and behind the face, and falling from it over the shoulders and the upper back."""
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    skull = tp.ramp(1.55, 1.6, y) * tp.ramp(0.36, 0.3, z)
    behind = tp.ramp(1.1, 1.2, y) * tp.ramp(0.14, 0.04, z) * tp.ramp(1.62, 1.56, y) * tp.ramp(0.3, 0.22, np.abs(x))
    falls = tp.ramp(0.26, 0.16, np.linalg.norm((p - np.array(neck)) * [1.0, 1.0, 1.4], axis=-1)) * tp.ramp(0.18, 0.1, z)
    return np.maximum(np.maximum(skull, behind), falls)


def paint(surf, kit, skin, mod, sk):
    body = mod.made()
    m, p = surf.mask, surf.pos
    col, _ = page.worn(surf, lambda q, n: body.colour(q), MIDDLE, reach=0.25, share=0.7, knee=1.2, top=1.5)
    hair = _hair(p, mod.J['neck'])
    col = page.toward(col, SKIN, WARM * (1.0 - hair))
    col = page.toward(col, HAIR, WARM * hair)
    for anchor in ('eyeL', 'eyeR'):
        r = np.linalg.norm((p - np.array(mod.ANCHORS[anchor][1])) * [1.0, 1.3, 0.8], axis=-1)
        col = page.mixed(col, EYE, tp.ramp(0.028, 0.016, r))
    col *= page.shade(surf)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
