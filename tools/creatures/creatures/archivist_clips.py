"""
The archivist standing and struck (docs/creature_models/yithian_archivist.md). Standing, he reads what is before him against what he carries: the globe is
drawn out to whatever moved, brought back over the case, and tilted; the nippers click a remark, and the case is turned a little to the light to
be read; the pen writes. Struck, "he shields the case and not himself": it is drawn in against his cone whichever way the blow comes, and the
free limb is put before it. Invented to fit, and listed on the sheet.
"""

from __future__ import annotations

from math import sin

import numpy as np

import archivist_life as life
from archivist_life import CARRIED as AT, IN, bump, held, rung, smooth

STOOD = 288  # the idle's frames
GLOBE = np.asarray(AT['head'])
LOOKS = ((0, (0.0, 0.0, 0.0), (13, 0, 0)), (34, (0.02, -0.10, 0.06), (24, 5, 6)), (74, (0.03, -0.11, 0.08), (26, -5, -5)), (98, (0.10, 0.08, 0.08), (3, 20, 8)),
         (138, (0.13, 0.05, 0.12), (5, 26, 14)), (164, (-0.03, 0.09, 0.02), (0, -4, -3)), (190, (-0.13, 0.04, 0.06), (6, -22, -11)), (222, (-0.14, 0.00, 0.10), (9, -25, -16)),
         (254, (-0.02, -0.09, 0.05), (22, -2, 3)))


def idle(sk, mod):
    n = STOOD
    c = life.new('idle', n, loop=True)
    at, way = np.asarray(AT['clawR']), np.asarray(AT['aimR'])
    for f, by, turn in LOOKS:
        c.key(f, ease='smooth', head=GLOBE + by, head_rot=turn)
    for f, by, to, jaw in ((0, (0, 0, 0), (0, 0, 0), AT['jawR']), (30, (0.02, 0.03, 0.05), (0.0, 0.06, 0.06), (-0.20, 0.72, 0.66)), (78, (0.03, 0.02, 0.06), (0.0, 0.08, 0.08), (-0.20, 0.78, 0.58)),
                           (104, (0, -0.02, 0), (0, 0, 0), AT['jawR']), (182, (-0.02, 0.0, -0.02), (0, -0.04, 0), (-0.20, 0.36, 0.91)), (250, (0.02, 0.03, 0.04), (0.0, 0.05, 0.05), (-0.20, 0.66, 0.72))):
        c.key(f, ease='smooth', clawR=at + by, aimR=way + to, jawR=jaw)
    for f, by, to in ((0, (0, 0, 0), (0, 0, 0)), (92, (0.0, 0.02, 0.0), (0, 0.05, 0)), (116, (0.02, 0.22, 0.10), (0.10, 0.38, 0.0)), (146, (0.04, 0.24, 0.12), (0.16, 0.42, 0.0)), (176, (0, -0.02, -0.04), (0, -0.05, 0))):
        c.key(f, ease='smooth', clawL=np.asarray(AT['clawL']) + by, aimL=np.asarray(AT['aimL']) + to)
    w = life.looped(n)

    def stands(f, ch):
        beat = w(f)
        life.stirs(ch, beat, 0.85)
        life.creeps(ch, 3.0 * f / n, 0.30)
        read = bump(f, 10, 98) + bump(f, 226, 286)
        ch.add('apex', (0.04 * bump(f, 86, 160) - 0.04 * bump(f, 172, 246), -0.02 * read, 0.04 * read))
        ch.add('turn', (5.0 * bump(f, 86, 160) - 5.0 * bump(f, 172, 246),))
        ch.add('horn', (0.05 * bump(f, 80, 170), 0.05 * bump(f, 90, 200), -0.06 * bump(f, 90, 200)))
        life.clicks(ch, 'L', f, (118, 125, 139, 204, 212), 22.0)
        life.swallowed(ch, 'neck', 1.15 - 1.4 * ((f - 170) / 60.0), 0.16 * held(f, 170, 180, 220, 230))
        life.swallowed(ch, 'horn', 1.15 - 1.4 * ((f - 50) / 70.0), 0.18 * held(f, 50, 60, 110, 120))
        life.bags(ch, beat, 1.0)
        life.writes(ch, f, held(f, 14, 34, 82, 96) + held(f, 232, 246, 274, 286))
    c.layer(stands)
    return c


