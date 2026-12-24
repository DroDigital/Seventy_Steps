"""
Mother Hydra's page (docs/creature_models/mother_hydra.md, Rework): the textures Tripo AI painted on her three parts, worn as they were made
(tripo_page.py; the author, 2026-12-24): the matron's blue-black scales, her bone-pale ribbed belly and crimson fins, the teal tentacle on her eight
tendrils, the eel on her four necks. The three were painted each under a light of its own, one blue, one a bright teal, one pale: they are brought to
one brightness, and the scales of each go most of the way to one dark sea green, as the design asks: "A dark sea-green back and arms, a bone-pale belly
and bust, red in the fins, the gills and the mouth". The reds and the pale are each their own. Where a part leaves her body it is that sea green outright,
so no seam shows. The light painted in is evened a little and the pale held. Painted still: her eyes, "huge pale lidless eyes", each with a wet light
that keeps a little light of its own, and the same little light in the necks' red eyes (invented, fitting: the sheet).
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import distance_transform_edt

import tripo_page as page
import tripo_paint as tp

import mother_hydra_body as torso
import mother_hydra_pieces as pieces

MIDDLE = 0.125
SEA = np.array([0.25, 0.48, 0.39])  # the one dark sea green
ALIKE = {'torso': 0.8, 'tendril': 0.75, 'neck': 0.75}  # how far each part's scales go to it
ROOT = (0.04, 0.2)  # along a part from its root: where it is that green outright, and where its own colour is whole
GLASS = np.array([0.76, 0.78, 0.71])  # her eyes: pale, no pupil (dead eyes of the deep)
EYE_R = 0.13  # each ball's size (m)
SWATCH = 6000  # texels no part of her wears, painted her eyes' pale: the cut of the page to its colours (paint.to_palette) leaves none to so few without


def _groups(surf, sk):
    """The piece each texel lies on (mother_hydra_pieces.groups, told by the level's faces); pieces.BODY on her torso."""
    lod = surf.lod
    g = pieces.groups(sk, lod['pos'], lod['tris'])
    tri_g = g[lod['tris'][:, 0]]
    return np.where(surf.tri >= 0, tri_g[np.maximum(surf.tri, 0)], pieces.BODY)


def _alike(col, share):
    """A part's own colours at her brightness, its scales `share` of the way to the one sea green, its reds and its pale left."""
    red, lum = tp.reds(col), tp.luma(col)
    rel = lum / float(np.median(lum[red < 0.2]))
    pale = tp.ramp(1.6, 2.6, rel) * tp.ramp(-0.10, 0.05, (col[:, 0] - col[:, 2]) / np.maximum(lum, 1e-3))  # (bone, and not a scale's wet blue edge)
    return page.toward(col * (rel / np.maximum(lum, 1e-3))[:, None], SEA, share * (1.0 - red) * (1.0 - pale))


def paint(surf, kit, skin_name, mod, sk):
    m = surf.mask
    p, group = surf.pos[m], _groups(surf, sk)[m]
    own, lit = np.zeros(p.shape), np.zeros(len(p))
    trunk = group == pieces.BODY
    own[trunk] = _alike(torso.made().colour(p[trunk]), ALIKE['torso'])
    made = np.nonzero(group >= 0)[0]
    src, t = pieces.source(sk, p[made], group[made])
    theirs = pieces.colour(sk, src, group[made])
    kinds = np.array([pieces.pieces(sk)[g]['kind'] for g in group[made]])
    for kind in ('tendril', 'neck'):
        at = kinds == kind
        got = _alike(theirs[at], ALIKE[kind])
        own[made[at]] = page.toward(got, SEA, 1.0 - tp.ramp(ROOT[0], ROOT[1], t[at]))
        if kind == 'neck':
            lit[made[at]] = 0.4 * ((tp.reds(theirs[at]) > 0.55) & (t[at] > 0.82))  # their eyes
    col, _ = page.worn(surf, lambda at, n: own, MIDDLE, reach=0.6, share=0.3, knee=1.7, top=3.8)
    col *= page.shade(surf)
    glow = np.zeros(m.shape)
    glow[m] = lit
    centres = [np.array(mod.ANCHORS[k][1]) - [0.0, 0.0, EYE_R * 0.6] for k in ('eyeL', 'eyeR')]
    col, glow = tp.eyes(col, glow, surf, centres, EYE_R, GLASS, None, shine=0.45)
    col, glow = np.clip(col, 0, 1) * m[..., None], glow * m
    free = np.argwhere(distance_transform_edt(~m) > 8)[:SWATCH]
    col[free[:, 0], free[:, 1]] = GLASS * np.linspace(0.75, 1.0, len(free))[:, None]
    return col, glow
