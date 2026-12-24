"""
How 'Umr at-Tawil hangs in the air when he does nothing, how he comes round to you and over the floor, and what a blow does to him (docs/creature_models/
umr_at_tawil.md, Phase 19c), in each of his three phases. He "seemed to glide or float": he takes no step and leans into nothing; his cloth is a moment behind
him, and then hangs straight. And `drift`: "not exactly permanent in outline", what is under the cloth goes on becoming something else, on a clock
of its own, whatever he does.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import umr_kit as kit
import umr_rig as rig
from umr_kit import MOVES, Shrouded, bump, hangs, looped, rest, rung, shot, smooth

SEEMS = 480  # frames from one suggestion to the next
SAID = (  # what each is: how far each of the six bones pushes the cloth (metres)
    {'sh0': 0.12, 'sh2': 0.05},  # a shoulder, where there was none
    {'sh5': 0.17, 'sh4': 0.05},  # a head a little too long
    {'sh3': 0.13, 'sh1': 0.06},  # an elbow, low, on the wrong side
    {'sh1': 0.10, 'sh0': 0.09, 'sh5': -0.04},  # both shoulders, and very little head
    {'sh4': 0.15, 'sh2': 0.09},  # something behind him under it
)


def drift():
    n = SEEMS * len(SAID)
    c = Shrouded('drift', n, loop=True, base=rest(0))
    for name in rig.SHAPES:
        for k, said in enumerate(SAID):
            at, by = SEEMS * k + 40 * (int(name[2]) % 3), said.get(name, 0.0)
            c.key(at, 'smooth', **{name: (0.12 * by,)}).key(at + 190, 'smooth', **{name: (by,)}).key(at + 270, 'smooth', **{name: (0.86 * by,)})

    def layer(f, ch):  # (never quite still, each at its own pace)
        for i, name in enumerate(rig.SHAPES):
            ch.add(name, (0.010 * sin(tau * (7 + 2 * i) * f / n + 1.7 * i),))
    return c.layer(layer)


def idle(stage):
    n = 480
    c = looped('idle', n, stage)
    if stage == 0:  # the sphere turned over in the folds, as a thing is that one means to ask about
        x, y, z = rig.SPHERE
        c.key(0, sphere=(x, y, z)).key(120, sphere=(x + 0.05, y + 0.06, z + 0.03)).key(260, sphere=(x - 0.04, y - 0.05, z + 0.01)).key(390, sphere=(x + 0.01, y + 0.03, z - 0.02))
        c.key(0, sphere_rot=(0, 0, 0)).key(130, sphere_rot=(0, 46, 14)).key(270, sphere_rot=(18, -38, -10)).key(400, sphere_rot=(6, 12, 9))
        c.key(0, head=(0, 0, 0)).key(140, head=(5.0, 7.0, 2.0)).key(275, head=(3.0, -8.0, -3.0)).key(400, head=(-2.0, 1.0, 1.0))
        c.key(0, rollL=(0,), rollR=(0,)).key(136, rollL=(14,), rollR=(-10,)).key(276, rollL=(-12,), rollR=(13,)).key(405, rollL=(3,), rollR=(-2,))
        c.mark(snd_pulse=[20, 262])
    elif stage == 1:
        x, y, z = kit.FORWARD
        c.key(0, sphere=(x, y, z)).key(110, sphere=(x, y + 0.09, z + 0.04)).key(250, sphere=(x + 0.03, y - 0.04, z + 0.06)).key(370, sphere=(x - 0.03, y + 0.05, z))
        c.mark(snd_pulse=[20, 262], snd_hum=[90, 330])
    else:
        c.mark(snd_pulse=[20, 262], snd_hum=[90, 330])
    return hangs(c, stage)


def speak():
    """His words' loop, laid over whatever he does by his voice's loudness (render/models/modelPlayer.ts `voice`). He has no lips to move, and speaks "without
    sound or language"; what is seen is "certain motions of his robe": at each word the cloth fills and lets go, and a fold is raised beside
    the sphere, as if there were an arm in it, then the other; the shrouded head goes a little after."""
    n = 150
    c = looped('speak', n, 0)

    def layer(f, ch):
        p = tau * f / n
        word, after = (sin(3 * (p - d)) * (0.75 + 0.25 * sin(p - d - 1.2)) - at for d, at in ((0.0, 0.0), (0.30, sin(-0.90) * (0.75 + 0.25 * sin(-1.5)))))
        ch.add('girth', (0.05 * word, 0.17 * word, 0.13 * after, 0.05 * after)).add('head', (11.0 * after, 13.0 * sin(p), 8.0 * after))
        ch.add('bend', (5.0 * word, 5.0 * sin(p), 5.0 * sin(p))).add('ruffle', (4.0 * abs(sin(p)), 0.0)).add('sweep', (3.0 * sin(p), -4.0 * after)).add('flare', (3.0 * after,))
        ch.add('sphere', (0.05 * sin(p), 0.06 * word, 0.05 * after)).add('sphere_rot', (0.0, 30.0 * sin(p), 0.0))
        for s, x in rig.SIDES.items():
            mine = max(0.0, x * sin(p)) ** 1.5  # (one, and then the other: raised in the cloth, and let down)
            ch.add('belly' + s, (0.20 * x * mine, 0.26 * mine + 0.05 * word, 0.12 * mine)).add('roll' + s, (34.0 * mine,))
    return hangs(c.layer(layer), 0, 0.5)


def turn(stage):
    """He comes round to you with his hem left a moment behind; the sphere is there first."""
    n = 60
    c = looped('turn', n, stage, 1.2)

    def layer(f, ch):
        p, k = tau * f / n, 1.0 - 0.55 * (stage == 2)
        ch.add('twirl', (5.0 * k * sin(p),)).add('flare', (2.4 * k + 1.4 * k * sin(2 * p - 0.6),)).add('bend', (0.0, 4.0 * k * sin(p + 0.8), 0.0))
        ch.add('sphere', (0.035 * k * sin(p + 1.4), 0.0, 0.0)).add('ruffle', (1.6 * k, 0.0))
        for s, x in rig.SIDES.items():
            ch.add('belly' + s, (0.030 * k * sin(p - 0.4), 0.018 * k * sin(2 * p + x), 0.0))
    return hangs(c.layer(layer), stage, 0.5)


def glides(name, n, stride, much, stage):
    """Over the floor, upright, not a step taken: the cloth is drawn out behind from the knee of it down, and beats a little."""
    c = looped(name, n, stage, stride)

    def layer(f, ch):
        p = tau * f / n
        ch.add('sweep', (1.6 * much * sin(p + 0.5), -17.0 * much - 2.6 * much * sin(2 * p))).add('flare', (-2.0 * much,)).add('wave', (4.4 * much, 0.0)).add('ruffle', (2.0 * much, 0.0))
        kit.shift(ch, 'wave', f / n)
        ch.add('bend', (-1.6 * much + 0.8 * much * sin(2 * p - 0.7), 0.0, 1.2 * much * sin(p))).add('root', (0.0, 0.020 * much * sin(2 * p), 0.0))
        ch.add('head', (1.8 * much, 0.0, -0.8 * much * sin(p - 0.8)))
        for s, x in rig.SIDES.items():  # (the folds are blown back about what they carry, one after the other)
            ch.add('belly' + s, (0.05 * much * x + 0.024 * much * sin(p + x), 0.020 * much * sin(2 * p + 1.3 * x), -0.09 * much + 0.03 * much * sin(2 * p - 0.9 + 0.8 * x)))
    return hangs(c.layer(layer), stage, 0.35)


STRUCK = {'front': (0.0, -1.0), 'back': (0.0, 1.0), 'left': (-1.0, 0.0), 'right': (1.0, 0.0)}  # the way a blow sends him, over (+x, +z)


def hurt(side, stage):
    """A blow goes into the cloth and there is not much there: it gives, a wave goes down it to the hem, and it hangs again."""
    n = 28
    x, z = STRUCK[side]
    c = shot('hurt_' + side, n, stage, girth=[(4, (0.95, 0.86, 0.88, 1.03), 'out'), (12, (1.02, 1.06, 1.04, 0.98)), (20, (1.0, 0.985, 0.99, 1.0))])
    much = 1.0 if stage < 2 else 0.7

    def layer(f, ch):
        end = 1.0 - smooth(n - 9, n, f)
        r, later, last = (much * end * rung(f - d, b, w) for d, b, w in ((0, 21, 7.5), (3, 19, 8), (6, 17, 8)))
        ch.add('root', (0.055 * x * r, 0.012 * abs(r), 0.055 * z * r)).add('bend', (7.0 * z * r, -3.0 * x * later, -7.0 * x * r)).add('head', (-9.0 * z * later, 4.0 * x * last, 9.0 * x * later))
        ch.add('sweep', (-9.0 * x * later + 5.0 * x * last, -9.0 * z * later + 5.0 * z * last)).add('flare', (3.5 * abs(later),)).add('ruffle', (3.5 * abs(last), 0.0))
        if stage < 2:  # (the sphere is carried on, and the folds after it)
            ch.add('sphere', (0.050 * x * later, -0.045 * abs(later), 0.050 * z * later)).add('sphere_rot', (10.0 * z * last, 14.0 * later, -10.0 * x * last))
        for s, d in rig.SIDES.items():
            ch.add('belly' + s, (-0.07 * x * last + 0.02 * d * later, -0.05 * abs(last), -0.07 * z * last)).add('end' + s, (-0.07 * x * last, 0.0, -0.07 * z * last))
    c.layer(layer).mark(snd_swing=1)
    return hangs(c, stage, lambda f: 1.0 - 0.6 * bump(f, 1, 22))


def stagger(stage):
    """What he is lets go of itself for a breath: the cloth falls in at its middle, the sphere drops in the folds and swings there, and they bring it up again."""
    n = MOVES['stagger']['frames']
    y = kit.rest(stage)['sphere']
    drop = np.array([0.0, -0.36, -0.10]) if stage < 2 else np.zeros(3)
    c = shot('stagger', n, stage, girth=[(7, (0.92, 0.70, 0.62, 1.05), 'out'), (13, (0.95, 0.78, 0.70, 1.0)), (24, (1.0, 1.04, 1.05, 0.99))], flare=[(6, 7.0, 'out'), (16, -3.0), (26, 2.0)],
             sphere=[(8, y + drop, 'in'), (13, y + 0.72 * drop), (17, y + 0.9 * drop), (28, y + [0.0, 0.03, 0.0])] if stage < 2 else [(8, y)])

    def layer(f, ch):
        end = 1.0 - smooth(n - 9, n, f)
        r, later = end * rung(f, 26, 10), end * rung(f - 4, 22, 10)
        fall = bump(f, 0, 27)
        ch.add('root', (0.0, -0.07 * fall, -0.10 * r)).add('bend', (15.0 * fall - 7.0 * r, 5.0 * later, 5.0 * later)).add('head', (19.0 * bump(f, 3, 30), -8.0 * later, 8.0 * later))
        ch.add('wave', (7.0 * fall, 0.0)).add('ruffle', (6.0 * fall, 0.0)).add('sweep', (4.0 * later, 7.0 * later)).add('sphere_rot', (26.0 * later, 0.0, 14.0 * later))
        kit.shift(ch, 'wave', 0.030 * f * end)
        for s, d in rig.SIDES.items():
            ch.add('belly' + s, (0.05 * d * later, -0.05 * fall, 0.05 * later)).add('end' + s, (0.06 * d * later, 0.0, 0.10 * later)).add('roll' + s, (24.0 * later,))
    c.layer(layer).mark(snd_swing=2, snd_hum=6)
    return hangs(c, stage, lambda f: 1.0 - 0.8 * bump(f, 0, n))


def clips(sk, mod):
    out = [drift(), speak()]
    for k in range(3):
        out += [idle(k), turn(k), glides('walk', 96, 3.0, 0.62, k), glides('run', 78, 3.9, 1.0, k), *(hurt(s, k) for s in STRUCK), stagger(k)]
    return out
