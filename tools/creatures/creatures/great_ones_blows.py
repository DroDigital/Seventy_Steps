"""
The Great One's blows (docs/creature_models/great_ones.md; docs/CREATURE_REVIEWS.md §65). Each is a figure of the dance the tale tells of:
"casting pale vapours over the slopes as they dance reminiscently on the summit under a clear moon", "the dancing forms of the gods that
leap and howl in the moonlight". It stamps with one bare foot at the end of a leap; it turns in the air with an arm held out as a reaper's;
it gathers its vapours about it, is gone in them, and comes down out of them; it dances round and brings both feet and both hands down.
From half its life the same figures are done by one the sky has hold of: it is let fall and plucked up again. Then too it hauls the stars
down after it, and lets the light out of its eyes ("The Other Gods": "upon the moon hath sunk an eclipse").

The body goes from pose to pose with its parts one after another (hypnos_ways.strung, led); its feet are set by their prints
(great_ones_feet.py: `stepped` on the ground, `borne` in the air).
"""

from __future__ import annotations

from math import radians, sin

import numpy as np

import great_ones as made
import great_ones_feet as feet
from great_ones_feet import Step
from great_ones_ways import aired, arms, bearing, elbows, face, hand, hands, led, lived, palms, smooth, spotted, strung, turning, whirled
from keykit import Clip

DOWN, AHEAD = (0.0, -1.0, 0.0), (0.0, 0.0, 1.0)
WIDE = dict(fingers=(-46, -36, -30, -38), thumb=-8, spread=9)  # a hand flung open
SOFT = dict(fingers=(-24, -14, -8, -10), thumb=6, spread=3)
CLENCHED = dict(fingers=(34, 40, 44, 48), thumb=20, spread=0)


def _told(name, sk, mod, frames):
    return Clip(name, frames, base=mod.base(sk))


def _still_at(a, b, late=10):
    """What never stops, held off while a blow lands."""
    return lambda f: 1.0 - smooth(a - late, a, f) * smooth(b + late, b, f)


# ---- the stamp

LEAP = ((35, 46), 1.5969502)


def stamp(sk, mod):
    """It sinks and gathers, both arms swept down to its left; goes up on one foot with the other knee drawn to its breast and its arms
    over its head; and leaps, the lifted leg flung out before it, and stamps, the trunk and the arms brought down after the foot."""
    c = _told('greatones_stamp', sk, mod, 90)
    gather = palms(mod, sk, {'hips': (0.10, -0.40, -0.04), 'hips_rot': (5, 14, -3), 'spine': (8, 10, -3), 'chest': (9, 15, -4), 'neck': (-6, -12, 0), 'head': (-10, -20, 4),
                             **arms(L=(0.72, -0.78, -0.52), R=(-0.38, -0.82, 0.66)), **elbows(L=(0.8, 0.2, -0.6), R=(0.9, 0.2, 0.2)), 'clavL': (0, 0, -2),
                             'clavR': (0, 0, 2), 'bowL': (0.55, 0.0), 'bowR': (0.45, 0.0), 'bell': (3, 4), **face(mirth=0.6), **hands(**SOFT)},
                   L=((0.2, -0.3, -0.9), (0.5, -0.8, -0.2)), R=((0.8, -0.2, -0.4), (0.6, -0.7, 0.4)))
    high = palms(mod, sk, {'hips': (0.10, 0.10, 0.02), 'hips_rot': (-7, -10, 4), 'spine': (-6, -5, 2), 'chest': (-9, -8, 3), 'neck': (2, 8, 0), 'head': (8, 14, -3),
                           **arms(L=(0.44, 1.16, 0.10), R=(0.56, 1.06, -0.10)), **elbows(L=(0.9, 0.1, -0.5), R=(0.9, 0.1, -0.5)), 'clavL': (0, 0, 14), 'clavR': (0, 0, -14),
                           'bowL': (0.10, 0.0), 'bowR': (0.30, 0.45), 'jaw': (5, 0, 0), 'bell': (0, 0), **face(mirth=1.0, round_=0.2), **hands(**WIDE)},
                  L=((-0.1, 0.1, 1.0), (0.2, 1.0, 0.0)), R=((0.1, 0.1, 1.0), (-0.2, 1.0, 0.0)))
    taut = {**high, 'hips': (0.09, 0.13, 0.05), 'chest': (-12, -9, 3), 'hangL': high['hangL'] + [0.02, 0.03, -0.07], 'hangR': high['hangR'] + [-0.02, 0.03, -0.07]}
    fly = palms(mod, sk, {**taut, 'hips': (0.03, 0.07, 0.16), 'hips_rot': (-10, -6, 2), 'spine': (-2, -2, 0), 'chest': (-4, -3, 0), 'neck': (0, 4, 0), 'head': (2, 6, 0),
                          'jaw': (15, 0, 0), **arms(L=(0.92, 0.80, 0.30), R=(1.02, 0.58, -0.30)), **elbows(L=(0.6, 0.3, -0.7), R=(0.6, 0.4, -0.7)), 'clavL': (0, 0, 6),
                          'clavR': (0, 0, -4), **face(mirth=0.6, round_=0.7)}, L=((0.2, -0.6, 0.7), (0.8, 0.5, 0.2)), R=((0.0, -0.8, 0.5), (-0.9, 0.3, -0.2)))
    struck = palms(mod, sk, {'hips': (0.0, -0.46, 0.34), 'hips_rot': (9, 5, -2), 'spine': (10, 5, -1), 'chest': (13, 7, -2), 'neck': (-7, -5, 0), 'head': (-14, -9, 1),
                             'jaw': (19, 0, 0), **face(mirth=0.3, round_=0.9), **arms(L=(0.94, -0.28, 0.50), R=(0.72, -0.72, -0.62)),
                             **elbows(L=(0.5, 0.6, -0.6), R=(0.6, 0.5, -0.6)), 'clavL': (0, 0, -2), 'clavR': (0, 0, 4), 'bowL': (0.35, 0.0), 'bowR': (0.10, 0.35),
                             'bell': (4, 9), **hands(**WIDE)},
                    L=((0.0, -1.0, 0.2), (0.8, -0.2, 0.5)), R=((-0.1, -0.4, -0.9), (-0.6, -0.7, -0.3)))
    sunk = {**struck, 'hips': (0.0, -0.53, 0.36), 'spine': (13, 5, -1), 'chest': (16, 6, -2), 'head': (-17, -8, 1), 'jaw': (11, 0, 0), 'bell': (2, 4),
            **face(mirth=0.4, round_=0.5),
            'hangL': struck['hangL'] + [0.0, -0.07, 0.03], 'hangR': struck['hangR'] + [0.0, 0.05, -0.04]}
    back = palms(mod, sk, {'hips': (-0.02, -0.20, 0.02), 'hips_rot': (0, 4, 0), 'spine': (3, 2, 0), 'chest': (3, 3, 0), 'neck': (1, 0, 0), 'head': (-1, 0, 0),
                           **arms(L=(0.86, -0.56, 0.42), R=(0.76, -0.62, 0.30)), 'bell': (3, 3), **face(mirth=0.6), **hands(**SOFT)}, L=(DOWN, (0.8, -0.3, 0.5)),
                           R=(DOWN, (-0.8, -0.3, 0.5)))
    wide = {**arms(L=(1.04, 0.16, 0.06)), **elbows(L=(0.25, -0.45, -0.85))}  # (each arm goes up at its full length and not past its own shoulder: the left by its side...
    ahead = {**arms(R=(0.42, 0.12, 0.92)), **elbows(R=(0.85, -0.45, -0.25))}  # ...and the right before it)
    strung(c, [*led(3, (17, 'smooth', 0.5, gather)), (24, 'linear', 0.0, wide), (26, 'linear', 0.0, ahead), *led(2, (30, 'smooth', 0.3, high)),
               (35, 'linear', 0.2, taut), (40, 'in', 0.1, fly),
               *led(2, (44, 'linear', 0.0, struck)),
               (50, 'out', 0.4, sunk), (57, 'linear', 0.4, {**sunk, 'chest': (14, 5, -2), 'jaw': (3, 0, 0)}), *led(4, (71, 'smooth', 0.8, back))])
    far = LEAP[1]
    feet.stepped(c, 'R', [Step(18, 44, (-0.10, 1.62 + far * 9 / 11), -4.0,
                               via=((29, (-0.10, 1.10, 0.50), -4.0, 48.0, 'smooth'), (35, (-0.10, 1.14, 0.56), -4.0, 52.0, 'linear'),
                                                                               (40, (-0.12, 1.16, 1.62), -4.0, 12.0, 'smooth')), ease='in', down=-20.0),
                          Step(60, 74, (-0.150, -0.045 + far), -14.0, 0.16)], LEAP)
    feet.stepped(c, 'L', [Step(36, 48, (0.20, -0.42 + far), 24.0, 0.12), Step(72, 84, (0.175, 0.215 + far), 16.0, 0.09)], LEAP)
    return aired(lived(c, mod, _still_at(35, 52)), 1).mark(hit0=41, hit1=46, footR=[44], footL=[48, 84])


