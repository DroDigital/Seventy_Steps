"""
Rhan-Tegoth when he stands, and when he is struck (docs/creature_models/rhan_tegoth.md, Phase 18b). In the first half he is still at his meal:
the proboscis goes down to the hide the central pair holds up to it, draws at one place and then at another, the swallows go up it, and between
times the head comes up and all three eyes are on you. In the second there is nothing in his claws: he stands on all six with his coat on end,
shifts his weight from claw to claw, casts about with the proboscis, and sways. Struck, it goes through him as through a skin of water: the
wound's side is driven in, the far side bulges after, his head is thrown, the nearest limb snatched off the ground, and the coat goes over
him like grass. Invented to fit, and listed on the sheet.
"""

from __future__ import annotations

from math import cos, pi, sin, tau

import numpy as np

import rhan_tegoth_life as life
from keykit import Clip
from motion import wander
from rhan_tegoth_gait import lifted
from rhan_tegoth_life import FORE, HIND, MID, bump, held, rung, smooth
from rhan_tegoth_rig import LIMBS

FED = 360  # the first half's idle: two bouts at the hide, and two looks at you
BOUTS = ((0, 118, 0.13), (176, 306, -0.15))  # from when to when the proboscis is at the hide, and where along it (metres, his left)
LOOKS = ((0, (9, 3, 1)), (20, (17, 6, 3)), (100, (18, 3, -2)), (126, (-3, -5, -3)), (150, (-5, -14, -7)), (172, (2, -8, -3)), (196, (17, -7, -3)), (290, (18, -4, 2)), (316, (-4, 7, 3)),
         (340, (-3, 13, 6)))


def _track(n, keys):
    t = Clip('look', n, loop=True)
    for f, v in keys:
        t.key(f, ease='smooth', look=v)
    return lambda f: t.at(f % n).v('look')


