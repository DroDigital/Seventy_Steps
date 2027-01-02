"""
Charles le Sorcier's page (docs/creature_models/charles_le_sorcier.md): the tale's man ("The Alchemist"), "clad in a skull-cap and long
mediaeval tunic of dark colour", his "long hair and flowing beard ... of a terrible and intense black hue", the cheeks "deep-sunken and
heavily lined with wrinkles", the hands "of such a deathly, marble-like whiteness as I have never elsewhere seen in man", the eyes "twin
caves of abysmal blackness". Remade 2026-12-19 (rework 2): the texture Tripo AI painted on the body it made from the sheet's words,
found again on the baked mesh and shaded by its occlusion. Tripo painted the face and the hands a living pink: their colour is taken
out to the marble's white, the lines and hollows it drew kept as grey (`MARBLE`); the hair and the beard, painted a dark grey, are
taken down to black (`HAIR`); the eyes' sockets are black, with nothing in them (`CAVE`). No mark of his trade, no stain, no fire
(2026-12-04, the author: "don't invent anything"). The whole page is brought to the frames' own mean (`MATTER`, what his realm tone is
measured on). Nothing keeps its own light.

Since 2026-12-28 he wears the generator's own picture (mends/charles_le_sorcier.py), and of this page nothing is seen: it is only what
build.py lays on the undressed model, and wear.py takes off again. The marble and the black of the eyes are the mend's now; his hair and
his beard are as they were generated.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

MARBLE = np.array([0xe4, 0xe2, 0xdc]) / 255  # "deathly, marble-like whiteness"
HAIR = 0.62  # how much of its painted lightness the hair and the beard keep: "a terrible and intense black hue"
CAVE = np.array([0x05, 0x04, 0x05]) / 255  # "twin caves of abysmal blackness"
MATTER = np.array([0.161, 0.143, 0.156])  # the painted frames' mean (src/data/reviewedLook.ts REVIEWED_MATTER)
EXPOSURE = 1.0
SOCKET = 0.011  # each cave's half breadth (m)


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    m = surf.mask
    pos = surf.pos
    col = np.zeros(pos.shape)
    col[m] = body.colour(pos[m])
    lum = tp.luma(col)
    bone = np.array(sk.names)[surf.bone]
    bare = m & np.isin(bone, ['head', 'jaw', 'neck', 'handL', 'handR', 'f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR', 'foreL', 'foreR'])
    skin = bare * np.clip(np.maximum(tp.reds(col) * 4.0, tp.ramp(0.3, 0.45, lum)), 0, 1) * tp.ramp(0.16, 0.3, lum)  # what Tripo painted as flesh
    white = MARBLE * np.clip(0.3 + 0.9 * lum, 0, 1)[..., None]  # its lines and hollows kept, grey in the white
    col = col + (white - col) * (0.85 * skin)[..., None]
    hairy = m & ~(skin > 0.3) & (np.isin(bone, ['head', 'jaw', 'neck', *mod.BEARDS]) | ((pos[..., 1] > 1.2) & np.isin(bone, ['chest', 'clavL', 'clavR'])))
    black = hairy * tp.ramp(0.2, 0.08, lum) * tp.ramp(1.75, 1.73, pos[..., 1])  # (the dark of the hair and the beard: not the cap above the brow, nor the collar's lighter wool)
    col = col * (1.0 - (1.0 - HAIR) * black)[..., None]
    for k in ('eyeL', 'eyeR'):
        e = np.array(mod.ANCHORS[k][1])
        d = np.linalg.norm((pos - e)[..., :2] * [1.0, 1.5], axis=-1)
        cave = m & np.isin(bone, ['head']) & (np.abs(pos[..., 2] - e[2]) < 0.03) & (d < SOCKET)
        t = tp.ramp(SOCKET, SOCKET * 0.55, d)[..., None]
        col = np.where(cave[..., None], col + (CAVE - col) * t, col)
    col *= (0.78 + 0.26 * surf.ao)[..., None]
    level = tp.luma(col[m]).mean()
    col = col * (tp.luma(MATTER) * EXPOSURE / max(level, 1e-6))
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
