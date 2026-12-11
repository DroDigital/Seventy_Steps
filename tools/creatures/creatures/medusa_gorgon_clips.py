"""
The Gorgon's carried clips (docs/CREATURE_MODELS.md §8), made for the game's frame data (tools/creatures/export_data.mjs ->
build/game.json). The tale gives how she moves and how her hair lives: "as graceful as a tigress in posture and motions"; "Sometimes I
thought it moved slightly of itself, and tended to arrange itself in distinct ropes or strands"; "It seemed as if her coiled hair visibly
tightened about her head"; "Vile, independent life proclaimed itself at every unnatural twist and convolution". So she waits upright and
still, her eyes on what she watches, while the ten ropes float about her head as if in water (the author's, 2026-12-11, as her sprite
has them), each stirring of itself (`writhe`) and the water's drift moving along them; she walks a slow, gliding, feline
stride inside the narrow gown, the hips rolling, the head level; she runs long and low as a cat, the ropes streaming behind her. Two
clips the game lays over whatever plays (render/models/modelPlayer.ts): `speak`, her lips moving to her recorded lines, and `phase`, in
medusa_gorgon_fall.py. Her blows are medusa_gorgon_blows.py; her stagger, her fall (the braid that crawls off alone) and her coming
medusa_gorgon_fall.py. Every pose and timing beyond the tale's words is invented, fitting (the sheet lists it).
"""

from __future__ import annotations

import json
import os
from math import pi, sin, tau

import biped
import biped_gait as gaitkit
from keykit import Clip
from motion import wander

import medusa_gorgon_hair as hair

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['medusa_gorgon']
FEET = ('heelL', 'ballL', 'heelR', 'ballR')
DRIFT = 0.22  # how far the idle's drift moves each rope's S along it, either way (radians of its wave): little, so a blow begun from any
# frame of it begins where it is (the game's own drift is its sway, medusa_gorgon.CHAINS, which no change of clip breaks)


def swung(s, forward, out=0.0):
    import medusa_gorgon as made
    return biped.swung(made, s, forward, out)


def writhe(n, amount=1.0, loop=True, f0=0, f1=None):
    """A layer: each rope stirring of itself, its end drifting a few centimetres on its own uneven beat, out and back and across
    ("it moved slightly of itself"). In a loop of `n` frames it closes; in a clip that ends it rises and dies away between `f0` and
    `f1`, so the clip begins and ends as she is carried."""
    def layer(f, ch):
        if loop:
            u, env = (f % n) / n, 1.0
        else:
            end = n if f1 is None else f1
            if not f0 < f < end:
                return
            u = (f - f0) / max(1.0, end - f0)
            env = sin(pi * u) ** 2
            u *= 0.35  # (a slow stir, not a loop's)
        for k, name in enumerate(hair.NAMES):
            big = 1.3 if name in hair.BRAIDS else 1.0
            x = (0.012 if name in hair.BRAIDS else 0.02) * wander(u, 2 + k % 3, seed=1.3 * k + 0.4)  # (across: little, the ropes hung near each other and the arms)
            z = 0.03 * wander(u, 3 + k % 2, seed=2.1 * k + 1.7)
            y = 0.02 * wander(u, 2, seed=0.7 * k + 3.1)
            ch.add('rope_' + name, (amount * env * big * x, amount * env * y, -amount * env * big * abs(z)))
    return layer


def idle(sk, mod):
    """Upright and still, as composed as a portrait: a slow breath, the weight eased from one foot to the other, the head turned a
    little and held, the long fingers closing; behind her the ropes stir each of itself, and now and then the hair tightens."""
    n = 360
    c = Clip('idle', n, loop=True, base=mod.base(sk))

    def life(f, ch):
        u = f / n
        ch.add('chest', (1.0 * wander(u, 3, seed=2.2), 0.0, 0.0))
        ch.add('hips', (0.01 * sin(tau * u), 0.0, 0.0))
        ch.add('hips_rot', (0.0, 0.0, -1.8 * sin(tau * u)))
        ch.add('curlL', (10.0 * max(0.0, sin(tau * u * 3.0)) ** 2,))
        ch.add('curlR', (10.0 * max(0.0, sin(tau * u * 3.0 + 2.0)) ** 2,))
        tight = max(0.0, sin(tau * u * 2.0 - 1.0)) ** 3  # the coils tightening, twice a loop
        ch.add('hair', (0.03 * tight, 0.0, 0.05 * tight))
        ch.add('float', (0.0, DRIFT * sin(tau * u) + 0.4 * DRIFT * sin(2 * tau * u + 1.0), 0.0))  # the water's slow drift along each rope
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0))
    c.key(80, ease='smooth', head=(-2, 9, 2), neck=(0, 4, 0))
    c.key(170, ease='smooth', head=(-2, 9, 2), neck=(0, 4, 0))
    c.key(230, ease='smooth', head=(1, -6, -2), neck=(0, -3, 0))
    c.key(320, ease='smooth', head=(1, -6, -2), neck=(0, -3, 0))
    c.key(n, ease='smooth', head=(0, 0, 0), neck=(0, 0, 0))
    c.layer(life)
    c.layer(writhe(n))
    for a in FEET:
        c.plant(a, 0, n)
    return c


