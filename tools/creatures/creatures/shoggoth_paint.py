"""
Standard Shoggoth texture page (`page_base.png`): unbroken wet iridescent obsidian-black & petrol-green/slate
protoplasmic mound, concealed dark crimson inner `mawThroat`, and 16 3D sickly greenish-yellow eye-pustules.
"""

from __future__ import annotations

import shoggoth_body as bd
import shoggoth_kit as sk_kit


def paint(surf, kit, skin, mod, sk):
    sx, sy = bd.scales()
    pod_idx = {sk.index(b) for b in bd.POD_BONES}
    eye_map = {sk.index(sp['name']): i for i, sp in enumerate(bd.EYE_SPECS)}
    throat_idx = sk.index('mawThroat')
    return sk_kit.paint_shoggoth(
        surf, kit, bd.raw(), sx, sy, pod_idx, bd.EYE_SPECS, eye_map, throat_idx
    )
