"""
The reanimated corpse's page (docs/creature_models/reanimated_corpse.md): the painted frames thrown on from four sides onto the
body as it stands in them (its arms hanging), for where its colours lie (the grey smock and its long stain, the dark trousers, the
pale arms and feet, the dark cropped head); CC0 scans for the cloth's weave and the skin's mottle; and in code what the tale and the
frames name: a drowned workman's grey skin with the blood settled in what hangs lowest, the seam where West sewed the head on, the
smock torn down the front over a stitched cut and soaked from it, West's bandage on the left forearm, grave earth on the hands and
the feet ("spadeless clawing at the earth"), grey dull eyes in dark sockets, a stubbled jaw, hair cropped and thinning.
"""

from __future__ import annotations

import numpy as np

import paint_pose
from keykit import Channels

SKIN = np.array([0x8a, 0x7c, 0x72]) / 255
SKIN_HI = np.array([0xb6, 0xa9, 0x9b]) / 255
LIVID = np.array([0x5c, 0x4c, 0x56]) / 255  # where the blood has settled
CLOTH = np.array([0x85, 0x7e, 0x76]) / 255  # (the painted smock's lit tones: the game's light shades it again, as the painting's own shading did)
CLOTH_HI = np.array([0x9d, 0x96, 0x8d]) / 255
WOOL = np.array([0x37, 0x36, 0x35]) / 255
HAIR = np.array([0x26, 0x21, 0x1d]) / 255
STAIN = np.array([0x58, 0x44, 0x36]) / 255
CAKED = np.array([0x33, 0x1c, 0x14]) / 255
RAW = np.array([0x92, 0x66, 0x5f]) / 255
EARTH = np.array([0x2e, 0x24, 0x19]) / 255
LINEN = np.array([0x8c, 0x84, 0x78]) / 255
THREAD = np.array([0x14, 0x10, 0x0e]) / 255
EYE = np.array([0x8a, 0x8c, 0x88]) / 255  # grey, calm and dull: they keep no light of their own
MATTER = (0.269, 0.242, 0.221)  # the painted frames' mean colour (data/reviewedLook.ts REVIEWED_MATTER: what its realm tone was measured on)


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


def regions(surf, mod, sk, kit):
    """What each texel is: skin, the smock, the trousers, hair, the bandage."""
    p, n = surf.pos, surf.nrm
    bone = np.array(sk.names)[surf.bone]
    is_ = lambda *names: np.isin(bone, names)  # noqa: E731
    ragged = kit.noise(40.0, seed=7, octaves=2) - 0.5
    J = mod.J
    sleeve = np.zeros(surf.mask.shape, bool)
    for s, share in (('L', 0.2), ('R', 0.5)):
        sign = 1 if s == 'L' else -1
        t = along(p, np.array(J['shoulder']) * [sign, 1, 1], np.array(J['elbow']) * [sign, 1, 1])
        sleeve |= is_('arm' + s) & (t < share + 0.12 * ragged * (2.0 if s == 'L' else 1.0))  # (the torn one the more ragged)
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
    fore = (along(p, np.array(J['elbow']), np.array(J['wrist'])))
    bandage = is_('foreL') & (fore > 0.18) & (fore < 0.44)
    skin = surf.mask & ~smock & ~trousers & ~hair & ~bandage
    return dict(skin=skin, smock=smock, trousers=trousers, hair=hair, bandage=bandage, vee=vee, sleeve=sleeve, head=head, is_=is_, bone=bone, fore=fore)


def paint(surf, kit, skin_name, mod, sk):
    p, n = surf.pos, surf.nrm
    r = regions(surf, mod, sk, kit)
    is_ = r['is_']
    low = kit.noise(2.4, seed=3)
    under = smooth(0.2, -0.6, n[..., 1])  # faces turned down

    # 1. the painted frames, thrown onto the body as it stands in them
    rot, pos, _ = mod.solve(sk, Channels(mod.base(sk)))
    lod = surf.lod
    standing = sk.skin(lod['pos'], lod['bi'], lod['bw'], sk.skin_matrices(rot, pos))
    frames = {v: kit.frame(mod.ID, v) for v in ('front', 'back', 'left', 'right')}
    painted, seen = kit.project(frames, points=standing, texels=paint_pose.posed(surf, standing), scale=2.1, crisp=0.15)  # (soft: the cloth's grain is the code's)
    mean = luma(painted[seen > 0.3]).mean()
    strong = np.clip(mean + (luma(painted) - mean) * 1.35, 0.03, 1)
    lift = painted / np.maximum(luma(painted)[..., None], 0.02) * strong[..., None]

    # 2. each thing's own colour, its grain from the scans
    weave = luma(kit.triplanar('Fabric030', 6.0, sharp=8.0))
    weave = (weave - weave[surf.mask].mean()) / (weave[surf.mask].std() + 1e-6)
    damp = luma(kit.triplanar('Concrete032', 0.7))
    damp = (damp - damp[surf.mask].min()) / (np.ptp(damp[surf.mask]) + 1e-6)
    col = np.zeros(p.shape)
    skin_col = mix(SKIN * (0.85 + 0.3 * low[..., None]), SKIN_HI, 0.35 * smooth(0.3, 0.9, n[..., 1]))
    skin_col = mix(skin_col, LIVID, 0.32 * under * (0.6 + 0.6 * damp))  # the blood settled in what hangs lowest
    col = np.where(r['skin'][..., None], skin_col, col)
    cloth = mix(CLOTH * (0.92 + 0.16 * damp[..., None]), CLOTH_HI, 0.25 * smooth(0.2, 0.9, n[..., 1]))
    col = np.where(r['smock'][..., None], cloth * (1 + 0.1 * np.clip(weave, -2, 2))[..., None], col)
    wool = WOOL * (0.8 + 0.4 * low[..., None]) * (1 + 0.12 * np.clip(weave, -2, 2))[..., None]
    col = np.where(r['trousers'][..., None], wool, col)
    col = np.where(r['hair'][..., None], HAIR * (0.8 + 0.5 * kit.noise(60.0, seed=11, octaves=1))[..., None], col)
    col = np.where(r['bandage'][..., None], LINEN * (0.85 + 0.2 * np.clip(weave, -2, 2))[..., None], col)
    col = mix(col, lift, 0.5 * smooth(0.05, 0.45, seen) * ~r['bandage'])  # where its colours lie, as painted; its grain kept beneath
    col *= (0.76 + 0.34 * surf.ao + 0.08 * n[..., 1])[..., None]  # shade in the folds, as a texture of its time carries

    import reanimated_corpse_marks as marks
    col = marks.mark(col, surf, kit, mod, sk, r)

    body = surf.mask & ~marks.SPECIAL(r, surf, mod)
    have = col[body].mean(0)
    matter = np.array(MATTER)
    gain = matter / np.maximum(have, 1e-3) * 1.3  # (well over the picture's mean: its ink outline is no part of a body, and the game's light shades it again, where a sprite keeps its painted light; lit, it reads about as bright as its sprite)
    col = np.where(body[..., None], col * gain, col)
    return np.clip(col, 0, 1) * surf.mask[..., None], np.zeros(surf.mask.shape)
