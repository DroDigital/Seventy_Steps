"""
Nug's page (docs/creature_models/nug.md): the texture Tripo AI painted on the body it made (`a3`) and on the two parts made apart (nug_tentacles.py: the
tentacle `p1` on the crown's feelers and the hung tentacles, the eye stalk `p2`), worn as they were made (tripo_page.py; the author, 2026-12-24): the
warty ivory-pink hide, the "pale knots", the black globe eyes, the hooked horns, the black claws, the teeth in the red maw, the rings and suckers of the
tentacles, the pale warts of the stalks. The body was painted pink before and grey behind, by the light it was made under:
most of that is evened. The tentacle came a raw pink and the stalk nearly white: both are balanced most of the way to the body's "pale ivory-pink" and
brought to its brightness (tripo_match.py), and are the body's hide outright where they leave it, so no seam shows. Painted still, for the fight: the
maw's inside a deeper wet red and "a dark lip on either side so it still reads during the burst"; and each stalk's end a black globe, as the body's eyes
are, with a faint light on it: Tripo's own eye, which is left, came to lie on the far side of the ball, looking back.
"""

from __future__ import annotations

import numpy as np

import tripo_match as match
import tripo_page as page
import tripo_paint as tp

import nug_body as made_by
import nug_tentacles as parts

MIDDLE = 0.31
ALIKE = {'tentacle': 0.7, 'stalk': 0.6}  # how far each part is balanced to the body's hide
ROOT = (0.05, 0.22)  # along a part from its root: where it is the body's hide outright, and where its own colour is whole
EYE = (0.86, 0.9)  # along a stalk: where its eye begins, and where it is the eye outright
BLACK = np.array([0x14, 0x10, 0x12]) / 255  # the stalks' eyes, as the body's globe eyes
LINING = np.array([0x6e, 0x12, 0x16]) / 255  # the maw's wet inside
LIP = np.array([0x3c, 0x16, 0x1a]) / 255  # the dark lip down either side of the cleft


def _groups(surf, sk):
    """The piece each texel lies on (chain_tubes.Dressed.groups, told by the level's faces); chain_tubes.BODY on the body."""
    lod = surf.lod
    g = parts.dressed().groups(sk, lod['pos'], lod['tris'])
    tri_g = g[lod['tris'][:, 0]]
    return np.where(surf.tri >= 0, tri_g[np.maximum(surf.tri, 0)], -1)


def _rim(p):
    """The dark lip: a narrow band down either edge of the cleft, in front of the throat, under the hanging ridge's line clear of it."""
    x, y, z = p[:, 0] - made_by.MID, p[:, 1], p[:, 2]
    edge = made_by.smooth(0.32, 0.12, np.abs(x)) * made_by.smooth(0.05, 0.14, np.abs(x))
    band = edge * made_by.smooth(0.85, 1.05, z) * made_by.smooth(1.5, 1.3, z) * made_by.smooth(1.25, 1.55, y) * made_by.smooth(4.5, 4.2, y)
    ridge = made_by._beak(p, None).sum(0)
    return band * (1.0 - np.clip(ridge * 1.5, 0.0, 1.0))


def paint(surf, kit, skin, mod, sk):
    dressed = parts.dressed()
    m = surf.mask
    p, group = surf.pos[m], _groups(surf, sk)[m]
    own, eye = np.zeros(p.shape), np.zeros(len(p))
    trunk = group < 0
    own[trunk] = made_by.made().colour(p[trunk])
    hide, light = match.cast(own[trunk], 0.4), float(np.median(tp.luma(own[trunk])))
    made = np.nonzero(group >= 0)[0]
    src, t = dressed.source(sk, p[made], group[made])
    theirs = dressed.colour(sk, src, group[made])
    kinds = np.array([dressed.pieces(sk)[g]['kind'] for g in group[made]])
    for kind, share in ALIKE.items():
        at = kinds == kind
        c = theirs[at] * light / float(np.median(tp.luma(theirs[at])))
        got = match.matched(c, match.cast(c, 0.4), hide, share)
        root = tp.ramp(ROOT[0], ROOT[1], t[at])[:, None]
        own[made[at]] = hide * tp.luma(c)[:, None] * (1.0 - root) + got * root
        if kind == 'stalk':
            eye[made[at]] = tp.ramp(EYE[0], EYE[1], t[at])
    col, _ = page.worn(surf, lambda at, n: own, MIDDLE, reach=0.6, share=0.6, knee=1.3, top=1.75, rich=1.1)
    rel = tp.luma(col) / MIDDLE
    inside, rim, ball = np.zeros(m.shape), np.zeros(m.shape), np.zeros(m.shape)
    inside[m] = np.where(trunk, made_by.throat(p), 0.0)
    rim[m] = np.where(trunk, _rim(p), 0.0)
    ball[m] = eye
    col = page.toward(col, LINING, 0.7 * inside) * (1.0 - 0.35 * inside)[..., None]
    col = page.mixed(col, LIP, 0.7 * rim) * page.shade(surf)
    col = page.mixed(col, BLACK * (0.6 + 0.5 * rel)[..., None], ball)
    return np.clip(col, 0, 1) * m[..., None], 0.12 * ball * tp.ramp(1.1, 1.5, rel)
