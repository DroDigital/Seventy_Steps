"""
Ephraim Waite's carried clips (docs/CREATURE_MODELS.md §8), in Asenath's body, made for the game's frame data
(tools/creatures/export_data.mjs -> build/game.json). The tale gives her no gait and him no stance; what it gives is will: "the premature
crow's-feet which come from the exercise of an intense will", "words and glances of a most inexplicable potency", "She was, beyond
question, a genuine hypnotist". So she stands as one who wills, not as one who rests (every pose and timing here invented, fitting: the
sheet): upright and nearly still, the chin a little up, the breath shallow and slow, the hands half closed at her sides and the fingers
of the right now and then working (the "certain motions of her right hand"); her regard goes first where she turns, and it does not
waver. She walks short-stepped in a man's overcoat too long for her, the skirts swung by her knees (drape.py); she hurries rather
than runs, the coat gathered in her left hand. Two clips the game lays over whatever plays (render/models/modelPlayer.ts): `speak`,
her jaw to his recorded lines, and `phase`, in ephraim_waite_fall.py. Her blows are in _blows.py, her stagger, fall and coming in _fall.py.
His second phase (2026-12-21) is old Ephraim's carriage in her (ephraim_waite.CARRIED): what both phases play is made again for it
(`<clip>@1`), stooped, the hands hooked, his face in hers, and he walks as an old man: shorter, heavier steps, the head nodding on each.
"""

from __future__ import annotations

import json
import os
from math import cos, sin, tau

import numpy as np

import biped
import biped_gait as gaitkit
from keykit import Clip
from motion import wander

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['ephraim_waite']
FEET = ('heelL', 'ballL', 'heelR', 'ballR')


def swung(s, forward, out=0.0):
    import ephraim_waite as made
    return biped.swung(made, s, forward, out)


def working(f, ch, k=1.0):
    """The right hand's fingers, never quite still (a loop's whole number of beats: 240 frames)."""
    a = sin(tau * f / 60.0) * max(0.0, sin(tau * f / 240.0))
    ch['curlR'] = (float(ch.v('curlR', (34.0,))[0]) + 14.0 * k * a,)
    ch.add('wristR', (4.0 * k * a, 0.0, 0.0))


def idle(sk, mod):
    c = Clip('idle', 480, loop=True, base=mod.base(sk))

    def life(f, ch):  # a shallow breath, slow; no sway: the weight held, not shifted
        u = f / 480.0
        draw = max(0.0, wander(u, 4, seed=1.9)) ** 1.5
        ch.add('chest', (-1.2 * draw, 0.0, 0.0))
        ch.add('clavL', (0.0, 0.0, 0.8 * draw))
        ch.add('clavR', (0.0, 0.0, -0.8 * draw))
        ch.add('hips', (0.0, 0.002 * draw, 0.0))
        working(f, ch)
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0))
    c.key(90, ease='smooth', head=(-1, 9, 0), neck=(0, 4, 0))  # she regards what is before her, slowly, and holds it
    c.key(200, ease='smooth', head=(-1, 8, 0), neck=(0, 4, 0))
    c.key(250, ease='smooth', head=(2, -2, 0), neck=(1, -1, 0))  # the chin down a moment, the eyes left up under the brow
    c.key(330, ease='smooth', head=(2, -2, 0), neck=(1, -1, 0))
    c.key(400, ease='smooth', head=(-1, -8, 0), neck=(0, -3, 0))
    c.key(480, ease='smooth', head=(0, 0, 0), neck=(0, 0, 0))
    c.layer(life)
    for a in FEET:
        c.plant(a, 0, 480)
    return c


def _walk_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.012 * sin(a - 0.5), -0.03 + 0.01 * cos(2 * (a - 0.3 * tau)), 0.0))  # short steps in a long coat
    ch.add('hips_rot', (0.0, -6.0 * cos(a), 2.5 * sin(a - 0.5)))
    ch.add('spine', (0.0, 3.0 * cos(a), -1.0 * sin(a - 0.5)))
    ch.add('chest', (0.5 * cos(2 * a), 3.0 * cos(a), -1.0 * sin(a - 0.5)))
    ch.add('head', (0.0, -2.0 * cos(a), 0.8 * sin(a - 0.5)))  # her regard held steady ahead
    ch.add('hangL', swung('L', -12.0 * cos(a), 6.0))
    ch.add('hangR', swung('R', 12.0 * cos(a), 6.0))


