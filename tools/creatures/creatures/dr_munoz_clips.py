"""
Dr Muñoz's carried clips (docs/CREATURE_MODELS.md §8): "I could not even perceive that he breathed" ("Cool Air"), so his idle has no
breath: he stands composed and nearly still, the hands trembling finely at his sides, the head turning slowly to regard what is before
him; once in the loop the right hand rises to settle the pince-nez. He walks as a gentleman does, measured and upright, his arms
swinging little; he hurries rather than runs. In his second phase (2026-12-21) the pump has failed and a dead man stands by will: what
both phases play is made again in his second carriage (`staged`), his idle swaying and his knees giving, his hand drawn up to the wet
collar, his walk laboured. Two clips the game lays over whatever plays (render/models/modelPlayer.ts): `phase`, the pump failing
(dr_munoz_pump.py), and `speak`, his jaw to his two lines. Made for the
game's frame data (tools/creatures/export_data.mjs -> build/game.json); his feet are biped_gait.py's. His blows are in
dr_munoz_blows.py and _cold.py, his stagger and fall in _fall.py.
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np

import biped
import biped_gait as gaitkit
from keykit import Clip

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['dr_munoz']


def bump(f, at, rise, fall):
    """0 before `at`, up to 1 over `rise` frames, back to 0 over `fall`."""
    if f < at or f > at + rise + fall:
        return 0.0
    if f < at + rise:
        return sin(0.5 * pi * (f - at) / rise)
    return 0.5 + 0.5 * cos(pi * (f - at - rise) / fall)


def swung(s, forward, out=0.0):
    import dr_munoz as made
    return biped.swung(made, s, forward, out)


def tremor(f, ch, k=1.0):
    """A fine tremor of the hands, never still: two beats that do not keep time with each other (no breath under it)."""
    a, b = sin(tau * f / 7.5), sin(tau * f / 9.0 + 1.3)  # (each a whole number of beats in the idle's loop)
    ch.add('wristL', (1.4 * k * a, 0.0, 0.9 * k * b))
    ch.add('wristR', (1.2 * k * b, 0.0, 1.0 * k * a))
    ch['curlL'] = (float(ch.v('curlL', (22.0,))[0]) + 2.0 * k * b,)
    ch['curlR'] = (float(ch.v('curlR', (24.0,))[0]) + 2.0 * k * a,)


COLLAR = (-0.045, 1.305, 0.12)  # before the collar's front at his right, just under the beard (his body as made): the fingers rest on it


def _labour(f, ch):
    """His second phase's stand (a layer of the idle): held up by will, a slow sway over the feet that never quite settles, and twice in
    the loop the knees give a little and are caught (a whole number of sways in the loop)."""
    a = tau * f / 180.0
    give = bump(f, 96, 10, 26) + 0.7 * bump(f, 286, 8, 22)
    ch.add('hips', (0.006 * sin(a), -0.014 * give, 0.004 * sin(2 * a)))
    ch.add('hips_rot', (1.2 * give, 1.0 * sin(a + 0.4), -1.2 * sin(a)))
    ch.add('spine', (0.8 * give, 0.0, 0.8 * sin(a - 0.3)))
    ch.add('chest', (1.6 * give, 0.6 * sin(a + 0.9), 1.0 * sin(a - 0.6)))
    ch.add('neck', (2.0 * give, 0.0, 0.0))
    ch.add('head', (3.0 * give - 1.5 * bump(f, 112, 8, 20), 0.0, -0.8 * sin(a - 0.9)))  # (the head dropping, and lifted again after)


def idle(sk, mod):
    c = Clip('idle', 360, loop=True, base=mod.base(sk))
    # the head turned slowly to regard what is before it, and held: no bob, no sway
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0))
    c.key(70, ease='smooth', head=(1, 10, 1), neck=(0, 4, 0))
    c.key(120, ease='smooth', head=(1, 9, 1), neck=(0, 4, 0))
    c.key(170, ease='smooth', head=(-3, -2, 0), neck=(-1, -1, 0))
    c.key(250, ease='smooth', head=(0, -12, -1), neck=(0, -4, 0))
    c.key(300, ease='smooth', head=(0, -11, -1), neck=(0, -4, 0))
    c.key(360, ease='smooth', head=(0, 0, 0), neck=(0, 0, 0))
    hr = np.array(c.base['hangR'])
    if mod.STAGE[0] == 0:  # the right hand up to the pince-nez, settles it, and down again
        up = np.array([0.12, 0.17, 0.3])  # (the Tripo body's face stands forward of and higher over its shoulders than the clay's)
        c.key(0, hangR=hr, wristR=(0, 0, 0), curlR=(24,), thumbR=(10,))
        c.key(150, ease='smooth', hangR=hr, wristR=(0, 0, 0), curlR=(24,), thumbR=(10,))
        c.key(166, ease='smooth', hangR=up + [-0.02, -0.09, 0.08], wristR=(-30, 0, -22), curlR=(42,), thumbR=(24,))  # (up before the beard, not under it)
        c.key(176, ease='smooth', hangR=up, wristR=(-40, 0, -30), curlR=(50,), thumbR=(30,))
        c.key(190, ease='smooth', hangR=up + [0.0, 0.01, 0.0], wristR=(-38, 0, -30), curlR=(56,), thumbR=(36,))
        c.key(200, ease='smooth', hangR=up + [-0.03, -0.1, 0.1], wristR=(-24, 0, -16), curlR=(40,), thumbR=(20,))  # away from the face before it falls
        c.key(216, ease='smooth', hangR=hr, wristR=(0, 0, 0), curlR=(24,), thumbR=(10,))
        c.key(360, ease='smooth', hangR=hr, wristR=(0, 0, 0), curlR=(24,), thumbR=(10,))
        c.key(176, ease='smooth', head=(-3, -2, 0))
    else:  # his second: the right hand drawn up to the wet collar under his beard, the fingers to it, and let fall heavily
        from biped_blow import held
        from dr_munoz_hands import clasped
        cu, cr = c.base['curlR'], c.base['thumbR']
        free = mod.base(sk, hang=False)
        shoulder = np.asarray(free['handR'], float) - np.asarray(mod.HANG['R'], float)
        laid = clasped(mod, sk, dict(held(free), elbowR=(-0.5, -0.8, 0.1)), 'R', COLLAR, (0.25, 0.15, -1.0))
        at, wr = np.asarray(laid['handR'], float) - shoulder, np.asarray(laid['wristR'], float)
        c.key(0, hangR=hr, wristR=(0, 0, 0), curlR=cu, thumbR=cr)
        c.key(150, ease='smooth', hangR=hr, wristR=(0, 0, 0), curlR=cu, thumbR=cr)
        c.key(168, ease='smooth', hangR=at + [-0.04, -0.1, 0.06], wristR=wr * 0.5, curlR=(30,), thumbR=(16,))
        c.key(182, ease='smooth', hangR=at, wristR=wr, curlR=(14,), thumbR=(16,))
        c.key(202, ease='smooth', hangR=at + [0.0, -0.006, 0.0], wristR=wr, curlR=(20,), thumbR=(20,))
        c.key(214, ease='smooth', hangR=at + [-0.03, -0.12, 0.12], wristR=(-34, 0, -10), curlR=(26,), thumbR=(14,))  # held out a moment, looked at
        c.key(228, ease='smooth', hangR=at + [-0.03, -0.13, 0.13], wristR=(-38, 0, -8), curlR=(28,), thumbR=(14,))
        c.key(242, ease='in', hangR=hr, wristR=(0, 0, 0), curlR=cu, thumbR=cr)
        c.key(250, ease='smooth', hangR=hr + [0.0, 0.01, 0.0], wristR=(4, 0, 0), curlR=cu, thumbR=cr)
        c.key(260, ease='smooth', hangR=hr, wristR=(0, 0, 0), curlR=cu, thumbR=cr)
        c.key(360, ease='smooth', hangR=hr, wristR=(0, 0, 0), curlR=cu, thumbR=cr)
        c.key(184, ease='smooth', head=(5, 4, 3))
        c.key(214, ease='smooth', head=(9, 6, 2))  # (his eyes down to the hand)
        c.layer(_labour)
    c.layer(lambda f, ch: tremor(f, ch, 1.0 if mod.STAGE[0] == 0 else 1.7))
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, 360)
    return c


def _walk_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.012 * sin(a - 0.5), -0.062 + 0.012 * cos(2 * (a - 0.3 * tau)), 0.0))  # measured, upright (the knees a little given: the leading heel
    # reaches the ground; 1.6 cm lower for the Tripo body's shorter legs)
    ch.add('hips_rot', (0.0, -5.0 * cos(a), 2.0 * sin(a - 0.5)))
    ch.add('spine', (0.0, 2.5 * cos(a), -1.0 * sin(a - 0.5)))
    ch.add('chest', (0.5 * cos(2 * a), 3.5 * cos(a), -1.0 * sin(a - 0.5)))
    ch.add('head', (0.0, -2.0 * cos(a), 0.8 * sin(a - 0.5)))  # his regard held steady ahead
    ch.add('hangL', swung('L', -16.0 * cos(a), 3.0))
    ch.add('hangR', swung('R', 16.0 * cos(a), 3.0))
    ch.add('wristR', (6.0 * sin(a + 0.6), 0, 0))


walk = gaitkit.gait('walk', 64, 1.24, {'L': gaitkit.Foot(0.0, 0.63, lift=0.06, strike=13, push=24, flat=0.14, rise=0.64, yaw=-7),
                                       'R': gaitkit.Foot(0.5, 0.63, lift=0.06, strike=13, push=24, flat=0.14, rise=0.64, yaw=-8)},
                    _walk_carriage)


def _labour_carriage(u, ch, swing):
    """His walk in his second phase: laboured, each step come down on heavily and the right leg weaker, dragged a little through, the
    hips dipping deeper over it, the bowed trunk rolling over each step and the hung head nodding; the arms swinging little and late."""
    a = tau * u
    ch.add('hips', (0.016 * sin(a - 0.5), -0.05 + 0.016 * cos(2 * (a - 0.3 * tau)) - 0.01 * max(0.0, cos(a - 0.65 * tau)), 0.0))
    ch.add('hips_rot', (0.0, -4.0 * cos(a), 3.5 * sin(a - 0.5)))
    ch.add('spine', (1.0 * cos(2 * (a - 0.3 * tau)), 2.5 * cos(a), -1.8 * sin(a - 0.5)))
    ch.add('chest', (1.6 * cos(2 * (a - 0.33 * tau)), 3.0 * cos(a), -1.6 * sin(a - 0.5)))
    ch.add('neck', (1.0 * cos(2 * (a - 0.36 * tau)), 0.0, 0.0))
    ch.add('head', (-1.5 * cos(2 * (a - 0.4 * tau)), -2.0 * cos(a), 1.2 * sin(a - 0.5)))
    ch.add('hangL', swung('L', -9.0 * cos(a - 0.4), 3.0))
    ch.add('hangR', swung('R', 6.0 * cos(a - 0.4), 4.0))


labour_walk = gaitkit.gait('walk', 72, 0.98, {'L': gaitkit.Foot(0.0, 0.62, lift=0.05, strike=13, push=24, flat=0.15, rise=0.62, yaw=-7),
                                              'R': gaitkit.Foot(0.5, 0.64, lift=0.028, strike=14, push=26, flat=0.17, rise=0.6, yaw=-9)},
                          _labour_carriage)


def _run_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.01 * sin(a - 0.4), -0.098 + 0.028 * cos(2 * (a - 0.27 * tau)), 0.02))  # (3 cm lower for the Tripo body's shorter legs)
    ch.add('hips_rot', (5.0, -6.0 * cos(a), 2.0 * sin(a - 0.4)))
    ch.add('spine', (3.0, 3.0 * cos(a), -1.0 * sin(a - 0.4)))
    ch.add('chest', (4.0 + 1.5 * cos(2 * a), 5.0 * cos(a), -1.5 * sin(a - 0.4)))  # a hurry, not a sprint: the trunk kept nearly upright
    ch.add('head', (-3.0, -3.0 * cos(a), 1.0 * sin(a - 1.0)))
    ch.add('hangL', swung('L', 4.0 - 16.0 * cos(a), 12.0) + [0.0, 0.06, 0.0])
    ch.add('hangR', swung('R', 10.0 + 28.0 * cos(a), 6.0) + [0.0, 0.07, 0.0])
    ch['curlL'], ch['curlR'] = (40.0,), (44.0,)


run = gaitkit.gait('run', 44, 1.95, {'L': gaitkit.Foot(0.0, 0.46, lift=0.11, strike=10, push=28, flat=0.12, rise=0.56, yaw=-6),
                                     'R': gaitkit.Foot(0.5, 0.46, lift=0.11, strike=10, push=28, flat=0.12, rise=0.56, yaw=-7)},
                   _run_carriage)


def _turn_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.008 * sin(a), -0.006 + 0.006 * cos(2 * a), 0.0))
    ch.add('chest', (0.0, 5.0, 0.0))
    ch.add('neck', (0.0, 6.0, 0.0))
    ch.add('head', (0.0, 10.0, 0.0))  # his regard goes first where he turns
    ch.add('hangL', swung('L', -5.0 * cos(a), 6.0))
    ch.add('hangR', swung('R', 5.0 * cos(a), 2.0))


turn = gaitkit.turn('turn', 48, 0.8, {'L': 0.0, 'R': 0.5}, _turn_carriage, lift=0.045)

hurt_front = gaitkit.flinch('hurt_front', 22, 4, hips=(0.0, 0.004, -0.035), spine=(-4, 0, 0), chest=(-8, 0, 2), neck=(-5, 0, 0), head=(-12, 3, -4),
                            hangL=(0.02, 0.07, -0.03), hangR=(-0.02, 0.06, -0.05))
hurt_back = gaitkit.flinch('hurt_back', 24, 5, hips=(0.0, -0.01, 0.045), spine=(5, 0, 0), chest=(9, 0, -2), neck=(4, 0, 0), head=(10, -3, 3),
                           hangL=(0.0, 0.03, 0.06), hangR=(0.0, 0.03, 0.06))
hurt_left = gaitkit.flinch('hurt_left', 22, 4, hips=(-0.025, -0.008, 0.0), hips_rot=(0, -3, 3), chest=(2, -8, 7), neck=(0, -5, 4), head=(3, -10, 8),
                           hangL=(0.05, 0.05, 0.0), hangR=(-0.01, 0.02, 0.0))
hurt_right = gaitkit.flinch('hurt_right', 22, 5, hips=(0.025, -0.01, 0.0), hips_rot=(0, 3, -3), chest=(3, 8, -8), neck=(0, 5, -4), head=(-2, 12, -10),
                            hangL=(0.01, 0.02, 0.0), hangR=(-0.05, 0.06, 0.02))


def speak(sk, mod):
    """His jaw to his words (a loop laid over whatever plays while he speaks): short, precise, never wide."""
    c = Clip('speak', 48, loop=True, base=mod.base(sk))

    def mouth(f, ch):
        k = f / 48.0
        ch['jaw'] = (5.0 + 4.5 * max(0.0, sin(tau * k * 4.0)) + 2.5 * max(0.0, sin(tau * k * 7.0 + 1.1)), 0.0, 0.0)
        ch.add('head', (1.2 * sin(tau * k * 2.0), 0.0, 0.0))
    c.layer(mouth)
    return c


def staged(make, k, named=False):
    """A clip maker for his phase `k` (his module's STAGE: the carriage, the hands, the flesh), the clip told its phase on every frame as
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
    """His clips: what both his phases play made for each (`<clip>@1`: the dead man held up by will); what only one of them plays made
    for it (his module's STAGES); and the change between them (dr_munoz_pump.phase)."""
    import dr_munoz_arrive as come
    import dr_munoz_blows as blows
    import dr_munoz_cold as cold
    import dr_munoz_fall as fall
    import dr_munoz_pump as pump
    from biped_blow import reachable

    def stagger(sk, mod):
        return fall.stagger(sk, mod).layer(reachable(mod, sk))
    stagger.__name__ = 'stagger'
    both = (idle, run, turn, hurt_front, hurt_back, hurt_left, hurt_right, stagger, *blows.blows(), cold.munoz_ammonia)
    out = [staged(make, 0)(sk, mod) for make in (*both, walk, pump.phase, speak, come.arrive)]
    out += [staged(make, 1, True)(sk, mod) for make in (*both, labour_walk)]
    out += [staged(make, 1)(sk, mod) for make in (fall.death, cold.munoz_thaw)]
    return out
