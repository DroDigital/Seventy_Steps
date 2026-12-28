"""
Rhan-Tegoth's hide, his limbs and claws, his locks and what he feeds on (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter, label
from scipy.spatial import cKDTree

from wear_retouch import ramp


LIMB = (46, 40, 37)  # black, and brown in its shadows
SKIN = (92, 86, 79)  # what shows between the tufts


def _limb(p):
    """“a black paw” on “six long, sinuous limbs” (The Horror in the Museum): "near black, wet, blue in the lights and brown in the shadows"
    (docs/creature_models/rhan_tegoth.md). It came ultramarine, and lit from one side alone: three of its four sides were a hole in the dark, in the darkest hall
    of the realm. The light is evened round it, so that its folds are seen ring on ring from every side; its deepest creases stay black and its gleams blue."""
    p.evened(0.35, 0.85, wide=0.05, most=3.6)
    fine, folds = gaussian_filter(p.L, 3), gaussian_filter(p.L, 26)
    p.L = p.L - 0.35 * (p.L - fine) + 0.75 * (fine - folds) * ramp(0.55, 0.35, p.L)  # (the folds stand out of it, and not what is finer,
    p.L = np.maximum(p.L, 0.0) + 0.07 * ramp(0.26, 0.06, p.L)  # none is a hole,
    p.L = np.where(p.L > 0.48, 0.48 + 0.45 * (p.L - 0.48), p.L)  # and its gleams are wet, not white)
    blue = p.hue(262, 70)
    p.ab = p.ab * (1.0 - 0.40 * blue)[..., None]
    p.dye(LIMB, 0.75, blue * ramp(0.42, 0.26, p.L), least=0.6)


def _lock(p):
    """The locks are "longer and thicker, and marked with spiral stripes—suggesting the traditional serpent-locks of Medusa" (the same). The generator wound a tan
    cord about them, as thin as a thread by the time it is on him: the stripe is made three times as broad, on the skin's own wrinkles to both sides of the cord,
    and paler; the skin between goes from ultramarine to the limbs' black."""
    warm, on = p.ab[..., 1], p.laid.astype(np.float32)
    about = gaussian_filter(warm * on, 60) / np.maximum(gaussian_filter(on, 60), 1e-3)
    cord = (gaussian_filter(warm, 2) - about > 0.013) & p.laid  # (yellower than what is about it, in his light and in his shade)
    part, _ = label(cord)
    cord = cord & (np.bincount(part.ravel())[part] > np.where(p.at[0][..., 1] > 0.70, 1500, 500))  # (and no mere stain, of which its head has more)
    q = p.at[0].reshape(-1, 3)
    near, _ = cKDTree(q[np.flatnonzero(cord.ravel())[::5]]).query(q, workers=-1, distance_upper_bound=0.05)
    stripe = ramp(0.021, 0.013, near.reshape(p.L.shape))
    blue = p.hue(262, 70)
    p.ab = p.ab * (1.0 - 0.65 * blue)[..., None]
    p.dye(LIMB, 0.6, blue * ramp(0.40, 0.24, p.L), least=0.6)
    p.evened(0.27, 0.6, 1.0 - stripe, wide=0.10)
    p.evened(0.57, 0.85, stripe, wide=0.05).dye((168, 144, 108), 0.9, stripe, least=0.5)


def _claw(p):
    """“a black paw ending in a crab-like claw”: it came a pale grey blue, like a mitten at the end of a black arm. It is a fifth darker and goes toward the
    limb's hue; its polish, the orange of its joints and the bone of its teeth stay."""
    shell = 1.0 - p.hue(50, 45) * ramp(0.03, 0.05, p.strength)
    p.light(0.78, shell, about=0.52).dye((60, 57, 58), 0.6, shell)


def _skin(p, to, wide, where=1.0):
    """Between the tufts one dull tan on both his sides; it came lit from his left, near white there and blue on his right. What is red stays red."""
    bare = where * (1.0 - p.hue(12, 60) * ramp(0.012, 0.026, p.strength))
    p.evened(to, 0.85, bare, wide=wide, most=2.0).dye(SKIN, 0.65, bare)


def _globe(p):
    """“an almost globular torso”, "the skin between the tufts a dull tan" (docs/creature_models/rhan_tegoth.md)."""
    _skin(p, 0.37, 0.25)


def _head(p):
    """The crown and the backs of the gills, which the generator left nearly white, go into the globe's skin; the face keeps the blue it came in, a third less
    of it, for the game's moon and lantern made it a kingfisher's on a black beast."""
    ahead = p.at[0][..., 2]
    p.ab = p.ab * (1.0 - 0.35 * p.hue(250, 70) * ramp(0.10, 0.25, ahead))[..., None]
    _skin(p, 0.38, 0.20, ramp(0.16, -0.12, ahead))


def _rhan_hide(p):
    """What he feeds on is "riddled with a million punctures" (The Horror in the Museum); the hide came whole."""
    q, _ = p.at
    r = np.random.default_rng(11)
    holes = np.stack([r.uniform(-0.38, 0.38, 900), r.uniform(0.0, 1.0, 900)], 1)
    size = 0.0026 + 0.0075 * r.random(len(holes)) ** 2.2
    near, k = cKDTree(holes).query(q[..., :2].reshape(-1, 2).astype(np.float32), workers=-1)
    near, k = near.reshape(p.L.shape), k.reshape(p.L.shape)
    ragged = near / size[k] + 0.35 * (p.L - gaussian_filter(p.L, 6)) / 0.05
    p.dye((112, 74, 52), 0.55, ramp(2.6, 1.0, ragged)).light(0.78, ramp(2.3, 1.0, ragged))  # (stained about each,
    p.dye((40, 20, 16), 0.95, ramp(1.12, 0.88, ragged), least=1.0).light(0.22, ramp(1.12, 0.88, ragged))  # and dark in it)


MENDED = {'rhan_hide': _rhan_hide, 'rhan_limb': _limb, 'rhan_lock': _lock, 'rhan_claw': _claw, 'rhan_tegoth': _globe, 'rhan_head': _head}
