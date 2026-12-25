"""
The Yithian standing, struck, and out of the way of a blow (docs/creature_models/yithian.md, the remodel of 2026-12-24). Standing, it studies what is before
it: the globe is drawn out toward a thing, held there and turned a little on its side, and taken back; the left nipper opens, thinks, and
clicks to twice ("clicking" is how they spoke: "the clicking or scraping of their enormous claws"); the trumpets feel round behind. Struck, its
limbs are snatched in, for they could be "contracted almost to nothing", and come out again one at a time. Invented to fit, and listed on the sheet.
"""

from __future__ import annotations

from math import sin

import numpy as np

import yithian_life as life
from yithian_life import bump, held, rung, smooth

STOOD = 264  # the idle's frames
GLOBE = np.asarray(life.CARRIED['head'])
LOOKS = ((0, (0.0, 0.0, 0.0), (4, 0, 0)), (26, (0.10, -0.06, 0.13), (6, 20, 9)), (66, (0.12, -0.05, 0.16), (8, 25, 13)), (92, (-0.02, 0.07, -0.05), (-4, 4, -2)),
         (118, (-0.15, 0.02, 0.05), (1, -23, -10)), (160, (-0.18, -0.03, 0.10), (6, -29, -15)), (186, (0.0, -0.08, 0.24), (13, -3, 2)), (226, (0.01, -0.09, 0.27), (15, 2, 4)))


# where each limb's end is when the limb is drawn in as far as it goes
IN = {'head': np.array([-0.16, 2.26, 0.24]), 'horn': np.array([0.34, 2.10, -0.34]), 'clawR': np.array([-0.62, 1.62, 0.88]), 'clawL': np.array([0.66, 1.42, 0.86])}


def idle(sk, mod):
    n = STOOD
    c = life.new('idle', n, loop=True)
    for f, by, turn in LOOKS:
        c.key(f, ease='smooth', head=GLOBE + by, head_rot=turn)
    for f, o in ((0, 9), (18, 26), (30, 30), (34, -2), (38, 16), (42, -3), (54, 8), (128, 12), (150, 24), (156, 0), (176, 9), (240, 14)):
        c.key(f, ease='smooth', openL=(o,))
    for f, o in ((0, 0), (196, 0), (208, 12), (214, -3), (222, 10), (227, -2), (240, 0)):
        c.key(f, ease='smooth', openR=(o,))
    w = life.looped(n)

    def stands(f, ch):
        beat = w(f)
        life.stirs(ch, beat, 1.0)
        life.creeps(ch, 3.0 * f / n, 0.34)
        near = bump(f, 10, 80) - 0.7 * bump(f, 104, 176)
        ch.add('apex', (0.05 * near, 0.0, 0.05 * bump(f, 170, 250)))
        ch.add('turn', (5.0 * near,))
        ch.add('horn', (0.05 * near, 0.06 * bump(f, 96, 190), -0.10 * bump(f, 96, 190)))
        life.swallowed(ch, 'horn', 1.15 - 1.4 * ((f - 60) / 70.0), 0.20 * held(f, 60, 70, 120, 130))
        life.swallowed(ch, 'neck', 1.15 - 1.4 * ((f - 196) / 60.0), 0.16 * held(f, 196, 206, 246, 256))
        life.swallowed(ch, 'armL', -0.15 + 1.4 * ((f - 2) / 34.0), 0.14 * held(f, 2, 8, 28, 36))
        life.feelers(ch, beat, 0.0, ahead=10.0 * (bump(f, 14, 84) + bump(f, 172, 246)))
    c.layer(stands)
    return c


