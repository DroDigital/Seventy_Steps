"""
A rat's hide (the swarm's sheet, docs/creature_models/rat_swarm.md): painted in code, not thrown from the painted frames, which draw
a heap of rats and no one rat that could be laid on this body. What the tale gives, "lean, filthy, ravenous": a coarse black-brown
coat, darker down the spine and greyer under the belly, matted in clumps and grimed with what it has been through, bare in a few
mangy patches and scarred; the naked parts dull flesh, darkened with dirt (the tail ringed with its scales, the ears, the feet, the nose);
yellow chisel teeth; black bead eyes that keep a red glint, as the frames paint them.
"""

from __future__ import annotations

import numpy as np

COAT = np.array([0x2a, 0x22, 0x20]) / 255
BACK = np.array([0x12, 0x0f, 0x0e]) / 255
BELLY = np.array([0x4e, 0x46, 0x40]) / 255
SKIN = np.array([0x6a, 0x4f, 0x4a]) / 255  # the naked parts: dull flesh, a rat's own
GRIME = np.array([0x1e, 0x1a, 0x12]) / 255
MANGE = np.array([0x5c, 0x46, 0x40]) / 255
SCAR = np.array([0x7a, 0x60, 0x58]) / 255
TOOTH = np.array([0xc8, 0xa4, 0x52]) / 255
EYE = np.array([0x0a, 0x06, 0x06]) / 255
SHEEN = np.array([0x5a, 0x58, 0x5e]) / 255  # the guard hairs' grey tips along the back, which the frames paint as the coat's light
GLINT = np.array([0xe0, 0x3a, 0x1c]) / 255
MATTER = (0.144, 0.114, 0.12)  # the painted frames' mean colour (data/reviewedLook.ts REVIEWED_MATTER: what its realm tone was measured on)


def luma(c):
    return c @ np.array([0.2126, 0.7152, 0.0722])


def mix(a, b, t):
    t = np.clip(t, 0, 1)
    return a + (b - a) * (t[..., None] if np.ndim(t) == 2 else t)