def stamp_fallen(sk, mod):
    """The sky has it up by the breast, both knees drawn up under it and its arms over you as a hawk's wings; it tears itself loose and comes
    down on one foot, and is plucked off the ground again by the shoulders."""
    c = _told('greatones_stamp', sk, mod, 90)
    up = palms(mod, sk, {'hips': (0.02, 0.26, -0.10), 'hips_rot': (4, -8, 3), 'spine': (4, -4, 1), 'chest': (0, -6, 2), 'neck': (6, 4, 0), 'head': (8, 6, -2),
                         **arms(L=(0.74, 0.88, -0.10), R=(0.80, 0.66, 0.10)), **elbows(L=(0.8, 0.1, -0.6), R=(0.8, 0.1, -0.6)), 'clavL': (0, 0, 4), 'clavR': (0, 0, -12),
                         'bell': (2, 2), 'jaw': (3, 0, 0), **face(stern=1.0), **hands(**WIDE)}, L=((-0.2, -0.5, 0.9), (0.6, 0.8, 0.1)),
                         R=((0.2, -0.5, 0.9), (-0.6, 0.8, 0.1)))
    taut = {**up, 'hips': (0.02, 0.36, -0.14), 'chest': (-7, -8, 2), 'head': (13, 7, -2), 'hangL': up['hangL'] + [-0.05, 0.08, -0.06],
            'hangR': up['hangR'] + [0.05, 0.10, -0.08],
            'bell': (6, 8), 'wind': (0.0, 0.0, 0.0)}
    fall = palms(mod, sk, {**taut, 'hips': (0.02, 0.12, 0.14), 'hips_rot': (-10, -4, 1), 'chest': (-4, -3, 0), 'head': (4, 4, 0), 'jaw': (14, 0, 0), 'bell': (10, 16),
                           'wind': (0.0, 0.5, -0.5), **arms(L=(0.96, 0.62, 0.26), R=(1.02, 0.48, -0.30)), **elbows(L=(0.6, 0.3, -0.7), R=(0.6, 0.4, -0.7)),
                           'clavL': (0, 0, -4),
                           **face(stern=1.0, round_=0.6)}, L=((0.2, -0.6, 0.7), (0.8, 0.5, 0.2)), R=((0.0, -0.8, 0.5), (-0.9, 0.3, -0.2)))
    struck = palms(mod, sk, {'hips': (0.0, -0.52, 0.36), 'hips_rot': (6, 0, 0), 'spine': (13, 4, -1), 'chest': (17, 8, -2), 'neck': (-10, -4, 0),
                             'head': (-18, -8, 1), 'jaw': (20, 0, 0),
                             **face(stern=1.0, round_=0.9), **arms(L=(0.92, -0.46, 0.36), R=(0.84, -0.40, -0.66)), **elbows(L=(0.5, 0.6, -0.6), R=(0.6, 0.5, -0.6)),
                             'clavL': (0, 0, -12), 'clavR': (0, 0, 6), 'bowR': (0.10, 0.35), 'bell': (13, 24), 'wind': (0.0, 0.3, -0.4), **hands(**WIDE)},
                    L=((0.0, -1.0, 0.2), (0.8, -0.2, 0.5)), R=((-0.1, -0.4, -0.9), (-0.7, -0.6, -0.3)))
    sunk = {**struck, 'hips': (0.0, -0.58, 0.38), 'chest': (20, 7, -2), 'jaw': (10, 0, 0), 'bell': (4, 6), 'wind': (0.0, 0.0, 0.0),
            'hangL': struck['hangL'] + [0.0, -0.05, 0.04]}
    plucked = palms(mod, sk, {'hips': (-0.02, 0.16, -0.06), 'hips_rot': (12, 0, 2), 'spine': (-6, 0, 0), 'chest': (-12, 0, 0), 'neck': (4, 0, 0),
                              'head': (10, 0, 0), 'jaw': (4, 0, 0),
                              **face(stern=1.0), **arms(L=(0.62, 0.72, 0.20), R=(0.86, 0.10, 0.36)), 'clavL': (0, 0, 6), 'clavR': (0, 0, -9), 'bell': (-2, -4),
                              **hands(**SOFT)},
                     L=((0.2, -0.6, 0.6), (0.3, 0.9, 0.2)), R=(DOWN, (-0.8, 0.0, 0.5)))
    strung(c, [*led(3, (20, 'smooth', 0.4, up)), (34, 'linear', 0.2, taut), (39, 'in', 0.1, fall), *led(2, (44, 'linear', 0.0, struck)), (49, 'out', 0.3, sunk),
               (54, 'linear', 0.2, {**sunk, 'chest': (17, 6, -2)}), *led(3, (66, 'out', 0.6, plucked), side='R')])
    z, on = 1.62, LEAP[1] * 2 / 11
    feet.borne(c, 'R', [(20, (-0.13, 0.98, 0.16), -4.0, 44.0, 'smooth'), (34, (-0.13, 1.20, 0.24), -4.0, 50.0, 'linear'), (39, (-0.12, 1.10, 1.30), -4.0, 14.0, 'smooth'),
                        (44, (-0.10, 0.0, z), -4.0, -18.0, 'in'), (46, (-0.10, 0.0, z - on), -4.0, -18.0, 'linear'), (55, (-0.10, 0.0, z - on), -4.0, 0.0, 'smooth'),
                        (68, (-0.12, 0.46, 0.42), -6.0, 58.0, 'out')])
    feet.borne(c, 'L', [(22, (0.14, 0.72, -0.10), 10.0, 46.0, 'smooth'), (34, (0.14, 0.94, -0.12), 10.0, 54.0, 'linear'), (44, (0.18, 0.30, -0.78), 14.0, 50.0, 'smooth'),
                        (55, (0.18, 0.20, -0.80), 14.0, 52.0, 'linear'), (72, (0.14, 0.34, -0.06), 9.0, 50.0, 'smooth')])
    return aired(lived(c, mod, _still_at(35, 54)), 2).mark(hit0=41, hit1=46, footR=[44])


# ---- the reap

REAP = ((30, 42), 0.9961175)


