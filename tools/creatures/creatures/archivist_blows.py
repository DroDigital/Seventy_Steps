"""
The archivist's own blows (docs/creature_models/yithian_archivist.md; data/allyMoves.ts). "An archivist does not go looking for a fight; he puts things back
where they belong": `archive_nip`, the free nipper comes across shut, and raps; `archive_case`, the book in its case is lifted as high as the limb goes and
brought down flat; `archive_clack` and its two links, a remark in the race's own clicking: the nipper snaps on one side, the case swats from the
other, and both come down together, the full stop; `archive_reach`, all of a limb put out in one straight line, as to a high shelf; `archive_thought`,
the front satchel opened, the machine come up out of it, its wheels turning, and one hard glint off its mirror. Whichever nipper is not at work keeps clear.
"""

from __future__ import annotations

from math import cos, radians, sin


import archivist_life as life
from archivist_life import CARRIED as AT, bump, held, rung, smooth
from yithian_blows import swung

LIMBS = ('apex', 'lean', 'turn', 'clawL', 'aimL', 'jawL', 'openL', 'slackL', 'tieL', 'clawR', 'aimR', 'jawR', 'openR', 'slackR', 'tieR', 'head', 'head_rot', 'horn', 'horn_rot')
ASIDE = {'clawR': (-0.70, 1.72, 0.66), 'aimR': (0.30, 0.30, 0.86), 'jawR': (-0.90, 0.40, 0.10), 'slackR': 0.12}  # the case held back at his right, out of the way

LINKED = {  # the first click spent across him, the case drawn back for the second
    'apex': (0.02, 0.00, 0.05), 'lean': (4.0, 0.0, 2.0), 'turn': -12.0,
    'clawL': (-0.36, 1.16, 1.40), 'aimL': (-0.72, -0.12, 0.62), 'jawL': (0.60, 0.70, 0.40), 'openL': 0.0, 'slackL': 0.10, 'tieL': 0.75,
    'clawR': (-1.30, 1.80, 0.40), 'aimR': (-0.62, 0.34, 0.66), 'jawR': (-0.72, 0.04, -0.66), 'openR': 0.0, 'slackR': 0.10, 'tieR': 0.75,
    'head': (-0.20, 2.44, 0.42), 'head_rot': (10.0, -9.0, 9.0), 'horn': (0.40, 2.22, -0.38), 'horn_rot': (0.0, 0.0, 8.0),
}
SPENT = {  # the case swatted across, the nipper back on its own side: from here both go up
    'apex': (-0.02, 0.02, 0.04), 'lean': (4.0, 0.0, -2.0), 'turn': 13.0,
    'clawL': (1.10, 1.52, 0.78), 'aimL': (0.35, 0.12, 0.90), 'jawL': (0.80, 0.60, -0.20), 'openL': 12.0, 'slackL': 0.10, 'tieL': 0.75,
    'clawR': (0.36, 1.32, 1.46), 'aimR': (0.52, -0.04, 0.84), 'jawR': (-0.84, 0.24, 0.50), 'openR': 0.0, 'slackR': 0.10, 'tieR': 0.75,
    'head': (-0.06, 2.44, 0.42), 'head_rot': (10.0, 11.0, -9.0), 'horn': (0.44, 2.24, -0.28), 'horn_rot': (0.0, 0.0, -8.0),
}


def _back(c, f, names=LIMBS, ease='smooth'):
    c.key(f, ease=ease, **{n: AT[n] for n in names})


def _flat(deg):
    """The way a case's broad side looks that is swung round to his left, `deg` to his right of ahead: back along its path."""
    a = radians(deg)
    return (-cos(a), 0.10, -sin(a))


