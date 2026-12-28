"""
The Thing in Curwen's Pits: its page (docs/creature_models/curwen_pit_thing.md). The texture Tripo AI painted on the body it made from
the sheet's words (dark grey old flesh dusted bluish-grey, wet pink in the folds), found again on the baked mesh and held a little
darker ("something dark"). Tripo's two round eyes, pressed back into the hide (curwen_pit_thing_body.py), are painted over with the hide
about them; the sheet's three are painted where eyes should not be (`eyeA` high on its left, `eyeB`, `eyeC` low together on its
right: invented, fitting), small, milky and yellowed, with a faint light of their own so they read in the dark of the pit. The stump
wears the wrinkled hide of the shoulder above it, and on its swollen end the raw flesh of the belly (2026-12-28, wear_swatch.py). The well's lip: old brick, dark red and soot-grey in courses, its mortar
dark, its top worn paler; the shaft's face going down into the dark, and its mouth black.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp
import wear_swatch as swatch

import curwen_pit_thing_body as made_by
import curwen_pit_thing_well as well

EYE = 0.034  # each wrong eye's radius (m)
GLASS = np.array([0.74, 0.7, 0.5])  # milky, yellowed
PUPIL = np.array([0.08, 0.05, 0.04])
BRICK = np.array([0.36, 0.17, 0.12])
SOOT = np.array([0.2, 0.18, 0.17])
MORTAR = np.array([0.16, 0.15, 0.14])
COURSE, LENGTH = 0.075, 0.23  # a brick's height and length (m)
HIDE = ('curwen_pit_thing', -90, (-0.160, 0.000, 0.560, 0.720), 0)  # the wrinkled hide of its right shoulder
FLESH = ('curwen_pit_thing', 20, (-0.060, 0.080, 0.240, 0.400), 0)  # and the raw flesh of its belly


def _tripo_eyes():
    """Tripo's two eyes' middles, placed: the frontmost point made at each (x, y)."""
    b = made_by.made()
    out = []
    for x, y in made_by.EYES:
        near = np.nonzero(np.hypot(b.raw[:, 0] - x, b.raw[:, 1] - y) < 0.02)[0]
        out.append(b.P[near[np.argmax(b.raw[near, 2])]])
    return out


def _bricks(pos, nrm, noise):
    """The lip's courses of brick by height and the way round (its top laid in a ring of headers), the mortar between."""
    ang = np.arctan2(pos[..., 0], pos[..., 2])
    r = np.hypot(pos[..., 0], pos[..., 2])
    top = nrm[..., 1] > 0.6
    row = np.floor((pos[..., 1] - well.FOOT) / COURSE)
    along = ang * np.where(top, well.OUTER, r) / np.where(top, 0.11, LENGTH) + 0.5 * (row % 2)
    across = np.where(top, (r - well.INNER) / (well.OUTER - well.INNER), (pos[..., 1] - well.FOOT) / COURSE - row)
    seam = np.minimum(np.abs(along - np.round(along)), 0.5)
    joint = (seam < 0.06) | (np.where(top, 0.0, np.minimum(across, 1 - across)) < 0.08)
    which = np.sin(np.floor(along) * 12.9898 + row * 78.233) * 43758.5453
    pick = which - np.floor(which)
    col = BRICK + (SOOT - BRICK) * (0.25 + 0.6 * pick)[..., None]
    col = col * (0.85 + 0.3 * noise)[..., None]
    col = np.where(top[..., None], col * 1.15 + 0.03, col)  # (the top worn paler)
    return np.where(joint[..., None], MORTAR * (0.8 + 0.3 * noise)[..., None], col)


def paint(surf, kit, skin_name, mod, sk):
    m = surf.mask
    pos, nrm = surf.pos, surf.nrm
    bone = np.array(sk.names)[surf.bone]
    lip = m & (bone == 'root')
    stump = m & (bone == 'stump')
    flesh = m & ~lip
    body = made_by.made()
    col = np.zeros(pos.shape)
    col[flesh] = body.colour(pos[flesh])
    fine = kit.noise(40.0, seed=5, octaves=2)
    lum = tp.luma(col)[..., None]
    wet = np.clip(tp.reds(col) * 4.0, 0, 1)[..., None]  # the pink in the folds kept
    dull = lum + (col - lum) * 0.7  # the salts' blue dulled toward grey
    col = np.where(flesh[..., None], (col + (dull - col) * (1 - wet)) * (0.66 + 0.16 * wet), col)  # "something dark"
    for e in _tripo_eyes():  # Tripo's eyes painted over with the hide about them
        d = np.linalg.norm(pos - e, axis=-1)
        ring = flesh & (d > made_by.EYE_R * made_by.K * 1.4) & (d < made_by.EYE_R * made_by.K * 2.0)
        hide = col[ring].mean(0) if ring.any() else np.array([0.3, 0.3, 0.32])
        over = flesh & (d < made_by.EYE_R * made_by.K * 1.4)
        k = tp.ramp(made_by.EYE_R * made_by.K * 1.4, made_by.EYE_R * made_by.K * 1.05, d)
        col = np.where(over[..., None], col + (hide * (0.9 + 0.2 * fine[..., None]) - col) * k[..., None], col)
    if stump.any():  # "the deficiencies were of the most surprising sort": a limb that stops, wrinkled hide as far as the knot, raw at its end
        a, b = (np.asarray(v, float) for v in well.STUMP)
        t = ((pos - a) @ (b - a)) / ((b - a) @ (b - a)) + 0.22 * (kit.noise(16.0, seed=9) - 0.5)
        hide = swatch.laid(surf, HIDE, mod.HEIGHT, b - a, seed=1, on=stump, wide=0.12)
        raw = swatch.laid(surf, FLESH, mod.HEIGHT, b - a, seed=2, on=stump, wide=0.10)
        col = np.where(stump[..., None], hide + (raw - hide) * tp.ramp(0.62, 0.86, t)[..., None], col)
    col = np.where(lip[..., None], _bricks(pos, nrm, fine), col)
    dark = lip & (pos[..., 1] < well.TOP - 0.005) & (np.hypot(pos[..., 0], pos[..., 2]) < well.INNER + 0.005)
    col = np.where(dark[..., None], col * tp.ramp(well.DARK, well.TOP, pos[..., 1])[..., None] * 0.6, col)  # the shaft's face into the dark
    mouth = lip & (np.abs(pos[..., 1] - well.DARK) < 0.003) & (np.hypot(pos[..., 0], pos[..., 2]) < well.INNER - 0.002)
    col = np.where(mouth[..., None], np.array([0.012, 0.01, 0.01]), col)  # and its mouth black
    col *= (0.75 + 0.3 * surf.ao)[..., None]
    glow = np.zeros(m.shape)
    centres = [np.asarray(mod.ANCHORS[k][1], float) for k in ('eyeA', 'eyeB', 'eyeC')]
    col, glow = tp.eyes(col, glow, surf, centres, EYE, GLASS, pupil=PUPIL, look=(0.0, 0.3, 0.95), shine=0.35)
    for c in centres:  # a faint light of their own
        d = np.linalg.norm(pos - c, axis=-1)
        glow = np.where(m & (d < EYE), np.maximum(glow, 0.22 * tp.ramp(EYE, EYE * 0.4, d)), glow)
    return np.clip(col, 0, 1) * m[..., None], glow * m
