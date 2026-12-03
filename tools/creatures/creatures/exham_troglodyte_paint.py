"""
The Exham troglodyte's page (docs/creature_models/exham_troglodyte.md): one of the priory's drove, "fungous, flabby beasts" kept in
"stone pens" and "wallowing in filth" ("The Rats in the Walls"). Its skin is a man's gone pale in the dark, soft and blotched with what
grows on it there (grey-green and ochre, the "fungous"), its lower body and its limbs filthy from the pens; it goes on its knuckles and
the soles of its feet, which are black and horned with it. Its frames' ragged hide loincloth is painted about its hips (no cloth is
modelled: the clay's hips are soft and shapeless there), its head bald, its small eyes grey ("pale, grey-eyed", its field note) in fat.
The whole page is brought to the frames' own mean (`MATTER`, the colour its realm tone is measured on). Nothing keeps its own light.
"""

from __future__ import annotations

import numpy as np

SKIN = np.array([0xb8, 0xa8, 0x8e]) / 255  # pale, a man's skin long out of the sun
PINK = np.array([0xb0, 0x8e, 0x7e]) / 255  # where it is thin and the blood shows: knuckles, ears, lips
MOULD = np.array([0x8c, 0x8e, 0x6c]) / 255  # what grows on it: grey-green
OCHRE = np.array([0xa8, 0x8a, 0x52]) / 255  # and yellowed
FILTH = np.array([0x40, 0x34, 0x26]) / 255  # the pens' dirt
HORN = np.array([0x2c, 0x25, 0x1e]) / 255  # the soles and the knuckles it walks on
HIDE = np.array([0x5e, 0x48, 0x32]) / 255  # the loincloth, a beast's hide gone stiff
HIDE_DARK = np.array([0x3a, 0x2c, 0x1e]) / 255
EYE = np.array([0xb4, 0xb0, 0xa2]) / 255
IRIS = np.array([0x8a, 0x8e, 0x8c]) / 255  # grey
PUPIL = np.array([0x1c, 0x1a, 0x18]) / 255
MOUTH = np.array([0x3a, 0x1e, 0x1a]) / 255
TEETH = np.array([0x9a, 0x8a, 0x62]) / 255  # yellowed, worn
MATTER = np.array([0.507, 0.432, 0.331])  # the painted frames' mean (src/data/reviewedLook.ts REVIEWED_MATTER): what its realm tone is measured on
EXPOSURE = 0.92
KNEE = 1.12  # the palest skin, a share of the page's mean, past which it is compressed


def luma(c):
    return c @ np.array([0.2126, 0.7152, 0.0722])


def mix(a, b, t):
    t = np.clip(t, 0, 1)
    return a + (b - a) * (t[..., None] if np.ndim(t) == 2 else t)


