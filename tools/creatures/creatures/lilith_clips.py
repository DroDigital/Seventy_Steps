"""
Lilith's carried clips (docs/CREATURE_MODELS.md §8), made for the game's frame data (tools/creatures/export_data.mjs -> build/game.json).
The tale gives how she goes: she "swam into sight, scrambled ashore, and climbed up to squat leeringly"; she "strode insolently"; she
"tittered and pawed at the bedding". Every pose, gait and timing beyond those words is invented, fitting (the sheet). Waiting, she
crouches, the long arms hung forward, the head craned and tilting as she leers, the claws working. She walks the insolent stride, more
upright, the hips rolled and the shoulders thrown back against them, the face held up and tilted. She runs as she scrambled ashore, low,
the long arms forward. Two clips the game lays over whatever plays (render/models/modelPlayer.ts): `speak`, her titter to her recorded
lines, and `phase`, in lilith_fall.py. Her claws are in lilith_blows.py, her workings in lilith_arts.py, her stagger, fall and coming in
lilith_fall.py.
"""

from __future__ import annotations

import json
import os
from math import cos, sin, tau

import biped
import biped_gait as gaitkit
from keykit import Clip
from motion import wander

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['lilith']
FEET = ('heelL', 'ballL', 'heelR', 'ballR')


def swung(s, forward, out=0.0):
    import lilith as made
    return biped.swung(made, s, forward, out)


def idle(sk, mod):
    c = Clip('idle', 360, loop=True, base=mod.base(sk))

    def life(f, ch):  # a slow breath through the gaunt ribs; the claws drawn in and let out, one hand then the other; the weight shifted
        u = f / 360.0
        draw = wander(u, 3, seed=2.9)
        ch.add('chest', (1.4 * draw, 0.0, 0.0))
        ch.add('hips', (0.012 * sin(tau * u), -0.006 * max(0.0, sin(tau * u * 2.0)), 0.0))
        ch.add('hips_rot', (0.0, 0.0, -2.5 * sin(tau * u)))
        ch.add('curlL', (14.0 * max(0.0, sin(tau * u * 4.0)) ** 2,))
        ch.add('curlR', (14.0 * max(0.0, sin(tau * u * 4.0 + 2.4)) ** 2,))
        ch.add('f1L', (10.0 * max(0.0, sin(tau * u * 4.0 + 0.5)) ** 2, 0.0, 0.0))
        ch.add('f1R', (10.0 * max(0.0, sin(tau * u * 4.0 + 2.9)) ** 2, 0.0, 0.0))
        ch.add('hangL', (0.0, 0.0, 0.02 * sin(tau * u * 2.0)))
        ch.add('hangR', (0.0, 0.0, 0.02 * sin(tau * u * 2.0 + 1.6)))
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0), jaw=(0, 0, 0))
    c.key(60, ease='smooth', head=(-4, 8, 14), neck=(-2, 4, 5), jaw=(4, 0, 0))  # the head craned and tipped as she leers
    c.key(130, ease='smooth', head=(-5, 10, 16), neck=(-2, 4, 6), jaw=(6, 0, 0))
    c.key(180, ease='smooth', head=(2, -4, -3), neck=(0, -2, 0), jaw=(1, 0, 0))
    c.key(250, ease='smooth', head=(-3, -9, -12), neck=(-1, -4, -4), jaw=(5, 0, 0))  # and tipped the other way
    c.key(310, ease='smooth', head=(-2, -8, -10), neck=(-1, -3, -3), jaw=(3, 0, 0))
    c.key(360, ease='smooth', head=(0, 0, 0), neck=(0, 0, 0), jaw=(0, 0, 0))
    c.layer(life)
    for a in FEET:
        c.plant(a, 0, 360)
    return c


def stage():
    import lilith
    return int(lilith.STAGE[0])


# the stride's own lean over the carriage, by phase: in her first more upright than her crouch; in her second (2026-12-21) the
# carriage is already tall, and the stride rolls on it with the shoulders thrown a little further back
STRIDE = ({'hips': 0.02, 'spine': -3.0, 'chest': -7.0, 'neck': 2.0, 'head': 3.0},
          {'hips': -0.012, 'spine': 0.5, 'chest': -1.5, 'neck': 1.5, 'head': 2.0})


