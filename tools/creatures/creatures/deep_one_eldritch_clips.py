"""
The eldritch Deep One's clips (docs/creature_models/deep_one.md, "Its eldritch form"). The tale gives their motion: "They hopped irregularly, sometimes on two
legs and sometimes on four"; "flopping, hopping"; "alien-rhythmed footfalls"; their gills are "palpitating", their eyes "never closed". The lean ones go on two;
this one squats on all four as a toad does, its throat pulsing, and goes by a toad's hops: the haunches throw it, the paws take it, and the haunches come
down after, never quite together. Its blows are deep_one_eldritch_blows.py and deep_one_eldritch_cries.py, its stagger and its fall deep_one_eldritch_fall.py.
"""

from __future__ import annotations

import json
import os
from math import pi, sin, tau

import numpy as np

import biped_gait as gaitkit
from keykit import Clip
from motion import wander

from deep_one_eldritch_poses import FLARE, OUT, SIDE, drooped, paw, turned_paw

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['deep_one_eldritch']
FEET = ('heelL', 'ballL', 'heelR', 'ballR')
IDLE = 300


def palpitate(n, beats, depth=8.0, least=3.0, pouch=11.0, quick=3):
    """A loop's layer: the gills' frills opening and closing, a little out of time, and the throat's pouch fluttering as a toad's does."""
    def layer(f, ch):
        u = (f % n) / n
        for s, seed in (('L', 1.3), ('R', 2.9)):
            ch.add('gill' + s, (0.0, FLARE[s] * (least + depth * max(0.0, wander(u, beats, seed=seed)) ** 0.8), 0.0))
        ch.add('throat', (pouch * (0.5 + 0.5 * wander(u, beats * quick, seed=0.6)), 0.0, 0.0))
    return layer


def idle(sk, mod):
    """It sits and breathes, heavily; its weight goes over from side to side, the unlidded eyes are carried round, and once it lifts a paw and sets it down."""
    n = IDLE
    b = mod.base(sk)
    c = Clip('idle', n, loop=True, base=b)
    at = {k: np.asarray(b[k], float) for k in ('hips', 'hips_rot', 'spine', 'chest', 'neck', 'head')}

    def look(frame, side, hips=(0, 0, 0), roll=0.0, nod=0.0, ease='smooth'):
        c.key(frame, ease=ease, hips=at['hips'] + hips, hips_rot=at['hips_rot'] + [0, side * 0.25, roll], spine=at['spine'] + [0, side * 0.2, roll * 0.5],
              chest=at['chest'] + [0, side * 0.35, -roll * 0.4], neck=at['neck'] + [nod * 0.4, side * 0.5, -roll * 0.5], head=at['head'] + [nod, side, -roll * 0.9 + side * 0.15])
    look(0, 0.0)
    look(58, 11.0, (0.030, -0.012, 0.004), 2.4, 2.0)
    look(96, 14.0, (0.034, -0.014, 0.004), 2.8, -1.0)
    look(148, 5.0, (0.045, -0.006, 0.0), 3.6, 3.0)  # over onto its left paw: the right is lifted
    look(196, -9.0, (-0.020, -0.012, 0.006), -1.8, 0.0)
    look(238, -15.0, (-0.034, -0.016, 0.004), -2.8, -3.0)
    look(n, 0.0)

    def breath(f, ch):
        draw = max(0.0, wander(f / n, 5, seed=2.2)) ** 1.3
        late = max(0.0, wander((f - 8) / n, 5, seed=2.2)) ** 1.3
        ch.add('hips', (0.0, 0.016 * draw, -0.006 * draw))
        ch.add('hips_rot', (-1.6 * draw, 0.0, 0.0))
        ch.add('chest', (-3.2 * draw, 0.0, 0.0))
        ch.add('head', (3.4 * late, 0.0, 0.0))
        ch.add('jaw', (3.5 * late, 0.0, 0.0))
        for s, x in (('L', 1.0), ('R', -1.0)):
            ch.add('clav' + s, (0.0, 0.0, 3.0 * x * draw))
            ch.add('elbow' + s, (0.12 * x * draw, 0.0, 0.0))

    def lifted(f, ch):  # the right paw drawn up off the ground, held with the claws hanging, and set down a little early on its heel
        s = (f - 118) / 64
        if 0.0 < s < 1.0:
            up = sin(pi * s ** 0.85) ** 1.4
            ch.add('handR', (0.05 * up, 0.26 * up, 0.05 * up))
            ch['faceR'] = drooped(ch.v('faceR'), ch.v('handR')[1], 0.9 * up)
            ch.add('curlR', (12.0 * up,))
            ch.add('thumbR', (10.0 * up,))
    c.layer(breath).layer(lifted).layer(palpitate(n, 14))
    for a in FEET:
        c.plant(a, 0, n)
    return c


