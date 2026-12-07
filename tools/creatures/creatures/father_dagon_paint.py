"""
Father Dagon's page (docs/creature_models/father_dagon.md): the carvings' features ("Dagon": "webbed hands and feet, shockingly wide
and flabby lips, glassy, bulging eyes") on a body of "gigantic scaly arms", in the game's own colours for him (his painted frames:
olive, paler and yellower down his front, blotched darker and with the frames' dull purple). The skin is scales all over: small and
close on the face, the hands and the webs, broad on the trunk, the arms and the thighs, each a little domed (lit at its middle, dark
in the seam). The webs are thinner and paler than the fingers. The lips a pale wet grey-pink, wide; the mouth's line dark. The eyes
glassy: pale, a dark round pupil, a wet light on each, no lids. The page is brought to the frames' own mean (`MATTER`, what his realm
tone is measured on). Nothing keeps its own light. Every length here is his (the noise's frequencies are a man's divided by `S`).
"""

from __future__ import annotations

import numpy as np

OLIVE = np.array([0x6c, 0x78, 0x4c]) / 255  # the frames' olive
DEEP = np.array([0x48, 0x50, 0x34]) / 255  # its darker green, down the back and in the seams
BELLY = np.array([0xa4, 0xa2, 0x70]) / 255  # paler and yellower down his front
BLOTCH = np.array([0x5c, 0x52, 0x5e]) / 255  # the frames' dull purple blotches
WEB = np.array([0x8e, 0x92, 0x6a]) / 255  # the webs: thin, pale
LIP = np.array([0xa8, 0x8e, 0x86]) / 255  # the wide flabby lips: a pale wet grey-pink
GAPE = np.array([0x1a, 0x16, 0x18]) / 255
GLASS = np.array([0x8e, 0x94, 0x7c]) / 255  # "glassy, bulging eyes"
PUPIL = np.array([0x0c, 0x0e, 0x0c]) / 255
MATTER = np.array([0.413, 0.422, 0.338])  # the painted frames' mean (src/data/reviewedLook.ts REVIEWED_MATTER)
EXPOSURE = 1.0


def luma(c):
    return c @ np.array([0.2126, 0.7152, 0.0722])


def mix(a, b, t):
    t = np.clip(t, 0, 1)
    return a + (b - a) * (t[..., None] if np.ndim(t) == 2 else t)


def smooth(lo, hi, x):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def scales(kit, per_metre, seed):
    """Scales `per_metre` to his metre: each one's dome (1 at its middle, 0 in the seam) and its own number."""
    far, own = kit.cells(per_metre, seed=seed)
    return 1.0 - smooth(0.25, 0.62, far), own


