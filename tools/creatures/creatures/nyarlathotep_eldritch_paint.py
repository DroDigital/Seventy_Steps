"""
The Crawling Chaos's page (docs/creature_models/nyarlathotep.md, Phase 20e): the colours Tripo AI made each piece with, found again where it was laid
(shells.py `coloured`), its highlights and the dark beside them left in. Laid over that, only what the sheet asks: the linen wet where it drags; the rim of
the hollow in the dark skin of the face that was there; nothing behind it; and its hands of every age, in the one dark skin. The crown is out.

Since 2026-12-28 it wears the generator's own pictures (mends/nyarlathotep.py), and of this page nothing of its body is seen; the veils' is as it was.
"""

from __future__ import annotations

import numpy as np

import nyarlathotep_eldritch_pieces as at
import nyarlathotep_eldritch_rig as rig_
from nyarlathotep_paint import DEEP, NOTHING, SKIN, STAYS, _face, _gold
from shells import coloured, hexed, mist as noise, over, smooth
from tripo_colours import luma

LINEN = (0.350, 0.338, 0.312)  # what its grey leans to
GREY = 0.250  # ...and how light it is (at 0.36 it stood white by the moon and burnt out by the lantern: "gone grey and wet")
SOAKED = 0.65  # how much further apart its light and its dark are than in the dry linen: soaked, its folds are black and its ridges glint
WET, NAIL, SPOT = hexed(0x25231f), hexed(0x8a7566), hexed(0x1c100a)
#        how light each of the hands is, and how much its skin is spotted with age
AGES = {0: (0.165, 0.0), 1: (0.150, 0.0), 2: (0.200, 0.0), 3: (0.140, 0.55), 4: (0.155, 0.1), 5: (0.175, 0.0), 6: (0.165, 0.2), 7: (0.205, 0.0), 8: (0.150, 0.3), 9: (0.180, 0.0)}
OWN = {'robe': dict(middle=GREY, reach=0.10, most=0.10, cast=LINEN), 'arm': dict(reach=0.16, most=0.18, cast=SKIN), 'creeps': dict(middle=0.145, reach=0.16, most=0.16, cast=SKIN),
       'mask': dict(middle=0.165, reach=0.20, most=0.20, cast=SKIN), 'crown': dict(middle=0.60, reach=0.20, most=0.50), 'panel': dict(middle=0.42, reach=0.20, most=0.50)}
CUT, ELBOW, WRIST = at.LONG_Y[0], at.LONG_Y[1], at.LONG_Y[2]


def _robe(raw, p, n, ao, col, lum):
    """Wet linen; the edge that a face was inside of; and what is behind that."""
    q = raw - at.RIM
    out = at.OPENS / np.linalg.norm(at.OPENS)
    deep = -(q @ out)
    r = np.linalg.norm(q + deep[:, None] * out, axis=1)
    off = np.einsum('ij,ij->i', n, q)
    within = (off < 0) & (r < 0.150) & (deep > -0.02) & (raw[:, 1] > 0.68)
    wet = smooth(0.34, 0.02, raw[:, 1] + 0.05 * (noise(p, 1.3, 3) - 0.5)) * 0.62 + 0.18 * smooth(0.35, 0.65, noise(p, 0.9, 8))
    col = over(col, WET * (0.55 + 0.75 * np.clip(luma(col) / GREY, 0, 2.2))[:, None], wet)
    col = over(col, DEEP * 0.7, 0.45 * smooth(0.55, 0.20, ao))
    col = col * (np.clip(luma(col) / GREY, 0.2, 2.4) ** SOAKED)[:, None]
    rim = np.exp(-((deep / 0.030) ** 2)) * smooth(0.055, 0.085, r) * smooth(0.165, 0.125, r) * (raw[:, 1] > 0.68)
    swart = np.asarray(SKIN) / 0.152 * (0.165 * np.clip(luma(col) / (0.83 * GREY), 0.35, 2.6))[:, None]
    col = over(col, swart, np.clip(1.25 * rim * (0.75 + 0.5 * noise(p, 7.0, 4)), 0, 1))
    return over(col, NOTHING, np.clip(within * smooth(-0.004, 0.030, deep), 0, 1))


