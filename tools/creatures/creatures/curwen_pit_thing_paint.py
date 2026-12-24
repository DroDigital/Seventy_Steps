"""
The Thing in Curwen's Pits: its page (docs/creature_models/curwen_pit_thing.md). The flesh wears the texture Tripo AI painted on the body it made, as it
was made (tripo_page.py; the author, 2026-12-24): old grey flesh dusted bluish with the salts it was raised from, the raw pink of the folds and the lips,
the yellow teeth. The light painted into it is evened and it is laid dark ("something dark"); its blue alone goes part of the way to grey, for the moon lays
its own over it. Tripo's two round eyes, pressed back into the hide (curwen_pit_thing_body.py), are painted over with the hide about them; the sheet's
three are painted where eyes should not be (`eyeA` high on its left, `eyeB`, `eyeC` low together on its right: invented, fitting), small, milky and
yellowed, with a faint light of their own so they read in the dark of the pit. The stump takes the hide nearest it, its swollen end pinker. The well's lip
is made in code, and so is its paint: old brick, dark red and soot-grey in courses, its mortar dark, its top worn paler; the shaft's face going down into
the dark, and its mouth black.
"""

from __future__ import annotations

import numpy as np

import curwen_pit_thing_body as made_by
import curwen_pit_thing_well as well
import tripo_page as page
import tripo_paint as tp

MIDDLE = 0.18  # the flesh's middle brightness: dark, its folds told
ASH = np.array([0.34, 0.33, 0.32])  # the grey its blue is dulled toward
DULL = 0.6
SWOLLEN = np.array([0.42, 0.24, 0.24])  # the stump's end
EYE = 0.034  # each wrong eye's radius (m)
GLASS = np.array([0.62, 0.58, 0.40])  # milky, yellowed
PUPIL = np.array([0.08, 0.05, 0.04])
BRICK = np.array([0.36, 0.17, 0.12])
SOOT = np.array([0.2, 0.18, 0.17])
MORTAR = np.array([0.16, 0.15, 0.14])
COURSE, LENGTH = 0.075, 0.23  # a brick's height and length (m)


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
    fine = kit.noise(40.0, seed=5, octaves=2)
    col, raw = page.worn(surf, lambda p, n: body.colour(p), MIDDLE, share=0.55, knee=1.5, top=2.3, where=flesh)
    col = page.toward(col, ASH, DULL * (1.0 - np.clip(tp.reds(raw) * 4.0, 0, 1)))  # (the pink in the folds kept)
    if stump.any():  # the hide nearest it, darker, its end pinker
        a, b = (np.asarray(v, float) for v in well.STUMP)
        t = np.clip(((pos[stump] - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)
        col[stump] = page.toward(col[stump] * 0.85, SWOLLEN, 0.6 * tp.ramp(0.55, 1.0, t))
    for e in _tripo_eyes():  # Tripo's eyes painted over with the hide about them
        d = np.linalg.norm(pos - e, axis=-1)
        ring = flesh & (d > made_by.EYE_R * made_by.K * 1.4) & (d < made_by.EYE_R * made_by.K * 2.0)
        hide = col[ring].mean(0) if ring.any() else ASH * 0.5
        over = flesh & (d < made_by.EYE_R * made_by.K * 1.4)
        k = tp.ramp(made_by.EYE_R * made_by.K * 1.4, made_by.EYE_R * made_by.K * 1.05, d)
        col = np.where(over[..., None], col + (hide * (0.9 + 0.2 * fine[..., None]) - col) * k[..., None], col)
    col = np.where(lip[..., None], _bricks(pos, nrm, fine), col)
    dark = lip & (pos[..., 1] < well.TOP - 0.005) & (np.hypot(pos[..., 0], pos[..., 2]) < well.INNER + 0.005)
    col = np.where(dark[..., None], col * tp.ramp(well.DARK, well.TOP, pos[..., 1])[..., None] * 0.6, col)  # the shaft's face into the dark
    mouth = lip & (np.abs(pos[..., 1] - well.DARK) < 0.003) & (np.hypot(pos[..., 0], pos[..., 2]) < well.INNER - 0.002)
    col = np.where(mouth[..., None], np.array([0.012, 0.01, 0.01]), col)  # and its mouth black
    col *= page.shade(surf)
    glow = np.zeros(m.shape)
    centres = [np.asarray(mod.ANCHORS[k][1], float) for k in ('eyeA', 'eyeB', 'eyeC')]
    col, glow = tp.eyes(col, glow, surf, centres, EYE, GLASS, pupil=PUPIL, look=(0.0, 0.3, 0.95), shine=0.35)
    for c in centres:  # a faint light of their own
        d = np.linalg.norm(pos - c, axis=-1)
        glow = np.where(m & (d < EYE), np.maximum(glow, 0.22 * tp.ramp(EYE, EYE * 0.4, d)), glow)
    return np.clip(col, 0, 1) * m[..., None], glow * m
