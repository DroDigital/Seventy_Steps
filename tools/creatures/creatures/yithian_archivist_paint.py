"""
The archivist's page (docs/creature_models/yithian_archivist.md): his hide, globe and organs are the Yithian's own page (yithian_paint.py; one race), and
what he carries wears the colours Tripo AI gave each piece where it was first made, its highlights left in: the satchels and their straps the brown
leather of Simon Orne's; the cases grey steel, cooled to a "rustless metal of greyish hue" and "decorated with mathematical designs"; the machine's rods
and wheels old bronze, and its glass silver, "circular and convex", with the sky in the top of it and the ground in the bottom.

Since 2026-12-28 he wears the generator's own pictures, what he carries copies of them made for him (yithian_archivist_wear.py,
mends/yithian_archivist.py). Of this page only a small light in the convex glass is laid; the rest is only what build.py lays on the undressed model, and
wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import yithian_paint as race
from rhan_tegoth_paint import _hex, _mist, _over
from shelled import painted
from tripo_colours import own
from yithian_rig import smooth

METAL, CUT = _hex(0x9aa3a8), _hex(0x3c464e)
BRONZE = _hex(0x8a6a3c)
SKY, HAZE, GROUND, GLINT = _hex(0xaebfd0), _hex(0xdfe4e4), _hex(0x2c3238), _hex(0xf4f7fa)
AS_MADE = dict(share=0.0, knee=6.0, top=9.0)  # nothing evened, nothing held down


def _leather(p, n, ao, cloud, middle):
    return own(p, n, cloud, middle, rich=1.05, **AS_MADE)[0] * race.shade(ao, 0.62)


def _drawn(u, v):
    """The figures cut in a case's broad sides, `u` across and `v` along it (each -1 to 1): how far each place is in a line of them."""
    def line(d, wide=0.032):
        return smooth(wide, 0.45 * wide, np.abs(d))

    def edge(a, b, wide=0.030):
        a, b = np.array(a), np.array(b)
        q = np.stack([u, 1.32 * v], 1)
        t = np.clip((q - a) @ (b - a) / ((b - a) @ (b - a)), 0.0, 1.0)
        return line(np.linalg.norm(q - a - t[:, None] * (b - a), axis=1), wide)
    frame = line(np.maximum(np.abs(u) - 0.86, np.abs(1.32 * v) - 1.17))
    r = np.hypot(u, 1.32 * v - 0.34)
    rings = np.maximum(line(r - 0.62), line(r - 0.36))
    corners = [(0.62 * np.sin(a), 0.34 + 0.62 * np.cos(a)) for a in np.radians([0.0, 120.0, 240.0])]
    three = np.maximum.reduce([edge(corners[k], corners[(k + 1) % 3]) for k in range(3)])
    # below them, a curve that dies away along a line, and the strokes it is told by
    x, y = u, 1.32 * v + 0.72
    wave = line(y - 0.24 * np.cos(9.0 * x) * np.exp(-1.6 * (x + 0.7)), 0.036) * (np.abs(x) < 0.74)
    base = line(y + 0.02, 0.022) * (np.abs(x) < 0.74)
    ticks = line((x * 5.4) % 1.0 - 0.5, 0.10) * (np.abs(y + 0.30) < 0.055) * (np.abs(x) < 0.74)
    return np.maximum.reduce([frame, rings, three, wave, base, ticks])


def _case(p, n, ao, cloud, mist):
    col, lum, raw = own(p, n, cloud, 0.42, rich=0.25, **AS_MADE)
    col = _over(col, METAL * np.clip(lum, 0.45, 1.9)[:, None], np.full(len(p), 0.55))
    col = col * (0.93 + 0.14 * mist(9.0, 4))[:, None]
    broad = smooth(0.30, 0.36, np.abs(raw[:, 2]))
    cut = _drawn(np.clip(raw[:, 0] / 0.40, -1.1, 1.1), np.clip(2.0 * raw[:, 1] - 1.0, -1.1, 1.1)) * broad
    return _over(col * 0.60, CUT * 0.55, 0.85 * cut) * race.shade(ao, 0.66)  # a grey the moon can light without burning its figures out


def _disc(p, n, ao, cloud, glass):
    """The clasp's own bronze-brown rim and work; and, for the mirror, a round glass laid in it."""
    col, lum, raw = own(p, n, cloud, 0.24, rich=0.8, **AS_MADE)
    col = _over(col, BRONZE * np.clip(lum, 0.35, 2.2)[:, None], np.full(len(p), 0.70)) * race.shade(ao, 0.60)
    if not glass:
        return col, None
    x, y = raw[:, 0] / 0.40, (raw[:, 1] - 0.5) / 0.40
    r = np.hypot(x, y)
    on = smooth(1.02, 0.94, r)
    # a convex glass draws the whole of what is before it together: the ground low and dark, a bright line where the sky begins, and the sky
    level = y - 0.18 * (1.0 - x * x)
    seen = _over(np.tile(GROUND, (len(p), 1)), SKY, smooth(-0.12, 0.02, level))
    seen = _over(seen, HAZE, smooth(0.16, 0.0, np.abs(level)) * 0.9)
    seen = seen * (1.0 - 0.45 * smooth(0.70, 1.0, r))[:, None]
    spot = smooth(0.24, 0.10, np.hypot(x + 0.34, y - 0.44))
    seen = _over(seen, GLINT, spot)
    return _over(col, seen, on), 0.25 * spot * on


def paint(surf, kit, skin_name, mod, sk):
    def colour(shell, p, n, ao):
        def mist(scale, seed, q=p):
            return _mist(q, scale, seed)
        if shell.name == 'skin':
            return race.skin(p, n, ao, mist, shell.cloud), None
        if shell.name == 'globe':
            return race.globe(p, n, ao, mist, shell.cloud)
        if shell.kin in ('bag', 'flap'):
            return _leather(p, n, ao, shell.cloud, 0.20), None
        if shell.name.startswith('strap'):
            return _leather(p, n, ao, shell.cloud, 0.17), None
        if shell.kin == 'case':
            return _case(p, n, ao, shell.cloud, mist), None
        if shell.kin in ('mirror', 'wheel'):
            return _disc(p, n, ao, shell.cloud, shell.kin == 'mirror')
        if shell.kin in ('rod', 'pen'):
            col, lum, _ = own(p, n, shell.cloud, 0.22, rich=0.8, **AS_MADE)
            return _over(col, (BRONZE if shell.kin == 'rod' else METAL) * np.clip(lum, 0.4, 2.0)[:, None], np.full(len(p), 0.7)) * race.shade(ao, 0.6), None
        return own(p, n, shell.cloud, **race.PIECES['jaw' if shell.kin.startswith('jaw') else shell.kin])[0] * race.shade(ao, 0.60), None
    return painted(surf, mod.whole(), colour)
