"""
The eldritch Deep One's page (docs/creature_models/deep_one.md, "Its eldritch form"): the Deep One's own texture, as Tripo made it, highlights and all, found
again on the remodelled body and worked over with the tale's words: "their predominant colour was a greyish-green" (here an old one's, gone dark and mottled
as a toad's over the back and down the limbs), "though they had white bellies" (white, from the lip to the haunches), "mostly shiny and slippery" (its lights
kept, and the wet laid on), "but the ridges of their backs were scaly" (the keel's scales edged pale over dark), "palpitating gills" (Tripo's red), "their
long paws were webbed" (the webs' skin, thin and veined), and the "prodigious bulging eyes that never closed": a fish's, a wide dead pupil in a pale ring.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import tripo_paint as tp
from tripo_page import mixed, toward

GREEN = np.array([0.42, 0.46, 0.35])  # "a greyish-green"
DEEP = np.array([0.085, 0.105, 0.072])  # the toad's blotches, and the hollows between the scales
WHITE = np.array([0.86, 0.87, 0.80])  # "white bellies"
SCALE = np.array([0.42, 0.47, 0.37])  # the ridge's scale edges
WEB = np.array([0.40, 0.42, 0.30])
VEIN = np.array([0.36, 0.17, 0.15])
MOUTH = np.array([0.30, 0.07, 0.08])
RING = np.array([0.78, 0.74, 0.52])  # the eye's pale ring
PUPIL = np.array([0.012, 0.016, 0.018])
WET = np.array([0.93, 0.97, 0.95])


def _belly(p, n, bone, sk):
    """How much a point is the pale underside: the front of the trunk, the throat and under the jaw, and the insides of the thighs."""
    trunk = np.isin(bone, [sk.index(b) for b in ('hips', 'spine', 'chest', 'neck', 'throat', 'jaw')])
    thigh = np.isin(bone, [sk.index(b) for b in ('thighL', 'thighR')])
    ahead = tp.ramp(-0.05, 0.45, n[..., 2] - 0.35 * n[..., 1])
    within = tp.ramp(0.42, 0.30, np.abs(p[..., 0]))
    inner = tp.ramp(0.2, 0.7, -n[..., 0] * np.sign(p[..., 0]))
    return np.where(trunk, ahead * within * tp.ramp(-0.32, -0.08, p[..., 2]), 0.0) + np.where(thigh, 0.45 * inner * tp.ramp(0.62, 0.95, p[..., 1]), 0.0)


def _webs(p, n, m, body):
    """How far each point is from the body's own skin: the webs are what stands clear of it."""
    away = np.zeros(m.shape)
    away[m] = cKDTree(body.P[::3]).query(p[m])[0]
    return tp.ramp(0.006, 0.014, away)


def _eyes(col, glow, surf, eyes, size):
    p = surf.pos
    for s, c in eyes.items():
        d = p - np.asarray(c)
        r = np.linalg.norm(d, axis=-1)
        way = d / np.maximum(r[..., None], 1e-9)
        look = np.array([0.52 if s == 'L' else -0.52, 0.02, 1.0])
        look /= np.linalg.norm(look)
        off = np.degrees(np.arccos(np.clip(way @ look, -1.0, 1.0)))
        front = size * (1.0 + 0.14 * tp.ramp(75.0, 50.0, off))  # (the ball the generator made has a knob where it looks: that is the eye's too)
        ball = tp.ramp(front * 1.02, front * 0.97, r) * surf.mask
        lid = tp.ramp(size * 1.28, size * 1.02, r) * surf.mask * (1.0 - ball)
        col = mixed(col, col * 0.45, 0.8 * lid)
        ring = RING * (0.62 + 0.38 * tp.ramp(80.0, 40.0, off))[..., None]
        col = mixed(col, ring, ball)
        col = mixed(col, np.broadcast_to(PUPIL, col.shape), ball * tp.ramp(31.0, 27.0, off))
        light = look + [0.0, 0.40, 0.0]  # (one wet light, over the pupil's upper edge)
        wet = ball * tp.ramp(0.980, 0.987, way @ (light / np.linalg.norm(light)))
        col = mixed(col, np.broadcast_to(WET, col.shape), wet)
        glow = np.maximum(glow, 0.45 * wet)
        glow = np.maximum(glow, 0.06 * ball * tp.ramp(27.0, 31.0, off))
    return col, glow


