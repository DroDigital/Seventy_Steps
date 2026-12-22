"""
Hypnos's carried clips (docs/creature_models/hypnos.md). The sleeper stands as a statue stands, his weight a little on one leg, the eyes
half shut and slowly falling to, the head inclined by some degree and back; he drifts more than he walks, his long low steps trailing
their toes and the hands left behind in the air. From half his life he is "frantic in his fear": his head goes up and over his shoulder to
the sky, "as if hunted by some monstrous thing therein"; he goes bent and quick, his hands before him. What both phases play is made for
each (`staged`); his blows are hypnos_blows.py and hypnos_light.py, his wounds and what befalls him hypnos_fall.py.
"""

from __future__ import annotations

from math import cos, sin, tau

import numpy as np

import biped
import biped_gait as gaitkit
from hypnos_ways import arms, face, hand, lived, palms, smooth, staged, standing, strung, swayed, swept
from keykit import Clip


def swung(s, forward, out=0.0):
    import hypnos as made
    return biped.swung(made, s, forward, out)


def _bump(f, a, top, b, period):
    """Up from `a` to `top` and down again to `b`, round the loop."""
    g = (f - a) % period
    up, down = top - a, b - top
    return smooth(0.0, up, g) if g < up else 1.0 - smooth(0.0, down, g - up)


def idle_asleep(sk, mod):
    """Asleep on his feet: he sways as weed does in deep water, the head sinks and comes up again, a hand drifts out from his side and
    then the other; and once in the round his right is drawn up by the wrist, as if something in the dream had it, hangs, and is let go."""
    n = 420
    c = Clip('idle', n, loop=True, base=mod.base(sk))
    home = _hung(mod, sk, 'R')

    def up(out, high, ahead):
        return arms(R=(-home[0] + out, home[1] + high, home[2] + ahead))
    led_ = palms(mod, sk, up(0.045, 0.070, 0.060), R=((0.3, 0.1, -0.9), (0.0, -1.0, -0.2)))
    held = palms(mod, sk, up(0.105, 0.185, 0.185), R=((0.2, -0.2, -0.9), (0.0, -1.0, 0.1)))
    hangs = palms(mod, sk, up(0.125, 0.200, 0.180), R=((0.3, -0.4, -0.8), (-0.1, -0.9, 0.3)))
    drops = palms(mod, sk, up(0.030, 0.050, 0.045), R=((0.6, 0.3, -0.6), (0.0, -0.9, 0.5)))
    limp, open_, ease = hand('R', curl=16, thumb=8), hand('R', curl=-6, thumb=2, spread=6), hand('R', curl=2, thumb=4, spread=2)
    rest = {**up(0.0, 0.0, 0.0), 'wristR': np.zeros(3), **ease}
    beats = [
        (0, 'smooth', rest), (206, 'linear', rest),
        (232, 'smooth', {**led_, **limp}), (258, 'smooth', held), (292, 'smooth', {**hangs, **open_}), (307, 'smooth', held),  # it has him by the wrist
        (318, 'in', {**drops, **limp}), (331, 'out', {**up(0.030, -0.012, -0.022), 'wristR': np.zeros(3)}), (352, 'smooth', rest),  # and lets go
    ]
    for f, ease_, pose in beats:
        c.key(f, ease=ease_, **pose)
    drowse = [(0, 'smooth', 0, 0, 0.45), (112, 'smooth', 3.0, 7.0, 0.80), (146, 'smooth', 0.5, 0.0, 0.42), (288, 'smooth', 3.5, 8.0, 0.95),
              (312, 'linear', 3.8, 8.5, 0.98), (334, 'smooth', -1.0, -2.5, 0.35), (372, 'smooth', 0.0, 0.5, 0.45)]
    for f, ease_, neck, head, lids in drowse:
        c.key(f, ease=ease_, neck=(neck, 0.0, 0.0), head=(head, 0.0, 0.0), morph_lids=(lids,), morph_furl=(max(0.0, 1.2 * (lids - 0.45)),))

    def drifts(f, ch):
        a, b, late = _bump(f, 44, 116, 196, n), _bump(f, 352, 398, 44 + n, n), _bump(f, 60, 134, 214, n)
        ch.add('hangL', (0.046 * a + 0.022 * b, 0.034 * a + 0.018 * b, 0.030 * a - 0.024 * b))
        ch.add('wristL', (-16.0 * late + 12.0 * b, 0.0, 9.0 * late))
        right = _bump(f, -30, 30, 104, n)
        ch.add('hangR', (-0.036 * right, 0.030 * right, -0.030 * right))
        ch.add('wristR', (14.0 * _bump(f, -14, 46, 120, n), 0.0, -7.0 * right))
        for s, seed in (('L', 118.0), ('R', 34.0)):  # each finger lifted after the one before it
            ch['fingers' + s] = ch.v('fingers' + s,
                                     np.zeros(4)) - np.array([13.0 * _bump(f, seed - 66 + 13 * i, seed + 13 * i, seed + 80 + 13 * i,
                    n) for i in range(4)])
    c.layer(drifts)
    return standing(swayed(lived(c, mod)), mod)