WIDE, NARROW = np.array([0.15, 0.0, -0.12]), np.array([-0.10, 0.0, 0.10])  # hopping, the haunches come down outside the paws and behind them


def _hop(name, frames, stride, feet, paws, lift, keys, droop=0.8):
    """A cycle of a toad's hop: `feet` {side: Foot} the haunches', `paws` {side: (phase, duty)}, and the trunk keyed by `keys` [(u, {channel: offset from
    the squat})], the head held against it and carried late."""
    def make(sk, mod):
        b = mod.base(sk, mod)

        def carriage(u, ch, swing):
            for s, (phase, duty) in paws.items():
                ch['hand' + s], air = paw(np.asarray(b['hand' + s], float) + NARROW * SIDE[s], u, phase, duty, stride, lift)
                if air >= 0.0:
                    hang = sin(pi * min(1.0, air * 1.25)) if air < 0.8 else 0.0
                    ch['face' + s] = drooped(b['face' + s], ch.v('hand' + s)[1], droop * hang)
                    ch.add('curl' + s, (-8.0 * hang,))
                if swing[s] >= 0.0:  # the haunch gathered as it comes through, the knee thrown out and up
                    ch.add('knee' + s, (0.1 if s == 'L' else -0.1, 0.25 * sin(pi * swing[s]), 0.0))
        c = gaitkit.gait(name, frames, stride, feet, carriage)(sk, mod)
        for u, offsets in keys:
            c.key(round(u * frames), **{k: np.asarray(b.get(k, 0.0), float) + np.asarray(v, float) for k, v in offsets.items()})

        def apart(f, ch):
            for s in 'LR':
                ch.add('foot' + s, WIDE * SIDE[s])
                ch['elbow' + s] = np.array(OUT) * SIDE[s]  # (turned out, clear of the shins that come up behind them)
        return c.layer(apart).layer(palpitate(frames, 1, depth=12.0, least=4.0, quick=2))
    return make


def _trunk(up, ahead, pitch, bow=0.0, nod=0.0, jaw=0.0, roll=0.0, yaw=0.0):
    """The trunk at a moment of the hop: how far up and ahead of its squat the haunches are, how far it is pitched, and the head held against that."""
    return dict(hips=(0.0, up, ahead), hips_rot=(pitch, yaw, roll), spine=(bow, 0.0, 0.0), chest=(bow * 1.2, 0.0, -roll * 0.6),
                neck=(-pitch * 0.35 - bow * 0.5, -yaw * 0.6, 0.0), head=(-pitch * 0.55 - bow * 0.8 + nod, -yaw * 0.6, -roll), jaw=(jaw, 0.0, 0.0))


walk = _hop('walk', 64, 0.95, {'L': gaitkit.Foot(0.0, 0.52, lift=0.13, strike=4, push=34, flat=0.1, rise=0.62, yaw=-14),
                              'R': gaitkit.Foot(0.08, 0.52, lift=0.16, strike=4, push=34, flat=0.1, rise=0.62, yaw=-14)}, {'L': (0.55, 0.42), 'R': (0.48, 0.42)}, 0.24, [
    (0.02, _trunk(0.00, -0.03, 4.0, 2.0, 2.0, 2.0, -1.5, 1.5)),
    (0.17, _trunk(-0.055, -0.07, -5.0, 3.0, 3.0, 5.0, 1.0, 0.0)),  # the haunches have come down: the weight taken in them
    (0.36, _trunk(0.02, 0.02, -12.0, -2.0, 0.0, 0.0, 2.0, -2.0)),  # thrown up off them, the paws leaving the ground
    (0.52, _trunk(0.12, 0.10, -3.0, -4.0, -3.0, 2.0, 0.0, -1.0)),
    (0.66, _trunk(0.10, 0.07, 13.0, 4.0, 4.0, 6.0, -2.0, 0.0)),  # the paws take it, the rump goes over
    (0.84, _trunk(0.07, 0.00, 14.0, 4.0, -1.0, 0.0, -2.0, 2.0)),
])