def paint(surf, kit, skin, mod, sk):
    body = mod.made()
    m, p, n, bone = surf.mask, surf.pos, surf.nrm, surf.bone
    col = np.zeros(p.shape)
    raw = body.colour(p[m])
    col[m] = raw
    red = tp.reds(col)
    lum = tp.luma(col)
    middle = float(np.median(lum[m]))
    tone = np.clip(lum / middle, 0.25, 2.6)

    # the hide: greyish-green, each of Tripo's lights and darks kept
    hide = toward(col, GREEN, 0.86)
    toad = kit.noise(5.5, 41, 3) * 0.6 + kit.noise(17.0, 42, 2) * 0.4  # a toad's blotches, large and small
    belly = np.clip(_belly(p, n, bone, sk), 0.0, 1.0) * m
    dorsal = 1.0 - belly
    hide = hide * (0.78 + 0.22 * belly)[..., None]
    hide = mixed(hide, DEEP * tone[..., None] ** 1.1 * 1.5, 0.72 * tp.ramp(0.49, 0.58, toad) * dorsal)
    # the white belly
    hide = mixed(hide, WHITE * (0.45 * np.clip(0.25 + 0.62 * tone, 0.25, 1.2))[..., None], 0.78 * belly)
    # the ridge of the back: the scales' edges pale over the dark between them
    ridge = tp.ramp(0.24, 0.05, np.abs(p[..., 0])) * tp.ramp(0.1, -0.35, n[..., 2]) * np.isin(bone, [sk.index(b) for b in ('neck', 'chest', 'spine', 'hips')])
    hide = mixed(hide, SCALE * np.minimum(tone, 1.3)[..., None], 0.6 * ridge * tp.ramp(0.95, 1.35, tone))
    hide = mixed(hide, np.broadcast_to(DEEP, hide.shape), 0.55 * ridge * tp.ramp(0.95, 0.6, tone))
    # the gills' and the mouth's reds as Tripo made them, richer
    grey = tp.luma(col)[..., None]
    blood = np.clip(grey + (col - grey) * 1.25, 0.0, 1.0) * 1.12
    frills = red * tp.ramp(0.10, 0.2, np.abs(p[..., 0])) * tp.ramp(1.40, 1.5, p[..., 1])
    out = mixed(hide, blood, frills)
    lips = tp.ramp(1.55, 1.60, p[..., 1]) * tp.ramp(1.70, 1.66, p[..., 1]) * tp.ramp(0.30, 0.38, p[..., 2]) * tp.ramp(0.55, 0.30, tone)
    out = mixed(out, np.broadcast_to(MOUTH, out.shape), 0.75 * lips)
    # the webs: a thin skin, lit through, with its veins
    web = _webs(p, n, m, body) * np.isin(bone, [sk.index(b + s) for b in ('hand', 'th', 'f1', 'f2', 'foot', 'toe') for s in 'LR'])
    vein = tp.ramp(0.035, 0.0, np.abs(kit.noise(26.0, 43, 2) - 0.5))
    skin_ = WEB * (0.75 + 0.5 * kit.noise(40.0, 44, 2))[..., None]
    out = mixed(out, mixed(skin_, np.broadcast_to(VEIN, out.shape), 0.6 * vein), web)
    out *= (0.72 + 0.36 * surf.ao)[..., None]
    glow = np.zeros(m.shape)
    out, glow = _eyes(out, glow, surf, mod.EYES, mod.EYE_R)
    return np.clip(out, 0, 1) * m[..., None], glow * m
