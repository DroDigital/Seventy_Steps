"""
The cultist's page (docs/creature_models/cthulhu_cultist.md): the tale's worshipper, "Void of clothing", one of the ring that "leaped and
twisted" about "a monstrous ring-shaped bonfire" in "the black morass" south of New Orleans ("The Call of Cthulhu", II). The tale gives his
body nothing more (and what it says of the worshippers' blood is its racial caricature, which no body carries), so the rest is the
place and the rite on him: a bare body coated in the swamp's grey mud, dried pale where it is thin and caked where it is thick, blackened
with the fire's soot down the side he turns to it, wild hair matted with both. Nothing more is put on him (2026-12-04, the author:
"don't invent anything": the knife, the blood of its work and the burn's scar are gone). The painted frames' charcoal is kept as his darkness, not as cloth: the
whole page is brought to the frames' own mean (`MATTER`, the colour its realm tone is measured on). Nothing keeps its own light.
"""

from __future__ import annotations

import numpy as np

SKIN = np.array([0x6e, 0x5c, 0x4e]) / 255  # a man's skin, under all of it
MUD = np.array([0x4c, 0x46, 0x3c]) / 255  # the swamp's mud, wet
DRY = np.array([0x74, 0x6e, 0x62]) / 255  # dried pale where it is thin, cracked
SOOT = np.array([0x1e, 0x1b, 0x19]) / 255  # the fire's soot
HAIR = np.array([0x1c, 0x17, 0x13]) / 255
EYE = np.array([0xc6, 0xbc, 0xa2]) / 255
IRIS = np.array([0x22, 0x1a, 0x16]) / 255
MOUTH = np.array([0x24, 0x10, 0x0e]) / 255
TEETH = np.array([0xb0, 0xa4, 0x84]) / 255
MATTER = np.array([0.121, 0.112, 0.109])  # the painted frames' mean (src/data/reviewedLook.ts REVIEWED_MATTER): what its realm tone is measured on
EXPOSURE = 1.1  # the page's mean brought to this share of it (the corpse at 1.05 read as bright as its sprite; a bare body's lit side is its point)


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
    blot = kit.noise(12.0, seed=5, octaves=3)
    fine = kit.noise(70.0, seed=7, octaves=1)
    crack = luma(kit.triplanar('Bark008', 3.0))
    crack = (crack - crack[surf.mask].mean()) / (crack[surf.mask].std() + 1e-6)
    damp = luma(kit.triplanar('Concrete032', 0.9))
    damp = (damp - damp[surf.mask].min()) / (np.ptp(damp[surf.mask]) + 1e-6)

    head = is_('head', 'jaw')
    hair = is_('head') & ((y > 1.655) | (z < -0.05) | ((np.abs(x) > 0.066) & (y > 1.6))) & ~((z > 0.07) & (y < 1.69))

    # the skin, then the mud over it: caked thick about the legs and the belly, thin and dried pale on the chest and the arms
    col = mix(SKIN * (0.9 + 0.2 * low[..., None]), SKIN * 1.12, 0.3 * smooth(0.3, 0.9, n[..., 1]))
    thick = np.clip(1.15 - y * 0.75 + 0.35 * (blot - 0.5), 0, 1)  # up from the swamp: the legs to the thighs caked, the chest streaked
    mud = mix(MUD * (0.85 + 0.3 * damp[..., None]), DRY * (0.9 + 0.12 * np.clip(crack, -2, 2)[..., None]), smooth(0.45, 0.8, blot) * (1 - thick * 0.6))
    cover = np.clip(0.55 + 0.6 * thick - 0.25 * (fine > 0.6), 0, 1) * (1 - 0.6 * head)
    col = mix(col, mud, cover)
    col = np.where(((np.abs(crack) > 1.6) & (cover > 0.5))[..., None], col * 0.7, col)  # dried mud cracked
    # the fire's soot, down the side he turns to it (his left) and over his shoulders and face, in smears
    side = smooth(-0.02, 0.12, x) * smooth(0.6, 1.3, y)
    smear = (kit.noise(8.0, seed=11, octaves=3) > 0.48 - 0.25 * side) & (y > 0.7)
    col = np.where(smear[..., None], mix(col, SOOT, 0.55 + 0.3 * side[..., None]), col)
    # the loins and between the thighs in shadow and caked mud: nothing explicit
    loins = is_('hips', 'thighL', 'thighR') & (y < 0.95) & (y > 0.72) & (np.abs(x) < 0.09) & (z > -0.02)
    col = np.where(loins[..., None], mix(col, SOOT * 1.3, 0.7), col)
    nails = is_('f1L', 'f2L', 'thL', 'f1R', 'f2R', 'thR') & (fine > 0.55)
    col = np.where(nails[..., None], col * 0.6, col)

    col = np.where(hair[..., None], HAIR * (0.7 + 0.6 * kit.noise(55.0, seed=19, octaves=1))[..., None] + MUD * 0.25 * (blot[..., None] > 0.6), col)
    col = face(col, surf, kit, mod, is_, head, hair, fine, blot)
    col *= (0.72 + 0.36 * surf.ao + 0.06 * n[..., 1])[..., None]  # shade in the folds, as a texture of its time carries

    used = surf.mask
    mean = luma(col[used]).mean()
    col = col * (luma(MATTER) * EXPOSURE / max(mean, 1e-6))
    return np.clip(col, 0, 1) * surf.mask[..., None], np.zeros(surf.mask.shape)


def face(col, surf, kit, mod, is_, head, hair, fine, blot):
    """A lean face streaked with soot, the eyes wide and white in it (the brief's two eyes), the mouth open dark on its teeth."""
    p, n = surf.pos, surf.nrm
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    skin = head & ~hair
    for k in ('eyeL', 'eyeR'):
        e = np.array(mod.ANCHORS[k][1])
        d = np.linalg.norm((p - e) * [1.0, 1.4, 1.0], axis=-1)
        col = np.where((skin & (d < 0.03))[..., None], mix(col, col * 0.45, smooth(0.03, 0.012, d)), col)  # the sockets in shadow
        white = skin & (d < 0.012)
        col = np.where(white[..., None], EYE * (0.9 + 0.15 * fine[..., None]), col)
        col = np.where((skin & (np.linalg.norm(p - e - [0.0, 0.0, 0.006], axis=-1) < 0.0046))[..., None], IRIS, col)
        brow = skin & (np.abs(y - (e[1] + 0.024)) < 0.006) & (np.abs(x - e[0]) < 0.02) & (n[..., 2] > 0.3)
        col = np.where(brow[..., None], mix(col, mod_hair(), 0.8), col)
    mouth = np.array(mod.ANCHORS['mouth'][1])
    line = mouth[1] + 0.014
    gape = head & (np.abs(y - line) < 0.012) & (np.abs(x) < 0.03) & (n[..., 2] > 0.3)
    col = np.where(gape[..., None], MOUTH, col)
    teeth = gape & (np.abs(np.abs(y - line) - 0.008) < 0.003) & (np.abs(x) < 0.022)
    col = np.where(teeth[..., None], TEETH * (0.7 + 0.35 * (((x * 260.0) % 1.0) > 0.25)[..., None]), col)
    stubble = skin & is_('jaw') & (fine > 0.4) & ~gape  # a rough beard's stubble, matted
    col = np.where(stubble[..., None], mix(col, mod_hair(), 0.5), col)
    return col


def mod_hair():
    return HAIR
