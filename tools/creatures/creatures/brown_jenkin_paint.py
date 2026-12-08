"""
Brown Jenkin's page (docs/creature_models/brown_jenkin.md): what the tale gives ("The Dreams in the Witch House"), "it had long hair",
"the long, brownish hairs"; "its sharp-toothed, bearded face was evilly human while its paws were like tiny human hands"; "its
yellowish-white fangs". A long brown coat, darker down the spine, greyer under the belly, the hair lying back in long streaks and
matted in clumps; the beard the coat's brown; the face and the four tiny hands bare, a man's skin gone grey and dull with dirt, the
fingers' joints creased; the naked tail a rat's dull flesh ringed with scales; the fangs yellowish-white; the eyes dark, lit of nothing
(its violet glow in the tale is Keziah's witch-light, not its own). The coat is brought to the painted frames' mean (`MATTER`).
"""

from __future__ import annotations

import numpy as np

COAT = np.array([0x5a, 0x40, 0x2c]) / 255  # "brownish"
BACK = np.array([0x30, 0x22, 0x18]) / 255
BELLY = np.array([0x74, 0x64, 0x54]) / 255
FACE = np.array([0x9a, 0x84, 0x78]) / 255  # a man's skin, grey and dull
CREASE = np.array([0x5e, 0x4a, 0x42]) / 255
TAIL = np.array([0x6a, 0x4f, 0x4a]) / 255  # the naked tail: dull flesh, a rat's own
GRIME = np.array([0x22, 0x1c, 0x14]) / 255
FANG = np.array([0xd8, 0xcc, 0x98]) / 255  # "yellowish-white"
EYE = np.array([0x0a, 0x06, 0x06]) / 255
MATTER = (0.244, 0.14, 0.098)  # the painted frames' mean colour (data/reviewedLook.ts REVIEWED_MATTER)


def mix(a, b, t):
    t = np.clip(t, 0, 1)
    return a + (b - a) * (t[..., None] if np.ndim(t) == 2 else t)


def smooth(lo, hi, x):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def paint(surf, kit, skin, mod, sk):
    p, n = surf.pos, surf.nrm
    bone = np.array(sk.names)[surf.bone]
    is_ = lambda *names: np.isin(bone, names)  # noqa: E731
    S = mod.S

    # the coat: long brown hair, the spine darker, the belly greyer, lying back in long streaks, matted in clumps
    up = n[..., 1]
    low = kit.noise(40.0, seed=3)
    streak = kit.noise(110.0, seed=5, octaves=2)
    col = mix(COAT * (0.75 + 0.5 * low[..., None]), BELLY, smooth(0.1, -0.6, up))
    spine = smooth(0.02, 0.0, np.abs(p[..., 0])) * smooth(0.3, 0.8, up)
    col = mix(col, BACK, 0.6 * spine)
    col *= (0.74 + 0.5 * streak)[..., None]
    clump, cid = kit.cells(80.0, seed=11)
    col = np.where((clump > 0.42)[..., None], col * 0.7, col)
    col = mix(col, GRIME, 0.5 * smooth(0.05, 0.015, p[..., 1]))
    col *= (0.7 + 0.4 * surf.ao + 0.08 * up)[..., None]

    # the face, bare under the brow, the beard below it; the four tiny hands bare
    head = is_('head')
    face = head & (p[..., 2] > 0.196 * S) & (p[..., 1] > 0.066 * S) & (p[..., 1] < 0.1 * S) & (n[..., 2] > 0.1)
    hands = is_('pawL', 'pawR') | (is_('footL', 'footR') & (p[..., 1] < 0.012 * S))
    bare = FACE * (0.85 + 0.25 * low[..., None])
    folds = (np.sin(p[..., 1] * 1400.0) > 0.6) & (n[..., 2] > 0.3)
    bare = np.where(folds[..., None], mix(bare, CREASE, 0.5), bare)
    col = np.where(face[..., None], mix(bare, col, smooth(0.0, 0.006, np.abs(p[..., 0]) - 0.017 * S)), col)
    knuck = np.sin(np.linalg.norm(p[..., [0, 2]], axis=-1) * 1800.0) > 0.7
    col = np.where(hands[..., None], mix(bare * 0.9, GRIME, 0.25 + 0.25 * knuck), col)

    # the naked tail, ringed with scales, darker to its tip
    tail = is_('tail1', 'tail2', 'tail3', 'tail4', 'tail5')
    along = np.clip((-p[..., 2] - 0.15 * S) / (0.25 * S), 0, 1)
    rings = 0.8 + 0.2 * np.sign(np.sin(p[..., 2] * 520.0))
    col = np.where(tail[..., None], TAIL * (0.95 - 0.45 * along)[..., None] * rings[..., None] * (0.85 + 0.3 * low[..., None]), col)
    ear = is_('earL', 'earR')
    col = np.where(ear[..., None], TAIL * 0.5, col)

    # the fangs: the four spikes (their own points), the mouth dark between them
    mouth = np.array(mod.ANCHORS['mouth'][1])
    dark = (head | is_('jaw')) & (np.linalg.norm((p - mouth) * [0.7, 2.0, 1.0], axis=-1) < 0.006) & (n[..., 2] > 0.3)
    col = np.where(dark[..., None], GRIME * 0.6, col)
    coat = surf.mask & ~tail & ~ear & ~hands & ~face
    have = col[coat].mean(0)
    gain = np.array(MATTER) / np.maximum(have, 1e-3)
    col = np.where(coat[..., None], col * gain, col)
    for name in ('eyeL', 'eyeR'):
        e = np.array(mod.ANCHORS[name][1])
        r = np.linalg.norm(p - e, axis=-1)
        col = np.where((r < 0.0042)[..., None], mix(EYE, col, smooth(0.003, 0.0042, r)), col)
    tip = is_('head', 'jaw') & (np.linalg.norm((p - mouth) * [1.0, 0.6, 1.0], axis=-1) < 0.016) & (np.abs(p[..., 0]) > 0.005) & (np.abs(p[..., 0]) < 0.0095) \
        & (p[..., 2] > 0.2 * S)
    col = np.where(tip[..., None], FANG, col)
    return np.clip(col, 0, 1) * surf.mask[..., None], np.zeros(surf.mask.shape)
