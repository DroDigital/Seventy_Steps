"""
The Yithian's page (docs/creature_models/yithian.md, the remodel of 2026-12-24). Its colours are the ones Tripo AI gave each piece, found again where
that piece was laid (tripo_colours.py) and evened, not repainted: a wet grey hide that shines blue and brass along its ridges ("iridescent", "ridgy"), a
warted yellow globe with "three great dark eyes", red trumpets veined to their throats, violet-grey flowers on pale stalks, greenish feelers beaded
with pale points, black horn nippers with worn teeth, and a weapon of riveted iron and brass. Laid over them: a little more of the hide's sheen, for one
light at night shows less of it; the fringe's grey "rubbery" stuff; what a lamp must not burn; and two small lights, a wet point in each eye and a glint in the lens.

Since 2026-12-28 it wears the generator's own pictures (yithian_wear.py), which have the sheen too (mends/yithian.py). Of this page only the small blue light
in the weapon's glass is laid; the rest is only what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import yithian_rig as rig
import yithian_whole as made
from rhan_tegoth_paint import _hex, _mist, _over
from shelled import painted
from tripo_colours import own
from yithian_rig import smooth

PETROL, VIOLET, BRASSY = _hex(0x1f5552), _hex(0x54405c), _hex(0x705a28)
RUBBER, GLINT, SPARK = _hex(0x3a3a34), _hex(0xe2e8f2), _hex(0x9fc4dc)
WARM = np.array([1.07, 1.0, 0.86])  # the hide leant a little warm, or the night's blue takes all of its grey
LENS = (0.0, 0.44, 0.135)  # in the weapon as generated: the middle of its glass and how wide it is


def shade(ao, least):
    return (least + (1.0 - least) * ao)[:, None]


def sheen(col, lum, n, y, mist, much):
    """The hide's iridescence, on its lit ridges most: which of three colours a place turns to goes by the way it faces and how high it is, as oil on water."""
    turn = 1.7 * n[:, 0] + 1.1 * n[:, 1] - 0.9 * n[:, 2] + 2.1 * y + 1.5 * (mist(1.3, 3) - 0.5)
    for k, c in enumerate((PETROL, VIOLET, BRASSY)):
        on = smooth(0.30, 0.95, 0.5 + 0.5 * np.sin(np.pi * turn + 2.1 * k))
        col = _over(col, c * np.clip(lum, 0.3, 1.8)[:, None], much * on)
    return col


def skin(p, n, ao, mist, cloud):
    y, r = p[:, 1], np.hypot(p[:, 0], p[:, 2])
    col, lum, _ = own(p, n, cloud, 0.27, rich=1.3)
    col = col * WARM
    brow = smooth(1.46, 1.58, y) * smooth(2.16, 2.08, y) * smooth(0.02, 0.14, p[:, 2]) * smooth(0.36, 0.28, np.abs(p[:, 0]))
    col = col * (1.0 + (np.maximum(lum, 1.0) / np.maximum(lum, 0.1) - 1.0) * brow)[:, None]  # (three folds that read, from ahead, as a small smiling face)
    col = sheen(col, lum, n, y, mist, 0.36)
    fringe = smooth(0.30, 0.10, y + 0.10 * (mist(2.5, 7) - 0.5)) * smooth(0.40, 0.66, r)
    col = _over(col, RUBBER * np.clip(lum, 0.3, 1.6)[:, None], 0.6 * fringe)
    return col * shade(np.maximum(ao, 0.85 * brow), 0.55)


def globe(p, n, ao, mist, cloud):
    q = (p - rig.HEAD) / rig.HEAD_SIZE + [0.0, rig.CHIN, 0.0]
    col = own(p, n, cloud, 0.36, reach=0.12, share=0.6, knee=1.3, top=1.8, rich=1.2)[0] * shade(ao, 0.60)
    light = np.zeros(len(p))
    for at in made.EYES:
        lit = rig.unit(rig.unit(at - [0.0, 0.53, 0.0]) + np.array([0.30, 0.42, 0.10]))
        point = smooth(0.40, 0.24, np.linalg.norm(q - (at + 0.72 * made.EYE * lit), axis=1) / made.EYE)
        col = _over(col, GLINT, point)
        light = np.maximum(light, 0.30 * point)
    return col, light


def weapon(p, n, ao, mist, cloud):
    col, _, raw = own(p, n, cloud, 0.22, reach=0.2, share=0.3, knee=1.8, top=3.0, rich=1.3, facing=0.05)
    on = smooth(0.42, 0.50, raw[:, 2])
    glint = smooth(0.40, 0.20, np.hypot(raw[:, 0] - LENS[0] + 0.35 * LENS[2], raw[:, 1] - LENS[1] - 0.35 * LENS[2]) / LENS[2]) * on
    return _over(col * shade(ao, 0.60), SPARK, glint), 0.35 * glint


# each other piece: its middle brightness, and how it is evened
PIECES = {
    'jaw': dict(middle=0.27, reach=0.15, share=0.5, rich=1.5, knee=1.6, top=2.6),
    'trumpet': dict(middle=0.24, reach=0.10, share=0.4, knee=1.5, top=2.2, facing=0.35),
    'flower': dict(middle=0.35, reach=0.05, share=0.4, knee=1.3, top=1.9, facing=0.2),
    'feeler': dict(middle=0.30, reach=0.08, share=0.6, rich=1.9, knee=1.5, top=2.4),
}


def paint(surf, kit, skin_name, mod, sk):
    def colour(shell, p, n, ao):
        def mist(scale, seed, q=p):
            return _mist(q, scale, seed)
        if shell.name == 'skin':
            return skin(p, n, ao, mist, shell.cloud), None
        if shell.name == 'globe':
            return globe(p, n, ao, mist, shell.cloud)
        if shell.name == 'weapon':
            return weapon(p, n, ao, mist, shell.cloud)
        return own(p, n, shell.cloud, **PIECES['jaw' if shell.kin.startswith('jaw') else shell.kin])[0] * shade(ao, 0.60), None
    return painted(surf, mod.whole(), colour)