def _struck(name, thrown, tips, wrung, seed, snatched, guard):
    """A wound: how the cone's top is thrown by it, how it tips and is wrung, how far in each limb is snatched, and where the free nipper goes to cover
    the case."""
    def make(sk, mod):
        n = 22
        c = life.new(name, n)

        def layer(f, ch):
            share = 1.0 - smooth(n - 9, n, f)
            hit, late = rung(f, 21.0, 8.0) * share, rung(f - 1.6, 20.0, 8.5) * share
            ch.add('apex', hit * np.asarray(thrown, float))
            ch.add('lean', late * np.asarray(tips, float))
            ch.add('turn', (hit * wrung,))
            ch.add('morph_breathe', (-0.8 * hit,))
            for i, (place, much) in enumerate(snatched.items()):
                pull = much * held(f - 0.7 * i, 0.0, 3.5, 8.0, n - 2.0) * (1.0 + 0.08 * sin(1.5 * f + i))
                at = ch.v(place)
                ch[place] = at + (IN[place] - at) * pull
            cover = held(f, 1.0, 5.5, 10.0, n - 1.0)
            ch['clawL'] = ch.v('clawL') * (1.0 - cover) + np.asarray(guard, float) * cover
            ch.add('aimL', cover * np.array([-0.75, 0.25, -0.25]))
            ch.add('aimR', late * np.array([0.0, 0.18, -0.12]))
            ch.add('head_rot', late * np.array([-12.0 * np.sign(thrown[2] or 1.0), 1.2 * wrung, 12.0 * np.sign(thrown[0] or 0.6)]) + cover * np.array([10.0, 0.0, 0.0]))
            ch.add('horn_rot', rung(f - 2.6, 19.0, 9.0) * share * np.array([16.0, 0.0, -14.0]))
            ch.add('flare', (-22.0 * held(f, 0, 3, 7, n - 2),))
            ch.add('openL', (18.0 * rung(f - 1.0, 14.0, 7.0) * share - 6.0 * cover,))
            life.feelers(ch, life.passing(f, seed), 0.0, spread=30.0 * held(f, 0.5, 4, 7, n - 2))
            life.flowers(ch, life.passing(f, seed), 0.0, open_=-0.22 * held(f, 0, 3, 8, n - 2), droop=20.0 * late)
            life.shivers(ch, f, 0.8 * held(f, 0, 2, 5, n - 4))
            life.creeps(ch, f / 16.0, 0.5 * bump(f, 0, n), way=float(np.degrees(np.arctan2(thrown[0], thrown[2]))))
            life.bags(ch, life.passing(f, seed), 0.0, swing=13.0 * abs(rung(f - 2.0, 24.0, 9.0)) * share, side=-14.0 * np.sign(thrown[0] or 0.4) * rung(f - 1.5, 22.0, 9.0) * share,
                      flap=16.0 * bump(f, 3, n))
        c.layer(layer)
        c.layer(life.lived(n, seed, 0.6, 3.0, 6.0))
        return c
    return make


hurt_front = _struck('hurt_front', (0.03, -0.05, -0.25), (-8.0, 0.0, 3.0), 7.0, 0.4, {'clawR': 0.95, 'head': 0.75, 'horn': 0.50}, (0.24, 1.72, 1.12))
hurt_back = _struck('hurt_back', (-0.02, -0.04, 0.22), (9.0, 0.0, -3.0), -6.0, 1.3, {'horn': 0.95, 'clawR': 0.45, 'head': 0.60}, (0.34, 1.52, 1.10))
hurt_left = _struck('hurt_left', (-0.24, -0.04, -0.04), (0.0, 0.0, 9.0), -14.0, 2.2, {'clawR': 0.75, 'horn': 0.75, 'head': 0.55}, (0.52, 1.66, 0.96))
hurt_right = _struck('hurt_right', (0.23, -0.04, -0.04), (0.0, 0.0, -9.0), 14.0, 3.1, {'clawR': 0.95, 'head': 0.75, 'horn': 0.45}, (0.10, 1.70, 1.14))


def stagger(sk, mod):
    """His poise broken: the top of him sinks and rolls round, the free nipper falls to the floor and holds him up there, and the case, which slid
    down with it, is caught against his cone; then he gathers himself, and looks to the case before anything."""
    n = 34
    c = life.new('stagger', n)
    names = ('apex', 'lean', 'turn', 'head', 'head_rot', 'horn', 'horn_rot', 'clawL', 'aimL', 'clawR', 'aimR', 'jawR', 'openL', 'openR')
    c.key(0, **{k: AT[k] for k in names})
    c.key(5, ease='out', apex=(0.06, 0.03, -0.28), lean=(-12, 0, -5), turn=(12,), head=(-0.22, 2.58, -0.06), head_rot=(-22, 14, -14))
    c.key(7, ease='out', clawL=(0.98, 1.86, 0.72), aimL=(0.35, 0.70, 0.60), openL=(34,), clawR=(-0.20, 1.74, 0.66), aimR=(0.90, 0.30, 0.20))
    c.key(8, ease='out', horn=(0.52, 2.18, -0.58), horn_rot=(-28, 0, 16))
    c.key(14, ease='smooth', apex=(-0.13, -0.27, 0.12), lean=(9, 0, 8), turn=(-9,), head=(-0.40, 2.08, 0.84), head_rot=(32, -14, 20))
    c.key(16, ease='smooth', clawL=(1.02, 0.34, 1.10), aimL=(0.05, -0.80, 0.55), openL=(22,), horn=(0.42, 2.00, -0.12), horn_rot=(20, 0, -8))
    c.key(17, ease='smooth', clawR=(-0.16, 1.20, 1.00), aimR=(0.90, -0.28, 0.30), jawR=(-0.10, 0.20, 0.97))
    c.key(23, ease='smooth', apex=(0.05, -0.13, 0.0), lean=(4, 0, -4), turn=(5,), head=(-0.10, 2.26, 0.60), head_rot=(30, 6, -8), clawL=(0.96, 0.56, 1.10), openL=(10,))
    c.key(25, ease='smooth', clawR=(-0.12, 1.42, 0.98), aimR=(0.92, 0.00, 0.34), jawR=(-0.20, 0.70, 0.68))
    c.key(n, ease='smooth', **{k: AT[k] for k in names})

    def reels(f, ch):
        life.shivers(ch, f, 0.8 * held(f, 0, 3, 8, 18))
        life.creeps(ch, f / 13.0, 0.9 * held(f, 0, 6, 20, n), way=180.0 * held(f, 0, 1, 12, 16))
        on = 1.0 - smooth(24, n, f)
        life.feelers(ch, life.passing(f, 0.7), 0.0, spread=28.0 * rung(f, 30.0, 14.0) * on)
        life.flowers(ch, life.passing(f, 0.7), 0.0, droop=24.0 * rung(f - 2.0, 26.0, 13.0) * on)
        ch.add('flare', (16.0 * rung(f - 2.0, 24.0, 14.0) * on,))
        ch.add('morph_breathe', (-0.7 * bump(f, 4, 24),))
        life.bags(ch, life.passing(f, 0.7), 0.0, swing=16.0 * bump(f, 6, 26) + 7.0 * bump(f, 20, n), side=12.0 * rung(f - 3.0, 26.0, 13.0) * on, flap=26.0 * bump(f, 5, 24))
        life.works(ch, f, 0.12 * bump(f, 6, 26), 40.0 * smooth(4, 26, f) * on)
    c.layer(reels)
    c.layer(life.lived(n, 0.7, 0.7, 5.0, 8.0))
    return c


