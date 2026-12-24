"""
Ephraim Waite's pages (docs/creature_models/ephraim_waite.md), Asenath's body. The base: the texture Tripo AI painted on the body it made
from the tale's words (the dark hair, the hard aged face with its crow's-feet, the dark dress, the long dark man's overcoat), found again
on the baked mesh and given "a greyish cast to the skin: the Innsmouth look at its first stage, no more" ("that female shell that
wasn't even quite human"): every hue swung a little toward the kin's greyish green and held dull (tripo_paint.kin), the lips spared.
Tripo painted her eyes unlike (the right a pale blue): the right is painted from the left, mirrored (a hand change), and both keep a
faint pale light of their own ("Ephraim's soul glaring out of that she-devil's eyes"; invented, fitting: the sheet), so they read in the
study's dark at the game's distance, as the sprite's eyes glint. The eldritch page is the same body as it truly is, "Asenath's rotting carcass", "liquescent horror": the skin gone
grey-green and black in blotches, the eyes yellowed and sunk, the coat stained; the same light in the eyes.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

IRIS = 0.0062  # each iris's size on the ball (m)
SPAN = 0.017  # the eye's opening, about each pupil (m)
LIGHT = (0.0085, 0.0055)  # the light about each pupil, across and up (m): the iris and a rim of the white, not the lids
PALE = np.array([0.93, 0.9, 0.8])  # its colour: the sprite's pale eye glint (render/sprites/atlas.ts PALE_EYE), not an anomaly's hue
LIT = (0.35, 0.75)  # how far lit of itself, at its rim and at the pupil (the Hound's 0.6 to 0.95, over 16 mm)
ROT = np.array([0.20, 0.23, 0.17])  # the rotted skin: grey-green going black
DARK = np.array([0.07, 0.07, 0.05])
BILE = np.array([0.55, 0.5, 0.22])
SEEP = np.array([0.36, 0.4, 0.28])  # what soaks out of her into the cloth: "liquescent horror", ROT's grey-green, paler for its wet
HEM = (0.4, 0.2)  # the coat's hem soaked from this height down to its edge (m, at rest; ephraim_waite.ROWS ends at 0.22)
CUFF = (0.11, 0.04)  # each turned-back sleeve soaked from this far above the wrist down to its edge (m)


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
    if skin_name == 'eldritch':
        col, glow = rotted(surf, kit, col, glow, mod)
    for e in (eL, eR):  # a faint light of their own, the same on either page: pale, as the sprite's eyes glint, enough to be picked out
        d = np.hypot((pos - e)[..., 0] / LIGHT[0], (pos - e)[..., 1] / LIGHT[1])
        front = m & (pos[..., 2] > e[2] - 0.012) & (np.abs(pos[..., 2] - e[2]) < 0.014)
        lit = front & (d < 1.0)
        k = tp.ramp(1.0, 0.35, d)
        col = np.where(lit[..., None], col + (PALE - col) * (0.45 + 0.5 * k)[..., None], col)
        glow = np.where(lit, LIT[0] + (LIT[1] - LIT[0]) * k, glow)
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
    out = soaked(surf, kit, out, skin, mod)
    for e in _eyes(mod):
        d = np.linalg.norm(surf.pos - e, axis=-1)
        ball = surf.mask & (d < 0.011) & (tp.luma(col) > 0.45)
        out = np.where(ball[..., None], BILE * (0.7 + 0.3 * tp.luma(col)[..., None]), out)  # the whites yellowed
        sunk = surf.mask & (d >= 0.011) & (d < 0.024)
        out = np.where(sunk[..., None], out * 0.55, out)  # the sockets sunk dark about them
    return out, glow


def soaked(surf, kit, col, skin, mod):
    """The coat's edges, where what is inside it runs out ("mostly liquescent horror" in "Edward's oddly-assorted clothes"): the hem and the
    turned-back cuffs soaked dark, a dull grey-green sheen in streaks on the wet (invented, fitting: the sheet), so the change reads on the
    coat past the face and hands."""
    pos = surf.pos
    cloth = np.clip(1.0 - skin, 0, 1) * surf.mask
    wet = tp.ramp(HEM[0], HEM[1], pos[..., 1])
    for k in ('handL', 'handR'):
        wrist = np.array(mod.ANCHORS['palmL' if k == 'handL' else 'palmR'][1])
        wet = np.maximum(wet, tp.ramp(CUFF[0], CUFF[1], np.linalg.norm(pos - wrist, axis=-1) - 0.05))
    run = kit.noise(9.0, seed=23)
    wet = np.clip(wet * (0.55 + 0.7 * run), 0, 1) * cloth
    streak = tp.ramp(0.42, 0.68, kit.noise(40.0, seed=29, octaves=2)) * wet
    out = col * (1 - 0.4 * wet)[..., None]  # soaked dark
    return out + (SEEP - out) * (0.75 * streak)[..., None]  # and its sheen in streaks
