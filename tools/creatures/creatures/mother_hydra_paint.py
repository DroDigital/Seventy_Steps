"""
Mother Hydra's page (docs/creature_models/mother_hydra.md). The tale paints her kind: "their predominant colour was a greyish-green,
though they had white bellies. They were mostly shiny and slippery, but the ridges of their backs were scaly"; "prodigious bulging eyes
that never closed"; "palpitating gills"; "their long paws were webbed". So: a greyish-green hide, mottled and darker down the back, wet
(a sheen painted where it faces the sky); the belly, the throat's pouch, the palms and the soles white; the ridge of the back scaled;
the gills' frills dark red within; the webs thin and paler; the eyes great pale discs, each with its black pupil, unlidded. Hers beside
her kind's (the sheet's "Invented, fitting"): a crust of sea growth, pale and pitted, on the shoulders and down the back. Nothing keeps
its own light. Written at a man's measure, as her clay is: the body's own space divided by K.
"""

from __future__ import annotations

import numpy as np

HIDE = np.array([0x67, 0x76, 0x6c]) / 255  # "a greyish-green"
DEEP = np.array([0x3a, 0x47, 0x45]) / 255  # down the back and in the blotches
BELLY = np.array([0xd9, 0xdb, 0xcd]) / 255  # "white bellies"
SCALE = np.array([0x2c, 0x3a, 0x36]) / 255  # the back's ridge, scaled
SCALE_EDGE = np.array([0x76, 0x86, 0x6c]) / 255
GILL = np.array([0x7c, 0x2c, 0x32]) / 255  # the frills' wet red
WEB = np.array([0x80, 0x93, 0x70]) / 255  # the webs, thin
CRUST = np.array([0xb6, 0xb0, 0x98]) / 255  # barnacle and shell
PIT = np.array([0x2a, 0x2c, 0x28]) / 255
EYE = np.array([0xc9, 0xc8, 0x9c]) / 255  # the great pale eye
PUPIL = np.array([0x08, 0x0a, 0x0a]) / 255
MOUTH = np.array([0x1c, 0x12, 0x14]) / 255
MATTER = np.array([0.342, 0.319, 0.252])  # the painted frames' mean (src/data/reviewedLook.ts REVIEWED_MATTER), which the game still tones her by
EXPOSURE = 1.0
GROWTH = ((0.17, 1.37, -0.14, 0.034), (0.21, 1.3, -0.17, 0.026), (-0.15, 1.34, -0.17, 0.03), (-0.2, 1.22, -0.19, 0.036), (0.16, 1.05, -0.24, 0.03),
          (-0.12, 0.98, -0.26, 0.024), (-0.08, 1.42, -0.14, 0.022), (0.15, 0.86, -0.22, 0.026))  # the lumps of it (mother_hydra_clay.py)


def luma(c):
    return c @ np.array([0.2126, 0.7152, 0.0722])


def mix(a, b, t):
    t = np.clip(t, 0, 1)
    return a + (b - a) * t[..., None]


def smooth(lo, hi, x):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def paint(surf, kit, skin_name, mod, sk):
    k = mod.K
    p, n = surf.pos / k, surf.nrm
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    bone = np.array(sk.names)[surf.bone]
    is_ = lambda *names: np.isin(bone, names)  # noqa: E731
    noise = lambda per, seed, octaves=3: kit.noise(per / k, seed=seed, octaves=octaves)  # noqa: E731
    fine, low, blot = noise(70.0, 7, 1), noise(3.5, 3), noise(11.0, 23)

    trunk = is_('hips', 'spine', 'chest', 'neck', 'clavL', 'clavR')
    head = is_('head', 'jaw', 'throat')
    webbed = is_('f1L', 'f2L', 'thL', 'f1R', 'f2R', 'thR', 'toeL', 'toeR')

    # the hide: greyish-green, mottled, darker down the back, wet
    col = mix(HIDE * (0.92 + 0.14 * fine[..., None]), DEEP, 0.75 * smooth(0.5, 0.8, blot) + 0.55 * smooth(0.1, -0.7, n[..., 2]) * (trunk | head))
    col = col * (0.94 + 0.14 * (low[..., None] - 0.5))
    # the white of the belly: the trunk's fore side, the throat and under the jaw, the palms and the soles, the limbs' inner sides a little
    fore = smooth(0.05, 0.55, n[..., 2]) * smooth(0.27, 0.15, np.abs(x)) * smooth(1.42, 1.3, y)
    white = np.where(trunk, fore, 0.0)
    white = np.maximum(white, is_('throat') * 1.0)
    white = np.maximum(white, is_('jaw') * smooth(0.1, -0.5, n[..., 1]))
    white = np.maximum(white, is_('handL', 'handR', 'footL', 'footR', *np.array(['f1L', 'f2L', 'thL', 'f1R', 'f2R', 'thR', 'toeL', 'toeR'])) * smooth(-0.3, -0.75, n[..., 1]) * 0.8)
    white = np.maximum(white, is_('thighL', 'thighR', 'armL', 'armR') * smooth(0.25, 0.85, -n[..., 0] * np.sign(x)) * 0.45)
    col = mix(col, BELLY * (0.93 + 0.1 * fine[..., None]), white * (0.85 + 0.15 * smooth(0.3, 0.6, low)))
    col = mix(col, WEB * (0.9 + 0.15 * fine[..., None]), 0.55 * webbed * (1.0 - white))  # the webs, thin and paler

    col = ridge(col, kit, k, x, y, z, n, trunk, fine)
    col = growth(col, kit, k, p, n, trunk, fine)
    col = face(col, mod, p, n, is_, fine)

    # the gills' frills: red within, the hide's colour along their outer edge
    gill = is_('gillL', 'gillR')
    leaf = 0.5 + 0.5 * np.sin((y * 1.0 + z * 0.6) * 2 * np.pi / 0.022)
    col = np.where(gill[..., None], mix(GILL * (0.8 + 0.3 * leaf[..., None]), HIDE * 0.8, smooth(0.5, 0.9, n[..., 0] * np.sign(x)) * 0.7), col)

    # "shiny and slippery": a wet sheen where it faces the sky, broken by the hide's own grain
    sheen = smooth(0.45, 0.95, n[..., 1]) * smooth(0.35, 0.75, noise(26.0, 71, 2)) * ~gill
    col = col + 0.16 * sheen[..., None]
    col *= (0.7 + 0.38 * surf.ao + 0.05 * n[..., 1])[..., None]

    # brought to her old frames' mean, in lightness and in colour: the game turns a creature's hue to its realm's by how far that mean is
    # from it (render/spriteTone.ts, REVIEWED_MATTER), so a page of another mean is turned too far. What differs across her (the belly's
    # white from the hide, the gills' red) is kept as painted: the same shift is added everywhere.
    used = surf.mask
    col = col * (luma(MATTER) * EXPOSURE / max(luma(col[used]).mean(), 1e-6))
    col = col + (MATTER * EXPOSURE - col[used].mean(axis=0))
    return np.clip(col, 0, 1) * surf.mask[..., None], np.zeros(surf.mask.shape)


