"""
The being of Ib's page (docs/creature_models/being_of_ib.md): the textures Tripo AI painted on the body, on the scallop ears and on the platter, worn as
they were made (tripo_page.py; the author, 2026-12-24): the mottled green hide with its paler breast and belly, the red of the swollen lips, the beaten
gold of the dish. The light painted into them is evened and their highlights are held (by the moon its crown burned white). Put right for the tale's
sake: the hide goes part of the way to the lake's green, for Tripo's leans to olive ("in hue as green as the lake and the mists that rise above it"), and
the ears, made apart, to the body's own colour; the eyes are glassy and pale, clouded like a dead fish's, with a dim pupil so that their turning is
seen; and the dish's magenta stones are red ("rubies and diamonds", four and four). The flames are painted here, the hue the thrown one has
(src/data/shotForms.ts), and glow.
"""

from __future__ import annotations

import numpy as np

import tripo_page as page
import tripo_paint as tp
from tripo_colours import held
from tripo_match import cast, matched

LAKE = np.array([0x58, 0x7c, 0x55]) / 255  # the lake under its mist (little blue in it: the moon lays its own over it, and with more it went to ice)
MIDDLE = 0.235  # the hide's middle brightness (at a third the moon blew its crown out to white)
GREEN = 0.45  # how far the hide goes to the lake's green
LIP = np.array([0x74, 0x40, 0x38]) / 255
MOUTH = np.array([0x3a, 0x16, 0x18]) / 255
GLASS = np.array([0x92, 0x9e, 0x88]) / 255  # the eyes' clouded glass
IRIS = np.array([0x6e, 0x7e, 0x62]) / 255
PUPIL = np.array([0x26, 0x30, 0x2a]) / 255
GOLD = 0.40  # the dish's middle brightness: bright, and lit by its own fires
RUBY = np.array([0xc0, 0x16, 0x1e]) / 255
FIRE = (np.array([1.0, 0.93, 0.66]), np.array([0.98, 0.70, 0.32]), np.array([0.86, 0.38, 0.14]))  # its foot, its body, its tip


def _over(col, on, share):
    """`col` drawn toward `on` by `share` (each a picture)."""
    return col + (on - col) * np.clip(share, 0.0, 1.0)[..., None]


def _lips(col, p, made_by):
    """The lips as Tripo painted them, a little more of their dull red kept in the middle and gone green toward their corners; what is between them dark
    and wet."""
    much = made_by._lips(p.reshape(-1, 3)).reshape(p.shape[:-1])
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    red = np.clip((much - 0.30) / 0.45, 0.0, 1.0) * np.clip((0.085 - np.abs(x)) / 0.045, 0.0, 1.0)
    col = page.toward(col, LIP, 0.45 * red)
    gap = np.clip(1.0 - np.abs(y - (1.361 - 1.5 * x ** 2)) / 0.013, 0.0, 1.0) * np.clip((0.446 - z) / 0.02, 0.0, 1.0) * (z > 0.30) * (np.abs(x) < 0.08)
    return _over(col, np.broadcast_to(MOUTH, col.shape), 0.9 * gap)


def _eyes(col, glow, raw, surf, made_by):
    """The eyes: a dead fish's, glassy and pale, clouded over: a wide dim iris and a wide low pupil under the cloud (so their turning is
    seen), Tripo's own wet lights kept; the lids dark about them."""
    p = surf.pos
    lum = tp.luma(raw)
    for s, c in made_by.EYES.items():
        d = p - np.asarray(c)
        r = np.linalg.norm(d, axis=-1)
        way = d / np.maximum(r[..., None], 1e-9)
        ball = np.clip((made_by.EYE_R * 1.04 - r) / 0.004, 0.0, 1.0) * (way[..., 2] > -0.1) * surf.mask
        look = np.array([0.30 if s == 'L' else -0.30, -0.05, 1.0])
        look /= np.linalg.norm(look)
        side = np.cross([0.0, 1.0, 0.0], look)
        side /= np.linalg.norm(side)
        up = np.cross(look, side)
        ahead = way @ look
        h, v = way @ side, way @ up
        lid = np.clip(1.0 - np.abs(r - made_by.EYE_R * 1.15) / 0.010, 0.0, 1.0) * surf.mask
        col = _over(col, col * 0.5, 0.50 * lid)
        rim = np.clip((ahead - 0.15) / 0.6, 0.0, 1.0)  # (the ball goes dark toward the lids)
        glass = GLASS * (0.52 + 0.54 * rim * (0.8 + 0.2 * np.clip(v + 0.5, 0.0, 1.0)))[..., None]
        col = _over(col, glass, 0.95 * ball)
        wide = np.hypot(h / 1.0, v / 0.9)
        iris = np.clip((0.66 - wide) / 0.10, 0.0, 1.0) * (ahead > 0)
        col = _over(col, IRIS * (0.75 + 0.5 * wide)[..., None], 0.42 * iris * ball)
        slot = np.hypot(h / 0.45, v / 0.27)
        col = _over(col, np.broadcast_to(PUPIL, col.shape), np.clip((1.12 - slot) / 0.35, 0.0, 1.0) * (ahead > 0) * ball * 0.80)
        wet = ball * np.clip(((way @ np.array([-0.25, 0.58, 0.77])) - 0.955) / 0.02, 0.0, 1.0)
        col = _over(col, np.broadcast_to(np.array([0.93, 0.97, 0.95]), col.shape), wet * 0.9)
        glow = np.maximum(glow, 0.12 * ball * (1.0 - iris))
        glow = np.maximum(glow, 0.45 * wet)
    return col, glow


