"""
Ephraim Waite's pictures (docs/creature_models/ephraim_waite.md), Asenath's body. The first is the generator's own, made from the tale's words: the dark
hair, the hard aged face with its crow's-feet, the dark dress, the long dark man's overcoat; what is mended of it (one glare in both eyes) stands in
mends/ephraim_waite.py. This painter has to say only what becomes of it on the second, the same body as it truly is: "Asenath's rotting carcass", "what they
finally found inside Edward's oddly-assorted clothes was mostly liquescent horror" (The Thing on the Doorstep). Her flesh is a carcass's: the ghoul's own
mottled hide laid over it (wear_swatch.py, 2026-12-28) in the light her own face has, the sockets sunk and the lips black, the whites gone yellow; her hair
dull and wet; and what runs out of her has soaked the coat's hem and cuffs and her stockings and lies on them, the slime off the Exham beast's back.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp
import wear_swatch as swatch

HIDE = ('ghoul', 180, (-0.13, 0.13, 0.68, 0.90), 90)  # the small of the ghoul's back: grey-green, ochre and blue in patches
SLIME = ('exham_troglodyte', 0, (-0.17, 0.17, 0.865, 0.985), 0)  # what grows and runs on the beast's hump
BACK, HUMP = 1.05, 1.5  # metres those two would stand, as large as what is taken from them is laid here
ROT = np.array([0.520, 0.525, 0.420])  # her flesh in the mean: grey-green
LIVID = np.array([0.150, 0.135, 0.150])  # where the blood has sunk and gone black
BILE = np.array([0.80, 0.72, 0.40])
SEEP = np.array([0.270, 0.280, 0.205])  # what soaks out of her: "liquescent", dull and wet
MEAN = 0.52  # how light her face is in the mean, as it came
SPAN = 0.017  # an eye's opening, about its middle (m)
HEM = 0.32, 0.24  # how high the wet has crept from the coat's hem in the mean, and how far it goes up and down from there (m, at rest; the hem hangs at 0.22)
CUFF = 0.075, 0.05  # and from each wrist up the sleeve


def _eyes(mod):
    return [np.array(mod.ANCHORS[k][1]) for k in ('eyeL', 'eyeR')]


def _mix(a, b, t):
    return a + (b - a) * np.clip(t, 0.0, 1.0)[..., None]


def paint(surf, kit, skin_name, mod, sk):
    body, m, pos = mod.made(), surf.mask, surf.pos
    col = np.zeros(pos.shape)
    col[m] = body.colour(pos[m])
    _, eye = _eyes(mod)
    near = m & (np.linalg.norm(pos - eye, axis=-1) < SPAN) & (pos[..., 2] > eye[2] - 0.03)
    if near.any():  # her right eye is her left one, turned about (mends/ephraim_waite.py)
        k = tp.ramp(SPAN, SPAN * 0.6, np.linalg.norm(pos[near] - eye, axis=-1))[..., None]
        col[near] += (body.colour(pos[near] * [-1.0, 1.0, 1.0]) - col[near]) * k
    if skin_name == 'eldritch':
        col = rotted(surf, kit, col, mod)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)


def bare(surf, col, mod):
    """How much each texel is her bare flesh: what is warm and light on her head and her hands, and the creases in it."""
    pos = surf.pos
    hands = np.minimum(*(np.linalg.norm(pos - np.array(mod.ANCHORS[k][1]), axis=-1) for k in ('palmL', 'palmR')))
    face = (pos[..., 1] > 1.22) & (np.abs(pos[..., 0]) < 0.085)
    warm = tp.ramp(0.06, 0.20, (col[..., 0] - col[..., 2]) / (col.mean(-1) + 0.05))
    round_ = np.linalg.norm((pos - [0.0, 1.435, 0.075]) / [0.056, 0.085, 0.08], axis=-1)
    within = tp.ramp(1.0, 0.8, round_) * face  # (the face itself, whatever its shadows are)
    return np.maximum(np.maximum(tp.ramp(0.24, 0.36, tp.luma(col)) * face, tp.ramp(0.14, 0.26, tp.luma(col)) * (hands < 0.17)) * warm, within) * surf.mask


def rotted(surf, kit, col, mod):
    """The body as it truly is, and what has run out of it into the clothes."""
    pos, m = surf.pos, surf.mask
    skin = bare(surf, col, mod)
    lum = tp.luma(col)
    on = skin > 0.0
    hide = swatch.toned(swatch.laid(surf, HIDE, BACK, (0.0, -1.0, 0.0), seed=3, on=on, wide=0.05, even=0.2), on, ROT, contrast=1.2, hues=1.1)
    flesh = hide * np.clip(lum / MEAN, 0.12, 1.5)[..., None] ** 1.15
    sunk = tp.ramp(0.50, 0.74, kit.noise(16.0, seed=11)) * (0.6 + 0.4 * tp.ramp(0.35, 0.65, kit.noise(70.0, seed=5)))
    flesh = _mix(flesh, LIVID * (0.35 + 1.1 * lum)[..., None], 0.55 * sunk)
    for e in _eyes(mod):
        d = np.linalg.norm((pos - e) * [0.85, 1.0, 0.6], axis=-1)
        flesh = _mix(flesh, LIVID * (0.25 + 0.9 * lum)[..., None], 0.75 * tp.ramp(0.030, 0.012, d))  # the sockets, sunk
    mouth = np.linalg.norm((pos - np.array(mod.ANCHORS['mouth'][1])) * [0.8, 1.6, 0.8], axis=-1)
    flesh = _mix(flesh, LIVID * (0.35 + 0.8 * lum)[..., None], 0.8 * tp.ramp(0.026, 0.014, mouth))
    for e in _eyes(mod):
        d = np.linalg.norm(pos - e, axis=-1)
        white = tp.ramp(0.0125, 0.0100, d) * tp.ramp(0.26, 0.42, lum)
        flesh = _mix(flesh, BILE * (0.35 + 0.95 * lum)[..., None], white)
        flesh = _mix(flesh, col, tp.ramp(0.0125, 0.0100, d) * tp.ramp(0.30, 0.20, lum))  # (the iris stays: the same soul looks out)
    head = (pos[..., 1] > 1.30) & (skin < 1.0)
    grey = _mix(col, lum[..., None] * np.array([0.98, 1.02, 0.90]), np.full(m.shape, 0.75)) * 0.82
    out = np.where((head & (lum < 0.45))[..., None], _mix(col, grey, tp.ramp(1.30, 1.36, pos[..., 1])), col)  # her hair, dull and wet
    out = _mix(out, flesh, skin)
    return soaked(surf, kit, out, skin, mod)


def soaked(surf, kit, col, skin, mod):
    """What her clothes have drunk: dark and wet from the hem and the cuffs up to a ragged tide line, the slime itself thick along the edges."""
    pos = surf.pos
    cloth = np.clip(1.0 - skin, 0, 1) * surf.mask * (pos[..., 1] < 1.30)
    ragged = 0.65 * kit.noise(7.0, seed=23) + 0.35 * kit.noise(26.0, seed=29) - 0.5
    deep = (HEM[0] + HEM[1] * 2.0 * ragged - pos[..., 1]) / 0.10  # (how far under the tide line, in tenths of a metre)
    for k in ('palmL', 'palmR'):
        far = np.linalg.norm(pos - np.array(mod.ANCHORS[k][1]), axis=-1) - 0.05
        deep = np.maximum(deep, (CUFF[0] + CUFF[1] * 2.0 * ragged - far) / 0.05)
    wet, thick = tp.ramp(-0.05, 0.45, deep) * cloth, tp.ramp(0.25, 1.3, deep) * cloth
    on = thick > 0.0
    out = col * (1.0 - 0.45 * wet)[..., None]
    if on.any():
        slime = swatch.toned(swatch.laid(surf, SLIME, HUMP, (0.0, -1.0, 0.0), seed=9, on=on, wide=0.07, even=0.3), on, SEEP, contrast=1.3)
        out = _mix(out, slime * np.clip(0.55 + 1.6 * tp.luma(col), 0.5, 1.3)[..., None], 0.7 * thick)
    neck = tp.ramp(0.20, 0.05, np.linalg.norm((pos - [0.0, 1.29, 0.08]) * [1.0, 0.6, 1.0], axis=-1)) * cloth
    return out * (1.0 - 0.4 * neck * tp.ramp(0.3, 0.6, ragged + 0.5))[..., None]