def paint(surf, kit, skin_name, mod, sk):
    p, n = surf.pos, surf.nrm
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    S = mod.S
    bone = np.array(sk.names)[surf.bone]
    is_ = lambda *names: np.isin(bone, names)  # noqa: E731
    head = is_('head', 'jaw', 'neck')
    hands = is_('handL', 'handR', 'f1L', 'f2L', 'thL', 'f1R', 'f2R', 'thR')
    feet = is_('footL', 'footR', 'toeL', 'toeR')
    small = head | hands | feet

    low = kit.noise(3.0 / S, seed=3)
    blot = kit.noise(7.0 / S, seed=23, octaves=3)
    fine = kit.noise(70.0 / S, seed=7, octaves=1)
    big, big_own = scales(kit, 44.0 / S, 11)  # broad scales: some 14 cm on him
    lit, lit_own = scales(kit, 95.0 / S, 41)  # small and close
    dome = np.where(small, lit, big)
    own = np.where(small, lit_own, big_own)

    front = smooth(-0.1, 0.7, n[..., 2]) * smooth(0.0, 0.5, 1.0 - np.abs(n[..., 0]))  # what faces forward
    trunk = is_('hips', 'spine', 'chest', 'neck', 'jaw')
    skin = mix(OLIVE, DEEP, 0.6 * smooth(0.1, -0.6, n[..., 2]) + 0.25 * (1 - low))  # darker down the back
    skin = mix(skin, BELLY, (0.8 * front * trunk + 0.3 * front * ~trunk) * (0.7 + 0.3 * low))
    skin = mix(skin, BLOTCH, 0.5 * smooth(0.5, 0.74, blot) * (1 - 0.5 * front * trunk))  # the blotches, soft-edged
    skin = skin * (0.92 + 0.16 * (own[..., None] - 0.5))  # no two scales the same
    skin = skin * (0.8 + 0.22 * dome)[..., None]  # each domed: its seam dark
    skin = skin * (0.95 + 0.1 * fine)[..., None]

    # the webs, between the fingers and the toes: thin (flat things, facing up or down between the digits), paler, ribbed along the digits
    wd = np.array(mod.ANCHORS['webL'][1])
    span = np.abs(np.abs(x) - wd[0]) / S
    thin = hands & (np.abs(n[..., 1]) + np.abs(n[..., 2]) > 0.9) & (kit.noise(40.0 / S, seed=77) > 0.35)
    toes = is_('toeL', 'toeR') & (np.abs(n[..., 1]) > 0.75)
    rib = 0.5 + 0.5 * np.sin((x + z * 0.4) * 2 * np.pi / (0.016 * S))
    webbed = (thin | toes) & (span < 0.2)
    skin = np.where(webbed[..., None], mix(skin, WEB * (0.84 + 0.2 * rib)[..., None], 0.6), skin)

    col = lips(skin, surf, mod, is_, fine)
    col = eyes(col, surf, mod, is_)
    col *= (0.7 + 0.38 * surf.ao + 0.07 * n[..., 1])[..., None]

    used = surf.mask
    col = col * (luma(MATTER) * EXPOSURE / max(luma(col[used]).mean(), 1e-6))
    return np.clip(col, 0, 1) * surf.mask[..., None], np.zeros(surf.mask.shape)


def lips(col, surf, mod, is_, fine):
    """The wide flabby lips, pale and wet, and the dark line between them."""
    p, n = surf.pos, surf.nrm
    S = mod.S
    m = np.array(mod.ANCHORS['mouth'][1])
    dy, dz = (p[..., 1] - m[1]) / S, (p[..., 2] - m[2]) / S
    wide = np.abs(p[..., 0]) / S
    at = is_('head', 'jaw') & (wide < 0.082) & (np.abs(dy) < 0.021 - 0.008 * smooth(0.04, 0.082, wide)) & (dz > -0.075 - 0.2 * wide) & (n[..., 2] > -0.2)
    col = np.where(at[..., None], mix(col, LIP * (0.88 + 0.2 * fine)[..., None], 0.85), col)
    line = at & (np.abs(dy + 0.001) < 0.0035)
    return np.where(line[..., None], GAPE, col)


def eyes(col, surf, mod, is_):
    """The glassy, bulging eyes: lidless balls, pale all over, a dark round pupil, a wet light."""
    p = surf.pos
    S = mod.S
    r = mod._EYE_R / S
    for k, side in (('eyeL', 1.0), ('eyeR', -1.0)):
        e = mod._EYE_C * [side, 1.0, 1.0]
        d = np.linalg.norm(p - e, axis=-1) / S
        ball = is_('head') & (d < r * 1.04)
        col = np.where((is_('head') & ~ball & (d < r * 1.3))[..., None], col * 0.6, col)  # the socket's rim
        col = np.where(ball[..., None], GLASS * (0.8 + 0.2 * smooth(-0.4, 0.8, surf.nrm[..., 1]))[..., None], col)
        look = np.array([side * 0.22, -0.06, 0.97])  # each looks ahead and a little outward
        to = (p - e) / np.maximum(np.linalg.norm(p - e, axis=-1, keepdims=True), 1e-9)
        col = np.where((ball & (to @ look > 0.74))[..., None], PUPIL, col)
        col = np.where((ball & (to @ (np.array([side * 0.1, 0.5, 0.86])) > 0.99))[..., None], np.ones(3) * 0.8, col)
    return col
