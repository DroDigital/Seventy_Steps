"""
The Daemon Pipers' page (docs/creature_models/daemon_pipers.md, Phase 20c): the colours Tripo AI made each piece with, found again where that piece was
laid (shells.py `coloured`; the author's rule, docs/DECISIONS.md 2026-12-24), the light it painted in taken out and the mass and the paws brought to one
look: the grey of wet clay with a little violet in it, and the flutes old ivory gone amber. Laid over that, only what the sheet asks: each closes on its
flute like a lip, darker in, and there is a crack down each flute, black with a pale edge. No eye, no tooth, and nothing on them glows.

Since 2026-12-28 they wear the generator's own pictures (mends/daemon_pipers.py), into which the crack down each flute is drawn, and of this page
nothing is seen: it is only what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import daemon_pipers_rig as rig_
from shells import STAYS, coloured, hexed, over, smooth

PIT, INNER = hexed(0x0d0b0f), hexed(0x1c1117)
CRACK, EDGE = hexed(0x060505), hexed(0xaba084)
OWN = {  # how light the middle of each piece is (a lantern a man's height off burnt a paler clay out to white), how far about a point its broad light is judged, and how strong a colour is let stand
    'mass': dict(middle=0.31, reach=0.22, most=0.10, cast=(0.336, 0.310, 0.300)), 'paw': dict(middle=0.31, reach=0.16, most=0.10, cast=(0.336, 0.310, 0.300)), 'flute': dict(middle=0.46, reach=0.10, most=0.26, cast=(0.57, 0.47, 0.25))}


def _mass(p, n, ao, raw, col):
    col = over(col, PIT, 0.75 * smooth(0.55, 0.18, ao))
    for side in rig_.SIDES:  # each closes on its flute like a lip: puckered, darker in, nothing in it that is a mouth
        at, d = rig_.lips(side)
        r = p - at
        along = r @ d
        off = np.linalg.norm(r - along[:, None] * d, axis=1)
        near = smooth(0.17, 0.11, off) * smooth(-0.05, 0.0, along) * smooth(0.3, 0.7, n @ d + 0.4)
        col = over(col, INNER, near * smooth(0.095, 0.060, off))
    return col


def _paw(p, n, ao, raw, col):
    return over(col, PIT, 0.7 * smooth(0.45, 0.15, ao))


def _flute(p, n, ao, raw, col):
    # the crack: down one side of it, from its foot to half its length, as a crack goes in bone; black, and its edges pale
    side = np.arctan2(raw[:, 2], raw[:, 0])
    r = np.hypot(raw[:, 0], raw[:, 2])
    goes = 0.62 + 0.16 * np.sin(23.0 * raw[:, 1]) + 0.10 * np.sin(61.0 * raw[:, 1] + 1.0) + 0.05 * np.sin(139.0 * raw[:, 1])
    off = np.abs((side - goes + np.pi) % (2 * np.pi) - np.pi) * r
    wide = 0.0062 * smooth(0.56, 0.10, raw[:, 1])
    col = over(col, EDGE, 0.7 * smooth(wide + 0.0070, wide + 0.0015, off) * (raw[:, 1] < 0.55))
    col = over(col, CRACK, smooth(wide + 0.0012, wide - 0.0004, off) * (raw[:, 1] < 0.55))
    return over(col, CRACK, 0.9 * smooth(0.42, 0.18, ao))


def paint(surf, kit, skin, mod, sk):
    page, which = np.zeros(surf.pos.shape), rig_.LAID.which(surf)
    of = {'mass': _mass, 'paw': _paw, 'flute': _flute}
    for k, shell in enumerate(rig_.LAID.shells):
        m = surf.mask & (which == k)
        if not m.any():
            continue
        p = surf.pos[m]
        raw = rig_.LAID.raw(shell, p)
        col, _ = coloured(rig_.PIECES.raw(shell.kind)[:3], raw, rig_.LAID.faced(shell, p), **STAYS, **OWN[shell.kind])
        page[m] = of[shell.kind](p, surf.nrm[m], surf.ao[m], raw, col)
    return np.clip(page, 0.0, 1.0), np.zeros(surf.mask.shape)
