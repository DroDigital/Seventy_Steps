"""
A rat's hide (the swarm's sheet, docs/creature_models/rat_swarm.md). What the tale gives, "lean, filthy, ravenous": a coarse black-brown coat, darker down
the spine and greyer under the belly, matted, and grimed with what it has been through; the naked parts dull flesh, darkened with dirt (the tail ringed with
its scales, the ears, the feet, the nose); yellow chisel teeth; black bead eyes, lit of nothing (2026-12-04: the frames' red glint, the mange and the scars are
gone: the tale gives none of them). The rat is built in code and no generator ever made it, so it is dressed in what the generator made for others
(wear_swatch.py, 2026-12-28): the coat is the flank of one of Ulthar's cats, its stripes and spots taken out and its hair left, gone black-brown; the naked
parts a zoog's warted tail.
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter

import wear_swatch as swatch

FUR = ('cats_of_ulthar', 90, (-0.12, 0.16, 0.42, 0.72), 0)  # the cat's flank: its hair runs from its head to its tail
SCALY = ('zoog', 90, (0.55, 0.86, 0.08, 0.20), 20)
CAT, TAIL = 0.36, 0.30  # metres those bodies would stand, as large as what is taken from them is laid here

SPOTS = 0.0040  # metres: what is light or dark in the cat's coat for farther than this is a marking of the cat's

COAT = (0.172, 0.134, 0.114)  # "black-brown"
BELLY = (0.275, 0.236, 0.208)
TIPS = np.array([0.420, 0.392, 0.370])  # "the guard hairs grey-tipped along the back"
SKIN = (0.415, 0.295, 0.270)  # the naked parts: dull flesh, a rat's own
GRIME = np.array([0x1e, 0x1a, 0x12]) / 255
TOOTH = np.array([0xd2, 0xae, 0x5a]) / 255
EYE = np.array([0x07, 0x05, 0x05]) / 255
GLEAM = np.array([0xb4, 0xb0, 0xac]) / 255


def mix(a, b, t):
    t = np.clip(t, 0, 1)
    return a + (b - a) * (t[..., None] if np.ndim(t) == 2 else t)


def smooth(lo, hi, x):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def lying(p, n):
    """Which way the hair lies: back along the body, and down the legs."""
    way = np.tile(np.array([0.0, -0.2, -1.0]), (len(p), 1))
    way[p[:, 1] < 0.045] = [0.0, -1.0, -0.25]
    return way


def plain(surf, fur, on):
    """A pelt without its markings: each hair as light beside the next as it was, and no place of the coat lighter or darker than another."""
    ok = swatch.lab(fur * 255.0)
    wide = SPOTS * surf.stretch()['texels_per_metre']
    about = gaussian_filter(ok[..., 0] * on, wide) / np.maximum(gaussian_filter(on.astype(np.float32), wide), 1e-3)
    ok[..., 0] = np.clip(ok[..., 0] - about + ok[..., 0][on].mean(), 0.0, 1.0)
    return np.where(on[..., None], swatch.shown(ok) / 255.0, 0.0), (ok[..., 0] - ok[..., 0][on].mean()) / max(float(ok[..., 0][on].std()), 1e-6)


def paint(surf, kit, skin, mod, sk):
    p, n, on = surf.pos, surf.nrm, surf.mask
    bone = np.array(sk.names)[surf.bone]
    is_ = lambda *names: np.isin(bone, names) & on  # noqa: E731
    up = n[..., 1]
    tail = is_('tail1', 'tail2', 'tail3', 'tail4', 'tail5')
    ear, feet = is_('earL', 'earR'), is_('pawL', 'pawR', 'footL', 'footR')
    bare = tail | ear | feet

    # 1. the coat: black-brown, the spine darkest, the belly greyer, the hair lying back; matted low on the flanks and legs with what it has dragged through
    fur, stands = plain(surf, swatch.laid(surf, FUR, CAT, lying, seed=3), on)
    col = swatch.toned(fur, on, COAT, contrast=1.25, hues=0.45)
    col = mix(col, swatch.toned(fur, on, BELLY, contrast=1.15, hues=0.45), smooth(0.1, -0.6, up))
    spine = smooth(0.024, 0.004, np.abs(p[..., 0])) * smooth(0.3, 0.8, up)
    col = mix(col, TIPS, 0.55 * smooth(1.0, 2.2, stands) * smooth(-0.1, 0.5, up) * (1 - spine))
    col = col * (1 - 0.55 * spine)[..., None]
    mat = kit.noise(38.0, seed=11)
    col = mix(col, GRIME, 0.55 * smooth(0.06, 0.02, p[..., 1]) + 0.20 * smooth(0.58, 0.78, mat))
    col = col * ((0.45 + 0.6 * surf.ao) * (1 + 0.12 * up))[..., None]

    # 2. the naked parts: the tail ringed with scales and darker to its tip, the ears, the feet, the nose
    warts = swatch.toned(swatch.laid(surf, SCALY, TAIL, (0.0, 0.0, -1.0), seed=7, on=bare), bare, SKIN, contrast=1.2)
    along = np.clip((-p[..., 2] - 0.14) / 0.31, 0, 1)
    rings = 0.88 + 0.12 * np.sin(p[..., 2] * 700.0)
    flesh = warts * ((1.0 - 0.45 * along) * rings * (0.9 + 0.2 * up))[..., None]
    col = np.where(tail[..., None], mix(flesh, col, smooth(-0.155, -0.14, p[..., 2])), col)  # the coat runs a little way onto the tail's root
    col = np.where(ear[..., None], warts * (0.55 + 0.35 * smooth(-0.2, 0.6, n[..., 2]))[..., None], col)
    col = np.where(feet[..., None], mix(warts * 0.95, GRIME, 0.25 + 0.35 * smooth(0.012, 0.0, p[..., 1])), col)
    nose = np.linalg.norm(p - np.array(mod.ANCHORS['muzzle'][1]), axis=-1)
    col = mix(col, np.array(SKIN) * 0.8, smooth(0.0095, 0.0055, nose) * on)
    pits = is_('head') & (p[..., 2] > 0.215) & (np.abs(p[..., 0]) > 0.006)  # where the whiskers stand
    col = col * (1 - 0.35 * pits * smooth(0.6, 0.9, np.sin(p[..., 1] * 900.0)))[..., None]

    # 3. the teeth: two yellow chisels under the nose, two more in the jaw
    mouth = np.array(mod.ANCHORS['mouth'][1])
    ahead = (np.abs(p[..., 0]) < 0.0035) & (n[..., 2] > 0.2)  # (only where the face looks forward: under the nose, not over the snout's tip)
    upper = is_('head') & ahead & (p[..., 2] > 0.240) & (p[..., 1] < 0.055) & (p[..., 1] > 0.049)
    lower = is_('jaw') & ahead & (np.linalg.norm(p - (mouth + [0, 0, 0.006]), axis=-1) < 0.008)
    col = np.where((upper | lower)[..., None], TOOTH, col)

    # 4. the eyes: black beads in dark lids, wet, nothing of them lit
    for name, s in (('eyeL', 1), ('eyeR', -1)):
        e = np.array(mod.ANCHORS[name][1])
        r = np.linalg.norm(p - e, axis=-1)
        col = mix(col, EYE, smooth(0.0098, 0.0055, r) * on)
        col = mix(col, GLEAM, 0.8 * smooth(0.0030, 0.0014, np.linalg.norm(p - e - [0.0, 0.0026, 0.0012], axis=-1)) * on)
    return np.clip(col, 0, 1) * on[..., None], np.zeros(on.shape)
