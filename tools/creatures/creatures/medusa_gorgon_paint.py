"""
The Gorgon's page (docs/creature_models/medusa_gorgon.md): the texture Tripo AI painted on the body it made from the sheet's words (the
high-collared charcoal-black gown, the laced boots, the pale face with dark lips, the hair drawn tight), found again on the baked mesh,
and by hand what the tale asks and must read at the game's distance:

- her skin "a deep olive—like old ivory": the pale skin Tripo painted drawn toward old ivory with olive in it, its lightness kept;
- "her eyes were large and very dark": each eye laid again larger than Tripo's, near black, a cold wet glint at its top (no glow of its
  own: the tale's eyes, not the frames' white light), the lids about them shadowed so they read as two dark pits from afar;
- her dark lips and her dark nails ("claws out like a leopard's") kept dark;
- the hair on her scalp jet black ("jet black hair");
- the ten ropes, which are none of the generator's: the hair it made on her head (the locks drawn back over her right ear), laid along each in strands wound
  about one another, dark between them and oily on their backs ("arrange itself in distinct ropes or strands"; "half-oily, half-crinkly"; "oily inkiness").

Since 2026-12-28 she wears the generator's own picture (mends/medusa_gorgon.py), her eyes the size they were generated. Of this page only the ten ropes are
seen; the rest is only what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import tripo_paint as tp

import medusa_gorgon_hair as hair

IVORY = np.array([0.80, 0.74, 0.60])  # old ivory with olive in it: the hue her skin is drawn toward (its lightness its own)
INK = np.array([0.045, 0.043, 0.052])  # the hair on her scalp: jet black, a breath of blue
EYE = np.array([0.035, 0.028, 0.03])  # large and very dark
LIP = np.array([0.20, 0.09, 0.09])
EYE_R = (0.017, 0.0115)  # each eye laid again across and high (m): larger than Tripo's, so it reads
DRESS = 0.15  # the gown's luma at most: charcoal black
LOCKS = (-0.046, 0.074), (0.944, 0.026)  # where the hair the ropes wear lies on the right of her head: from how far ahead and how long, from how high and how wide (her height 1)
STRANDS = {'braid': (3, 0.30), 'tress': (2, 0.22)}  # how many strands a rope is wound of, and in how many metres one goes once about it
BLACK = 0.35, 0.62  # how much of the generator's colour that hair keeps (it came brown in its lights: mends/medusa_gorgon.py), and of its light


def _skin(col, lum, p, sk, surf):
    """Where her skin is: the face and the throat above the collar, the hands; pale, and on those bones."""
    bone = np.array(sk.names)[surf.bone]
    face = np.isin(bone, ['head', 'jaw', 'neck']) & (p[..., 2] > -0.02) & (p[..., 1] < 1.71)
    hands = np.char.startswith(bone, 'hand') | np.char.startswith(bone, 'f1') | np.char.startswith(bone, 'f2') | np.char.startswith(bone, 'th')
    return (face | hands) & (lum > 0.3)


def _ropes(p, bone, m):
    """Which texels are the ropes', and for each of those which rope's (its number), how far down it (metres) and how far round it (turns)."""
    spots, down, ahead, whose, girth = [], [], [], [], []
    for k, name in enumerate(hair.NAMES):
        line = hair.joints(name)
        length = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
        s = np.linspace(0.0, length[-1] + 0.03, 400)
        way = np.stack([np.interp(s, 0.5 * (length[1:] + length[:-1]), np.diff(line, axis=0)[:, i]) for i in range(3)], 1)
        at = np.stack([np.interp(s, length, line[:, i]) for i in range(3)], 1) + np.maximum(s - length[-1], 0.0)[:, None] * way / np.linalg.norm(way, axis=1, keepdims=True)
        spots.append(at)
        down.append(s)
        ahead.append(way / np.linalg.norm(way, axis=1, keepdims=True))
        whose.append(np.full(len(s), k))
        girth.append([hair._radius(name, min(v / length[-1], 1.0)) for v in s])
    spots, down, ahead, whose, girth = (np.concatenate(v) for v in (spots, down, ahead, whose, girth))
    on = m & (np.isin(bone, hair.ALL) | (bone == 'head'))
    far, near = cKDTree(spots).query(p[on], workers=-1)
    mine = (far < 1.3 * girth[near] + 0.004) & (np.isin(bone[on], hair.ALL) | (p[on][:, 2] < -0.05))
    on[on] = mine
    near = near[mine]
    d, off = ahead[near], p[on] - spots[near]
    u = np.cross(d, [1.0, 0.0, 0.0])
    u /= np.linalg.norm(u, axis=1, keepdims=True)
    v = np.cross(d, u)
    s = down[near] + (off * d).sum(1)
    return on, whose[near], s, np.arctan2((off * v).sum(1), (off * u).sum(1)) / (2.0 * np.pi)


def _there_and_back(v):
    """0 to 1 and back to 0, and so on."""
    return 1.0 - np.abs(v % 2.0 - 1.0)


def _wound(body, whose, s, turn):
    """The colour of the ropes: the generator's own hair from the side of her head, laid along the strands each is wound of."""
    braid = whose < len(hair.BRAIDS)
    many, wind = (np.where(braid, a, b) for a, b in zip(STRANDS['braid'], STRANDS['tress']))
    round_ = many * (turn + s / wind)
    strand, across = np.floor(round_) % many, round_ % 1.0
    high = float(body.P[:, 1].max())
    (z, long), (y, wide) = LOCKS
    wander = 0.05 * np.sin(9.0 * s + 2.1 * whose)  # (no strand lies dead straight along its rope: "half-crinkly")
    at = np.stack([z + long * _there_and_back(s / (long * high) + 0.37 * strand + 0.61 * whose), y + wide * np.clip(across + wander, 0.0, 1.0)], 1) * high
    mid, n = body.P[body.T].mean(1), np.cross(body.P[body.T[:, 1]] - body.P[body.T[:, 0]], body.P[body.T[:, 2]] - body.P[body.T[:, 0]])
    side = mid[(mid[:, 0] < -0.02 * high) & (n[:, 0] < 0.0) & (mid[:, 1] > 0.9 * high)]
    col = body.colour(side[cKDTree(side[:, [2, 1]]).query(at, workers=-1)[1]])
    lum = tp.luma(col)[:, None]
    col = (lum + (col - lum) * BLACK[0]) * BLACK[1]
    back = np.sin(np.pi * across) ** 0.55
    return col * (0.35 + 0.80 * back)[:, None]