def _struck(name, thrown, tips, wrung, seed, snatched):
    """A wound: how the cone's top is thrown by it, how it tips and is wrung, and how far in each limb is snatched."""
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
                pull = much * held(f - 0.7 * i, 0.0, 3.5, 6.5, n - 3.0) * (1.0 + 0.10 * sin(1.5 * f + i))
                at = ch.v(place)
                ch[place] = at + (IN[place] - at) * pull
            ch.add('head_rot', late * np.array([-16.0 * np.sign(thrown[2] or 1.0), 1.4 * wrung, 14.0 * np.sign(thrown[0] or 0.6)]))
            ch.add('horn_rot', rung(f - 2.6, 19.0, 9.0) * share * np.array([18.0, 0.0, -16.0]))
            ch.add('flare', (-24.0 * held(f, 0, 3, 7, n - 2),))
            for s, o in (('L', 20.0), ('R', 13.0)):
                ch.add('open' + s, (o * rung(f - 1.0, 14.0, 7.0) * share,))
                ch.add('aim' + s, late * np.array([0.25 if s == 'L' else -0.25, 0.35, 0.0]))
            life.feelers(ch, life.passing(f, seed), 0.0, spread=34.0 * held(f, 0.5, 4, 7, n - 2))
            life.flowers(ch, life.passing(f, seed), 0.0, open_=-0.22 * held(f, 0, 3, 8, n - 2), droop=22.0 * late)
            life.shivers(ch, f, 0.8 * held(f, 0, 2, 5, n - 4))
            life.creeps(ch, f / 16.0, 0.5 * bump(f, 0, n), way=float(np.degrees(np.arctan2(thrown[0], thrown[2]))))
        c.layer(layer)
        c.layer(life.lived(n, seed, 0.6, 3.0, 6.0))
        return c
    return make


hurt_front = _struck('hurt_front', (0.03, -0.05, -0.27), (-9.0, 0.0, 3.0), 7.0, 0.4, {'head': 0.90, 'clawR': 0.65, 'clawL': 0.85, 'horn': 0.55})
hurt_back = _struck('hurt_back', (-0.02, -0.04, 0.25), (10.0, 0.0, -3.0), -6.0, 1.3, {'horn': 0.95, 'head': 0.55, 'clawL': 0.45, 'clawR': 0.40})
hurt_left = _struck('hurt_left', (-0.25, -0.04, -0.04), (0.0, 0.0, 9.0), -12.0, 2.2, {'clawL': 1.0, 'horn': 0.75, 'head': 0.55, 'clawR': 0.25})
hurt_right = _struck('hurt_right', (0.25, -0.04, -0.04), (0.0, 0.0, -9.0), 12.0, 3.1, {'clawR': 0.95, 'head': 0.75, 'horn': 0.45, 'clawL': 0.30})


