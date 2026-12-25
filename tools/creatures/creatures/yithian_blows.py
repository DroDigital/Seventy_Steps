"""
The Yithian's nippers (docs/creature_models/yithian.md; data/foeMovesGreater.ts), of the remodel of 2026-12-24: `yith_nip` and `yith_nip_2`, one long limb whipped
across and then the other, each drawn thin by the reach and its jaws clapped to at the end of it; `yith_clamp`, both shot out and shut on
what is between, which is dragged in and shaken; `yith_arc`, the whole top of it wound round and let go, its two nippers flung out opposite
ways so that between them they go all the way round, the weapon crackling. A claw's open jaws lead the way it is swung.
"""

from __future__ import annotations

from math import cos, radians, sin

import numpy as np

import yithian_life as life
from yithian_life import CARRIED as AT, bump, held, rung, smooth

LINKED = {  # where the first nip hands on to the second: the right one spent across it, the left drawn back
    'apex': (-0.05, 0.02, 0.05), 'lean': (1.0, 0.0, 2.0), 'turn': 17.0,
    'clawR': (0.42, 1.30, 1.28), 'aimR': (0.85, -0.15, 0.55), 'jawR': (-0.6, 0.6, 0.45), 'openR': 4.0, 'slackR': 0.10,
    'clawL': (1.42, 1.72, 0.20), 'aimL': (0.75, 0.30, 0.55), 'jawL': (0.7, 0.6, -0.4), 'openL': 30.0, 'slackL': 0.10,
    'head': (-0.20, 2.68, 0.36), 'head_rot': (6.0, -8.0, 8.0), 'horn': (0.44, 2.44, -0.38), 'horn_rot': (0.0, 0.0, 8.0),
}


def swung(deg, out, y, ahead=45.0):
    """A nipper on its way round: `deg` to its right of ahead, `out` metres off; its jaws `ahead` of the way it lies, toward its left
    (or, under nought, its right)."""
    a, b = radians(deg), radians(deg - ahead)
    return (-sin(a) * out, y, cos(a) * out), (-sin(b), -0.04, cos(b))


def _back(c, f, names, ease='smooth'):
    c.key(f, ease=ease, **{n: AT[n] for n in names})


def yith_nip(sk, mod):
    n = 36
    c = life.new('yith_nip', n)
    c.mark(hit0=22, hit1=28)
    _back(c, 0, LINKED)
    c.key(9, ease='smooth', turn=(-15,), apex=(-0.06, -0.05, -0.07), lean=(-3, 0, -3))
    c.key(12, ease='smooth', clawR=(-1.42, 1.86, -0.10), aimR=(-0.85, 0.42, 0.30), jawR=(-0.35, 0.85, -0.3), openR=(40,), slackR=(0.12,))
    c.key(12, ease='smooth', head=(-0.06, 2.72, 0.22), head_rot=(2, -10, -9), horn=(0.52, 2.44, -0.20), clawL=(0.86, 1.62, 0.92), aimL=(0.05, 0.10, 0.95), openL=(4,))
    c.key(18, ease='smooth', turn=(-27,), apex=(-0.08, 0.02, -0.11), lean=(-6, 0, -5))
    c.key(19, ease='smooth', clawR=(-1.66, 1.74, -0.02), aimR=(-0.95, 0.22, 0.42), openR=(46,), jawR=(-0.4, 0.85, -0.3))
    for f, deg, out, y in ((22, 72, 1.78, 1.48), (24, 32, 2.00, 1.34), (26, -10, 2.08, 1.27), (28, -46, 1.90, 1.24), (31, -66, 1.40, 1.25)):
        at, way = swung(deg, out, y)
        c.key(f, ease='in' if f == 22 else 'linear' if f < 31 else 'out', clawR=at, aimR=way)
    c.key(26, ease='smooth', openR=(34,), jawR=(-0.7, 0.55, 0.2))
    c.key(28, ease='in', openR=(-5,))
    c.key(30, ease='out', openR=(9,))
    c.key(25, ease='in', turn=(10,), apex=(0.02, -0.06, 0.13), lean=(7, 0, 2))
    c.key(29, ease='out', turn=(27,), apex=(0.03, -0.04, 0.15), lean=(6, 0, 4))
    c.key(27, ease='smooth', head=(-0.28, 2.56, 0.46), head_rot=(9, 6, 13), horn=(0.30, 2.46, -0.40), horn_rot=(0, 0, -14))
    c.key(26, ease='smooth', clawL=(1.05, 1.60, 0.62), aimL=(0.30, 0.10, 0.85))
    c.key(n, ease='smooth', **LINKED)

    def layer(f, ch):
        life.creeps(ch, f / 12.0, 0.8 * held(f, 2, 8, 28, n), way=0.0)
        life.feelers(ch, life.passing(f, 0.3), 0.0, spread=16.0 * bump(f, 18, 34), ahead=-14.0 * bump(f, 6, 24))
        life.flowers(ch, life.passing(f, 0.3), 0.0, droop=-14.0 * bump(f, 20, 34))
        ch.add('flare', (-10.0 * bump(f, 6, 24) + 14.0 * bump(f, 24, n),))
        life.swallowed(ch, 'armR', -0.1 + (f - 12) / 14.0, 0.18 * held(f, 12, 15, 22, 27))
    c.layer(layer)
    c.layer(life.lived(n, 0.3, 0.6))
    return c


