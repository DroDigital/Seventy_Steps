"""
Yeb's page (docs/creature_models/yeb.md: "Run the dark ridges down the 1024 px page, preserving a thin warm edge where each plate opens onto the red
interior"): the texture Tripo AI painted on the pod it made (`a2`) and on the parts made apart (yeb_limbs.py: the tendril `p1` on the four supports and
the two lashes, the skirt's whip `p3`, the trunk `r1`), worn as they were made (tripo_page.py; the author, 2026-12-24): the wet black of ridged insect
shell, the thorns, the red in the cleft, the whips' dark red suckers, the trunk's rings. The light painted in is evened, the parts are brought to one
brightness and balanced most of the way to the shell's black (tripo_match.py), "one body", and where each leaves the root it is the body's shell
outright, so no seam shows. Painted still: the cleft's inside a deeper wet red, with a thin ember edge down either lip lit a little of itself (its
sprite's palette burns: data/creatureFx.ts); the one lidless eye in it, pale ember-gold with a dark pupil and a wet light (Tripo left it the cleft's own
dark red); and each support's and lash's talon a pale horn with a faint light of its own, "readable against the floor through the veil".
"""

from __future__ import annotations

import numpy as np

import tripo_match as match
import tripo_page as page
import tripo_paint as tp

import yeb_body as made_by
import yeb_limbs as parts

MIDDLE = 0.115
ALIKE = {'tendril': 0.7, 'whip': 0.7, 'trunk': 0.7}  # how far each part is balanced to the shell's black
ROOT = (0.04, 0.18)  # along a part from its root: where it is the body's shell outright, and where its own colour is whole
TALON = (0.9, 0.96)  # along a support or lash: where its talon begins, and where it is horn outright
HORN = np.array([0x8c, 0x7c, 0x66]) / 255  # the talons
LINING = np.array([0x74, 0x10, 0x10]) / 255  # the cleft's wet inside
EMBER = np.array([0xc4, 0x4c, 0x1c]) / 255  # the thin warm edge down either lip
GLASS = np.array([0xd8, 0xaa, 0x52]) / 255  # the eye
PUPIL = np.array([0x2a, 0x08, 0x06]) / 255
EYE_R = 0.1  # the eye's reach from its middle, so that its face is a disc as wide as the ball


def _groups(surf, sk):
    """The piece each texel lies on (chain_tubes.Dressed.groups, told by the level's faces); chain_tubes.BODY on the body."""
    lod = surf.lod
    g = parts.dressed().groups(sk, lod['pos'], lod['tris'])
    tri_g = g[lod['tris'][:, 0]]
    return np.where(surf.tri >= 0, tri_g[np.maximum(surf.tri, 0)], -1)


def _lips(p):
    """The cleft's inside (|x| under its lips) and the thin edge on the lips themselves, down the front between its foot and top."""
    x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
    tall = made_by.smooth(2.6, 2.85, y) * made_by.smooth(4.85, 4.6, y) * made_by.smooth(0.25, 0.45, z)
    inside = made_by.smooth(0.12, 0.09, x) * tall
    edge = made_by.smooth(0.085, 0.11, x) * made_by.smooth(0.17, 0.13, x) * tall
    return inside, edge


def paint(surf, kit, skin, mod, sk):
    dressed = parts.dressed()
    m = surf.mask
    p, group = surf.pos[m], _groups(surf, sk)[m]
    own, claw = np.zeros(p.shape), np.zeros(len(p))
    pod = group < 0
    own[pod] = made_by.colour(p[pod])
    shell, light = match.cast(own[pod]), float(np.median(tp.luma(own[pod])))
    made = np.nonzero(group >= 0)[0]
    src, t = dressed.source(sk, p[made], group[made])
    theirs = dressed.colour(sk, src, group[made])
    kinds = np.array([dressed.pieces(sk)[g]['kind'] for g in group[made]])
    for kind, share in ALIKE.items():
        at = kinds == kind
        c = theirs[at] * light / float(np.median(tp.luma(theirs[at])))
        got = match.matched(c, match.cast(c), shell, share)
        root = tp.ramp(ROOT[0], ROOT[1], t[at])[:, None]
        own[made[at]] = shell * tp.luma(c)[:, None] * (1.0 - root) + got * root
        if kind == 'tendril':
            claw[made[at]] = tp.ramp(TALON[0], TALON[1], t[at])
    col, _ = page.worn(surf, lambda at, n: own, MIDDLE, reach=0.5, share=0.6, knee=1.6, top=2.4)
    rel = tp.luma(col) / MIDDLE
    inside, edge, talon = np.zeros(m.shape), np.zeros(m.shape), np.zeros(m.shape)
    talon[m] = claw
    inside[m], edge[m] = [np.where(pod, v, 0.0) for v in _lips(p)]
    col = page.mixed(col, HORN * (0.55 + 0.35 * np.minimum(rel, 1.6))[..., None], talon)
    col = page.mixed(col, LINING * (0.7 + 0.2 * rel)[..., None], 0.7 * inside)
    col = page.mixed(col, EMBER * (0.7 + 0.15 * rel)[..., None], 0.7 * edge) * page.shade(surf)
    glow = np.maximum(0.05 * talon, 0.08 * edge)
    col, glow = tp.eyes(col, glow, surf, [made_by.EYE], EYE_R, GLASS, pupil=PUPIL, look=(0.0, 0.0, 1.0), shine=0.5)
    eye = m & (np.linalg.norm(surf.pos - np.asarray(made_by.EYE), axis=-1) < EYE_R)
    glow = np.where(eye, np.maximum(glow, 0.15), glow)  # (it catches what light there is, even in its own veil)
    return np.clip(col, 0, 1) * m[..., None], glow * m
