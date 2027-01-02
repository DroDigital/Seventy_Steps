"""
The Martense degenerate's page (docs/creature_models/martense_degenerate.md): the texture Tripo AI painted on the body it made from the
sheet's words ("a filthy whitish gorilla thing with sharp yellow fangs and matted fur"), found again on the baked mesh. The tale outweighs
the painted frames (their charcoal fur, their amber eyes), so its hue is not taken toward them: the fur stays a filthy off-white, drawn
a little toward burrow-earth in the folds and low on the limbs (`EARTH`), and Tripo's baked highlights are drawn in so that it does not
read clean white by the moon. Its eyes are laid again small at their anchors, so the collapse never loses them: "One eye was blue, the
other brown. They were the dissimilar Martense eyes of the old legends" (Tripo painted the blue in its right eye and the brown in its left).

On the body that wears the generator's own picture (wear.py) only its eyes and its nostrils are laid here, and they are the generator's own as they are seen
from before it (`_seen`): lids, balls and the holes of its nose lie over one another there, and the few large triangles of so small a creature took the one
where the other shows.
"""

from __future__ import annotations

import copy

import numpy as np
from scipy.spatial import cKDTree

import tripo_paint as tp

EARTH = np.array([0x4a, 0x3c, 0x2c]) / 255  # dark burrow-loam: "smeared with dark burrow earth" (its prompt), where the body meets the ground
KNEE = 0.42  # Tripo baked its own light into the fur: lumas above this are drawn in
SOFT = 0.45  # the share of each luma above the knee that is kept
BLUE = np.array([0x5f, 0x8f, 0xb4]) / 255  # "One eye was blue"
BROWN = np.array([0x4a, 0x2c, 0x16]) / 255  # "the other brown"
DARK = np.array([0x12, 0x0e, 0x0a]) / 255
IRIS = 0.011  # each eye's colour laid again at its anchor (m): two texels and more at the head's density
FACE = [((-0.071, 1.230, 0.354), 0.034), ((0.038, 1.232, 0.354), 0.034), ((-0.026, 1.196, 0.383), 0.038)]  # the eyes and the nose (m): balls about them
SPOTS = 14  # how many places are looked at on each of the original's triangles there,
CELL = 0.0006  # and how near one another (m) two of them lie that are one spot as it is seen


def _seen(body, p):
    """The original's colours as they are seen from before it, at the places `p`: of what lies there behind one another, the foremost."""
    tri = body.P[body.T]
    mid = tri.mean(1)
    low, high = p.min(0) - 0.01, p.max(0) + [0.01, 0.01, 0.02]
    tri = tri[((mid > low) & (mid < high)).all(1) & (np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])[:, 2] > 0.0)]
    at = np.einsum('tsk,tkd->tsd', np.random.default_rng(3).dirichlet(np.ones(3), (len(tri), SPOTS)), tri).reshape(-1, 3)
    cell = np.round((at[:, :2] - low[:2]) / CELL).astype(np.int64)
    one = cell[:, 0] * 100000 + cell[:, 1]
    order = np.lexsort((-at[:, 2], one))
    first = order[np.concatenate([[True], np.diff(one[order]) > 0])]
    near = cKDTree(at[first][:, :2]).query(p[:, :2], workers=-1)[1]
    return body.colour(at[first][near])


def paint(surf, kit, skin, mod, sk):
    body = mod.made()
    m, p = surf.mask, surf.pos
    col = np.zeros(p.shape)
    col[m] = body.colour(p[m])
    lum = tp.luma(col)
    col = col * (np.where(lum > KNEE, KNEE + (lum - KNEE) * SOFT, lum) / np.maximum(lum, 1e-6))[..., None]
    low = tp.ramp(0.55, 0.12, p[..., 1])  # the hands and feet, and the shins, caked with the burrow
    fold = tp.ramp(0.75, 0.35, surf.ao)
    dirt = np.clip(0.55 * low + 0.35 * fold, 0.0, 0.75) * (0.6 + 0.4 * kit.noise(6.0, seed=31))
    col = col + (EARTH - col) * dirt[..., None]
    col *= (0.8 + 0.26 * surf.ao)[..., None]  # shade in the matted folds
    for name, iris in (('eyeR', BLUE), ('eyeL', BROWN)):
        r = np.linalg.norm(p - np.array(mod.ANCHORS[name][1]), axis=-1)
        col = np.where((m & (r < IRIS * 1.7))[..., None], col + (DARK - col) * (0.5 * tp.ramp(IRIS * 1.7, IRIS, r))[..., None], col)
        col = np.where((m & (r < IRIS))[..., None], iris, col)
        col = np.where((m & (r < IRIS * 0.35))[..., None], DARK, col)  # the pupil
    if hasattr(surf, 'lod') and 'was' in surf.lod:  # (on the worn body, of the picture it wears: its brown eye set right in it)
        import wear_sheet
        body = copy.copy(body)
        body.tex = np.asarray(wear_sheet.original(mod.ID))[..., :3]
        here = m & np.any([np.linalg.norm(p - np.array(c), axis=-1) < 1.15 * r for c, r in FACE], axis=0)
        if here.any():
            before = tp.ramp(0.15, 0.4, surf.nrm[here][:, 2])[:, None]
            col[here] = body.colour(p[here]) * (1.0 - before) + _seen(body, p[here]) * before
    glow = np.zeros(m.shape)
    return np.clip(col, 0, 1) * m[..., None], glow * m
