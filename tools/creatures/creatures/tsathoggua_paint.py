"""
Tsathoggua's page (docs/creature_models/tsathoggua.md): the texture Tripo AI painted on the body it made, and on the bat ears made on their own
(tsathoggua_ears.py), worn as they were made (tripo_page.py; the author, 2026-12-24): the shaggy "sooty black fur", the warty "dark grey-green" of the
belly and the throat, the wide lips, the claws, the dull pale eyes under their lids. The light painted in is evened a little, its highlights held, and
the ears, which came a blue black, are balanced to the body's hide (tripo_match.py). Put right: the fur goes a third of the way to the "black-brown"
of the sheet; the belly's grey-green, which fits, is left. Painted still: the mouth's lining (the faces tsathoggua_body cut), and the tongue darker red
(tsathoggua_tongue.py). The lining is lip where the lips meet, a wet red behind them that has the lips' own folds, and dark down the throat. No glow: the
eyes stay the dull pale Tripo gave them.

Since 2026-12-28 he wears the generator's own pictures (tsathoggua_wear.py, mends/tsathoggua.py), the fur as black as it came. Of this page only the
mouth's lining and the tongue are seen; the rest is only what build.py lays on the undressed model, and wear.py takes off again. The light his eyes have
now is the game's (src/data/eyeLights.ts).
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import tripo_match as match
import tripo_page as page
import tripo_paint as tp

MIDDLE = 0.14
FUR = np.array([0x2a, 0x22, 0x1c]) / 255  # the black-brown the fur goes toward
BROWN = 0.4
LINING = np.array([0x3a, 0x1a, 0x18]) / 255  # the damp inside of the mouth
LIP = (0.03, 0.10)  # metres in from the skin as it was generated: until there it is lip, and from there it is the inside of the mouth
THROAT = (0.10, 0.45)  # and over these it falls away into the dark
EYE_R = 0.2  # how near an eye's middle its pale is left as Tripo made it (m)


def paint(surf, kit, skin, mod, sk):
    import tsathoggua_body as made_by
    import tsathoggua_ears as ears
    import tsathoggua_tongue as tongue
    m = surf.mask
    p = surf.pos[m]
    own = made_by.made().colour(p)
    side = ears.which(p)
    hide = match.cast(own[side == 0])
    for s in (1.0, -1.0):
        on = side == s
        c = ears.made().colour(ears.own(p[on], s))
        own[on] = match.matched(c, match.cast(c), hide)
    col, raw = page.worn(surf, lambda at, n: own, MIDDLE, reach=0.4, share=0.45, knee=1.5, top=2.6)
    green = tp.ramp(0.0, 0.03, raw[..., 1] - raw[..., 2])
    col = page.toward(col, FUR, BROWN * (1.0 - 0.7 * green))
    for k in ('eyeL', 'eyeR'):
        near = tp.ramp(EYE_R, 0.6 * EYE_R, np.linalg.norm(surf.pos - np.array(mod.ANCHORS[k][1]), axis=-1))
        col = page.mixed(col, 0.8 * raw, near * tp.ramp(0.3, 0.5, tp.luma(raw)))
    deep = cKDTree(made_by.made().P[::4]).query(p, workers=-1)[0]
    folds = np.clip(tp.luma(own) / np.median(tp.luma(own)), 0.5, 2.2)
    inside, wet = np.zeros(m.shape), np.zeros(m.shape)
    inside[m] = tp.ramp(0.035, 0.01, made_by.mouth_cut(p)) * tp.ramp(*LIP, deep)
    wet[m] = (0.45 + 0.6 * folds) * (1.0 - 0.8 * tp.ramp(*THROAT, deep))
    col = page.mixed(col, LINING * wet[..., None], inside)
    lolls = m & np.isin(surf.bone, [sk.index(n) for n in tongue.NAMES])
    col = np.where(lolls[..., None], np.array(tongue.RED) / 255, col) * page.shade(surf)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
