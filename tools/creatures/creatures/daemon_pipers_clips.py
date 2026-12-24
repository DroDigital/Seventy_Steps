"""
The Daemon Pipers when nobody is spoken to, and how they go (docs/creature_models/daemon_pipers.md): they play. The heap goes and the necks are dragged
along, still playing; struck, one line stumbles and the other goes on. In the second half (`@1`) they are wound together and keep one time.
"""

from __future__ import annotations

import numpy as np

import daemon_pipers_rig as rig_
from acts import of, ring, smooth
from daemon_pipers_tune import Tune, creep


def idle(stage):
    n = 480
    a = Tune(of('idle', stage), n, loop=True, stage=stage)
    if not stage:
        a.note('a', 60, 178, 290, 330, 442).note('b', 92, 214, 318, 466, hard=0.9)
        a.keys('sway_a', (0, (0, 0, 0)), (120, (7, -8, 6)), (250, (-5, 5, -7)), (370, (9, 3, 4)))
        a.keys('sway_b', (40, (0, 0, 0)), (170, (-7, 7, -5)), (300, (8, -6, 7)), (420, (-4, 9, -3)))
        a.keys('rear_a', (0, 0.0), (150, 0.55), (280, -0.35), (400, 0.15))
        a.keys('rear_b', (60, 0.0), (200, -0.5), (330, 0.6), (440, 0.0))
        a.keys('lean', (0, (0, 0, 0)), (130, (2, 0, 6)), (260, (3, 0, -5)), (390, (-2, 0, 2)))
        a.mark(snd_pipe=[56, 286], snd_pipe2=[88, 314], snd_wet=[150, 400])
    else:
        a.note('a', 60, 178, 290, 330, 442).note('b', 60, 178, 290, 330, 442)
        a.keys('sway_a', (0, (0, 0, 0)), (130, (6, -5, 6)), (270, (-5, 5, -6)), (390, (5, 2, 2)))
        a.keys('sway_b', (0, (0, 0, 0)), (130, (6, -5, 6)), (270, (-5, 5, -6)), (390, (5, 2, 2)))
        a.keys('lean', (0, (0, 0, 0)), (130, (2, 0, 6)), (260, (3, 0, -5)), (390, (-2, 0, 2)))
        a.mark(snd_pipe=[56, 286], snd_pipe2=[56, 286], snd_wet=[150, 400])
    return a


