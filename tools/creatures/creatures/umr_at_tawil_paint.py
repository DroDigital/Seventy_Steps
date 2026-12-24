"""
The page of 'Umr at-Tawil (docs/creature_models/umr_at_tawil.md, Phase 19c; its own texture again, 2026-12-24). The cloth wears the grey Tripo AI made
it in, which is "some neutral-coloured fabric" as it stands: the light painted down its front is evened, its highlights are held (one this large burnt
out white in the lantern's), the shroud and its two loose folds are brought to one brightness, and it is leant so little to the warm that the moon,
which gives a grey with no hue its own blue, leaves it the grey it is. A close weave is laid on it, which at this size the texture had not. The sphere
is Tripo's own dark metal; what runs over it in colours is the light's to give (render/shaders/gleam.ts).
"""

from __future__ import annotations

import numpy as np

from rhan_tegoth_paint import _hex, _mist
from shelled import painted
from tripo_colours import own
from umr_whole import face_light

CLOTH, METAL = 0.34, 0.17  # how bright the middle of each is laid
LEANT = np.array([1.055, 1.0, 0.90])
LIGHT = _hex(0xe8eef8)


def cloth(p, n, ao, mist, cloud, gazing=False):
    col, lum, _ = own(p, n, cloud, CLOTH, reach=0.40, share=0.55, knee=1.25, top=1.65)
    col = col * LEANT
    if gazing:  # the folds that hung before the face are drawn nearly out of the cloth, and the light lies on what is under it
        on, light = face_light(p)
        col = col * (1.0 + (light * (0.75 + 0.25 * lum) / np.maximum(lum, 0.1) - 1.0) * on)[:, None]
        ao = ao + (1.0 - ao) * on
    warp, weft = mist(46.0, 3, p * np.array((1.0, 0.10, 1.0))), mist(46.0, 5, p * np.array((0.10, 1.0, 0.10)))
    return col * ((0.93 + 0.07 * (warp + weft)) * (0.55 + 0.45 * ao))[:, None], None


def ball(p, n, ao, mist, cloud):
    return own(p, n, cloud, METAL, reach=0.15, share=0.5, knee=1.6, top=2.4, rich=0.8, facing=0.0)[0], None


OWN = {'shroud': cloth, 'fold': cloth, 'sphere': ball}


def paint(surf, kit, skin, mod, sk):
    whole = mod.whole()

    def colour(shell, p, n, ao):
        def mist(scale, seed, q=p):
            return _mist(q, scale, seed)
        more = {'gazing': True} if skin == 'gazing' and shell.name == 'shroud' else {}
        return OWN[shell.kin or shell.name](p, n, ao, mist, shell.cloud, **more)
    return painted(surf, whole, colour)


def veils(ribs, page, seed=19):
    """The nimbus's page: a light that is very nearly white, with fine lines running up it."""
    rgb, glow, mask = np.zeros((page, page, 3)), np.zeros((page, page)), np.zeros((page, page), bool)
    rng = np.random.default_rng(seed)
    for r in ribs:
        u0, v0, u1, v1 = r.uv
        x0, y0 = int(round(u0 * page - 0.5)), int(round(v0 * page - 0.5))
        x1, y1 = int(round(u1 * page + 0.5)), int(round(v1 * page + 0.5))
        w, h = x1 - x0, y1 - y0
        X, _ = np.meshgrid((np.arange(w) + 0.5) / w, (np.arange(h) + 0.5) / h)
        rgb[y0:y1, x0:x1] = np.clip(LIGHT * (0.86 + 0.14 * np.sin(X * 11.0 + 6.3 * rng.random()))[..., None], 0, 1)
        glow[y0:y1, x0:x1], mask[y0:y1, x0:x1] = 0.70, True
    return rgb, glow, mask