def idle_hunted(sk, mod):
    c = Clip('idle', 330, loop=True, base=mod.base(sk))
    up = palms(mod, sk, {**arms(L=(0.05, -0.10, 0.36), R=(0.05, -0.30, 0.30)), 'head': (-20, 34, -6)}, L=((0.2, 0.7, 0.7), (0.2, 0.6, -0.5)))
    behind = palms(mod, sk, {**arms(L=(0.00, -0.33, 0.28), R=(0.06, -0.16, 0.36)), 'head': (2, -36, 6)}, R=((-0.4, 0.2, 0.8), (0.0, 1.0, 0.2)))
    beats = [
        (44, 'smooth', 0.0, {'head': (1, -3, 0), 'neck': (0, 0, 0), 'chest': (0, 0, 0), 'hips': (0.004, 0, 0), 'clavL': (0, 0, 0), 'clavR': (0, 0, 0),
                             **face(wide=0.75), 'hangL': _hung(mod, sk, 'L'), 'hangR': _hung(mod, sk, 'R')}),
        (53, 'out', 0.8, {**up, 'neck': (-9, 15, -5), 'chest': (-3, 9, 0), 'hips': (0.014, -0.012, -0.012), 'clavL': (0, 0, 3), 'clavR': (0, 0, -3),
                          **face(wide=1.0)}),  # up over his left shoulder, at the sky
        (98, 'linear', 0.8, {'head': (-23, 37, -6), 'neck': (-10, 16, -5), 'chest': (-3, 10, 0), 'hips': (0.016, -0.016, -0.014),
                             'hangL': up['hangL'] + [0, 0.015, 0.01], 'hangR': up['hangR'], 'wristL': up['wristL'], **face(wide=1.0)}),
        # and shrinks from it
        (116, 'smooth', 1.0, {'head': (6, 4, 0), 'neck': (3, 0, 0), 'chest': (5, -2, 0), 'hips': (0.0, -0.030, -0.004),
                              'hangL': _hung(mod, sk, 'L') + [0, -0.02, 0], 'hangR': _hung(mod, sk, 'R'), 'clavL': (0, 0, 4), 'clavR': (0, 0, -4)}),
        (160, 'smooth', 1.0, {'head': (1, 6, 1), 'neck': (0, 3, 0), 'chest': (1, 3, 0), 'hips': (-0.008, -0.006, 0.0), 'hangL': _hung(mod, sk, 'L'),
                              'hangR': _hung(mod, sk, 'R'), 'clavL': (0, 0, 0), 'clavR': (0, 0, 0), **face(wide=0.7)}),
        (190, 'linear', 0.0, {'head': (1, 5, 1), 'neck': (0, 3, 0), 'chest': (1, 3, 0), 'hips': (-0.008, -0.006, 0.0), **face(wide=0.7),
                              'hangL': _hung(mod, sk, 'L'), 'hangR': _hung(mod, sk, 'R')}),
        (197, 'out', 0.7, {**behind, 'neck': (0, -14, 3), 'chest': (0, -12, 0), 'hips': (-0.018, -0.014, 0.0), 'clavR': (0, 0, -4),
                           **face(wide=0.95)}),  # a start: something behind his right
        (226, 'linear', 0.7, {'head': (0, -33, 5), 'neck': (0, -14, 3), 'chest': (0, -12, 0), 'hips': (-0.018, -0.016, 0.0), 'hangL': behind['hangL'],
                              'hangR': behind['hangR'] + [0, 0.012, 0]}),
        (240, 'out', 0.6, {'head': (-24, -20, -4), 'neck': (-9, -8, 0), 'chest': (-5, -5, 0), 'hips': (-0.006, -0.002, -0.012)}),  # and the sky again, higher
        (266, 'linear', 0.6, {'head': (-25, -18, -4), 'neck': (-9, -7, 0), 'chest': (-5, -4, 0), 'hips': (-0.004, -0.002, -0.012)}),
        (292, 'smooth', 1.0, {'head': (3, 0, 0), 'neck': (1, 0, 0), 'chest': (2, 0, 0), 'hips': (0.0, -0.012, 0.0), 'hangL': _hung(mod, sk, 'L'),
                              'hangR': _hung(mod, sk, 'R'), 'clavR': (0, 0, 0), **face(wide=0.75)}),
    ]
    strung(c, beats)
    return standing(lived(c, mod), mod)


