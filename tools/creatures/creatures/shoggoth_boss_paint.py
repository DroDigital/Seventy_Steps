"""
Elder Shoggoth texture page (`page_base.png`, 1024 px): towering black-tar iridescent protoplasm with petrol-green &
deep indigo ridge sheen, cavernous dark folded maw, and myriads of faint greenish-yellow eye-pustules.
"""

from __future__ import annotations

import numpy as np

import shoggoth_boss_body as bd
import shoggoth_kit as sk_kit

EYE_SPOTS = np.array([
    (-0.55, 4.15, 1.55, 1.30),
    (0.62, 3.85, 1.65, 1.25),
    (0.08, 4.95, 1.15, 1.20),
    (-1.18, 3.35, 1.45, 1.10),
    (1.22, 3.25, 1.42, 1.10),
    (-0.72, 5.22, 0.92, 1.00),
    (0.76, 5.08, 0.96, 1.00),
    (1.62, 4.05, 0.72, 1.00),
    (-1.58, 3.98, 0.70, 1.00),
    (-0.30, 3.52, 2.02, 1.00),
    (0.36, 4.25, 1.65, 0.95),
    (-1.05, 2.38, 1.95, 0.95),
    (1.02, 2.32, 1.92, 0.95),
    (-1.82, 2.85, 0.85, 0.95),
    (1.85, 2.75, 0.82, 0.95),
    (-0.02, 5.82, 0.55, 1.05),
    (1.88, 2.95, -0.35, 0.95),
    (-1.86, 3.02, -0.42, 0.95),
    (1.15, 3.72, -1.35, 0.92),
    (-1.12, 3.65, -1.38, 0.92),
    (0.18, 4.78, -1.25, 0.95),
    (-0.42, 4.35, -1.45, 0.90),
    (0.95, 1.55, 2.15, 0.85),
    (-0.92, 1.58, 2.12, 0.85),
    (2.15, 1.85, 0.45, 0.85),
    (-2.12, 1.82, 0.48, 0.85),
    (1.48, 4.65, 0.15, 0.85),
    (-1.45, 4.62, 0.12, 0.85),
    (0.45, 5.65, -0.35, 0.88),
    (-0.48, 5.58, -0.32, 0.88),
    (0.04, 1.25, 2.55, 0.90),
    (-1.55, 2.15, -1.48, 0.88),
], float)


def paint(surf, kit, skin, mod, sk):
    sx, sy = bd.scales()
    pod_idx = {sk.index(b) for b in bd.POD_BONES}
    return sk_kit.paint_shoggoth(
        surf, kit, bd.raw(), sx, sy, bd.maw_center(), bd.MAW_R, pod_idx, EYE_SPOTS, eye_radius=0.18
    )
