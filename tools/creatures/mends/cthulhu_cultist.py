"""
The cultist's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

import paint
from wear_retouch import lab, ramp

EYES = (-0.0206, 0.9318), (0.0153, 0.9328)  # the middle of each of his eyes, seen from ahead
OPEN = 0.0070, 0.0049  # how far his lids stand open about it, to a side and up or down
IRIS, PUPIL = 0.0025, 0.0011
WHITE, BLOOD, PALE = (226, 216, 190), (150, 66, 52), (92, 108, 108)  # the ball, its corners, the iris
MUD = ('cthulhu_cultist', -38, (-0.105, -0.045, 0.320, 0.455), 0)  # what has dried on his right thigh
DIRT = (84, 77, 65)
WET = (70, 67, 60)  # the crust about his hips behind, wet through as it is before: dried pale in its crests it read as a spotted hide
GREY = (143, 136, 119)  # the morass's mud, dried thin on bare skin: olive enough that a lantern does not turn it to clean flesh
CALM = 0.42  # how light that mud is, one place with another
SCRAP = (-0.012, 0.593, 0.060)
HIPS = 0.545, 0.592  # between these the generator had put a sewn band about him


def _creep(q, seed, down=1.6):
    """How far a crust of mud has crept at each place about the hips, 0..1: in lobes, `down` times longer than they are wide."""
    way = np.array([1.0, 1.0 / down, 1.0])
    return sum(share * paint._value_noise(q * way * grain + seed, seed + k) for k, (share, grain) in enumerate(((0.5, 24.0), (0.3, 55.0), (0.2, 130.0))))


def _caked(p):
    """The band about his hips, its strap and its hem, gone under a crust of mud that has crept up his back and down his thighs, here far and there hardly."""
    q, _ = p.at
    x, y, z = np.moveaxis(q, -1, 0)
    behind, hips = ramp(0.02, -0.02, z), ramp(0.17, 0.16, np.abs(x))
    low, high = HIPS[0] - y, y - HIPS[1]  # (how far below the band, and above it)
    down, up = (ramp(0.36, 0.66, paint._value_noise(q * np.array([grain, 2.0, grain]) + 4.0, seed)) for grain, seed in ((15.0, 21), (19.0, 24)))
    out = np.maximum(np.maximum(low, high), 0.0) / np.where(low > 0.0, 0.018 + 0.110 * down, 0.010 + 0.105 * up)
    cleft = behind * ramp(0.018 + 0.040 * _creep(q, 31), 0.004, np.abs(x)) * ramp(0.440, 0.470, y) * (low > 0.0)
    much = hips * np.maximum(1.0 - out, cleft)  # (1 on the band, to nothing where no mud has crept)
    crust = np.maximum(ramp(0.40, 0.52, 0.66 * much + 1.05 * (_creep(q, 3) - 0.5) + 0.08), ramp(1.0, 0.9, out) * (out <= 0.0)) * (much > 0.02)
    scrap = p.ball(SCRAP, 0.036, 0.45) * ramp(0.0, 0.02, z) * (0.6 + 0.4 * ramp(0.40, 0.55, _creep(q, 61)))  # (of the band, loose beside his navel: gone under it too)
    crust = np.maximum(crust, scrap)
    light, colour = p.covered(crust > 0.0, MUD, np.array([0.0, -1.0, 0.0]), seed=2, wide=0.040, even=0.8)
    film = hips * ramp(0.02, 0.60, much) * ramp(0.30, 0.60, _creep(q, 11)) * (1.0 - crust) * behind  # (and a thin film of it beyond)
    p.light(0.66, film).dye(DIRT, 0.6, film)
    wet = 0.12 * ramp(0.62, 0.80, light) * ramp(0.45, 0.62, _creep(q, 53))  # (a gleam on some of its crests)
    light = CALM + (light - CALM) * (1.0 - 0.45 * behind)  # (its pits stood so black in it there that they made a pattern)
    p.over(light * 0.58 + wet, colour, np.maximum(crust * (0.35 + 0.65 * behind), scrap))
    p.dye(WET, 0.70, crust * behind)


def _cultist(p):
    """“Void of clothing, this hybrid spawn were braying, bellowing, and writhing about a monstrous ring-shaped bonfire” (The Call of Cthulhu), in “the black
    morass”: the generator lit his shins by that fire, which is wherever he stands no longer there. They are the mud's grey with the flesh still under it, as
    the rest of him. The leather band it had sewn about his hips is gone under the mud that is caked on his thighs. What was clean bare
    skin has the same mud dried thin on it, for he is caked grey with it (data/bestiaryNotes). And his staring mad eyes
    (docs/creature_models/cthulhu_cultist.md), two black hollows, show their whites all round."""
    q, n = p.at
    fire = p.hue(46.0, 48.0) * ramp(0.13, 0.22, p.strength / np.maximum(p.L, 0.08)) * ramp(0.62, 0.45, q[..., 1])
    p.dye((136, 117, 102), 0.9, fire, 0.35).light(1.0 + 0.45 * ramp(0.50, 0.20, p.L), fire)

    skin = ramp(0.17, 0.30, p.L) * ramp(0.085, 0.060, p.strength) * ramp(0.010, 0.020, p.strength)  # (the blood in his mouth is stronger; his hair is grey)
    film = 0.55 + 0.45 * ramp(0.30, 0.62, _creep(q, 47))  # (the mud has dried in lobes, here thinner and there thicker)
    p.dye(GREY, 0.72, skin * film, 0.35).light(1.0 - 0.16 * film, skin)
    _caked(p)
    for x, y in EYES:  # (soot and sleeplessness: each eye stands in a dark hollow, and is seen from further off)
        hollow = np.hypot((q[..., 0] - x) / 0.0150, (q[..., 1] - y - 0.0010) / 0.0115)
        p.light(0.55, ramp(1.0, 0.55, hollow) * (q[..., 2] > 0.025))

    white, blood, pale = (lab(np.array(c, np.float32)) for c in (WHITE, BLOOD, PALE))
    face = (q[..., 2] > 0.030) & (n[..., 2] > 0.2)
    for x, y in EYES:
        dx, dy = q[..., 0] - x, q[..., 1] - y
        far, ring = np.hypot(dx / OPEN[0], dy / OPEN[1]), np.hypot(dx, dy)
        ball = face * (1.0 - ramp(0.80, 1.0, far))
        gleam = ramp(0.55, 0.75, p.L) * (ring < IRIS * 1.3)
        eye = white + (blood - white) * (0.75 * ramp(0.40, 0.95, far))[..., None]
        eye = eye + (pale - eye) * (1.0 - ramp(IRIS * 0.85, IRIS * 1.15, ring))[..., None]
        light = eye[..., 0] * (1.0 - 0.6 * ramp(-0.1, 0.95, dy / OPEN[1])) * ramp(PUPIL * 0.7, PUPIL * 1.3, ring)
        light = light * (1.0 - 0.45 * ramp(IRIS * 0.6, IRIS, ring) * (ring < IRIS * 1.1))
        light = light + (np.maximum(p.L, light) - light) * gleam
        p.L = p.L + (light - p.L) * ball
        p.ab = p.ab + (eye[..., 1:] - p.ab) * (ball * (1.0 - gleam))[..., None]


MENDED = {'cthulhu_cultist': _cultist}