def _hung(mod, sk, s):
    return np.array(mod.HANG[s], float)


def _drifting(u, ch, swing):
    """Drawn along rather than walking: the breast goes first and level, the hands and the head are left behind in the air."""
    a = tau * u
    ch.add('hips', (0.024 * sin(a - 0.5), -0.058 + 0.008 * cos(2 * (a - 0.3 * tau)), 0.012))
    ch.add('hips_rot', (2.0, -6.0 * cos(a), 1.6 * sin(a - 0.5)))
    ch.add('spine', (-1.0, 3.0 * cos(a - 0.2), -2.0 * sin(a - 0.8)))
    ch.add('chest', (-2.5 + 1.0 * cos(2 * a), 4.0 * cos(a - 0.4), -2.8 * sin(a - 1.1)))
    ch.add('neck', (0.0, 0.5 * cos(a - 0.7), 1.6 * sin(a - 1.4)))
    ch.add('head', (3.0 + 1.5 * cos(2 * a - 0.9), -1.0 * cos(a - 1.0), 3.4 * sin(a - 1.8)))
    ch.add('hangL', swung('L', -13.0 - 8.0 * cos(a - 0.9), 8.0 + 3.0 * sin(a - 1.4)))
    ch.add('hangR', swung('R', -10.0 + 8.0 * cos(a - 1.2), 7.0 - 3.0 * sin(a - 1.7)))
    ch.add('wristL', (-12.0 + 9.0 * sin(a - 1.9), 0.0, 0.0))
    ch.add('wristR', (-10.0 - 9.0 * sin(a - 2.2), 0.0, 0.0))
    for s, seed in (('L', 0.0), ('R', 3.0)):
        ch['fingers' + s] = np.array([6.0 + 7.0 * sin(a - 2.2 - 0.6 * i + seed) for i in range(4)])
    ch['morph_lids'] = np.array([0.58 + 0.05 * sin(a - 1.0)])
    ch['morph_breath'] = np.array([0.5 + 0.4 * sin(a + 0.8)])


drift = gaitkit.gait('walk', 84, 1.16, {'L': gaitkit.Foot(0.0, 0.64, lift=0.040, strike=7, push=34, flat=0.12, rise=0.56, yaw=-7, scuff=0.8),
                                        'R': gaitkit.Foot(0.5, 0.64, lift=0.040, strike=7, push=34, flat=0.12, rise=0.56, yaw=-9, scuff=0.8)}, _drifting)


def _harried(u, ch, swing):
    """Bent and quick, one step shorter than the other; his head never still: ahead, aside, and up."""
    a = tau * u
    ch.add('hips', (0.014 * sin(a - 0.4), -0.036 + 0.013 * cos(2 * (a - 0.3 * tau)) - 0.006 * cos(a), 0.0))
    ch.add('hips_rot', (1.0, -6.0 * cos(a), 2.4 * sin(a - 0.4)))
    ch.add('spine', (1.0 * cos(2 * a - 0.4), 2.5 * cos(a - 0.1), -1.0 * sin(a - 0.5)))
    ch.add('chest', (1.6 * cos(2 * a - 0.8), 4.5 * cos(a - 0.3), -1.6 * sin(a - 0.6)))
    ch.add('neck', (-1.0 * cos(2 * a - 1.2), -5.0 * sin(a + 0.4), 0.0))
    ch.add('head', (-4.0 - 5.0 * max(0.0, sin(a + 0.4)), -11.0 * sin(a + 0.1), 2.0 * sin(a - 1.2)))
    ch.add('hangL', (0.01, 0.018 * sin(2 * a - 1.0), -0.045 * cos(a - 0.4)))
    ch.add('hangR', (-0.01, 0.018 * sin(2 * a - 1.9), 0.050 * cos(a - 0.6)))
    ch.add('wristL', (5.0 * sin(2 * a - 1.8), 0.0, 3.0 * sin(a)))
    ch.add('wristR', (5.0 * sin(2 * a - 2.7), 0.0, 3.0 * sin(a + 1.0)))
    for s, seed in (('L', 0.0), ('R', 2.0)):
        ch['fingers' + s] = np.array([6.0 * sin(2 * a - 0.8 * i + seed) for i in range(4)])
    ch['morph_breath'] = np.array([0.45 + 0.4 * sin(2 * a)])
    ch['morph_wide'] = np.array([0.8 + 0.15 * sin(a + 0.4)])


