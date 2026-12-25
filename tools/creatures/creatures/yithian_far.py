"""
What the Yithian does from afar (docs/creature_models/yithian.md; data/foeMovesGreater.ts), of the remodel of 2026-12-24. The "camera-like weapon" is levelled by the right
limb it is clamped on, sighted along by the globe, and worked by the left nipper: a click, and `yith_bolt` leaves it, the limb shunted back
and the shock of it running down to the foot. For `yith_beam` both nippers steady it, the cone is spread and braced, and the globe is turned
from the light. `yith_probe` is the three eyes alone: the globe drawn out to the length of its limb, held before a mind and turned to it.
"""

from __future__ import annotations

from math import sin

import numpy as np

import yithian_life as life
from yithian_life import CARRIED as AT, bump, held, rung, smooth

NAMES = ('apex', 'lean', 'turn', 'clawL', 'aimL', 'jawL', 'openL', 'slackL', 'clawR', 'aimR', 'jawR', 'openR', 'slackR', 'head', 'head_rot', 'horn', 'horn_rot')


def _rest(c, f, ease='smooth'):
    c.key(f, ease=ease, **{n: AT[n] for n in NAMES})


def yith_bolt(sk, mod):
    n, shot = 81, 42
    c = life.new('yith_bolt', n)
    _rest(c, 0)
    held_so = {'apex': (0.03, -0.05, -0.05), 'lean': (-2.0, 0.0, 1.0), 'turn': 9.0, 'jawR': (-0.95, 0.25, 0.0), 'slackR': 0.10}
    way = (0.03, 0.0, 1.0)
    aim = life.levelled((0.0, 1.95, 1.17), way, **held_so)
    c.key(11, ease='smooth', apex=(0.03, -0.08, 0.03), lean=(3, 0, 2), turn=(-6,), clawR=(-0.98, 1.92, 1.02), aimR=(-0.25, 0.28, 0.92), openR=(14,), head_rot=(9, -16, -8))
    c.key(20, ease='smooth', clawR=tuple(np.add(aim, (-0.16, 0.12, -0.10))), aimR=(0.12, 0.10, 0.98), jawR=held_so['jawR'], openR=(3,), slackR=(0.10,),
          head=(-0.40, 2.70, 0.16), head_rot=(8, 6, 6), horn=(0.56, 2.40, -0.36))
    c.key(25, ease='smooth', clawL=(0.66, 1.92, 0.86), aimL=(-0.72, 0.18, 0.62), jawL=(0.45, 0.85, 0.2), openL=(30,))
    c.key(28, ease='smooth', clawR=aim, aimR=way, **{k: held_so[k] for k in ('apex', 'lean', 'turn')})
    c.key(30, ease='smooth', head=(-0.44, 2.58, 0.22), head_rot=(12, 13, 20))
    c.key(35, ease='smooth', clawL=(0.40, 2.02, 0.88), aimL=(-0.92, 0.02, 0.38), openL=(24,))
    c.key(39, ease='smooth', openL=(26,), clawL=(0.38, 2.03, 0.88))
    c.key(shot, ease='smooth', clawR=aim, aimR=way, openR=(0,), **{k: held_so[k] for k in ('apex', 'lean', 'turn')}, head=(-0.44, 2.57, 0.22), head_rot=(12, 13, 21))
    c.key(shot - 1, ease='snap', openL=(-5,))
    c.key(shot + 3, ease='out', clawR=tuple(np.add(aim, (-0.10, 0.20, -0.34))), aimR=(-0.10, 0.42, 0.92), clawL=(0.70, 1.98, 0.76), aimL=(-0.55, 0.40, 0.70), openL=(14,))
    c.key(shot + 5, ease='out', apex=(0.0, -0.03, -0.20), lean=(-9, 0, -2), turn=(-4,), head=(-0.40, 2.62, 0.02), head_rot=(-6, 4, 6), horn=(0.52, 2.42, -0.50), horn_rot=(-16, 0, 6))
    c.key(shot + 12, ease='smooth', clawR=tuple(np.add(aim, (-0.14, -0.12, 0.02))), aimR=(0.0, -0.16, 1.0), apex=(0.01, -0.07, 0.05), lean=(4, 0, 1), turn=(4,), head=(-0.28, 2.58, 0.36),
          head_rot=(12, 4, 4), horn=(0.44, 2.36, -0.18), horn_rot=(10, 0, -4))
    c.key(shot + 18, ease='smooth', clawL=(0.92, 1.70, 0.98), aimL=(0.0, 0.05, 1.0), openL=(18,), slackR=(0.08,))
    c.key(shot + 22, ease='smooth', openL=(0,), clawR=(-0.56, 1.86, 1.22), aimR=(0.05, 0.06, 1.0))
    _rest(c, n)

    def layer(f, ch):
        still = held(f, 30, 34, 41, 43)
        ch.add('head', still * np.array([0.0, 0.008 * sin(0.5 * f), 0.0]))
        jolt = 1.0 - smooth(66, n, f)
        life.shivers(ch, f, 0.9 * held(f, 42, 43, 47, 58))
        life.creeps(ch, f / 15.0, 0.5 * held(f, 4, 10, 20, 28) + 0.7 * bump(f, 43, 64), way=180.0 if f > 43 else 0.0)
        life.feelers(ch, life.passing(f, 0.5), 0.0, spread=14.0 * held(f, 14, 24, 40, 44) + 30.0 * rung(f - 42, 26.0, 11.0) * jolt)
        life.flowers(ch, life.passing(f, 0.5), 0.0, open_=0.14 * held(f, 18, 28, 41, 44) - 0.2 * bump(f, 42, 56), droop=22.0 * rung(f - 42, 24.0, 11.0) * jolt)
        ch.add('flare', (-12.0 * held(f, 16, 28, 41, 44) + 20.0 * rung(f - 42.5, 20.0, 11.0) * jolt,))
        ch.add('morph_breathe', (0.9 * held(f, 18, 32, 41, 46) - 0.8 * bump(f, 42, 60),))
        life.swallowed(ch, 'armR', 1.15 - 1.35 * (f - 42) / 13.0, 0.32 * held(f, 41, 43, 51, 56))
    c.layer(layer)
    c.layer(life.lived(n, 0.5, 0.8, still=(28, 34, 41, 46)))
    c.mark(loose=shot)
    return c