def _walk_carriage(u, ch, swing):
    a = tau * u
    k = STRIDE[stage()]
    ch.add('hips', (0.024 * sin(a - 0.4), k['hips'] + 0.012 * cos(2 * (a - 0.3 * tau)), 0.0))
    ch.add('hips_rot', (-3.0, -7.0 * cos(a), 5.0 * sin(a - 0.4)))  # the hips rolled hard over each foot
    ch.add('spine', (k['spine'], 4.0 * cos(a), -2.5 * sin(a - 0.4)))
    ch.add('chest', (k['chest'] + 0.8 * cos(2 * a), 7.0 * cos(a), -2.0 * sin(a - 0.4)))  # the shoulders thrown back against them
    ch.add('neck', (k['neck'], -2.0 * cos(a), 0.0))
    ch.add('head', (k['head'] + 0.6 * cos(2 * a + 0.4), -3.0 * cos(a), 7.0))  # the face up and tilted, insolent
    ch.add('hangL', swung('L', -14.0 * cos(a), 12.0))
    ch.add('hangR', swung('R', 14.0 * cos(a), 12.0))


walk = gaitkit.gait('walk', 60, 1.3, {'L': gaitkit.Foot(0.0, 0.6, lift=0.065, strike=8, push=26, flat=0.15, rise=0.6, yaw=-9),
                                      'R': gaitkit.Foot(0.5, 0.6, lift=0.065, strike=8, push=26, flat=0.15, rise=0.6, yaw=-9)},
                    _walk_carriage)


def _run_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.012 * sin(a - 0.4), -0.1 + 0.03 * cos(2 * (a - 0.27 * tau)), 0.03))
    ch.add('hips_rot', (12.0, -6.0 * cos(a), 2.5 * sin(a - 0.4)))
    ch.add('spine', (8.0, 3.0 * cos(a), -1.5 * sin(a - 0.4)))
    ch.add('chest', (12.0 + 2.0 * cos(2 * a), 5.0 * cos(a), -1.5 * sin(a - 0.4)))  # low, scrambling, the back bent
    ch.add('neck', (-8.0, 0.0, 0.0))
    ch.add('head', (-14.0, -3.0 * cos(a), 1.5 * sin(a - 1.0)))  # the face craned up after you
    ch.add('hangL', swung('L', 18.0 - 26.0 * cos(a), 12.0))  # the long arms thrown forward, clawing
    ch.add('hangR', swung('R', 18.0 + 26.0 * cos(a), 12.0))
    ch.add('curlL', (12.0 * max(0.0, cos(a)),))
    ch.add('curlR', (12.0 * max(0.0, -cos(a)),))


run = gaitkit.gait('run', 36, 2.0, {'L': gaitkit.Foot(0.0, 0.42, lift=0.1, strike=12, push=30, flat=0.1, rise=0.55, yaw=-8),
                                    'R': gaitkit.Foot(0.5, 0.42, lift=0.1, strike=12, push=30, flat=0.1, rise=0.55, yaw=-8)},
                   _run_carriage)


def _turn_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.01 * sin(a), -0.012 + 0.008 * cos(2 * a), 0.0))
    ch.add('chest', (2.0, 5.0, 0.0))
    ch.add('neck', (-2.0, 9.0, 3.0))
    ch.add('head', (-4.0, 16.0, 6.0))  # the face goes first, craned, and the body after it
    ch.add('hangL', swung('L', 6.0 - 6.0 * cos(a), 8.0))
    ch.add('hangR', swung('R', 6.0 + 6.0 * cos(a), 8.0))


turn = gaitkit.turn('turn', 40, 0.8, {'L': 0.0, 'R': 0.5}, _turn_carriage, lift=0.06)

# struck, she is flung out of her crouch, the head snapping and the claws thrown wide, and comes back into it
hurt_front = gaitkit.flinch('hurt_front', 24, 4, hips=(0.0, 0.01, -0.06), spine=(-8, 0, 0), chest=(-14, 0, 4), neck=(-6, 0, 0), head=(-16, 6, -8), jaw=(14, 0, 0),
                            hangL=(0.08, 0.14, -0.06), hangR=(-0.06, 0.1, -0.08))
hurt_back = gaitkit.flinch('hurt_back', 24, 5, hips=(0.0, -0.02, 0.07), spine=(10, 0, 0), chest=(14, 0, -3), neck=(10, 0, 0), head=(12, -4, 6), jaw=(8, 0, 0),
                           hangL=(0.04, 0.08, 0.1), hangR=(-0.04, 0.08, 0.1))