def ridge(col, kit, k, x, y, z, n, trunk, fine):
    """"The ridges of their backs were scaly": a band of scales down the spine and over its plates, each dark with a paler edge."""
    band = trunk * smooth(0.13, 0.05, np.abs(x)) * smooth(-0.2, -0.6, n[..., 2] - 0.3 * np.abs(n[..., 0]))
    plates = trunk * (z < -0.2) * smooth(0.07, 0.03, np.abs(x))
    at = np.maximum(band, plates)
    near, _ = kit.cells(34.0 / k, seed=41)
    scales = mix(SCALE * (0.85 + 0.3 * fine[..., None]), SCALE_EDGE, smooth(0.34, 0.5, near))
    return mix(col, scales, at)


def growth(col, kit, k, p, n, trunk, fine):
    """The sea's growth on her: pale crusts about the lumps on the shoulders and the back, pitted, and a scatter of it between them."""
    crust = np.zeros(p.shape[:2])
    for gx, gy, gz, r in GROWTH:
        d = np.linalg.norm(p - [gx, gy, gz], axis=-1)
        crust = np.maximum(crust, smooth(r * 1.9, r * 1.1, d))
    near, ident = kit.cells(20.0 / k, seed=57)
    back = trunk * smooth(0.0, -0.5, n[..., 2]) * smooth(0.9, 1.15, p[..., 1])
    crust = np.maximum(crust, back * (ident > 0.72) * smooth(0.42, 0.28, near))
    pit, _ = kit.cells(90.0 / k, seed=63)
    body = mix(CRUST * (0.85 + 0.25 * fine[..., None]), PIT, smooth(0.22, 0.1, pit))
    return mix(col, body, crust)


def face(col, mod, p, n, is_, fine):
    """The eyes that never closed, and the wide mouth's line round the fore end of the head."""
    head = is_('head')
    for key in ('eyeL', 'eyeR'):
        e = np.array(mod.Unit.ANCHORS[key][1]) - [0.0, 0.0, 0.015]  # the ball's own middle
        sx = np.sign(e[0])
        v = p - e
        d = np.linalg.norm(v, axis=-1)
        ball = head & (d < 0.07)
        out = (v / np.maximum(d[..., None], 1e-6)) @ (np.array([sx * 0.78, 0.05, 0.62]) / np.linalg.norm([0.78, 0.05, 0.62]))
        col = np.where(ball[..., None], mix(EYE * (0.92 + 0.1 * fine[..., None]), EYE * 0.45, smooth(0.5, 0.1, out)), col)
        col = np.where((ball & (out > 0.74))[..., None], PUPIL, col)
        rim = head & (d >= 0.07) & (d < 0.084)
        col = np.where(rim[..., None], col * 0.6, col)
    back = np.clip((0.37 - p[..., 2]) / 0.27, 0, 1.2)
    line = 1.544 - 0.03 * back - 0.045 * back * back  # from the lips back to the jaw's hinge, the corners turned down
    at = is_('head', 'jaw') & (p[..., 2] > 0.1) & (np.abs(p[..., 1] - line) < 0.0075) & (np.abs(n[..., 1]) < 0.75)
    return np.where(at[..., None], MOUTH, col)
