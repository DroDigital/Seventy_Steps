"""
Ephraim Waite's pages (docs/creature_models/ephraim_waite.md), Asenath's body. The base wears the texture Tripo AI painted on the body it made from the
tale's words, as it was made (tripo_page.py; the author, 2026-12-24): the brown hair, the hard aged face with its crow's-feet, the dark dress, the long worn
black overcoat. The light painted into it is evened, and her flesh is held apart from the cloth (her hands burned out white by the moon). Put right for the
tale's sake: the living pink goes half the way to the kin's greyish green ("that female shell that wasn't even quite human"; the sheet: "a greyish
cast to the skin: the Innsmouth look at its first stage, no more"), the lips spared. Tripo painted her eyes unlike (the right a pale blue): the right is
painted from the left, mirrored, and both keep a faint pale light of their own ("Ephraim's soul glaring out of that she-devil's eyes"; invented, fitting:
the sheet), so they read in the study's dark at the game's distance, as the sprite's eyes glint. The eldritch page is the same body as it truly is,
"Asenath's rotting carcass", "liquescent horror": the same texture, its skin gone grey-green and black in blotches, the eyes yellowed and sunk, the coat
stained; the same light in the eyes.
"""

from __future__ import annotations

import numpy as np

import tripo_page as page
import tripo_paint as tp

COAT = 0.115  # the cloth's middle brightness, and her hair's
FLESH = 0.37  # her face's and her hands'
GREYISH = 0.55  # how far her flesh goes to the kin's greyish green
SPAN = 0.017  # the eye's opening, about each pupil (m)
LIGHT = (0.0085, 0.0055)  # the light about each pupil, across and up (m): the iris and a rim of the white, not the lids
PALE = np.array([0.93, 0.9, 0.8])  # its colour: the sprite's pale eye glint (render/sprites/atlas.ts PALE_EYE), not an anomaly's hue
LIT = (0.35, 0.75)  # how far lit of itself, at its rim and at the pupil (the Hound's 0.6 to 0.95, over 16 mm)
ROT = np.array([0.22, 0.235, 0.185])  # the rotted skin: grey-green going black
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
    m, pos = surf.mask, surf.pos
    eL, eR = _eyes(mod)

    def find(p, n):  # her right eye painted from her left, mirrored, eased into the lids
        c = body.colour(p)
        k = tp.ramp(SPAN, SPAN * 0.6, np.linalg.norm(p - eR, axis=-1)) * (p[:, 2] > eR[2] - 0.03)
        near = k > 0
        c[near] += (body.colour(p[near] * [-1.0, 1.0, 1.0]) - c[near]) * k[near, None]
        return c
    col, raw = page.worn(surf, find, COAT, share=0.6, knee=1.7, top=2.8)
    bone = np.array(sk.names)[surf.bone]
    bare = np.isin(bone, ['head', 'jaw', 'neck', 'handL', 'handR', 'f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR', 'foreL', 'foreR'])
    hand = np.isin(bone, ['handL', 'handR', 'f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR'])
    palm = hand * tp.ramp(0.03, 0.08, raw[..., 0] - raw[..., 2]) * tp.ramp(0.05, 0.1, tp.luma(raw))  # (deep red, in a shade Tripo painted)
    skin = bare * np.clip(np.maximum(_skin(raw), palm), 0, 1)
    flesh, _ = page.worn(surf, find, FLESH, reach=0.05, share=0.5, knee=1.2, top=1.45, where=skin > 0.05)
    lips = tp.reds(raw) * tp.ramp(0.035, 0.02, np.linalg.norm(pos - np.array(mod.ANCHORS['mouth'][1]), axis=-1))
    col = page.mixed(col, page.toward(flesh, tp.HIDE, np.where(hand, 0.8, GREYISH) * (1.0 - 0.7 * lips)), skin)
    col *= page.shade(surf)
    glow = np.zeros(m.shape)
    if skin_name == 'eldritch':
        col = rotted(surf, kit, col, skin, tp.luma(raw), mod)
    for e in (eL, eR):  # a faint light of their own, the same on either page: pale, as the sprite's eyes glint, enough to be picked out
        d = np.hypot((pos - e)[..., 0] / LIGHT[0], (pos - e)[..., 1] / LIGHT[1])
        front = m & (pos[..., 2] > e[2] - 0.012) & (np.abs(pos[..., 2] - e[2]) < 0.014)
        lit = front & (d < 1.0)
        k = tp.ramp(1.0, 0.35, d)
        col = np.where(lit[..., None], col + (PALE - col) * (0.45 + 0.5 * k)[..., None], col)
        glow = np.where(lit, LIT[0] + (LIT[1] - LIT[0]) * k, glow)
    return np.clip(col, 0, 1) * m[..., None], glow * m


def rotted(surf, kit, col, skin, light, mod):
    """The body as it truly is: blotched, darkened, sunken; the cloth over it stained, the eyes yellowed."""
    blot = kit.noise(14.0, seed=11)
    fine = kit.noise(70.0, seed=5, octaves=1)
    flesh = page.toward(col, ROT, 0.85) * (0.5 + 0.35 * fine)[..., None]  # (the same lines and hollows, as Tripo made them)
    flesh = flesh + (DARK - flesh) * tp.ramp(0.52, 0.72, blot)[..., None] * 0.8  # rotted black in blotches
    out = col + (flesh - col) * skin[..., None]
    stain = tp.ramp(0.5, 0.7, blot)[..., None] * (1 - skin)[..., None]
    out = out * (1 - 0.35 * stain)  # the cloth stained dark where it lay on the rot
    out = soaked(surf, kit, out, skin, mod)
    for e in _eyes(mod):
        d = np.linalg.norm(surf.pos - e, axis=-1)
        ball = surf.mask & (d < 0.011) & (light > 0.45)
        out = np.where(ball[..., None], BILE * (0.7 + 0.3 * light[..., None]), out)  # the whites yellowed
        sunk = surf.mask & (d >= 0.011) & (d < 0.024)
        out = np.where(sunk[..., None], out * 0.55, out)  # the sockets sunk dark about them
    return out


def soaked(surf, kit, col, skin, mod):
    """The coat's edges, where what is inside it runs out ("mostly liquescent horror" in "Edward's oddly-assorted clothes"): the hem and the
    turned-back cuffs soaked dark, a dull grey-green sheen in streaks on the wet (invented, fitting: the sheet), so the change reads on the
    coat past the face and hands."""
    pos = surf.pos
    cloth = (1.0 - skin) * surf.mask
    wet = tp.ramp(HEM[0], HEM[1], pos[..., 1])
    for k in ('handL', 'handR'):
        wrist = np.array(mod.ANCHORS['palmL' if k == 'handL' else 'palmR'][1])
        wet = np.maximum(wet, tp.ramp(CUFF[0], CUFF[1], np.linalg.norm(pos - wrist, axis=-1) - 0.05))
    run = kit.noise(9.0, seed=23)
    wet = np.clip(wet * (0.55 + 0.7 * run), 0, 1) * cloth
    streak = tp.ramp(0.42, 0.68, kit.noise(40.0, seed=29, octaves=2)) * wet
    out = col * (1 - 0.4 * wet)[..., None]  # soaked dark
    return out + (SEEP - out) * (0.75 * streak)[..., None]  # and its sheen in streaks
