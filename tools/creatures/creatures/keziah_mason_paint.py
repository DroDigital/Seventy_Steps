"""
Keziah Mason's page (docs/creature_models/keziah_mason.md): the tale's crone ("The Dreams in the Witch House"), "her shapeless brown
garments", "a little old woman in rags", her bones "mixed with shreds of rotten brownish cloth"; her face and claws an old woman's, the
long nose and the shrivelled chin; her hair grey (the frames'; the tale is silent). Remade 2026-12-10: the texture Tripo AI painted on the
body it made from the sheet's words (the brown wool gone to rags and stained, the dark shoes, the old face and hands, the grey hair), found
again on the baked mesh and shaded by its occlusion. The knife "gleaming", the haft dark and knotted; the bowl "pale metal covered with
curiously chased designs": fine lines turned about it (made by hand, keziah_mason_held.py). The whole page is brought to the frames' own
mean (`MATTER`) by one share, as the clay body's was, and its pale end eased (`PALE`) so the face and hair do not burn. Nothing keeps its
own light: her violet is the death's and her realm's.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

BLADE = np.array([0xc8, 0xcc, 0xd0]) / 255  # "gleaming"
HAFT = np.array([0x2a, 0x20, 0x18]) / 255
BOWL = np.array([0xcc, 0xc6, 0xb4]) / 255  # "pale metal"
MATTER = np.array([0.124, 0.112, 0.112])  # the painted frames' mean (src/data/reviewedLook.ts REVIEWED_MATTER)
EXPOSURE = 1.0  # the page's mean brought to this share of it (the clay body's)
PALE = 0.6  # how much of its lightness above the page's mean is kept, once levelled


def smooth(lo, hi, x):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    m = surf.mask
    bone = np.array(sk.names)[surf.bone]
    is_ = lambda *names: np.isin(bone, names)  # noqa: E731
    own = m & ~is_('knife', 'bowl')
    col = np.zeros(surf.pos.shape)
    col[own] = body.colour(surf.pos[own])
    col *= (0.8 + 0.26 * surf.ao)[..., None]  # shade in the folds, as a texture of its time carries
    col = held(col, surf, kit, mod, is_, kit.noise(80.0, seed=7, octaves=1))
    mean = tp.luma(col[m]).mean()
    col = col * (tp.luma(MATTER) * EXPOSURE / max(mean, 1e-6))
    lum, mid = tp.luma(col), tp.luma(MATTER) * EXPOSURE
    col = col * np.where(lum > mid, (mid + (lum - mid) * PALE) / np.maximum(lum, 1e-6), 1.0)[..., None]
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)


def held(col, surf, kit, mod, is_, fine):
    """The knife's gleaming blade and its dark knotted haft; the pale bowl, fine lines chased about it."""
    p, n = surf.pos, surf.nrm
    knife = is_('knife')
    grip = np.array(mod.KNIFE[0])
    way = np.array(mod.KNIFE[1]) - grip
    t = ((p - grip) @ way) / (way @ way)
    blade = knife & (t > 0.2)
    col = np.where((knife & ~blade)[..., None], HAFT * (0.85 + 0.3 * fine[..., None]), col)
    col = np.where(blade[..., None], BLADE * (0.85 + 0.25 * smooth(0.2, 0.9, np.abs(n[..., 1])))[..., None], col)
    bowl = is_('bowl')
    rim = np.array(mod.BOWL[0])
    depth = np.linalg.norm(p - rim, axis=-1)
    chased = 0.5 + 0.5 * np.sin(depth * 700.0 + 6.0 * kit.noise(60.0, seed=53))
    return np.where(bowl[..., None], BOWL * (0.82 + 0.16 * smooth(0.6, 0.95, chased))[..., None], col)
