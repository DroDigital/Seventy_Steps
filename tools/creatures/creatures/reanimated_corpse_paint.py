"""
The reanimated corpse's page (docs/creature_models/reanimated_corpse.md): the body is Halsey's, brought back when "it wasn't quite
fresh enough" ("Herbert West—Reanimator", II), and the tale says what it is to look at: "it was white" (half seen in the dark), "the
nauseous eyes", its face fouled until "the monster's face was cleaned", the walls of a padded cell it beat its head against for
sixteen years, the bullet that stopped it and the wound they dressed. So its skin is a dead white, in code; what it wears is the
painted frames' (the tale says nothing of it): a grey smock with short sleeves, its front soaked from the breastbone to the belly,
and dark baggy trousers; their colours are the frames' measured tones, their weave and damp the CC0 scans'. The frames are not
thrown on: they paint an upright, grey-skinned man, and this body is neither. Its marks are in reanimated_corpse_marks.py.
"""

from __future__ import annotations

import numpy as np

SKIN = np.array([0xb0, 0xac, 0xa4]) / 255  # dead white, a little warm: "it was white" (as pale as the frames' palest skin: the game's light lifts it)
SKIN_HI = np.array([0xc2, 0xbe, 0xb5]) / 255
GREY = np.array([0x7e, 0x7b, 0x76]) / 255  # where a dead white body's hollows lie, cold
CLOTH = np.array([0x85, 0x7e, 0x76]) / 255  # (the painted smock's lit tones)
CLOTH_HI = np.array([0x9d, 0x96, 0x8d]) / 255
WOOL = np.array([0x37, 0x36, 0x35]) / 255  # (the painted trousers')
HAIR = np.array([0x26, 0x21, 0x1d]) / 255  # (the painted hair's)
STAIN = np.array([0x5e, 0x34, 0x28]) / 255  # its victims' blood, dried brown on the cloth
BLOOD = np.array([0x4a, 0x1c, 0x16]) / 255  # dried on the skin, nearly black at its thickest
FRESH = np.array([0x74, 0x22, 0x1a]) / 255
BRUISE = np.array([0x6c, 0x4c, 0x56]) / 255
EARTH = np.array([0x2e, 0x24, 0x19]) / 255
LINEN = np.array([0xb0, 0xa8, 0x98]) / 255  # the dressing on its wound, gone grey
THREAD = np.array([0x14, 0x10, 0x0e]) / 255
EYE = np.array([0xd8, 0xcf, 0xa2]) / 255  # the whites of "the nauseous eyes", yellowed
IRIS = np.array([0x2e, 0x24, 0x1e]) / 255
TEETH = np.array([0xb8, 0xab, 0x86]) / 255
# the whole page brought down to its exposure in the game: at these colours as they stand it read 1.66 times its painted frames' mean
# (#453e38, what its realm tone is measured on) and burnt out, mint green under the moon and white under the lantern; at this share it
# is 1.05 of it, the white skin still the palest of it
LEVEL = 0.63


def luma(c):
    return c @ np.array([0.2126, 0.7152, 0.0722])


def mix(a, b, t):
    t = np.clip(t, 0, 1)
    return a + (b - a) * (t[..., None] if np.ndim(t) == 2 else t)