def evade(sk, mod):
    """He does not draw in as his soldiers do: he bows over the case, lays the free nipper across it, and goes so, bent round it, with the bags
    streaming; then comes up past upright, and looks whether it is whole."""
    n = 26
    c = life.new('evade', n)
    names = ('apex', 'lean', 'turn', 'head', 'head_rot', 'horn', 'horn_rot', 'clawL', 'aimL', 'jawL', 'clawR', 'aimR', 'openL')
    c.key(0, **{k: AT[k] for k in names})
    c.key(5, ease='out', apex=(0.02, -0.17, 0.10), lean=(13, 0, 2), turn=(-8,), clawR=(-0.10, 1.32, 0.90), aimR=(0.95, -0.12, 0.26))
    c.key(6, ease='out', head=(-0.20, 2.16, 0.60), head_rot=(30, -10, -7), clawL=(0.56, 1.72, 0.96), aimL=(-0.86, 0.02, 0.44), jawL=(0.30, 0.76, 0.50), openL=(3,))
    c.key(8, ease='out', horn=(0.40, 1.98, -0.58), horn_rot=(-34, 0, 10))
    c.key(12, ease='smooth', apex=(-0.06, -0.21, 0.08), lean=(12, 0, -7), turn=(9,), head=(-0.08, 2.12, 0.64), head_rot=(33, 8, 9))
    c.key(14, ease='smooth', clawR=(-0.06, 1.30, 0.92), clawL=(0.54, 1.68, 1.00), horn=(0.32, 2.02, -0.50), horn_rot=(-26, 0, -9))
    c.key(19, ease='smooth', apex=(0.02, 0.05, -0.05), lean=(-4, 0, 3), turn=(2,), clawL=(0.86, 1.36, 0.92), aimL=(-0.10, -0.12, 0.98), openL=(17,))
    c.key(21, ease='smooth', head=(-0.16, 2.44, 0.40), head_rot=(18, -8, 6), horn=(0.42, 2.26, -0.24), horn_rot=(8, 0, 5))
    c.key(n, ease='smooth', **{k: AT[k] for k in names})

    def goes(f, ch):
        low = held(f, 0, 5, 13, 21)
        ch.add('morph_breathe', (-0.6 * low + 0.7 * bump(f, 14, n),))
        ch.add('flare', (-18.0 * low + 14.0 * bump(f, 15, n),))
        life.creeps(ch, f / 7.5, 1.2 * held(f, 0, 3, 14, 23), way=180.0)
        life.feelers(ch, life.passing(f, 2.0, 3.0), 0.4 * low, spread=16.0 * bump(f, 3, 15) - 12.0 * bump(f, 13, n), ahead=-9.0 * low)
        life.flowers(ch, life.passing(f, 2.0), 0.0, droop=22.0 * bump(f, 3, 16) - 13.0 * bump(f, 14, n))
        life.bags(ch, life.passing(f, 2.0), 0.0, swing=17.0 * bump(f, 2, 17) + 8.0 * bump(f, 14, n), side=10.0 * sin(f * 0.5) * held(f, 2, 6, 16, n), flap=20.0 * bump(f, 3, 20))
    c.layer(goes)
    c.layer(life.lived(n, 1.9, 0.5, 4.0, 7.0))
    return c


def clips(sk, mod):
    return [make(sk, mod) for make in (idle, hurt_front, hurt_back, hurt_left, hurt_right, stagger, evade)]
