"""
Mother Hydra's page (docs/creature_models/mother_hydra.md, Rework): the textures Tripo AI painted on her three parts, found again on
the baked mesh and brought to one hide. Her torso keeps its own colours (the dark scaled back, the bone-pale ribbed belly, the red
fins and frills: the sheet's Reference synthesis); the tendrils, made apart, are drawn most of the way to the torso's
dark hide, and the necks to the sea-green the tendrils then are, their own light and dark and mottling kept, their pale undersides and the reds of the necks' eyes and mouths their own,
and where each leaves her body it is her body's colour outright, so no seam shows. Her eyes are pale lidless balls with a wet light
on each that keeps a little light of its own, and the red of the necks' eyes and of their mouths keeps a little too (invented,
fitting: the sheet).

Since 2026-12-28 she wears the generator's own pictures (mother_hydra_wear.py), brought to one hide in mends/mother_hydra.py, her two eyes with them. Of this
page only the faint light in the red of the necks' heads is laid; the rest is only what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

import mother_hydra_body as torso
import mother_hydra_pieces as pieces

GLASS = np.array([0.82, 0.84, 0.78])  # her eyes: pale, no pupil (dead eyes of the deep)
EYE_R = 0.13  # each ball's size (m)
PULL = {'tendril': 0.45, 'neck': 0.6}  # how far each part's colour is drawn to one hide: a tendril's to the torso's, a neck's to the tendrils' teal as painted
ROOT = (0.04, 0.2)  # along a part from its root: where it is the torso's hide outright, and where its own colour is whole


def _groups(surf, sk):
    """The piece each texel lies on (mother_hydra_pieces.groups, told by the level's faces); pieces.BODY on her torso."""
    lod = surf.lod
    g = pieces.groups(sk, lod['pos'], lod['tris'])
    tri_g = g[lod['tris'][:, 0]]
    return np.where(surf.tri >= 0, tri_g[np.maximum(surf.tri, 0)], pieces.BODY)


def paint(surf, kit, skin_name, mod, sk):
    body = torso.made()
    m, p = surf.mask, surf.pos
    group = _groups(surf, sk)
    col = np.zeros(p.shape)
    own = m & (group == pieces.BODY)
    col[own] = body.colour(p[own])
    lum = tp.luma(col)
    dark = own & (lum < np.median(lum[own])) & (tp.reds(col) < 0.2)
    hide = np.median(col[dark], axis=0)  # the torso's dark hide: what her other parts are drawn to
    glow = np.zeros(m.shape)
    made = m & (group >= 0)
    if made.any():
        src, t = pieces.source(sk, p[made], group[made])
        theirs = pieces.colour(sk, src, group[made])
        kinds = np.array([pieces.pieces(sk)[g]['kind'] for g in group[made]])
        out = theirs.copy()
        to = hide
        for kind, pull in PULL.items():
            at = kinds == kind
            if not at.any():
                continue
            light = tp.luma(theirs[at])
            toned = to[None, :] * (light / max(float(np.median(light)), 1e-3))[:, None]
            red = tp.reds(theirs[at])
            keep = np.maximum(red, tp.ramp(1.5, 2.4, light / max(float(np.median(light)), 1e-3)))  # the reds, and the pale undersides and teeth
            mixed = theirs[at] + (toned - theirs[at]) * (pull * (1.0 - keep))[:, None]
            root = tp.ramp(ROOT[0], ROOT[1], t[at])[:, None]
            out[at] = (hide[None, :] * (light / max(float(np.median(light)), 1e-3))[:, None]) * (1.0 - root) + mixed * root
            if kind == 'tendril':  # (the necks are drawn to what the tendrils became, a little brighter: one sea-green of them all)
                plain = (red < 0.2) & (t[at] > ROOT[1])
                to = np.median(mixed[plain], axis=0) * 1.15
            if kind == 'neck':
                lit = np.zeros(int(at.sum()))
                lit[(red > 0.55) & (t[at] > 0.82)] = 0.4  # the necks' eyes, and the red of their mouths
                idx = np.argwhere(made)[at]
                glow[idx[:, 0], idx[:, 1]] = lit
        col[made] = out
    col *= (0.78 + 0.3 * surf.ao)[..., None]
    centres = [np.array(mod.ANCHORS[k][1]) - [0.0, 0.0, EYE_R * 0.6] for k in ('eyeL', 'eyeR')]
    col, glow = tp.eyes(col, glow, surf, centres, EYE_R, GLASS, None, shine=0.45)
    return np.clip(col, 0, 1) * m[..., None], glow * m