def yith_nip_2(sk, mod):
    n = 48
    c = life.new('yith_nip_2', n)
    c.mark(hit0=16, hit1=22)
    c.key(0, **LINKED)
    c.key(8, ease='smooth', turn=(29,), apex=(0.07, 0.03, -0.09), lean=(-5, 0, 5))
    c.key(9, ease='smooth', clawL=(1.68, 1.62, 0.06), aimL=(0.95, 0.16, 0.42), openL=(46,), jawL=(0.45, 0.85, -0.3))
    c.key(10, ease='smooth', clawR=(-0.40, 1.80, 0.98), aimR=(-0.10, 0.30, 0.95), jawR=(-0.9, 0.5, 0.0), openR=(0,), head=(-0.30, 2.74, 0.24), head_rot=(2, 12, 8), horn_rot=(0, 0, 4))
    for f, deg, out, y in ((16, -68, 1.86, 1.45), (18, -26, 2.06, 1.34), (20, 18, 2.14, 1.27), (22, 58, 1.92, 1.23), (25, 76, 1.42, 1.22)):
        at, way = swung(deg, out, y, -45.0)
        c.key(f, ease='in' if f == 16 else 'linear' if f < 25 else 'out', clawL=at, aimL=way)
    c.key(20, ease='smooth', openL=(34,), jawL=(0.7, 0.55, 0.2))
    c.key(22, ease='in', openL=(-5,))
    c.key(24, ease='out', openL=(12,))
    c.key(19, ease='in', turn=(-8,), apex=(-0.02, -0.07, 0.15), lean=(8, 0, -2))
    c.key(23, ease='out', turn=(-25,), apex=(-0.05, -0.05, 0.17), lean=(7, 0, -5))
    c.key(20, ease='smooth', clawR=(-0.95, 1.92, 0.62), aimR=(-0.45, 0.35, 0.85))
    c.key(21, ease='smooth', head=(-0.02, 2.54, 0.48), head_rot=(9, -8, -12), horn=(0.62, 2.40, -0.24), horn_rot=(0, 0, 16))
    c.key(31, ease='smooth', turn=(-14,), apex=(-0.05, -0.06, 0.05), lean=(4, 0, -3), clawL=(-0.40, 1.26, 1.36), aimL=(-0.80, -0.15, 0.65), openL=(3,))
    c.key(35, ease='smooth', clawR=(-0.86, 1.70, 0.98), aimR=(-0.05, 0.10, 0.98), head=(-0.12, 2.60, 0.34), head_rot=(8, 4, -4))
    c.key(39, ease='smooth', clawL=(0.52, 1.40, 1.30), aimL=(-0.40, -0.18, 0.90), openL=(16,))
    c.key(43, ease='smooth', openL=(0,))
    _back(c, n, LINKED)

    def layer(f, ch):
        life.creeps(ch, f / 12.0, 0.8 * held(f, 1, 7, 24, 38))
        life.feelers(ch, life.passing(f, 1.3), 0.0, spread=18.0 * rung(f - 15, 26.0, 13.0) * (1 - smooth(38, n, f)))
        life.flowers(ch, life.passing(f, 1.3), 0.0, droop=-16.0 * rung(f - 16, 24.0, 12.0) * (1 - smooth(38, n, f)))
        ch.add('flare', (13.0 * rung(f - 17, 22.0, 12.0) * (1 - smooth(38, n, f)),))
        life.swallowed(ch, 'armL', -0.1 + (f - 6) / 14.0, 0.18 * held(f, 6, 9, 16, 21))
    c.layer(layer)
    c.layer(life.lived(n, 1.3, 0.6))
    return c


