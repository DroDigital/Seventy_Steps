"""
The Unnamable's skin (its sheet, docs/creature_models/the_unnamable.md), painted in code. The tale gives its matter and no colour: "a
gelatin—a slime". So a grey slime, the grey the game already gives its matter and its death (data/reviewedLook.ts, data/bossDeathsWaking.ts),
clotted, wet where it faces up. Its eyes are eyes and no more: a pale wet ball, a dark iris, the pupil; one of them blemished ("There
were eyes—and a blemish"), a milky film over half of it. The shapes are the same slime set hard toward their ends: horn at the horns'
tips, the hoof's two toes and the hands' claws. Nothing of it is lit of itself: the tale gives it no light.
"""

from __future__ import annotations

import numpy as np

import the_unnamable_clay as body

SLIME = np.array([0.165, 0.17, 0.155])  # its body
DEEP = np.array([0.06, 0.065, 0.06])  # under it and in its folds
CLOT = np.array([0.27, 0.28, 0.25])  # the paler clots in it
GLOSS = np.array([0.46, 0.48, 0.45])  # its wet skin where it faces up
HIDE = np.array([0.12, 0.115, 0.105])  # the slime set to a hide, on the shapes
HORN = np.array([0.42, 0.38, 0.30])  # horn, at a horn's foot
TIP = np.array([0.09, 0.08, 0.07])  # horn, dark at its point and on the hoof's wall
BALL = np.array([0.62, 0.60, 0.52])  # an eye's ball
IRIS = np.array([0.20, 0.17, 0.10])
FILM = np.array([0.72, 0.71, 0.66])  # the blemish: a milky film


def mix(a, b, t):
    return a + (b - a) * np.clip(t, 0, 1)[..., None]


def smooth(lo, hi, x):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def paint(surf, kit, skin, mod, sk):
    p, n = surf.pos, surf.nrm
    up = n[..., 1]
    names = np.array(sk.names)[surf.bone]
    swirl, fine, clots = kit.noise(3.0, seed=3, octaves=3), kit.noise(26.0, seed=7, octaves=2), kit.cells(9.0, seed=5)
    clot = clots[0] if isinstance(clots, tuple) else clots

    # 1. the slime: grey, darkest underneath and in its folds, clotted, veined with a paler slime as if stirred; wet where it faces up
    col = mix(SLIME, DEEP, smooth(0.25, -0.7, up) * 0.8 + (1 - surf.ao) * 0.9)
    col = mix(col, CLOT, 0.6 * smooth(0.55, 0.8, swirl) * smooth(0.3, 0.7, clot))
    veins = np.abs(np.sin(swirl * 11.0 + p[..., 1] * 3.0 + p[..., 0] * 2.0))
    col = mix(col, DEEP, 0.5 * smooth(0.9, 0.99, veins))
    col = mix(col, GLOSS, 0.5 * smooth(0.4, 0.95, up) * smooth(0.5, 0.78, fine))

    # 2. the shapes: the slime set to a dark hide, horn toward their ends
    shape = np.isin(names, ['horns', 'hoof', 'handL', 'handR'])
    hide = mix(HIDE, DEEP, (1 - surf.ao) * 0.8 + 0.3 * smooth(0.5, 0.8, fine))
    col = np.where(shape[..., None], hide, col)
    for s in (1, -1):  # a horn: pale at its foot, ringed, dark and worn smooth at its point
        pts = body.horn_points(s)
        along = np.clip(np.einsum('...i,i->...', p - pts[0], pts[3] - pts[0]) / float((pts[3] - pts[0]) @ (pts[3] - pts[0])), 0, 1)
        mine = (names == 'horns') & (p[..., 0] * s > 0)
        horn = mix(HORN, TIP, smooth(0.35, 1.0, along)) * (0.82 + 0.18 * np.sin(along * 70.0))[..., None]
        col = np.where(mine[..., None], horn, col)
    o, u, v, w = body.limb_frame('hoof')
    along = np.einsum('...i,i->...', p - o, u) / body.GROW
    wall = mix(TIP, HORN * 0.6, smooth(0.66, 0.7, along) * 0.7 + 0.25 * smooth(0.6, 0.9, fine))  # the hoof's wall, paler and worn at its edge
    col = np.where(((names == 'hoof') & (along > 0.5))[..., None], wall, col)
    for name in ('handL', 'handR'):  # the claws: horn, from the last joint of each finger
        o, u, v, w = body.limb_frame(name)
        rel = (p - o) / body.GROW
        hook = np.einsum('...i,i->...', rel, v)
        reach = np.einsum('...i,i->...', rel, u)
        claw = (names == name) & (hook > 0.125) & (reach > 0.4)
        col = np.where(claw[..., None], mix(HORN * 0.8, TIP, smooth(0.13, 0.2, hook)), col)
        palm = (names == name) & (hook > 0.02) & (hook < 0.07) & (reach < 0.5)
        col = np.where(palm[..., None], col * 1.35, col)

    # 3. its eyes: each looks the way it stands out of the mass
    for i, (_, at, r, d) in enumerate(body.EYES):
        mine = names == f'eye{i}'
        rel = p - (at + d * 0.02)
        far = np.linalg.norm(rel, axis=-1)
        facing = np.einsum('...i,i->...', rel, d) / np.maximum(far, 1e-6)
        ball = mine & (far < r * 1.06) & (facing > 0.35)
        eye = mix(BALL * (0.8 + 0.2 * smooth(0.4, 0.8, fine))[..., None], IRIS, smooth(0.80, 0.84, facing))
        eye = mix(eye, np.array([0.015, 0.015, 0.015]), smooth(0.945, 0.96, facing))
        eye = mix(eye, BALL * 0.55, 0.6 * smooth(0.5, 0.36, facing))  # shaded under its lids
        if i == 0:  # the blemish: a milky film over the lower outer half of the ball, its edge ragged
            side = np.einsum('...i,i->...', rel, np.array([0.6, -0.8, 0.0])) / r
            eye = mix(eye, FILM * (0.85 + 0.15 * fine)[..., None], 0.9 * smooth(-0.1, 0.25, side + 0.3 * (swirl - 0.5)))
        col = np.where(ball[..., None], eye, col)
        lid = mine & ~ball
        col = np.where(lid[..., None], mix(col, DEEP, 0.55 * smooth(r * 1.5, r * 1.0, far)), col)

    return np.clip(col, 0, 1) * surf.mask[..., None], np.zeros(surf.mask.shape)
