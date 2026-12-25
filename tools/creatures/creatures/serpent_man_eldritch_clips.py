"""
The eldritch serpent man's carried clips (docs/creature_models/serpent_man.md, "Its eldritch form"). No feet and no prints: he slides. At rest he stands
reared up out of his coil and is never still: he sways on it as a snake does that watches, his breath goes up the plates of his breast, his claws work, the
tail's end stirs, and now and then the forked tongue is run out between his shut lips. Going, he lets the coil out behind him and goes on the bends of it:
they run back along him as fast as he goes on, so that each stays where it lies on the ground; his trunk is carried from side to side by them and his head is
not, and his arms swing against it. Running he sinks and leans into it, the arms thrown back. He turns head first and his coil follows. His blows are
serpent_man_eldritch_blows.py and _acts.py, his stagger and his fall serpent_man_eldritch_fall.py. All of it invented to fit, and listed in the sheet.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import biped_gait as gaitkit
from keykit import Clip
from motion import wander
from serpent_man_eldritch_poses import arms, flick, mixed, rest


def idle(sk, mod):
    n = 240
    c = Clip('idle', n, loop=True, base=mod.base(sk))

    def sway(f, ch):
        u = f / n
        a, late, later = (wander(u - lag, 2, 0.4) for lag in (0.0, 0.035, 0.07))
        ahead = wander(u, 3, 1.3)
        breath = [0.5 + 0.5 * wander(u - lag, 4, 2.1, uneven=0.2) for lag in (0.0, 0.02, 0.045)]
        ch.add('hips', (0.034 * a, 0.010 * breath[0], 0.024 * ahead))
        ch.add('hips_rot', (2.2 * ahead, 5.0 * a, -3.2 * a))
        ch.add('spine', (-1.0 * breath[0], 3.0 * a, -2.4 * late))
        ch.add('chest', (-2.2 * breath[0], -3.8 * late, 2.6 * late))
        ch.add('neck', (1.4 * breath[1] - 3.0 * ahead, -5.0 * late, 3.4 * late))
        ch.add('nape', (1.0 * breath[2], -3.5 * later, 3.0 * later))
        ch.add('head', (1.8 * ahead, 4.3 * later, -3.4 * later))
        for s, sx, k in (('L', 1.0, 0.0), ('R', -1.0, 2.3)):
            lift = wander(u, 3, 0.9 + k)
            ch.add('clav' + s, (0.0, 0.0, 1.6 * sx * breath[0]))
            ch.add('hand' + s, (0.012 * sx * wander(u, 2, 3.0 + k), 0.022 * lift, 0.016 * wander(u, 3, 1.0 + k)))
            ch.add('curl' + s, (6.0 + 9.0 * wander(u, 5, k),))
            ch.add('spread' + s, (3.0 * wander(u, 3, 1.4 + k),))
            ch.add('face' + s, (0.0, 0.0, 0.10 * lift, 0.0, 0.14 * lift, 0.0))
        ch.add('coil', (0.0, 0.012 * wander(u, 2, 0.4), 0.03 * wander(u, 2, 1.9)))
        ch.add('tip', (0.035 * (1.0 + wander(u, 3, 2.6)), 0.12 * wander(u, 2, 3.4)))
    c.layer(sway)
    flick(c, 46)
    flick(c, 150, long=34, dips=3)
    return c


def _slide(name, frames, stride, wide, sink, lean, held, swing, claws):
    """Going on the bends of the tail. `wide` (metres) how far they go to either side, `sink` how far he is let down on it, `lean` how far he leans ahead,
    `held` how his arms are, `swing` how far they swing, `claws` how far the claws close and open on the way."""
    def make(sk, mod):
        c = Clip(name, frames, loop=True, stride=stride, base=mod.base(sk))
        r = rest(mod, sk)
        go = dict(mixed(r, {**r, **arms(*held[:2])}, held[2]), coil=np.array([0.0, 1.0, 0.0]))
        c.key(0, **go)

        def layer(f, ch):
            u = f / frames
            on = [sin(tau * (u + 0.36 - lag)) for lag in (0.0, 0.06, 0.12, 0.18)]  # (his waist goes to the side the first bend goes to; each part above it later)
            twice = [sin(2.0 * tau * (u - lag)) for lag in (0.05, 0.12)]
            k = wide / 0.16
            ch['wave'] = np.array([u, wide, stride])
            ch.add('hips', (0.30 * wide * on[0], -sink + 0.012 * k * twice[0], 0.02 * k * twice[1]))
            ch.add('hips_rot', (lean * 0.45, 8.0 * k * on[1], 5.0 * k * on[0]))
            ch.add('spine', (lean * 0.35 + 1.5 * twice[0], 4.0 * k * on[1], 3.0 * k * on[1]))
            ch.add('chest', (lean * 0.2 + 1.5 * twice[1], -7.0 * k * on[2], -5.0 * k * on[1]))
            ch.add('neck', (-lean * 0.45, -5.0 * k * on[2], -3.5 * k * on[2]))
            ch.add('nape', (-lean * 0.35, -2.0 * k * on[3], -1.0 * k * on[2]))
            ch.add('head', (-lean * 0.2 - 1.5 * twice[1], 3.0 * k * on[3], 1.5 * k * on[3]))  # (the head goes level and straight)
            for s, sx in (('L', 1.0), ('R', -1.0)):
                way = sx * sin(tau * (u + 0.20))
                ch.add('hand' + s, (0.02 * sx * way, 0.35 * swing * abs(way) - 0.1 * swing, swing * way))
                ch.add('face' + s, (0.0, 0.0, 0.25 * way, 0.0, 0.30 * way, 0.0))
                ch.add('clav' + s, (0.0, -6.0 * k * way * sx * swing / 0.10, 0.0))
                ch.add('curl' + s, (claws * sin(tau * (u + (0.1 if s == 'L' else 0.6))),))
            ch.add('tip', (0.02 * (1.0 + twice[0]), 0.0))
        c.layer(layer)
        return c
    return make


walk = _slide('walk', 60, 1.0, 0.15, 0.02, 7.0, ('hang', None, 0.0), 0.10, 12.0)
run = _slide('run', 36, 1.5, 0.19, 0.13, 30.0, ('swept', None, 0.62), 0.09, 8.0)


def turn(sk, mod):
    n = 48
    c = Clip('turn', n, loop=True, stride=0.8, base=mod.base(sk))

    def layer(f, ch):
        u = f / n
        a, late = sin(tau * u), sin(tau * (u - 0.14))
        for name, yaw in (('hips_rot', 3.0), ('spine', 4.0), ('chest', 4.0), ('neck', 6.0), ('nape', 5.0), ('head', 6.0)):  # the head round first
            ch.add(name, (0.0, yaw * (1.0 + 0.35 * late), 0.0))
        ch.add('hips', (0.03 * a, -0.012 * (1.0 - sin(2.0 * tau * u)), 0.0))
        ch.add('hips_rot', (2.0 * late, 0.0, -3.0 * a))
        ch.add('chest', (0.0, 0.0, 3.0 * late))
        ch.add('coil', (0.0, 0.05 * a, 0.10 * a))  # (his coil shifts under him, and takes hold again)
        ch.add('tip', (0.04 * (1.0 + late), 0.18 * a))
        for s, k in (('L', 0.0), ('R', 0.5)):
            b = sin(tau * (u + k))
            ch.add('hand' + s, (0.03 * b, 0.02 * b, 0.05 * sin(tau * (u + k + 0.2))))
            ch.add('curl' + s, (8.0 * b,))
    c.layer(layer)
    return c


# a wound's flinch, laid over whatever plays: the body gives from the side it was struck on, the neck after it, the arms flung, the coil shoved on the ground
hurt_front = gaitkit.flinch('hurt_front', 24, 5, hips=(0, 0.01, -0.06), hips_rot=(-9, 3, 0), spine=(-7, 0, 0), chest=(-5, -4, 3), neck=(9, 0, 0), nape=(7, 0, -4), head=(10, 6, -5), jaw=(20, 0, 0),
                            handL=(0.10, 0.12, 0.05), handR=(-0.07, 0.17, 0.02), curlL=(-14,), curlR=(22,), trail=(0.0, -0.04), tip=(0.10, 0.10))
hurt_back = gaitkit.flinch('hurt_back', 26, 6, hips=(0, -0.02, 0.07), hips_rot=(10, -3, 0), spine=(8, 0, 0), chest=(-8, 3, 0), neck=(-12, 0, 0), nape=(-9, 0, 3), head=(-12, -5, 4), jaw=(16, 0, 0),
                           handL=(0.12, 0.08, -0.16), handR=(-0.13, 0.13, -0.12), curlL=(18,), curlR=(-10,), trail=(0.0, 0.04), tip=(0.12, -0.12))
hurt_left = gaitkit.flinch('hurt_left', 24, 5, hips=(-0.06, 0, -0.02), hips_rot=(0, -5, 8), spine=(0, -4, 7), chest=(3, -6, 6), neck=(0, -8, -8), nape=(0, -6, -7), head=(4, 12, -8), jaw=(18, 0, 0),
                           handL=(-0.06, 0.16, 0.03), handR=(-0.14, 0.06, -0.05), curlL=(24,), curlR=(-10,), trail=(-0.03, 0.0), tip=(0.06, 0.16))
hurt_right = gaitkit.flinch('hurt_right', 24, 5, hips=(0.06, 0, -0.02), hips_rot=(0, 5, -8), spine=(0, 4, -7), chest=(3, 6, -6), neck=(0, 8, 8), nape=(0, 6, 7), head=(4, -12, 8), jaw=(18, 0, 0),
                            handL=(0.14, 0.05, -0.05), handR=(0.06, 0.17, 0.03), curlL=(-10,), curlR=(24,), trail=(0.03, 0.0), tip=(0.06, -0.16))


def clips(sk, mod):
    import serpent_man_eldritch_acts as acts
    import serpent_man_eldritch_blows as blows
    import serpent_man_eldritch_fall as fall
    makes = (idle, walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right, *fall.made(), *blows.made(), *acts.made())
    return [make(sk, mod) for make in makes]
