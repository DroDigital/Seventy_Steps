"""
The ghoul's hide (docs/CREATURE_MODELS.md, "The ghoul"): the painted frames thrown on from the front, back and sides for where
its colours lie (the pale belly, the dark back, the rags across the chest), CC0 scans for the hide's cracks, damp and mould, and
in code what the tale names: the mould-caked body's pocks and sores, the scaly claws, the half hooves, the flat wet nose and
drooling lips, the bloodshot eyes; and the eldritch form's third eye, void green in the brow.
"""

from __future__ import annotations

import numpy as np

HIDE = np.array([0x5c, 0x54, 0x34]) / 255
PALE = np.array([0x90, 0x83, 0x5c]) / 255
DARK = np.array([0x1a, 0x1a, 0x0e]) / 255
MOULD = np.array([0x6c, 0x74, 0x3a]) / 255
RUST = np.array([0x6b, 0x3a, 0x1e]) / 255
HORN = np.array([0xb4, 0xa8, 0x82]) / 255
GUM = np.array([0x3c, 0x15, 0x12]) / 255
EYE = np.array([0xed, 0xe6, 0xcc]) / 255
BLOOD = np.array([0x7a, 0x22, 0x16]) / 255
VOID_GREEN = np.array([0x2b, 0xff, 0xa0]) / 255
MATTER = (0.244, 0.22, 0.133)  # the painted frames' mean colour (data/reviewedLook.ts REVIEWED_MATTER: what its realm tone was measured on)


def luma(c):
    return c @ np.array([0.2126, 0.7152, 0.0722])


def mix(a, b, t):
    """From colour a to colour b by t: a number, or a share for each texel."""
    t = np.clip(t, 0, 1)
    return a + (b - a) * (t[..., None] if np.ndim(t) == 2 else t)