def yith_beam(sk, mod):
    n, shot = 95, 54
    c = life.new('yith_beam', n)
    _rest(c, 0)
    held_so = {'apex': (0.0, -0.15, -0.10), 'lean': (-4.0, 0.0, 0.0), 'turn': 8.0, 'jawR': (-0.95, 0.25, 0.0), 'slackR': 0.16}
    way = (0.04, 0.0, 1.0)
    aim = life.levelled((0.0, 1.86, 1.22), way, **held_so)
    c.key(12, ease='smooth', apex=(-0.04, 0.03, 0.02), lean=(-2, 0, -2), turn=(-8,), clawR=(-1.05, 2.05, 0.92), aimR=(-0.22, 0.40, 0.88), openR=(16,), clawL=(0.94, 1.72, 0.90), aimL=(0.1, 0.2, 0.95), openL=(24,),
          head=(-0.20, 2.72, 0.30), head_rot=(8, -18, -6))
    c.key(26, ease='smooth', clawR=tuple(np.add(aim, (-0.10, 0.14, -0.14))), aimR=(0.10, 0.12, 0.98), jawR=held_so['jawR'], openR=(2,), slackR=(0.16,))
    c.key(33, ease='smooth', clawR=aim, aimR=way, **{k: held_so[k] for k in ('apex', 'lean', 'turn')}, clawL=(0.52, 1.72, 1.26), aimL=(-0.70, 0.02, 0.72), jawL=(0.55, 0.80, 0.3), openL=(40,))
    c.key(39, ease='smooth', clawL=(0.24, 1.70, 1.34), aimL=(-0.88, 0.04, 0.48), openL=(26,), head=(-0.42, 2.52, 0.20), head_rot=(10, 12, 12), horn=(0.56, 2.32, -0.40), horn_rot=(-8, 0, 0))
    c.key(43, ease='out', openL=(12,))
    c.key(49, ease='smooth', head=(-0.52, 2.46, 0.02), head_rot=(4, -46, 14))
    c.key(shot, ease='smooth', clawR=aim, aimR=way, clawL=(0.24, 1.70, 1.34), aimL=(-0.88, 0.04, 0.48), **{k: held_so[k] for k in ('apex', 'lean', 'turn')}, head=(-0.53, 2.45, 0.0), head_rot=(4, -50, 15))
    c.key(shot + 3, ease='out', clawR=tuple(np.add(aim, (-0.02, 0.10, -0.30))), aimR=(0.0, 0.16, 1.0), clawL=(0.26, 1.80, 1.06), aimL=(-0.82, 0.18, 0.56), apex=(0.0, -0.10, -0.26), lean=(-11, 0, 0))
    c.key(shot + 6, ease='smooth', head=(-0.50, 2.50, -0.14), head_rot=(-6, -40, 4), horn=(0.54, 2.36, -0.56), horn_rot=(-24, 0, 4))
    c.key(shot + 9, ease='smooth', clawR=tuple(np.add(aim, (-0.02, 0.02, -0.18))), aimR=(0.03, 0.05, 1.0), clawL=(0.26, 1.72, 1.16), aimL=(-0.86, 0.08, 0.50), apex=(0.0, -0.13, -0.18), lean=(-7, 0, 0), turn=(8,))
    c.key(shot + 17, ease='smooth', clawR=tuple(np.add(aim, (-0.16, -0.30, 0.0))), aimR=(0.0, -0.30, 0.95), clawL=(0.62, 1.42, 1.22), aimL=(-0.40, -0.20, 0.90), openL=(24,), openR=(10,), apex=(0.02, -0.14, 0.05),
          lean=(5, 0, 2), turn=(2,), head=(-0.34, 2.46, 0.34), head_rot=(16, -10, 6), horn=(0.44, 2.28, -0.14), horn_rot=(14, 0, -4))
    c.key(shot + 25, ease='smooth', openL=(2,), openR=(0,))
    _rest(c, n)

    def layer(f, ch):
        burn = held(f, 53.5, 55, 62, 70)
        life.shivers(ch, f, 0.35 * held(f, 40, 50, 53, 54) + 1.3 * burn)
        for k, s in enumerate('RL'):
            ch.add('claw' + s, burn * np.array([0.018 * sin(f * 2.1 + k), 0.026 * sin(f * 1.7 + 0.6 * k), 0.022 * sin(f * 2.4)]))
        life.creeps(ch, f / 15.0, 0.5 * held(f, 4, 10, 24, 34) + 0.8 * bump(f, 55, 78), way=180.0 if f > 54 else 0.0)
        life.feelers(ch, life.passing(f, 1.5), 0.0, spread=12.0 * held(f, 24, 34, 53, 56) + 34.0 * rung(f - 54, 28.0, 14.0) * (1 - smooth(80, n, f)))
        life.flowers(ch, life.passing(f, 1.5), 0.0, open_=-0.26 * held(f, 40, 50, 64, 76), droop=-18.0 * held(f, 40, 50, 54, 58) + 24.0 * rung(f - 55, 26.0, 13.0) * (1 - smooth(80, n, f)))
        ch.add('flare', (-16.0 * held(f, 30, 44, 53, 55) + 26.0 * held(f, 53, 56, 62, 78),))
        ch.add('morph_breathe', (1.4 * held(f, 22, 42, 54, 62) - 0.9 * bump(f, 58, 82),))
        life.swallowed(ch, 'armR', 1.15 - 1.35 * (f - 54) / 13.0, 0.30 * held(f, 53, 55, 63, 68))
        life.swallowed(ch, 'armL', 1.15 - 1.35 * (f - 56) / 15.0, 0.22 * held(f, 55, 57, 67, 72))
    c.layer(layer)
    c.layer(life.lived(n, 1.5, 0.8, still=(32, 42, 53, 58)))
    return c