def yith_clamp(sk, mod):
    n = 64
    c = life.new('yith_clamp', n)
    c.mark(hit0=24, hit1=30)
    names = ('apex', 'lean', 'turn', 'clawL', 'aimL', 'jawL', 'openL', 'clawR', 'aimR', 'jawR', 'openR', 'head', 'head_rot', 'horn', 'horn_rot')
    _back(c, 0, names)
    c.key(12, ease='smooth', apex=(0.0, -0.10, -0.06), lean=(-4, 0, 0), turn=(-5,), head=(-0.16, 2.60, 0.18), head_rot=(-2, 0, 6))
    c.key(14, ease='smooth', clawR=(-1.30, 1.92, 0.36), aimR=(-0.62, 0.42, 0.66), jawR=(-0.8, 0.6, -0.3), openR=(42,))
    c.key(16, ease='smooth', clawL=(1.36, 1.74, 0.40), aimL=(0.62, 0.36, 0.70), jawL=(0.8, 0.6, -0.3), openL=(44,))
    c.key(19, ease='smooth', apex=(0.02, 0.07, -0.15), lean=(-9, 0, 0), turn=(6,), head=(-0.18, 2.82, 0.10), head_rot=(4, 0, -4), horn=(0.48, 2.52, -0.40))
    c.key(20, ease='smooth', clawR=(-1.46, 1.86, 0.46), openR=(48,))
    c.key(21, ease='smooth', clawL=(1.50, 1.68, 0.52), openL=(50,))
    c.key(24, ease='in', clawR=(-1.16, 1.50, 1.44), aimR=(0.02, -0.06, 1.0))
    c.key(25, ease='in', clawL=(1.20, 1.30, 1.40), aimL=(-0.02, -0.02, 1.0))
    c.key(29, ease='linear', clawR=(-0.14, 1.44, 1.98), aimR=(0.62, -0.10, 0.78), jawR=(-0.55, 0.80, 0.4), openR=(30,))
    c.key(30, ease='linear', clawL=(0.16, 1.16, 1.94), aimL=(-0.62, 0.04, 0.78), jawL=(0.65, 0.70, 0.4), openL=(32,))
    c.key(31, ease='snap', openR=(-4,))
    c.key(32, ease='snap', openL=(-4,))
    c.key(29, ease='in', apex=(0.0, -0.08, 0.20), lean=(12, 0, 0), turn=(0,), head=(-0.22, 2.58, 0.44), head_rot=(16, 4, 6))
    c.key(33, ease='smooth', horn=(0.40, 2.40, -0.10), horn_rot=(20, 0, -6))
    c.key(39, ease='smooth', clawR=(-0.18, 1.52, 1.56), clawL=(0.14, 1.22, 1.52), apex=(0.04, 0.00, -0.08), lean=(-4, 0, 3), turn=(9,), head=(-0.30, 2.62, 0.40), head_rot=(22, 10, 14))
    c.key(45, ease='smooth', clawR=(-0.10, 1.40, 1.52), clawL=(0.20, 1.10, 1.50), apex=(-0.04, -0.03, -0.02), lean=(0, 0, -3), turn=(-8,), head=(-0.06, 2.62, 0.42), head_rot=(20, -8, -10))
    c.key(46, ease='smooth', openR=(-4,), openL=(-4,), aimR=(0.55, -0.12, 0.82), aimL=(-0.58, 0.02, 0.80))
    c.key(51, ease='smooth', openR=(26,), openL=(24,))
    c.key(54, ease='smooth', clawR=(-0.66, 1.62, 1.26), aimR=(0.20, 0.02, 0.98), clawL=(0.66, 1.34, 1.24), aimL=(-0.32, -0.12, 0.94))
    c.key(58, ease='smooth', openR=(3,), openL=(16,))
    _back(c, n, names)

    def layer(f, ch):
        shake = held(f, 31, 34, 44, 50)
        for k, s in enumerate('RL'):
            ch.add('claw' + s, shake * np.array([0.045 * sin(f * 1.1 + 0.5 * k), 0.040 * sin(f * 0.9 + 1.0), 0.030 * sin(f * 1.3)]))
        life.shivers(ch, f, 0.5 * shake)
        life.creeps(ch, f / 12.0, 0.8 * held(f, 6, 14, 30, 40) + 0.35 * held(f, 32, 38, 48, 58))
        life.feelers(ch, life.passing(f, 2.1), 0.0, spread=-10.0 * bump(f, 8, 26) + 20.0 * rung(f - 25, 28.0, 14.0) * (1 - smooth(52, n, f)), ahead=22.0 * held(f, 28, 36, 46, 58))
        life.flowers(ch, life.passing(f, 2.1), 0.0, open_=0.12 * held(f, 26, 32, 44, 56), droop=-14.0 * rung(f - 26, 26.0, 12.0) * (1 - smooth(52, n, f)))
        ch.add('flare', (-14.0 * bump(f, 8, 27) + 15.0 * rung(f - 27, 22.0, 13.0) * (1 - smooth(52, n, f)),))
        ch.add('morph_breathe', (0.8 * bump(f, 6, 30) - 0.5 * bump(f, 28, 50),))
    c.layer(layer)
    c.layer(life.lived(n, 2.1, 0.7))
    return c


