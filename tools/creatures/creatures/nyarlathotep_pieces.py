"""
The Black Pharaoh's pieces, as Tripo AI made them, and where each is laid (docs/creature_models/nyarlathotep.md, Phase 20e; shells.py): the man in his
pleated linen, without the head, the hands and the feet he was made with; the young face, a mask that comes away; the neck and the back of the head behind
it; the pshent, cut from a gilt statue's head, and its tall back piece; the instrument of glass and metal; and the arm, twice. Faces +z, his left +x; metres.
"""

from __future__ import annotations

import numpy as np

import nyarlathotep_arm as arm
from nyarlathotep_wires import fewer
from shells import Piece, Pieces, smooth

WIDE = 2.1  # metres to one of the body as generated, across
YS, AT = (0.0, 0.030, 0.605, 0.845, 1.0), (-0.050, 0.012, 1.310, 1.800, 2.110)  # its heights, and where they go: a tall slim man, his belt high
BACK = 0.020  # (the made body stands so far behind its middle)
PIVOT = np.array([0.100, 0.790, -0.040])  # the left shoulder, as generated
DOWN = np.radians(47.0)  # its arms were made straight out: laid so far down
HEAD, HEAD_AT = 0.340, np.array([0.0, 1.778, 0.019])  # metres to one of the head; where the lowest of its neck goes
ARM = 0.640  # metres to one of the arm
SLIT, HIGH = 0.0045, 0.555  # half the parting down the front of the robe, as cut; the height it goes up to
HOLLOW = 0.058  # half as wide is what lies open behind it


def up(y):
    return np.interp(np.asarray(y, float), YS, AT)


# -- the pieces -----------------------------------------------------------------------------------------------------------------------------------


def _body(g, f):
    x, y, z = g.T
    a = np.abs(x)
    f = f - 0.0055 * smooth(0.150, 0.185, a) * smooth(0.700, 0.740, y)  # (a sleeve lies on its arm as thin as paper: thicker)
    made = f
    f = np.maximum(f, np.minimum(y - 0.850, np.maximum(y - 0.838, 0.036 - np.hypot(a, z + 0.010))))  # the neck cut in the collar's ring, and what is over it
    f = np.maximum(f, 0.029 - y)  # the feet, and the last of the hem
    mouth = (a - 0.240) * 0.945 - (y - 0.810) * 0.327  # the plane of a sleeve's mouth
    axis = np.hypot(y - 0.7835, z + 0.047)
    f = np.maximum(f, np.minimum(mouth - 0.003, y - 0.640))
    f = np.maximum(f, -np.maximum(axis - 0.0275, 0.165 - a))  # (and the arm out of the sleeve: another goes in there)
    # the front of the robe is a curtain: parted down its middle, and open behind
    slit = np.maximum(np.maximum(a - SLIT, y - HIGH), -z)
    room = np.maximum(np.maximum(a - HOLLOW * smooth(HIGH + 0.03, HIGH - 0.10, y), y - HIGH + 0.012), np.maximum(made + 0.0135, -0.012 - z))
    return np.maximum(f, -np.minimum(slit, room))


JAW = ((-0.40, 0.505), (-0.16, 0.490), (-0.04, 0.430), (0.06, 0.300), (0.13, 0.252), (0.24, 0.228), (0.50, 0.215))  # the line under the jaw: z, y
BEHIND = -0.150  # the mask ends behind the ears


def _mask_cut(g):
    """How far a point is outside the face (nought on its edge)."""
    x, y, z = g.T
    jaw = np.interp(z, [p[0] for p in JAW], [p[1] for p in JAW])
    return np.maximum((jaw - y) * 0.8, BEHIND - z)


def _mask(g, f):
    x, y, z = g.T
    out = np.maximum(np.maximum(f, _mask_cut(g)), y - 0.875)
    inside = np.maximum(f + 0.050, np.maximum(-0.20 - z, y - 0.830))  # hollow: a thickness left of it
    return np.maximum(out, -inside)


def _nape(g, f):
    x, y, z = g.T
    return np.maximum(np.maximum(f, 0.004 - _mask_cut(g)), y - 0.860)


def _bulb(y):
    return np.interp(y, (0.62, 0.70, 0.76, 0.80, 0.84, 0.88, 0.92, 0.96, 1.0), (0.158, 0.157, 0.150, 0.140, 0.121, 0.092, 0.066, 0.057, 0.055))