def smooth(lo, hi, x):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def paint(surf, kit, skin_name, mod, sk):
    p, n = surf.pos, surf.nrm
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    bone = np.array(sk.names)[surf.bone]
    is_ = lambda *names: np.isin(bone, names)  # noqa: E731
    low = kit.noise(3.0, seed=3)
    blot = kit.noise(11.0, seed=5, octaves=3)
    fine = kit.noise(70.0, seed=7, octaves=1)
    grain = luma(kit.triplanar('Concrete032', 1.6))
    grain = (grain - grain[surf.mask].mean()) / (grain[surf.mask].std() + 1e-6)

    head = is_('head', 'jaw')
    hands = is_('handL', 'handR', 'thL', 'thR', 'f1L', 'f1R', 'f2L', 'f2R')
    feet = is_('footL', 'footR', 'toeL', 'toeR')

    # the pale skin, a little rosier where the blood is near, mottled soft
    col = SKIN * (0.92 + 0.14 * low[..., None] + 0.03 * np.clip(grain, -2, 2)[..., None])
    col = mix(col, PINK, 0.35 * (head & (n[..., 2] > 0.2)) + 0.45 * hands + 0.25 * smooth(0.5, 0.9, -n[..., 1]))  # the face, the hands, the underside
    # what grows on it: blotches of grey-green and ochre over the back, the shoulders and the flanks, thicker where it is never washed
    up = smooth(0.0, 0.7, n[..., 1]) + 0.4 * smooth(0.2, 0.8, np.abs(n[..., 0]))
    rot = (kit.noise(6.0, seed=11, octaves=3) > 0.62 - 0.12 * up) & ~hands & ~feet
    col = np.where(rot[..., None], mix(col, mix(MOULD, OCHRE, kit.noise(20.0, seed=13, octaves=2)), 0.55 + 0.3 * fine[..., None]), col)
    spots = (kit.noise(40.0, seed=17, octaves=1) > 0.78) & ~feet
    col = np.where(spots[..., None], mix(col, OCHRE * 0.8, 0.6), col)
    # the pens' filth: up the legs and the forearms from the ground, on the belly where it drags
    dirt = np.clip(0.9 - y * 1.6 + 0.4 * (blot - 0.5), 0, 1) + 0.5 * is_('spine') * smooth(0.6, 0.45, y)
    col = mix(col, FILTH * (0.8 + 0.4 * blot[..., None]), np.clip(dirt, 0, 0.85))
    # horned soles and knuckles, black with it
    sole = feet & (n[..., 1] < -0.3)
    knuck = is_('f1L', 'f1R', 'f2L', 'f2R') & (n[..., 1] < 0.1)
    col = np.where((sole | knuck)[..., None], HORN * (0.85 + 0.3 * fine[..., None]), col)
    # the loincloth: a band of hide about the hips and the tops of the thighs, its lower edge ragged
    hip = np.array(mod.J['hips'])
    ragged = 0.04 * (kit.noise(24.0, seed=19, octaves=2) - 0.5)
    band = is_('hips', 'thighL', 'thighR', 'spine') & (np.abs(z - (hip[2] - 0.02)) < 0.16 + ragged) & (y > 0.55)
    band &= ~(is_('spine') & (z > -0.18))
    col = np.where(band[..., None], mix(HIDE, HIDE_DARK, smooth(0.4, 0.8, blot)) * (0.85 + 0.3 * fine[..., None]), col)
    col = np.where((band & (fine > 0.86))[..., None], HIDE_DARK * 0.7, col)  # its holes and stitching
    col = face(col, surf, mod, head, fine)
    col *= (0.72 + 0.36 * surf.ao + 0.06 * n[..., 1])[..., None]  # shade in the folds, as a texture of its time carries

    # its palest skin held under a knee: whole, it burnt out white under the lantern where its sprite's paint does not (pass 1)
    lum = luma(col)
    knee = KNEE * luma(col[surf.mask]).mean()
    col = col * np.where(lum > knee, (knee + (lum - knee) * 0.3) / np.maximum(lum, 1e-6), 1.0)[..., None]
    mean = luma(col[surf.mask]).mean()
    col = col * (luma(MATTER) * EXPOSURE / max(mean, 1e-6))
    return np.clip(col, 0, 1) * surf.mask[..., None], np.zeros(surf.mask.shape)


def face(col, surf, mod, head, fine):
    """Small grey eyes sunk in fat (the brief's two eyes), the slack mouth dark on worn yellow teeth."""
    p, n = surf.pos, surf.nrm
    x, y = p[..., 0], p[..., 1]
    for k in ('eyeL', 'eyeR'):
        e = np.array(mod.ANCHORS[k][1])
        d = np.linalg.norm((p - e) * [1.0, 1.5, 1.0], axis=-1)
        col = np.where((head & (d < 0.026))[..., None], mix(col, col * 0.55, smooth(0.026, 0.01, d)), col)  # the sockets in shadow, in fat
        col = np.where((head & (d < 0.01))[..., None], EYE * (0.9 + 0.15 * fine[..., None]), col)
        iris = np.linalg.norm(p - e - [0.0, 0.0, 0.005], axis=-1)
        col = np.where((head & (iris < 0.0062))[..., None], IRIS, col)
        col = np.where((head & (iris < 0.0026))[..., None], PUPIL, col)
    mouth = np.array(mod.ANCHORS['mouth'][1])
    line = mouth[1] + 0.012
    gape = head & (np.abs(y - line) < 0.011) & (np.abs(x) < 0.038) & (n[..., 2] > 0.3)
    col = np.where(gape[..., None], MOUTH, col)
    teeth = gape & (np.abs(np.abs(y - line) - 0.007) < 0.003) & (np.abs(x) < 0.03)
    col = np.where(teeth[..., None], TEETH * (0.7 + 0.35 * (((x * 220.0) % 1.0) > 0.3)[..., None]), col)
    return col