def _after(c, n, seed, creeping, thrown, much=0.6, **still):
    """What follows of itself: feelers, flowers, bags; `thrown` is the frame the blow is let go on, and how it swings the bags round (to his left)."""
    at, side = thrown

    def layer(f, ch):
        on = 1.0 - smooth(n - 12, n, f)
        go = rung(f - at, 27.0, 13.0) * on
        life.creeps(ch, f / 12.0, creeping * held(f, 0, 9, n - 11, n))
        life.feelers(ch, life.passing(f, seed), 0.0, spread=17.0 * go - 7.0 * bump(f, 3, at))
        life.flowers(ch, life.passing(f, seed), 0.0, droop=-15.0 * rung(f - at - 1.0, 25.0, 12.0) * on)
        ch.add('flare', (13.0 * rung(f - at - 1.0, 23.0, 12.0) * on - 9.0 * bump(f, 3, at),))
        life.bags(ch, life.passing(f, seed), 0.0, swing=9.0 * bump(f, at - 2, at + 14) + 4.0 * bump(f, at + 11, at + 25) * on, side=side * rung(f - at - 1.5, 26.0, 13.0) * on, flap=13.0 * bump(f, at, at + 14))
    c.layer(layer)
    c.layer(life.lived(n, seed, much, **still))


def archive_nip(sk, mod):
    n = 50
    c = life.new('archive_nip', n)
    c.mark(hit0=22, hit1=28)
    _back(c, 0)
    c.key(10, ease='smooth', turn=(12,), apex=(0.05, -0.03, -0.05), lean=(-2, 0, 3), head=(-0.04, 2.46, 0.34), head_rot=(6, 13, 9))
    c.key(11, ease='smooth', **ASIDE)
    c.key(13, ease='smooth', clawL=(1.40, 1.74, 0.36), aimL=(0.80, 0.34, 0.42), jawL=(0.45, 0.85, -0.3), openL=(2,), slackL=(0.12,), horn=(0.50, 2.26, -0.24))
    c.key(18, ease='smooth', turn=(23,), apex=(0.07, 0.02, -0.09), lean=(-5, 0, 5))
    c.key(19, ease='smooth', clawL=(1.58, 1.64, 0.22), aimL=(0.92, 0.18, 0.40))
    for f, deg, out, y in ((22, -44, 1.86, 1.38), (24, -11, 2.06, 1.30), (26, 20, 2.10, 1.24), (28, 46, 1.90, 1.21), (31, 56, 1.52, 1.22)):
        at, way = swung(deg, out, y, -42.0)
        c.key(f, ease='in' if f == 22 else 'linear' if f < 31 else 'out', clawL=at, aimL=way)
    c.key(26, ease='smooth', jawL=(0.72, 0.60, 0.2), openL=(-3,))
    c.key(25, ease='in', turn=(-7,), apex=(-0.01, -0.06, 0.12), lean=(7, 0, -2))
    c.key(29, ease='out', turn=(-20,), apex=(-0.04, -0.04, 0.14), lean=(6, 0, -4))
    c.key(27, ease='smooth', head=(-0.02, 2.40, 0.50), head_rot=(12, -9, -11), horn=(0.48, 2.22, -0.38), horn_rot=(0, 0, 13))
    c.key(30, ease='smooth', clawR=(-0.92, 1.80, 0.40), aimR=(0.05, 0.34, 0.90))
    c.key(34, ease='smooth', openL=(20,), turn=(-14,), apex=(-0.03, -0.05, 0.06), lean=(4, 0, -2), clawL=(-0.50, 1.24, 1.40), aimL=(-0.70, -0.14, 0.66))
    c.key(37, ease='snap', openL=(-4,))
    c.key(41, ease='smooth', clawL=(0.34, 1.26, 1.22), aimL=(-0.45, -0.24, 0.84), clawR=(-0.46, 1.62, 0.80), aimR=(0.70, 0.12, 0.60), jawR=(-0.50, 0.40, 0.70))
    _back(c, n)
    _after(c, n, 0.3, 0.7, (22, 15.0))
    return c