def _reaping(mod, sk, b, r, up, body):
    """Its right arm out at bearing `b` as it goes round to its left, the palm before it."""
    a = radians(b)
    pose = {**body, **arms(R=bearing(b, r, up)), **elbows(R=(0.2, 0.25, -0.95)), **hand('R', fingers=(-30, -22, -18, -24), thumb=0, spread=7)}
    return palms(mod, sk, pose, R=((np.cos(a), -0.15, sin(a)), (-sin(a), -0.30, np.cos(a))))


def _round_about(down):
    return turning((0, 0), (17, -34), (28, -40), (36, -5), (42, 127), (48, 226), (57, 322), (down, 360), (80, 360))


def reap(sk, mod):
    """It winds itself up to its right, the right arm drawn away behind it; springs, and goes round to its left in the air with that arm held
    out low as a scythe and all that hangs on it flying; comes down on one foot, still turning, and turns until it faces you."""
    way = _round_about(67)
    c = _told('greatones_reap', sk, mod, 80)
    wound = palms(mod, sk, {'hips': (-0.12, -0.30, -0.02), 'hips_rot': (2, -6, 3), 'spine': (3, -12, 3), 'chest': (3, -18, 4), 'neck': (0, 0, 0), 'head': (0, 0, -3),
                            **arms(L=(-0.10, -0.42, 0.86), R=bearing(122, 1.16, 0.06)), **elbows(L=(0.9, -0.3, 0.2), R=(0.3, -0.3, -0.9)), 'clavR': (0, 8, -4),
                            'bowL': (0.45, 0.0),
                            'bowR': (0.45, 0.0), **face(mirth=0.7), **hands(**SOFT)}, L=((-0.6, -0.5, -0.5), (-0.7, 0.1, 0.7)), R=((-0.4, -0.7, 0.6), (-0.85, 0.2, -0.5)))
    taut = {**wound, 'hips': (-0.13, -0.37, -0.03), 'chest': (4, -23, 5), 'hangR': wound['hangR'] + [0.06, -0.05, -0.05]}
    low = lambda p, r: {'hips': (-0.05, -0.30, 0.0), 'hips_rot': (p, 0, r), 'spine': (0.6 * p, 0, 0.6 * r), 'chest': (0.6 * p, 0, 0.7 * r)}  # noqa: E731
    swings = [
        (36, _reaping(mod, sk, 100, 1.10, -0.68,
                      {**low(2, 12), 'jaw': (10, 0, 0), **face(mirth=0.8, round_=0.5), **arms(L=(0.72, 0.06, -0.62)), **elbows(L=(0.6, 0.0, -0.8))})),
        (39, _reaping(mod, sk, 56, 1.12, -0.70,
                      {**low(9, 10), 'jaw': (16, 0, 0), **face(mirth=0.8, round_=0.8), **arms(L=(0.90, 0.20, -0.50)), **elbows(L=(0.6, 0.0, -0.8))})),
        (42, _reaping(mod, sk, 10, 1.10, -0.70, {**low(13, 4), 'hips': (-0.05, -0.36, 0.0), 'jaw': (14, 0, 0), **face(mirth=0.9, round_=0.6), **arms(L=(1.02, 0.30, -0.30)),
                                                 **elbows(L=(0.6, 0.0, -0.8))})),
    ]
    carries = _reaping(mod, sk, 4, 1.10, -0.40, {**low(6, 2), 'hips': (-0.06, -0.26, 0.02), 'jaw': (5, 0, 0), **face(mirth=1.0, round_=0.0), **arms(L=(1.06, 0.34, 0.0)),
                                                  **elbows(L=(0.4, -0.3, -0.8))})
    opens = palms(mod, sk, {'hips': (-0.04, 0.0, 0.02), 'chest': (-4, 0, 0), 'head': (-3, 0, 2), **arms(L=(0.92, 0.30, 0.44), R=(0.74, -0.24, 0.72)), 'clavL': (0, 0, 7),
                            **face(mirth=1.0), **hands(**SOFT)}, L=((-0.2, -0.8, 0.4), (0.8, 0.3, 0.5)), R=((0.2, -0.9, 0.2), (-0.6, 0.1, 0.8)))
    strung(c, [*led(3, (18, 'smooth', 0.5, wound), side='R'), (29, 'linear', 0.2, taut), *[(f, 'linear', 0.0, p) for f, p in swings], (50, 'smooth', 0.2, carries),
               *led(5, (63, 'smooth', 0.5, opens))])
    far = REAP[1]
    pivots = lambda f: 16.0 * (1.0 - smooth(44, 60, f)) + way(f)  # noqa: E731  (it turns on its ball, and leaves the other foot its place beside it)
    feet.stepped(c, 'L', [Step(31, 42, (0.08, 0.06 + far), pivots, way=way, via=((36, (0.10, 0.26, -0.16), 12.0, 50.0, 'out'),)),
                          Step(67, 77, (0.175, 0.215 + far), 376.0, 0.07)], REAP)
    (x, z), yaw = feet.ringed(c, 'R', 360.0)
    feet.stepped(c, 'R', [Step(29, 66, (x, z + far), yaw, way=way, via=((37, (-0.20, 0.76, -0.36), -10.0, 56.0, 'smooth'), (47, (-0.12, 1.04, 0.16), -24.0, 54.0, 'smooth'),
                                                                       (56, (-0.13, 0.80, 0.12), -20.0, 50.0, 'linear')))], REAP)
    c.layer(lambda f, ch: ch.__setitem__('yawL', ch['yawL'] - 360.0 * (f >= 77)))
    c.layer(lambda f, ch: ch.__setitem__('yawR', ch['yawR'] - 360.0 * (f >= 66)))
    return aired(spotted(whirled(lived(c, mod, _still_at(30, 46)), way), way), 2).mark(hit0=36, hit1=42, footL=[42, 77], footR=[66])


