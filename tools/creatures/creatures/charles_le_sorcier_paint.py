"""
Charles le Sorcier's page (docs/creature_models/charles_le_sorcier.md): the tale's man ("The Alchemist"), "clad in a skull-cap and long
mediaeval tunic of dark colour", his "long hair and flowing beard ... of a terrible and intense black hue", the cheeks "deep-sunken and
heavily lined with wrinkles", the hands "of such a deathly, marble-like whiteness as I have never elsewhere seen in man", the eyes "twin
caves of abysmal blackness". A dark wool for the tunic and the cap, its folds darker; the hose under it and the shoes darker still
(the tale is silent on them: the plainest that fits). His face and hands marble-white, the hollows grey, the wrinkles drawn in fine
grey lines; the hair and beard black, a little lighter where the strands catch the light; the eye sockets black, with nothing in them.
No mark of his trade, no stain, no fire (2026-12-04, the author: "don't invent anything"). The whole page is brought to the frames'
own mean (`MATTER`, what his realm tone is measured on). Nothing keeps its own light.
"""

from __future__ import annotations

import numpy as np

TUNIC = np.array([0x2c, 0x27, 0x2a]) / 255  # a dark wool, near black, a little warm
CAP = np.array([0x24, 0x20, 0x22]) / 255
HOSE = np.array([0x1e, 0x1b, 0x1c]) / 255
SHOE = np.array([0x16, 0x13, 0x12]) / 255
MARBLE = np.array([0xe4, 0xe2, 0xdc]) / 255  # "deathly, marble-like whiteness"
VEIN = np.array([0xa8, 0xa8, 0xa6]) / 255  # grey in the hollows and the wrinkles
HAIR = np.array([0x14, 0x13, 0x15]) / 255  # "a terrible and intense black hue"
SHEEN = np.array([0x3a, 0x39, 0x3e]) / 255
CAVE = np.array([0x05, 0x04, 0x05]) / 255  # "twin caves of abysmal blackness"
MOUTH = np.array([0x40, 0x34, 0x36]) / 255
MATTER = np.array([0.161, 0.143, 0.156])  # the painted frames' mean (src/data/reviewedLook.ts REVIEWED_MATTER)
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
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    bone = np.array(sk.names)[surf.bone]
    is_ = lambda *names: np.isin(bone, names)  # noqa: E731
    S = mod.S
    hd = np.array(mod.J['head'])
    fine = kit.noise(80.0, seed=7, octaves=1)
    low = kit.noise(4.0, seed=3)
    weave = kit.triplanar('Fabric030', 5.0)
    weave = (luma(weave) - luma(weave[surf.mask]).mean()) / (luma(weave[surf.mask]).std() + 1e-6)

    head = is_('head', 'jaw', 'neck')
    hands = is_('handL', 'handR', 'f1L', 'f2L', 'thL', 'f1R', 'f2R', 'thR') | (is_('foreL', 'foreR') & (np.abs(x) > 0.41 * S))  # (the bare wrist below the sleeve)
    legs = is_('thighL', 'thighR', 'shinL', 'shinR')
    feet = is_('footL', 'footR', 'toeL', 'toeR') | (is_('shinL', 'shinR') & (y < 0.1))

    # the tunic: a dark wool, its weave coarse, its folds darker; deeper in the skirts' hollows and under the arms
    col = TUNIC * (0.9 + 0.07 * np.clip(weave, -2, 2)[..., None] + 0.1 * (low[..., None] - 0.5))
    skirt = is_('tailF', 'tailB', 'tailL', 'tailR', 'tailF2', 'tailB2', 'tailL2', 'tailR2')
    col = np.where(skirt[..., None], col * (0.95 - 0.1 * smooth(0.0, -1.0, n[..., 1]))[..., None], col)
    col = np.where(legs[..., None], HOSE * (0.94 + 0.06 * fine[..., None]), col)
    col = np.where(feet[..., None], SHOE * (0.9 + 0.3 * smooth(0.3, 0.95, n[..., 1]))[..., None], col)
    cap = is_('head') & (y > hd[1] + 0.135)  # the skull-cap, close over the crown
    col = np.where(cap[..., None], CAP * (0.92 + 0.05 * np.clip(weave, -2, 2)[..., None]), col)
    col = skin(col, surf, kit, mod, is_, head & ~cap, hands, fine)
    col *= (0.72 + 0.36 * surf.ao + 0.06 * n[..., 1])[..., None]

    used = surf.mask
    mean = luma(col[used]).mean()
    col = col * (luma(MATTER) * EXPOSURE / max(mean, 1e-6))
    return np.clip(col, 0, 1) * surf.mask[..., None], np.zeros(surf.mask.shape)