def archive_case(sk, mod):
    n = 83
    c = life.new('archive_case', n)
    c.mark(hit0=42, hit1=47)
    _back(c, 0)
    c.key(12, ease='smooth', apex=(-0.03, -0.12, 0.05), lean=(6, 0, 2), turn=(-6,), clawR=(-0.30, 1.40, 0.94), aimR=(0.82, -0.20, 0.44), head=(-0.16, 2.22, 0.46), head_rot=(26, -6, 4))
    c.key(24, ease='smooth', clawR=(-0.62, 2.30, 0.92), aimR=(0.36, 0.72, 0.52), jawR=(-0.10, 0.55, -0.80), slackR=(0.08,), clawL=(0.86, 1.34, 0.96), aimL=(0.05, -0.12, 0.96), openL=(16,))
    c.key(27, ease='smooth', apex=(-0.06, 0.08, -0.08), lean=(-6, 0, -3), turn=(-13,), head=(-0.02, 2.46, 0.36), head_rot=(-10, -10, -10))
    c.key(35, ease='smooth', clawR=(-0.44, 3.02, 0.44), aimR=(0.16, 0.90, 0.30), jawR=(0.0, 0.34, -0.94), tieR=(0.75,))
    c.key(37, ease='smooth', apex=(-0.05, 0.16, -0.16), lean=(-11, 0, -4), turn=(-15,), head=(0.06, 2.50, 0.26), head_rot=(-14, -12, -13), horn=(0.50, 2.32, -0.42), horn_rot=(-14, 0, 6))
    c.key(38, ease='smooth', clawR=(-0.42, 3.04, 0.38), aimR=(0.14, 0.92, 0.22), clawL=(1.02, 1.46, 0.80), openL=(24,))
    c.key(42, ease='in', clawR=(-0.24, 1.72, 1.80), aimR=(0.04, 0.08, 0.99), jawR=(0.0, 0.98, -0.20), tieR=(0.0,))
    c.key(46, ease='linear', clawR=(-0.18, 0.46, 1.98), aimR=(0.0, -0.22, 0.97), jawR=(0.0, 0.97, 0.20))
    c.key(47, ease='linear', clawR=(-0.18, 0.30, 1.96), aimR=(0.0, -0.12, 0.99), jawR=(0.0, 1.0, 0.07), slackR=(0.20,))
    c.key(45, ease='in', apex=(0.02, -0.10, 0.22), lean=(14, 0, 1), turn=(2,))
    c.key(50, ease='out', apex=(0.02, -0.17, 0.24), lean=(16, 0, 2), turn=(5,), clawR=(-0.18, 0.37, 1.95), aimR=(0.0, 0.03, 1.0))
    c.key(48, ease='smooth', head=(-0.18, 2.18, 0.66), head_rot=(22, 6, 8), horn=(0.36, 2.12, -0.12), horn_rot=(18, 0, -6), clawL=(1.06, 1.52, 0.62), aimL=(0.22, 0.10, 0.94))
    c.key(54, ease='smooth', clawR=(-0.18, 0.29, 1.96), aimR=(0.0, -0.10, 1.0), jawR=(0.0, 1.0, 0.05), openL=(4,))
    c.key(60, ease='smooth', clawR=(-0.18, 0.30, 1.95), aimR=(0.02, -0.09, 1.0), tieR=(0.0,), head=(-0.10, 2.02, 0.78), head_rot=(34, 2, -7), apex=(0.0, -0.14, 0.18), lean=(12, 0, 0), turn=(2,), clawL=(0.84, 1.24, 1.00), aimL=(-0.05, -0.18, 0.96))
    c.key(70, ease='smooth', tieR=(0.6,), clawR=(-0.18, 1.16, 1.40), aimR=(0.55, -0.06, 0.82), jawR=(-0.10, 0.86, 0.45), slackR=(0.14,), apex=(0.0, -0.08, 0.08), lean=(6, 0, 0), head=(-0.12, 2.20, 0.58), head_rot=(27, 1, 5), openL=(14,))
    _back(c, n)
    _after(c, n, 1.1, 0.7, (43, 6.0), 0.7, still=(30, 36, 39, 43))
    return c