harried = gaitkit.gait('walk', 54, 0.98, {'L': gaitkit.Foot(0.0, 0.60, lift=0.060, strike=13, push=28, flat=0.13, rise=0.60, yaw=-5),
                                          'R': gaitkit.Foot(0.52, 0.61, lift=0.048, strike=11, push=30, flat=0.14, rise=0.58, yaw=-8)}, _harried)


def _borne(u, ch, swing):
    """His haste asleep: carried on the air, leaning into it, the arms streaming behind."""
    a = tau * u
    ch.add('hips', (0.008 * sin(a - 0.4), -0.100 + 0.022 * cos(2 * (a - 0.27 * tau)), 0.03))
    ch.add('hips_rot', (7.0, -8.0 * cos(a), 1.8 * sin(a - 0.4)))
    ch.add('spine', (3.0, 3.5 * cos(a - 0.1), -0.8 * sin(a - 0.5)))
    ch.add('chest', (2.0 + 1.2 * cos(2 * a - 0.4), 4.5 * cos(a - 0.3), -1.0 * sin(a - 0.7)))
    ch.add('neck', (-3.0, 0.0, 0.8 * sin(a - 1.0)))
    ch.add('head', (-5.0 + 1.0 * cos(2 * a - 1.0), -1.5 * cos(a - 0.8), 1.6 * sin(a - 1.3)))
    ch.add('hangL', swung('L', -34.0 - 7.0 * cos(a - 0.8), 13.0 + 3.0 * sin(2 * a - 1.0)))
    ch.add('hangR', swung('R', -31.0 + 7.0 * cos(a - 1.0), 12.0 + 3.0 * sin(2 * a - 2.0)))
    ch.add('wristL', (-22.0 + 7.0 * sin(2 * a - 1.6), 0.0, 0.0))
    ch.add('wristR', (-20.0 + 7.0 * sin(2 * a - 2.6), 0.0, 0.0))
    for s, seed in (('L', 0.0), ('R', 3.0)):
        ch['fingers' + s] = np.array([4.0 + 6.0 * sin(2 * a - 2.0 - 0.6 * i + seed) for i in range(4)])
    ch['morph_lids'] = np.array([0.66])
    ch['morph_breath'] = np.array([0.5 + 0.4 * sin(a)])


borne = gaitkit.gait('run', 50, 1.94, {'L': gaitkit.Foot(0.0, 0.47, lift=0.085, strike=8, push=32, flat=0.12, rise=0.54, yaw=-6, scuff=0.4),
                                       'R': gaitkit.Foot(0.5, 0.47, lift=0.085, strike=8, push=32, flat=0.12, rise=0.54, yaw=-7, scuff=0.4)}, _borne)