def smooth(lo, hi, x):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def paint(surf, kit, skin, mod, sk):
    p, n = surf.pos, surf.nrm
    bone = np.array(sk.names)[surf.bone]
    is_ = lambda *names: np.isin(bone, names)

    # 1. the coat: black-brown, the spine darkest, the belly greyer, the hair lying back in coarse streaks
    up = n[..., 1]
    low = kit.noise(40.0, seed=3)
    streak = kit.noise(140.0, seed=5, octaves=2)
    col = mix(COAT * (0.75 + 0.5 * low[..., None]), BELLY, smooth(0.1, -0.6, up))
    spine = smooth(0.016, 0.0, np.abs(p[..., 0])) * smooth(0.3, 0.8, up)
    col = mix(col, BACK, 0.7 * spine)
    sheen = smooth(0.35, 0.85, up) * smooth(0.45, 0.8, streak) * (1 - 0.6 * spine)  # the grey-tipped hairs lie in streaks over the back and shoulders
    col = mix(col, SHEEN, 0.75 * sheen)
    col *= (0.82 + 0.36 * streak)[..., None]
    col *= (0.7 + 0.4 * surf.ao + 0.08 * up)[..., None]

    # 2. filth: the coat matted in clumps, grimed low on the flanks and legs where it has dragged through what it lives in
    clump, cid = kit.cells(90.0, seed=11)
    col = np.where((clump > 0.42)[..., None], col * 0.68, col)
    damp = luma(kit.triplanar('Concrete032', 6.0))
    damp = (damp - damp[surf.mask].mean()) / (damp[surf.mask].std() + 1e-6)
    lowdown = smooth(0.06, 0.02, p[..., 1])
    col = mix(col, GRIME * (0.8 + 0.2 * np.clip(damp, -2, 2))[..., None], 0.55 * lowdown)
    col *= (1.0 + 0.08 * np.clip(damp, -2, 2))[..., None]

    # 3. lean and fought: mangy bare patches on the haunch and the neck, a pale scar or two across the back
    body = is_('hips', 'spine', 'chest', 'neck')
    patch, pid = kit.cells(30.0, seed=21)
    mange = body & (pid > 0.78) & (patch < 0.22 + 0.1 * pid)
    col = np.where(mange[..., None], mix(col, MANGE * (0.8 + 0.4 * low[..., None]), 0.7 * smooth(0.32, 0.12, patch)), col)
    scar = body & (np.abs(np.sin(p[..., 2] * 90.0 + p[..., 0] * 160.0)) < 0.05) & (kit.noise(25.0, seed=23) > 0.68) & (up > 0.2)
    col = np.where(scar[..., None], SCAR, col)

    # 4. the naked parts: the tail ringed with scales and darker to its tip, the ears, the feet, the nose
    tail = is_('tail1', 'tail2', 'tail3', 'tail4', 'tail5')
    along = np.clip((-p[..., 2] - 0.14) / 0.31, 0, 1)
    rings = 0.8 + 0.2 * np.sign(np.sin(p[..., 2] * 520.0))
    flesh = SKIN * (0.95 - 0.45 * along)[..., None] * rings[..., None] * (0.85 + 0.3 * low[..., None])
    col = np.where(tail[..., None], mix(flesh, col, smooth(-0.155, -0.14, p[..., 2])), col)  # the coat runs a little way onto the tail's root
    ear = is_('earL', 'earR')
    col = np.where(ear[..., None], SKIN * (0.42 + 0.2 * smooth(-0.2, 0.6, n[..., 2]))[..., None], col)
    feet = is_('pawL', 'pawR', 'footL', 'footR')
    col = np.where(feet[..., None], mix(SKIN * 0.85, GRIME, 0.35 + 0.3 * smooth(0.012, 0.0, p[..., 1])), col)
    toes = feet & (np.sin(np.abs(p[..., 0]) * 900.0) > 0.4) & (n[..., 1] > 0.3)
    col = np.where(toes[..., None], col * 0.7, col)
    nose_tip = np.array(mod.ANCHORS['muzzle'][1])
    nose = np.linalg.norm(p - nose_tip, axis=-1)
    col = np.where((nose < 0.009)[..., None], mix(SKIN * 0.8, col, smooth(0.006, 0.009, nose)), col)
    whisker = is_('head') & (p[..., 2] > 0.215) & (np.abs(p[..., 0]) > 0.006) & (np.sin(p[..., 1] * 900.0) > 0.7)
    col = np.where(whisker[..., None], col * 0.6, col)

    # 5. the teeth: two yellow chisels under the nose, two more in the jaw
    mouth = np.array(mod.ANCHORS['mouth'][1])
    t_up = (np.abs(p[..., 0]) < 0.0035) & (n[..., 2] > 0.2)  # (only where the face looks forward: under the nose, not over the snout's tip)
    upper = is_('head') & t_up & (p[..., 2] > 0.240) & (p[..., 1] < 0.055) & (p[..., 1] > 0.049)
    lower = is_('jaw') & t_up & (np.linalg.norm(p - (mouth + [0, 0, 0.006]), axis=-1) < 0.008)
    col = np.where((upper | lower)[..., None], TOOTH, col)

    flesh_mask = surf.mask & ~tail & ~ear & ~feet & ~upper & ~lower
    matter = np.array(MATTER)
    have = col[flesh_mask].mean(0)
    gain = matter / np.maximum(have, 1e-3)
    col = np.where(flesh_mask[..., None], col * gain, col)

    # 6. the eyes: black beads, a red glint that keeps its light
    glow = np.zeros(surf.mask.shape)
    for name in ('eyeL', 'eyeR'):
        e = np.array(mod.ANCHORS[name][1])
        r = np.linalg.norm(p - e, axis=-1)
        col = np.where((r < 0.0085)[..., None], mix(EYE, col, smooth(0.006, 0.0085, r)), col)
        glint = (r < 0.0058) | (r <= r[surf.mask].min() + 1e-9)  # (larger than a rat's own, as the frames paint it: a glint read at 10 m)
        col = np.where(glint[..., None], GLINT, col)
        glow = np.where(glint, 0.9, glow)
    return np.clip(col, 0, 1) * surf.mask[..., None], glow * surf.mask