def archive_clack(sk, mod):
    n = 38
    c = life.new('archive_clack', n)
    c.mark(hit0=24, hit1=30)
    _back(c, 0)
    c.key(9, ease='smooth', turn=(9,), apex=(0.04, -0.05, -0.02), lean=(1, 0, 2), head=(-0.06, 2.42, 0.36), head_rot=(9, 10, 7))
    c.key(12, ease='smooth', **ASIDE)
    c.key(14, ease='smooth', clawL=(1.26, 1.62, 0.62), aimL=(0.60, 0.22, 0.70), jawL=(0.45, 0.85, -0.3), openL=(38,), slackL=(0.12,))
    c.key(20, ease='smooth', turn=(20,), apex=(0.06, 0.01, -0.08), lean=(-4, 0, 4), clawL=(1.46, 1.58, 0.52), aimL=(0.74, 0.16, 0.60), openL=(47,), horn=(0.46, 2.26, -0.26))
    for f, deg, out, y in ((24, -42, 1.88, 1.36), (26, -18, 2.02, 1.30), (28, 5, 2.06, 1.25), (30, 27, 1.90, 1.22), (33, 38, 1.56, 1.20)):
        at, way = swung(deg, out, y, -40.0)
        c.key(f, ease='in' if f == 24 else 'linear' if f < 33 else 'out', clawL=at, aimL=way)
    c.key(26, ease='smooth', openL=(42,), jawL=(0.70, 0.62, 0.2))
    c.key(28, ease='snap', openL=(-5,))
    c.key(31, ease='out', openL=(6,))
    c.key(27, ease='in', turn=(-4,), apex=(0.0, -0.05, 0.12), lean=(7, 0, -1), head=(-0.08, 2.40, 0.48), head_rot=(12, -6, -8))
    c.key(26, ease='smooth', clawR=(-0.98, 1.82, 0.46), aimR=(-0.18, 0.34, 0.84), jawR=(-0.92, 0.22, -0.28))
    c.key(n, ease='smooth', **LINKED)
    _after(c, n, 0.6, 0.7, (24, 12.0))
    return c


def archive_clack_2(sk, mod):
    n = 34
    c = life.new('archive_clack_2', n)
    c.mark(hit0=18, hit1=24)
    c.key(0, **LINKED)
    c.key(9, ease='smooth', turn=(-22,), apex=(-0.06, 0.03, -0.07), lean=(-4, 0, -4), clawL=(0.42, 1.10, 1.16), aimL=(-0.30, -0.24, 0.90), openL=(8,))
    c.key(12, ease='smooth', clawR=(-1.56, 1.74, 0.42), aimR=(-0.84, 0.20, 0.48), jawR=(-0.50, 0.10, -0.84), head=(-0.24, 2.48, 0.36), head_rot=(6, -14, -8))
    for f, deg, out, y in ((18, 52, 1.76, 1.46), (20, 28, 1.92, 1.37), (22, 4, 1.96, 1.31), (24, -21, 1.84, 1.28), (28, -36, 1.62, 1.28)):
        at, way = swung(deg, out, y, 8.0)
        c.key(f, ease='in' if f == 18 else 'linear' if f < 28 else 'out', clawR=at, aimR=way, jawR=_flat(deg - 8.0))
    c.key(17, ease='smooth', clawL=(0.96, 1.22, 0.92), aimL=(0.10, -0.14, 0.96), jawL=(0.80, 0.60, -0.1), openL=(14,))
    c.key(21, ease='in', turn=(4,), apex=(0.0, -0.05, 0.12), lean=(7, 0, 2), head=(-0.10, 2.42, 0.48), head_rot=(11, 5, 9))
    c.key(26, ease='out', turn=(18,), apex=(0.0, -0.02, 0.10), lean=(6, 0, -3))
    c.key(n, ease='smooth', **SPENT)
    _after(c, n, 1.7, 0.7, (18, -14.0))
    return c