def idle(sk, mod):
    n = FED
    c = Clip('idle', n, loop=True, base=life.rest(0))
    looks = _track(n, LOOKS)

    def stands(f, ch):
        u = (f / n) % 1.0
        look, late, last = looks(f), looks(f - 12), looks(f - 26)
        ch['look'] = look + (1.4 * wander(u, 9, 0.2), 1.8 * wander(u, 7, 1.4), 1.6 * wander(u, 6, 2.2))
        ch.add('root_rot', (0.12 * late[0] + 1.0 * wander(u, 4, 0.4), 0.30 * late[1] + 2.0 * wander(u, 3, 1.1), 0.35 * late[2] + 2.2 * wander(u, 3, 2.0)))
        ch.add('low', (1.2 * wander(u - 0.02, 4, 0.4), -0.25 * last[1], -0.5 * last[2]))
        ch.add('breast', (0.15 * late[0], 0.10 * late[1], 0.0))
        ch.add('root', (0.030 * wander(u, 3, 1.7), 0.010 * wander(u, 5, 0.9), 0.022 * wander(u, 3, 2.8)))
        feeds = 0.0
        for a, z, where in BOUTS:
            for lap in (0, n):  # (the first bout begins before the loop does)
                g = f - lap
                on = held(g, a - 14, a + 14, z - 18, z + 4)
                if on > feeds:
                    feeds = on
                    t = (g - a) / (z - a)
                    at = np.array([where + 0.10 * sin(2.2 * t) * np.sign(where), 1.225 + 0.030 * sin(tau * 2 * t), 1.545])
                    ch['prob_at'] = at
                    for k in range(4):  # (four swallows a bout, each quicker than the last)
                        s = (t - (0.20, 0.42, 0.60, 0.76)[k]) / (0.20 - 0.02 * k)
                        if -0.15 < s < 1.15:
                            life.swallowed(ch, s, 0.24)
                            ch.add('prob_long', (-0.030 * bump(s, -0.15, 0.4),))
                            ch.add('sag', (-0.020 * bump(s, -0.15, 0.6),))
                            life.swell(ch, 'breast', 0.030 * bump(s, 0.7, 1.15))
        ch['prob_on'] = np.array([feeds])
        ch.add('prob_long', (0.10 * feeds,))
        ch.add('thrust', (0.05 * feeds,))
        ch.add('morph_ahead', (0.45 * feeds,))
        life.sniffs(ch, u, 8, 0.9, 1.0 - 0.8 * feeds)
        life.wave_down(ch, 4.0 + 3.0 * (1.0 - feeds), 7.0 * (1.0 - 0.6 * feeds), 7 * u)
        for i, s in enumerate(MID):  # (it is lifted to the mouth, and turned in the claws)
            up = held((f + 5 * i) % n if (f + 5 * i) % n < n - 20 else (f + 5 * i) % n - n, -12, 16, 100, 130) + held(f + 5 * i, 166, 194, 288, 320)
            ch.add('claw' + s, (0.018 * wander(u, 5, 1.0), 0.135 * up + 0.020 * wander(u, 6, 0.3 + i), -0.075 * up + 0.020 * wander(u, 5, 1.5 + i)))
            ch.add('aim' + s, (0.0, 0.10 * up, 0.0))
        ch.add('twist', (9.0 * wander(u, 5, 0.6),))
        ch.add('sag', (0.018 * wander(u, 6, 1.9),))
        life.works(ch, 4 * u, 4.0, MID)
        life.breath(ch, 5 * u, 0.026)
        life.stirs(ch, 5 * u, 0.9)
        life.winds(ch, 4 * u, 12.0)
        life.stares(ch, u, 9, 0.5, 1.0)
        life.writhes(ch, 3 * u, 0.045)
        for i, name in enumerate(('comb', 'combT', 'combB')):
            ch.add(name, (1.6 * wander(u, 5, i), -0.10 * late[1] + 1.8 * wander(u, 4, 1.0 + i), 1.2 * wander(u, 4, 2.0 + i)))
        ch.add('gill', (3.0 * wander(u, 5, 0.2) - 4.0 * feeds,))
        for s, (a, z) in (('fR', (128, 156)), ('fL', (312, 338)), ('hL', (150, 174))):  # (a claw taken up, and set down where it was)
            _shifts(ch, f, s, a, z)
    c.layer(stands)
    for s, a, z in (('fR', 157, n + 127), ('fL', 339, n + 311), ('hL', 175, n + 149), ('hR', 0, n)):
        c.plant('claw' + s, a, z)
    c.mark(snd_suck=[a + 6 for a, _, _ in BOUTS])  # (he goes back to his meal)
    return c


def _shifts(ch, f, s, a, z, far=0.10):
    """One claw picked up between two frames, and set down again."""
    t = (f - a) / (z - a)
    if 0.0 < t < 1.0:
        ch.add('claw' + s, life.sided(s, far * bump(t, 0.0, 1.0), 0.15 * bump(t, 0.0, 1.0) ** 0.8, 0.09 * sin(tau * t) * bump(t, 0.0, 1.0)))
        lifted(ch, s, t, 0.6)


STANDS = 264  # the second half's idle
CASTS = ((0, (0, 0, 0)), (26, (4, -17, -7)), (62, (6, -21, -9)), (84, (-8, -4, 2)), (118, (-9, 2, 5)), (142, (3, 18, 8)), (186, (7, 23, 10)), (212, (12, 6, 0)), (238, (10, 0, -3)))
SHIFTS = (('fL', 20, 46), ('hR', 36, 60), ('mR', 78, 104), ('fR', 138, 164), ('hL', 152, 176), ('mL', 206, 232))


