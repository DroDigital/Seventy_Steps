"""
Keziah Mason's page (docs/creature_models/keziah_mason.md): the tale's crone ("The Dreams in the Witch House"), "her shapeless brown
garments", "a little old woman in rags", her bones "mixed with shreds of rotten brownish cloth". A brown wool gone to rags, its weave
coarse, its folds darker, stained and worn paler at the hems; the shoes under it dark (the tale is silent on them: the plainest). Her
face and claws an old woman's, sallow, wrinkled and spotted, the long nose and the shrivelled chin; her hair thin and grey (the
frames'; the tale is silent), the scalp showing through it; her eyes small and dark under the brow, with no light in them (her stare is
the game's, and her violet light the death's and her realm's). The knife "gleaming", the haft dark and knotted; the bowl "pale metal
covered with curiously chased designs": fine lines turned about it. No mark of her craft past what she holds (2026-12-04, the author:
"don't invent anything"). The whole page is brought to the frames' own mean (`MATTER`). Nothing keeps its own light.
"""

from __future__ import annotations

import numpy as np

ROBE = np.array([0x4a, 0x38, 0x2a]) / 255  # a brown wool, dull and dark
RAG = np.array([0x6a, 0x56, 0x42]) / 255  # worn paler at the hems
SHOE = np.array([0x1c, 0x17, 0x13]) / 255
SKIN = np.array([0xb8, 0xa4, 0x86]) / 255  # old, sallow
CREASE = np.array([0x80, 0x6c, 0x58]) / 255
SPOT = np.array([0x8e, 0x74, 0x58]) / 255
HAIR = np.array([0x9e, 0x9a, 0x94]) / 255  # thin and grey
EYE = np.array([0x14, 0x10, 0x0e]) / 255
MOUTH = np.array([0x4a, 0x30, 0x2c]) / 255
BLADE = np.array([0xc8, 0xcc, 0xd0]) / 255  # "gleaming"
HAFT = np.array([0x2a, 0x20, 0x18]) / 255
BOWL = np.array([0xcc, 0xc6, 0xb4]) / 255  # "pale metal"
MATTER = np.array([0.124, 0.112, 0.112])  # the painted frames' mean (src/data/reviewedLook.ts REVIEWED_MATTER)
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
    fine = kit.noise(80.0, seed=7, octaves=1)
    low = kit.noise(4.0, seed=3)
    weave = kit.triplanar('Fabric030', 5.0)
    weave = (luma(weave) - luma(weave[surf.mask]).mean()) / (luma(weave[surf.mask]).std() + 1e-6)

    head = is_('head', 'jaw', 'neck')
    hands = is_('handL', 'handR', 'f1L', 'f2L', 'thL', 'f1R', 'f2R', 'thR') | (is_('foreL', 'foreR') & (np.abs(x) > 0.3 * S))  # (the bare wrist below the sleeve)
    feet = is_('footL', 'footR', 'toeL', 'toeR') | (is_('shinL', 'shinR') & (y < 0.2 * S))  # (dark shoes and the shin over them, under the hem)

    # the garments: a brown wool, coarse, darker in the folds and under the arms, stained in blotches, paler where the rags hang
    stain = smooth(0.55, 0.8, kit.noise(9.0, seed=23))
    col = ROBE * (0.88 + 0.08 * np.clip(weave, -2, 2)[..., None] + 0.14 * (low[..., None] - 0.5) - 0.12 * stain[..., None])
    skirt = is_('tailF', 'tailB', 'tailL', 'tailR', 'tailF2', 'tailB2', 'tailL2', 'tailR2')
    hem = smooth(0.3 * S, 0.1 * S, y)
    col = np.where(skirt[..., None], mix(col, RAG * (0.9 + 0.1 * fine[..., None]), 0.6 * hem) * (0.95 - 0.1 * smooth(0.0, -1.0, n[..., 1]))[..., None], col)
    sleeve = is_('foreL', 'foreR') & ~hands
    col = np.where(sleeve[..., None], mix(col, RAG, 0.3 * smooth(0.22 * S, 0.3 * S, np.abs(x))), col)
    col = np.where(feet[..., None], SHOE * (0.9 + 0.3 * smooth(0.3, 0.95, n[..., 1]))[..., None], col)
    col = skin(col, surf, kit, mod, is_, head, hands, fine)
    col = held(col, surf, kit, mod, is_, fine)
    col *= (0.72 + 0.36 * surf.ao + 0.06 * n[..., 1])[..., None]

    used = surf.mask
    mean = luma(col[used]).mean()
    col = col * (luma(MATTER) * EXPOSURE / max(mean, 1e-6))
    return np.clip(col, 0, 1) * surf.mask[..., None], np.zeros(surf.mask.shape)