walk = gaitkit.gait('walk', 60, 1.02, {'L': gaitkit.Foot(0.0, 0.64, lift=0.05, strike=10, push=22, flat=0.14, rise=0.64, yaw=-5),
                                       'R': gaitkit.Foot(0.5, 0.64, lift=0.05, strike=10, push=22, flat=0.14, rise=0.64, yaw=-5)},
                    _walk_carriage)


def _old_walk_carriage(u, ch, swing):
    """His walk in her (his second phase): an old man's, each step come down on heavily, the hips rolling over it, the stooped trunk and
    the thrust head nodding on each, the hooked hands swinging little."""
    a = tau * u
    ch.add('hips', (0.016 * sin(a - 0.5), -0.032 + 0.016 * cos(2 * (a - 0.3 * tau)), 0.0))
    ch.add('hips_rot', (0.0, -5.0 * cos(a), 3.5 * sin(a - 0.5)))
    ch.add('spine', (1.2 * cos(2 * (a - 0.3 * tau)), 3.0 * cos(a), -1.5 * sin(a - 0.5)))
    ch.add('chest', (1.8 * cos(2 * (a - 0.33 * tau)), 3.5 * cos(a), -1.2 * sin(a - 0.5)))
    ch.add('neck', (1.0 * cos(2 * (a - 0.36 * tau)), 0.0, 0.0))
    ch.add('head', (-2.0 * cos(2 * (a - 0.38 * tau)), -2.5 * cos(a), 1.0 * sin(a - 0.5)))  # (the nod: the head kept on what it glares at)
    ch.add('hangL', swung('L', -7.0 * cos(a), 4.0))
    ch.add('hangR', swung('R', 7.0 * cos(a), 4.0))


old_walk = gaitkit.gait('walk', 68, 0.86, {'L': gaitkit.Foot(0.0, 0.66, lift=0.035, strike=12, push=24, flat=0.16, rise=0.62, yaw=-7),
                                           'R': gaitkit.Foot(0.5, 0.66, lift=0.035, strike=12, push=24, flat=0.16, rise=0.62, yaw=-7)},
                        _old_walk_carriage)


def _run_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.01 * sin(a - 0.4), -0.06 + 0.024 * cos(2 * (a - 0.27 * tau)), 0.02))
    ch.add('hips_rot', (5.0, -6.0 * cos(a), 2.0 * sin(a - 0.4)))
    ch.add('spine', (3.0, 3.0 * cos(a), -1.0 * sin(a - 0.4)))
    ch.add('chest', (4.0 + 1.5 * cos(2 * a), 5.0 * cos(a), -1.5 * sin(a - 0.4)))  # a hurry: the trunk kept nearly upright
    ch.add('head', (-4.0, -3.0 * cos(a), 1.0 * sin(a - 1.0)))
    ch.add('hangL', swung('L', 6.0 - 8.0 * cos(a), 14.0) + [0.0, 0.05, 0.0])  # the left hand held out from the coat's skirts
    ch.add('hangR', swung('R', 10.0 + 26.0 * cos(a), 8.0) + [0.0, 0.06, 0.0])
    ch['curlL'], ch['curlR'] = (60.0,), (44.0,)


run = gaitkit.gait('run', 42, 1.7, {'L': gaitkit.Foot(0.0, 0.46, lift=0.09, strike=10, push=26, flat=0.12, rise=0.56, yaw=-5),
                                    'R': gaitkit.Foot(0.5, 0.46, lift=0.09, strike=10, push=26, flat=0.12, rise=0.56, yaw=-5)},
                   _run_carriage)


def _turn_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.008 * sin(a), -0.008 + 0.006 * cos(2 * a), 0.0))
    ch.add('chest', (0.0, 5.0, 0.0))
    ch.add('neck', (0.0, 7.0, 0.0))
    ch.add('head', (0.0, 12.0, 0.0))  # her regard goes first where she turns
    ch.add('hangL', swung('L', -4.0 * cos(a), 6.0))
    ch.add('hangR', swung('R', 4.0 * cos(a), 6.0))