def reap_fallen(sk, mod):
    """The same turn by one that has no ground to spring from: it is swung round on the air as a thing on a cord, its legs flung out behind it."""
    way = _round_about(68)
    c = _told('greatones_reap', sk, mod, 80)
    wound = palms(mod, sk, {'hips': (-0.06, 0.12, -0.02), 'hips_rot': (4, -4, 4), 'spine': (4, -10, 3), 'chest': (4, -16, 4), 'head': (2, 0, -3),
                            **arms(L=(0.02, -0.10, 0.94), R=bearing(124, 1.10, 0.36)), **elbows(L=(0.9, -0.3, 0.2), R=(0.3, -0.4, -0.9)), 'clavL': (0, 0, -8),
                            'clavR': (0, 8, -8),
                            **face(stern=1.0), **hands(**SOFT)}, L=((-0.6, -0.5, -0.5), (-0.7, 0.1, 0.7)), R=((-0.4, -0.6, 0.7), (-0.8, 0.4, -0.5)))
    taut = {**wound, 'hips': (-0.07, 0.18, -0.04), 'chest': (5, -21, 5), 'hangR': wound['hangR'] + [0.05, 0.05, -0.05]}
    low = lambda p, r, y: {'hips': (-0.03, y, 0.0), 'hips_rot': (p, 0, r), 'spine': (0.7 * p, 0, 0.6 * r), 'chest': (0.8 * p, 0, 0.7 * r), 'clavL': (0, 0, -8),
                           'wind': (0.0, -0.6, 0.0)}  # noqa: E731
    out = dict(**elbows(L=(0.6, 0.0, -0.8)))
    swings = [
        (36, _reaping(mod, sk, 100, 1.10, -0.70, {**low(3, 13, -0.40), 'jaw': (10, 0, 0), **face(stern=1.0, round_=0.5), **arms(L=(0.72, 0.10, -0.62)), **out})),
        (39, _reaping(mod, sk, 56, 1.12, -0.70, {**low(12, 10, -0.44), 'jaw': (18, 0, 0), **face(stern=1.0, round_=0.8), **arms(L=(0.90, 0.24, -0.50)), **out})),
        (42, _reaping(mod, sk, 10, 1.10, -0.70, {**low(16, 4, -0.42), 'jaw': (15, 0, 0), **face(stern=1.0, round_=0.6), **arms(L=(1.02, 0.34, -0.30)), **out})),
    ]
    carries = _reaping(mod, sk, 4, 1.12, -0.38,
                       {**low(8, 2, -0.16), 'jaw': (5, 0, 0), **face(stern=1.0, round_=0.0), **arms(L=(1.04, 0.46, 0.0)), **elbows(L=(0.4, -0.3, -0.8))})
    lifts = palms(mod, sk, {'hips': (0.0, 0.14, -0.02), 'chest': (-5, 0, 0), 'head': (3, 0, 0), **arms(L=(0.78, 0.66, 0.16), R=(0.72, -0.10, 0.74)),
                            **face(stern=1.0), 'wind': (0.0, 0.0, 0.0),
                            **hands(**SOFT)}, L=((0.1, -0.6, 0.6), (0.3, 0.9, 0.2)), R=(DOWN, (-0.6, 0.1, 0.8)))
    strung(c, [*led(3, (18, 'smooth', 0.5, wound), side='R'), (29, 'linear', 0.2, taut), *[(f, 'linear', 0.0, p) for f, p in swings], (51, 'smooth', 0.2, carries),
               *led(5, (66, 'smooth', 0.5, lifts), side='R')])
    feet.borne(c, 'L', [(18, (0.13, 0.34, 0.06), 8.0, 42.0, 'smooth'), (29, (0.13, 0.40, 0.08), 8.0, 46.0, 'linear'), (39, (0.20, 0.46, -0.72), 6.0, 62.0, 'smooth'),
                        (50, (0.18, 0.40, -0.78), 6.0, 66.0, 'smooth'), (66, (0.14, 0.24, -0.20), 8.0, 48.0, 'smooth')], way)
    feet.borne(c, 'R', [(18, (-0.13, 0.52, -0.10), -8.0, 50.0, 'smooth'), (29, (-0.13, 0.58, -0.08), -8.0, 52.0, 'linear'), (40, (-0.22, 0.62, -1.02), -6.0, 70.0, 'smooth'),
                        (52, (-0.20, 0.56, -1.00), -6.0, 72.0, 'smooth'), (68, (-0.13, 0.36, -0.46), -8.0, 54.0, 'smooth')], way)
    for s in 'LR':
        c.layer(lambda f, ch, s=s: ch.__setitem__('yaw' + s, ch['yaw' + s] - 360.0 * (f >= 68)))
    return aired(spotted(whirled(lived(c, mod, _still_at(30, 46)), way), way), 2).mark(hit0=36, hit1=42)


# ---- the cloud, and out of it

def _hovering(mod, sk):
    """High in its cloud over the place it has chosen, its knees drawn up and its arms coming open: the end of its going and the start of its
    coming down. Its feet by their prints."""
    look = face(stern=1.0) if made.STAGE[0] else face(mirth=0.7)
    pose = palms(mod, sk, {'hips': (0.0, 0.80, -0.06), 'hips_rot': (6, 0, 0), 'spine': (4, 0, 0), 'chest': (0, 0, 0), 'neck': (4, 0, 0), 'head': (6, 0, 0),
                           **arms(L=(0.72, 0.84, 0.06), R=(0.92, 0.46, 0.26)), **elbows(L=(0.8, -0.2, -0.6), R=(0.8, -0.3, -0.6)), 'bell': (12, 16),
                           'wind': (0.0, 0.7 if made.STAGE[0] else 0.4, 0.0),
                           'bowL': (0.30, 0.3), 'bowR': (0.30, 0.3), **look, **hands(**WIDE)}, L=((-0.2, -0.7, 0.7), (0.6, 0.8, 0.1)), R=((0.2, -0.8, 0.5), (-0.8, 0.5, 0.2)))
    return pose, {'L': ((0.13, 1.28, 0.20), 8.0, 46.0), 'R': ((-0.13, 0.98, -0.20), -8.0, 54.0)}


def cloud(sk, mod):
    """It stoops to the vapours that lie about its hem and gathers them up in both arms; goes up into them spinning, its arms wound over its
    head; is gone in them; and is up in its cloud over another place, its arms coming open."""
    way = turning((0, 0), (13, -20), (19, 0), (30, 210), (38, 340), (45, 360), (51, 360))
    c = _told('greatones_cloud', sk, mod, 51)
    hung = bool(made.STAGE[0])
    y = 0.10 if hung else 0.0
    stoops = palms(mod, sk, {'hips': (0.0, -0.44 + y, 0.02), 'hips_rot': (8, 0, 0), 'spine': (14, -3, 0), 'chest': (18, -4, 0), 'neck': (4, 0, 0), 'head': (10, 0, 0),
                             **arms(L=(0.46, -0.98, 0.62), R=(0.36, -1.00, 0.66)), **elbows(L=(0.95, 0.1, -0.1), R=(0.95, 0.1, -0.1)), 'bowL': (0.6, 0.0), 'bowR': (0.6, 0.0),
                             'bell': (5, 8), **hands(**SOFT)}, L=((-0.6, 0.5, 0.5), (-0.4, -0.7, 0.5)), R=((0.6, 0.5, 0.5), (0.4, -0.7, 0.5)))
    lifts = palms(mod, sk, {'hips': (0.0, -0.10 + y, 0.02), 'hips_rot': (0, 0, 0), 'spine': (0, 0, 0), 'chest': (0, 0, 0), 'neck': (0, 0, 0), 'head': (0, 0, 0),
                            **arms(L=(0.10, -0.06, 0.90), R=(0.08, 0.18, 0.93)), **elbows(L=(0.95, -0.2, 0.1), R=(0.95, -0.2, 0.1)), 'bell': (6, 8), **hands(**SOFT)},
                   L=((-0.3, 0.6, -0.7), (-0.6, 0.7, 0.4)), R=((0.3, 0.6, -0.7), (0.6, 0.7, 0.4)))
    winds = palms(mod, sk, {'hips': (0.0, 0.34, 0.0), 'hips_rot': (-2, 0, 0), 'spine': (-3, 0, 0), 'chest': (-5, 0, 0), 'neck': (-4, 0, 0), 'head': (-8, 0, 0),
                            **arms(L=(-0.03, 1.16, 0.30), R=(0.14, 1.26, -0.13) if hung else (-0.03, 1.20, -0.13)),  # (clear of the crown, which has risen off its hair)
                            **elbows(L=(1.0, 0.0, -0.2), R=(1.0, 0.0, -0.2)), 'clavL': (0, 0, 14 - 14 * hung), 'clavR': (0, 0, -14),
                            'jaw': (6, 0, 0), 'bell': (4, 4), 'wind': (0.0, 0.8 if hung else 0.4, 0.0), **hands(**SOFT)}, L=((-0.6, 0.0, 0.7), (-0.3, 0.9, 0.0)),
                            R=((0.6, 0.0, 0.7), (0.3, 0.9, 0.0)))
    end, at = _hovering(mod, sk)
    strung(c, [*led(2, (13, 'smooth', 0.4, stoops)), (20, 'smooth', 0.2, lifts), *led(2, (29, 'smooth', 0.1, winds)),
               (35, 'linear', 0.1, {**winds, 'hips': (0.0, 0.62, -0.02)})], end=end)
    L, R = at['L'], at['R']
    if hung:
        feet.borne(c, 'L', [(13, (0.15, 0.16, 0.10), 16.0, 20.0, 'smooth'), (30, (0.06, 0.62, -0.04), 8.0, 66.0, 'smooth'), (51, *L, 'smooth')], way)
        feet.borne(c, 'R', [(13, (-0.15, 0.18, -0.06), -16.0, 24.0, 'smooth'), (30, (-0.06, 0.52, 0.02), -8.0, 70.0, 'smooth'), (51, *R, 'smooth')], way)
    else:
        (xl, _, zl), (xr, _, zr) = c.base['printL'], c.base['printR']
        feet.borne(c, 'L', [(0, (xl, 0.0, zl), 16.0, 9.0, 'linear'), (18, (xl, 0.0, zl), 16.0, 9.0, 'linear'), (30, (0.06, 0.62, -0.04), 8.0, 66.0, 'smooth'),
                            (51, *L, 'smooth')], way)
        feet.borne(c, 'R', [(0, (xr, 0.0, zr), -14.0, 0.0, 'linear'), (20, (xr, 0.0, zr), -14.0, 0.0, 'linear'), (30, (-0.06, 0.52, 0.02), -8.0, 70.0, 'smooth'),
                            (51, *R, 'smooth')], way)
    for s in 'LR':
        c.layer(lambda f, ch, s=s: ch.__setitem__('yaw' + s, ch['yaw' + s] - 360.0 * (f >= 45)))
    c.layer(lambda f, ch: ch.add('hangR', (-0.34 * smooth(20, 26, f) * smooth(33, 27, f), 0.0, 0.0)))  # (the right hand goes up round its head)
    return aired(whirled(lived(c, mod), way), 1)