def archive_clack_3(sk, mod):
    n = 84
    c = life.new('archive_clack_3', n)
    c.mark(hit0=40, hit1=46)
    c.key(0, **SPENT)
    c.key(12, ease='smooth', apex=(0.0, -0.13, 0.04), lean=(5, 0, 0), turn=(5,), clawR=(-0.30, 1.40, 1.16), aimR=(0.36, -0.02, 0.92), jawR=(-0.56, 0.78, 0.22), head=(-0.14, 2.26, 0.44), head_rot=(20, 3, 4))
    c.key(14, ease='smooth', clawL=(0.94, 1.40, 0.98), aimL=(0.05, 0.10, 0.98), openL=(20,))
    c.key(26, ease='smooth', apex=(0.0, 0.10, -0.10), lean=(-7, 0, 0), turn=(-4,), clawR=(-0.66, 2.34, 0.92), aimR=(0.18, 0.80, 0.52), jawR=(-0.05, 0.52, -0.84), head=(-0.14, 2.50, 0.30), head_rot=(-6, 0, -6))
    c.key(28, ease='smooth', clawL=(0.86, 2.26, 0.96), aimL=(-0.10, 0.80, 0.52), jawL=(0.30, 0.50, -0.80), openL=(34,), horn=(0.48, 2.30, -0.40), horn_rot=(-12, 0, 4))
    c.key(36, ease='smooth', apex=(0.0, 0.16, -0.15), lean=(-11, 0, 0), turn=(3,), clawR=(-0.44, 2.86, 0.52), aimR=(0.10, 0.94, 0.26), jawR=(0.0, 0.28, -0.95), tieR=(0.75,), tieL=(0.75,), head=(-0.13, 2.54, 0.22), head_rot=(-12, 0, 5))
    c.key(37, ease='smooth', clawL=(0.62, 2.78, 0.56), aimL=(-0.10, 0.92, 0.28), openL=(28,))
    c.key(40, ease='in', clawR=(-0.22, 1.72, 1.76), aimR=(0.05, 0.10, 0.99), jawR=(0.0, 0.98, -0.16), tieR=(0.0,))
    c.key(41, ease='in', clawL=(0.30, 1.74, 1.80), aimL=(-0.08, 0.06, 0.98), jawL=(0.10, 0.96, -0.10), openL=(10,), tieL=(0.0,))
    c.key(45, ease='linear', clawR=(-0.10, 0.76, 1.92), aimR=(0.04, -0.12, 0.99), jawR=(0.0, 0.99, 0.12), slackR=(0.18,))
    c.key(46, ease='linear', clawL=(0.14, 1.02, 1.98), aimL=(-0.10, -0.40, 0.90), jawL=(0.10, 0.90, 0.40), openL=(-4,), slackL=(0.18,))
    c.key(44, ease='in', apex=(0.0, -0.08, 0.20), lean=(13, 0, 0), turn=(0,), head=(-0.16, 2.26, 0.60), head_rot=(20, 2, 3))
    c.key(47, ease='linear', clawR=(-0.10, 0.70, 1.90), aimR=(0.04, -0.05, 1.0))
    c.key(51, ease='out', apex=(0.0, -0.13, 0.20), lean=(14, 0, 0), clawR=(-0.12, 0.84, 1.86), clawL=(0.22, 1.40, 1.84), aimL=(-0.10, -0.12, 0.98), openL=(14,), horn=(0.36, 2.12, -0.14), horn_rot=(18, 0, -5))
    c.key(55, ease='smooth', clawL=(0.17, 1.08, 1.92), aimL=(-0.10, -0.38, 0.90), openL=(-3,), clawR=(-0.10, 0.74, 1.88))
    c.key(61, ease='smooth', apex=(0.0, -0.09, 0.14), lean=(9, 0, 0), turn=(-3,), tieR=(0.0,), tieL=(0.0,), clawR=(-0.12, 0.90, 1.74), aimR=(0.18, 0.0, 0.97), clawL=(0.42, 1.34, 1.66), aimL=(-0.16, -0.14, 0.96), openL=(12,), head=(-0.10, 2.20, 0.62), head_rot=(27, -3, -9))
    c.key(72, ease='smooth', tieR=(0.75,), tieL=(0.75,), clawR=(-0.16, 1.34, 1.24), aimR=(0.66, 0.0, 0.70), jawR=(-0.12, 0.72, 0.60), slackR=(0.12,), clawL=(0.66, 1.34, 1.24), aimL=(-0.24, -0.22, 0.92), jawL=(0.72, 0.66, 0.1), openL=(2,), slackL=(0.10,),
          apex=(0.0, -0.06, 0.06), lean=(5, 0, 0), head=(-0.13, 2.30, 0.48), head_rot=(20, 2, 4))
    _back(c, n)
    _after(c, n, 2.6, 0.7, (41, 5.0), 0.7, still=(29, 35, 37, 41))
    return c