def yith_arc(sk, mod):
    n = 74
    c = life.new('yith_arc', n)
    c.mark(hit0=36, hit1=42)
    names = ('apex', 'lean', 'turn', 'clawL', 'aimL', 'jawL', 'openL', 'slackL', 'tieL', 'clawR', 'aimR', 'jawR', 'openR', 'slackR', 'tieR', 'head', 'head_rot', 'horn', 'horn_rot')
    _back(c, 0, names)
    c.key(14, ease='smooth', apex=(-0.02, -0.17, 0.0), lean=(3, 0, 2), turn=(-34,), head=(-0.14, 2.40, 0.20), head_rot=(12, 14, 6), horn=(0.36, 2.28, -0.30))
    c.key(16, ease='smooth', clawR=(-1.02, 1.34, -0.56), aimR=(-0.60, -0.10, -0.80), jawR=(-0.4, 0.85, 0.2), openR=(6,), tieR=(0.35,))
    c.key(18, ease='smooth', clawL=(0.46, 1.28, 1.20), aimL=(-0.22, -0.06, 0.95), jawL=(0.8, 0.6, 0.2), openL=(20,), tieL=(0.35,))
    c.key(30, ease='smooth', apex=(0.02, -0.27, -0.02), lean=(5, 0, -2), turn=(-62,), head=(-0.10, 2.24, 0.16), head_rot=(16, 40, 9), horn=(0.32, 2.14, -0.30))
    c.key(31, ease='smooth', clawR=(-0.80, 1.22, -0.98), aimR=(-0.25, -0.05, -0.97), openR=(-3,))
    c.key(32, ease='smooth', clawL=(-0.08, 1.18, 1.38), aimL=(0.42, -0.02, 0.90), jawL=(0.6, 0.8, -0.2), openL=(40,))
    for f, deg, left, out in ((36, 118, -54, 1.50), (38, 74, -98, 1.74), (40, 28, -144, 1.86), (42, -20, -190, 1.86), (45, -58, -208, 1.60)):
        ease = 'in' if f == 36 else 'linear' if f < 45 else 'out'
        at, way = swung(deg, out, 1.30 - 0.02 * (f - 36), 38.0)
        c.key(f, ease=ease, clawR=at, aimR=way)
        at, way = swung(left, out - 0.05, 1.16 + 0.02 * (f - 36), 38.0)
        c.key(f, ease=ease, clawL=at, aimL=way)
    for f, left, out, y, ahead in ((51, -170, 1.40, 1.34, 10.0), (57, -108, 1.52, 1.30, -14.0), (64, -60, 1.44, 1.36, -34.0)):  # (it comes back the way it went)
        at, way = swung(left, out, y, ahead)
        c.key(f, ease='smooth', clawL=at, aimL=way)
    c.key(40, ease='smooth', openR=(20,), openL=(44,), jawL=(0.2, 0.95, 0.0), jawR=(-0.2, 0.95, 0.0))
    c.key(36, ease='in', turn=(-30,), apex=(0.0, 0.02, 0.0))
    c.key(43, ease='linear', turn=(48,), apex=(0.0, 0.16, 0.0), lean=(-3, 0, 2))
    c.key(47, ease='out', turn=(62,), apex=(0.02, 0.10, 0.03), lean=(0, 0, 4))
    c.key(42, ease='smooth', head=(-0.10, 2.90, 0.16), head_rot=(2, -22, -10), horn=(0.40, 2.66, -0.36), horn_rot=(-14, 0, 0))
    c.key(48, ease='smooth', openL=(6,), openR=(-3,), head_rot=(6, -34, -4))
    c.key(58, ease='smooth', turn=(20,), apex=(-0.03, -0.07, 0.02), lean=(3, 0, -2), clawR=(-0.10, 1.40, 1.36), aimR=(0.45, -0.10, 0.90),
          head=(-0.20, 2.58, 0.34), head_rot=(9, -8, 5), horn=(0.36, 2.52, -0.22), horn_rot=(8, 0, -5))
    _back(c, n, names)

    def layer(f, ch):
        charge = held(f, 14, 33, 36, 40)
        life.shivers(ch, f, 1.1 * charge + 0.9 * held(f, 35, 37, 44, 56))
        ch.add('morph_breathe', (1.3 * charge - 0.6 * bump(f, 40, 62),))
        life.creeps(ch, f / 12.0, 0.7 * held(f, 6, 14, 26, 34) + 0.9 * held(f, 34, 37, 46, 60), spin=1.0 if f > 33 else -1.0)
        out = held(f, 35, 41, 46, 58)
        life.feelers(ch, life.passing(f, 0.9), 0.0, spread=-14.0 * charge + 44.0 * out)
        life.flowers(ch, life.passing(f, 0.9), 0.0, open_=-0.25 * charge + 0.15 * out, droop=18.0 * out)
        ch.add('flare', (-26.0 * charge + 22.0 * out,))
        life.swallowed(ch, 'armR', 1.1 - 1.2 * (f - 12) / 22.0, 0.15 * held(f, 12, 15, 30, 34))
    c.layer(layer)
    c.layer(life.lived(n, 0.9, 0.7))
    return c


def clips(sk, mod):
    return [make(sk, mod) for make in (yith_nip, yith_nip_2, yith_clamp, yith_arc)]