def yith_probe(sk, mod):
    n = 96
    c = life.new('yith_probe', n)
    _rest(c, 0)
    c.key(12, ease='smooth', apex=(0.02, -0.05, -0.10), lean=(-5, 0, 0), turn=(-5,), head=(-0.14, 2.44, 0.02), head_rot=(-8, 0, -6))
    c.key(18, ease='smooth', clawL=(1.10, 1.42, 0.70), aimL=(0.42, -0.05, 0.85), clawR=(-1.12, 1.52, 0.72), aimR=(-0.42, 0.0, 0.88), horn=(0.60, 2.36, -0.44), horn_rot=(-12, 0, 8))
    c.key(30, ease='smooth', apex=(0.0, 0.02, 0.10), lean=(6, 0, 0), turn=(4,), head=(-0.10, 2.50, 0.92), head_rot=(10, 2, 8))
    c.key(41, ease='out', head=(-0.02, 2.36, 1.30), head_rot=(15, -2, 17), apex=(0.0, 0.03, 0.16), lean=(8, 0, 0))
    c.key(52, ease='smooth', head=(0.08, 2.32, 1.36), head_rot=(17, -6, -13), apex=(0.03, 0.02, 0.17))
    c.key(64, ease='smooth', head=(-0.08, 2.30, 1.40), head_rot=(18, 5, 12), apex=(-0.02, 0.02, 0.17), lean=(8, 0, 0), turn=(3,))
    c.key(65, ease='smooth', clawL=(1.02, 1.48, 0.80), aimL=(0.30, 0.0, 0.92), clawR=(-1.04, 1.58, 0.82), aimR=(-0.30, 0.02, 0.92), horn=(0.56, 2.42, -0.40), horn_rot=(-8, 0, -6))
    c.key(76, ease='smooth', head=(-0.22, 2.56, 0.56), head_rot=(2, 0, -5), apex=(0.0, -0.05, -0.04), lean=(-3, 0, 0), turn=(-2,))
    _rest(c, n)

    def layer(f, ch):
        out = held(f, 22, 42, 64, 80)
        for s, o in (('L', 0.0), ('R', 2.4)):  # (clicking, faster as it looks, and the two never together)
            beat = max(0.0, sin(0.80 * f + o)) ** 2
            ch.add('open' + s, (held(f, 14, 24, 66, 80) * (26.0 * beat - (AT['openL'] if s == 'L' else 0.0) - 2.0),))
        life.feelers(ch, life.passing(f, 0.2, 3.0), 0.9 * out, spread=26.0 * held(f, 34, 46, 62, 74), ahead=46.0 * held(f, 30, 46, 64, 80))
        life.flowers(ch, life.passing(f, 0.2, 2.0), 0.5 * out, open_=0.34 * held(f, 32, 44, 62, 76), droop=20.0 * held(f, 32, 46, 62, 78))
        ch.add('flare', (12.0 * out * sin(0.45 * f),))
        life.creeps(ch, f / 18.0, 0.45 * held(f, 6, 14, 74, 90))
        life.shivers(ch, f, 0.25 * held(f, 42, 48, 60, 66))
        life.swallowed(ch, 'neck', -0.15 + 1.35 * ((f - 20) / 26.0), 0.26 * held(f, 20, 25, 40, 46))
        life.swallowed(ch, 'neck', 1.15 - 1.35 * ((f - 56) / 24.0), 0.30 * held(f, 56, 61, 74, 80))
    c.layer(layer)
    c.layer(life.lived(n, 0.2, 0.8))
    return c


def clips(sk, mod):
    return [make(sk, mod) for make in (yith_bolt, yith_beam, yith_probe)]
