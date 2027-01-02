"""
What is painted of Keziah Mason (docs/creature_models/keziah_mason.md): her body wears the generator's own picture, "her shapeless brown garments", the
creased and spotted old face with its "long nose, and shrivelled chin", the claws, the thin grey hair. The two things she holds were made by hand
(keziah_mason_held.py), and their matter is taken from what the generator made for others (wear_swatch.py, 2026-12-28): "a gleaming, grotesque-hafted knife",
its blade the steel of a spear of Leng, its haft the knotted wood of a torch from there, dark with handling; and "a queerly proportioned pale metal bowl
covered with curiously chased designs" (The Dreams in the Witch House), the beaten metal of the platter of Ib gone pale, chased all over in crooked flutes
that wind down it from a ring under the rim, as large as they can be told on a thing no wider than a hand. Nothing keeps its own light: her violet is the
death's and her realm's.
"""

from __future__ import annotations

import numpy as np

import biped_clay as anatomy
import tripo_paint as tp
import wear_swatch as swatch

STEEL = ('man_of_leng_spear', 90, (0.41, 0.61, 0.79, 0.97), 40)  # a leaf-shaped point, seen flat
WOOD = ('man_of_leng_torch', 0, (-0.035, 0.035, 0.06, 0.50), 90)
BEATEN = ('being_of_ib_platter', 0, (-0.2, 0.2, 0.32, 0.68), 0)  # the floor of it
SPEAR, TORCH, PLATTER = 0.50, 0.75, 0.40  # metres those would stand, as large as what is taken from them is laid here
BLADE = (0.520, 0.545, 0.575)  # "gleaming"
IRON = (0.260, 0.255, 0.250)
HAFT = (0.225, 0.150, 0.105)
PALE = (0.560, 0.550, 0.500)  # "pale metal"
GUARD = 0.050, 0.064  # how far along the knife from her grip its guard is (m)


def paint(surf, kit, skin_name, mod, sk):
    p, n, m = surf.pos, surf.nrm, surf.mask
    bone = np.array(sk.names)[surf.bone]
    knife, bowl = m & (bone == 'knife'), m & (bone == 'bowl')
    col = np.zeros(p.shape)
    own = m & ~knife & ~bowl
    col[own] = mod.made().colour(p[own])
    if knife.any():
        col[knife] = _knife(surf, mod, knife)[knife]
    if bowl.any():
        col[bowl] = _bowl(surf, mod, bowl)[bowl]
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)


def _shade(surf):
    return (0.55 + 0.5 * surf.ao)[..., None]


def _knife(surf, mod, on):
    grip, tip = np.array(mod.KNIFE[0]), np.array(mod.KNIFE[1])
    d = (tip - grip) / np.linalg.norm(tip - grip)
    along = (surf.pos - grip) @ d
    palm = anatomy.frame_of(mod.J, 'R')[2]
    u = palm - d * (palm @ d)
    edge = surf.nrm @ np.cross(d, u / np.linalg.norm(u))  # (toward the edge, or toward the back: keziah_mason_held.knife)
    steel = swatch.laid(surf, STEEL, SPEAR, tuple(d), seed=3, on=on, wide=0.03, even=0.5)
    bright = swatch.toned(steel, on, BLADE, contrast=1.35, hues=0.8) * np.where(edge > 0.1, 1.22, 0.86)[..., None]
    wood = swatch.toned(swatch.laid(surf, WOOD, TORCH, tuple(d), seed=5, on=on, wide=0.03, even=0.3), on, HAFT, contrast=1.3)
    out = np.where((along > GUARD[0] - 0.002)[..., None], swatch.toned(steel, on, IRON, contrast=1.3, hues=0.6), wood)
    return np.where((along > GUARD[1])[..., None], bright, out) * _shade(surf)


def _bowl(surf, mod, on):
    along, _, palm = anatomy.frame_of(mod.J, 'L')
    up, out = -along, -palm
    p = surf.pos - (np.array(mod.BOWL[0]) + out * 0.088)  # (from the midst of its mouth: keziah_mason_held.bowl)
    turn, down = np.arctan2(p @ np.cross(up, out) / 1.12, p @ out), np.clip(-(p @ up) / 0.058, 0.0, 1.0)
    within = np.einsum('hwc,hwc->hw', up * 0.03 - p, surf.nrm) < 0.0  # (its two walls were wound with their backs to one another)
    metal = swatch.toned(swatch.laid(surf, BEATEN, PLATTER, tuple(up), seed=4, on=on, wide=0.06, even=0.3), on, PALE, contrast=1.6, hues=0.2)
    round_ = np.cos(8.0 * turn + 5.5 * down + 1.1 * np.sin(3.0 * turn))  # (no flute quite like the next)
    chased = (0.60 + 0.42 * tp.ramp(-1.0, -0.25, round_) + 0.14 * tp.ramp(0.3, 1.0, round_)) * (1.0 - 0.45 * np.exp(-(((down - 0.17) / 0.06) ** 2)))
    chased = np.where(down < 0.10, 1.25, np.where(down > 0.93, 0.60, chased))
    return metal * np.where(within, 0.62 + 0.38 * chased * (1.0 - 0.35 * down), chased)[..., None] * _shade(surf)