def _hand(raw, p, ao, col, spots):
    col = over(col, DEEP * 0.4, 0.35 * smooth(0.5, 0.2, ao))
    if spots:
        s = smooth(0.62, 0.72, noise(p, 21.0, 11)) * smooth(0.35, 0.55, raw[:, 1])
        col = over(col, SPOT, 0.75 * spots * s)
    return over(col, NOTHING, smooth(CUT + 0.02, CUT - 0.004, raw[:, 1]))


def _short_of(raw):
    """Where a point of an arm takes its colour from: its upper arm, that was drawn out five times as long as it was made, from the skin of the forearm."""
    y = raw[:, 1]
    along = (y - CUT) / (ELBOW - CUT) * (at.LONG_AT[1] + 0.62) / at.THICK  # how far up it is, in the piece's own measure
    lo, hi = ELBOW + 0.03, WRIST - 0.09
    back = lo + np.abs((along + (hi - lo)) % (2 * (hi - lo)) - (hi - lo))
    out = raw.copy()
    out[:, 1] = np.where(y < ELBOW, back, y)
    return out


def paint(surf, kit, skin, mod, sk):
    page, glow, which = np.zeros(surf.pos.shape), np.zeros(surf.mask.shape), rig_.LAID.which(surf)
    for k, shell in enumerate(rig_.LAID.shells):
        m = surf.mask & (which == k)
        if not m.any():
            continue
        p, n, ao = surf.pos[m], surf.nrm[m], surf.ao[m]
        raw, faced, kind = rig_.LAID.raw(shell, p), rig_.LAID.faced(shell, p), shell.kind
        cloud = at.PIECES.raw(kind)[:3]
        if kind in ('arm', 'short', 'digit'):
            middle, spots = AGES[int(shell.name.lstrip('armdigt'))]
            col, _ = coloured(cloud, _short_of(raw), faced, middle, **STAYS, **OWN['arm'])
            page[m] = _hand(raw, p, ao, col, spots)
            continue
        col, lum = coloured(cloud, raw, faced, **STAYS, **OWN[kind])
        if kind == 'robe':
            page[m] = _robe(raw, p, n, ao, col, lum)
        elif kind == 'creeps':
            page[m] = over(col, DEEP * 0.4, 0.45 * smooth(0.5, 0.2, ao))
        elif kind == 'mask':
            page[m] = _face(raw, p, n, ao, col, lum)[0]
        else:
            page[m] = _gold(raw, p, n, ao, col, lum)[0] * 0.72  # (its light went out)
    return np.clip(page, 0.0, 1.0), glow


SOOT, PALER, COAL = hexed(0x09080a), hexed(0x2c2a30), hexed(0xffb055)


def veils(ribs, page):
    """The wind in the hollow, a black a little less black than what is behind it; and the three lobes, lit of themselves."""
    rgb, glow, mask = np.zeros((page, page, 3)), np.zeros((page, page)), np.zeros((page, page), bool)
    for r in ribs:
        u0, v0, u1, v1 = r.uv
        x0, y0, x1, y1 = (int(round(v * page + s)) for v, s in ((u0, -0.5), (v0, -0.5), (u1, 0.5), (v1, 0.5)))
        X, Y = np.meshgrid((np.arange(x1 - x0) + 0.5) / (x1 - x0), (np.arange(y1 - y0) + 0.5) / (y1 - y0))
        if r.light:
            t = np.clip(1.15 - 1.3 * np.abs(2 * X - 1) ** 1.6, 0, 1) * np.sin(np.pi * np.clip(0.08 + 0.86 * Y, 0, 1)) ** 0.7
            rgb[y0:y1, x0:x1], glow[y0:y1, x0:x1] = COAL * (0.35 + 0.65 * t[..., None]), 0.45 + 0.5 * t
        else:
            t = np.clip(0.5 + 0.5 * np.sin(17.0 * X + 6.0 * np.sin(5.0 * Y)) * np.sin(9.0 * Y + 2.0), 0, 1) ** 1.5
            rgb[y0:y1, x0:x1], glow[y0:y1, x0:x1] = SOOT + (PALER - SOOT) * t[..., None], 0.10 * t
        mask[y0:y1, x0:x1] = True
    return rgb, glow, mask