hurt_left = gaitkit.flinch('hurt_left', 24, 4, hips=(-0.05, -0.012, 0.0), hips_rot=(0, -6, 6), chest=(3, -12, 10), neck=(0, -6, 6), head=(4, -12, 12), jaw=(10, 0, 0),
                           hangL=(0.1, 0.1, 0.0), hangR=(-0.02, 0.04, 0.02))
hurt_right = gaitkit.flinch('hurt_right', 24, 5, hips=(0.05, -0.014, 0.0), hips_rot=(0, 6, -6), chest=(3, 12, -10), neck=(0, 6, -6), head=(-4, 12, -12), jaw=(10, 0, 0),
                            hangL=(0.02, 0.04, 0.02), hangR=(-0.1, 0.1, 0.0))


def titter(f0, f1, size=8.0, beats=9.0):
    """"The insane titter": the jaw snapped open and shut fast and small, the head jerked with it, the shoulders shaken."""
    def laugh(fr, ch):
        if f0 <= fr <= f1:
            env = min(1.0, (fr - f0) / 3.0, (f1 - fr) / 5.0)
            k = (fr - f0) / max(1.0, f1 - f0)
            beat = max(0.0, sin(tau * k * beats)) ** 0.7
            ch.add('jaw', (env * (4.0 + size * beat), 0.0, 0.0))
            ch.add('head', (env * -3.0 * beat, env * 2.5 * sin(tau * k * beats * 0.5), env * 4.0 * sin(tau * k * 2.0)))
            ch.add('chest', (env * 1.6 * beat, 0.0, 0.0))
    return laugh


def speak(sk, mod):
    """Her titter to her recorded lines (a loop laid over whatever plays while she speaks): the jaw snapped fast and small, the head
    jerking and tipping."""
    c = Clip('speak', 54, loop=True, base=mod.base(sk))

    def mouth(f, ch):
        k = f / 54.0
        beat = max(0.0, sin(tau * k * 7.0)) ** 0.7
        ch['jaw'] = (5.0 + 9.0 * beat + 3.0 * max(0.0, sin(tau * k * 2.0 + 0.4)), 0.0, 0.0)
        ch.add('head', (-3.0 * beat, 4.0 * sin(tau * k * 2.0), 9.0 * sin(tau * k * 1.0 + 0.3)))
        ch.add('neck', (0.0, 2.0 * sin(tau * k * 2.0 - 0.5), 3.0 * sin(tau * k * 1.0)))
        ch.add('chest', (1.5 * beat, 0.0, 0.0))
    c.layer(mouth)
    return c


def staged(make, k, named=False):
    """A clip maker for her phase `k` (her module's STAGE: the carriage, the hang of the arms, the wings' rest), the clip told its phase on
    every frame as it is solved (`staging`, its first layer) and its wings laid over it in that phase; `named`, it is that phase's own
    clip (`<clip>@k`: src/data/modelStages.ts)."""
    import lilith_wingbeat as wingbeat

    def made(sk, mod):
        was = mod.STAGE[0]
        mod.STAGE[0] = k
        try:
            c = make(sk, mod)
        finally:
            mod.STAGE[0] = was
        c.layers.insert(0, mod.staging)
        c.layer(wingbeat.layer(c))
        if named:
            c.name = f'{c.name}@{k}'
        return c
    made.__name__ = getattr(make, '__name__', 'clip')
    return made


def clips(sk, mod):
    """Her first phase's clips, the second's own (`@1`: tall, the wings half open), and what only one of them plays (her module's STAGES)."""
    import lilith_arts as arts
    import lilith_blows as blows
    import lilith_fall as fall
    stagger, death, arrive, phase = fall.made()
    by = {m.__name__: m for m in (*blows.blows(), *arts.arts())}
    both = (idle, walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right, stagger, by['lilith_embrace'], by['summon'], by['lilith_step'])
    first = (arrive, by['lilith_curse'], by['lilith_talons'], by['lilith_talons_2'], by['lilith_tear'], phase, speak)
    second = (death, by['lilith_hymn'], by['lilith_rite'], by['lilith_waters'], by['lilith_waters_burst'])
    made = [staged(m, 0)(sk, mod) for m in (*both, *first)]
    made += [staged(m, 1, named=True)(sk, mod) for m in both]
    made += [staged(m, 1)(sk, mod) for m in second]
    return made