SWOOP = ((35, 51), 4.7434165)


def descent(sk, mod):
    """Out of its cloud: it draws itself up, its knees to its breast and its arms to the sky, and leaps down on you with one leg stretched
    before it; lands on that foot, sunk on it to the ground, and rises out of it. From half its life it does not rise: it is taken up."""
    c = _told('greatones_descent', sk, mod, 94)
    hung = bool(made.STAGE[0])
    cry = dict(stern=1.0) if hung else dict(mirth=0.5)
    start, at = _hovering(mod, sk)
    up = palms(mod, sk, {**start, 'hips': (0.0, 0.94, -0.12), 'hips_rot': (0, 0, 0), 'spine': (0, 0, 0), 'chest': (-6, 0, 0), 'neck': (6, 0, 0), 'head': (12, 0, 0),
                         **arms(L=(0.46, 1.14, -0.10), R=(0.60, 1.00, -0.12)), 'clavL': (0, 0, 8 - 10 * hung), 'clavR': (0, 0, -12), 'bell': (8, 10),
                         'wind': (0.0, 0.3, 0.0), 'jaw': (4, 0, 0)},
               L=((-0.1, -0.2, 1.0), (0.3, 1.0, 0.0)), R=((0.1, -0.2, 1.0), (-0.3, 1.0, 0.0)))
    taut = {**up, 'hips': (0.0, 1.00, -0.18), 'chest': (-10, 0, 0), 'hangL': up['hangL'] + [0.0, 0.02, -0.10], 'hangR': up['hangR'] + [0.0, 0.02, -0.10]}
    leaps = {**taut, 'hips': (0.0, 0.70, 0.10), 'hips_rot': (-8, 0, 0), 'spine': (4, 0, 0), 'chest': (2, 0, 0), 'neck': (0, 0, 0), 'head': (0, 0, 0), 'jaw': (16, 0, 0),
             'wind': (0.0, 0.9, -0.9) if hung else (0.0, 0.25, -0.75), 'bell': (6, 10), **face(round_=0.7, **cry)}
    falls = palms(mod, sk, {**leaps, 'hips': (0.01, 0.16, 0.12), 'hips_rot': (-2, -2, 0), 'chest': (6, -2, 0), 'head': (-6, 2, 0), 'jaw': (19, 0, 0),
                            **arms(L=(1.04, 0.30, -0.26), R=(1.08, 0.34, 0.22)), **elbows(L=(0.6, 0.3, -0.7), R=(0.6, 0.2, -0.7)), 'clavL': (0, 0, 0), 'clavR': (0, 0, -4)},
                  L=((0.1, -0.8, 0.4), (0.9, 0.2, -0.2)), R=((0.1, -0.8, 0.4), (-0.9, 0.2, 0.2)))
    struck = palms(mod, sk, {'hips': (0.02, -0.62, 0.10), 'hips_rot': (10, -4, 0), 'spine': (12, -4, 0), 'chest': (15, -5, 0), 'neck': (-9, 2, 0),
                             'head': (-16, 4, 0), 'jaw': (20, 0, 0),
                             **face(round_=0.9, **cry), **arms(L=(0.82, -0.60, -0.62), R=(0.96, -0.30, 0.52)), **elbows(L=(0.6, 0.5, -0.6), R=(0.5, 0.6, -0.6)),
                             'clavL': (0, 0, -6 * hung), 'clavR': (0, 0, 2), 'bowL': (0.30, 0.0), 'bowR': (0.35, 0.0), 'bell': (12, 22),
                             'wind': (0.0, 0.5, -0.5) if hung else (0.0, 0.2, -0.4), **hands(**WIDE)},
                    L=((0.1, -0.4, -0.9), (0.7, -0.6, -0.3)), R=((0.0, -1.0, 0.2), (-0.8, -0.2, 0.5)))
    sunk = {**struck, 'hips': (0.02, -0.72, 0.12), 'spine': (15, -4, 0), 'chest': (18, -4, 0), 'jaw': (8, 0, 0), 'bell': (4, 6), 'wind': (0.0, 0.0, 0.0),
            **face(round_=0.3, **cry),
            'hangR': struck['hangR'] + [0.0, -0.08, 0.04]}
    if hung:
        back = palms(mod, sk, {'hips': (0.0, 0.16, -0.06), 'hips_rot': (12, 0, 0), 'spine': (-6, 0, 0), 'chest': (-12, 0, 0), 'neck': (4, 0, 0), 'head': (10, 0, 0),
                               'jaw': (3, 0, 0),
                               **face(stern=1.0), **arms(L=(0.66, 0.72, 0.16), R=(0.84, 0.12, 0.40)), 'clavL': (0, 0, 6), 'clavR': (0, 0, -9), 'bell': (-2, -4),
                               'wind': (0.0, 0.0, 0.0),
                               **hands(**SOFT)}, L=((0.2, -0.6, 0.6), (0.3, 0.9, 0.2)), R=(DOWN, (-0.8, 0.0, 0.5)))
    else:
        back = palms(mod, sk, {'hips': (0.03, -0.20, 0.02), 'hips_rot': (1, 0, 0), 'spine': (4, 0, 0), 'chest': (3, 0, 0), 'neck': (0, 0, 0), 'head': (0, 0, 0),
                               'jaw': (0, 0, 0),
                               **face(mirth=0.7), **arms(L=(0.80, -0.62, 0.30), R=(0.84, -0.50, 0.46)), 'bell': (3, 3), 'wind': (0.0, 0.0, 0.0), **hands(**SOFT)},
                     L=(DOWN, (0.8, -0.3, 0.5)), R=(DOWN, (-0.8, -0.3, 0.5)))
    strung(c, [*led(3, (20, 'smooth', 0.4, up)), (34, 'linear', 0.3, taut), (42, 'smooth', 0.1, leaps), (47, 'in', 0.0, falls),
               *led(1, (51, 'linear', 0.0, struck)), (57, 'out', 0.4, sunk),
               (64, 'linear', 0.3, {**sunk, 'chest': (15, -3, 0), 'jaw': (3, 0, 0)}), *led(4, (78, 'out' if hung else 'smooth', 0.7, back))], start=start)
    z, far = 0.52, SWOOP[1]
    (lx, ly, lz), lyaw, ltip = at['L']
    (rx, ry, rz), ryaw, rtip = at['R']
    air_l = [(0, (lx, ly, lz), lyaw, ltip, 'linear'), (20, (0.13, 1.62, 0.34), 8.0, 48.0, 'smooth'), (34, (0.13, 1.70, 0.36), 8.0, 52.0, 'linear'),
             (43, (0.10, 0.92, 1.34), 4.0, 16.0, 'smooth')]
    air_r = [(0, (rx, ry, rz), ryaw, rtip, 'linear'), (21, (-0.13, 1.36, 0.02), -8.0, 56.0, 'smooth'), (34, (-0.13, 1.44, 0.0), -8.0, 58.0, 'linear'),
             (45, (-0.16, 0.92, -1.06), -12.0, 64.0, 'smooth')]
    if hung:
        feet.borne(c, 'L', [*air_l, (51, (0.08, 0.0, z), 6.0, 10.0, 'in'), (63, (0.08, 0.0, z), 6.0, 6.0, 'linear'), (78, (0.12, 0.42, 0.20), 8.0, 58.0, 'out')])
        feet.borne(c, 'R', [*air_r, (56, (-0.20, 0.06, -0.98), -14.0, 40.0, 'smooth'), (64, (-0.20, 0.06, -0.98), -14.0, 40.0, 'linear'),
                            (81, (-0.13, 0.50, -0.42), -8.0, 60.0, 'smooth')])
        c.plant('ballL', 52, 62)
    else:
        home = {s: (np.array(c.base['print' + s], float), float(c.base['yaw' + s][0]), float(c.base['tip' + s][0])) for s in 'LR'}
        feet.borne(c, 'L', [*air_l, (51, (0.08, 0.0, z), 6.0, 10.0, 'in'), (78, (0.08, 0.0, z), 6.0, 6.0, 'linear'),
                            (83, (0.13, 0.08, z - 0.16), 11.0, 30.0, 'smooth'), (89, *home['L'], 'smooth')])
        feet.borne(c, 'R', [*air_r, (56, (-0.20, 0.0, -0.82), -16.0, 26.0, 'smooth'), (69, (-0.20, 0.0, -0.82), -16.0, 30.0, 'linear'),
                            (75, (-0.17, 0.10, -0.42), -15.0, 36.0, 'smooth'),
                            (81, *home['R'], 'smooth')])
        c.plant('ballL', 52, 77)
        c.plant('ballR', 57, 68)
    return aired(lived(c, mod, _still_at(36, 62)), 2).mark(hit0=41, hit1=51, footL=[51])