def _crown(g, f):
    """The pshent off the statue's brow, without the clasp at its front and the spike at its side."""
    x, y, z = g.T
    f = np.maximum(f, 0.390 + 0.24 * (z - 0.13) - y)
    clasp = np.maximum(np.maximum(np.abs(x) - 0.050, y - 0.500), 0.1285 + 0.02 * smooth(0.0, 0.05, np.abs(x)) * -1.0 - z)
    ears = np.maximum(0.120 - np.abs(x), y - 0.402)
    f = np.maximum(f, -ears)
    spike = np.maximum(_bulb(y) + 0.0015 - x, np.maximum(0.640 - y, np.abs(z + 0.020) - 0.045))
    return np.maximum(np.maximum(f, -clasp), -spike)


def _panel(g, f):
    x, y, z = g.T
    return np.maximum(np.maximum(f, _bulb(y) + 0.003 - x), 0.680 - y)


def _instrument(g, f):
    return np.maximum(f, 0.205 - g[:, 1])


PIECES = Pieces('nyarlathotep', {
    'robe': Piece('nyarlathotep_body', 0.0040, 0.0, _body, (6300, 3200, 1350), None,
                  lambda P: [(np.array([0.0, 0.79, 0.02]), 1.35, smooth(0.755, 0.775, P[:, 1]) * smooth(0.14, 0.11, np.abs(P[:, 0])))], 3),
    'mask': Piece('nyarlathotep_head', 0.0085, 0.0, _mask, (3500, 1500, 560), None,
                  lambda P: [(np.array([0.0, 0.52, 0.28]), 1.7, smooth(0.05, 0.16, P[:, 2]) * smooth(0.80, 0.70, P[:, 1]))]),
    'nape': Piece('nyarlathotep_head', 0.0095, 0.0, _nape, (420, 220, 110)),
    'crown': Piece('nyarlathotep_crown', 0.0060, 0.0, _crown, (1350, 620, 260), version=2),
    'panel': Piece('nyarlathotep_crown', 0.0040, 0.0, _panel, (90, 50, 24)),
    'instrument': Piece('nyarlathotep_instr', 0.0046, 0.0, _instrument, (2600, 1000, 330), far=fewer),
    'arm': Piece('nyarlathotep_arm', 0.0050, 0.0, lambda g, f: np.maximum(f, 0.012 - g[:, 1]), (1350, 600, 240), None,
                 lambda P: [(np.array([0.03, 0.84, 0.0]), 1.5, smooth(0.64, 0.70, P[:, 1]))]),
})


# -- where each stands ------------------------------------------------------------------------------------------------------------------------------

SHOULDER = np.array([PIVOT[0] * WIDE, float(up(PIVOT[1])), PIVOT[2] * WIDE + BACK])
OUT = np.array([np.cos(DOWN), -np.sin(DOWN), 0.0])  # the way the left arm goes at rest
PALM = np.array([-np.sin(DOWN), -np.cos(DOWN), 0.0])  # and the way its palm faces
UPPER, FORE = 0.326, float(np.linalg.norm(arm.WRIST - arm.ELBOW)) * ARM
ELBOW = SHOULDER + OUT * UPPER
SLEEVE = 0.040  # as generated: under this much below the arm's middle the sleeve hangs


def flare(y):
    """How much wider than it was made the robe is at a height, across and along: it stands off him, more the lower."""
    t = smooth(0.60, 0.03, y)
    return 1.0 + 0.26 * t ** 1.3, 1.0 + 0.36 * t ** 1.2


