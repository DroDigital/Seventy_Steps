"""
Standard Shoggoth texture page (`page_base.png`): wet iridescent obsidian-black & petrol-green/indigo bubble tar,
suction-maw folds, and faintly self-luminous sickly green-yellow eye-pustules.
"""

from __future__ import annotations

import numpy as np

import shoggoth_body as bd
import shoggoth_kit as sk_kit

# Curated constellation of surface-snapped eye-pustules across front, crown, flanks, and rear
EYE_SPOTS = np.array([
    (-0.28, 1.92, 0.72, 1.25),
    (0.32, 1.78, 0.78, 1.20),
    (0.04, 2.26, 0.54, 1.15),
    (-0.56, 1.54, 0.66, 1.05),
    (0.60, 1.48, 0.68, 1.08),
    (-0.34, 2.42, 0.42, 0.92),
    (0.38, 2.34, 0.46, 0.95),
    (0.78, 1.92, 0.36, 0.95),
    (-0.76, 1.88, 0.34, 0.90),
    (-0.14, 1.66, 0.94, 0.95),
    (0.18, 2.00, 0.78, 0.90),
    (-0.52, 1.12, 0.88, 0.92),
    (0.48, 1.10, 0.86, 0.92),
    (0.88, 1.42, -0.18, 0.92),
    (-0.86, 1.44, -0.22, 0.92),
    (-0.02, 2.66, 0.18, 0.95),
    (0.44, 1.86, -0.72, 0.90),
    (-0.46, 1.82, -0.74, 0.90),
    (0.12, 2.18, -0.58, 0.88),
    (0.92, 0.96, 0.42, 0.82),
    (-0.90, 0.94, 0.44, 0.82),
    (0.02, 0.74, 1.18, 0.85),
], float)


def paint(surf, kit, skin, mod, sk):
    sx, sy = bd.scales()
    pod_idx = {sk.index(b) for b in bd.POD_BONES}
    return sk_kit.paint_shoggoth(
        surf, kit, bd.raw(), sx, sy, bd.maw_center(), bd.MAW_R, pod_idx, EYE_SPOTS, eye_radius=0.13
    )