run = _hop('run', 44, 1.85, {'L': gaitkit.Foot(0.0, 0.36, lift=0.20, strike=4, push=40, flat=0.1, rise=0.55, yaw=-14),
                            'R': gaitkit.Foot(0.07, 0.36, lift=0.24, strike=4, push=40, flat=0.1, rise=0.55, yaw=-14)}, {'L': (0.58, 0.28), 'R': (0.52, 0.28)}, 0.36, [
    (0.02, _trunk(0.03, -0.06, 8.0, 4.0, 2.0, 4.0, -2.0, 2.0)),
    (0.14, _trunk(-0.05, -0.05, -4.0, 5.0, 4.0, 8.0, 1.0, 0.0)),
    (0.30, _trunk(0.10, 0.08, -14.0, -5.0, -2.0, 2.0, 2.0, -2.0)),  # off the haunches
    (0.46, _trunk(0.24, 0.12, -2.0, -8.0, -5.0, 4.0, 1.0, -2.0)),  # through the air, stretched out
    (0.62, _trunk(0.16, 0.08, 16.0, 2.0, 2.0, 9.0, -1.0, 0.0)),  # down on the paws
    (0.78, _trunk(0.14, 0.02, 22.0, 8.0, 0.0, 3.0, -2.0, 2.0)),  # the rump over, the haunches drawn under
], droop=0.6)


def turn(sk, mod):
    """Round on the spot, a paw and the haunch across from it at a time, the head going before."""
    frames, angle = 60, 0.75
    steps = {'L': (0.55, 0.62), 'R': (0.05, 0.62)}

    def carriage(u, ch, swing):
        a = tau * u
        ch.add('hips', (0.022 * sin(a), 0.012 * sin(2 * a), 0.0))
        ch.add('hips_rot', (0.0, 0.0, 2.6 * sin(a)))
        ch.add('chest', (1.5 * sin(2 * a), 5.0, -2.4 * sin(a)))
        ch.add('neck', (0.0, 6.0, 0.0))
        ch.add('head', (2.0 * sin(2 * a - 0.6), 10.0, -2.0 * sin(a - 0.5)))
        for s, (phase, duty) in steps.items():
            ch['hand' + s], air = turned_paw(np.asarray(b['hand' + s], float), u, phase, duty, angle, 0.19)
            if air >= 0.0:
                ch['face' + s] = drooped(b['face' + s], ch.v('hand' + s)[1], 0.7 * sin(pi * air))
                ch.add('curl' + s, (-6.0 * sin(pi * air),))
    b = mod.base(sk, mod)
    return gaitkit.turn('turn', frames, angle, {'L': 0.30, 'R': 0.80}, carriage, lift=0.09)(sk, mod).layer(palpitate(frames, 2, quick=2))


hurt_front = gaitkit.flinch('hurt_front', 28, 6, hips=(0.0, 0.02, -0.06), hips_rot=(-9, 2, 0), spine=(-3, 0, 0), chest=(-8, 3, 3), neck=(-3, 0, 0), head=(-12, 6, -5), jaw=(16, 0, 0),
                            gillL=(0, -18, 0), gillR=(0, 18, 0), throat=(9, 0, 0), handR=(-0.05, 0.20, -0.04), curlR=(6,), handL=(0.0, 0.02, -0.02))
hurt_back = gaitkit.flinch('hurt_back', 30, 7, hips=(0.0, -0.03, 0.05), hips_rot=(6, 0, -2), spine=(3, 0, 0), chest=(6, 0, 3), neck=(4, 0, 0), head=(12, -4, 3), jaw=(9, 0, 0),
                           gillL=(0, -15, 0), gillR=(0, 15, 0), throat=(5, 0, 0), elbowL=(0.2, 0.2, 0.0), elbowR=(-0.2, 0.2, 0.0))
hurt_left = gaitkit.flinch('hurt_left', 28, 6, hips=(-0.05, -0.02, 0.0), hips_rot=(0, -4, 5), chest=(2, -7, 7), neck=(0, -5, 4), head=(2, -11, 8), jaw=(10, 0, 0),
                           gillL=(0, -20, 0), gillR=(0, 6, 0), handL=(-0.02, 0.18, -0.03), curlL=(6,))
hurt_right = gaitkit.flinch('hurt_right', 28, 6, hips=(0.05, -0.02, 0.0), hips_rot=(0, 4, -5), chest=(2, 7, -7), neck=(0, 5, -4), head=(2, 11, -8), jaw=(10, 0, 0),
                            gillR=(0, 20, 0), gillL=(0, -6, 0), handR=(0.02, 0.18, -0.03), curlR=(6,))


def clips(sk, mod):
    import deep_one_eldritch_blows as blows
    import deep_one_eldritch_cries as cries
    import deep_one_eldritch_fall as fall
    from biped_blow import reachable
    near = reachable(mod, sk)
    return [make(sk, mod).layer(near) for make in (idle, walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right, *fall.made(), *blows.made(), *cries.made())]
