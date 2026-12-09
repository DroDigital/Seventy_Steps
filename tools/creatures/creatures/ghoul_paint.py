"""
The ghoul's hide (docs/CREATURE_MODELS.md, "The ghoul", and "The ghoul remade with Tripo"). Remade 2026-12-09: the texture Tripo AI painted on
the body it made from the tale's words (the rubbery, mould-caked hide mottled olive, ochre and grey-green and pocked dark, the dog face
paler, the "glaring red eyes", the yellowed teeth of the open maw, the bony claws), found again on the baked mesh as squared by hand
(ghoul_body.py). Its hue is taken a share of the way to the painted frames' olive (`MATTER`, what its realm tone is measured on: Tripo's is
a little bluer), its baked highlights drawn in, and the page brought to a little over their mean, as the first ghoul's was (its ink outline is no part of a body). Each
eye's red is laid again small at its anchor, so it is never lost to the collapse. The eldritch form opens a third eye in the brow, void
green, and its light seeps from cracks on the hump and shoulders.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

MATTER = np.array([0.244, 0.22, 0.133])  # the painted frames' mean colour (data/reviewedLook.ts REVIEWED_MATTER: what its realm tone was measured on)
EXPOSURE = 0.85  # the page's mean brought to this share of it: below the first ghoul's 1.18, as Tripo laid its pale hide on the faces seen and its dark in the folds
HUE = 0.85  # how far each channel is taken toward the frames' balance of colour
RED = np.array([0xb8, 0x26, 0x18]) / 255  # "glaring red eyes"
DARK = np.array([0x1a, 0x1a, 0x0e]) / 255
VOID_GREEN = np.array([0x2b, 0xff, 0xa0]) / 255
KNEE = 0.14  # Tripo baked its own light into the hide: lumas above this are drawn in (by the moon the raised parts first read white-grey)
SOFT = 0.2  # the share of each luma above the knee that is kept
IRIS = 0.016  # each eye's red, laid again at its anchor (m): two texels and more at the head's density


def paint(surf, kit, skin, mod, sk):
    body = mod.made_by.made()
    m, p = surf.mask, surf.pos
    col = np.zeros(p.shape)
    col[m] = body.colour(p[m])
    have = col[m].mean(0)
    balance = (MATTER / tp.luma(MATTER)) / (have / tp.luma(have))
    col = col * (1.0 + (balance - 1.0) * HUE)
    lum = tp.luma(col)
    col = col * (np.where(lum > KNEE, KNEE + (lum - KNEE) * SOFT, lum) / np.maximum(lum, 1e-6))[..., None]
    col *= (0.82 + 0.24 * surf.ao)[..., None]  # shade in the folds, as a texture of its time carries
    col = col * (tp.luma(MATTER) * EXPOSURE / max(tp.luma(col[m]).mean(), 1e-6))
    for name in ('eyeL', 'eyeR'):
        r = np.linalg.norm(p - np.array(mod.ANCHORS[name][1]), axis=-1)
        col = np.where((m & (r < IRIS * 1.8))[..., None], col + (DARK - col) * (0.6 * tp.ramp(IRIS * 1.8, IRIS, r))[..., None], col)
        col = np.where((m & (r < IRIS))[..., None], RED, col)
    glow = np.zeros(m.shape)
    if skin == 'eldritch':  # the third eye in the brow, and its light seeping along the hump's cracks
        col = col * np.array([0.93, 0.95, 1.0])
        brow = np.array(mod.ANCHORS['brow'][1])
        r = np.linalg.norm((p - brow) * [1.0, 1.35, 1.0], axis=-1)
        col = np.where((r < 0.05)[..., None], col + (DARK * 0.5 - col) * tp.ramp(0.05, 0.036, r)[..., None], col)
        iris = r < 0.032
        col = np.where(iris[..., None], VOID_GREEN * (0.55 + 0.45 * tp.ramp(0.032, 0.01, r))[..., None], col)
        glow = np.where(iris, 0.95, glow)
        pupil = (np.abs(p[..., 0] - brow[0]) < 0.006) & (r < 0.027)
        col = np.where(pupil[..., None], DARK * 0.3, col)
        glow = np.where(pupil, 0.0, glow)
        bone = np.array(sk.names)[surf.bone]
        crack = kit.noise(9.0, seed=97, octaves=2)
        seep = (np.abs(crack - 0.5) < 0.02) & (surf.nrm[..., 1] > 0.45) & np.isin(bone, ['chest', 'clavL', 'clavR', 'armL', 'armR']) & (kit.noise(2.5, seed=91) > 0.55)
        col = np.where(seep[..., None], VOID_GREEN * 0.7, col)
        glow = np.where(seep, 0.6, glow)
    return np.clip(col, 0, 1) * m[..., None], glow * m