def robe_place(p):
    """The man in his linen: his belt raised, his robe let down to the floor and out, a little train behind, his arms laid down and the sleeves plumb."""
    p = np.asarray(p, float)
    x, y, z = p.T
    a, s = np.abs(x), np.where(x < 0, -1.0, 1.0)
    shut = SLIT * np.exp(-(a / 0.016) ** 2) * smooth(HIGH + 0.02, HIGH - 0.01, y) * smooth(-0.01, 0.02, z)  # the curtain drawn to
    a = np.maximum(a - 1.02 * shut * (a > SLIT * 0.5), 0.0)
    across, along_ = flare(y)
    mid = np.interp(y, (0.03, 0.2, 0.5, 0.6, 0.8), (-0.012, -0.012, -0.004, 0.006, -0.012))
    q = np.stack([a * across * WIDE, up(y), ((z - mid) * along_ + mid) * WIDE + BACK], 1)
    q[:, 2] -= 0.10 * smooth(0.14, 0.03, y) * smooth(0.0, -0.08, z)
    # the arm: about the shoulder, what is under it left hanging plumb
    w = smooth(0.080, 0.138, a) * smooth(0.60, 0.66, y)
    on = w > 0
    d = np.stack([a - PIVOT[0], y - PIVOT[1], z - PIVOT[2]], 1)[on] * [WIDE, 2.04, WIDE]
    hang = np.maximum(-d[:, 1] - SLEEVE * 2.04, 0.0)
    d[:, 1] += hang
    t = DOWN * w[on]
    turned_ = np.stack([d[:, 0] * np.cos(t) + d[:, 1] * np.sin(t), d[:, 1] * np.cos(t) - d[:, 0] * np.sin(t), d[:, 2]], 1)
    turned_[:, 1] -= hang * (1.0 - 0.10 * w[on])
    q[on] = SHOULDER + turned_
    q[:, 0] *= s
    return q


def head_place(p):
    """The head: its neck let out a little, to fill the collar, and let down into it, more at the back, where it was made cut short."""
    p = np.asarray(p, float)
    low, back = smooth(0.30, 0.06, p[:, 1]), smooth(0.02, -0.14, p[:, 2])
    wide = 1.0 + 0.20 * low
    return np.stack([p[:, 0] * wide, p[:, 1] - low * (0.05 + 0.13 * back), (p[:, 2] + 0.10) * (1.0 + 0.10 * low) - 0.10 - 0.05 * low * back], 1) * HEAD + HEAD_AT


BAND = np.array([0.0, 0.390, 0.13])  # the front of the crown's band, as generated
CROWN_FIT = np.array([0.785, 0.850, 0.900])  # metres to one of it: wide enough for his brow, and tall
BROW = np.array([0.0, float(HEAD_AT[1] + 0.775 * HEAD), 0.267 * HEAD + HEAD_AT[2] + 0.012])  # where its front sits on him


def crown_place(p):
    """The crown on his brow, tilted back as a pshent sits."""
    q = (np.asarray(p, float) - BAND) * CROWN_FIT
    t = np.radians(-4.0)
    return np.stack([q[:, 0], q[:, 1] * np.cos(t) - q[:, 2] * np.sin(t), q[:, 1] * np.sin(t) + q[:, 2] * np.cos(t)], 1) + BROW


def panel_place(p):
    """The tall back piece of the red crown: it was made at his left side, and goes up behind."""
    p = np.asarray(p, float)
    x, y, z = p.T
    t = (y - 0.68) / 0.32
    r = np.interp(t, (0.0, 1.0), (0.182, 0.222)) + (x - np.interp(y, (0.68, 0.82, 1.0), (0.150, 0.140, 0.158))) * 1.2
    return crown_place(np.stack([-(z + 0.020) * 1.9, 0.550 + t * 0.435, -r], 1))


ROD = 0.62  # metres to one of the instrument
GRIP = 0.290  # the height on it, as generated, that is held


def arm_place(p, s='L'):
    """The left arm along its line from the sleeve, its palm in and down; the right one its mirror."""
    p = np.asarray(p, float)
    x, y, z = p.T
    bend = np.maximum(arm.ELBOW[1] - y, 0.0)  # (it was made with its upper arm bent out: straight, inside the sleeve)
    x = x - arm.ELBOW[0] - 0.16 * bend - 0.4 * bend ** 2 + 0.010 * smooth(arm.ELBOW[1], arm.WRIST[1], y)
    z = z - arm.ELBOW[2] - 0.044 * np.clip(y - arm.ELBOW[1], 0.0, None)
    thick = 1.0 + 0.12 * smooth(0.62, 0.40, y)
    q = ELBOW + OUT * ((y - arm.ELBOW[1]) * ARM)[:, None] + PALM * (z * ARM * thick)[:, None] + np.array([0.0, 0.0, -1.0]) * (x * ARM * thick)[:, None]
    return q * ([1.0, 1.0, 1.0] if s == 'L' else [-1.0, 1.0, 1.0])
