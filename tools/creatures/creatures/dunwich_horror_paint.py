"""
The Dunwich Horror's page (docs/creature_models/dunwich_horror.md, the remodel of 2026-12-24): every piece wears the texture Tripo AI made it with, found
again where it was laid (tripo_colours.py). The generator's painted light is evened out, so the moon and the lantern alone light it; the pieces, made apart,
are balanced to one grey (tripo_match.py), for the tale's thing is "all grey, with kinder blue or purple rings" and Tripo's egg came out sallow; its rings,
its eyes, its mouths' flesh and the half face keep their own hues in it. Laid over that: the tar at its soles ("a kind o' tar-like stuff"), and a small wet
light in each of the half face's red eyes.

Since 2026-12-28 it wears the generator's own pictures (mends/dunwich_horror.py), which have the one grey and the rings. Of this page only the small light
in each of the half face's eyes is seen, and no tar; the rest is only what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import dunwich_horror_rig as rig
from pieces import smooth
from shelled import painted
from tripo_colours import luma, own
from tripo_match import cast, matched

GREY = np.array([1.015, 1.0, 0.965])  # what the whole of it leans to: a grey a breath warm, or the night's blue takes it all
TAR = np.array([0.075, 0.065, 0.060])
RINGS = {'leg': np.array([1.05, 0.90, 1.20]), 'trunk': np.array([0.86, 0.97, 1.26]), 'rope': np.array([1.02, 0.91, 1.20])}  # "kinder blue or purple rings": what the dark bands Tripo gave them lean to
# each piece: how it is evened (tripo_colours.own), how far it is balanced to that grey, how much of its creases' shade is laid on
PIECES = {
    'egg': (dict(middle=0.33, reach=0.7, share=0.85, knee=1.45, top=2.0, rich=1.0, facing=0.1), 0.9, 0.50),
    'head': (dict(middle=0.42, reach=0.9, share=0.55, knee=1.4, top=1.9, rich=1.05, facing=0.05), 0.25, 0.60),
    'leg': (dict(middle=0.30, reach=0.6, share=0.7, knee=1.5, top=2.2, rich=1.35, facing=0.1), 0.85, 0.50),
    'trunk': (dict(middle=0.29, reach=0.6, share=0.6, knee=1.6, top=2.4, rich=1.35, facing=0.25), 0.80, 0.50),
    'rope': (dict(middle=0.28, reach=0.4, share=0.6, knee=1.5, top=2.3, rich=0.9, facing=0.05), 0.9, 0.60),
}
EVEN = {'egg': 1.1, 'rope': 0.6}  # the pieces made of more than one cast, and how many metres one lean of it goes


def one_cast(cloud, reach, share, seed=7, most=3000, k=48):
    """The piece's points with `share` of what one side of it leans to against another taken out (the egg was made sallow before and blue behind): the
    cast of what lies within about `reach` metres of a point is brought to the whole's, its lights and darks and its small rings left as they are."""
    p, n, c = cloud[0], cloud[1], np.asarray(cloud[2], float)
    pick = np.random.default_rng(seed).permutation(len(p))[:most]
    d, i = cKDTree(p[pick]).query(p, k=min(k, len(pick)))
    w = np.exp(-(d / reach) ** 2) + 1e-6
    near = (c[pick][i] * w[:, :, None]).sum(1) / w.sum(1, keepdims=True)
    return (p, n, matched(c, near / np.maximum(luma(near), 0.02)[:, None], cast(c), share)) + tuple(cloud[3:])


def paint(surf, kit, skin_name, mod, sk):
    def colour(shell, p, n, ao):
        way, balance, least = PIECES[shell.kin]
        cloud = one_cast(shell.cloud, EVEN[shell.kin], 0.85) if shell.kin in EVEN else shell.cloud
        col, bright, raw = own(p, n, cloud, **way)
        col = matched(col, cast(cloud[2]), GREY, balance)
        if shell.kin in RINGS:
            ring = smooth(1.05, 0.70, bright) * smooth(0.10, 0.03, col[:, 0] - col[:, 1:].mean(1))  # (not the red of a mouth)
            col = col * (1.0 + ring[:, None] * (RINGS[shell.kin] - 1.0))
        light = np.zeros(len(p))
        if shell.kin == 'leg':  # what it leaves its prints in
            wet = smooth(0.16, 0.02, raw[:, 1])
            col = col * (1.0 - 0.45 * wet)[:, None] + TAR * (0.45 * wet)[:, None]
        if shell.kin == 'head':
            for at in (rig.EYE_L, rig.EYE_R):
                light = np.maximum(light, 0.30 * smooth(0.19, 0.09, np.linalg.norm(p - np.asarray(at), axis=1)) * smooth(0.10, 0.25, col[:, 0] - col[:, 1:].mean(1)))
        return col * (least + (1.0 - least) * ao)[:, None], light
    return painted(surf, mod.whole(), colour)
