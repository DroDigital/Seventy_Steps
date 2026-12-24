"""
The page of the window and of Erich Zann (docs/creature_models/zann_window_thing.md, Phase 19b; its own texture again, 2026-12-24). Each piece wears the
colours Tripo AI made it in, found again where it was laid and evened (`tripo_colours.own`): the grey wormed wood and its rusted hinges, the violet-grey
curtains, his rusty black coat, the yellowed pages with their own written staves, the red-brown viol, "the only warm thing in the picture". The window's
four wooden pieces are brought to one weathered grey (`tripo_match`). Put right by the sheet's words: his head and hands go half way to "the colour of
tallow"; and laid over the pieces, the glass "almost black", the holes of the moth, his eyes "blue and dull". Lit of
themselves, a little, are what the garret's dark would lose: his head and hands, the pages, the pale of the curtains (`PALLOR`); and the strings,
violet, wholly, for they are drawn only while something sounds.
"""

from __future__ import annotations

import numpy as np

import tripo_page as page_
from pieces import smooth
from rhan_tegoth_paint import _hex, _mist, _over
from shelled import painted
from tripo_colours import luma, own
from tripo_match import cast, matched

OAK = np.array([1.05, 1.0, 0.89])  # the weathered grey the window's wood leans to, as its boards do
GLASS, SHARD, FOLD = _hex(0x0c0e11), _hex(0x3a4147), _hex(0x0f0e13)
TALLOW = _hex(0xa3967a)
VIOLET, VEIL = _hex(0xb4a4ff), _hex(0x07070a)
PALLOR = {'cur': 0.13, 'page': 0.22, 'skin': 0.26}
ROWS = (0.022, 0.262, 0.405, 0.545, 0.686, 0.828, 0.975)  # the casement's bars, as it was made

# each piece: its middle brightness, how it is evened, and how much of its light its deepest crease keeps
PIECES = {
    'frame': dict(middle=0.31, reach=0.30, share=0.5, knee=1.4, top=1.9, least=0.45),
    'shut': dict(middle=0.31, reach=0.30, share=0.5, knee=1.4, top=1.9, least=0.45),
    'case': dict(middle=0.31, reach=0.20, share=0.4, knee=1.4, top=1.9, facing=0.0, least=0.45),
    'boards': dict(middle=0.26, reach=0.30, share=0.5, knee=1.4, top=1.9, least=0.45),
    'cur': dict(middle=0.30, reach=0.30, share=0.5, knee=1.35, top=1.8, least=0.60),
    'page': dict(middle=0.50, reach=0.10, share=0.6, knee=1.15, top=1.4, least=1.0),
    'chair': dict(middle=0.21, reach=0.15, share=0.5, knee=1.5, top=2.2, facing=0.0, least=0.50),
    'viol': dict(middle=0.16, reach=0.12, share=0.5, knee=1.6, top=2.6, facing=0.0, least=0.55),
    'bow': dict(middle=0.38, reach=0.10, share=0.5, knee=1.2, top=1.5, facing=0.0, least=1.0),
    'man': dict(middle=0.17, reach=0.12, share=0.4, knee=2.3, top=3.0, least=0.55),
}


def worn(kind, p, n, ao, cloud):
    """A piece in its own colours: them, how light each is of its middle, and where on it as generated it lies."""
    how = dict(PIECES[kind])
    least = how.pop('least')
    if kind in ('frame', 'shut', 'case', 'boards'):
        cloud = (cloud[0], cloud[1], matched(cloud[2], cast(cloud[2]), OAK, 0.8), cloud[3])
    col, lum, raw = own(p, n, cloud, **how)
    return col * (least + (1.0 - least) * ao)[:, None], lum, raw


def frame(col, lum, raw, p, n, mist):
    wet = (0.25 + 0.45 * smooth(1.95, 2.10, p[:, 1])) * smooth(0.25, 0.65, n[:, 1])
    return col * (1.0 - 0.7 * wet)[:, None], None  # (what lies in the rain is black with it: pale, the gable's boards were snow by moon)


def casement(col, lum, raw, p, n, mist):
    x = np.abs(raw[:, 0])
    row = np.min(np.abs(raw[:, 1][:, None] - np.array(ROWS)), 1)
    glass = smooth(0.022, 0.030, x) * smooth(0.196, 0.186, x) * smooth(0.014, 0.022, row)
    pane = _over(np.tile(GLASS, (len(p), 1)), SHARD, 0.7 * smooth(1.2, 1.9, lum) + 0.5 * smooth(0.60, 0.72, mist(7.0, 5)))
    return _over(col, pane, glass), None


