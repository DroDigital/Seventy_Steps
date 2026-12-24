"""
The Shoggoth's page (docs/creature_models/shoggoth.md): the texture Tripo AI painted on the body it made, worn as it was made (tripo_page.py; the
author, 2026-12-24), over the whole mass and its pseudopods: the pits and folds of wet tar, and the small dull eyes set all over it ("myriads of
temporary eyes forming and unforming"). The light painted in is evened and the eyes' whites held, so that only the eyes that move are lit. Put right: it
came a navy blue, and the tale's is "fetid black iridescence": it goes over half the way to a petrol black, and a violet sheen turns through it where the
mass faces away ("petrol-green and deep violet-slate along bubble rims"). Painted still (shoggoth_kit.paint_shoggoth): the 16 eye-pustules that
swell and sink, a sickly greenish yellow, the "only emissive light", and the dark crimson throat behind the maw.
"""

from __future__ import annotations

import numpy as np

import shoggoth_body as bd
import shoggoth_kit as sk_kit
import tripo_page as page

MIDDLE = 0.10
PETROL = np.array([0.34, 0.45, 0.46])  # the black it goes toward
VIOLET = np.array([0.45, 0.34, 0.58])  # and the sheen that turns through it
SPECK = 0.016  # how far about each place its colour is read (m): the page is coarser than what Tripo painted


def tar(surf, kit, find, on, middle, petrol=0.55):
    """The mass's own colours where `on`, as black as the tale's, the sheen turning through them."""
    col, _ = page.worn(surf, find, middle, reach=0.5, share=0.4, knee=1.7, top=3.2, where=on)
    col = page.toward(col, PETROL, petrol)
    p, n = surf.pos, surf.nrm
    away = np.clip(1.0 - np.abs(n[..., 2]), 0.0, 1.0) ** 1.4
    band = 0.5 + 0.5 * np.sin(p[..., 1] * 3.1 - p[..., 0] * 1.7 + 4.0 * kit.noise(2.6, seed=41))
    return page.toward(col, VIOLET, 0.6 * away * band ** 2) * page.shade(surf)


def paint(surf, kit, skin, mod, sk):
    sx, sy = bd.scales()
    eye_map = {sk.index(sp['name']): i for i, sp in enumerate(bd.EYE_SPECS)}
    throat = sk.index('mawThroat')
    made, glow = sk_kit.paint_shoggoth(surf, kit, bd.raw(), sx, sy, {sk.index(b) for b in bd.POD_BONES}, bd.EYE_SPECS, eye_map, throat)

    def find(p, n):  # the mean of five about each place
        across = np.cross(n, np.where(np.abs(n[:, 1:2]) < 0.8, [[0.0, 1.0, 0.0]], [[1.0, 0.0, 0.0]]))
        up = np.cross(n, across)
        about = [0.0 * n, across, -across, up, -up]
        return sum(bd.raw().colour((p + SPECK * d) / [sx, sy, sx]) for d in about) / 5.0
    on = surf.mask & ~np.isin(surf.bone, [*eye_map, throat])
    return np.where(on[..., None], np.clip(tar(surf, kit, find, on, MIDDLE), 0, 1), made), glow
