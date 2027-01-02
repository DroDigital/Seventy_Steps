"""
The page of 'Umr at-Tawil (docs/creature_models/umr_at_tawil.md, Phase 19c). One "neutral-coloured fabric": a grey that is no colour, warm where the light is on it and
cold in its folds, close-woven, with no seam in it, no hem and no stain, neither old nor new; it takes whatever hue is laid on it. The sphere is
dark metal, and what runs over it in colours is the light's to give (render/shaders/gleam.ts): here it is only a little uneven, as a cast thing is.

Since 2026-12-28 he wears the generator's own pictures (mends/umr_at_tawil.py), cloth and metal both. Of these pages the second skin's, `gazing`, is carried
over to that cloth (wear_skins.py), and the nimbus's is as it was.
"""

from __future__ import annotations

import numpy as np

from pieces import smooth
from rhan_tegoth_paint import _hex, _mist, _over
from shelled import painted
from umr_whole import face_light
from zkauba_paint import _soft, read

GREY, WARM, COLD = _hex(0x605f5d), _hex(0x7e7a73), _hex(0x23262d)  # (as painted: the game's lights are strong on a pale thing, and one this large burnt out white in the lantern's)
METAL, DULL, BRIGHT = _hex(0x2b2d33), _hex(0x17181c), _hex(0x565b66)
LIGHT = _hex(0xe8eef8)


def cloth(p, n, ao, mist, cloud, gazing=False):
    lum, _, _ = read(p, n, cloud)
    if gazing:  # the folds that hung before the face are drawn nearly out of the cloth, and the light lies on what is under it
        on, light = face_light(p)
        lum = lum + (light * (0.75 + 0.25 * lum) - lum) * on
        ao = ao + (1.0 - ao) * on
    lit = lum * (0.45 + 0.55 * ao)
    col = np.tile(GREY, (len(p), 1))
    col = _over(col, WARM, 0.70 * smooth(0.95, 1.45, lit))
    col = _over(col, COLD, 0.72 * smooth(0.92, 0.45, lit))
    warp, weft = mist(46.0, 3, p * np.array((1.0, 0.10, 1.0))), mist(46.0, 5, p * np.array((0.10, 1.0, 0.10)))
    woven = 0.93 + 0.14 * (0.5 * warp + 0.5 * weft)
    return col * (_soft(lum, 0.42) * woven * (0.62 + 0.38 * ao))[:, None], None


def ball(p, n, ao, mist, cloud):
    lum, _, _ = read(p, n, cloud, facing=0.0)
    col = _over(np.tile(METAL, (len(p), 1)), DULL, 0.6 * smooth(0.45, 0.70, mist(7.0, 7)))
    col = _over(col, BRIGHT, 0.35 * smooth(1.1, 1.7, lum) + 0.22 * smooth(0.60, 0.72, mist(16.0, 9)))
    return col * (0.75 + 0.25 * mist(30.0, 2))[:, None], None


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