def walk(stage, way=(0.0, 1.0), much=0.42, name='walk', n=96, hard=1.0):
    """The base goes, and the necks are dragged after it (`run`: farther, quicker, and dragged harder)."""
    x, z = way
    a = Tune(of(name, stage), n, loop=True, stride=much / 0.6 * 2.0, stage=stage)
    lean = np.array([5.0 * z, 0.0, 5.0 * -x]) * hard
    a.keys('lean', (0, lean), (0.31 * n, lean + [-2.0 * z, 1.5, 3.0]), (0.65 * n, lean + [1.5 * z, -1.5, -3.0]))
    for s, at in (('a', 0), ('b', 0.24 * n)):
        back = np.array([-24.0 * z, 0.0, 24.0 * x]) * hard  # (left behind)
        a.keys('sway_' + s, (at, back), (at + 0.25 * n, back + [9.0 * z, 4.0, -9.0 * x]), (at + 0.52 * n, back + [-3.0 * z, -4.0, 3.0 * x]))
        a.keys('dip_' + s, (0, (8.0 * z, 0, 0)))
    a.note('a', round(0.42 * n)).note('b', round((0.74 if not stage else 0.42) * n))
    a.mark(snd_drag=[2, 2 + n // 2], snd_pipe=[round(0.375 * n)])
    return creep(a, much, n / 2, way, 0.055)


def run(stage):
    return walk(stage, much=0.54, name='run', n=64, hard=1.35)


def turn(stage):
    n, deg = 96, 48.0
    a = Tune(of('turn', stage), n, loop=True, stride=float(np.radians(deg)), stage=stage)
    a.keys('sway_a', (0, (0, -16, 3)), (48, (3, -10, 6)))
    a.keys('sway_b', (20, (0, -16, -3)), (68, (3, -10, 2)))
    a.note('a', 50).note('b', 80 if not stage else 50)
    r = 0.46 * np.radians(deg) / 2 / 0.6

    def round_(f, ch):
        for k in range(rig_.LOBES):
            t = (f / (n / 2) + 0.25 * k) % 1.0
            if t < 0.6:
                d, up = 0.5 - t / 0.6, 0.0
            else:
                u = (t - 0.6) / 0.4
                d, up = -0.5 + smooth(0.0, 1.0, u), np.sin(np.pi * u)
            ch['lobe'][k] += [0.02 * up, 0.05 * up, d * r]
        for i in range(3):
            ch['heap'][i] += [0.0, -2.5 * (i + 1), 0.0]
    a.layer(round_)
    return a.mark(snd_drag=[4, 52])


HURT = {'front': (0.0, 1.0), 'back': (0.0, -1.0), 'left': (1.0, 0.0), 'right': (-1.0, 0.0)}


def dented(a, side, hard):
    """Soft flesh struck: it goes in, and comes out again further than it was, and the shake of it goes up."""
    x, z = side
    n = a.frames

    def gives(f, ch):
        let = 1.0 - smooth(n - 12, n, f)
        for k in range(rig_.LOBES):
            near = max(0.0, float(rig_.lobe(k) @ [x, 0.0, z]))
            ch['lobe'][k] += [-0.10 * hard * near * let * ring(f, 21.0, 8.0), 0.03 * hard * let * ring(f - 4 - 3 * (1 - near), 19.0, 9.0), 0.0]
        for i in range(3):
            j = hard * let * ring(f - 2 * i, 19.0, 9.0)
            ch['heap'][i] += [-3.2 * z * j, 0.0, 3.2 * x * j]
            ch[f'scale_heap{i + 1}'] = ch[f'scale_heap{i + 1}'] * np.array([1.0 + (0.10 if z else -0.13) * j, 1.0 + 0.05 * j, 1.0 + (-0.13 if z else 0.10) * j])
        for k in range(4):
            ch['fold'][k] += [0.05 * hard * let * ring(f - 5 - k, 23.0, 10.0), 0.03 * hard * let * ring(f - 3 - k, 18.0, 9.0)]
        for s in ('a', 'b'):
            for i in range(rig_.NECK):
                j = hard * let * ring(f - 3 - 1.6 * i - (3 if s == 'b' else 0), 20.0, 11.0)
                ch['neck_' + s][i] += [-2.6 * z * j, 0.0, 2.6 * x * j]
        for k in range(6):
            ch[f'morph_well{k}'] = ch[f'morph_well{k}'] + 0.7 * hard * let * ring(f - k, 17.0 + k, 9.0) * (1 if k % 2 else -1)
    return a.layer(gives)


def hurt(side, stage):
    """One line stumbles; the other goes on."""
    x, z = HURT[side]
    a = Tune(of('hurt_' + side, stage), 44, stage=stage)
    one, other = ('b', 'a') if side in ('left', 'back') else ('a', 'b')
    a.keys('lean', (5, (-9 * z, 0, 9 * x), 'out'), (19, (3 * z, 0, -3 * x)))
    a.keys('sway_' + one, (6, (-20 * z, 8, 22 * x), 'out'), (20, (9 * z, -5, -8 * x)))
    a.keys('dip_' + one, (5, (-15, 7, 0), 'out'), (17, (9, -4, 0)), (28, (-3, 2, 0)))
    a.keys('rear_' + one, (6, -0.5, 'out'), (22, 0.25))
    arm = 'b2' if one == 'b' else 'a2'
    a.keys('lift_' + arm, (6, 0.10, 'out'), (20, 0.0))
    a.note(other, 24)
    a.mark(snd_give=[1])
    return dented(a, HURT[side], 0.85)


def stagger(stage):
    a = Tune(of('stagger', stage), 34, stage=stage)
    a.keys('lean', (6, (-17, 0, 5), 'out'), (17, (7, 0, -2)))
    a.keys('go', (6, (0, 0, -0.06), 'out'), (18, (0, 0, 0.01)))
    a.keys('slump', (11, 0.75, 'out'), (22, -0.1))
    for s, d in (('a', 0), ('b', 3)):
        k, much = 1.0 if s == 'a' else -1.0, 0.5 if stage else 1.0  # (wound, they are thrown as one, and not so far)
        a.keys('sway_' + s, (6 + d, (-34 * much, 9 * k * much, 16 * k * much), 'out'), (18 + d, (14 * much, -4 * k * much, -6 * k * much)))
        a.keys('dip_' + s, (6 + d, (-22, 9 * k, 0), 'out'), (17 + d, (11, -4 * k, 0)))
        a.keys('rear_' + s, (7 + d, -0.8, 'out'), (20 + d, 0.3))
    for i, n in enumerate(rig_.ARMS):
        a.keys('lift_' + n, (5 + i, 0.13 if n not in ('a1', 'b1') else 0.03, 'out'), (19 + i, 0.0))
    a.mark(snd_give=[1], snd_crack=[3])
    return dented(a, HURT['front'], 1.5)


def evade(stage):
    """It lets itself fall to one side and is there: the necks come after."""
    a = Tune(of('evade', stage), 26, stage=stage)
    a.keys('slump', (5, 0.9, 'out'), (11, 0.5), (18, -0.25))
    a.keys('lean', (4, (9, 0, 0), 'out'), (12, (-7, 0, 0)), (20, (3, 0, 0)))
    for s, d in (('a', 0), ('b', 2)):
        much = 0.55 if stage else 1.0
        a.keys('sway_' + s, (6 + d, (-38 * much, 0, 0), 'out'), (15 + d, (16 * much, 0, 0)), (22, (-4 * much, 0, 0)))
        a.keys('rear_' + s, (6 + d, -0.9, 'out'), (16 + d, 0.4))
    a.mark(snd_drag=[1])
    return creep(a, 0.45, 13, (0.0, 1.0), 0.07)


def clips():
    out = []
    for stage in (0, 1):
        for a in (idle(stage), walk(stage), run(stage), turn(stage), *(hurt(s, stage) for s in HURT), stagger(stage), evade(stage)):
            out += a.clips()
    return out