def _walk(n):
    def carriage(u, ch, swing):
        a = tau * u
        ch.add('hips', (0.016 * sin(a - 0.4), -0.022 + 0.006 * cos2(a), 0.0))  # (a little low: the long stride reached)
        ch.add('hips_rot', (0.0, -5.0 * sin(a + pi / 2), 4.0 * sin(a - 0.4)))  # the hips rolling over each foot
        ch.add('spine', (0.0, 2.5 * sin(a + pi / 2), -2.0 * sin(a - 0.4)))
        ch.add('chest', (0.0, 3.0 * sin(a + pi / 2), -1.5 * sin(a - 0.4)))
        ch.add('head', (0.0, -2.5 * sin(a + pi / 2), 1.5 * sin(a - 0.4)))  # the head level and still over the gliding body
        ch.add('hangL', swung('L', -9.0 * sin(a + pi / 2), 6.0))
        ch.add('hangR', swung('R', 9.0 * sin(a + pi / 2), 6.0))
        ch.add('hair', (0.03 + 0.01 * cos2(a), 0.0, 0.0))
        for k, name in enumerate(hair.NAMES):  # the ropes swinging after the hips, each a little late
            ch.add('rope_' + name, (0.025 * sin(a + pi / 2 - 0.5 - 0.1 * k), 0.0, -0.012 * (1 + cos2(a))))
    return carriage


def cos2(a):
    from math import cos
    return cos(2 * a)


walk = gaitkit.gait('walk', 64, 0.94, {'L': gaitkit.Foot(0.0, 0.62, lift=0.06, strike=10, push=24, flat=0.16, rise=0.62, yaw=3),
                                      'R': gaitkit.Foot(0.5, 0.62, lift=0.06, strike=10, push=24, flat=0.16, rise=0.62, yaw=3)},
                    _walk(64))


def _run(u, ch, swing):
    """Long and low as a cat runs, the trunk leant into it, the head level and thrust forward, the ropes streaming out behind."""
    a = tau * u
    ch.add('hips', (0.01 * sin(a - 0.4), -0.06 + 0.025 * cos2(a - 0.6), 0.02))
    ch.add('hips_rot', (10.0, -6.0 * sin(a + pi / 2), 2.0 * sin(a - 0.4)))
    ch.add('spine', (5.0, 3.0 * sin(a + pi / 2), 0.0))
    ch.add('chest', (6.0 + 1.5 * cos2(a), 4.0 * sin(a + pi / 2), 0.0))
    ch.add('neck', (-8.0, 0.0, 0.0))
    ch.add('head', (-10.0, -3.0 * sin(a + pi / 2), 0.0))
    ch.add('hangL', swung('L', 6.0 - 22.0 * sin(a + pi / 2), 10.0))
    ch.add('hangR', swung('R', 6.0 + 22.0 * sin(a + pi / 2), 10.0))
    ch.add('curlL', (20.0,))
    ch.add('curlR', (20.0,))
    ch.add('hair', (0.32 + 0.04 * cos2(a), 0.0, 0.16))
    for k, name in enumerate(hair.NAMES):
        apart = RUN_APART.get(name, (0.0, 0.0, 0.0))  # (the shorter ropes stream lower, the crown's higher: apart, not through each other)
        ch.add('rope_' + name, (apart[0] + 0.015 * sin(a * 2 + 0.3 * k), apart[1] + 0.03 * sin(a * 2 + 0.3 * k + 1.0), apart[2]))


RUN_APART = {'tress0': (0.03, -0.03, 0.0), 'tress1': (-0.03, -0.03, 0.0), 'tress2': (0.0, 0.03, 0.0), 'tress3': (0.0, 0.03, 0.0), 'tress4': (0.0, -0.09, 0.05),
             'tress5': (0.0, -0.09, 0.05), 'tress7': (0.0, 0.08, 0.0)}


