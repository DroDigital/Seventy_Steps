"""
The Whisperer's second body: its page (the sheet: docs/creature_models/whisperer.md, Rework 3). The base is the texture Tripo AI
painted on the body it made from the sheet's words, found again on the baked mesh as made (whisperer_eldritch_body.made: the limbs
set on twice more carry the first pair's own paint, so the three pairs are one make). Tripo baked its own light in, which is drawn in
above the knee; the hollows are shaded (the head's knots and ropes deeper still, so the convolutions read from afar), the wings' skin
is drawn a little toward a dusky rose and darkened ("membraneous wings"), and the whole is brought to one mean luma: a dull pink
mottled with mauve, the references' and the tale's "pinkish things". No light of its own, and never an eye.

Since 2026-12-28 it wears the generator's own picture as it was made, and of this page nothing is seen: it is only what build.py lays
on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

HIDE = 0.31  # the page's mean luma: a dull pink
KNEE = 0.5  # lumas above this are drawn in (Tripo's baked light)
SOFT = 0.4
ROSE = np.array([0.40, 0.25, 0.27])  # the wings' skin: a dusky rose
WING_PULL = 0.35
WING_DARK = 0.86


def paint(surf, kit, skin, mod, sk):
    body = mod.made_by.made()
    m, p = surf.mask, surf.pos
    col = np.zeros(p.shape)
    col[m] = body.colour(p[m])
    lum = tp.luma(col)
    col = col * (np.where(lum > KNEE, KNEE + (lum - KNEE) * SOFT, lum) / np.maximum(lum, 1e-6))[..., None]
    bone = np.array(sk.names)[surf.bone]
    wing = m & np.char.startswith(bone, 'wing')
    tint = ROSE / max(float(tp.luma(ROSE)), 1e-6)
    drawn = tp.luma(col)[..., None] * tint * WING_DARK
    col = np.where(wing[..., None], col + (drawn - col) * WING_PULL, col)
    head = m & ((bone == 'head') | np.char.startswith(bone, 'feel'))
    col *= (0.66 + 0.4 * surf.ao)[..., None]  # shade in the hollows
    col = np.where(head[..., None], col * (0.6 + 0.45 * surf.ao)[..., None], col)  # (the knots' hollows deeper still)
    col = col * (HIDE / max(float(tp.luma(col[m]).mean()), 1e-6))
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
