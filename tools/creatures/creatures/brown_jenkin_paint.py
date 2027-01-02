"""
Brown Jenkin's picture (docs/creature_models/brown_jenkin.md): what the tale gives ("The Dreams in the Witch House"), "it had long hair",
"the long, brownish hairs"; "its sharp-toothed, bearded face was evilly human while its paws were like tiny human hands"; "its
yellowish-white fangs". He is built in code and no generator ever made him, so he is dressed in what the generator made for others
(wear_swatch.py, 2026-12-28): a long brown coat from the flank of one of Ulthar's cats, darker down the spine, paler under the belly;
Charles Le Sorcier's face, gone grey and dull, for the man's face, the beard about it the coat's own hair hanging down; his skin on the
four tiny bare hands, paler than the hair; and a zoog's tail, warted, on the naked tail. The fangs, which "glistened shockingly", are the
brightest thing on him, before a dark mouth and a dark beard, and catch what light there is; the eyes are dark, lit of nothing (its violet
glow in the tale is Keziah's witch-light, not its own).
"""

from __future__ import annotations

import numpy as np

import wear_swatch as swatch

FUR = ('cats_of_ulthar', 90, (-0.12, 0.16, 0.42, 0.72), 0)  # the cat's flank: its hair runs from its head to its tail
MAN = ('charles_le_sorcier', 0, (-0.045, 0.037, 0.80, 0.942), 0)  # from the cap's rim to the beard
EYES = (0.5, 0.76)  # where the midst between that face's eyes is, in shares of the piece
SKIN = ('charles_le_sorcier', 0, (-0.028, 0.02, 0.918, 0.942), 0)  # his brow
SCALY = ('zoog', 90, (0.55, 0.86, 0.08, 0.20), 20)
CAT, FACE, HAND, TAIL = 0.42, 0.52, 0.42, 0.30  # metres those bodies would stand, as large as what is taken from them is laid here

COAT = (0.330, 0.212, 0.138)  # "brownish"
BELLY = (0.440, 0.318, 0.222)  # paler, and brown as well: he sits up on his haunches, and shows it
BARE = (0.320, 0.258, 0.220)  # a man's skin, grey and dull (the mean of it, its dark sockets counted: brow and cheeks come out more than twice as light)
PAW = (0.620, 0.515, 0.475)  # and on the tiny hands, three steps lighter than the hair they come out of
FLESH = (0.400, 0.290, 0.265)  # the naked tail: a rat's own
GRIME = np.array([0x22, 0x1c, 0x14]) / 255
FANG = np.array([0xff, 0xf2, 0xba]) / 255  # "yellowish-white"
ROOT = np.array([0xb0, 0x8e, 0x50]) / 255
GLISTEN = 0.85  # how far the fangs are seen by their own light: they are no wider than one dot of the game's picture
EYE = np.array([0x0c, 0x08, 0x07]) / 255


def mix(a, b, t):
    t = np.clip(t, 0, 1)
    return a + (b - a) * (t[..., None] if np.ndim(t) == 2 else t)


def smooth(lo, hi, x):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def lying(p, n):
    """Which way the hair lies: back along the body, down the legs, and down from the lip."""
    way = np.tile(np.array([0.0, -0.18, -1.0]), (len(p), 1))
    way[p[:, 1] < 0.062] = [0.0, -1.0, -0.25]
    beard = (p[:, 2] > 0.19) & (p[:, 1] < 0.082)
    way[beard] = [0.0, -1.0, 0.1]
    return way


def stroke(p):
    """
    How far each place of the lip and the beard lies right behind one of the two upper fangs, 0..1, and how far out from its middle. The
    spikes are thinner than a dot of the game's picture: each has its shape again on what it hangs before, a little broader and longer, so
    that the two still read a lantern's reach off.
    """
    down = np.clip((0.0755 - p[..., 1]) / 0.0275, 0, 1)
    half = 0.0020 * np.clip((1.0 - down) / 0.60, 0, 1) ** 0.75 * np.sqrt(np.clip(down / 0.09, 0, 1))
    off = np.abs(np.abs(p[..., 0]) - 0.0062 - 0.0006 * down)
    return smooth(half + 0.0002, half - 0.0002, off) * (half > 0.0002) * (p[..., 2] > 0.19), off / np.maximum(half, 0.0002)


