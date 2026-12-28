"""
The Formless Spawn's skin (its sheet, docs/creature_models/formless_spawn.md): "amorphous lumps of viscous black slime that took temporary
shapes for various purposes" ("The Mound"), which "oozed along stone channels". It is built in code and no generator ever made it, so it is
dressed in the slime the generator made for one of the Other Gods (wear_swatch.py, 2026-12-28): the black wet hide of its breast, that hangs
in folds, down the mass, and the same hide drawn out along each of the four shapes it puts forth. Near-black all over, the troughs
blacker; a muted violet on the high folds and along the curls' backs, so that moving ridges part from each other under N'kai's light. No
face and no eyes, and nothing lit of itself; no colour changes hard anywhere, so a ridge can roll through it.
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter

import wear_swatch as swatch

BREAST = ('other_gods', 0, (-0.25, 0.12, 0.27, 0.66), -90)  # its folds and its drips hang down
HUNG, DRAWN = 6.6, 4.0  # metres that body would stand, as large as its breast is laid here: on the mass, and on the shapes out of it

BLACK = (0.128, 0.114, 0.146)
VIOLET = (0.272, 0.226, 0.338)  # the muted violet edge of the folds
TROUGH = np.array([0x07, 0x06, 0x09]) / 255
FLAT = (0.24, 0.61, 0.72), 0.17  # where, before the mass, one gleam lies as broad and as even as a rag; and how far about it
SHAPES = ('lobeL', 'lobeR', 'tipL', 'tipR')  # each a chain of bones out of the mass


def mix(a, b, t):
    t = np.clip(t, 0, 1)
    return a + (b - a) * (t[..., None] if np.ndim(t) == 2 else t)


def smooth(lo, hi, x):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def oozing(p, n):
    """Which way the slime hangs: down its sides, and out over the ground from the middle of the mass where it lies flat."""
    way = np.stack([p[:, 0], np.full(len(p), -0.8), p[:, 2]], 1)
    return way / np.maximum(np.linalg.norm(way, axis=1, keepdims=True), 1e-6)


def shaped(sk, name, p):
    """How far each place is a shape's own, 0..1: the chain of bones that begins with `name`, faded in out of the mass."""
    joints = [sk.head[i] for i, one in enumerate(sk.names) if one.startswith(name)]
    first, last = (np.asarray(joints[i], float) for i in (0, -1))
    off = np.full(p.shape[:-1], np.inf)
    for a, b in zip(joints, [*joints[1:], last + 1.2 * (last - np.asarray(joints[-2], float))]):
        a, d = np.asarray(a, float), np.asarray(b, float) - np.asarray(a, float)
        t = np.clip((p - a) @ d / (d @ d), 0, 1)
        off = np.minimum(off, np.linalg.norm(p - a - t[..., None] * d, axis=-1))
    out = (p - first) @ (last - first) / np.linalg.norm(last - first)
    return smooth(0.05, 0.32, out) * smooth(0.36, 0.26, off)


def sunk(surf, col):
    """The broad gleam before the mass (`FLAT`) with a slope in it, wet and round: bright at its rim, going down into the slime toward its midst and its foot."""
    p, on = surf.pos, surf.mask.astype(np.float32)
    middle, wide = FLAT
    here = smooth(wide, 0.7 * wide, np.linalg.norm(p - np.array(middle), axis=-1)) * on
    reach = 0.016 * surf.stretch()['texels_per_metre']
    about = gaussian_filter(col.mean(-1) * on, reach) / np.maximum(gaussian_filter(on, reach), 1e-3)
    foot = smooth(middle[1] + 0.08, middle[1] - 0.08, p[..., 1])
    return col * (1.0 - here * smooth(0.22, 0.42, about) * (0.30 + 0.28 * foot))[..., None]


def paint(surf, kit, skin, mod, sk):
    p, n, on = surf.pos, surf.nrm, surf.mask
    bone = np.array(sk.names)[surf.bone]
    up = n[..., 1]

    # the slime: hung in folds down the mass, and drawn out along each of the shapes it puts forth
    near = {name: shaped(sk, name, p) * on for name in SHAPES}
    slime = swatch.laid(surf, BREAST, HUNG, oozing, seed=9, wide=0.48, crisp=0.2)
    for name in SHAPES:
        drawn = swatch.laid(surf, BREAST, DRAWN, mod.chain_dir(name), seed=11, on=near[name] > 0, wide=0.30, crisp=0.2)
        slime = mix(slime, drawn, near[name])

    # black; violet along the high folds and the curls' backs; blackest in the troughs and under the lip
    col = swatch.toned(slime, on, BLACK, contrast=1.15, hues=0.4)
    edged = swatch.toned(slime, on, VIOLET, contrast=1.3, hues=0.4)
    crest = smooth(0.5, 0.88, p[..., 1]) * smooth(0.1, 0.7, up)
    curls = np.isin(bone, ['lobeL', 'lobeL2', 'lobeR', 'lobeR2']) * smooth(-0.2, 0.5, 0.5 * (up - n[..., 2]))
    edge = np.clip(crest + 0.8 * curls, 0, 1) * (0.55 + 0.45 * kit.noise(5.0, seed=9))
    col = mix(col, edged, 0.85 * edge)
    low = smooth(0.35, 0.05, p[..., 1]) * smooth(0.98, 0.6, surf.ao)
    col = mix(col, TROUGH, 0.6 * low)
    col = sunk(surf, col * (0.35 + 0.72 * surf.ao)[..., None])
    return np.clip(col, 0, 1) * on[..., None], np.zeros(on.shape)
