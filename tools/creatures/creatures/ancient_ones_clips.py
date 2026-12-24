"""
One of the Ancient Ones at its rite (docs/creature_models/ancient_ones.md): what it does when it does nothing, how it is brought round on its stone,
and what a wound does to it, which is what a stone does to hung cloth. In the second half of the fight it is asleep (`@1`). Invented to fit, and
listed on the sheet.
"""

from __future__ import annotations

from math import cos, sin, tau

import numpy as np

import ancient_ones_rig as rig_
from acts import of, ring, smooth
from ancient_ones_rite import HEMS, SWAY, Rite


def idle(stage):
    n = int(4 * SWAY) if not stage else 420
    a = Rite(of('idle', stage), n, loop=True, stage=stage)
    if not stage:  # three sways and a nod, and the sceptre nods with it
        a.keys('nod', (330, (0, 0, 0)), (362, (17, 2, 0)), (396, (11, -2, 2)), (446, (0, 0, 0)))
        a.keys('lean', (0, (0, 2.0, 0)), (150, (0, -3.0, 0)), (330, (-1.0, 2.5, 0)), (366, (5.0, 1.5, 0)), (430, (0, 0, 0)))
        a.keys('grip', (0, (0, 0, 0)), (110, (0.02, 0.0, 0.02)), (330, (0, 0.01, 0)), (366, (0.03, -0.03, 0.10)), (420, (0, 0, 0)))
        a.keys('knees', (0, (0, 0, 0, 0, 0, 0)), (120, (0, 0, 0, 0.06, 0.02, 0.03)), (190, (0, 0, 0, 0.06, 0.0, 0.03)), (250, (0.05, 0.03, -0.03, 0, 0, 0)), (440, (0, 0, 0, 0, 0, 0)))
        a.mark(snd_cloth=[96, 340], snd_stone=[230])
    else:  # it sleeps: once in a while it slips a little further, and is drawn up again by its breath
        a.keys('nod', (0, (0, 0, 0)), (214, (-3, 0, 1)), (228, (7, 1, -2), 'in'), (250, (4, 0, -1)), (400, (0, 0, 0)))
        a.keys('lean', (0, (0, 0, 0)), (210, (-2.0, 0, 1.0)), (230, (4.0, 0, -1.5), 'in'), (270, (2.0, 0, -0.5)), (400, (0, 0, 0)))
        a.keys('grip', (0, (0, 0, 0)), (212, (0, 0, 0)), (232, (0.0, -0.035, 0.03), 'in'), (330, (0, 0, 0)))
        a.mark(snd_breath=[30, 300], snd_cloth=[224])
    return a


def still(name, n):
    """Its walk and its run, which every model is asked for: it never leaves its stone (its speed is nought), so they are its sway on the spot."""
    return Rite(name, n, loop=True, stride=1.0, stage=0, sway=0.6)


def turn(stage):
    """The stone is brought round under it: its cloth is dragged after, its trunk is ahead or behind, and it does not look where it is going."""
    n, deg = 120, 26.0
    a = Rite(of('turn', stage), n, loop=True, stride=float(np.radians(deg)), stage=stage, sway=0.35)
    a.keys('lean', (0, (1.0, -9.0, 2.5)), (32, (0.0, -4.0, -1.0)), (60, (1.0, -10.0, 3.0)), (92, (0.0, -5.0, -0.5)))
    a.keys('nod', (0, (2, -4, 0)), (40, (0, -8, 2)), (80, (3, -3, -1)))
    a.keys('grip', (0, (0.02, 0, -0.03)), (60, (0.0, 0.01, -0.05)))

    def dragged(f, ch):
        u = tau * f / n
        ch['stone'] = ch['stone'] + [0.0, 0.004 * (1.0 + sin(2 * u)), 0.0]
        ch['stone_rot'] = ch['stone_rot'] + [0.5 * sin(2 * u), 0.0, 0.6 * cos(2 * u)]
        for k in range(HEMS):
            ch['hem'][k, 0] += [0.5, 2.0]
            ch['hem'][k, 1] += [1.2 + 1.0 * sin(2 * u - 0.6 * k), 6.0 + 1.6 * sin(2 * u - 0.5 * k)]
    a.layer(dragged)
    return a.mark(snd_stone=[4, 64], snd_cloth=[34])


HURT = {'front': (0.0, 1.0), 'back': (0.0, -1.0), 'left': (1.0, 0.0), 'right': (-1.0, 0.0)}