def archive_reach(sk, mod):
    n = 76
    c = life.new('archive_reach', n)
    c.mark(hit0=36, hit1=44)
    _back(c, 0)
    c.key(12, ease='smooth', head=(-0.02, 2.50, 0.52), head_rot=(4, 4, 10), clawL=(0.62, 1.44, 0.96), aimL=(-0.16, 0.10, 0.98), openL=(18,), turn=(4,))
    c.key(14, ease='smooth', **ASIDE)
    c.key(27, ease='smooth', apex=(0.02, -0.10, -0.12), lean=(-7, 0, 2), turn=(13,), clawL=(0.52, 1.52, 0.66), aimL=(-0.10, 0.10, 0.98), jawL=(0.66, 0.74, 0.0), openL=(4,), slackL=(0.16,), head=(-0.10, 2.34, 0.26), head_rot=(9, 4, -7))
    c.key(31, ease='smooth', clawL=(0.50, 1.54, 0.60), horn=(0.44, 2.18, -0.44), horn_rot=(-10, 0, 5))
    c.key(36, ease='in', clawL=(0.16, 1.60, 2.88), aimL=(-0.04, 0.02, 1.0), slackL=(0.0,), openL=(26,), tieL=(0.25,))
    c.key(39, ease='out', clawL=(0.02, 1.66, 3.44), aimL=(0.0, 0.05, 1.0), openL=(34,))
    c.key(38, ease='in', apex=(0.02, 0.02, 0.22), lean=(12, 0, -1), turn=(-6,), clawR=(-0.92, 1.74, 0.34), aimR=(-0.05, 0.32, 0.92))
    c.key(40, ease='smooth', head=(-0.20, 2.46, 0.66), head_rot=(7, 4, 13), horn=(0.40, 2.20, -0.46), horn_rot=(-16, 0, -4))
    c.key(42, ease='snap', openL=(-4,))
    c.key(44, ease='smooth', clawL=(0.02, 1.64, 3.46), aimL=(0.0, 0.03, 1.0), tieL=(0.25,))
    c.key(50, ease='smooth', clawL=(0.08, 1.56, 2.90), aimL=(-0.02, 0.0, 1.0), apex=(0.02, -0.03, 0.12), lean=(7, 0, 0), turn=(-2,))
    c.key(60, ease='smooth', clawL=(0.36, 1.50, 1.60), aimL=(-0.16, 0.02, 0.98), jawL=(0.75, 0.66, 0.0), slackL=(0.16,), tieL=(0.75,), head=(-0.04, 2.38, 0.50), head_rot=(16, 8, -8), horn=(0.40, 2.22, -0.26), horn_rot=(6, 0, 0))
    c.key(64, ease='smooth', openL=(-3,), clawR=(-0.46, 1.62, 0.80), aimR=(0.68, 0.12, 0.62), jawR=(-0.50, 0.40, 0.70))
    c.key(68, ease='smooth', openL=(15,), clawL=(0.60, 1.34, 1.10), aimL=(-0.26, -0.16, 0.94))
    _back(c, n)

    def drawn(f, ch):  # (what it draws on goes out along the limb as a thickening, and comes back)
        life.swallowed(ch, 'armL', -0.1 + 1.25 * (f - 24) / 14.0, 0.20 * held(f, 24, 27, 33, 38))
        life.swallowed(ch, 'armL', 1.15 - 1.35 * (f - 43) / 20.0, 0.30 * held(f, 42, 45, 58, 64))
    c.layer(drawn)
    _after(c, n, 2.1, 0.6, (36, 6.0), 0.7, still=(24, 30, 32, 37))
    return c