# ---- the dance

def dance(sk, mod):
    """A figure of the round: its arms go out as though to hands on either side of it; three springing steps round to its left; a leap with
    all of it thrown up; and both feet and both hands come down, and the ground answers in rows."""
    way = turning((0, 0), (8, -10), (14, 10), (36, 360), (99, 360))
    c = _told('greatones_dance', sk, mod, 99)
    ring = palms(mod, sk, {'hips': (0.0, -0.10, 0.0), 'chest': (-4, 0, 0), 'neck': (-3, 0, 0), 'head': (-6, 0, 4), **arms(L=(1.02, 0.40, 0.42), R=(1.06, 0.18, 0.46)),
                           **elbows(L=(0.3, -0.6, -0.7), R=(0.3, -0.6, -0.7)), 'clavL': (0, 0, 8), 'clavR': (0, 0, -6), **face(mirth=1.0), **hands(**SOFT)},
                 L=((0.2, 0.4, 0.9), (1.0, 0.2, -0.1)), R=((-0.2, -0.4, 0.9), (-1.0, 0.1, -0.1)))
    round_ = {**ring, 'hips_rot': (0, 0, -6), 'spine': (0, 0, -3), 'chest': (-6, 0, -5), 'head': (-10, 0, 6), 'jaw': (6, 0, 0), 'bell': (2, 2)}
    sinks = {**ring, 'hips': (0.0, -0.36, 0.0), 'hips_rot': (4, 0, 0), 'chest': (8, 0, 0), 'head': (4, 0, 0), **arms(L=(0.84, -0.66, 0.10), R=(0.84, -0.70, 0.14)),
             'bowL': (0.5, 0.0),
             'bowR': (0.5, 0.0), 'jaw': (3, 0, 0)}
    leaps = palms(mod, sk, {'hips': (0.0, 0.42, 0.0), 'hips_rot': (-4, 0, 0), 'spine': (-5, 0, 0), 'chest': (-12, 0, 0), 'neck': (-6, 0, 0), 'head': (-12, 0, 0),
                            'jaw': (15, 0, 0),
                            **arms(L=(0.46, 1.14, 0.06), R=(0.40, 1.16, 0.02)), **elbows(L=(0.9, 0.0, -0.5), R=(0.9, 0.0, -0.5)), 'clavL': (0, 0, 14),
                            'clavR': (0, 0, -14), 'bowL': (0.5, 0.2),
                            'bowR': (0.5, 0.2), 'bell': (8, 12), **face(mirth=1.0, round_=0.6), **hands(**WIDE)}, L=((-0.2, 0.2, 1.0), (0.3, 1.0, 0.0)),
                            R=((0.2, 0.2, 1.0), (-0.3, 1.0, 0.0)))
    flings = palms(mod, sk, {**leaps, 'hips': (0.0, 0.10, 0.02), 'hips_rot': (0, 0, 0), 'spine': (2, 0, 0), 'chest': (0, 0, 0), 'head': (-13, 0, 0), 'jaw': (19, 0, 0),
                             **arms(L=(1.10, 0.26, 0.22), R=(1.10, 0.20, 0.26)), **elbows(L=(0.6, 0.3, -0.7), R=(0.6, 0.3, -0.7)), 'clavL': (0, 0, 4), 'clavR': (0, 0, -4)},
                   L=((0.0, -0.9, 0.3), (0.9, 0.2, 0.3)), R=((0.0, -0.9, 0.3), (-0.9, 0.2, 0.3)))
    struck = palms(mod, sk, {'hips': (0.0, -0.52, 0.03), 'hips_rot': (6, 0, 0), 'spine': (12, 0, 0), 'chest': (17, 0, 0), 'neck': (-8, 0, 0), 'head': (-15, 0, 0),
                             'jaw': (20, 0, 0),
                             **arms(L=(0.86, -0.80, 0.34), R=(0.80, -0.84, 0.40)), **elbows(L=(0.6, 0.6, -0.5), R=(0.6, 0.6, -0.5)), 'clavL': (0, 0, -6),
                             'clavR': (0, 0, 6), 'bowL': (0.75, 0.0),
                             'bowR': (0.75, 0.0), 'bell': (12, 24), **face(mirth=0.8, round_=0.9), **hands(**WIDE)}, L=(DOWN, (0.7, 0.0, 0.7)), R=(DOWN, (-0.7, 0.0, 0.7)))
    sunk = {**struck, 'hips': (0.0, -0.60, 0.04), 'spine': (14, 0, 0), 'jaw': (12, 0, 0), 'bell': (3, 4), 'hangL': struck['hangL'] + [0.02, -0.04, 0.02],
            'hangR': struck['hangR'] + [-0.02, -0.04, 0.02]}
    laughs = palms(mod, sk, {'hips': (0.03, 0.02, 0.0), 'hips_rot': (-1, 6, 3), 'spine': (-3, 3, 2), 'chest': (-8, 5, 3), 'neck': (-5, 0, 0), 'head': (-12, 4, 8),
                             'jaw': (9, 0, 0),
                             **arms(L=(0.96, 0.10, 0.44), R=(0.84, -0.40, 0.60)), 'clavL': (0, 0, 4), 'bell': (3, 4), **face(mirth=1.0), **hands(**SOFT)},
                    L=((0.0, 0.6, 0.6), (0.9, 0.3, 0.2)), R=((0.0, 0.5, 0.7), (-0.9, 0.1, 0.3)))
    skips = palms(mod, sk, {'hips': (-0.03, 0.05, 0.0), 'hips_rot': (0, -5, -3), 'spine': (-1, -3, -2), 'chest': (-4, -5, -3), 'head': (-5, -4, -6), 'jaw': (3, 0, 0),
                            **arms(L=(0.66, -0.66, 0.54), R=(0.92, 0.04, 0.50)), 'clavR': (0, 0, -4), 'bell': (2, 3), **face(mirth=0.9), **hands(**SOFT)},
                   L=((0.0, -0.7, 0.6), (0.7, -0.4, 0.6)), R=((0.0, -0.6, 0.7), (-0.9, 0.3, 0.3)))
    strung(c, [*led(2, (10, 'smooth', 0.4, ring)), (20, 'smooth', 0.3, round_), (30, 'linear', 0.2, round_), (35, 'smooth', 0.1, sinks), *led(1, (39, 'out', 0.0, leaps)),
               (42, 'linear', 0.0, flings), *led(1, (44, 'linear', 0.0, struck)), (49, 'out', 0.3, sunk), *led(4, (62, 'smooth', 0.6, laughs)),
               *led(4, (78, 'smooth', 0.7, skips), side='R')])
    hops = lambda f: 0.10 * abs(sin(np.pi * (f - 13.0) / 7.0)) * smooth(12, 15, f) * smooth(35, 33, f)  # noqa: E731  (three springs, one a step)
    c.layer(lambda f, ch: ch.add('hips', (0.0, hops(f), 0.0)))
    def gone(s, y, out):  # (each step set out from the middle, so that neither foot treads on the other)
        (x, z), yaw = feet.ringed(c, s, y)
        return (x * out, z * out), yaw
    wide = {'L': (0.27, 0.10), 'R': (-0.27, 0.04)}
    tucked = {'L': (0.26, 0.86, -0.16), 'R': (-0.26, 0.80, -0.20)}
    feet.stepped(c, 'L', [Step(12, 18, *gone('L', 100.0, 1.6), 0.16), Step(22, 30, *gone('L', 291.0, 1.45), 0.16),
                          Step(36, 44, wide['L'], 382.0, via=((40, tucked['L'], 382.0, 52.0, 'out'),), ease='in', down=-16.0), Step(60, 68, (0.21, 0.24), 376.0, 0.12),
                          Step(80, 89, (0.175, 0.215), 376.0, 0.10)])
    feet.stepped(c, 'R', [Step(15, 24, *gone('R', 192.0, 1.6), 0.16), Step(29, 35, *gone('R', 360.0, 1.0), 0.10),
                          Step(36, 44, wide['R'], 340.0, via=((40, tucked['R'], 340.0, 52.0, 'out'),), ease='in', down=-16.0), Step(70, 79, (-0.150, -0.045), 346.0, 0.12)])
    for s in 'LR':
        c.layer(lambda f, ch, s=s: ch.__setitem__('yaw' + s, ch['yaw' + s] - 360.0 * (f >= 44)))
    return aired(spotted(whirled(lived(c, mod, _still_at(34, 50)), way), way), 2).mark(footL=[18, 30, 44, 68, 89], footR=[24, 35, 44, 79])