def _platter(p, plate):
    """The dish: the beaten gold as Tripo made it, and its eight stones, rubies and diamonds turn about: Tripo's rubies were magenta."""
    raw = plate.colour(p)
    lum = tp.luma(raw)
    col = held(raw * (GOLD / max(float(np.median(lum)), 1e-3)), 1.3 * GOLD, 2.0 * GOLD)
    q = plate.own(p) - [0.0, 0.5, 0.0]
    a = np.arctan2(q[:, 1], q[:, 0])
    step = np.pi / 4
    k = np.round(a / step)
    stone = (np.hypot((a - k * step) * 0.43, np.hypot(q[:, 0], q[:, 1]) - 0.43) < 0.052) & (q[:, 2] > 0.0)
    red = stone & ((k.astype(int) % 2) == 0)
    col = page.toward(col, RUBY, 0.9 * red)
    return col, np.where(stone, 0.22, 0.05)


def _flame(p, name, plate):
    """A flame: pale at its foot, orange through its body, red at its tip; all of it its own light."""
    _, h, *_ = plate.TONGUES[name]
    t = np.clip((p[:, 1] - plate.foot(name)[1]) / h, 0.0, 1.0)
    foot, mid, tip = FIRE
    low = np.clip(t / 0.5, 0.0, 1.0)[:, None]
    high = np.clip((t - 0.5) / 0.5, 0.0, 1.0)[:, None]
    return foot + (mid - foot) * low + (tip - mid) * high, 1.0 - 0.2 * t


def paint(surf, kit, skin, mod, sk):
    from scipy.spatial import cKDTree
    m, p, bone = surf.mask, surf.pos, surf.bone
    plate, made_by = mod.plate, mod.made_by
    dish = m & (bone == sk.index('platter'))
    fires = {f: m & (bone == sk.index(f)) for f in mod.FLAMES}
    flesh = m & ~dish
    for on in fires.values():
        flesh &= ~on
    pts, cols = made_by.cloud()

    def find(q, n):
        d, i = cKDTree(pts).query(q, k=4)
        w = 1.0 / np.maximum(d, 1e-5)
        return (cols[i] * w[..., None]).sum(1) / w.sum(1, keepdims=True)
    ears = m & np.isin(bone, [sk.index(n) for n in ('earL', 'earR', 'ear2L', 'ear2R')])
    col, raw = page.worn(surf, find, MIDDLE, knee=1.35, top=2.0, where=flesh)
    if ears.any():  # (made apart: brought to the body's own colour and brightness)
        lum = tp.luma(col[ears])
        col[ears] = matched(col[ears], cast(col[ears]), cast(col[flesh & ~ears]), 0.9) * (MIDDLE / max(float(np.median(lum)), 1e-3))
    much = made_by._lips(p.reshape(-1, 3)).reshape(p.shape[:-1])
    col = page.toward(col, LAKE, GREEN * flesh * (1.0 - np.clip(much * 2.0, 0.0, 1.0)))
    glow = np.zeros(m.shape)
    face = flesh & (p[..., 2] > 0.28) & (p[..., 1] > 1.2) & (np.abs(p[..., 0]) < 0.2)
    lipped = _lips(col, p, made_by)
    col = np.where(face[..., None], lipped, col)
    eyed, lit = _eyes(col, glow, raw, surf, made_by)
    col = np.where(face[..., None], eyed, col)
    glow = np.where(face, lit, glow)
    if dish.any():
        col[dish], glow[dish] = _platter(p[dish], plate)
    for name, on in fires.items():
        if on.any():
            col[on], glow[on] = _flame(p[on], name, plate)
    shade = page.shade(surf)[..., 0]
    for on in fires.values():
        shade = np.where(on, 1.0, shade)
    col *= shade[..., None]
    return np.clip(col, 0, 1) * m[..., None], np.clip(glow, 0, 1) * m