def paint(surf, kit, skin, mod, sk):
    body = mod.made()
    m, p = surf.mask, surf.pos
    col = np.zeros(p.shape)
    col[m] = body.colour(p[m])
    lum = tp.luma(col)
    flesh = m & _skin(col, lum, p, sk, surf)
    warm = IVORY / tp.luma(IVORY) * lum[..., None]
    col = np.where(flesh[..., None], col + (warm - col) * 0.65, col)
    bone = np.array(sk.names)[surf.bone]
    rope, *where = _ropes(p, bone, m)
    cloth = m & ~flesh & ~rope & ~np.isin(bone, ['head', 'jaw'])
    col = np.where((cloth & (lum > DRESS))[..., None], col * (DRESS / np.maximum(lum, 1e-6))[..., None] * 0.6 + col * 0.4 * (DRESS / np.maximum(lum, 1e-6))[..., None], col)
    scalp = m & np.isin(bone, ['head']) & ((p[..., 2] < -0.0) | (p[..., 1] > 1.7)) & ~rope
    col = np.where(scalp[..., None], INK * (0.8 + 0.6 * tp.luma(col) / 0.2)[..., None].clip(0.8, 1.6), col)
    col *= (0.78 + 0.26 * surf.ao)[..., None]
    for name in ('eyeL', 'eyeR'):  # the large very dark eyes: the ball laid again, the lids shadowed about it
        c = np.array(mod.ANCHORS[name][1])
        d = np.sqrt(((p[..., 0] - c[0]) / EYE_R[0]) ** 2 + ((p[..., 1] - c[1]) / EYE_R[1]) ** 2)
        front = m & (p[..., 2] > c[2] - 0.03)
        col = np.where((front & (d < 1.9))[..., None], col * (0.45 + 0.55 * tp.ramp(1.0, 1.9, d))[..., None], col)
        col = np.where((front & (d < 1.0))[..., None], EYE, col)
        wet = front & (np.hypot((p[..., 0] - c[0] - 0.004) / 0.004, (p[..., 1] - c[1] - 0.004) / 0.003) < 1.0)
        col = np.where(wet[..., None], np.array([0.5, 0.52, 0.55]), col)
    mouth = m & (np.abs(p[..., 0]) < 0.024) & (np.abs(p[..., 1] - 1.553) < 0.008) & (p[..., 2] > 0.08)
    col = np.where(mouth[..., None], col + (LIP - col) * 0.75, col)
    nails = m & np.isin(bone, ['f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR']) & (tp.luma(col) < 0.25)
    col = np.where(nails[..., None], col * 0.5, col)
    if rope.any():
        col[rope] = _wound(body, *where)
    glow = np.zeros(m.shape)
    return np.clip(col, 0, 1) * m[..., None], glow * m