def struck(a, side, hard):
    """The cloth goes in where it is struck and comes out again; there is nothing in there to be hurt. The wave of it goes up to the mitre."""
    x, z = side
    n = a.frames

    def gives(f, ch):
        let = 1.0 - smooth(n - 14, n, f)
        for i in range(6):
            k = hard * let * ring(f - 1.6 * abs(i - 2), 24.0, 9.0) * (1.0 - 0.14 * abs(i - 2))
            ch['spine'][i] += [-4.2 * z * k, 1.6 * x * k, 4.2 * x * k]
            s = 0.16 * k * (0.4 + 0.6 * (i in (1, 2, 3)))
            ch['scale_' + rig_.SPINE[i]] = ch['scale_' + rig_.SPINE[i]] * np.array([1.0 - (0.35 if z else 1.0) * s, 1.0, 1.0 - (1.0 if z else 0.35) * s])
        m = hard * let * ring(f - 9, 21.0, 12.0)
        ch['mitre'][0] += [-5.0 * z * m, 0.0, 5.0 * x * m]
        ch['mitre'][1] += [-7.0 * z * m, 0.0, 7.0 * x * m]
        for i, b in enumerate((0.0, 90.0, 180.0, 270.0)):
            near = max(0.0, sin(np.radians(b)) * x + cos(np.radians(b)) * z)
            ch['cape'][i] += hard * let * (15.0 * near * max(0.0, ring(f - 3, 30.0, 10.0)) + 5.0 * max(0.0, ring(f - 8, 26.0, 12.0)))
        for k in range(HEMS):
            b = tau * k / HEMS
            near = 0.5 + 0.5 * (sin(b) * x + cos(b) * z)
            ch['hem'][k, 1] += [hard * let * 10.0 * near * max(0.0, ring(f - 5 - 4 * (1 - near), 30.0, 11.0)), 0.0]
        for k in range(3):
            ch['drape'][k, 1] += hard * let * 11.0 * ring(f - 4 - 2 * k, 27.0, 11.0) * np.array([-z, x])
    return a.layer(gives)


def hurt(side, stage):
    x, z = HURT[side]
    a = Rite(of('hurt_' + side, stage), 46, stage=stage, sway=0.4)
    a.keys('lean', (5, (-7.0 * z, 4.0 * x, 7.0 * x), 'out'), (20, (2.5 * z, -1.0 * x, -2.5 * x)))
    a.keys('nod', (8, (7.0 * z if stage == 0 else 5.0, 5.0 * x, -5.0 * x), 'out'), (24, (-2.0, 0, 1.0)))
    a.keys('grip', (6, (0.05 * -x, 0.02, -0.07 * z), 'out'), (22, (0.0, 0.0, 0.02)))
    a.mark(snd_cloth=[2])
    return struck(a, HURT[side], 0.75 + 0.15 * stage)


def stagger(stage):
    a = Rite(of('stagger', stage), 34, stage=stage, sway=0.0)
    a.keys('lean', (6, (-15.0, 5.0, 6.0), 'out'), (18, (5.0, -2.0, -3.0)))
    a.keys('nod', (4, (13.0, 0, 0), 'out'), (13, (-9.0, 4.0, 4.0)), (23, (4.0, 0, 0)))
    a.keys('go', (6, (0.0, 0.015, -0.05), 'out'), (18, (0, -0.01, 0.01)))
    a.keys('grip', (6, (-0.02, 0.06, -0.14), 'out'), (18, (0.0, -0.01, 0.04)))
    a.keys('light', (4, -0.45 * (1 - stage), 'out'), (16, 0.12 * (1 - stage)), (24, 0.0))

    def rocks(f, ch):  # the stone is rocked under it
        k = ring(f - 1, 17.0, 8.0) * (1.0 - smooth(24, 34, f))
        ch['stone_rot'] = ch['stone_rot'] + [-1.6 * k, 0.0, 0.8 * k]
        ch['stone'] = ch['stone'] + [0.0, 0.008 * abs(k), 0.0]
    a.layer(rocks)
    a.mark(snd_stone=[1], snd_cloth=[4])
    return struck(a, HURT['front'], 1.3)


def clips():
    out = still('walk', 60).clips() + still('run', 40).clips()
    for stage in (0, 1):
        for a in (idle(stage), turn(stage), *(hurt(s, stage) for s in HURT), stagger(stage)):
            out += a.clips()
    return out