def archive_thought(sk, mod):
    n, shot = 87, 48
    c = life.new('archive_thought', n)
    _back(c, 0)
    aside = dict(ASIDE, clawR=(-0.80, 1.58, 0.72), aimR=(0.05, 0.12, 0.98), jawR=(-0.95, 0.30, 0.02))
    c.key(11, ease='smooth', apex=(0.0, -0.06, -0.04), lean=(2, 0, 0), turn=(-4,), head=(-0.13, 2.26, 0.50), head_rot=(30, 2, 5), clawL=(0.42, 1.42, 0.92), aimL=(-0.62, -0.20, 0.72), jawL=(0.55, 0.80, 0.1), openL=(16,))
    c.key(13, ease='smooth', **aside)
    c.key(15, ease='smooth', clawL=(0.17, 1.24, 0.72), aimL=(-0.80, -0.26, 0.50), openL=(12,))
    c.key(17, ease='snap', openL=(1,))
    c.key(23, ease='smooth', clawL=(0.24, 1.60, 0.66), aimL=(-0.76, 0.10, 0.60), openL=(3,))
    c.key(27, ease='smooth', clawL=(0.70, 1.62, 0.78), aimL=(0.05, 0.08, 0.98), jawL=(0.80, 0.60, 0.0), openL=(22,), apex=(0.0, -0.08, -0.08), lean=(-1, 0, 0), turn=(3,))
    c.key(33, ease='smooth', clawL=(0.52, 1.40, 0.78), aimL=(-0.52, -0.10, 0.80), openL=(10,), head=(-0.10, 2.20, 0.56), head_rot=(36, 0, -6))  # (a turn given to a wheel)
    c.key(37, ease='smooth', clawL=(0.52, 1.30, 0.80), openL=(2,))
    c.key(43, ease='smooth', clawL=(0.86, 1.44, 0.84), aimL=(0.12, 0.02, 0.98), openL=(14,), head=(-0.30, 2.42, 0.22), head_rot=(6, -26, 12), apex=(0.0, -0.10, -0.12), lean=(-4, 0, 0), turn=(0,), horn=(0.48, 2.20, -0.42), horn_rot=(-8, 0, 0))
    c.key(shot, ease='smooth', head=(-0.31, 2.41, 0.20), head_rot=(6, -30, 13), apex=(0.0, -0.10, -0.12), lean=(-4, 0, 0), turn=(0,))
    c.key(shot + 4, ease='out', apex=(0.0, -0.04, -0.22), lean=(-10, 0, 0), head=(-0.30, 2.48, 0.06), head_rot=(-6, -26, 6), clawL=(0.94, 1.56, 0.74), aimL=(0.20, 0.20, 0.94), openL=(26,), horn=(0.48, 2.24, -0.54), horn_rot=(-20, 0, 4))
    c.key(shot + 5, ease='out', clawR=(-0.90, 1.70, 0.58), aimR=(-0.06, 0.24, 0.96))
    c.key(shot + 13, ease='smooth', apex=(0.0, -0.07, 0.04), lean=(5, 0, 0), head=(-0.12, 2.24, 0.48), head_rot=(28, -2, -4), clawL=(0.62, 1.52, 0.84), aimL=(-0.40, 0.0, 0.88), openL=(8,), horn=(0.40, 2.16, -0.22), horn_rot=(8, 0, -3))
    c.key(shot + 22, ease='smooth', clawL=(0.26, 1.56, 0.74), aimL=(-0.74, -0.04, 0.62), openL=(2,))
    c.key(shot + 27, ease='smooth', clawL=(0.20, 1.30, 0.78), aimL=(-0.78, -0.24, 0.54), openL=(0,), clawR=(-0.62, 1.60, 0.80), aimR=(0.40, 0.06, 0.86), jawR=(-0.80, 0.38, 0.36))
    c.key(shot + 32, ease='smooth', openL=(14,), clawL=(0.52, 1.28, 0.96), aimL=(-0.42, -0.24, 0.86))
    _back(c, n)

    def works(f, ch):
        up = held(f, 19, 33, 62, 73)
        up += 0.06 * bump(f, 30, 38) - 0.05 * bump(f, shot, shot + 7)
        spun = 55.0 * smooth(20, 34, f) + 575.0 * smooth(33, 60, f) + 90.0 * smooth(56, 76, f)
        life.works(ch, f, max(0.0, up), spun)  # (two whole turns of the one wheel, one of the other: they come to rest as they lay)
        ch.add('mirror', life.rig_.AXES[0][:, 0] * (11.0 * up - 9.0 * rung(f - shot, 16.0, 6.0) * (f > shot)))
        ch.add('flap0', life.lifted(0, 128.0 * held(f, 15.5, 24, shot + 20, shot + 28) + 9.0 * rung(f - 24, 13.0, 6.0) * (1.0 - smooth(40, 46, f))))
        life.shivers(ch, f, 0.25 * held(f, 36, 44, 47, 48) + 0.7 * held(f, shot, shot + 1, shot + 5, shot + 14))
        ch.add('morph_breathe', (0.8 * held(f, 26, 42, 48, 54) - 0.6 * bump(f, shot, shot + 18),))
    c.layer(works)
    _after(c, n, 0.9, 0.45, (shot, 5.0), 0.7, still=(38, 43, 47, 51))
    c.mark(loose=shot)
    return c


def clips(sk, mod):
    return [make(sk, mod) for make in (archive_nip, archive_case, archive_clack, archive_clack_2, archive_clack_3, archive_reach, archive_thought)]
