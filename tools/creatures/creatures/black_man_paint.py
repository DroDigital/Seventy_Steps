"""
The Black Man's page (docs/creature_models/black_man.md): the tale's figure ("The Dreams in the Witch House"), "a tall, lean man of
dead black colouration ... wholly devoid of either hair or beard, and wearing as his only garment a shapeless robe of some heavy black
fabric." His skin a flat, dead black: no sheen, no warmth, no mottling, the small regular features shown only by the shade in their
hollows (the eyes no lighter than the rest, and nothing lit in them); his scalp as bare and as black as his face. The robe a heavy black
cloth, its weave coarse and close, darker in its folds and at its hem, a shade apart from the skin so the head and the long hands read
against it. His feet unseen under the hem, and shod (the tale): as black. No mark on him at all (2026-12-04, the author: "don't invent
anything"). The whole page is brought to the frames' own mean (`MATTER`). Nothing keeps its own light.
"""

from __future__ import annotations

import numpy as np

SKIN = np.array([0x1a, 0x19, 0x1c]) / 255  # dead black: flat, a little cold
HOLLOW = np.array([0x0c, 0x0b, 0x0e]) / 255
ROBE = np.array([0x24, 0x22, 0x28]) / 255  # heavy black fabric, a shade lighter than the skin
FOLD = np.array([0x12, 0x11, 0x15]) / 255
SHOE = np.array([0x10, 0x0f, 0x11]) / 255
MATTER = np.array([0.086, 0.08, 0.095])  # the painted frames' mean (src/data/reviewedLook.ts REVIEWED_MATTER)
EXPOSURE = 1.0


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
    x, y = p[..., 0], p[..., 1]
    bone = np.array(sk.names)[surf.bone]
    is_ = lambda *names: np.isin(bone, names)  # noqa: E731
    S = mod.S
    fine = kit.noise(80.0, seed=7, octaves=1)
    low = kit.noise(4.0, seed=3)
    weave = kit.triplanar('Fabric030', 4.0)
    weave = (luma(weave) - luma(weave[surf.mask]).mean()) / (luma(weave[surf.mask]).std() + 1e-6)

    head = is_('head', 'jaw') | (is_('neck') & (y > 1.44 * S))
    hands = is_('handL', 'handR', 'f1L', 'f2L', 'thL', 'f1R', 'f2R', 'thR') | (is_('foreL', 'foreR') & (np.abs(x) > 0.34 * S))  # (the wrist below the long sleeve)
    feet = is_('footL', 'footR', 'toeL', 'toeR') | (is_('shinL', 'shinR') & (y < 0.06))

    # the robe: heavy, close-woven, its folds and its hem darker; nothing on it
    col = ROBE * (0.9 + 0.07 * np.clip(weave, -2, 2)[..., None] + 0.1 * (low[..., None] - 0.5))
    col = mix(col, FOLD, 0.6 * smooth(0.5, 1.0, 1 - surf.ao) + 0.25 * smooth(0.4 * S, 0.06 * S, y))
    skirt = is_('tailF', 'tailB', 'tailL', 'tailR', 'tailF2', 'tailB2', 'tailL2', 'tailR2')
    col = np.where(skirt[..., None], col * (0.94 - 0.08 * smooth(0.0, -1.0, n[..., 1]))[..., None], col)
    col = np.where(feet[..., None], SHOE * (0.9 + 0.2 * smooth(0.3, 0.95, n[..., 1]))[..., None], col)

    # the skin: dead black, flat, the hollows of the small face (the eyes, under the brow, beside the nose) a shade deeper
    flesh = SKIN * (0.97 + 0.03 * fine[..., None])
    flesh = mix(flesh, HOLLOW, 0.7 * smooth(0.45, 1.0, 1 - surf.ao))
    for k in ('eyeL', 'eyeR'):
        e = np.array(mod.ANCHORS[k][1])
        d = np.linalg.norm((p - e) * [1.0, 1.5, 1.0], axis=-1)
        flesh = np.where((head & (d < 0.02))[..., None], mix(flesh, HOLLOW, smooth(0.02, 0.008, d)), flesh)
    col = np.where((head | hands)[..., None], flesh, col)
    col *= (0.76 + 0.3 * surf.ao + 0.05 * n[..., 1])[..., None]

    used = surf.mask
    mean = luma(col[used]).mean()
    col = col * (luma(MATTER) * EXPOSURE / max(mean, 1e-6))
    return np.clip(col, 0, 1) * surf.mask[..., None], np.zeros(surf.mask.shape)
