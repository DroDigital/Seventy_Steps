"""
The standard Flying Polyp's page (docs/creature_models/flying_polyp.md; its own texture again, 2026-12-24): the smoked violet flesh Tripo AI made it
in, evened. Its violet is let down (`RICH`), for at its own strength the night's grade takes it for an unearthly light and keeps it a neon's. The
feelers it puts out and the pads it stands on were made here (flying_polyp_kit.py): they keep their own lights and the pads' pale rims, in the body's
own colour.

Since 2026-12-28 it wears the generator's own picture (wear.py), its violet at its full strength. Of this page only the feelers and the pads are
seen, and the veils'; the rest is only what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import flying_polyp_body as bd
import flying_polyp_kit as kit
import tripo_page as page_
from tripo_colours import luma
from tripo_match import cast

MIDDLE, RICH = 0.19, 0.42
VIOLET = np.array([1.04, 0.92, 1.22])  # what its indigo is swung a little to ("smoky dark charcoal-violet"): at that strength it went blue by moon


def paint(surf, pkit, skin, mod, sk):
    pods, pads = {sk.index(b) for b in bd.pod_bones()}, {sk.index(b) for b in bd.pad_bones()}
    across, up = bd.scales()
    laid, glow = kit.paint_polyp(surf, pkit, bd.whole(), across, up, pods, pads, bd.siphon_pt(), bd.HEIGHT, bd.RADIUS)
    made = surf.mask & np.isin(surf.bone, list(pods | pads))
    col, _ = page_.worn(surf, lambda p, n: bd.whole().colour(p / [across, up, across]), MIDDLE, 0.40, 0.4, 1.5, 2.2, RICH, where=surf.mask & ~made)
    col = page_.toward(col, VIOLET, 0.5)
    col[made] = cast(col[surf.mask & ~made]) * luma(laid[made])[:, None]
    return np.clip(col * page_.shade(surf), 0.0, 1.0), glow


def veils(ribs, page):
    return kit.paint_veils(ribs, page, seed=23)
