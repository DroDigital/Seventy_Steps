"""Texture pages (`paint` + `veils`) for the Swarm of Flying Polyps boss."""

from __future__ import annotations

import flying_polyp_boss_body as bd
import flying_polyp_kit as kit


def paint(surf, pkit, skin, mod, sk):
    pod_idx = {sk.index(b) for b in bd.pod_bones()}
    pad_idx = {sk.index(b) for b in bd.pad_bones()}
    xz_s, y_s = bd.scales()
    return kit.paint_polyp(
        surf, pkit, bd.whole(), xz_s, y_s,
        pod_idx, pad_idx, bd.siphon_pt(), bd.HEIGHT, bd.RADIUS,
    )


def veils(ribs, page):
    return kit.paint_veils(ribs, page, seed=31)
