"""
The bhole's page (docs/creature_models/dhole.md): the texture Tripo AI painted on the worm it made from the sheet's words, found again on the laid
body and worn as it was made (tripo_page.py; the author, 2026-12-24): the "bleached, viscous" skin, its folds and its cuts, the lip and the mouth's
inside, a pale bruised grey that goes dark with the depth. The light painted into it is evened (Tripo lit one side a warm white and the other a cold
blue, and left the ring's underside nearly black) and its highlights are held: at paper white the moon blew it out to a lamp. Put right by the sheet's
words: the hide goes part of the way to one "dead grey-white". Laid over it: a faint yellow in the folds, a little of the vale's grey dust where it
lies along the ground, and the wet lights drawn out along its back ("wet highlights painted in the texture (never a light)"). Nothing pink, no glow.
"""

from __future__ import annotations

import numpy as np

import dhole_body as made
import tripo_page as page
import tripo_paint as tp

MIDDLE = 0.37  # bleached: the palest thing in its vale, and still a hide and not a lamp by the moon
DEAD = np.array([0.72, 0.71, 0.67])  # "a dead grey-white"
FOLD = np.array([0.70, 0.62, 0.40])  # "a faint yellow in the folds"
DUST = np.array([0.24, 0.235, 0.22])  # what it lies on
WET = np.array([0.62, 0.63, 0.61])  # the slime's lights


def paint(surf, kit, skin, mod, sk):
    m, p, n = surf.mask, surf.pos, surf.nrm
    col, _ = page.worn(surf, lambda q, _: made.colour(q), MIDDLE, reach=0.9, share=0.7, knee=1.2, top=1.5)
    col = page.toward(col, DEAD, 0.6)
    P, N = p[m], n[m]
    line = made.line()
    s, _ = line.near(P)
    off = P - line.at(s)
    side, belly = (np.einsum('ij,ij->i', off, made._unit(line.at(s, k))) for k in ('Al', 'Bl'))
    round_ = np.arctan2(side, -belly)  # 0 along its back
    c, ao = col[m], surf.ao[m]

    def mist(scale, seed):
        return np.asarray(kit.noise(scale, seed=seed))[m]
    stain = made.smooth(0.5, 0.74, mist(2.3, 41)) * made.smooth(0.9, -0.2, np.cos(round_))  # (yellowed, where it is not licked clean: its sides)
    crease = np.clip((0.85 - tp.luma(c) / MIDDLE) / 0.3, 0.0, 1.0)
    fold = np.clip(crease + np.clip((0.85 - ao) / 0.28, 0.0, 1.0), 0.0, 1.0)
    c = page.toward(c, FOLD, np.clip(0.6 * fold + 0.3 * stain, 0.0, 0.7))
    low = made.smooth(0.15, -0.7, N[:, 1]) * made.smooth(0.6, 0.12, P[:, 1])
    c = c + (DUST - c) * (0.7 * low)[:, None]
    # wet lights: long streaks down its back, where the slime lies thickest, and beads of it; none in its mouth
    streak = 0.5 + 0.5 * np.sin(5.0 * round_ + 2.4 * mist(1.1, 11) * np.pi + 0.9 * s) * (0.4 + 0.6 * mist(2.6, 17))
    back = made.smooth(-0.1, 0.75, np.cos(round_)) * made.smooth(-0.2, 0.5, N[:, 1])
    beads = made.smooth(0.72, 0.84, mist(7.0, 23))
    wet = np.clip(back * made.smooth(0.6, 0.92, streak) * 0.9 + 0.45 * beads * made.smooth(-0.1, 0.5, N[:, 1]), 0.0, 1.0) * (1.0 - fold)
    wet = wet * made.smooth(-0.1, 0.3, np.einsum('ij,ij->i', N, made._unit(off)))
    c = c + (WET - c) * (0.6 * wet)[:, None]
    col[m] = c
    col *= page.shade(surf)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
