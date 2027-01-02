"""
The bhole's page (docs/creature_models/dhole.md): Tripo's own skin, found again on the laid body, its baked light and shade taken out of it
(it was painted lit from one side, and the ring's underside nearly black) and only its fine folds kept, over what the tale and the sheet
have: "bleached, viscous", a dead grey-white, a faint yellow in the folds, a little of the vale's grey dust where it lies along the ground,
wet lights drawn out along its back, and inside the mouth a pale bruised grey that goes dark with the depth. Nothing pink, no glow.

Since 2026-12-28 it wears the generator's own picture (dhole_wear.py, mends/dhole.py), and of this page nothing is seen: it is only what
build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import dhole_body as made
import tripo_paint as tp

PALE = np.array([0xd3, 0xd0, 0xc5]) / 255  # bleached
DEAD = np.array([0xb0, 0xaf, 0xa9]) / 255  # and the greyer blotches in it
FOLD = np.array([0xb4, 0xa4, 0x70]) / 255  # the faint yellow
UNDER = np.array([0x9a, 0x96, 0x8c]) / 255  # what it lies on, dulled with dust
WET = np.array([0xf1, 0xf2, 0xee]) / 255
RIM = np.array([0xc6, 0xc2, 0xb8]) / 255  # the lip, thin and moist
BRUISE = np.array([0x8a, 0x88, 0x90]) / 255  # just inside it
DARK = np.array([0x14, 0x13, 0x17]) / 255  # and down its throat
LEVEL = (0.66, 0.84)  # how bright the page is laid, dry and where it is wet: at paper white the moon blew it out to a lamp (its middle 0.76, where the snow-white Beast in the Cave's is 0.47)
NEAR = 220  # texels about a texel whose mean its own shade is told from (a hand's breadth or so)


def _fine(lum, points):
    """Each point's shade against the mean about it: the folds, without the light they were painted in."""
    tree = cKDTree(points)
    mean = np.zeros(len(points))
    for at in range(0, len(points), 4000):
        mean[at:at + 4000] = lum[tree.query(points[at:at + 4000], k=min(NEAR, len(points)))[1]].mean(1)
    return lum / np.maximum(mean, 1e-3)


def paint(surf, kit, skin, mod, sk):
    m, p, n = surf.mask, surf.pos, surf.nrm
    P, N = p[m], n[m]
    line = made.line()
    s, _ = line.near(P)
    off = P - line.at(s)
    out = made._unit(off)
    round_ = np.arctan2(np.einsum('ij,ij->i', off, made._unit(line.at(s, 'Al'))), -np.einsum('ij,ij->i', off, made._unit(line.at(s, 'Bl'))))  # 0 along its back
    ao = surf.ao[m]
    fine = np.clip(_fine(tp.luma(made.colour(P)), P), 0.55, 1.35)
    fine = np.where(fine < 1.0, 1.0 + 0.7 * (fine - 1.0), fine)  # (the darkest are drawn as cuts: let up, they are folds)

    def mist(scale, seed):
        return np.asarray(kit.noise(scale, seed=seed))[m]
    blotch = made.smooth(0.42, 0.66, mist(1.7, 3))
    col = PALE + (DEAD - PALE) * (0.75 * blotch)[:, None]
    stain = made.smooth(0.5, 0.74, mist(2.3, 41)) * made.smooth(0.9, -0.2, np.cos(round_))  # (yellowed, where it is not licked clean: its sides)
    crease = np.clip((0.97 - fine) / 0.25, 0.0, 1.0)
    fold = np.clip(0.85 * crease + 1.0 * np.clip((0.85 - ao) / 0.28, 0.0, 1.0), 0.0, 1.0)
    col = col + (FOLD - col) * np.clip(0.72 * fold + 0.3 * stain, 0.0, 0.85)[:, None]
    low = made.smooth(0.15, -0.7, N[:, 1]) * made.smooth(0.6, 0.12, P[:, 1])
    col = col + (UNDER - col) * (0.8 * low)[:, None]
    col = col * (0.4 + 0.6 * fine)[:, None]

    # wet lights: long streaks down its back, where the slime lies thickest, and beads of it
    streak = 0.5 + 0.5 * np.sin(5.0 * round_ + 2.4 * mist(1.1, 11) * np.pi + 0.9 * s) * (0.4 + 0.6 * mist(2.6, 17))
    back = made.smooth(-0.1, 0.75, np.cos(round_)) * made.smooth(-0.2, 0.5, N[:, 1])
    beads = made.smooth(0.72, 0.84, mist(7.0, 23))
    wet = np.clip(back * made.smooth(0.6, 0.92, streak) * 0.9 + 0.45 * beads * made.smooth(-0.1, 0.5, N[:, 1]), 0.0, 1.0) * (1.0 - fold)
    col = col + (WET - col) * (0.75 * wet)[:, None]

    # the mouth: what faces inward there is its inside
    deep = line.lip - s
    across = np.linalg.norm(off, axis=1) / np.maximum(line.half(s), 1e-3)
    inside = np.maximum(made.smooth(-0.1, 0.8, -np.einsum('ij,ij->i', N, out)), made.smooth(0.72, 0.6, across)) * made.smooth(3.2, 2.6, deep)
    throat = BRUISE + (DARK - BRUISE) * made.smooth(0.02, 0.36, deep)[:, None]
    throat = throat * (0.82 + 0.3 * mist(5.0, 31))[:, None]
    rim = made.smooth(0.14, 0.0, deep) * (1.0 - inside)
    col = col + (RIM - col) * (0.6 * rim)[:, None]
    col = col + (throat - col) * inside[:, None]
    col = col * (0.70 + 0.32 * ao)[:, None]
    page = np.zeros(p.shape)
    level = LEVEL[0] + (LEVEL[1] - LEVEL[0]) * wet * (1.0 - inside)
    page[m] = np.clip(col * level[:, None], 0.0, 1.0)
    return page, np.zeros(m.shape)