def smooth(lo, hi, x):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def paint(surf, kit, skin, mod, sk):
    key = 'ghoul' if skin == 'base' else 'ghoul#eldritch'
    p, n = surf.pos, surf.nrm
    bone = np.array(sk.names)[surf.bone]
    is_ = lambda *names: np.isin(bone, names)

    # 1. the painted frames: where its colours lie
    frames = {'front': kit.frame('ghoul', 'front'), 'back': kit.frame('ghoul', 'back'), 'left': kit.frame('ghoul', 'left'), 'right': kit.frame('ghoul', 'right')}
    painted, seen = kit.project(frames)
    mean = luma(painted[seen > 0.3]).mean()
    strong = np.clip(mean + (luma(painted) - mean) * 1.5, 0.03, 1)  # the painter's light and dark, harder: they are the body's sinew and shadow now
    lift = painted / np.maximum(luma(painted)[..., None], 0.02) * strong[..., None]
    low = kit.noise(2.2, seed=3)
    under = smooth(0.25, -0.5, n[..., 1])  # faces turned down: the belly, the insides of the limbs, paler as painted
    base = mix(HIDE * (0.6 + 0.8 * low[..., None]), PALE * 0.95, 0.45 * under)
    col = mix(base, lift, smooth(0.05, 0.45, seen) * 0.9)
    col *= (0.74 + 0.36 * surf.ao + 0.1 * n[..., 1])[..., None]  # painted shade in the folds and under the body, as a texture of its time carries
    import os
    if os.environ.get('PAINT_DEBUG') == 'proj':
        return np.clip(mix(np.array([1.0, 0, 1.0]) + 0 * col, painted, smooth(0.05, 0.45, seen)), 0, 1) * surf.mask[..., None], np.zeros(surf.mask.shape)

    # 2. the scans: a dry hide's cracks, a damp mottle, mould where it lies
    crack = luma(kit.triplanar('Bark008', 0.85))
    crack = (crack - crack[surf.mask].mean()) / (crack[surf.mask].std() + 1e-6)
    upward = smooth(-0.2, 0.7, n[..., 1])
    col *= (1.0 + (0.1 + 0.12 * upward) * np.clip(crack, -2.5, 2.0))[..., None]
    damp = luma(kit.triplanar('Concrete032', 0.6))
    col *= (0.86 + 0.28 * (damp - damp[surf.mask].min()) / (np.ptp(damp[surf.mask]) + 1e-6))[..., None]
    rock = kit.triplanar('Rock036', 0.55)
    green = np.clip((rock[..., 1] - 0.5 * (rock[..., 0] + rock[..., 2])) * 9.0, 0, 1)
    caked = green * smooth(0.25, 0.8, 0.55 * upward + 0.45 * kit.noise(1.3, seed=9)) * ~is_('ragA', 'ragA2', 'ragB', 'ragB2')
    col = mix(col, MOULD * (0.75 + 0.5 * luma(rock)[..., None]), 0.3 * caked)

    # 3. the mould-caked body: dark pocks with a pale rim, thick on the back and the arms, none alike on its two sides
    d, ident = kit.cells(5.5, seed=5)
    where = smooth(0.3, 0.9, 0.5 * upward + 0.5 * kit.noise(0.9, seed=21)) + 0.5 * is_('armL', 'armR', 'foreL', 'foreR', 'clavL', 'clavR')
    r = 0.13 + 0.2 * ident
    has = ident < 0.5 * np.clip(where, 0, 1) + 0.1
    col = np.where((has & (d < r + 0.12))[..., None], mix(col, PALE * 1.05, 0.5 * smooth(r + 0.12, r, d)), col)
    col = np.where((has & (d < r))[..., None], mix(col, col * 0.3 + DARK * 0.2, smooth(r, r * 0.6, d)), col)
    patch, pid = kit.cells(2.6, seed=13)  # pale patches where the mould has dried, a hand across
    dry = (pid > 0.7) & (patch < 0.3 + 0.12 * pid)
    col = np.where(dry[..., None], mix(col, PALE * 1.1, 0.42 * smooth(0.42, 0.2, patch)), col)
    sores, sid = kit.cells(3.2, seed=31)  # a few open sores, wet and dark red
    sore = (sores < 0.11 + 0.05 * sid) & (sid > 0.82)
    col = np.where(sore[..., None], mix(BLOOD * 0.75, col, 0.25), col)

    # 4. veins standing on the forearms and the backs of the hands
    vein = np.abs(kit.noise(7.0, seed=41, octaves=2) - 0.5)
    on_arm = is_('foreL', 'foreR', 'handL', 'handR', 'neck')
    col = np.where(((vein < 0.018) & on_arm)[..., None], col * 0.72 + np.array([0.02, 0.035, 0.03]), col)

    # 5. the scaly claws: bone and horn, ringed, darkening to the tip
    for side, sign in (('L', 1), ('R', -1)):
        for name, (a, b, tip) in mod.FINGERS.items():
            a, tip = np.array(a) * [sign, 1, 1], np.array(tip) * [sign, 1, 1]
            axis = tip - a
            t = ((p - a) @ axis) / (axis @ axis)
            on = is_(name + side)
            rings = 0.82 + 0.18 * np.sign(np.sin(t * 38.0))
            claw = mix(HIDE * 1.05, HORN, smooth(0.25, 0.55, t)) * rings[..., None]
            claw = mix(claw, DARK * 1.6, smooth(0.8, 1.02, t))
            col = np.where(on[..., None], mix(col, claw, smooth(0.1, 0.4, t)), col)
    # the knuckles' hide, scaled like a lizard's
    hand = is_('handL', 'handR')
    scale_d, _ = kit.cells(34.0, seed=51)
    col = np.where((hand & (scale_d > 0.42))[..., None], col * 0.7, col)

    # 6. the half hooves: dark horn, streaked, the cleft black
    hoof = is_('hoofL', 'hoofR')
    streak = 0.75 + 0.5 * kit.noise(26.0, seed=61, octaves=1)
    horn = mix(DARK * 2.2, HORN * 0.6, smooth(0.0, 0.09, p[..., 1])) * streak[..., None]
    col = np.where(hoof[..., None], mix(horn, col, smooth(0.07, 0.13, p[..., 1])), col)

    # 7. the dog face: a flat wet nose, drooling lips, the mouth's dark inside, teeth along the jaws
    face = is_('head') & (p[..., 2] > 0.4)
    grey = np.array([0.30, 0.295, 0.26])
    col = np.where(face[..., None], mix(col, grey * (0.55 + 0.9 * luma(col))[..., None], 0.62), col)  # the face greyer than the body, as painted
    bridge = face & (np.abs(p[..., 0]) < 0.035) & (n[..., 1] > 0.25) & (p[..., 2] > 0.5)
    col = np.where(bridge[..., None], col * 1.28, col)  # the muzzle's ridge catches what light there is
    under_brow = face & (p[..., 1] > 1.29) & (p[..., 1] < 1.37) & (np.abs(p[..., 0]) > 0.03) & (n[..., 2] > 0.3)
    col = np.where(under_brow[..., None], col * 0.6, col)  # the brow's shadow, in which the eyes sit
    muzzle_tip = np.array(mod.ANCHORS['muzzle'][1])
    nose = np.linalg.norm(p - (muzzle_tip + [0, 0.0, -0.03]), axis=-1)
    head = is_('head', 'jaw')
    col = np.where((head & (nose < 0.078))[..., None], mix(DARK * 1.1, col, smooth(0.055, 0.078, nose)), col)
    mouth = np.array(mod.ANCHORS['mouth'][1])
    to_mouth = p - mouth
    inside = (is_('jaw') & (n[..., 1] > 0.35)) | (is_('head') & (n[..., 1] < -0.45) & (p[..., 2] > 0.45) & (p[..., 1] < 1.24))
    col = np.where(inside[..., None], GUM * (0.7 + 0.5 * low[..., None]), col)
    along = (to_mouth[..., 2] * 0.82 - to_mouth[..., 1] * 0.57)  # down the muzzle's length
    edge = np.abs(np.abs(p[..., 0]) - 0.052 + 0.025 * np.clip(along + 0.05, 0, 0.3) / 0.3)  # the jaws' rims, narrowing to the nose
    tooth = inside & (edge < 0.013) & (np.sin(along * 120.0) > 0.1)
    col = np.where(tooth[..., None], EYE * 0.82, col)
    lips = head & ~inside & (np.abs(n[..., 1]) < 0.55) & (p[..., 1] < 1.19) & (p[..., 2] > 0.5)
    col = np.where(lips[..., None], col * 0.6, col)
    drool = lips & (kit.noise(60.0, seed=71, octaves=1) > 0.66) & (np.abs(p[..., 0]) > 0.03)
    col = np.where(drool[..., None], mix(col, EYE * 0.9, 0.6), col)  # the drooling lips: pale wet threads

    # 8. the eyes: a dark socket, a bloodshot ring, a small pale eye that keeps its light
    glow = np.zeros(surf.mask.shape)
    for name in ('eyeL', 'eyeR'):
        e = np.array(mod.ANCHORS[name][1])
        r = np.linalg.norm(p - e, axis=-1)
        col = np.where((r < 0.052)[..., None], mix(DARK * 0.6, col, smooth(0.03, 0.052, r)), col)
        col = np.where((r < 0.026)[..., None], BLOOD * (0.55 + 0.3 * low[..., None]), col)
        pupil = (r < 0.02) | (r <= r[surf.mask].min() + 1e-9)  # (never smaller than a texel)
        col = np.where(pupil[..., None], EYE, col)
        glow = np.where(pupil, 0.85, glow)

    # 9. the ragged ridge of bristle down the spine, and the hair of the ears' rims
    back = is_('chest', 'spine', 'hips', 'neck')
    bristle = kit.noise(30.0, seed=81, octaves=1)
    ridge = back & (np.abs(p[..., 0]) < 0.05) & (n[..., 1] > 0.2) & (p[..., 2] < 0.26) & (p[..., 1] > 0.95)
    col = np.where(ridge[..., None], col * (0.45 + 0.5 * bristle * smooth(0.0, 0.05, np.abs(p[..., 0])))[..., None], col)
    fin = back & (np.abs(p[..., 0]) < 0.0045) & (p[..., 2] < 0.27)
    col = np.where(fin[..., None], mix(DARK * 1.5, HIDE * 0.9, bristle * 0.8), col)
    ear = is_('earL', 'earR')
    inner = ear & (n[..., 2] > 0.3)
    col = np.where(inner[..., None], mix(col, GUM * 1.1 + 0.05, 0.4), col)

    # 10. a grave's cloth: the strips that hang, and the band they hang from, knotted across the chest
    rag = is_('ragA', 'ragA2', 'ragB', 'ragB2')
    weave = luma(kit.triplanar('Fabric030', 5.0, sharp=8.0))
    weave = (weave - weave[surf.mask].mean()) / (weave[surf.mask].std() + 1e-6)
    cloth = RUST * (0.8 + 0.35 * kit.noise(5.0, seed=91)[..., None]) * (1 + 0.16 * np.clip(weave, -2, 2))[..., None]
    band = np.abs((p[..., 1] - 1.02) + 0.62 * p[..., 0]) < 0.036 + 0.02 * kit.noise(11.0, seed=93, octaves=1)  # from the left shoulder down to the right of the belly
    band &= (n[..., 2] > 0.1) & is_('chest', 'spine', 'clavL', 'clavR') & (p[..., 1] > 0.86) & (p[..., 1] < 1.22)
    knot = np.linalg.norm(p - np.array(mod.RAGS['ragA'][0]), axis=-1) < 0.06
    col = np.where((rag | band | (knot & (n[..., 2] > 0)))[..., None], cloth, col)
    stain = rag & (p[..., 1] < 0.72 + 0.05 * low)
    col = np.where(stain[..., None], col * 0.55, col)  # the ends dragged through grave earth

    flesh = surf.mask & ~rag & ~band & ~hoof & ~inside & (glow < 0.01) & ~is_('f1L', 'f2L', 'f3L', 'thL', 'f1R', 'f2R', 'f3R', 'thR')
    matter = np.array(MATTER)
    have = col[flesh].mean(0)
    gain = matter / np.maximum(have, 1e-3) * (luma(matter * 1.18) / luma(matter))  # (a little over the picture's mean: its ink outline is no part of a body)
    col = np.where(flesh[..., None], col * gain, col)

    # the eldritch form: a third eye opens in the brow, void green, and its light seeps along the hump's cracks
    if skin == 'eldritch':
        col = col * np.array([0.93, 0.95, 1.0])
        brow = np.array(mod.ANCHORS['brow'][1])
        r = np.linalg.norm((p - brow) * [1.0, 1.35, 1.0], axis=-1)
        col = np.where((r < 0.062)[..., None], mix(DARK * 0.5, col, smooth(0.045, 0.062, r)), col)
        iris = r < 0.04
        col = np.where(iris[..., None], VOID_GREEN * (0.55 + 0.45 * smooth(0.04, 0.012, r))[..., None], col)
        glow = np.where(iris, 0.95, glow)
        pupil = (np.abs(p[..., 0] - brow[0]) < 0.007) & (r < 0.034)
        col = np.where(pupil[..., None], DARK * 0.3, col)
        glow = np.where(pupil, 0.0, glow)
        seep = (crack < -1.35) & (upward > 0.55) & is_('chest', 'clavL', 'clavR', 'armL', 'armR') & (kit.noise(2.5, seed=97) > 0.55)
        col = np.where(seep[..., None], VOID_GREEN * 0.7, col)
        glow = np.where(seep, 0.6, glow)

    return np.clip(col, 0, 1) * surf.mask[..., None], glow * surf.mask