run = gaitkit.gait('run', 36, 1.84, {'L': gaitkit.Foot(0.0, 0.42, lift=0.09, strike=12, push=30, flat=0.12, rise=0.55, yaw=2),
                                    'R': gaitkit.Foot(0.5, 0.42, lift=0.09, strike=12, push=30, flat=0.12, rise=0.55, yaw=2)},
                   _run)


def _turn(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.008 * sin(a), 0.0, 0.0))
    ch.add('chest', (0.0, 4.0, 0.0))
    ch.add('neck', (0.0, 7.0, 0.0))
    ch.add('head', (-2.0, 12.0, 0.0))  # the eyes go round first, and the body after them
    ch.add('hangL', swung('L', 4.0 - 4.0 * sin(a), 6.0))
    ch.add('hangR', swung('R', 4.0 + 4.0 * sin(a), 6.0))
    ch.add('hair', (0.06, 0.04, 0.0))
    for name in hair.NAMES:  # (the ropes swung out a little behind the turn)
        ch.add('rope_' + name, (-0.05, 0.0, 0.0))


turn = gaitkit.turn('turn', 44, 0.8, {'L': 0.0, 'R': 0.5}, _turn, lift=0.05)

# struck, she is jarred from her stillness, the head snapping and the hands flung, the ropes whipping after it; and composes herself
hurt_front = gaitkit.flinch('hurt_front', 24, 4, hips=(0.0, 0.0, -0.05), spine=(-6, 0, 0), chest=(-10, 0, 3), neck=(-5, 0, 0), head=(-12, 5, -6), jaw=(10, 0, 0),
                            hangL=(0.06, 0.1, -0.05), hangR=(-0.05, 0.08, -0.06), hair=(0.1, 0.03, 0.04))
hurt_back = gaitkit.flinch('hurt_back', 24, 5, hips=(0.0, -0.01, 0.06), spine=(8, 0, 0), chest=(10, 0, -3), neck=(6, 0, 0), head=(9, -4, 5), jaw=(6, 0, 0),
                           hangL=(0.03, 0.06, 0.08), hangR=(-0.03, 0.06, 0.08), hair=(-0.02, 0.05, 0.08))
hurt_left = gaitkit.flinch('hurt_left', 24, 4, hips=(-0.04, -0.01, 0.0), hips_rot=(0, -5, 5), chest=(2, -10, 8), neck=(0, -5, 5), head=(3, -10, 10), jaw=(8, 0, 0),
                           hangL=(0.08, 0.08, 0.0), hangR=(-0.02, 0.03, 0.02), hair=(0.06, 0.04, 0.03))
hurt_right = gaitkit.flinch('hurt_right', 24, 4, hips=(0.04, -0.01, 0.0), hips_rot=(0, 5, -5), chest=(2, 10, -8), neck=(0, 5, -5), head=(3, 10, -10), jaw=(8, 0, 0),
                            hangL=(0.02, 0.03, 0.02), hangR=(-0.08, 0.08, 0.0), hair=(0.06, 0.04, 0.03))


def speak(sk, mod):
    """Her lips moving to her recorded lines (a loop laid over whatever plays while she speaks): the jaw small and slow, the head held,
    tipped a little as one who speaks softly and is obeyed."""
    n = 60
    c = Clip('speak', n, loop=True, base=mod.base(sk))

    def mouth(f, ch):
        k = f / n
        open_ = max(0.0, sin(tau * k * 5.0)) ** 0.8 * (0.6 + 0.4 * max(0.0, sin(tau * k * 2.0 + 0.5)))
        ch['jaw'] = (3.0 + 8.0 * open_, 0.0, 0.0)
        ch.add('head', (-1.5 * open_, 2.5 * sin(tau * k), 3.0 * sin(tau * k + 0.4)))
        ch.add('neck', (0.0, 1.5 * sin(tau * k - 0.5), 0.0))
    c.layer(mouth)
    return c


def clips(sk, mod):
    import medusa_gorgon_blows as blows
    import medusa_gorgon_fall as fall
    from biped_blow import reachable
    carried = [idle(sk, mod)] + [make(sk, mod) for make in (walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right)]
    more = [make(sk, mod).layer(reachable(mod, sk)) for make in (*fall.made(), *blows.made())]
    return carried + more + [speak(sk, mod)]
