"""
The Yekubian's blows at arm's length (docs/creature_models/yekubian.md, Phase 18a). The rake: the raised half wound back over its right side
and let go from the bend up, the claws last and leading, across you to its left. The clasp: "the legs, or at least two pairs of them, serving
as arms": the front pair spread wide with the orifice between them, held there shaking, and closed on you, one hand a breath after the other,
palms in toward its breast. The topple: Howard's word, "reared and toppled": it stands up out of its bend to its full height and lets all of it
fall on you, and catches itself on the palms of its front hands; the tail comes round after it (yekubian_whirl.py). Before each the spikes lie
down flat and the comb lifts in a ripple from the neck to the tail. Invented to fit, and listed on the sheet.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import yekubian_life as life
from keykit import Clip
from yekubian_life import MOVES, bump, held, rung
from yekubian_rig import HIND, UP
from yekubian_ways import aimed, bent, closed, path, posed, poses, stepped, trailed


def strike(name):
    """A clip of the move's own length in the carried pose, with the game's marks on it."""
    move = MOVES[name]
    c = Clip(name, move['frames'], base=life.rest())
    a, b = move['hit']['window']
    c.mark(hit0=a, hit1=b)
    return c


def rake(sk, mod):
    c = strike('yekub_rake')
    n, poser = c.frames, mod.poser(sk)
    bow = path((0, (0, 0, 0)), (6, (3, 5, -2)), (16, (-9, -36, 11)), (19, (-8, -39, 12)), (26, (9, 14, 1), 'smooth'), (31, (12, 40, -9), 'out'), (37, (7, 33, -9)),
               (45, (0, 0, 0)))
    trail = path((0, (0, 0, 0)), (15, (0, -10, 2)), (20, (0, -11, 2)), (31, (1, 11, -3)), (42, (0, 0, 0)))
    disc = path((0, (0, 0, 0)), (12, (4, -6, -6)), (22, (6, 2, -3)), (32, (4, 13, 5)), (48, (0, 0, 0)))
    place = path((0, (-0.30, 1.12, 0.655)), (9, (-0.50, 1.26, 0.36), 'cr'), (16, (-0.68, 1.40, 0.00), 'cr'), (19, (-0.80, 1.38, 0.10), 'cr'), (22, (-0.84, 1.20, 0.42), 'cr'),
                 (25, (-0.40, 1.10, 0.78), 'cr'), (28, (0.20, 1.05, 0.76), 'cr'), (32, (0.42, 0.93, 0.48), 'cr'), (37, (0.26, 0.92, 0.40), 'cr'), (46, (-0.30, 1.12, 0.655), 'cr'))
    share = path((3, 0.0), (11, 1.0), (33, 1.0), (45, 0.0))
    palm = path((8, (0.6, -0.4, 0.6)), (17, (0.55, 0.0, 0.85)), (22, (0.80, -0.1, 0.60)), (25, (0.98, -0.1, 0.10)), (28, (0.85, -0.2, -0.45)), (34, (0.3, -0.5, -0.8)))
    flex = path((4, 0.0), (17, -30.0), (22, -34.0), (26, 12.0, 'out'), (30, 40.0), (37, 30.0), (47, 0.0))
    dig = path((4, 0.0), (16, -12.0), (24, -8.0), (30, 38.0), (38, 28.0), (48, 0.0))

    def goes(f, ch):
        bent(ch, f, bow, 0.8)
        trailed(ch, f, trail)
        ch.add('look', disc(f))
        ch.add('level', (0.24 * held(f, 0, 8, 34, 48),))
        ch.add('root', path((0, (0, 0, 0)), (16, (-0.03, 0.0, -0.075)), (20, (-0.03, 0, -0.07)), (27, (0.02, -0.01, 0.10)), (35, (0.03, 0, 0.05)), (49, (0, 0, 0)))(f))
        ch.add('root_rot', path((0, (0, 0, 0)), (17, (0, -7, 3)), (29, (1, 8, -3)), (49, (0, 0, 0)))(f))
        stepped(ch, f, 16, 28, 0.9)
        aimed(ch, f, poser, 'R', place, share, palm)
        ch.add('elbowR', np.array([-0.35, 0.45, -0.25]) * held(f, 3, 15, 22, 34))
        ch.add('flexR', flex(f))
        closed(ch, 'R', float(dig(f)[0]))
        reach = path((0, (0, 0, 0)), (15, (0.04, 0.05, 0.05)), (21, (0.05, 0.06, 0.05)), (29, (0.13, -0.03, -0.17)), (37, (0.09, -0.04, -0.13)), (49, (0, 0, 0)))
        ch.add('wristL', reach(f - 1.0) if f < n else (0.0, 0.0, 0.0))  # (the other hand held out before it, and drawn back as the blow goes by)
        ch.add('flexL', path((0, 0.0), (16, -14.0), (31, 24.0), (47, 0.0))(f))
        closed(ch, 'L', float(path((0, 0.0), (15, -9.0), (30, 26.0), (48, 0.0))(f)[0]))
        tuck = held(f, 2, 14, 32, 47)
        ch.add('box', np.array([0.0, -0.035, -0.055]) * tuck)
        ch.add('box_rot', path((0, (0, 0, 0)), (17, (8, 10, -5)), (30, (12, -12, 7)), (48, (0, 0, 0)))(f))
        ch.add('flat', (1.0 * held(f, 0, 10, 31, 47),))
        life.raised(ch, f, 2, 22, 3.0, hold=4.0)
        life.mouth(ch, float(path((0, 0.0), (14, -0.6), (23, 0.5), (32, 0.25), (47, 0.0))(f)[0]))
        life.shiver(ch, f, 29.0, 10.0, 1.0 - life.smooth(40, n, f))
        for i, name in enumerate(UP):  # (what is left of the blow runs out of it)
            ch.add(name, np.array([1.5, 4.0, -2.5]) * rung(f - 34 - i, 17.0, 6.0) * (1.0 - life.smooth(41, n, f)))
    c.layer(goes)
    c.layer(life.alive(n, 0.8, 0.6))
    return c


def clasp(sk, mod):
    c = strike('yekub_clasp')
    n, poser = c.frames, mod.poser(sk)
    bow = path((0, (0, 0, 0)), (7, (4, 2, 0)), (24, (-17, -5, 4)), (33, (-21, -2, 2)), (41, (24, 3, -1), 'smooth'), (47, (15, 1, 1)), (53, (2, -5, 3)), (58, (10, 3, -2)), (64, (1, 4, -2)),
               (72, (-4, -2, 1)), (80, (0, 0, 0)))
    trail = path((0, (0, 0, 0)), (12, (0, -7, 1)), (24, (3, 9, -1)), (34, (4, 4, 0)), (43, (-3, -8, 1)), (56, (1, 7, 0)), (67, (0, -3, 0)), (78, (0, 0, 0)))
    disc = path((0, (0, 0, 0)), (22, (-9, 3, 5)), (33, (-10, -2, 2)), (42, (5, 0, -3)), (49, (9, -4, 3)), (59, (22, 4, -4)), (72, (6, 5, 0)), (85, (0, 0, 0)))
    ways = {  # a hand's way, and when it has it
        'R': (path((0, (-0.30, 1.12, 0.65)), (12, (-0.54, 1.30, 0.50), 'cr'), (24, (-0.71, 1.43, 0.22), 'cr'), (33, (-0.75, 1.40, 0.20), 'cr'), (38, (-0.56, 1.24, 0.74), 'cr'),
                   (41, (-0.31, 1.13, 0.86), 'cr'), (45, (-0.20, 1.03, 0.74), 'cr'), (51, (-0.18, 0.99, 0.56), 'cr'), (58, (-0.16, 0.98, 0.51), 'cr'), (66, (-0.24, 1.05, 0.60), 'cr'),
                   (76, (-0.35, 1.14, 0.64), 'cr')),
              path((2, 0.0), (12, 1.0), (62, 1.0), (78, 0.0))),
        'L': (path((0, (0.30, 1.12, 0.65)), (15, (0.57, 1.16, 0.46), 'cr'), (27, (0.75, 1.26, 0.18), 'cr'), (34, (0.77, 1.23, 0.18), 'cr'), (39, (0.60, 1.10, 0.72), 'cr'),
                   (42.5, (0.33, 0.99, 0.84), 'cr'), (47, (0.19, 0.96, 0.69), 'cr'), (53, (0.17, 0.96, 0.54), 'cr'), (59, (0.17, 0.95, 0.52), 'cr'), (70, (0.28, 1.02, 0.62), 'cr'),
                   (80, (0.33, 1.13, 0.65), 'cr')),
              path((4, 0.0), (15, 1.0), (66, 1.0), (83, 0.0))),
    }
    palms = {'R': path((6, (0.7, -0.2, 0.6)), (24, (0.40, 0.0, 0.92)), (34, (0.45, 0.0, 0.89)), (40, (0.95, -0.2, 0.0)), (46, (0.70, -0.1, -0.70)), (60, (0.65, -0.1, -0.75))),
             'L': path((8, (-0.7, -0.1, 0.6)), (26, (-0.40, 0.15, 0.90)), (35, (-0.45, 0.10, 0.89)), (41, (-0.95, 0.0, 0.0)), (48, (-0.70, 0.1, -0.70)), (61, (-0.65, 0.1, -0.75)))}
    flex = {'R': path((4, 0.0), (22, -28.0), (35, -32.0), (42, 18.0), (50, 40.0), (62, 36.0), (77, 0.0)), 'L': path((7, 0.0), (25, -24.0), (36, -30.0), (43.5, 15.0), (52, 42.0), (65, 34.0), (82, 0.0))}
    dig = {'R': path((4, 0.0), (20, -16.0), (38, -14.0), (47, 34.0), (58, 46.0), (65, 24.0), (78, 0.0)), 'L': path((7, 0.0), (24, -14.0), (39, -14.0), (49, 30.0), (59, 44.0), (69, 20.0), (84, 0.0))}

    def goes(f, ch):
        bent(ch, f, bow, 0.8)
        trailed(ch, f, trail)
        ch.add('look', disc(f))
        ch.add('level', (0.26 * held(f, 0, 14, 60, 84),))
        ch.add('root', path((0, (0, 0, 0)), (24, (0, 0.0, -0.08)), (34, (0, 0.0, -0.09)), (42, (0, -0.015, 0.13)), (52, (0, 0, 0.03)), (59, (0, -0.01, 0.05)), (84, (0, 0, 0)))(f))
        stepped(ch, f, 32, 44, 0.3, 0.05)
        shake = held(f, 18, 28, 33, 38)
        for i, (s, (place, share)) in enumerate(ways.items()):
            o = -1.0 if s == 'R' else 1.0
            aimed(ch, f, poser, s, place, share, palms[s])
            ch.add('wrist' + s, 0.007 * shake * np.array([sin(tau * f / 5.0 + i), sin(tau * f / 4.3 + 2 * i), sin(tau * f / 6.1)]))
            ch.add('elbow' + s, np.array([o * 0.45, 0.35, -0.30]) * held(f, 4 + 3 * i, 22 + 3 * i, 35, 46) + np.array([o * 0.55, 0.05, 0.10]) * held(f, 38, 48, 62, 80))
            ch.add('flex' + s, flex[s](f))
            ch.add('dig' + s, 2.5 * shake * sin(tau * f / 4.6 + 2 * i))
            closed(ch, s, float(dig[s](f)[0]))
        away = held(f, 2, 22, 58, 82)  # (the box drawn down and in, out of the way of what it holds)
        ch.add('box', np.array([0.0, -0.115, -0.065]) * away)
        ch.add('box_rot', path((0, (0, 0, 0)), (20, (-16, 6, -4)), (34, (-14, -4, 3)), (46, (14, 3, -3)), (58, (10, -5, 4)), (82, (0, 0, 0)))(f))
        ch.add('flat', (1.0 * held(f, 0, 13, 56, 82),))
        for j in range(life.CILS):
            ch.add(f'cil{j}', (-26.0 * held(f - 0.8 * (j % 5), 6, 24, 36, 44) + 24.0 * held(f - 0.6 * (j % 5), 40, 48, 60, 76), 0.0))
        life.raised(ch, f, 3, 30, 4.0, hold=16.0)
        squeeze = 0.6 * bump(f, 45, 54) + 0.8 * bump(f, 53, 64)
        life.mouth(ch, float(path((4, 0.0), (26, 0.95), (40, 1.0), (47, 0.1), (84, 0.0))(f)[0]) + 0.10 * shake * sin(tau * f / 5.2) - squeeze)
        for i, name in enumerate(UP):
            life.swell(ch, name, 0.08 * squeeze - 0.05 * held(f, 8, 26, 34, 42))
        life.shiver(ch, f, 43.0, 9.0, 1.0 - life.smooth(66, n, f))
        ch.add('fan_open', (0.7 * held(f, 8, 28, 40, 60),))
    c.layer(goes)
    c.layer(life.alive(n, 0.8, 2.3))
    return c


UPRIGHT = ((-19, 2, 0), (-5, 2, 1), (2, 0, 1), (5, -2, 0), (4, -3, -1), (-3, -4, -2))  # each joint of the raised half stood up out of the bend, and leant back
TOTTERS = ((-21, -1, -1), (-7, 0, -2), (0, 3, -1), (4, 3, 1), (2, 2, 2), (-8, 0, 2))  # and still going back and over to the other side when it lets go
FALLEN = ((6, 0, 0), (26, 1, 0), (34, 1, 1), (28, 1, 1), (20, 2, 0), (-6, 1, 0))  # and as it lies fallen: arched over what it holds, the neck and the disc down
LAIN = {  # how the topple leaves it, and the tail's blow finds it (yekubian_whirl.py)
    'root': (0.0, -0.045, 0.150), 'look': (30.0, 4.0, 0.0), 'level': (0.86,), 'lost': (1.0,), 'grip': (0.0,), 'fell': (0.015, 0.176, 0.455), 'fell_rot': (0.0, 7.0, 0.0), 'flat': (0.80,), 'morph_gape': (0.35,), 'morph_purse': (0.0,),
    'fan_open': (0.55,), 'flexR': (-36.0,), 'flexL': (-34.0,), 'digR': (-6.0,), 'digL': (-10.0,), 'thumbR': (-4.0,), 'thumbL': (-8.0,), 'sideR2': (24.0,), 'sideL2': (22.0,)}
ALONG = (2, 1, -1, -2, -1, 0, 0)  # the hind part's joints under it, pitch
PLANTED = {'R': (-0.46, 0.105, 0.88), 'L': (0.47, 0.105, 0.94),  # where its front wrists come down, the palms flat under them; and the other pair's, over the box
           'R2': (-0.262, 0.215, 0.375), 'L2': (0.275, 0.205, 0.365)}
DOWN = {'R': (0.05, -1.0, 0.08), 'L': (-0.05, -1.0, 0.05), 'R2': (0.98, -0.2, 0.0), 'L2': (-0.98, -0.2, 0.0)}  # and the way each palm is
ELBOWS = {'R': (-0.55, 0.60, -0.30), 'L': (0.60, 0.55, -0.25), 'R2': (-0.45, 0.35, -0.15), 'L2': (0.45, 0.35, -0.10)}


def toward(ch, r, pose, e):
    """Every channel of `pose` brought `e` of the way there from the carried pose `r`."""
    for k, v in pose.items():
        ch.add(k, (np.asarray(v, float) - r[k]) * e)


def lie(ch, r, e):
    """The topple's end by `e` of it: everything but the raised half's own joints and where the wrists are."""
    toward(ch, r, LAIN, e)
    for name, pitch in zip(HIND, ALONG):
        ch.add(name, (pitch * e, 0.0, 0.0))


def topple(sk, mod):
    c = strike('yekub_topple')
    n, poser, r = c.frames, mod.poser(sk), life.rest()
    none = [(0, 0, 0)] * 6
    up = poses(UP, (0, none), (4, [(3, 0, 0)] * 6), (12, UPRIGHT), (18, TOTTERS), (35, FALLEN, 'in'), (n, FALLEN))
    reared = path((0, 0.0), (12, 1.0), (18, 1.0), (30, 0.0, 'in'))
    fell = path((16, 0.0), (35, 1.0, 'in'))
    places = {s: path((0, r['wrist' + s]), (13, (o * 0.62, 1.52, 0.10), 'cr'), (20, (o * 0.70, 1.50, 0.32), 'cr'), (28, (o * 0.60, 1.02, 0.86), 'cr'), (34.5 + late, PLANTED[s], 'cr'), (n, PLANTED[s], 'smooth'))
              for s, o, late in (('R', -1.0, 0.0), ('L', 1.0, 1.5))}
    palms = {s: path((4, (-o * 0.7, -0.4, 0.5)), (14, (-o * 0.3, 0.1, 0.95)), (24, (-o * 0.15, -0.35, 0.92)), (33, DOWN[s])) for s, o in (('R', -1.0), ('L', 1.0))}

    def goes(f, ch):
        posed(ch, f, UP, up)
        e, down = float(reared(f)[0]), float(fell(f)[0])
        lie(ch, r, down)
        ch.add('root', np.array([0.0, 0.085, -0.085]) * e)
        ch.add('look', (-12.0 * e, 0.0, 3.0 * e))
        ch.add('level', (0.2 * e,))
        for i, (name, back) in enumerate(zip(HIND, (-8, -6, 5, 6, 3, 0, 0))):  # (the bend lifted off its front legs, the tail kept down and braced to one side)
            ch.add(name, (back * e, (0, 0, 0, 2, 3, 5, 7)[i] * bump(f - 1.2 * i, 0, 30), 0.0))
        ch.add('box', path((0, (0, 0, 0)), (5, (0, -0.030, -0.020)), (14, (0, 0.050, 0.010)), (20, (0, 0.060, 0.035)), (34, (0, 0, 0)))(f))
        ch.add('box_rot', path((0, (0, 0, 0)), (6, (8, 0, 0)), (15, (-14, 7, 4)), (21, (-18, 10, 6)), (34, (0, 0, 0)))(f))
        for s, high in (('L0', 1.0), ('R0', 0.9), ('L1', 0.75), ('R1', 0.85)):
            t = held(f - 1.5 * (s[0] == 'R'), 3, 12, 21, 32)
            o = 1.0 if s[0] == 'L' else -1.0
            ch.add('foot' + s, (-o * 0.06 * t, 0.17 * high * t + 0.02 * t * sin(tau * f / 6.5 + o), 0.07 * t))
        stepped(ch, f, 28, 40, 0.8, 0.07, at=0.25)
        for s, place in places.items():
            aimed(ch, f, poser, s, place, path((2, 0.0), (11, 1.0)), palms[s])
            ch.add('elbow' + s, np.asarray(ELBOWS[s]) * held(f, 8, 30, 99, 100))
            open_ = held(f, 4, 13, 27, 34)
            ch.add('flex' + s, (-26.0 * open_ * (1.0 - down),))
            closed(ch, s, -14.0 * open_)
        for s in ('R2', 'L2'):  # (they set the box down under it, and keep a hand on it)
            aimed(ch, f, poser, s, lambda f, s=s: np.asarray(PLANTED[s]), fell, lambda f, s=s: np.asarray(DOWN[s]))
            ch.add('elbow' + s, np.asarray(ELBOWS[s]) * down)
        ch.add('flat', (0.95 * held(f, 0, 10, 22, 34),))
        for j in range(life.CILS):
            ch.add(f'cil{j}', (-22.0 * held(f, 6, 14, 30, 36), 0.0))
        life.raised(ch, f, 0, 24, 3.5, hold=10.0)
        life.mouth(ch, 0.75 * held(f, 6, 16, 32, 37))
        ch.add('fan_open', (0.6 * e,))
        ch.add('fan_flap', (14.0 * bump(f, 10, 34),))
        away = 1.0 - life.smooth(n - 7, n, f)  # (it lies jolted, and is still as the next begins)
        life.runs(ch, f, 35.0, tuple(reversed(UP)), [(-7, 0, 0), (-4, 1, 0), (5, 0, 1), (6, -1, 0), (3, 0, 0), (-3, 0, 0)], 0.8, 13.0, 6.0, away)
        life.runs(ch, f, 37.0, HIND, [(3, 0, 0), (4, 2, 0), (3, 3, 0), (-3, 2, 0), (-5, -2, 0), (4, -4, 0), (9, -4, 0)], 1.2, 14.0, 6.0, away)
        ch.add('root', np.array([0.0, -0.022, 0.0]) * rung(f - 35.0, 12.0, 5.0) * away)
        for i, name in enumerate(UP):
            life.swell(ch, name, 0.13 * rung(f - 35.0 - 0.7 * (5 - i), 12.0, 5.0) * away - 0.06 * e)
        life.shiver(ch, f, 35.0, 20.0, away)
    c.layer(goes)
    c.layer(life.alive(n, 0.7, 1.1))
    return c


def clips(sk, mod):
    import yekubian_whirl
    return [make(sk, mod) for make in (rake, clasp, topple, yekubian_whirl.topple_2)]