def _fled(u, ch, swing):
    """Running from what he alone sees: low, the hands clawing him a way through the air, and once in the round a look up and back."""
    a = tau * u
    look = max(0.0, sin(a - 0.6)) ** 2
    ch.add('hips', (0.012 * sin(a - 0.4), -0.082 + 0.030 * cos(2 * (a - 0.26 * tau)), 0.03))
    ch.add('hips_rot', (5.0, -9.0 * cos(a), 2.6 * sin(a - 0.4)))
    ch.add('spine', (3.0, 4.0 * cos(a - 0.1), -1.2 * sin(a - 0.5)))
    ch.add('chest', (3.0 + 2.0 * cos(2 * a - 0.5), 7.0 * cos(a - 0.3), -1.8 * sin(a - 0.6)))
    ch.add('neck', (-3.0 * look, 9.0 * look, 0.0))
    ch.add('head', (-4.0 - 9.0 * look, 20.0 * look - 5.0 * cos(a - 0.5), 1.6 * sin(a - 1.0)))
    ch.add('hangL', (0.02, 0.07 + 0.09 * sin(a - 0.5), 0.08 - 0.10 * cos(a - 0.3)))
    ch.add('hangR', (-0.02, 0.09 - 0.10 * sin(a - 0.7), 0.10 + 0.11 * cos(a - 0.5)))
    ch.add('wristL', (-6.0 + 18.0 * sin(a - 1.2), 0.0, 5.0 * sin(a)))
    ch.add('wristR', (-6.0 - 18.0 * sin(a - 1.4), 0.0, 5.0 * sin(a + 1.0)))
    ch['curlL'], ch['curlR'] = np.array([10.0 + 22.0 * sin(a - 1.6)]), np.array([10.0 - 22.0 * sin(a - 1.8)])
    ch['jaw'] = np.array([3.0 + 2.0 * sin(2 * a), 0.0, 0.0])
    ch['morph_breath'] = np.array([0.5 + 0.45 * sin(2 * a)])
    ch['morph_wide'] = np.array([0.8 + 0.2 * look])


fled = gaitkit.gait('run', 38, 1.78, {'L': gaitkit.Foot(0.0, 0.45, lift=0.115, strike=11, push=32, flat=0.12, rise=0.55, yaw=-5),
                                      'R': gaitkit.Foot(0.5, 0.45, lift=0.105, strike=10, push=34, flat=0.12, rise=0.55, yaw=-7)}, _fled)


def _wheeled(u, ch, swing):
    """Turned as a thing hung in water turns: the breast begins it, the head is brought round after, the arms drift out."""
    a = tau * u
    ch.add('hips', (0.018 * sin(a), -0.014 + 0.006 * cos(2 * a), 0.0))
    ch.add('spine', (0.0, 2.0, -1.4 * sin(a - 0.4)))
    ch.add('chest', (0.8 * cos(2 * a), 4.0 + 1.5 * sin(a), -2.2 * sin(a - 0.8)))
    ch.add('neck', (0.0, -2.0, 1.2 * sin(a - 1.1)))
    ch.add('head', (2.0 + 1.2 * cos(2 * a - 0.8), -5.0 + 2.5 * sin(a - 0.8), -1.5 + 2.4 * sin(a - 1.5)))
    ch.add('hangL', swung('L', -6.0 + 6.0 * sin(a - 0.8), 10.0 + 3.0 * sin(a - 1.4)))
    ch.add('hangR', swung('R', 7.0 + 6.0 * sin(a - 1.4), 8.0 - 3.0 * sin(a - 1.8)))
    ch.add('wristL', (-8.0 + 6.0 * sin(a - 1.8), 0.0, 0.0))
    ch.add('wristR', (6.0 + 6.0 * sin(a - 2.4), 0.0, 0.0))
    for s, seed in (('L', 0.0), ('R', 2.6)):
        ch['fingers' + s] = np.array([3.0 + 6.0 * sin(a - 2.2 - 0.6 * i + seed) for i in range(4)])
    ch['morph_lids'] = np.array([0.52])


wheeled = gaitkit.turn('turn', 60, 0.78, {'L': 0.0, 'R': 0.5}, _wheeled, lift=0.035)


