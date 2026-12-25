"""
Dr Muñoz's flesh giving way when his pump fails (his change of phase, 2026-12-21, the boss rework programme; docs/creature_models/
dr_munoz.md, Phase). "Cool Air": the cold "had been keeping him alive", and when the pump fails he goes on by will alone, "that strange
and terrible will"; by the end the "dark, slimy trail" leads to the couch, and the man is "a liquescent horror". Four morphs of his
body (morphs.py), each let in on its own beat as the cold leaves him: his face sagging (the cheeks, the lower lids, the jowls under the
beard, the mouth's corners); the skin of his face and hands slackening into the bone and going dark as it does (the darkening is the
skin shader's, by how far the morph moves it: dr_munoz.SHADES); and his blood, which is dark, seeping out at the collar and at the
cuffs, a band of it at the cloth's edge with runs below. Each is a smooth field over the body as made (the left's, mirrored to the
right); metres, his left +x, ahead +z (dr_munoz.J).
"""

from __future__ import annotations

import numpy as np

EYE = (0.046, 1.53)  # (|x|, y) of the eyes (dr_munoz._EYE)
MOUTH = 1.445  # the line between the lips, in the beard
BEARD = 1.455  # the beard's top on the cheeks: above it the face is bare skin
HAIR = 1.585  # the hair's line over the brow
ELBOW, KNUCKLE = (0.36, 1.091, -0.085), (0.591, 0.819, -0.005)  # the forearm and the hand's axis (dr_munoz.J, the left's)
CUFF = 0.28  # along that axis from the elbow, metres: the shirt's cuff's edge, where the hand comes out of the sleeve
COLLAR = 1.385  # the shirt's collar's top, under the beard
NECK_Z = -0.01  # the neck's axis, before and behind


def _owned(bone_names, w, bones):
    return (np.isin(bone_names, bones) * np.asarray(w)).sum(1)


def _face(p, bone_names, w, ahead=0.06):
    """How much a point is of his face: on the head or the jaw, before the ears, under the hair."""
    on = _owned(bone_names, w, ('head', 'jaw'))
    return on * np.clip((p[:, 2] - ahead) / 0.03, 0.0, 1.0) * np.clip((HAIR - p[:, 1]) / 0.01, 0.0, 1.0)


def _bump(p, x, y, sx, sy):
    """A smooth swelling about (±x, y), sx wide and sy high."""
    return np.exp(-((np.abs(p[:, 0]) - x) / sx) ** 2 - ((p[:, 1] - y) / sy) ** 2)


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _arm(p):
    """Each point's place along its side's forearm and hand (from the elbow, metres), how far it is from that axis, and its angle about
    it (0 on the back of the hand, the side away from the palm)."""
    side = np.where(p[:, 0] >= 0, 1.0, -1.0)
    q = p * np.stack([side, np.ones(len(p)), np.ones(len(p))], 1)
    a, b = np.array(ELBOW), np.array(KNUCKLE)
    ax = (b - a) / np.linalg.norm(b - a)
    t = (q - a) @ ax
    off = (q - a) - t[:, None] * ax
    back = np.array([0.767, 0.459, -0.448])  # (away from the palm: dr_munoz.J['palm'] turned about)
    back = back - (back @ ax) * ax
    back /= np.linalg.norm(back)
    up = np.cross(ax, back)
    return t, np.linalg.norm(off, axis=1), np.arctan2(off @ up, off @ back)


def sag(p, n, bone_names, w):
    """The face fallen: the cheeks dragged 6 mm down and the lower lids 3 mm, the upper lids heavy over the eyes, the jowls under the
    beard 5 mm down and a little out, the mouth's corners pulled down; the whole lower face a little lower."""
    f = _face(p, bone_names, w)
    side = np.sign(p[:, 0])
    cheek = _bump(p, 0.05, 1.475, 0.024, 0.022) * f
    lower = _bump(p, 0.04, EYE[1] - 0.014, 0.015, 0.006) * f
    upper = _bump(p, 0.04, EYE[1] + 0.012, 0.016, 0.006) * f
    jowl = _bump(p, 0.052, 1.42, 0.024, 0.024) * f
    corner = _bump(p, 0.024, MOUTH, 0.01, 0.01) * f
    low = _smooth(1.47, 1.43, p[:, 1]) * f
    out = np.zeros_like(p)
    out[:, 0] = 0.0015 * side * jowl
    out[:, 1] = -0.006 * cheek - 0.003 * lower - 0.0025 * upper - 0.005 * jowl - 0.004 * corner - 0.002 * low
    out[:, 2] = 0.001 * cheek + 0.0015 * jowl - 0.001 * corner
    return out


