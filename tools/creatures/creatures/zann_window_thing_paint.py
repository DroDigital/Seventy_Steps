"""
The page of the window and of Erich Zann (docs/creature_models/zann_window_thing.md, Phase 19b). The skin Tripo AI painted on each piece is found
again where it was laid and kept for its lights and darks; the colours are the sheet's: the wood grey and wormed, its paint gone; the glass almost
black; the curtains violet-grey, moth-eaten, paler at the edge; his coat rusty black, his hands and head the colour of tallow, his eyes blue and
dull. The viol is the only warm thing in the picture. Lit of themselves, a little, are what the garret's dark would lose: his head and hands, the
pages, the pale of the curtains (`PALLOR`); and the strings, violet, wholly, for they are drawn only while something sounds.

Since 2026-12-28 all of it wears the generator's own pictures (mends/zann_window_thing.py), and his eyes are theirs (zann_window_thing_wear.py).
Of this page the black in the opening, the faint light (`PALLOR`) and the ribbons' page are worn; the rest is only what build.py lays on the
undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import zann_rig as rig
from pieces import smooth
from rhan_tegoth_paint import _hex, _mist, _over
from shelled import painted
from zkauba_paint import _soft, read

WOOD, WORM, PALE, RUST = _hex(0x67645e), _hex(0x211f1c), _hex(0x8a857a), _hex(0x5a3a28)
GLASS, SHARD = _hex(0x0c0e11), _hex(0x3a4147)
CLOTH, FOLD, HEM = _hex(0x665f65), _hex(0x2e2a2f), _hex(0x8b818a)  # (a bluer violet comes out of the game's palette as neon)
PAPER, FOXED, INK = _hex(0xa89c7c), _hex(0x7a6a4a), _hex(0x1d1a18)
BOARD = _hex(0x4d463c)
COAT, RUSTY, SHIRT, TROUSER, SHOE = _hex(0x2f2a28), _hex(0x55402f), _hex(0x7d7766), _hex(0x2b2927), _hex(0x181412)
TALLOW, LINE, LIVID, LIP = _hex(0xa3967a), _hex(0x4a4032), _hex(0x6d6a66), _hex(0x5b4a47)
CHAIR, WARM, VARNISH = _hex(0x5a4835), _hex(0x6b3a1d), _hex(0x2c130a)
VIOLET, VEIL = _hex(0xb4a4ff), _hex(0x07070a)
PALLOR = {'cur': 0.13, 'page': 0.22, 'skin': 0.26}
ROWS = (0.022, 0.262, 0.405, 0.545, 0.686, 0.828, 0.975)  # the casement's bars, as it was made


def _wood(p, n, ao, mist, lum, col, grain=(9.0, 0.55, 9.0)):
    run = mist(5.0, 11, p * np.array(grain))
    col = _over(col, WORM, 0.55 * smooth(0.95, 0.45, lum))
    col = _over(col, PALE, 0.45 * smooth(1.15, 1.7, lum))
    col = _over(col, WORM, 0.85 * smooth(0.735, 0.765, mist(26.0, 13)) * smooth(0.45, 0.62, mist(1.7, 17)))  # (worm)
    return col * (_soft(lum, 0.72) * (0.82 + 0.36 * run) * (0.45 + 0.55 * ao))[:, None]


def _rusted(col, own):
    red = np.clip((own[:, 0] - own[:, 2]) * 3.2 - 0.38, 0.0, 1.0)  # (its hinges and its bolts)
    return _over(col, RUST * (0.5 + own.mean(1) * 1.6)[:, None], red)


def frame(p, n, ao, mist, cloud):
    lum, own, _ = read(p, n, cloud)
    col = _wood(p, n, ao, mist, lum, np.tile(WOOD, (len(p), 1)))
    col = _over(col, WORM, 0.40 * smooth(0.30, 0.02, p[:, 1]))
    col = _over(col, WORM, (0.25 + 0.45 * smooth(1.95, 2.10, p[:, 1])) * smooth(0.25, 0.65, n[:, 1]))  # (what lies in the rain is black with it: pale, the gable's boards were snow by moon)
    return _rusted(col, own), None


def casement(p, n, ao, mist, cloud):
    lum, own, raw = read(p, n, cloud, facing=0.0)
    col = _rusted(_wood(p, n, ao, mist, lum, np.tile(WOOD * 1.08, (len(p), 1))), own)
    x = np.abs(raw[:, 0])
    row = np.min(np.abs(raw[:, 1][:, None] - np.array(ROWS)), 1)
    glass = smooth(0.022, 0.030, x) * smooth(0.196, 0.186, x) * smooth(0.014, 0.022, row)
    pane = _over(np.tile(GLASS, (len(p), 1)), SHARD, 0.7 * smooth(1.2, 1.9, lum) + 0.5 * smooth(0.60, 0.72, mist(7.0, 5)))
    return _over(col, pane, glass), None


def curtain(p, n, ao, mist, cloud):
    lum, _, raw = read(p, n, cloud)
    col = np.tile(CLOTH, (len(p), 1))
    col = _over(col, FOLD, 0.70 * smooth(1.0, 0.55, lum * (0.5 + 0.5 * ao)))
    edge = np.maximum(smooth(0.055, 0.0, raw[:, 1]), smooth(0.180, 0.203, np.abs(raw[:, 0])))
    col = _over(col, HEM, 0.75 * edge * (0.5 + 0.5 * mist(4.0, 3)) + 0.40 * smooth(1.1, 1.5, lum))
    moth = smooth(0.70, 0.76, mist(9.0, 23)) * smooth(0.42, 0.62, mist(1.4, 29) + 0.25 * smooth(0.6, 0.0, raw[:, 1]))
    col = _over(col, FOLD * 0.35, 0.9 * moth)
    ring = smooth(0.64, 0.69, mist(9.0, 23)) * smooth(0.76, 0.70, mist(9.0, 23)) * smooth(0.42, 0.62, mist(1.4, 29) + 0.25 * smooth(0.6, 0.0, raw[:, 1]))
    col = _over(col, HEM, 0.5 * ring) * (_soft(lum, 0.55) * (0.6 + 0.4 * ao))[:, None]
    return col, PALLOR['cur'] * smooth(0.12, 0.40, col.mean(1))


def sheet(p, n, ao, mist, cloud):
    lum, own, raw = read(p, n, cloud)
    stave = raw[:, 1] * 7.0 % 1.0  # seven staves of five lines, and what was written on them (the piece's own ink, kept to them)
    on = smooth(0.05, 0.13, raw[:, 1]) * smooth(0.95, 0.87, raw[:, 1]) * smooth(0.31, 0.27, np.abs(raw[:, 0]))
    line = smooth(0.30, 0.42, np.abs((stave - 0.15) / 0.70 * 5.0 % 1.0 - 0.5)) * (stave > 0.15) * (stave < 0.85)
    ink = np.maximum(smooth(0.46, 0.26, own.mean(1)) * smooth(0.02, 0.10, stave) * smooth(0.98, 0.90, stave), 0.55 * line * on)
    col = _over(np.tile(PAPER, (len(p), 1)), FOXED, 0.55 * smooth(0.40, 0.49, np.maximum(np.abs(raw[:, 1] - 0.5), 1.36 * np.abs(raw[:, 0]))) + 0.3 * mist(3.0, 7))
    return _over(col, INK, 0.9 * ink), PALLOR['page'] * (1.0 - ink)


def boards(p, n, ao, mist, cloud):
    lum, own, _ = read(p, n, cloud)
    return _wood(p, n, ao, mist, lum, np.tile(BOARD, (len(p), 1))), None


def man(p, n, ao, mist, cloud):
    lum, own, raw = read(p, n, cloud)
    x, y, z = raw.T
    ax = np.abs(x)
    skinned = np.clip((own.mean(1) - 0.16) * 5.0, 0, 1) * np.clip((own[:, 0] - own[:, 2]) * 6.0 + smooth(0.90, 0.95, y) + 0.25, 0, 1)
    head = smooth(0.775, 0.800, y + 0.25 * np.clip(z, 0, 0.1)) * smooth(0.120, 0.098, ax) * smooth(-0.085, -0.055, z)
    cuff = {'L': smooth(0.752, 0.778, y + 0.4 * (z - 0.08)) * smooth(0.140, 0.152, x) * smooth(0.055, 0.075, z), 'R': smooth(0.512, 0.492, y + 0.15 * (z - 0.05)) * smooth(-0.198, -0.212, x) * smooth(0.028, 0.050, z)}
    hand = np.maximum(cuff['L'], cuff['R'])
    skin = np.maximum(hand * smooth(0.10, 0.45, skinned + 0.2), head * smooth(0.12, 0.50, skinned + 0.12 * smooth(0.02, 0.06, z)))
    shirt = smooth(0.052, 0.040, ax - 0.16 * np.clip(y - 0.70, 0, 0.1)) * smooth(0.62, 0.65, y) * smooth(0.0, 0.03, z) * smooth(0.20, 0.32, own.mean(1)) * (1.0 - skin)
    # his clothes
    leg = np.maximum(smooth(0.455, 0.435, y - 0.12 * np.clip(z, 0, 0.2)) * smooth(0.02, 0.06, z), smooth(0.36, 0.34, y))
    col = _over(np.tile(COAT, (len(p), 1)), TROUSER, leg)
    worn = smooth(1.15, 1.9, lum) + 0.6 * smooth(0.52, 0.70, mist(2.6, 31))
    col = _over(col, RUSTY, np.clip(0.55 * worn, 0, 0.7) * (1.0 - 0.4 * leg))
    col = _over(col, SHOE, smooth(0.088, 0.076, y))
    col = _over(col, SHIRT, shirt)
    col = col * (_soft(np.minimum(lum, 1.8), 0.75) * (0.90 + 0.20 * mist(9.0, 11, p * np.array((1.0, 0.2, 1.0)))) * (0.50 + 0.50 * ao))[:, None]
    # his head and his hands
    pale = np.median(own[skin > 0.5].mean(1)) if (skin > 0.5).any() else 0.5
    tone = np.clip(own.mean(1) / pale, 0.25, 1.35)
    face = _over(np.tile(TALLOW, (len(p), 1)), LINE, 0.75 * smooth(0.92, 0.42, tone))
    face = _over(face, LIVID, 0.45 * smooth(0.45, 0.70, mist(2.2, 37)) + 0.35 * hand)
    socket = np.exp(-(((ax - 0.040) / 0.030) ** 2 + ((y - 0.884) / 0.024) ** 2)) * smooth(0.05, 0.08, z)
    face = _over(face, LINE * 0.8, 0.65 * socket)
    mouth = np.exp(-((x / 0.028) ** 2 + ((y - 0.809) / 0.006) ** 2)) * smooth(0.08, 0.10, z)
    face = _over(face, LIP * 0.6, 0.8 * mouth)
    face = face * (np.clip(0.55 + 0.45 * tone, 0.4, 1.12) * (0.70 + 0.30 * ao))[:, None]
    col = _over(col, face, skin)
    lit = PALLOR['skin'] * skin * smooth(0.10, 0.40, col.mean(1))
    for s, (ex, ey) in {'L': (0.0335, 0.887), 'R': (-0.0365, 0.880)}.items():  # "blue eyes", bulging, "glassy", "sightless"
        r = np.hypot((x - ex) / 0.0165, (y - ey) / 0.0125)
        on = smooth(1.08, 0.86, r) * smooth(0.062, 0.078, z) * (head > 0.5)
        ball = _over(np.tile(_hex(0xb9b8ae), (len(p), 1)), _hex(0x5f7f98), smooth(0.66, 0.50, r))
        ball = _over(ball, _hex(0x141a20), smooth(0.24, 0.12, r))
        col = _over(col, ball, on)
        lit = lit * (1 - on) + 0.42 * on
    return col, lit


def chair(p, n, ao, mist, cloud):
    lum, _, _ = read(p, n, cloud, facing=0.0)
    return _wood(p, n, ao, mist, lum, np.tile(CHAIR, (len(p), 1)), (7.0, 0.6, 7.0)), None


def viol(p, n, ao, mist, cloud):
    lum, own, raw = read(p, n, cloud, facing=0.0)
    red = np.clip((own[:, 0] - own[:, 2]) * 4.0, 0.0, 1.0)
    varnish = _over(np.tile(WARM, (len(p), 1)), VARNISH, smooth(1.15, 0.55, lum)) * np.clip(0.55 + 0.55 * own.mean(1) / 0.32, 0.4, 1.35)[:, None]
    col = _over(own * 0.95, varnish, red)
    f = np.exp(-(((np.abs(raw[:, 0]) - 0.080) / 0.010) ** 2)) * smooth(0.240, 0.262, raw[:, 1]) * smooth(0.365, 0.345, raw[:, 1]) * smooth(0.3, 0.7, n[:, 2] * 0 + 1)
    return _over(col, VARNISH * 0.4, 0.35 * f) * (0.55 + 0.45 * ao)[:, None], None


def bow(p, n, ao, mist, cloud):
    _, own, _ = read(p, n, cloud, facing=0.0)
    return own * np.array([0.80, 0.76, 0.68]), None


OWN = {'frame': frame, 'case': casement, 'shut': frame, 'cur': curtain, 'page': sheet, 'boards': boards, 'man': man, 'chair': chair, 'viol': viol, 'bow': bow}


def paint(surf, kit, skin, mod, sk):
    whole = mod.whole()

    def colour(shell, p, n, ao):
        def mist(scale, seed, q=p):
            return _mist(q, scale, seed)
        if shell.name == 'dark':
            return np.tile(_hex(0x050506), (len(p), 1)), None
        return OWN[shell.kin or shell.name](p, n, ao, mist, shell.cloud)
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
