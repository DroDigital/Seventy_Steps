"""
The triton's page (docs/creature_models/tritons.md, Phase 21a): the textures Tripo AI painted on the body and the shell, themselves (swim_page.py), found
again on the baked mesh: a brown man with wet black curls, a tail dark blue down the back and paler down the front of it, a cream shell with a rose
lip. No colour is chosen here. What is done to them:

  the light   Tripo's own, with every highlight: the sheen down the tail, the wet white on his breastbone and shoulders (the author, 2026-12-24: "yes i
              want the after"; the first page, the same day, had them evened out). Only a wide patch so light that the moon would burn it white is
              brought down, all of it together
  the dark    the tail's back and the fluke, near black as generated, are raised off the black of the ground; their lights are as they were
  the cast    the tail's blue is held to the steel and navy it has by daylight, which the game's moon would make a loud blue
  the waist   Tripo ended the tail in a line. Its own texels are carried up over the hip a hand's breadth, scale by scale, thinning as they go

A texel is over a centimetre, so each reads the mean of the few places about it; on the tail it reads the place alone, or the scales would melt into
one blue. His eyes, two texels each, are drawn where Tripo has them, in its own three tones of them.

Since 2026-12-28 they wear the generator's own pictures (tritons_wear.py, mends/tritons.py), and of this page nothing is seen: it is only what build.py
lays on the undressed model, and wear.py takes off again. The scales over the hip are the mend's since 2027-01-02.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import region_skin as rs
import tritons_body as made_by
import tritons_conch as conch
from swim_page import Wide, cast, own, raised, unit

MOST, SHELL = 0.52, 0.42  # how light a wide patch of him, and of his shell, may be before the moon burns it
TAIL, FLUKE = 0.18, 0.34  # how dark the back of the tail may be, and the fluke: Tripo's are near black, and were lost on the ground by night
STEEL = (0.84, 1.02, 1.16)  # the cast the tail is brought to: Tripo's blue is navy and steel by daylight, and by the game's blue moon went a loud blue
WHITE, IRIS, LID = (np.array(c) / 255 for c in ((150, 140, 126), (24, 24, 24), (70, 42, 30)))
EYES = ((0.0345, 1.853), (-0.0355, 1.854))  # where each looks out, on the body: across, up
SPECK, SHADE = 0.006, 0.05  # how far about each place its colour is read; how wide the painted light is read, metres
ROW, ROUND = 0.026, 26  # a scale's height, metres, and how many go round, where they thin out over the hip


@lru_cache(maxsize=None)
def _wide():
    return Wide(made_by.made(), SHADE)


def _chance(i, j):
    """A number of its own for each scale, 0..1."""
    v = np.sin(i * 127.1 + j * 311.7) * 43758.5453
    return v - np.floor(v)


def _scales(P):
    """The scales at each place: (how light it is within its scale, 0..1; that scale's own number; how high it sits)."""
    a = np.arctan2(P[:, 0], P[:, 2] - made_by.tail_at(P[:, 1])) / (2 * np.pi) + 0.5
    row = P[:, 1] / ROW
    best = np.full(len(P), -1.0)
    light, own, high = np.zeros(len(P)), np.zeros(len(P)), np.zeros(len(P))
    for d in (0, 1):  # each scale hangs over the two below it: the one from the row above lies on top
        i = np.floor(row) + d
        x = a * ROUND + 0.5 * (i % 2)
        j = np.floor(x)
        u, v = x - j - 0.5, i - row  # across it, and down it from its root
        within = v < 1.25 - 1.9 * u * u
        take = within & (best < d)
        best[take] = d
        light[take] = np.clip(0.25 + 0.75 * v[take] / 1.25 - 0.5 * np.abs(u[take]), 0, 1)
        own[take] = _chance(i[take], np.mod(j[take], ROUND))
        high[take] = (i[take] - 0.5) * ROW
    return light, own, high


def _over_hip(P):
    """How far each place over the waist is a scale yet, 0..1: they thin out one by one, lower on the belly than on the flanks."""
    light, chance, high = _scales(P)
    side = np.clip(np.abs(P[:, 0]) / 0.14, 0, 1)
    up = rs.smooth(made_by.WAIST - 0.085, made_by.WAIST + 0.125, high - 0.045 * side + 0.02)
    there = np.where(high < made_by.WAIST - 0.09, 1.0, chance > up) * (P[:, 1] < made_by.WAIST + 0.16)  # (whole or not at all: blue half laid on brown is mud)
    return there * (0.80 + 0.20 * light)


def _fish(P, N):
    """The tail's own colour, and over the waist the colour it has as far below it."""
    under = made_by.WAIST - 0.03
    y = np.where(P[:, 1] > under, 2.0 * under - P[:, 1], P[:, 1])
    q = np.column_stack([P[:, 0], y, P[:, 2] - made_by.tail_at(P[:, 1]) + made_by.tail_at(y)])
    fine, wide = own(made_by.made(), q, N, 0.0015), own(made_by.made(), q, N, 0.010)
    return (0.55 * fine + 0.45 * wide) * _wide().burnt(q, MOST)


def _man(P, N):
    """The man's own colour, and under the waist the colour he has as far over it."""
    over = made_by.WAIST + 0.03
    q = np.column_stack([P[:, 0], np.where(P[:, 1] < over, 2.0 * over - P[:, 1], P[:, 1]), P[:, 2]])
    return own(made_by.made(), q, N, SPECK) * _wide().burnt(q, MOST)


def paint(surf, kit, skin, mod, sk):
    m, p, bone = surf.mask, surf.pos, surf.bone
    col, glow = np.zeros(p.shape), np.zeros(m.shape)
    shell = m & (bone == sk.index('conch'))

    ij = tuple(np.argwhere(m & ~shell).T)
    P, N, ao = p[ij], unit(surf.nrm[ij]), surf.ao[ij]
    names = np.array(sk.names)[bone[ij]]
    x, y, z = P.T
    head = np.isin(names, ['head', 'neck', 'hairF', 'hairB', 'hairL', 'hairR'])
    web = np.char.startswith(names, 'fluke') | ((names == 'tail10') & (y < 0.34))
    out = np.zeros((len(P), 3))

    upper = y > made_by.WAIST - 0.12
    out[upper] = _man(P[upper], N[upper])

    lower = y < made_by.WAIST + 0.17
    fish = _fish(P[lower], N[lower])
    fin = web[lower]
    for part, foot in ((~fin, TAIL), (fin, FLUKE)):
        fish[part] = raised(fish[part] * cast(fish[part], STEEL, 0.9), foot, STEEL)
    there = (_over_hip(P[lower]) * ~head[lower])[:, None]
    out[lower] = out[lower] + (fish - out[lower]) * np.where((y[lower] < made_by.WAIST - 0.10)[:, None], 1.0, there)

    for at in EYES:  # the eye as he looks out of it: its white, the dark of it, the lash over it
        d = np.stack([(x - at[0]) / 0.0145, (y - at[1]) / 0.0072], 1)
        front = head & (z > 0.05)
        on = front & (np.linalg.norm(d, axis=1) < 1.0)
        out[on] = WHITE
        out[on & (np.abs(d[:, 0]) < 0.48)] = IRIS
        out[front & (np.abs(d[:, 0]) < 1.15) & (d[:, 1] > 0.8) & (d[:, 1] < 2.0)] = LID
    col[ij] = out * (0.80 + 0.22 * ao)[:, None]

    if shell.any():
        q = conch.from_laid(p[shell])
        col[shell] = own(conch.made(), q, _turned(unit(surf.nrm[shell])), 0.004) * Wide(conch.made(), 0.03).burnt(q, SHELL) * (0.74 + 0.28 * surf.ao[shell])[:, None]
    return np.clip(col, 0, 1) * m[..., None], glow


def _turned(n):
    """A way in the hand, on the shell as made."""
    return np.stack([n[:, 0], n[:, 2], -n[:, 1]], -1)
