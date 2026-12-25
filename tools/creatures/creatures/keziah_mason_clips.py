"""
Keziah Mason's carried clips (docs/CREATURE_MODELS.md §8). The tale shows her slow: on the hillside "laboriously crawling", "strained up
to her knees"; she never runs, leaps or glides ("The Dreams in the Witch House"). Her idle is an old body's: a short breath, the head
turned on its thrust neck to stare at what is before her, the claws crooking on the knife's haft and the bowl's handle. She walks bent
deep, short steps, the knife held low before her; hurried, she hobbles faster and no straighter. One clip the game lays over whatever
plays (render/models/modelPlayer.ts): `speak`, her jaw to her words ("a croaking voice that persuaded and threatened"). The house's
rats (`summon`) are not hers to call (§5, decided 2026-12-05): as they pour from the rat-holes she only turns to see them come and
grins. Her phase is the rite begun: the bowl and the knife raised. Made for the game's frame data (tools/creatures/export_data.mjs ->
build/game.json); her feet are biped_gait.py's. Her blows are in keziah_mason_blows.py and _arts.py, her stagger and fall in _fall.py.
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
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['keziah_mason']


def swung(s, forward, out=0.0):
    import keziah_mason as made
    return biped.swung(made, s, forward, out)


def idle(sk, mod):
    c = Clip('idle', 360, loop=True, base=mod.base(sk))

    def breath(f, ch):  # short, an old woman's: six breaths in the loop
        a = wander(f / 360.0, 6, seed=0.4)  # (six breaths, each a little longer or shorter than the last: motion.py)
        ch.add('chest', (-1.0 * a, 0.0, 0.0))
        ch.add('hips', (0.0, 0.002 * a, 0.0))
        ch.add('clavL', (0.0, 0.0, 0.7 * a))
        ch.add('clavR', (0.0, 0.0, 0.7 * a))

    def claws(f, ch):  # the claws working on what they hold, never in time with each other
        a, b = sin(tau * f / 120.0), sin(tau * f / 72.0 + 0.7)
        ch['curlL'] = (float(ch.v('curlL', (52.0,))[0]) + 6.0 * a,)
        ch.add('wristR', (4.0 * b, 0.0, 0.0))
    # her stare: the head turned on the thrust neck to what is before her, held long, and on
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0), jaw=(0, 0, 0))
    c.key(70, ease='smooth', head=(-4, 14, 4), neck=(0, 6, 0), jaw=(2, 0, 0))
    c.key(150, ease='smooth', head=(-4, 13, 4), neck=(0, 6, 0), jaw=(2, 0, 0))
    c.key(210, ease='smooth', head=(2, -4, 0), neck=(0, -1, 0), jaw=(0, 0, 0))
    c.key(270, ease='smooth', head=(-3, -14, -3), neck=(0, -6, 0), jaw=(3, 0, 0))
    c.key(320, ease='smooth', head=(-3, -13, -3), neck=(0, -6, 0), jaw=(3, 0, 0))
    c.key(360, ease='smooth', head=(0, 0, 0), neck=(0, 0, 0), jaw=(0, 0, 0))
    c.layer(breath)
    c.layer(claws)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, 360)
    return c


def _walk_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.016 * sin(a - 0.5), -0.05 + 0.01 * cos(2 * (a - 0.3 * tau)), 0.0))  # the knees given, a rocking hobble
    ch.add('hips_rot', (0.0, -4.0 * cos(a), 3.5 * sin(a - 0.5)))
    ch.add('spine', (0.0, 2.0 * cos(a), -1.5 * sin(a - 0.5)))
    ch.add('chest', (1.0 * cos(2 * a), 3.0 * cos(a), -2.0 * sin(a - 0.5)))
    ch.add('head', (0.8 * sin(2 * a), -2.0 * cos(a), 1.5 * sin(a - 0.5)))  # her stare held ahead
    ch.add('hangL', swung('L', -6.0 * cos(a), 8.0))
    ch.add('hangR', swung('R', 6.0 * cos(a), 8.0))


walk = gaitkit.gait('walk', 72, 0.84, {'L': gaitkit.Foot(0.0, 0.66, lift=0.04, strike=3, push=14, flat=0.16, rise=0.66, yaw=-6),
                                       'R': gaitkit.Foot(0.5, 0.66, lift=0.04, strike=3, push=14, flat=0.16, rise=0.66, yaw=-7)},
                    _walk_carriage)


def _run_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.02 * sin(a - 0.4), -0.05 + 0.016 * cos(2 * (a - 0.27 * tau)), 0.0))  # (no lower: a heel kicked up behind caught the skirts)
    ch.add('hips_rot', (4.0, -5.0 * cos(a), 4.0 * sin(a - 0.4)))
    ch.add('spine', (3.0, 2.5 * cos(a), -2.0 * sin(a - 0.4)))
    ch.add('chest', (4.0 + 1.5 * cos(2 * a), 4.0 * cos(a), -2.5 * sin(a - 0.4)))  # bent further, hobbling fast
    ch.add('head', (-6.0, -2.5 * cos(a), 2.0 * sin(a - 1.0)))
    ch.add('hangL', swung('L', 4.0 - 10.0 * cos(a), 12.0))
    ch.add('hangR', swung('R', 4.0 + 10.0 * cos(a), 12.0))


run = gaitkit.gait('run', 44, 1.375, {'L': gaitkit.Foot(0.0, 0.54, lift=0.06, strike=10, push=14, flat=0.12, rise=0.58, yaw=-5),
                                    'R': gaitkit.Foot(0.5, 0.54, lift=0.06, strike=10, push=14, flat=0.12, rise=0.58, yaw=-6)},
                   _run_carriage)


def _turn_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.01 * sin(a), -0.01 + 0.006 * cos(2 * a), 0.0))
    ch.add('chest', (0.0, 5.0, 0.0))
    ch.add('neck', (0.0, 7.0, 0.0))
    ch.add('head', (0.0, 12.0, 0.0))  # her stare goes first where she turns
    ch.add('hangL', swung('L', -4.0 * cos(a), 8.0))
    ch.add('hangR', swung('R', 4.0 * cos(a), 6.0))


turn = gaitkit.turn('turn', 54, 0.8, {'L': 0.0, 'R': 0.5}, _turn_carriage, lift=0.04)

hurt_front = gaitkit.flinch('hurt_front', 22, 4, hips=(0.0, 0.004, -0.04), spine=(-4, 0, 0), chest=(-9, 0, 2), neck=(-5, 0, 0), head=(-12, 3, -4),
                            hangL=(0.02, 0.06, 0.0), hangR=(-0.02, 0.06, -0.04))
hurt_back = gaitkit.flinch('hurt_back', 24, 5, hips=(0.0, -0.01, 0.045), spine=(5, 0, 0), chest=(9, 0, -2), neck=(4, 0, 0), head=(10, -3, 3),
                           hangL=(-0.06, 0.05, 0.02), hangR=(0.0, 0.03, 0.05))  # (the left hand drawn in before the Tripo body's skirts as she bows)
hurt_left = gaitkit.flinch('hurt_left', 22, 4, hips=(-0.025, -0.008, 0.0), hips_rot=(0, -3, 3), chest=(2, -8, 7), neck=(0, -5, 4), head=(3, -10, 8),
                           hangL=(0.04, 0.05, 0.0), hangR=(-0.01, 0.02, 0.0))
hurt_right = gaitkit.flinch('hurt_right', 22, 5, hips=(0.025, -0.01, 0.0), hips_rot=(0, 3, -3), chest=(3, 8, -8), neck=(0, 5, -4), head=(-2, 12, -10),
                            hangL=(0.01, 0.02, 0.0), hangR=(-0.04, 0.05, 0.02))


def speak(sk, mod):
    """Her jaw to her words (a loop laid over whatever plays while she speaks): a croak, quick and uneven, the toothless mouth working."""
    c = Clip('speak', 60, loop=True, base=mod.base(sk))

    def mouth(f, ch):
        k = f / 60.0
        ch['jaw'] = (3.0 + 6.0 * max(0.0, sin(tau * k * 4.0)) + 3.0 * max(0.0, sin(tau * k * 7.0 + 0.9)), 0.0, 0.0)
        ch.add('head', (-1.5 * sin(tau * k * 2.0), 1.0 * sin(tau * k * 1.0), 0.0))
    c.layer(mouth)
    return c


def phase(sk, mod):
    """Her phase's change, laid over whatever plays: the rite begun ("a gleaming, grotesque-hafted knife in her right hand", "a queerly
    proportioned pale metal bowl ... in her left"): she straightens what she can, raises the bowl before her in the left hand and the
    knife beside it in the right, her face alight with inhuman exultation, grinning; held; and lowered."""
    b = mod.base(sk)
    c = Clip('phase', 96, base=b)
    hl, hr = np.array(b['hangL']), np.array(b['hangR'])
    rest = dict(hangL=hl, hangR=hr, spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0), wristL=b['wristL'], wristR=b['wristR'])
    raised = dict(rest, spine=(-4, 0, 0), chest=(-8, 0, 0), neck=(4, 0, 0), head=(-6, 0, 0), jaw=(8, 0, 0),
                  hangL=np.array([0.02, -0.08, 0.34]), hangR=np.array([-0.1, 0.0, 0.3]), wristR=(30.0, -70.0, 0.0))
    c.key(0, **rest)
    c.key(14, ease='smooth', **dict(rest, chest=(-3, 0, 0), hangL=hl + [0.0, 0.12, 0.1], hangR=hr + [-0.02, 0.12, 0.12], wristR=(20.0, -30.0, 0.0)))
    c.key(30, ease='out', **raised)  # the bowl and the knife up before her, her face lifted over them
    c.key(64, ease='smooth', **dict(raised, jaw=(5, 0, 0), head=(-8, 3, 0)))  # held
    c.key(80, ease='smooth', **dict(rest, hangL=hl + [0.0, 0.06, 0.06], hangR=hr + [0.0, 0.06, 0.04]))
    c.key(96, ease='smooth', **rest)
    return c


def summon(sk, mod):
    """The house's rats come of themselves out of the rat-holes (`summon`'s effect on its frame): she calls nothing. She turns her head
    to one side and then the other as they pour out, and grins, the jaw working."""
    m = GAME['moves']['summon']
    f, at = m['frames'], m['effect']['window'][0]
    c = Clip('summon', f, base=mod.base(sk))
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0), jaw=(0, 0, 0), chest=(0, 0, 0))
    c.key(at - 16, ease='smooth', head=(-4, 26, 4), neck=(0, 10, 0), chest=(0, 6, 0), jaw=(2, 0, 0))  # she hears them in the partitions
    c.key(at, ease='smooth', head=(-8, 24, 4), neck=(0, 10, 0), chest=(0, 6, 0), jaw=(10, 0, 0))  # and as they come, grins
    c.key(at + 18, ease='smooth', head=(-6, -22, -4), neck=(0, -8, 0), chest=(0, -5, 0), jaw=(8, 0, 0))
    c.key(at + 32, ease='smooth', head=(-4, -18, -3), neck=(0, -7, 0), chest=(0, -4, 0), jaw=(6, 0, 0))
    c.key(f, ease='smooth', head=(0, 0, 0), neck=(0, 0, 0), jaw=(0, 0, 0), chest=(0, 0, 0))
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    c.mark(cry=at - 4)
    return c


def clips(sk, mod):
    carried = [idle(sk, mod)] + [make(sk, mod) for make in (walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right)]
    import keziah_mason_arts as arts
    import keziah_mason_blows as blows
    import keziah_mason_fall as fall
    from biped_blow import reachable
    more = [fall.stagger(sk, mod).layer(reachable(mod, sk)), fall.death(sk, mod), summon(sk, mod)]
    more += [make(sk, mod) for make in (*blows.blows(), *arts.arts())]
    import keziah_mason_arrive
    return carried + more + [phase(sk, mod), speak(sk, mod), keziah_mason_arrive.arrive(sk, mod)]