def smooth(lo, hi, x):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def along(p, a, b):
    """How far along a bone from joint a (0) to joint b (1) each texel lies."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    return ((p - a) @ (b - a)) / ((b - a) @ (b - a))


def arm_share(p, J, s):
    sign = 1 if s == 'L' else -1
    return along(p, np.array(J['shoulder']) * [sign, 1, 1], np.array(J['elbow']) * [sign, 1, 1])


def regions(surf, mod, sk, kit):
    """What each texel is: skin, the smock, the trousers, hair, the dressing."""
    p, n = surf.pos, surf.nrm
    bone = np.array(sk.names)[surf.bone]
    is_ = lambda *names: np.isin(bone, names)  # noqa: E731
    ragged = kit.noise(40.0, seed=7, octaves=2) - 0.5
    J = mod.J
    sleeve = np.zeros(surf.mask.shape, bool)
    for s, share in (('L', 0.2), ('R', 0.5)):
        sleeve |= is_('arm' + s) & (arm_share(p, J, s) < share + 0.12 * ragged * (2.0 if s == 'L' else 1.0))  # (the torn one the more ragged)
    trousers = np.zeros(surf.mask.shape, bool)
    for s, cuff in (('L', 0.24), ('R', 0.115)):
        trousers |= is_('thigh' + s) | (is_('shin' + s) & (p[..., 1] > cuff + 0.02 * ragged))
    trousers |= is_('hips') & (p[..., 1] < 0.9 + 0.02 * ragged)
    smock = (is_('chest', 'spine', 'clavL', 'clavR', 'tailF', 'tailB', 'hips') & ~trousers) | sleeve
    vee = is_('chest', 'clavL', 'clavR') & (n[..., 2] > 0.2) & (p[..., 1] > 1.37) & (np.abs(p[..., 0] + 0.01) < 0.055 - 0.6 * (1.44 - p[..., 1]))
    smock &= ~vee
    head = is_('head')
    hair = head & (p[..., 1] > 1.6) & (n[..., 2] < 0.3)  # (its sides and its back: the top it has all but lost, as painted)
    hair &= ~((np.abs(p[..., 0]) > 0.07) & (p[..., 1] < 1.66) & (p[..., 2] > -0.02))  # (not the ears and the temples)
    upper = arm_share(p, J, 'L')
    dressing = is_('armL') & (upper > 0.3) & (upper < 0.55) & ~sleeve  # the wound they dressed, on the arm its torn sleeve bares
    skin = surf.mask & ~smock & ~trousers & ~hair & ~dressing
    return dict(skin=skin, smock=smock, trousers=trousers, hair=hair, dressing=dressing, vee=vee, sleeve=sleeve, head=head, is_=is_, bone=bone,
                upper=upper)


def paint(surf, kit, skin_name, mod, sk):
    p, n = surf.pos, surf.nrm
    r = regions(surf, mod, sk, kit)
    low = kit.noise(2.4, seed=3)
    weave = luma(kit.triplanar('Fabric030', 6.0, sharp=8.0))
    weave = (weave - weave[surf.mask].mean()) / (weave[surf.mask].std() + 1e-6)
    damp = luma(kit.triplanar('Concrete032', 0.7))
    damp = (damp - damp[surf.mask].min()) / (np.ptp(damp[surf.mask]) + 1e-6)
    col = np.zeros(p.shape)
    skin = mix(SKIN * (0.95 + 0.08 * low[..., None]), SKIN_HI, 0.4 * smooth(0.3, 0.9, n[..., 1]))
    skin = mix(skin, GREY, 0.3 * smooth(0.0, -0.7, n[..., 1]) + 0.12 * damp)  # its hollows and what faces down cold grey, never pink
    col = np.where(r['skin'][..., None], skin, col)
    cloth = mix(CLOTH * (0.92 + 0.16 * damp[..., None]), CLOTH_HI, 0.25 * smooth(0.2, 0.9, n[..., 1]))
    col = np.where(r['smock'][..., None], cloth * (1 + 0.1 * np.clip(weave, -2, 2))[..., None], col)
    wool = WOOL * (0.8 + 0.4 * low[..., None]) * (1 + 0.12 * np.clip(weave, -2, 2))[..., None]
    col = np.where(r['trousers'][..., None], wool, col)
    col = np.where(r['hair'][..., None], HAIR * (0.8 + 0.5 * kit.noise(60.0, seed=11, octaves=1))[..., None], col)
    col = np.where(r['dressing'][..., None], LINEN * (0.85 + 0.2 * np.clip(weave, -2, 2))[..., None], col)
    col *= (0.74 + 0.34 * surf.ao + 0.06 * n[..., 1])[..., None]  # shade in the folds, as a texture of its time carries

    import reanimated_corpse_marks as marks
    col = marks.mark(col, surf, kit, mod, sk, r)
    return np.clip(col * LEVEL, 0, 1) * surf.mask[..., None], np.zeros(surf.mask.shape)