def paint(surf, kit, skin, mod, sk):
    p, n, on = surf.pos, surf.nrm, surf.mask
    bone = np.array(sk.names)[surf.bone]
    is_ = lambda *names: np.isin(bone, names) & on  # noqa: E731
    S = mod.S
    up = n[..., 1]

    # the coat: long brown hair, the spine darker, the belly greyer and paler, grimed low, dark where one part lies against another
    fur = swatch.laid(surf, FUR, CAT, lying, seed=3)
    col = swatch.toned(fur, on, COAT, contrast=1.35)
    col = mix(col, swatch.toned(fur, on, BELLY, contrast=1.1), smooth(0.05, -0.65, up) * smooth(0.02, 0.05, p[..., 1]))
    spine = smooth(0.026, 0.004, np.abs(p[..., 0])) * smooth(0.2, 0.8, up)
    col = col * (1 - 0.42 * spine)[..., None]
    col = mix(col, GRIME, 0.45 * smooth(0.05, 0.015, p[..., 1]))
    shade = (0.42 + 0.62 * surf.ao) * (1 + 0.10 * up)
    col = col * shade[..., None]

    # the four tiny hands, bare, a man's; the knuckles dirty
    hands = is_('pawL', 'pawR') | (is_('footL', 'footR') & (p[..., 1] < 0.012 * S))
    ear = is_('earL', 'earR')
    bare = hands | ear
    skin_ = swatch.toned(swatch.laid(surf, SKIN, HAND, (0.0, 0.0, 1.0), seed=5, on=bare), bare, PAW, contrast=1.1)
    knuck = smooth(0.35, 0.9, kit.noise(260.0, seed=9))
    col = np.where(hands[..., None], mix(skin_, GRIME, 0.05 + 0.25 * knuck) * (0.70 + 0.35 * surf.ao)[..., None], col)
    col = np.where(ear[..., None], swatch.toned(skin_, bare, FLESH) * (0.45 + 0.6 * surf.ao)[..., None], col)

    # the naked tail, warted and ringed, darker to its tip
    tail = is_('tail1', 'tail2', 'tail3', 'tail4', 'tail5')
    along = np.clip((-p[..., 2] - 0.15 * S) / (0.25 * S), 0, 1)
    rings = 0.9 + 0.1 * np.sin(p[..., 2] * 900.0)
    warts = swatch.toned(swatch.laid(surf, SCALY, TAIL, (0.0, 0.0, -1.0), seed=7, on=tail), tail, FLESH, contrast=1.2)
    col = np.where(tail[..., None], warts * ((1.0 - 0.45 * along) * rings * (0.9 + 0.2 * up))[..., None], col)

    # the face, evilly human, bare under the brow; its beard runs into the coat
    eyes = np.mean([mod.ANCHORS[e][1] for e in ('eyeL', 'eyeR')], axis=0)
    man, there = swatch.thrown(surf, MAN, FACE, eyes, (1, 0, 0), (0, 1, 0), EYES)
    man = swatch.toned(man, there, BARE, contrast=0.72, hues=0.7, of=there & (np.abs(p[..., 0]) < 0.018))
    round_ = np.hypot(p[..., 0] / 0.0225, (p[..., 1] - 0.0905) / 0.0245)
    face = there & is_('head') & (p[..., 2] > 0.19 * S)
    col = np.where(face[..., None], mix(man, col, smooth(0.80, 1.02, round_)), col)

    # the mouth dark between the fangs; the eyes dark in their sockets, each with the least of a gleam
    mouth = np.array(mod.ANCHORS['mouth'][1])
    behind = smooth(0.020, 0.011, np.linalg.norm((p - mouth - [0.0, -0.007, 0.0]) * [1.0, 0.80, 0.9], axis=-1)) * smooth(0.080 * S, 0.074 * S, p[..., 1])
    col = col * (1 - 0.62 * behind * is_('head', 'jaw'))[..., None]  # (and the beard they hang before, in their shade)
    dark = smooth(0.0085, 0.004, np.linalg.norm((p - mouth) * [0.75, 1.6, 0.8], axis=-1)) * (is_('head', 'jaw') & (n[..., 2] > 0.1))
    col = mix(col, GRIME * 0.5, dark)
    for name, s in (('eyeL', 1), ('eyeR', -1)):
        e = np.array(mod.ANCHORS[name][1])
        off = (p - e) * [1.0, 1.15, 0.5]
        col = mix(col, EYE, smooth(0.0052, 0.0028, np.linalg.norm(off, axis=-1)) * is_('head'))
        gleam = np.linalg.norm(p - e - [0.0011 * s, 0.0012, 0.0], axis=-1) * is_('head') + 1.0 * ~is_('head')
        col = mix(col, np.array([0.72, 0.66, 0.52]), 0.8 * smooth(0.0016, 0.0008, gleam))
    spike = is_('head', 'jaw') & (swatch.shells(surf) <= 8)  # (the four spikes set in by hand)
    drawn, out = stroke(p / S)
    fang = np.maximum(spike, drawn * (is_('head', 'jaw') & (n[..., 2] > 0.1)))
    root = np.maximum(smooth(0.064 * S, 0.074 * S, p[..., 1]), 0.8 * smooth(0.45, 1.0, out) * ~spike)  # (yellower at the gum, and where it turns away)
    col = mix(col, mix(FANG, ROOT, 0.5 * root), fang)
    return np.clip(col, 0, 1) * on[..., None], GLISTEN * fang * (1.0 - 0.3 * root)