turn = gaitkit.turn('turn', 46, 0.8, {'L': 0.0, 'R': 0.5}, _turn_carriage, lift=0.04)

# struck, she gives as a small body does, and the head comes back at once to what struck her
hurt_front = gaitkit.flinch('hurt_front', 22, 4, hips=(0.0, 0.004, -0.04), spine=(-4, 0, 0), chest=(-9, 0, 2), neck=(-5, 0, 0), head=(-13, 3, -4), jaw=(6, 0, 0),
                            hangL=(0.02, 0.07, -0.03), hangR=(-0.02, 0.06, -0.05))
hurt_back = gaitkit.flinch('hurt_back', 24, 5, hips=(0.0, -0.01, 0.05), spine=(5, 0, 0), chest=(10, 0, -2), neck=(4, 0, 0), head=(10, -3, 3),
                           hangL=(0.0, 0.03, 0.06), hangR=(0.0, 0.03, 0.06))
hurt_left = gaitkit.flinch('hurt_left', 22, 4, hips=(-0.03, -0.008, 0.0), hips_rot=(0, -3, 3), chest=(2, -8, 7), neck=(0, -5, 4), head=(3, -10, 8),
                           hangL=(0.05, 0.05, 0.0), hangR=(-0.01, 0.02, 0.0))
hurt_right = gaitkit.flinch('hurt_right', 22, 5, hips=(0.03, -0.01, 0.0), hips_rot=(0, 3, -3), chest=(3, 8, -8), neck=(0, 5, -4), head=(-2, 12, -10),
                            hangL=(0.01, 0.02, 0.0), hangR=(-0.05, 0.06, 0.02))


def speak(sk, mod):
    """Her jaw to his lines (a loop laid over whatever plays while he speaks through her): "the same firm mouth", never wide."""
    c = Clip('speak', 48, loop=True, base=mod.base(sk))

    def mouth(f, ch):
        k = f / 48.0
        ch['jaw'] = (2.0 + 6.0 * max(0.0, sin(tau * k * 3.0)) ** 2 + 2.5 * max(0.0, sin(tau * k * 5.0 + 0.6)), 0.0, 0.0)
        # her head lowered on the investigator while he speaks, and turned slowly through his words (not the doctor's nod)
        ch.add('head', (7.0 + 1.5 * sin(tau * k * 1.0), 5.0 * sin(tau * k * 1.0 + 0.4), 0.0))
    c.layer(mouth)
    return c


def staged(make, k, named=False):
    """A clip maker for his phase `k` (his module's STAGE: the carriage, the hands, the face), the clip told its phase on every frame as
    it is solved (`staging`, its first layer); `named`, it is that phase's own clip (`<clip>@k`: src/data/modelStages.ts)."""
    def made(sk, mod):
        was = mod.STAGE[0]
        mod.STAGE[0] = k
        try:
            c = make(sk, mod)
        finally:
            mod.STAGE[0] = was
        c.layers.insert(0, mod.staging)
        if named:
            c.name = f'{c.name}@{k}'
        return c
    made.__name__ = getattr(make, '__name__', 'clip')
    return made


def clips(sk, mod):
    """Her clips: what both his phases play made for each (`<clip>@1`: his carriage in her); what only one of them plays made for it (his
    module's STAGES); and the change between them (ephraim_waite_fall.phase)."""
    import ephraim_waite_blows as blows
    import ephraim_waite_fall as fall
    import ephraim_waite_knock as knock
    both = (idle, run, turn, hurt_front, hurt_back, hurt_left, hurt_right, fall.stagger, blows.ephraim_stare, blows.ephraim_storm,
            blows.ephraim_hold, *knock.blows())
    out = [staged(make, 0)(sk, mod) for make in (*both, walk, fall.arrive, fall.phase, speak)]
    out += [staged(make, 1, True)(sk, mod) for make in (*both, old_walk)]
    out += [staged(make, 1)(sk, mod) for make in (fall.death, blows.ephraim_drawn, blows.ephraim_drawn_out)]
    return out