# ---- the sky's

def stars(sk, mod):
    """It gathers itself small under the sky that has it, the head bowed; is flung out and up to it, the mouth wide; and closes its hands on what
    it finds there and hauls it down."""
    c = _told('greatones_stars', sk, mod, 99)
    small = palms(mod, sk, {'hips': (0.0, -0.06, -0.02), 'hips_rot': (2, 0, 0), 'spine': (14, 0, 0), 'chest': (18, 0, 0), 'neck': (8, 0, 0), 'head': (12, 0, 0),
                            **arms(L=(0.02, -0.44, 0.62), R=(0.02, -0.66, 0.60)), **elbows(L=(0.95, -0.1, 0.0), R=(0.95, -0.1, 0.0)), 'clavL': (0, 0, -14),
                            'clavR': (0, 0, 4), 'bell': (-4, -6),
                            'bowL': (0.3, 0.3), 'bowR': (0.3, 0.3), **face(stern=1.0, lids=0.5), **hands(**CLENCHED)}, L=((-0.5, -0.4, -0.8), (-0.7, 0.4, 0.4)),
                            R=((0.5, -0.4, -0.8), (0.7, 0.4, 0.4)))
    taut = {**small, 'hips': (0.0, -0.10, -0.02), 'spine': (17, 0, 0), 'chest': (21, 0, 0), 'head': (16, 0, 0)}
    flung = palms(mod, sk, {'hips': (0.0, 0.40, 0.02), 'hips_rot': (-10, 0, 0), 'spine': (-9, 0, 0), 'chest': (-15, 2, 0), 'neck': (-14, 0, 0),
                            'head': (-28, -3, 3), 'jaw': (24, 0, 0),
                            **arms(L=(0.34, 1.20, 0.10), R=(0.42, 1.14, 0.16)), **elbows(L=(0.9, 0.0, -0.4), R=(0.9, 0.0, -0.4)), 'clavL': (0, 0, 2),
                            'clavR': (0, 0, -15), 'bell': (8, 12),
                            **face(stern=0.6, round_=0.8), **hands(**WIDE)}, L=((0.0, 0.7, 0.7), (0.2, 1.0, 0.0)), R=((0.0, 0.7, 0.7), (-0.2, 1.0, 0.0)))
    held = {**flung, 'hips': (0.0, 0.45, 0.02), 'chest': (-17, 2, 0), 'jaw': (20, 0, 0), 'hangL': flung['hangL'] + [0.0, 0.03, 0.0],
            'hangR': flung['hangR'] + [0.0, 0.04, 0.0]}
    grasps = {**held, **hands(**CLENCHED)}
    hauls = palms(mod, sk, {'hips': (0.0, 0.10, 0.02), 'hips_rot': (2, 0, 0), 'spine': (9, 0, 0), 'chest': (13, -3, 0), 'neck': (0, 0, 0), 'head': (-4, 0, 0),
                            'jaw': (6, 0, 0),
                            **arms(L=(0.56, -0.44, 0.62), R=(0.60, -0.60, 0.56)), **elbows(L=(0.8, 0.3, -0.5), R=(0.8, 0.3, -0.5)), 'clavL': (0, 0, -16),
                            'clavR': (0, 0, 8), 'bell': (2, 2),
                            **face(stern=1.0, round_=0.2), **hands(**CLENCHED)}, L=((0.0, -0.8, 0.5), (-0.2, 0.0, 1.0)), R=((0.0, -0.8, 0.5), (0.2, 0.0, 1.0)))
    strung(c, [*led(3, (17, 'smooth', 0.4, small)), (25, 'linear', 0.2, taut), *led(2, (42, 'smooth', 0.3, flung)), (50, 'linear', 0.2, held), (55, 'smooth', 0.0, grasps),
               *led(3, (69, 'smooth', 0.4, hauls)), (76, 'linear', 0.3, {**hauls, 'hips': (0.0, 0.05, 0.02)})])
    feet.borne(c, 'L', [(18, (0.13, 0.50, 0.16), 8.0, 36.0, 'smooth'), (26, (0.13, 0.50, 0.18), 8.0, 38.0, 'linear'), (45, (0.12, 0.26, -0.44), 8.0, 74.0, 'smooth'),
                        (56, (0.12, 0.30, -0.46), 8.0, 76.0, 'linear'), (74, (0.13, 0.30, 0.10), 8.0, 40.0, 'smooth')])
    feet.borne(c, 'R', [(20, (-0.13, 0.64, 0.0), -8.0, 48.0, 'smooth'), (27, (-0.13, 0.64, 0.02), -8.0, 50.0, 'linear'), (47, (-0.12, 0.42, -0.72), -8.0, 78.0, 'smooth'),
                        (57, (-0.12, 0.46, -0.74), -8.0, 80.0, 'linear'), (77, (-0.13, 0.46, -0.14), -8.0, 48.0, 'smooth')])
    trembles = lambda f: smooth(40, 46, f) * smooth(62, 54, f)  # noqa: E731

    def shakes(f, ch):
        e = trembles(f)
        ch.add('chest', (0.8 * e * sin(1.25 * f), 0.0, 0.7 * e * sin(1.02 * f)))
        ch.add('head', (1.2 * e * sin(1.1 * f + 1.0), 0.0, 1.0 * e * sin(0.9 * f)))
        ch.add('hangL', (0.0, 0.010 * e * sin(1.2 * f), 0.008 * e * sin(1.05 * f)))
        ch.add('hangR', (0.0, 0.010 * e * sin(1.08 * f + 0.8), 0.008 * e * sin(1.3 * f)))
    c.layer(shakes)
    return aired(lived(c, mod), 2)