def _spun(u, ch, swing):
    """Round in small quick starts, one to each step and the second the harder: the head is there first (he must see it) and once in the
    round thrown up at the sky; the shoulders are dragged after it, the hips after them; the hands trail; the skirts swing on when he has
    stopped."""
    a, b = tau * u, 2.0 * tau * u
    sky = max(0.0, sin(a + 0.5)) ** 2
    ch.add('hips', (0.022 * sin(a) + 0.008 * sin(b - 0.4), -0.020 + 0.015 * cos(b), 0.010 * sin(b + 0.5)))
    ch.add('hips_rot', (1.8 * sin(b), -5.0 * sin(b + 0.3), 2.4 * sin(a - 0.2)))
    ch.add('spine', (1.5 * sin(b - 0.3), 3.0 + 3.0 * sin(b + 0.8), -1.8 * sin(a - 0.5)))
    ch.add('chest', (2.4 * cos(b - 0.3) - 2.0 * sky, 7.0 + 6.0 * sin(b + 1.1) + 2.0 * sin(a), -2.6 * sin(a - 0.9)))
    ch.add('neck', (1.5 * sin(b), 8.0 + 4.0 * sin(b + 1.6), 0.0))
    ch.add('head', (-2.0 - 9.0 * sky + 1.5 * sin(b + 0.6), 14.0 + 9.0 * sin(b + 1.9) + 4.0 * sin(a), 3.0 * sin(a - 1.2)))
    ch.add('clavL', (0.0, 0.0, 3.0 * sin(b - 0.5)))
    ch.add('clavR', (0.0, 0.0, -3.0 * sin(b - 1.0)))
    ch.add('hangL', (-0.026 - 0.044 * sin(b - 0.5), 0.030 + 0.032 * sin(b - 1.3), 0.024 * sin(a - 0.8)))
    ch.add('hangR', (-0.030 - 0.050 * sin(b - 1.0), 0.020 + 0.036 * sin(b - 1.8), 0.026 + 0.026 * sin(a - 1.5)))
    ch.add('wristL', (-4.0 + 12.0 * sin(b - 1.6), 0.0, 8.0 * sin(b - 1.1)))
    ch.add('wristR', (-4.0 - 11.0 * sin(b - 2.1), 0.0, -7.0 * sin(b - 1.6)))
    for s, seed in (('L', 0.0), ('R', 2.2)):
        ch['fingers' + s] = np.array([5.0 + 13.0 * sin(b - 1.9 - 0.4 * i + seed) for i in range(4)])
    swept(ch, -3.0 - 7.0 * cos(b - 0.6), -2.0 - 6.0 * cos(b - 1.4))
    ch['jaw'] = np.array([3.5 + 2.5 * sin(b - 0.6), 0.0, 0.0])
    ch['morph_wide'] = np.array([0.82 + 0.18 * sky])
    ch['morph_breath'] = np.array([0.5 + 0.45 * sin(b - 0.8)])


spun = gaitkit.turn('turn', 42, 0.80, {'L': 0.0, 'R': 0.5}, _spun, lift=0.045)


def speak(sk, mod):
    """His mouth to his words (a loop laid over whatever plays while he speaks): slow, as from a sleep, the lips shaping more than the
    jaw; the head sinks and sways on them as on a tide."""
    n = 96
    c = Clip('speak', n, loop=True, base=mod.base(sk))

    def mouth(f, ch):
        k = f / n
        opened = max(0.0, sin(tau * k * 5.0)) ** 1.3 * (0.62 + 0.38 * sin(tau * k * 2.0 + 0.4))
        rounded = max(0.0, sin(tau * k * 3.0 - 0.7)) ** 1.5
        ch['jaw'] = np.array([8.5 * opened + 1.2 * rounded, 0.0, 0.0])
        ch['morph_round'] = np.array([0.75 * rounded])
        ch.add('chest', (1.2 * sin(tau * k), 0.0, 1.0 * (sin(tau * k + 0.5) - sin(0.5))))
        ch.add('neck', (2.4 * sin(tau * k), 0.0, 1.6 * (sin(tau * k + 0.7) - sin(0.7))))
        ch.add('head', (4.2 * (sin(tau * k - 0.4) + sin(0.4)), 3.0 * sin(tau * k * 2.0), 3.6 * (sin(tau * k + 0.9) - sin(0.9))))
    c.layer(mouth)
    return c


def _named(make, name):
    make.__name__ = name
    return make


def clips(sk, mod):
    """Every clip of his: what both phases play made for each (`<clip>@1`: the hunted man), what one of them alone plays made for it."""
    import hypnos_blows as blows
    import hypnos_fall as fall
    import hypnos_light as light
    asleep = [_named(m, n) for m, n in ((idle_asleep, 'idle'), (drift, 'walk'), (borne, 'run'), (wheeled, 'turn'), (speak, 'speak'))]
    asleep += [*fall.wounds(0), fall.stagger_asleep, fall.evade_asleep, fall.death_asleep, fall.arrive, fall.phase, *blows.asleep()]
    hunted = [_named(m, n) for m, n in ((idle_hunted, 'idle'), (harried, 'walk'), (fled, 'run'), (spun, 'turn'))]
    hunted += [*fall.wounds(1), fall.stagger_hunted, fall.evade_hunted, fall.death_hunted, *blows.hunted()]
    out = [staged(make, 0)(sk, mod) for make in asleep]
    out += [staged(make, 1, True)(sk, mod) for make in hunted]
    return out + [staged(make, 1)(sk, mod) for make in light.lit()]
