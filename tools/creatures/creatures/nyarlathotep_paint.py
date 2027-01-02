"""
The Black Pharaoh's page (docs/creature_models/nyarlathotep.md, Phase 20e): the colours Tripo AI made each piece with, found again where the piece was laid
(shells.py `coloured`; the author's rule, docs/DECISIONS.md 2026-12-24), its highlights and the dark beside them left in, and the pieces brought to one look: one brown skin
from the face to the finger ends, linen near white and never white. Laid over that, only what the tale asks. The pshent, which was made white and red, is
"golden" and "glowed with inherent light": its own light and dark kept, all of it turned to gold, the white crown's paler and the red crown's redder, and lit
of itself. Behind the face there is nothing, and it is dark. The glass has a light in it.

Since 2026-12-28 he wears the generator's own pictures (mends/nyarlathotep.py), the gold of the pshent in them and lit there (nyarlathotep_wear.py). Of this
page only the light in the glass is seen, and the veils'; the rest is only what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import nyarlathotep_pieces as at
import nyarlathotep_rig as rig_
from nyarlathotep_screen import picture
from shells import STAYS, coloured, hexed, mist as noise, over, smooth
from tripo_colours import luma

NOTHING, DEEP, LINEN = hexed(0x050405), hexed(0x2a221a), hexed(0x69655e)
SKIN = (0.205, 0.136, 0.098)
PALER, REDDER, BAND = hexed(0xe9c987), hexed(0xc88a3a), hexed(0xd9ab55)  # the gold of the white crown, of the red one, and of the band at his brow
GLASS, WIRE = hexed(0x8fa79c), hexed(0xffcd82)
OWN = {  # how light the middle of each piece is, how far about a point (piece heights) its broad light is judged, and how strong a colour is let stand
    'robe': dict(middle=0.40, reach=0.16, most=0.24), 'mask': dict(middle=0.215, reach=0.20, most=0.22, cast=SKIN), 'nape': dict(middle=0.195, reach=0.25, most=0.20, cast=SKIN),
    'arm': dict(middle=0.205, reach=0.16, most=0.20, cast=SKIN), 'crown': dict(middle=0.60, reach=0.20, most=0.50), 'panel': dict(middle=0.42, reach=0.20, most=0.50),
    'instrument': dict(middle=0.34, reach=0.12, most=0.36)}


def _robe(raw, p, n, ao, col, lum):
    grey, metal = luma(col), np.maximum(smooth(0.775, 0.800, raw[:, 1]), np.exp(-(((raw[:, 1] - 0.595) / 0.035) ** 4)))
    bare = smooth(0.035, 0.080, col[:, 0] - col[:, 1]) * (1.0 - metal)  # (the skin of the arms and the feet it was made with, seen at its edges: linen)
    col = over(col, LINEN * np.clip(grey / 0.40, 0.75, 1.3)[:, None], np.maximum(bare, 0.9 * smooth(0.30, 0.16, grey) * (1.0 - metal)))
    col = over(col, DEEP, 0.55 * smooth(0.55, 0.20, ao))
    inside = (n[:, 2] > 0.2) * (np.abs(raw[:, 0]) < at.HOLLOW * 1.05) * (raw[:, 1] < at.HIGH) * smooth(0.015, 0.0, raw[:, 2])  # (the back of the room behind the curtain, and not the curtain's own face)
    neck = smooth(0.036, 0.028, np.hypot(raw[:, 0], raw[:, 2] + 0.010)) * (raw[:, 1] > 0.80)
    return over(col, NOTHING, np.clip(0.90 * inside + 0.95 * neck, 0, 1)), np.zeros(len(col))


def _face(raw, p, n, ao, col, lum):
    """His own face as it was made; its inside, and the edge that lies against the neck, dark."""
    r = raw - [0.0, 0.52, -0.02]
    inward = (np.einsum('ij,ij->i', n, r) < 0) & (raw[:, 1] < 0.86)
    deep = inward & (np.abs(raw[:, 0]) < 0.20) & (raw[:, 2] < 0.20)
    return over(over(col, DEEP * 0.4, 0.30 * smooth(0.5, 0.2, ao)), NOTHING, 0.97 * deep), np.zeros(len(col))


def _skin(raw, p, n, ao, col, lum):
    return over(col, DEEP * 0.4, 0.35 * smooth(0.5, 0.2, ao)), np.zeros(len(col))


def _gold(raw, p, n, ao, col, lum):
    x, y, z = raw.T
    red = smooth(0.625, 0.600, y) * smooth(0.445, 0.475, y)
    band = smooth(0.475, 0.445, y)
    metal = PALER + (REDDER - PALER) * red[:, None] + (BAND - PALER) * band[:, None]
    grey = luma(col)
    mid = np.median(grey[(red < 0.5) & (band < 0.5)]) if ((red < 0.5) & (band < 0.5)).any() else np.median(grey)
    share = np.where(red > 0.5, grey / max(np.median(grey[red > 0.5]) if (red > 0.5).any() else 1.0, 1e-3), np.where(band > 0.5, grey / max(np.median(grey[band > 0.5]) if (band > 0.5).any() else 1.0, 1e-3), grey / mid))
    beaten = 0.93 + 0.14 * noise(p, 26.0, 5)  # (beaten thin, over a light)
    out = metal * (np.clip(share, 0.45, 1.35) ** 0.8 * beaten)[:, None]
    seam = np.exp(-(((y - 0.612) / 0.012) ** 2))
    out = over(out, REDDER * 0.62, 0.55 * seam + 0.5 * smooth(0.55, 0.25, ao))
    under = smooth(-0.35, -0.75, n[:, 1]) * (y < 0.50)
    glow = np.clip((0.40 + 0.22 * smooth(0.55, 1.0, y) - 0.10 * red) * smooth(0.30, 0.70, ao) * (1.0 - 0.6 * seam), 0.0, 0.62) * (1.0 - under)
    return np.clip(over(out, NOTHING, 0.8 * under), 0, 1), glow


def _works(raw, p, n, ao, col, lum):
    """Brass, copper and glass as they were made; in the glass, where a filament was drawn, a light."""
    x, y, z = raw.T
    pale = luma(col) / 0.34
    strong = np.linalg.norm(col - luma(col)[:, None], axis=1)
    bulb = np.zeros(len(raw))
    for (cx, cy), (rx, ry) in (((0.000, 0.800), (0.060, 0.125)), ((0.083, 0.735), (0.050, 0.100)), ((-0.088, 0.680), (0.048, 0.092))):
        bulb = np.maximum(bulb, smooth(1.12, 0.96, np.hypot((x - cx) / rx, (y - cy) / ry)))
    glassy = bulb * smooth(0.13, 0.07, strong) * smooth(0.62, 0.95, pale)
    out = over(col, GLASS * (0.72 + 0.30 * np.clip(pale, 0.6, 1.4))[:, None], 0.55 * glassy)
    lit = np.zeros(len(raw))
    for (cx, cy), (rx, ry) in (((0.004, 0.800), (0.022, 0.062)), ((0.083, 0.725), (0.017, 0.045)), ((-0.088, 0.672), (0.016, 0.044))):
        lit = np.maximum(lit, np.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2) ** 1.5))
    lit = lit * glassy
    return np.clip(over(out, WIRE, 0.85 * lit), 0, 1), 0.75 * lit


HOW = {'robe': _robe, 'mask': _face, 'nape': _skin, 'arm': _skin, 'crown': _gold, 'panel': _gold, 'instrument': _works}


def paint(surf, kit, skin, mod, sk):
    page, glow, which = np.zeros(surf.pos.shape), np.zeros(surf.mask.shape), rig_.LAID.which(surf)
    for k, shell in enumerate(rig_.LAID.shells):
        m = surf.mask & (which == k)
        if not m.any():
            continue
        p = surf.pos[m]
        raw = rig_.LAID.raw(shell, p)
        col, lum = coloured(at.PIECES.raw(shell.kind)[:3], raw, rig_.LAID.faced(shell, p), **STAYS, **OWN[shell.kind])
        page[m], glow[m] = HOW[shell.kind](raw, p, surf.nrm[m], surf.ao[m], col, lum)
    return np.clip(page, 0.0, 1.0), glow


def veils(ribs, page):
    """The screen's page: the picture, lit of itself, the more the lighter it is."""
    rgb, glow, mask = np.zeros((page, page, 3)), np.zeros((page, page)), np.zeros((page, page), bool)
    for r in ribs:
        u0, v0, u1, v1 = r.uv
        x0, y0, x1, y1 = (int(round(v * page + s)) for v, s in ((u0, -0.5), (v0, -0.5), (u1, 0.5), (v1, 0.5)))
        col = picture(x1 - x0, y1 - y0)
        rgb[y0:y1, x0:x1], glow[y0:y1, x0:x1], mask[y0:y1, x0:x1] = col, np.clip(0.55 + 0.5 * luma(col), 0, 1), True
    return rgb, glow, mask