def skin(col, surf, kit, mod, is_, head, hands, fine):
    """The face and the hands, marble-white and lined; the hair and the beard black; the eyes black caves; the mouth."""
    p, n = surf.pos, surf.nrm
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    hd = np.array(mod.J['head'])
    ch = np.array(mod.J['chin'])
    face = head & ((y > 1.5 * mod.S) | (z > 0.0))
    hair = is_('head') & (((z < -0.02) & (y > hd[1] - 0.12)) | ((np.abs(x) > 0.066) & (y > hd[1] - 0.09)) | ((y > hd[1] + 0.1) & (z < 0.06)))
    beard = (is_('jaw') | (is_('head') & (np.abs(x) > 0.045) & (y < hd[1] + 0.035) & (z > -0.02))) & (y < hd[1] + 0.04)
    beard |= is_('jaw') & (y < ch[1] + 0.01)  # flowing down over the breast
    lines = 0.5 + 0.5 * np.sin(y * 420.0 + 3.0 * kit.noise(30.0, seed=41))  # wrinkles across the brow and down the sunken cheeks
    wrinkled = face & (((y > hd[1] + 0.07) & (y < hd[1] + 0.13)) | ((np.abs(x) > 0.03) & (np.abs(x) < 0.06) & (y < hd[1] + 0.05))) & (n[..., 2] > 0.2)
    white = mix(MARBLE * (0.96 + 0.06 * fine[..., None]), VEIN, 0.18 * kit.noise(16.0, seed=31)[..., None] + 0.5 * smooth(0.45, 1.0, 1 - surf.ao)[..., None])
    white = np.where(wrinkled[..., None], mix(white, VEIN, 0.55 * smooth(0.8, 1.0, lines)), white)
    knuckle = hands & (kit.noise(55.0, seed=13) > 0.7)  # the gnarled knuckles, greyed
    white = np.where(knuckle[..., None], mix(white, VEIN, 0.3), white)
    col = np.where((face | hands)[..., None], white, col)
    black = mix(HAIR, SHEEN, smooth(0.55, 0.95, kit.noise(70.0, seed=19, octaves=2)) * smooth(0.0, 0.8, n[..., 1] * 0.5 + 0.5))
    col = np.where((head & hair)[..., None], black, col)
    col = np.where((head & beard & ~hair)[..., None], black * 1.05, col)
    for k in ('eyeL', 'eyeR'):
        e = np.array(mod.ANCHORS[k][1])
        d = np.linalg.norm((p - e) * [1.0, 1.3, 1.0], axis=-1)
        col = np.where((face & (d < 0.03))[..., None], mix(col, VEIN * 0.5, smooth(0.03, 0.014, d)), col)  # the hollows about the eyes
        col = np.where((face & (d < 0.016))[..., None], CAVE, col)  # and in them nothing: black
    mouth = np.array(mod.ANCHORS['mouth'][1])
    lips = face & ~beard & (np.abs(y - mouth[1] - 0.012) < 0.004) & (np.abs(x) < 0.022) & (n[..., 2] > 0.4)
    col = np.where(lips[..., None], MOUTH, col)
    return col