def idle_1(sk, mod):
    n = STANDS
    c = Clip('idle@1', n, loop=True, base=life.rest(1))
    looks = _track(n, CASTS)

    def stands(f, ch):
        u = (f / n) % 1.0
        look, late, last = looks(f), looks(f - 11), looks(f - 24)
        ch['look'] = look + (2.0 * wander(u, 8, 0.2), 2.2 * wander(u, 7, 1.4), 2.0 * wander(u, 5, 2.2))
        ch.add('root', (0.0042 * late[1] + 0.030 * wander(u, 4, 1.7), 0.022 * wander(u, 6, 0.9), 0.035 * wander(u, 4, 2.8)))
        ch.add('root_rot', (0.20 * late[0] + 1.6 * wander(u, 5, 0.4), 0.42 * late[1] + 2.2 * wander(u, 4, 1.1), 0.50 * late[2] + 2.6 * wander(u, 4, 2.0)))
        ch.add('low', (1.8 * wander(u - 0.02, 5, 0.4), -0.32 * last[1], -0.55 * last[2]))
        ch.add('breast', (0.2 * look[0], 0.10 * look[1], 0.0))
        life.breath(ch, 6 * u, 0.034)
        life.stirs(ch, 7 * u, 1.15)
        life.winds(ch, 6 * u, 17.0)
        life.sniffs(ch, u, 8, 0.4, 1.35)
        life.wave_down(ch, 7.0, 10.0, 7 * u)
        life.stares(ch, u, 8, 1.5, 1.2)
        life.writhes(ch, 4 * u, 0.070)
        life.works(ch, 5 * u, 11.0, ('fL', 'mR', 'fR', 'mL'))
        for i, name in enumerate(('comb', 'combT', 'combB')):
            ch.add(name, (2.4 * wander(u, 6, i), -0.16 * late[1] + 2.4 * wander(u, 5, 1.0 + i), 1.6 * wander(u, 5, 2.0 + i)))
        ch.add('locks', (6.0 * wander(u, 5, 0.8),))
        for s, a, z in SHIFTS:
            _shifts(ch, f, s, a, z, 0.12)
    c.layer(stands)
    for s, a, z in SHIFTS:
        c.plant('claw' + s, z + 1, n + a - 1)
    return c


def _struck(name, stage, moved, thrown, head, snatched, flung, combed, squeezed, nose, seed):
    """A wound: `moved` and `thrown` how the globe is driven and turned, `head` how the head is flung after it, `snatched` {limb: the way its
    claw is caught off the ground}, `flung` {limb: how a limb that carries nothing is thrown}, `combed` the way the coat goes, `squeezed` how the
    globe is pressed (wide, high, deep), `nose` the proboscis (up, to his left)."""
    def make(sk, mod):
        n = 28
        c = Clip(name, n, base=life.rest(stage))

        def goes(f, ch):
            share = 1.0 - smooth(n - 10, n, f)
            hit = rung(f, 24.0, 7.5) * share
            ch.add('root', hit * np.asarray(moved, float))
            ch.add('root_rot', hit * np.asarray(thrown, float))
            ch.add('breast', 0.6 * rung(f - 1.5, 22.0, 8.0) * share * np.asarray(thrown, float))
            ch.add('low', -0.7 * rung(f - 3.0, 25.0, 9.0) * share * np.asarray(thrown, float))
            ch.add('look', rung(f - 2.0, 25.0, 8.5) * share * np.asarray(head, float))
            ch.add('level', (-0.35 * held(f, 0, 3, 11, 23),))
            for i, bone in enumerate(('breast', 'root', 'low')):
                life.swell(ch, bone, rung(f - 1.3 * i, 19.0, 8.0) * share * np.asarray(squeezed, float) * (-1.0 if i == 2 else 1.0))
            for i, fur in enumerate(('combT', 'combM', 'combB', 'combH')):
                ch.add(fur, rung(f - 1.0 - 1.3 * i, 26.0, 9.0) * share * np.asarray(combed, float))
            for i, (s, way) in enumerate(snatched.items()):
                t = (f - 0.8 * i) / (n * 0.66)
                if 0.0 < t < 1.0:
                    e = bump(t ** 0.62, 0.0, 1.0)
                    ch.add('claw' + s, e * np.asarray(way, float))
                    ch.add('curl' + s, (0.55 * e,))
                    ch.add('jaw' + s, (30.0 * e,))
                    ch.add('aim' + s, (0.0, 0.15 * e, -0.45 * e))
            for i, (s, way) in enumerate(flung.items()):
                late = rung(f - 1.5 - i, 22.0, 8.0) * share
                ch.add('claw' + s, late * np.asarray(way, float))
                ch.add('curl' + s, (0.30 * late,))
                ch.add('jaw' + s, (6.0 * abs(late),))
            ch.add('prob', rung(f - 2.5, 20.0, 9.0) * share * np.asarray(nose, float))
            life.wave_down(ch, 16.0 * held(f, 1, 5, 10, 25), 12.0 * held(f, 1, 5, 10, 25), f / 15.0)
            ch.add('prob_long', (-0.05 * held(f, 0, 4, 9, 22),))
            for i in range(3):  # (the eyes shrink into their folds, and come out again: he does not blink)
                ch.add(f'sink{i}', (0.030 * held(f - 0.8 * i, 0, 3, 8, 20),))
                ch.add(f'morph_lid{i}', (0.45 * held(f - 0.8 * i, 0, 3, 8, 20),))
            ch.add('gill', (26.0 * rung(f - 1.5, 17.0, 9.0) * share,))
            ch.add('morph_gill', (0.5 * held(f, 1, 5, 10, 24),))
            ch.add('locks', (34.0 * rung(f - 2.0, 23.0, 9.0) * share,))
            for k in range(8):
                ch.add(f'lock{k}', (0.0, (16.0 + 5.0 * sin(1.9 * k)) * np.sign(moved[0] or 1.0) * rung(f - 2.0 - 0.3 * k, 24.0, 8.5) * share))
            ch.add('morph_ahead', (-0.22 * held(f, 0, 4, 9, 24),))
            if stage == 0:
                ch.add('twist', (26.0 * rung(f - 2.0, 20.0, 9.0) * share,))
                ch.add('sag', (0.05 * rung(f - 2.5, 18.0, 8.0) * share,))
        c.layer(goes)
        c.layer(life.alive(n, 0.9, seed, beat=17.0))
        for s in LIMBS:
            if s not in snatched and s not in flung:
                c.plant('claw' + s, 0, n)
        return c
    return make


