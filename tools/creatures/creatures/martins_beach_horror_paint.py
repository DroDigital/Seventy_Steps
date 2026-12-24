"""
The Horror at Martin's Beach: its page (docs/creature_models/martins_beach_horror.md). The texture Tripo AI painted on the body it made from the
young's words ("its thick and scaly hide"), worn as it was made (tripo_page.py; the author, 2026-12-24): the wet scaled hide and its scars, the yellow
teeth, the mouth's pale inside. The light painted into it is evened and its highlights are held. Put right: the hide goes half way to the game's dark
grey-teal, for Tripo painted it a strong blue where its prompt asked "dark grey-green wet hide" (the tale names no colour). The hand changes besides:
the two eyes Tripo gave it at the sides of the head painted over with the hide about them, and "its single, deep-set eye" painted in the socket
pressed into the middle of the brow (martins_beach_horror_body.py): a wet black ball, its iris a dull sea-green "alight" with a dim light of its own
(the sheet: "lit dimly from within"), the socket's rim darkened; and the rope in its mouth, made in code, is wet hemp (it wore whatever of the head
lay nearest: white by the teeth).
"""

from __future__ import annotations

import numpy as np

import tripo_page as page
import tripo_paint as tp

MIDDLE = 0.19  # the hide's middle brightness: dark, and wet
TEAL = np.array([0.33, 0.40, 0.38])  # the game's dark grey-teal
HEMP = np.array([0.27, 0.235, 0.17])  # the rope, wet
BALL = np.array([0.04, 0.05, 0.05])  # wet and black
IRIS = np.array([0.62, 0.7, 0.42])  # a dull sea-green, alight
PUPIL = np.array([0.02, 0.02, 0.02])
BALL_R = 0.17  # the eye's size (m)
IRIS_R = 0.1  # the iris's, about the socket's axis (m): it lies on the socket's floor, behind the eye's middle (BROW_N * 0.22 deep)


def paint(surf, kit, skin_name, mod, sk):
    import martins_beach_horror_body as made_by
    body = made_by.made()
    m = surf.mask
    pos = surf.pos

    def find(p, n):
        """The body's own colour, and over the two eyes Tripo gave it the hide above them, eased in at the lids."""
        c = body.colour(p)
        for e in made_by.EYES:
            e = np.asarray(e, float)
            d = np.hypot(p[:, 1] - e[1], p[:, 2] - e[2])
            over = (np.sign(p[:, 0]) == np.sign(e[0])) & (np.abs(p[:, 0]) > 0.4) & (d < 0.26)
            if over.any():
                k = tp.ramp(0.26, 0.16, d[over])[:, None]
                c[over] = c[over] * (1 - k) + body.colour(p[over] + [0.0, 0.34, -0.06]) * k
        return c
    col, raw = page.worn(surf, find, MIDDLE, reach=0.8, share=0.5, knee=1.6, top=2.8)
    col = page.toward(col, TEAL, 0.5 * tp.ramp(0.0, 0.05, raw[..., 2] - raw[..., 0]))  # (what is blue in it: the teeth and the mouth are left)
    rope = m & np.char.startswith(np.array(sk.names)[surf.bone], 'rope')
    lay = 0.78 + 0.22 * np.sin(2 * np.pi * (pos @ [1.0, 1.0, 1.0]) / 0.14)  # its strands' lay
    col = np.where(rope[..., None], HEMP * lay[..., None], col)
    col *= page.shade(surf)
    glow = np.zeros(m.shape)
    eye = made_by.EYE
    n = made_by.BROW_N
    d = np.linalg.norm(pos - eye, axis=-1)
    ball = m & (d < BALL_R * 1.35) & ((pos - eye) @ n > -0.1)
    to = (pos - eye) / np.maximum(d[..., None], 1e-9)
    along = (pos - eye) @ n
    across = np.linalg.norm((pos - eye) - along[..., None] * n, axis=-1)  # how far off the socket's axis
    col = np.where(ball[..., None], BALL, col)
    iris = ball & (across < IRIS_R)  # (the socket's floor: the way the eye looks out of its brow)
    col = np.where(iris[..., None], IRIS * (0.6 + 0.4 * tp.ramp(IRIS_R, IRIS_R * 0.3, across))[..., None], col)
    slit = iris & (np.abs(((pos - eye) @ np.array([1.0, 0.0, 0.0]))) < 0.022)
    col = np.where(slit[..., None], PUPIL, col)
    glow = np.where(iris & ~slit, 0.5 * tp.ramp(IRIS_R, IRIS_R * 0.5, across), glow)  # alight, dimly, from within
    wet = ball & (to @ (n + [0.0, 0.5, 0.0]) / np.linalg.norm(n + [0.0, 0.5, 0.0]) > 0.96)
    col = np.where(wet[..., None], np.full(3, 0.8), col)
    rim = m & (d >= BALL_R * 1.35) & (d < BALL_R * 2.1)
    col = np.where(rim[..., None], col * (0.45 + 0.55 * tp.ramp(BALL_R * 1.35, BALL_R * 2.1, d))[..., None], col)
    return np.clip(col, 0, 1) * m[..., None], glow * m