def skin(col, surf, kit, mod, is_, head, hands, fine):
    """The face and the claws, sallow, creased and spotted; the thin grey hair; the small dark eyes; the mouth."""
    p, n = surf.pos, surf.nrm
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    hd = np.array(mod.J['head'])
    face = head & ((z > hd[2] + 0.01) | is_('jaw') | (is_('neck') & (z > hd[2] - 0.02)))
    hair = is_('head') & ~face & (y > hd[1] - 0.16)
    hair |= is_('head') & (y > hd[1] + 0.07) & (z < hd[2] + 0.05)
    lines = 0.5 + 0.5 * np.sin(y * 520.0 + 4.0 * kit.noise(30.0, seed=41))  # creases across the brow, the cheeks and the throat
    old = mix(SKIN * (0.95 + 0.08 * fine[..., None]), CREASE, 0.15 * kit.noise(16.0, seed=31)[..., None] + 0.55 * smooth(0.45, 1.0, 1 - surf.ao)[..., None])
    old = np.where(((face | hands) & (n[..., 2] > -0.2))[..., None], mix(old, CREASE, 0.45 * smooth(0.75, 1.0, lines)), old)
    spots = kit.noise(40.0, seed=17) > 0.78
    old = np.where(spots[..., None], mix(old, SPOT, 0.5), old)
    knuckle = hands & (kit.noise(55.0, seed=13) > 0.7)
    old = np.where(knuckle[..., None], mix(old, CREASE, 0.35), old)
    col = np.where((face | hands | (head & ~hair))[..., None], old, col)
    grey = mix(HAIR * 0.8, HAIR * 1.1, smooth(0.4, 0.9, kit.noise(90.0, seed=19, octaves=2)))
    grey = mix(grey, SKIN * 0.9, 0.35 * smooth(0.5, 0.8, kit.noise(26.0, seed=29)))  # (thin: the scalp showing through)
    col = np.where(hair[..., None], grey, col)
    for k in ('eyeL', 'eyeR'):
        e = np.array(mod.ANCHORS[k][1])
        d = np.linalg.norm((p - e) * [1.0, 1.4, 1.0], axis=-1)
        col = np.where((face & (d < 0.024))[..., None], mix(col, CREASE * 0.6, smooth(0.024, 0.012, d)), col)
        col = np.where((face & (d < 0.009))[..., None], EYE, col)
    mouth = np.array(mod.ANCHORS['mouth'][1])
    lips = face & (np.abs(y - mouth[1] - 0.01) < 0.004) & (np.abs(x) < 0.02) & (n[..., 2] > 0.4)
    return np.where(lips[..., None], MOUTH, col)


def held(col, surf, kit, mod, is_, fine):
    """The knife's gleaming blade and its dark knotted haft; the pale bowl, fine lines chased about it."""
    p, n = surf.pos, surf.nrm
    knife = is_('knife')
    grip = np.array(mod.KNIFE[0])
    way = np.array(mod.KNIFE[1]) - grip
    t = ((p - grip) @ way) / (way @ way)
    blade = knife & (t > 0.2)
    col = np.where((knife & ~blade)[..., None], HAFT * (0.85 + 0.3 * fine[..., None]), col)
    col = np.where(blade[..., None], BLADE * (0.85 + 0.25 * smooth(0.2, 0.9, np.abs(n[..., 1])))[..., None], col)
    bowl = is_('bowl')
    rim = np.array(mod.BOWL[0])
    depth = np.linalg.norm(p - rim, axis=-1)
    chased = 0.5 + 0.5 * np.sin(depth * 700.0 + 6.0 * kit.noise(60.0, seed=53))
    return np.where(bowl[..., None], BOWL * (0.82 + 0.16 * smooth(0.6, 0.95, chased))[..., None], col)