HELD = {'mL': (0.05, -0.07, -0.10), 'mR': (0.03, 0.05, -0.12)}  # the hands with his meal in them
FROM = {  # by the side the wound comes from
    'front': dict(moved=(0.03, -0.04, -0.13), thrown=(-9, 3, 2), head=(-17, 6, 5), combed=(-15, 4, 0), squeezed=(0.05, 0.03, -0.10), nose=(34, -16)),
    'back': dict(moved=(-0.02, -0.05, 0.13), thrown=(10, -3, -2), head=(16, -7, -4), combed=(16, -3, 3), squeezed=(0.05, 0.03, -0.09), nose=(-24, 12)),
    'left': dict(moved=(-0.13, -0.03, -0.02), thrown=(-1, 7, 10), head=(-3, 19, 14), combed=(0, 5, 15), squeezed=(-0.09, 0.04, 0.05), nose=(10, 32)),
    'right': dict(moved=(0.13, -0.03, 0.01), thrown=(2, -8, -10), head=(4, -21, -12), combed=(3, -4, -16), squeezed=(-0.09, 0.05, 0.04), nose=(-8, -34)),
}
SNATCH = ({'front': {'fR': (0.10, 0.20, -0.16)}, 'back': {'hL': (-0.08, 0.17, 0.16)}, 'left': {'fL': (-0.16, 0.19, -0.05)}, 'right': {'hR': (0.15, 0.17, 0.06), 'fR': (0.10, 0.13, -0.06)}},
          {'front': {'fL': (-0.08, 0.24, -0.18), 'mR': (0.08, 0.12, -0.10)}, 'back': {'hR': (0.08, 0.20, 0.18), 'mL': (-0.06, 0.12, 0.10)}, 'left': {'mL': (-0.24, 0.22, 0.02), 'hL': (-0.10, 0.13, 0.05)},
           'right': {'mR': (0.25, 0.23, 0.0), 'fR': (0.12, 0.15, -0.08)}})


def hurts(sk, mod):
    out = []
    for stage in (0, 1):
        for i, (side, how) in enumerate(FROM.items()):
            name = f'hurt_{side}' + ('@1' if stage else '')
            out.append(_struck(name, stage, snatched=SNATCH[stage][side], flung=HELD if stage == 0 else {}, seed=0.37 * i + 1.1 * stage, **how)(sk, mod))
    return out


def clips(sk, mod):
    return [idle(sk, mod), idle_1(sk, mod), *hurts(sk, mod)]
