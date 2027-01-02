"""
Yeb's page (docs/creature_models/yeb.md: "Run the dark ridges down the 1024 px page, preserving a thin warm edge where each plate opens
onto the red interior. Keep the tip of each working limb readable against the floor through the veil"; "one small eye per recipe"): the
texture Tripo AI painted on the pod it made (`a2`), found again on the baked mesh, its baked highlights drawn in, so the black of its wet
ridged shell is its own. The cleft's inside is a deep wet red, and a thin ember edge runs down either lip where the plates part on it,
lit a little of itself (its sprite's palette burns: data/creatureFx.ts). In the cleft one lidless eye, pale ember-gold with a dark pupil
and a wet light (Tripo left it the cleft's own dark red). The parts made apart (yeb_limbs.py: the tendril `p1` on the four supports and
the two lashes, the skirt's whip `p3`, the trunk `r1`) are drawn most of the way to the shell's black, their ridges kept, and where each
leaves the root it is the body's colour outright, so no seam shows; each support's and lash's talon is a pale horn with a faint light of
its own, readable on the floor and in the veil.

Since 2026-12-28 it wears the generator's own pictures, and its eye and the wet red about it are theirs, lit as they are (yeb_wear.py,
mends/yeb.py). Of this page only the faint light on the talons is laid; the rest is only what build.py lays on the undressed model, and
wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

import yeb_body as made_by
import yeb_limbs as parts

KNEE = 0.5  # Tripo baked its own light into the shell: lumas above this are drawn in
SOFT = 0.5
PULL = {'tendril': 0.65, 'whip': 0.6, 'trunk': 0.55}  # how far each part's colour is drawn to the shell's black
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
    m, p = surf.mask, surf.pos
    group = _groups(surf, sk)
    col = np.zeros(p.shape)
    own = m & (group < 0)
    col[own] = made_by.colour(p[own])
    lum = tp.luma(col)
    plain = own & (tp.reds(col) < 0.15) & (lum > np.percentile(lum[own], 30)) & (lum < np.percentile(lum[own], 80))
    shell = np.median(col[plain], axis=0)  # the shell's black: what the parts are drawn to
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
            toned = shell[None, :] * np.clip(rel, 0.0, 3.0)[:, None]
            mixed = theirs[at] + (toned - theirs[at]) * pull
            root = tp.ramp(ROOT[0], ROOT[1], t[at])[:, None]
            got = toned * (1.0 - root) + mixed * root
            if kind == 'tendril':
                talon = tp.ramp(TALON[0], TALON[1], t[at])
                horn = HORN[None, :] * (0.6 + 0.5 * np.clip(rel, 0.0, 1.6))[:, None]
                got = got + (horn - got) * talon[:, None]
                idx = np.argwhere(made)[at]
                glow[idx[:, 0], idx[:, 1]] = 0.05 * talon
            out[at] = got
        col[made] = out
    lum = tp.luma(col)
    col = col * (np.where(lum > KNEE, KNEE + (lum - KNEE) * SOFT, lum) / np.maximum(lum, 1e-6))[..., None]
    flat = p[own]
    inside, edge = np.zeros(m.shape), np.zeros(m.shape)
    inside[own], edge[own] = _lips(flat)
    lum = tp.luma(col)
    wet = LINING[None, None, :] * (0.75 + 1.5 * lum)[..., None]
    col = col + (wet - col) * (0.85 * inside)[..., None]
    warm = EMBER[None, None, :] * (0.7 + 1.2 * lum)[..., None]
    col = col + (warm - col) * (0.7 * edge)[..., None]
    glow = np.maximum(glow, 0.08 * edge)
    col *= (0.8 + 0.26 * surf.ao)[..., None]
    col, glow = tp.eyes(col, glow, surf, [made_by.EYE], EYE_R, GLASS, pupil=PUPIL, look=(0.0, 0.0, 1.0), shine=0.5)
    eye = m & (np.linalg.norm(p - np.asarray(made_by.EYE), axis=-1) < EYE_R)
    glow = np.where(eye, np.maximum(glow, 0.15), glow)  # (it catches what light there is, even in its own veil)
    return np.clip(col, 0, 1) * m[..., None], glow * m
