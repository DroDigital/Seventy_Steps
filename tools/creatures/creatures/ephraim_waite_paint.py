"""
Ephraim Waite's pages (docs/creature_models/ephraim_waite.md), Asenath's body. The base: the texture Tripo AI painted on the body it made
from the tale's words (the dark hair, the hard aged face with its crow's-feet, the dark dress, the long dark man's overcoat), found again
on the baked mesh and given "a greyish cast to the skin: the Innsmouth look at its first stage, no more" ("that female shell that
wasn't even quite human"): every hue swung a little toward the kin's greyish green and held dull (tripo_paint.kin), the lips spared.
Tripo painted her eyes unlike (the right a pale blue): the right is painted from the left, mirrored (a hand change), and both keep a
faint light of their own ("Ephraim's soul glaring out of that she-devil's eyes"; invented, fitting: the sheet), so they read in the
study's dark. The eldritch page is the same body as it truly is, "Asenath's rotting carcass", "liquescent horror": the skin gone
grey-green and black in blotches, the eyes yellowed and sunk, the coat stained; the same light in the eyes.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

IRIS = 0.0062  # each iris's size on the ball (m)
SPAN = 0.017  # the eye's opening, about each pupil (m)
ROT = np.array([0.20, 0.23, 0.17])  # the rotted skin: grey-green going black
DARK = np.array([0.07, 0.07, 0.05])
BILE = np.array([0.55, 0.5, 0.22])


def _eyes(mod):
    return [np.array(mod.ANCHORS[k][1]) for k in ('eyeL', 'eyeR')]


def _skin(col):
    """How much a texel is her skin (a pale warm flesh, not the dark coat or the brown hair)."""
    m, x, y = tp._plane(col)
    return tp.reds(col) * tp.ramp(0.3, 0.45, m[..., 0]) + tp.ramp(0.45, 0.6, m[..., 0]) * tp.ramp(0.02, 0.05, np.hypot(x, y))


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    m = surf.mask
    pos = surf.pos
    col = np.zeros(pos.shape)
    col[m] = body.colour(pos[m])
    eL, eR = _eyes(mod)
    near_r = m & (np.linalg.norm(pos - eR, axis=-1) < SPAN) & (pos[..., 2] > eR[2] - 0.03)
    if near_r.any():  # her right eye painted from her left, mirrored, eased into the lids
        mirrored = body.colour(pos[near_r] * [-1.0, 1.0, 1.0])
        k = tp.ramp(SPAN, SPAN * 0.6, np.linalg.norm(pos[near_r] - eR, axis=-1))[..., None]
        col[near_r] = col[near_r] * (1 - k) + mirrored * k
    mouth = np.array(mod.ANCHORS['mouth'][1])
    lips = tp.reds(col) * tp.ramp(0.035, 0.02, np.linalg.norm(pos - mouth, axis=-1))
    col = tp.kin(col, 0.3, 0.075, lips * 0.7)  # the greyish cast, the lips kept
    col *= (0.82 + 0.22 * surf.ao)[..., None]
    glow = np.zeros(m.shape)
    for e in (eL, eR):
        d = np.linalg.norm((pos - e)[..., :2], axis=-1)
        front = m & (pos[..., 2] > e[2] - 0.012) & (np.abs(pos[..., 2] - e[2]) < 0.014)
        iris = front & (d < IRIS)
        glow = np.where(iris, 0.32 * tp.ramp(IRIS, IRIS * 0.3, d), glow)  # a faint light of their own
    if skin_name == 'eldritch':
        col, glow = rotted(surf, kit, col, glow, mod)
    return np.clip(col, 0, 1) * m[..., None], glow * m


def rotted(surf, kit, col, glow, mod):
    """The body as it truly is: blotched, darkened, sunken; the cloth over it stained, the eyes yellowed."""
    blot = kit.noise(14.0, seed=11)
    fine = kit.noise(70.0, seed=5, octaves=1)
    skin = _skin(col)
    lum = tp.luma(col)[..., None]
    flesh = ROT * (0.6 + 0.9 * lum) * (0.7 + 0.6 * fine[..., None])
    flesh = flesh + (DARK - flesh) * tp.ramp(0.52, 0.72, blot)[..., None] * 0.8  # rotted black in blotches
    out = col + (flesh - col) * np.clip(skin, 0, 1)[..., None]
    stain = tp.ramp(0.5, 0.7, blot)[..., None] * (1 - np.clip(skin, 0, 1))[..., None]
    out = out * (1 - 0.35 * stain)  # the cloth stained dark where it lay on the rot
    for e in _eyes(mod):
        d = np.linalg.norm(surf.pos - e, axis=-1)
        ball = surf.mask & (d < 0.011) & (tp.luma(col) > 0.45)
        out = np.where(ball[..., None], BILE * (0.7 + 0.3 * tp.luma(col)[..., None]), out)  # the whites yellowed
        sunk = surf.mask & (d >= 0.011) & (d < 0.024)
        out = np.where(sunk[..., None], out * 0.55, out)  # the sockets sunk dark about them
    return out, glow