GAZE = ((48, 92), (60.0, -60.0))
LIT = (34, 47, 90, 101)  # its eyes begin to light, are lit, begin to go out, are out


def gaze(f):
    """The bearing its light goes out by at frame f, degrees to its right, and before and after it the turn of its trunk to it and from it."""
    (a, b), (from_, to) = GAZE
    if f <= a:
        return from_ * smooth(16, 44, f)
    if f <= b:
        return from_ + (to - from_) * (f - a) / (b - a)
    return to * smooth(128, b + 2, f)


def glance(sk, mod):
    """It bows its head with the lids shut; the head comes up at its right and the eyes open, lit as the sunset lit the face on Ngranek; and it
    turns its look on all that stand below, from one end of them to the other."""
    c = _told('greatones_glance', sk, mod, 132)
    shut = palms(mod, sk, {'hips': (0.0, -0.05, 0.0), 'spine': (5, 0, 0), 'chest': (8, 0, 0), 'neck': (6, 0, 0), 'head': (9, 0, 0), **face(stern=1.0, lids=1.0),
                           **arms(L=(0.60, 0.20, 0.36), R=(0.34, -0.74, 0.66)), 'clavL': (0, 0, -6), **hands(**SOFT)}, L=((-0.2, -0.6, 0.7), (0.0, 0.9, 0.3)),
                           R=((0.5, 0.0, -0.8), (0.4, 0.1, 0.9)))
    looks = palms(mod, sk, {'hips': (0.0, 0.10, 0.0), 'spine': (-1, 0, 0), 'chest': (-2, 0, 0), 'neck': (1, 0, 0), 'head': (3, 0, 0), 'jaw': (4, 0, 0),
                            **face(stern=1.0, lids=0.0),
                            **arms(L=(0.86, 0.56, -0.10), R=(0.98, -0.20, 0.10)), 'clavL': (0, 0, 2), 'clavR': (0, 0, -6), **hands(**WIDE)},
                   L=((0.0, -0.3, 0.9), (0.6, 0.8, 0.0)), R=((0.0, -0.6, 0.8), (-0.9, 0.1, 0.3)))
    more = palms(mod, sk, {**looks, 'hips': (0.0, 0.14, 0.0), **arms(L=(0.98, 0.34, 0.14), R=(0.84, -0.36, 0.44)), 'jaw': (7, 0, 0)},
                 L=((0.0, -0.4, 0.9), (0.8, 0.6, 0.0)), R=((0.0, -0.7, 0.7), (-0.8, 0.1, 0.5)))
    rests = palms(mod, sk, {'hips': (0.0, -0.04, 0.0), 'spine': (3, 0, 0), 'chest': (4, 0, 0), 'neck': (3, 0, 0), 'head': (5, 0, 0), 'jaw': (0, 0, 0),
                            **face(stern=1.0, lids=0.7),
                            **arms(L=(0.72, 0.34, 0.20), R=(0.68, -0.62, 0.52)), **hands(**SOFT)}, L=((0.0, -0.6, 0.6), (0.2, 0.9, 0.2)), R=(DOWN, (-0.7, -0.1, 0.7)))
    strung(c, [*led(4, (16, 'smooth', 0.4, shut)), *led(5, (43, 'smooth', 0.3, looks)), (90, 'linear', 0.2, more), *led(5, (112, 'smooth', 0.6, rests))])
    feet.borne(c, 'L', [(18, (0.13, 0.12, 0.06), 8.0, 36.0, 'smooth'), (46, (0.12, 0.18, -0.10), 8.0, 46.0, 'smooth'), (92, (0.13, 0.20, -0.06), 8.0, 48.0, 'smooth'),
                        (114, (0.13, 0.08, 0.02), 8.0, 36.0, 'smooth')])
    feet.borne(c, 'R', [(20, (-0.13, 0.28, -0.18), -8.0, 46.0, 'smooth'), (50, (-0.12, 0.34, -0.42), -8.0, 56.0, 'smooth'), (94, (-0.13, 0.36, -0.38), -8.0, 58.0, 'smooth'),
                        (116, (-0.13, 0.22, -0.26), -8.0, 48.0, 'smooth')])

    def turns(f, ch):
        at = -gaze(f)  # (+ to its left)
        late = lambda n: -gaze(f - n)  # noqa: E731  (the eyes lead and the trunk is drawn after them)
        lean = at / 60.0
        ch.add('hips_rot', (0.0, 0.25 * late(6), 2.0 * lean))
        ch.add('spine', (0.0, 0.17 * late(4), 2.0 * lean))
        ch.add('chest', (0.0, 0.20 * late(2), 2.0 * lean))
        ch.add('neck', (0.0, 0.16 * at, 0.0))
        ch.add('head', (0.0, at - (0.25 * late(6) + 0.17 * late(4) + 0.20 * late(2) + 0.16 * at), -3.0 * lean))
        q = 0.34 * late(6)
        for s in 'LR':  # (the arms go with the breast)
            ch.add('hang' + s, np.array([sin(radians(q)) * 0.55, 0.0, -abs(sin(radians(q))) * 0.12]))
            ch.add('print' + s, (-0.10 * lean, 0.0, 0.0))
        a, b, d, e = LIT
        lit = smooth(a, b, f) * smooth(e, d, f)
        for s in 'LR':
            ch['scale_light' + s] = np.array([lit * (1.0 + 0.10 * sin(0.9 * f + (0.6 if s == 'L' else 0.0)))])
    c.layer(turns)
    return aired(lived(c, mod), 2)


def _as(make, name):
    make.__name__ = name
    return make


def danced():
    return [stamp, reap, cloud, descent, dance]


def fallen():
    return [_as(stamp_fallen, 'stamp'), _as(reap_fallen, 'reap'), cloud, descent]
