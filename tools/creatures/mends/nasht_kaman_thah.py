"""
The pictures of “the bearded priests Nasht and Kaman-Thah” (tools/creatures/wear_retouch.py; The Dream-Quest of Unknown Kadath). They are one people and one
temple: Kaman-Thah came a pale friar in a violet-black habit beside a brown Nasht, and the two takes their crowns are made of came in two reds.
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

SKIN = (98, 60, 40)  # Nasht's own, as it came
HABIT = (112, 80, 54)  # a brown wool
BRICK = (138, 72, 58)  # the red of the cap
LINEN = (180, 163, 133)  # Nasht's robe behind him, where no shade is painted on it
GROOVE = {  # where a sleeve hung against the robe: (how high, how far to a side), the body one high (priests_pieces.py GROOVES)
    'nasht': ((0.33, 0.41, 0.45, 0.50, 0.55, 0.60, 0.70), (0.112, 0.112, 0.107, 0.0985, 0.092, 0.0885, 0.0885)),
    'kaman': ((0.37, 0.43, 0.455, 0.49, 0.52, 0.57, 0.65, 0.72), (0.161, 0.155, 0.146, 0.138, 0.133, 0.122, 0.112, 0.115)),
}


def _between(p, wide, hands):
    """How far each texel is of the cloth on either side of the groove between a sleeve and the robe, where the generator painted the dark of a place not
    seen: the game folds their arms before them and bares it. `wide`: how far to its side; below `hands` it is the robe's side alone, for there the hand hangs
    beside it, and what of it looks toward the robe is a thumb."""
    x, y = p.at[0][..., 0], p.at[0][..., 1]
    away = p.at[1][..., 0] * np.sign(x - np.sign(x) * (0.25 if p.piece == 'kaman' else 0.0))
    out = wide - np.interp(y, *GROOVE[p.piece])
    past = np.interp(y, (hands - 0.03, hands, hands + 0.07), (0.004, 0.008, 0.045))
    side = np.maximum(ramp(0.0, 0.35, away), ramp(hands, hands + 0.02, y))
    return side * ramp(-0.050, -0.028, out) * ramp(past, past - 0.006, out) * ramp(hands - 0.13, hands - 0.10, y) * ramp(0.74, 0.70, y)


def _let_up(p, dark, to, middle=0.0):
    """What is `dark` (0..1) let up to the light `to` of the cloth beside it, a fifth of its shade left; and in place of the threads that were lost in it
    those of the robe behind him, as high up, his belt with them."""
    p.L = p.L + (to - 0.20 * (to - p.L) - p.L) * dark

    def behind(q, _):
        return np.stack([middle * np.sign(q[:, 0]) + q[:, 2], q[:, 1], np.full(len(q), -0.09)], 1), np.tile((0.0, 0.0, -1.0), (len(q), 1))
    p.taken(0.9 * dark, behind, fine=0.016)


def _nasht(p):
    """His linen robe is one cream all round, but for its singed hem: under both arms, and behind his beard, stood a black and ragged blotch like a burn."""
    q = p.at[0]
    y = q[..., 1]
    to = np.interp(q[..., 0], (-0.10, 0.10), (0.70, 0.61))  # (as pale as the cloth beside it: the light on him came from his right)
    under = _between(p, np.abs(q[..., 0]), 0.47)
    bearded = ramp(0.060, 0.045, np.abs(q[..., 0])) * ramp(0.045, 0.055, q[..., 2]) * ramp(0.66, 0.68, y) * ramp(0.805, 0.795, y)
    bearded = bearded * ramp(0.022, 0.032, p.strength)
    dark = np.maximum(under, bearded) * ramp(to - 0.02, to - 0.15, p.L)
    p.dye(LINEN, 1.0, dark, least=0.85)
    _let_up(p, dark, to)
    _shins(p)


def _shins(p):
    """The plain shins his feet stand on go up into the robe and wear what little of an ankle the generator showed under the hem, which is its shadow: when a
    step or a stagger pushed one through the linen it stood there a black slit. Above the hem they are of the linen, as Kaman-Thah's are of his wool."""
    q = p.at[0]
    ankle = ramp(0.046, 0.036, np.hypot(np.abs(q[..., 0]) - 0.052, q[..., 2] + 0.042)) * ramp(0.054, 0.064, q[..., 1]) * ramp(0.092, 0.086, q[..., 1])
    ankle = ankle * ramp(0.42, 0.34, p.L)
    p.L = p.L + (0.63 + 0.4 * (p.L - 0.21) - p.L) * ankle
    p.dye(LINEN, 0.95, ankle, least=0.9)


def _kaman(p):
    """His face, his hands and his feet as brown as the other's, every line of them kept; his habit let up out of the black to a brown, its folds as they
    came."""
    q = p.at[0]
    y, wide = q[..., 1], np.abs(np.abs(q[..., 0]) - 0.25)  # (he was generated twice, side by side)
    bare = np.maximum(ramp(0.840, 0.858, y), ramp(0.055, 0.040, y))
    hand = ramp(0.60, 0.58, y) * ramp(0.34, 0.36, y) * ramp(0.120, 0.135, wide) * np.maximum(ramp(0.034, 0.044, p.strength), ramp(0.50, 0.58, p.L))
    flesh = np.maximum(bare, hand)
    skin = flesh * np.maximum(ramp(0.018, 0.030, p.strength), hand)  # (not his beard, his brows or the whites of his eyes)
    cloth = (1.0 - flesh) * ramp(0.055, 0.036, p.strength)  # (nor the hem the fire has singed)
    to = 0.23 - 0.075 * ramp(0.26, 0.24, q[..., 0]) * ramp(0.02, 0.06, q[..., 0]) * ramp(-0.03, 0.02, q[..., 2])  # (his robe is in shade there before)
    _let_up(p, _between(p, wide, 0.53) * (1.0 - hand) * ramp(to - 0.02, to - 0.09, p.L), to, middle=0.25)  # (the black under his arms, as under the other's)
    p.dye(SKIN, 0.85, skin).light(0.76, skin, about=0.72)
    under = cloth * ramp(0.60, 0.62, y) * ramp(0.86, 0.84, y) * ramp(0.02, -0.02, q[..., 2]) * ramp(0.18, 0.12, p.L)
    p.evened(0.20, 0.8, under, wide=0.03)  # (the black under his cowl, of which the back he was given shows the edges)
    p.dye(HABIT, 0.90, cloth, least=0.55).light(1.42, cloth, about=0.42)


def _high_back(p):
    """“their pshent-bearing heads”: the high back of the crown in the cap's own red, not a crimson beside it."""
    red = p.hue(22, 40) * ramp(0.05, 0.08, p.strength)
    p.dye(BRICK, 0.92, red)


MENDED = {'nasht': _nasht, 'kaman': _kaman, 'pshent2': _high_back}
