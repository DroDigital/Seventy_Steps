"""
Old Ephraim's face come up through Asenath's (his change of phase, 2026-12-21, the boss rework programme; docs/creature_models/
ephraim_waite.md, Phase). "The Thing on the Door-step": his own face "wolfish, saturnine"; in whatever body he holds "the same blazing
vision" and "the same firm mouth"; "old Ephraim's soul glaring out of that she-devil's eyes". Four morphs of her face (morphs.py), each
let in on its own beat as he takes her: the brow knit and drawn down, the eyes narrowed under it to his glare, the mouth pressed firm with
its corners drawn down, the cheeks hollowed. Each is a smooth swelling about a point of her face (the left's, mirrored to the right), on
the head's and the jaw's points before the ears; metres, her left +x, ahead +z, as she was made (ephraim_waite.J).
"""

from __future__ import annotations

import numpy as np

EYE = (0.033, 1.465)  # (|x|, y) of the pupils (ephraim_waite._EYE)
MOUTH = 1.394  # the line between the lips


def _face(p, bone_names, w):
    """How much a point is of her face: on the head or the jaw, before the ears, not the hair over the brow."""
    owned = (np.isin(bone_names, ('head', 'jaw')) * np.asarray(w)).sum(1)
    ahead = np.clip((p[:, 2] - 0.06) / 0.03, 0.0, 1.0)
    return owned * ahead * (p[:, 1] < 1.515)


def _bump(p, x, y, sx, sy):
    """A smooth swelling about (±x, y), sx wide and sy high."""
    return np.exp(-((np.abs(p[:, 0]) - x) / sx) ** 2 - ((p[:, 1] - y) / sy) ** 2)


def _side(p):
    return np.sign(p[:, 0])


def brow(p, n, bone_names, w):
    """The brow knit and drawn down: each brow pulled 7 mm down and 4 mm in to the nose and pushed forward over the eye, the skin
    between them furrowed back."""
    f = _face(p, bone_names, w)
    g = _bump(p, 0.03, 1.489, 0.022, 0.011) * f
    furrow = np.exp(-(p[:, 0] / 0.007) ** 2 - ((p[:, 1] - 1.484) / 0.01) ** 2) * f
    out = np.zeros_like(p)
    out[:, 0] = -0.004 * _side(p) * g
    out[:, 1] = -0.0068 * g - 0.002 * furrow
    out[:, 2] = 0.003 * g - 0.0025 * furrow
    return out


def glare(p, n, bone_names, w):
    """The eyes narrowed under the brow: the upper lids brought 4.5 mm down, the lower 3 mm up, so her over-protuberant stare becomes
    his hard glare."""
    f = _face(p, bone_names, w)
    up = _bump(p, EYE[0], EYE[1] + 0.01, 0.016, 0.006) * f
    down = _bump(p, EYE[0], EYE[1] - 0.009, 0.015, 0.005) * f
    out = np.zeros_like(p)
    out[:, 1] = -0.0045 * up + 0.003 * down
    out[:, 2] = 0.001 * down
    return out


def mouth(p, n, bone_names, w):
    """The firm mouth: the lips pressed thin together toward their line, and the corners drawn down and back."""
    f = _face(p, bone_names, w)
    lips = np.exp(-(p[:, 0] / 0.026) ** 2 - ((p[:, 1] - MOUTH) / 0.014) ** 2) * f
    corner = _bump(p, 0.026, MOUTH, 0.009, 0.008) * f
    out = np.zeros_like(p)
    out[:, 0] = -0.002 * _side(p) * corner
    out[:, 1] = -0.4 * (p[:, 1] - MOUTH) * lips - 0.0055 * corner
    out[:, 2] = -0.0015 * lips - 0.002 * corner
    return out


def gaunt(p, n, bone_names, w):
    """The cheeks hollowed under the bones, 5.5 mm in along the skin: "wolfish, saturnine"."""
    g = _bump(p, 0.05, 1.414, 0.013, 0.017) * _face(p, bone_names, w)
    return -0.0055 * g[:, None] * np.asarray(n, float)


MORPHS = {'brow': brow, 'glare': glare, 'mouth': mouth, 'gaunt': gaunt}