def stagger(sk, mod):
    """Its poise broken: the top of it sinks and rolls round, the nippers fall open to the floor, the globe hangs; then it gathers itself."""
    n = 34
    c = life.new('stagger', n)
    b = life.CARRIED
    c.key(0, apex=(0, 0, 0), lean=(0, 0, 0), turn=(0,), head=b['head'], head_rot=b['head_rot'], horn=b['horn'], horn_rot=(0, 0, 0), clawL=b['clawL'], aimL=b['aimL'],
          clawR=b['clawR'], aimR=b['aimR'], openL=b['openL'], openR=b['openR'])
    c.key(5, ease='out', apex=(0.06, 0.05, -0.30), lean=(-13, 0, -5), turn=(12,), head=(-0.26, 2.74, -0.16), head_rot=(-26, 14, -14))
    c.key(7, ease='out', clawL=(1.02, 2.10, 0.55), aimL=(0.35, 0.75, 0.55), clawR=(-1.10, 2.02, 0.52), aimR=(-0.40, 0.60, 0.70), openL=(34,), openR=(26,))
    c.key(8, ease='out', horn=(0.58, 2.36, -0.62), horn_rot=(-30, 0, 18))
    c.key(14, ease='smooth', apex=(-0.13, -0.26, 0.12), lean=(9, 0, 8), turn=(-9,), head=(-0.50, 2.02, 0.74), head_rot=(34, -16, 24))
    c.key(17, ease='smooth', clawL=(0.86, 0.98, 1.02), aimL=(-0.10, -0.62, 0.78), clawR=(-0.98, 1.12, 0.94), aimR=(0.05, -0.50, 0.86), openL=(20,), openR=(14,),
          horn=(0.46, 2.18, -0.10), horn_rot=(20, 0, -8))
    c.key(23, ease='smooth', apex=(0.05, -0.11, -0.03), lean=(2, 0, -5), turn=(5,), head=(-0.08, 2.34, 0.50), head_rot=(14, 12, -10))
    c.key(n, ease='smooth', apex=(0, 0, 0), lean=(0, 0, 0), turn=(0,), head=b['head'], head_rot=b['head_rot'], horn=b['horn'], horn_rot=(0, 0, 0), clawL=b['clawL'], aimL=b['aimL'],
          clawR=b['clawR'], aimR=b['aimR'], openL=b['openL'], openR=b['openR'])

    def reels(f, ch):
        life.shivers(ch, f, 0.8 * held(f, 0, 3, 8, 18))
        life.creeps(ch, f / 13.0, 0.9 * held(f, 0, 6, 20, n), way=180.0 * held(f, 0, 1, 12, 16))
        life.feelers(ch, life.passing(f, 0.7), 0.0, spread=30.0 * rung(f, 30.0, 14.0) * (1.0 - smooth(24, n, f)))
        life.flowers(ch, life.passing(f, 0.7), 0.0, droop=26.0 * rung(f - 2.0, 26.0, 13.0) * (1.0 - smooth(24, n, f)))
        ch.add('flare', (16.0 * rung(f - 2.0, 24.0, 14.0) * (1.0 - smooth(24, n, f)),))
        ch.add('morph_breathe', (-0.7 * bump(f, 4, 24),))
    c.layer(reels)
    c.layer(life.lived(n, 0.7, 0.7, 5.0, 8.0))
    return c


def evade(sk, mod):
    """Drawn together like a snail touched, every limb pulled down into the top of it; it runs on its foot so, and comes out of itself again."""
    n = 26
    c = life.new('evade', n)

    def goes(f, ch):
        in_ = held(f, 0, 5, 11, 23)
        ch.add('apex', (0.0, -0.36 * in_ + 0.09 * bump(f, 16, n), 0.0))
        ch.add('morph_breathe', (1.1 * in_ - 0.8 * bump(f, 15, n),))
        for i, (place, much) in enumerate((('head', 0.95), ('horn', 0.95), ('clawR', 0.95), ('clawL', 0.95))):
            pull = much * held(f - 0.6 * i, 0, 5, 11 + i, 23)
            at = ch.v(place)
            ch[place] = at + (IN[place] - at) * pull
        ch.add('head_rot', (14.0 * in_, 10.0 * sin(f * 0.5) * in_, 9.0 * bump(f, 12, n)))
        ch.add('horn_rot', (-16.0 * in_, 0.0, 12.0 * bump(f, 13, n)))
        ch.add('flare', (-26.0 * in_ + 12.0 * bump(f, 15, n),))
        ch.add('openL', (-10.0 * in_ + 16.0 * bump(f, 15, n),))
        for s, o in (('L', 1.0), ('R', -1.0)):
            ch.add('aim' + s, np.array([-0.35 * o, 0.45, 0.0]) * in_)
        life.creeps(ch, f / 7.5, 1.35 * held(f, 0, 3, 13, 22))
        life.feelers(ch, life.passing(f, 2.0, 3.0), 0.5 * in_, spread=-20.0 * in_ + 22.0 * bump(f, 13, n))
        life.flowers(ch, life.passing(f, 2.0), 0.0, open_=-0.3 * in_, droop=-20.0 * in_ + 18.0 * bump(f, 14, n))
    c.layer(goes)
    c.layer(life.lived(n, 1.9, 0.5, 4.0, 7.0))
    return c


def clips(sk, mod):
    return [make(sk, mod) for make in (idle, hurt_front, hurt_back, hurt_left, hurt_right, stagger, evade)]