def curtain(col, lum, raw, p, n, mist):
    where = smooth(0.42, 0.62, mist(1.4, 29) + 0.25 * smooth(0.6, 0.0, raw[:, 1]))
    col = _over(col, FOLD, 0.9 * smooth(0.70, 0.76, mist(9.0, 23)) * where)
    return col, PALLOR['cur'] * smooth(0.12, 0.40, col.mean(1))


def sheet(col, lum, raw, p, n, mist):
    return col, PALLOR['page'] * smooth(0.35, 0.75, lum)


def man(col, lum, raw, p, n, mist, was):
    """`was`: the colours he was made in, which tell his skin from his clothes."""
    x, y, z = raw.T
    ax = np.abs(x)
    skinned = np.clip((was.mean(1) - 0.16) * 5.0, 0, 1) * np.clip((was[:, 0] - was[:, 2]) * 6.0 + smooth(0.90, 0.95, y) + 0.25, 0, 1)
    head = smooth(0.775, 0.800, y + 0.25 * np.clip(z, 0, 0.1)) * smooth(0.120, 0.098, ax) * smooth(-0.085, -0.055, z)
    left = smooth(0.752, 0.778, y + 0.4 * (z - 0.08)) * smooth(0.140, 0.152, x) * smooth(0.055, 0.075, z)
    right = smooth(0.512, 0.492, y + 0.15 * (z - 0.05)) * smooth(-0.198, -0.212, x) * smooth(0.028, 0.050, z)
    skin = np.maximum(np.maximum(left, right) * smooth(0.10, 0.45, skinned + 0.2), head * smooth(0.12, 0.50, skinned + 0.12 * smooth(0.02, 0.06, z)))
    col = page_.toward(col, TALLOW, 0.5 * skin)
    lit = PALLOR['skin'] * skin * smooth(0.10, 0.40, col.mean(1))
    for ex, ey in ((0.0335, 0.887), (-0.0365, 0.880)):  # "blue eyes", bulging, "glassy", "sightless"
        r = np.hypot((x - ex) / 0.0165, (y - ey) / 0.0125)
        on = smooth(1.08, 0.86, r) * smooth(0.062, 0.078, z) * (head > 0.5)
        ball = _over(np.tile(_hex(0xb9b8ae), (len(p), 1)), _hex(0x5f7f98), smooth(0.66, 0.50, r))
        ball = _over(ball, _hex(0x141a20), smooth(0.24, 0.12, r))
        col = _over(col, ball, on)
        lit = lit * (1 - on) + 0.42 * on
    return col, lit


LAID = {'frame': frame, 'case': casement, 'cur': curtain, 'page': sheet}


def paint(surf, kit, skin, mod, sk):
    whole = mod.whole()

    def colour(shell, p, n, ao):
        def mist(scale, seed, q=p):
            return _mist(q, scale, seed)
        if shell.name == 'dark':
            return np.tile(_hex(0x050506), (len(p), 1)), None
        kind = shell.kin or shell.name
        col, lum, raw = worn(kind, p, n, ao, shell.cloud)
        if kind == 'man':
            was = own(p, n, shell.cloud, float(np.median(luma(shell.cloud[2]))), share=0.0, knee=9.0, top=10.0)[0]
            return man(col, lum, raw, p, n, mist, was)
        return LAID[kind](col, lum, raw, p, n, mist) if kind in LAID else (col, None)
    return painted(surf, whole, colour)


def veils(ribs, page, seed=74):
    """The ribbons' page: the strings violet and lit through, paler down the middle; what comes over the sill nearly black."""
    rgb, glow, mask = np.zeros((page, page, 3)), np.zeros((page, page)), np.zeros((page, page), bool)
    rng = np.random.default_rng(seed)
    for r in ribs:
        u0, v0, u1, v1 = r.uv
        x0, y0 = int(round(u0 * page - 0.5)), int(round(v0 * page - 0.5))
        x1, y1 = int(round(u1 * page + 0.5)), int(round(v1 * page + 0.5))
        w, h = x1 - x0, y1 - y0
        X, Y = np.meshgrid((np.arange(w) + 0.5) / w, (np.arange(h) + 0.5) / h)
        if r.part == 'strings':
            col = np.tile(VIOLET, (h, w, 1)) * (0.86 + 0.14 * np.sin(Y * 60.0))[..., None]
            own = np.full((h, w), 0.92)
        else:
            curl = 0.5 + 0.5 * np.sin(Y * 9.0 + 4.0 * X + 6.3 * rng.random())
            col = np.tile(VEIL, (h, w, 1)) + 0.045 * (curl * (1 - np.abs(X - 0.5) * 2))[..., None]
            own = np.zeros((h, w))
        rgb[y0:y1, x0:x1], glow[y0:y1, x0:x1], mask[y0:y1, x0:x1] = np.clip(col, 0, 1), own, True
    return rgb, glow, mask
