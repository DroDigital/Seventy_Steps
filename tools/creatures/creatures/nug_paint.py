"""
Nug's page (docs/creature_models/nug.md: "Give the ivory-pink hide weight. A vertical maw opens along the front. Preserve the dark red
interior"; "The deep red cleft needs a dark lip on either side so it still reads during the burst. Keep the pale knuckles distinct"):
the texture Tripo AI painted on the body it made (`a3`), found again on the baked mesh, its baked highlights drawn in; the warts, globe
eyes, hooked horns and black claws its own. The parts made apart (nug_tentacles.py: the tentacle `p1` on the crown's feelers and the
hung tentacles, the eye stalk `p2`) are drawn most of the way to the body's pink-ivory, their rings, black globe eyes and pale suckers
kept, and where each leaves the body it is the body's colour outright, so no seam shows. A stalk's great eye is a wet black ball (Tripo
painted it pale) with a little light of its own. The maw's inside is a deep wet red, and a dark lip runs down either side of the cleft.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

import nug_body as made_by
import nug_tentacles as parts

KNEE = 0.62  # Tripo baked its own light into the hide: lumas above this are drawn in
SOFT = 0.55
PULL = {'tentacle': 0.6, 'stalk': 0.5}  # how far each part's colour is drawn to the body's hide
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
    body = made_by.made()
    dressed = parts.dressed()
    m, p = surf.mask, surf.pos
    group = _groups(surf, sk)
    col = np.zeros(p.shape)
    own = m & (group < 0)
    col[own] = body.colour(p[own])
    lum = tp.luma(col)
    plain = own & (tp.reds(col) < 0.15) & (lum > np.percentile(lum[own], 40)) & (lum < np.percentile(lum[own], 85))
    hide = np.median(col[plain], axis=0)  # the body's pink-ivory: what the parts are drawn to
    glow = np.zeros(m.shape)
    made = m & (group >= 0)
    if made.any():
        src, t = dressed.source(sk, p[made], group[made])
        theirs = dressed.colour(sk, src, group[made])
        kinds = np.array([dressed.pieces(sk)[g]['kind'] for g in group[made]])
        out = theirs.copy()
        for kind, pull in PULL.items():
            at = kinds == kind
            if not at.any():
                continue
            light = tp.luma(theirs[at])
            rel = light / max(float(np.median(light)), 1e-3)
            toned = hide[None, :] * rel[:, None]
            keep = np.maximum(tp.ramp(0.55, 0.3, rel), tp.ramp(1.45, 2.2, rel))  # the black globe eyes, and the pale suckers
            mixed = theirs[at] + (toned - theirs[at]) * (pull * (1.0 - keep))[:, None]
            root = tp.ramp(ROOT[0], ROOT[1], t[at])[:, None]
            got = toned * (1.0 - root) + mixed * root
            if kind == 'stalk':
                eye = tp.ramp(EYE[0], EYE[1], t[at])
                wet = BLACK[None, :] * (0.7 + 0.6 * np.clip(rel, 0.0, 1.6))[:, None]
                got = got + (wet - got) * eye[:, None]
                idx = np.argwhere(made)[at]
                glow[idx[:, 0], idx[:, 1]] = 0.12 * eye * tp.ramp(1.1, 1.6, rel)
            out[at] = got
        col[made] = out
    lum = tp.luma(col)
    col = col * (np.where(lum > KNEE, KNEE + (lum - KNEE) * SOFT, lum) / np.maximum(lum, 1e-6))[..., None]
    flat = p[own]
    inside = np.zeros(m.shape)
    inside[own] = made_by.throat(flat)
    lum = tp.luma(col)
    wet = LINING[None, None, :] * (0.7 + 0.8 * lum / max(float(tp.luma(LINING)), 1e-3) * 0.25)[..., None]
    col = col + (wet - col) * (0.8 * inside)[..., None]
    rim = np.zeros(m.shape)
    rim[own] = _rim(flat)
    col = col + (LIP[None, None, :] * (0.8 + 0.4 * lum)[..., None] - col) * (0.75 * rim)[..., None]
    col *= (0.8 + 0.26 * surf.ao)[..., None]
    return np.clip(col, 0, 1) * m[..., None], glow * m
