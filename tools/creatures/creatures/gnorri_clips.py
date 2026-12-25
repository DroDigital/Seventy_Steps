"""
The gnorri's clips (docs/creature_models/gnorri.md, Phase 16b): how it stands, goes, turns, flinches and slips aside here; its blows are
gnorri_blows.py's and gnorri_chain.py's, what it spews and throws gnorri_throws.py's, its reeling and its death gnorri_fall.py's.

"The bearded and finny Gnorri build their singular labyrinths" in a twilight sea; this one has come ashore. On land it is heavy: it stands
rolling its weight from foot to foot as a swell would roll it, its barrel heaving at the air, the sail lifting and settling from the brow
back, the fans of its forearms working like gills, and now and then its hands come up and turn between them a block that is not there. It
walks as a sea-thing walks, the whole trunk carried over the foot that bears it, the long arms swinging late; it runs in the same roll,
laid forward, its sail flat; it turns in two heavy steps; and it slips a blow as a fish does, low, every fin spread. What trails (the
locks, the sail, the fans) is swung by gnorri_dress.py, the last layer of every clip.
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np

from biped_gait import Foot, flinch, gait, turn
from gnorri_dress import Dress
from gnorri_poses import alive, body, bump, hold, reach, rest
from gnorri_rig import SIGN
from gnorri_steps import off_ground
from keykit import Clip
from motion import wander
from rig import qrot, quat

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['gnorri']
MOVES = GAME['moves']
ARMS = tuple(k + s for k in ('hang', 'elbow', 'roll', 'wrist', 'curl', 'thumb', 'pair', 'spread', 'fin', 'clav') for s in 'LR')
TRUNK = ('hips', 'hips_rot', 'spine', 'chest', 'neck', 'head', 'jaw')


def swing(ch, b, s, angle, bend=0.0, out=0.0, drag=0.0):
    """The `s` arm swung `angle` degrees ahead from where it hangs, drawn up by `bend` of its length, `out` metres wider, its hand left
    `drag` degrees behind."""
    m = SIGN[s]
    hang = qrot(quat((1.0, 0.0, 0.0), -angle), np.asarray(b['hang' + s])) * (1.0 - bend)
    ch['hang' + s] = hang + [out * m, 0.0, 0.0]
    ch.add('wrist' + s, (0.35 * abs(drag), -drag, 0.0))
    ch.add('clav' + s, (0.0, -0.28 * angle * m, 0.0))


def idle(sk, mod, n=360):
    """Its weight rolled over the right foot, then the left, the head going round to look where it goes; its hands lift, take a block's two
    sides, turn it a little one way and the other, and let it down."""
    b = mod.base(sk)
    c = Clip('idle', n, loop=True, base=b)
    r = rest(b)
    onR = body(r, (-0.034, -0.016, -0.012), 0.0, 3.0, 0.0, -13.0, 2.0, hips_rot=(0.0, 3.0, -2.6), spine=(0.0, 0.0, 2.2), chest=(0.0, -1.0, 2.0))
    onL = body(r, (0.034, -0.012, 0.004), 0.0, -3.0, 0.0, 15.0, -2.0, hips_rot=(0.0, -3.0, 2.6), spine=(0.0, 0.0, -2.2), chest=(0.0, 1.0, -2.0))
    even = body(r, (0.004, -0.022, 0.012), 3.0, 0.0, 0.0, 0.0, 9.0)
    for f, keys in ((0, onR), (58, dict(onR, head=(3.0, -13.0, -3.0), hips=(-0.037, -0.022, -0.01))), (128, onL), (188, even),
                    (238, dict(even, hips=(-0.012, -0.026, 0.016), head=(9.0, 0.0, 6.0))), (300,
                                                                                            dict(onL, neck=(-1.0, 3.0, 0.0), head=(-2.0, 7.0, 0.0)))):
        c.key(f, **hold(keys, TRUNK))
    grip = {'curlL': (20.0,), 'curlR': (20.0,), 'thumbL': (-8.0,), 'thumbR': (-8.0,), 'finL': (0.7,), 'finR': (0.7,)}

    def block(left, right, tilt=0.0):
        keys = dict(even, **grip)
        for s, place in (('L', left), ('R', right)):
            m = SIGN[s]
            keys = reach(mod, sk, keys, s, 'palm' + s, place, palm=(-m, 0.12 + tilt * m, 0.06), fingers=(0.05 * m, -0.35, 1.0))
        return keys

    level = block((0.25, 0.77, 0.63), (-0.25, 0.75, 0.61))
    for f, keys in ((0, r), (118, r), (150, dict(r, hangL=r['hangL'] + [0.02, 0.10, 0.10], hangR=r['hangR'] + [-0.02, 0.07, 0.07], curlL=(4.0,),
                                                 curlR=(5.0,))),
                    (184, level), (208, block((0.19, 0.84, 0.74), (-0.28, 0.73, 0.50), 0.10)),
                    (236, block((0.28, 0.72, 0.51), (-0.19, 0.85, 0.75), -0.10)),
                    (258, level), (280, dict(block((0.27, 0.52, 0.62), (-0.27, 0.51, 0.61)), curlL=(10.0,), curlR=(10.0,))), (314, r)):
        c.key(f, ease='smooth', **hold(keys, ARMS))

    def lean(f, ch):
        u = f / n
        for i, s in enumerate('LR'):  # the arms hang from a trunk that rolls, and come after it
            late = wander(u - 0.045, 1, 0.6)
            ch.add('hang' + s, (0.016 * late, 0.0, 0.02 * wander(u, 2, 1.1 + 1.7 * i)))
            ch.add('wrist' + s, (3.0 * wander(u, 3, 0.8 * i), 3.0 * wander(u - 0.03, 2, 1.1 + 1.7 * i), 0.0))
            ch.add('toe' + s, (3.0 * max(0.0, wander(u, 2, 2.0 * i)),))
        ch.add('sail', [-0.16 * bump((f - 176 - 6 * k) / 96.0) for k in range(4)])
    c.layer(lean)
    c.layer(alive(n, loop=True, breaths=3, seed=0.4, sail=0.20, fan=0.20))
    c.layer(Dress(mod, sk, c))
    c.plant('footL', 0, n)
    c.plant('footR', 0, n)
    return c


def walk(sk, mod):
    """The trunk carried whole over the foot that bears it and let down onto the next, the arms swinging late, the sail jolted."""
    n, stride = 60, 1.18
    b = mod.base(sk)

    def carriage(u, ch, sw):
        over = cos(tau * (u - 0.31))  # +1 over the left foot
        fall = cos(4 * pi * (u - 0.075))  # +1 as each foot takes the weight
        lead = cos(tau * u)  # +1 with the left foot ahead
        ch['hips'] = np.array([0.046 * over, -0.034 - 0.017 * fall, 0.012 * sin(4 * pi * u)])
        ch['hips_rot'] = np.array([3.0 + 1.6 * fall, -7.5 * lead, 3.4 * cos(tau * (u - 0.27))])
        ch['spine'] = np.array([1.5 - 1.0 * fall, 5.0 * lead, -4.6 * over])
        ch['chest'] = np.array([1.0 + 2.2 * cos(4 * pi * (u - 0.12)), 8.5 * cos(tau * (u - 0.03)), -4.4 * cos(tau * (u - 0.34))])
        ch['neck'] = np.array([-2.0 - 1.4 * cos(4 * pi * (u - 0.15)), -3.0 * lead, 2.6 * over])
        ch['head'] = np.array([-1.0 - 2.4 * cos(4 * pi * (u - 0.19)), -3.5 * cos(tau * (u - 0.05)), 3.4 * cos(tau * (u - 0.36))])
        ch['jaw'] = np.array([2.0 + 1.6 * cos(4 * pi * (u - 0.2)), 0.0, 0.0])
        for s, m, at in (('L', 1.0, 0.5), ('R', -1.0, 0.0)):  # each arm with the other side's foot, and after it
            a = tau * (u - at - 0.07)
            swing(ch, b, s, 2.0 + 17.0 * cos(a), 0.02 + 0.035 * max(0.0, cos(a)), 0.02 * m * over, 9.0 * sin(a - 0.5))
            ch.add('clav' + s, (0.0, 0.0, 2.5 * m * cos(4 * pi * (u - 0.13))))
            ch['curl' + s] = np.array([15.0 + 6.0 * sin(a - 1.0)])
            ch['fin' + s] = np.array([0.42 - 0.18 * cos(a - 0.6)])
        ch['sail'] = np.array([0.36 + 0.13 * cos(4 * pi * (u - 0.10 - 0.035 * k)) for k in range(4)])
        ch['morph_breath'] = np.array([0.35 + 0.35 * sin(tau * u + 0.8)])
    c = gait('walk', n, stride, {'L': Foot(0.0, 0.62, lift=0.085, strike=13, push=30), 'R': Foot(0.5, 0.62, lift=0.085, strike=13, push=30)},
             carriage)(sk, mod)
    c.layer(alive(n, loop=True, depth=0.35, breaths=1, seed=1.2, fan=0.10))
    c.layer(Dress(mod, sk, c))
    return c


def run(sk, mod):
    """The same roll laid forward and driven: the body thrown from foot to foot, the sail flat, the arms flung wide and late."""
    n, stride = 36, 2.06
    b = mod.base(sk)

    def carriage(u, ch, sw):
        over = cos(tau * (u - 0.21))
        fall = cos(4 * pi * (u - 0.19))  # +1 at the bottom of each stance
        lead = cos(tau * u)
        ch['hips'] = np.array([0.034 * over, -0.052 - 0.030 * fall, 0.03 + 0.014 * sin(4 * pi * u)])
        ch['hips_rot'] = np.array([10.0 + 2.6 * fall, -11.0 * lead, 4.0 * cos(tau * (u - 0.17))])
        ch['spine'] = np.array([5.0 - 2.0 * fall, 8.0 * lead, -5.0 * over])
        ch['chest'] = np.array([3.0 + 3.4 * cos(4 * pi * (u - 0.24)), 13.0 * cos(tau * (u - 0.035)), -5.5 * cos(tau * (u - 0.25))])
        ch['neck'] = np.array([-8.0 - 2.4 * cos(4 * pi * (u - 0.27)), -5.0 * lead, 3.5 * over])
        ch['head'] = np.array([-7.0 - 3.2 * cos(4 * pi * (u - 0.31)), -5.0 * cos(tau * (u - 0.05)), 4.0 * cos(tau * (u - 0.29))])
        ch['jaw'] = np.array([7.0 + 3.0 * cos(4 * pi * (u - 0.3)), 0.0, 0.0])
        for s, m, at in (('L', 1.0, 0.5), ('R', -1.0, 0.0)):
            a = tau * (u - at - 0.075)
            swing(ch, b, s, 5.0 + 37.0 * cos(a), 0.10 + 0.10 * cos(a), 0.05 + 0.03 * m * over, 13.0 * sin(a - 0.5))
            ch.add('clav' + s, (0.0, 0.0, 3.5 * m * cos(4 * pi * (u - 0.24))))
            ch['curl' + s] = np.array([24.0 + 9.0 * sin(a - 1.0)])
            ch['fin' + s] = np.array([0.30 - 0.20 * cos(a - 0.7)])
        ch['sail'] = np.array([0.80 + 0.12 * cos(4 * pi * (u - 0.20 - 0.05 * k)) for k in range(4)])
        ch['morph_breath'] = np.array([0.4 + 0.4 * sin(tau * u + 0.5)])
    c = gait('run', n, stride, {'L': Foot(0.0, 0.42, lift=0.12, strike=7, push=42, rise=0.52),
                                'R': Foot(0.5, 0.42, lift=0.12, strike=7, push=42, rise=0.52)},
             carriage)(sk, mod)
    c.layer(alive(n, loop=True, depth=0.3, breaths=1, seed=2.1, fan=0.10))
    c.layer(Dress(mod, sk, c))
    return c


def about(sk, mod):
    """Round to its left in two heavy steps, the head first, the trunk after it, the arms last."""
    n = 48
    b = mod.base(sk)

    def carriage(u, ch, sw):
        over = cos(tau * (u - 0.31))
        fall = cos(4 * pi * (u - 0.06))
        go = sin(4 * pi * (u - 0.16))
        ch['hips'] = np.array([0.05 * over, -0.034 - 0.018 * fall, 0.0])
        ch['hips_rot'] = np.array([3.0 + 1.5 * fall, 5.0 + 5.0 * go, 4.2 * cos(tau * (u - 0.27))])
        ch['spine'] = np.array([1.5, 4.0, -5.0 * over])
        ch['chest'] = np.array([2.0 + 2.0 * cos(4 * pi * (u - 0.11)), 6.0 + 3.5 * go, -4.5 * cos(tau * (u - 0.34))])
        ch['neck'] = np.array([-2.0, 8.0 + 2.5 * go, 2.5 * over])
        ch['head'] = np.array([-1.0 - 2.0 * cos(4 * pi * (u - 0.17)), 11.0 + 4.0 * go, 3.0 * cos(tau * (u - 0.36))])
        for s, m, k in (('L', 1.0, 0.0), ('R', -1.0, 0.9)):
            late = sin(4 * pi * (u - 0.27) - 0.4 * k)
            back = quat((0.0, 1.0, 0.0), -9.0 - 8.0 * late)
            ch['hang' + s] = qrot(back, b['hang' + s]) + [0.02 * over, 0.012 * fall, 0.0]
            ch.add('wrist' + s, (5.0 * m * late, 4.0 * sin(4 * pi * (u - 0.33)), 0.0))
            ch['curl' + s] = np.array([15.0 + 5.0 * late])
            ch['fin' + s] = np.array([0.50 + 0.16 * sin(4 * pi * (u - 0.30) - k)])
        ch['sail'] = np.array([0.34 + 0.13 * cos(4 * pi * (u - 0.09 - 0.035 * k)) for k in range(4)])
        ch['morph_breath'] = np.array([0.35 + 0.35 * sin(tau * u + 0.4)])
    c = turn('turn', n, 0.9, {'L': 0.0, 'R': 0.5}, carriage, lift=0.075)(sk, mod)
    c.layer(alive(n, loop=True, depth=0.35, breaths=1, seed=0.9, fan=0.10))
    c.layer(Dress(mod, sk, c))
    return c


HURT = {  # each from where the wound comes: the whole trunk goes from it, the fans clap shut, the sail starts up, the hands clench
    'front': dict(hips=(0.0, -0.03, -0.06), hips_rot=(-5, 3, 0), spine=(-6, 2, 0), chest=(-9, 4, 2), neck=(4, -4, 0), head=(11, -6, 3),
                  jaw=(12, 0, 0),
                  hangL=(0.03, 0.10, 0.15), hangR=(-0.03, 0.14, 0.17), clavL=(0, -8, 6), clavR=(0, 8, -6)),
    'back': dict(hips=(0.0, -0.025, 0.055), hips_rot=(5, -3, 0), spine=(6, -2, 0), chest=(8, -4, -2), neck=(-7, 3, 0), head=(-14, 5, -3),
                 jaw=(15, 0, 0),
                 hangL=(0.07, 0.07, -0.15), hangR=(-0.06, 0.06, -0.18), clavL=(0, 9, 5), clavR=(0, -9, -5)),
    'left': dict(hips=(-0.05, -0.03, -0.01), hips_rot=(0, 5, 3), spine=(1, 4, 7), chest=(2, 5, 8), neck=(2, -5, -4), head=(5, -10, -7),
                 jaw=(12, 0, 0),
                 hangL=(-0.04, 0.17, 0.10), hangR=(-0.10, 0.05, -0.05), clavL=(0, -4, 9), clavR=(0, 0, 4)),
    'right': dict(hips=(0.05, -0.03, -0.01), hips_rot=(0, -5, -3), spine=(1, -4, -7), chest=(2, -5, -8), neck=(2, 5, 4), head=(5, 10, 7),
                  jaw=(12, 0, 0),
                  hangR=(0.04, 0.17, 0.10), hangL=(0.10, 0.05, -0.05), clavR=(0, 4, -9), clavL=(0, 0, -4)),
}


def hurts(sk, mod):
    out = []
    for side, at_peak in HURT.items():
        c = flinch('hurt_' + side, 24, 5, curlL=(17.0,), curlR=(15.0,), thumbL=(12.0,), thumbR=(12.0,), finL=(-0.42,), finR=(-0.40,),
                   sail=(-0.35, -0.32, -0.26, -0.20), **at_peak)(sk, mod)
        c.layer(Dress(mod, sk, c, home=10))
        out.append(c)
    return out


def evade(sk, mod):
    """It slips the blow as a fish does: down, every fin spread and the sail flat, a wriggle through the length of it while the ground goes
    by, and it lands heavily, its hands all but on the ground. Which way it goes is the game's: nothing in it leans to a side for long."""
    m = MOVES['evade']
    n = m['frames']
    b = mod.base(sk)
    c = Clip('evade', n, base=b)
    r = rest(b)
    wide = {s: np.array([0.44 * m_, -0.62, -0.30]) for s, m_ in SIGN.items()}
    fins = dict(finL=(1.1,), finR=(1.1,), sail=(1.0, 1.0, 1.0, 1.0), curlL=(-6.0,), curlR=(-6.0,), spreadL=(9.0,), spreadR=(9.0,))
    c.key(0, **r)
    c.key(2, ease='out', **body(r, (0.0, -0.09, 0.0), 12.0, 0.0, 0.0, 0.0, -6.0, finL=(0.8,), finR=(0.8,), sail=(0.7, 0.6, 0.5, 0.4),
                                hangL=r['hangL'] + [0.08, 0.10, -0.10], hangR=r['hangR'] + [-0.08, 0.10, -0.10]))
    for f, yaw, roll in ((5, -9.0, 5.0), (9, 9.0, -5.0)):
        c.key(f, ease='smooth', **body(r, (0.0, -0.13, 0.02), 24.0, yaw, roll, -0.7 * yaw, -20.0, hangL=wide['L'] + [0.0, 0.008 * roll, 0.007 * yaw],
                                       hangR=wide['R'] + [0.0, -0.008 * roll, -0.007 * yaw], elbowL=(0.6, 0.6, -0.4), elbowR=(-0.6, 0.6, -0.4),
                                       rollL=(20.0,), rollR=(20.0,), **fins))
    c.key(14, ease='smooth', **body(r, (0.0, -0.17, 0.05), 32.0, -3.0, 0.0, 2.0, -18.0, hangL=(0.32, -0.66, 0.34), hangR=(-0.32, -0.66, 0.32),
                                    finL=(0.9,), finR=(0.9,),
                                    sail=(0.75, 0.85, 0.95, 1.0), curlL=(4.0,), curlR=(4.0,)))
    c.key(18, ease='smooth', **body(r, (0.0, -0.13, 0.03), 24.0, 0.0, 0.0, 0.0, -8.0, hangL=(0.30, -0.69, 0.30), hangR=(-0.30, -0.69, 0.28),
                                    finL=(0.3,), finR=(0.3,),
                                    sail=(0.15, 0.3, 0.5, 0.7)))
    c.key(n, ease='smooth', **r)

    def feet(f, ch):
        for s, a, z, ahead in (('L', 1, 13, 0.07), ('R', 1, 14, -0.10)):
            t = (f - a) / (z - a)
            if 0.0 < t < 1.0:
                up = sin(pi * t) ** 0.7
                ch.add('foot' + s, (0.0, 0.115 * up, ahead * up))
                ch.add('foot' + s + '_rot', (30.0 * up * (1.0 - 1.35 * t), 0.0, 0.0))
    c.layer(feet)
    c.layer(off_ground(mod, sk, 0.0))
    c.layer(Dress(mod, sk, c, home=9))
    return c


def clips(sk, mod):
    import gnorri_blows
    import gnorri_chain
    import gnorri_fall
    import gnorri_throws
    out = [idle(sk, mod), walk(sk, mod), run(sk, mod), about(sk, mod), *hurts(sk, mod), evade(sk, mod)]
    return out + gnorri_fall.clips(sk, mod) + gnorri_blows.clips(sk, mod) + gnorri_chain.clips(sk, mod) + gnorri_throws.clips(sk, mod)