def slack(p, n, bone_names, w):
    """The skin let go into the bone, along it: the eyes sunk in their sockets (3.5 mm), the cheeks hollowed under the bones (4 mm), the
    temples and the brow drawn in; the backs of the hands and the fingers thinned to the bone (2.2 mm, 1.4 mm). It goes dark as it does
    (SHADES)."""
    f = _face(p, bone_names, w) * _smooth(BEARD - 0.008, BEARD + 0.008, p[:, 1])  # (the bare skin: not the beard)
    temple = _face(p, bone_names, w, ahead=0.03) * _bump(p, 0.068, 1.55, 0.013, 0.022)
    face = (0.0035 * _bump(p, EYE[0] - 0.004, EYE[1], 0.02, 0.014) + 0.004 * _bump(p, 0.055, 1.47, 0.018, 0.016)
            + 0.0015 * _bump(p, 0.0, 1.565, 0.04, 0.015)) * f + 0.003 * temple
    t, _, _ = _arm(p)
    fingers = _owned(bone_names, w, ('thL', 'thR', 'f1L', 'f1R', 'f2L', 'f2R'))
    mostly = _smooth(0.3, 0.7, _owned(bone_names, w, ('handL', 'handR')) + fingers)  # (not the coat's hem a finger's weight strays onto)
    hand = _owned(bone_names, w, ('handL', 'handR')) * _smooth(CUFF + 0.005, CUFF + 0.02, t) * mostly
    fingers = fingers * mostly
    depth = np.minimum(face, 0.0045) + 0.0022 * hand + 0.0014 * fingers
    return -depth[:, None] * np.asarray(n, float)


RUNS = ((-0.03, 1.33), (-0.011, 1.30), (0.008, 1.345), (0.027, 1.31))  # the collar's runs down the shirt's front: x and how low each gets
CUFF_RUNS = ((-0.5, 0.33), (0.15, 0.315), (0.7, 0.34))  # the cuffs': the angle about the arm and how far down the hand each gets


def collar(p, n, bone_names, w):
    """His blood seeping out at the collar: a band of it soaked into the collar's top all round under the beard, and runs of it down the
    shirt's front. A breath of a swelling out along the skin (0.8 mm at its fullest): what the shader darkens by (SHADES)."""
    on = _owned(bone_names, w, ('neck', 'chest', 'spine', 'clavL', 'clavR'))
    r = np.hypot(p[:, 0], p[:, 2] - NECK_Z)
    near = _smooth(0.095, 0.08, r) * on
    band = np.exp(-((p[:, 1] - COLLAR) / 0.012) ** 2)
    front = _smooth(0.02, 0.05, p[:, 2])
    runs = np.zeros(len(p))
    for x, end in RUNS:
        along = _smooth(end - 0.012, end + 0.01, p[:, 1]) * _smooth(COLLAR + 0.01, COLLAR - 0.005, p[:, 1])
        runs = np.maximum(runs, np.exp(-((p[:, 0] - x) / 0.006) ** 2) * along * (0.45 + 0.55 * (p[:, 1] - end) / (COLLAR - end)))
    g = near * np.maximum(band, runs * front)
    return 0.0008 * g[:, None] * np.asarray(n, float)


def cuffs(p, n, bone_names, w):
    """His blood seeping out at the cuffs: soaked into the cuff's edge all round, and runs of it over the backs of the hands."""
    on = _owned(bone_names, w, ('foreL', 'foreR', 'handL', 'handR'))
    t, r, a = _arm(p)
    band = np.exp(-((t - CUFF) / 0.009) ** 2) * _smooth(0.075, 0.06, r)
    runs = np.zeros(len(p))
    for at, end in CUFF_RUNS:
        da = np.angle(np.exp(1j * (a - at)))
        along = _smooth(end + 0.008, end - 0.008, t) * _smooth(CUFF - 0.004, CUFF + 0.004, t)
        runs = np.maximum(runs, np.exp(-(da / 0.22) ** 2) * along * (0.45 + 0.55 * (end - t) / (end - CUFF)))
    g = on * np.maximum(band, runs * _smooth(0.06, 0.045, r))
    return 0.0008 * g[:, None] * np.asarray(n, float)


MORPHS = {'slack': slack, 'collar': collar, 'cuffs': cuffs, 'sag': sag}  # (the three that darken first: only the first four can)
SHADES = {'slack': 0.8, 'collar': 1.8, 'cuffs': 1.8}  # how dark each makes the skin at its fullest (past one: its middle soaks through
# first and its runs after, as its weight comes in; morphs.py)
