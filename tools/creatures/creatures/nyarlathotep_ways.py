"""
How the Black Pharaoh stands, goes, speaks and is struck (docs/creature_models/nyarlathotep.md, Phase 20e). "Drives and stands like a king": his stillness is
complete, and it is the instrument in his hand that is never still. He walks as at the head of a procession; struck, he looks at the place, and then at you,
more amused.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import nyarlathotep_kit as kit
from nyarlathotep_kit import MOVES, OFFERED, RAISED, SHOWS, Robed, arms, bump, held, looped, rest, rung, shot, smooth, turns, way


def drift():
    """What he holds goes on turning in its rings, and is drawn a little out of the shape it had: it is never quite the same instrument twice."""
    n = 900
    c = Robed('drift', n, loop=True, base=rest(0))

    def layer(f, ch):
        p = tau * f / n
        ch['works'] = np.array([5.0 * sin(3 * p), 0.0, 360.0 * 3 * f / n % 360.0])
        ch['scale_works'] = np.array([1.0 + 0.12 * sin(2 * p), 1.0 + 0.12 * sin(3 * p + 1.9), 1.0 + 0.09 * sin(5 * p + 0.8)])
    return c.layer(layer)


def idles(c, s='L', much=1.0):
    """The fingers of the hand he is not using, one after another; and the head, that inclines and comes back. Nothing else."""
    a, b = turns(c, 210.0), turns(c, 330.0)

    go = lambda t, ph: sin(t + ph) - sin(ph)  # (each begins at nought, whatever its place in the others: a loop leaves from how he is carried)  # noqa: E731

    def layer(f, ch):
        k = much(f) if callable(much) else much
        ch.add('fingers' + s, [7.0 * k * go(a(f), -0.8 * i) for i in range(4)])
        ch.add('thumb' + s, (4.0 * k * go(a(f), 0.9),))
        ch.add('head', (1.2 * k * go(b(f), 0.0), 2.2 * k * go(a(f), -0.7), 1.3 * k * go(b(f), 1.1)))
        ch.add('point' + s, (0.0, 0.03 * k * go(b(f), 0.4), 0.0))
        ch.add('hang' + s, (0.0, 0.006 * k * go(b(f), 0.0), 0.0))
        ch.add('hangR', (0.0, 0.005 * k * go(a(f), 2.0), 0.0)).add('rod', (2.0 * k * go(b(f), 0.7), 0.0, 2.6 * k * go(a(f), 0.3)))
    return c.layer(layer)


def idle(stage):
    n = 420
    c = looped('idle', n, stage)
    h = np.array(rest(stage)['head'])
    c.key(0, head=h).key(120, head=h + (2.0, -7.0, 3.0)).key(236, head=h + (4.0, 5.0, -5.0)).key(330, head=h + (0.0, 1.0, 0.0))
    c.key(0, morph_smile=(0.25,)).key(170, morph_smile=(0.55,)).key(300, morph_smile=(0.30,))
    return idles(c)


def turn(stage):
    """He comes round, the head first, and the linen is a moment behind him."""
    n = 70
    c = looped('turn', n, stage, 1.4)

    def layer(f, ch):
        p = tau * f / n
        ch.add('head', (0.0, 5.0 + 2.0 * sin(p), 1.5 * sin(p + 0.6))).add('chest', (0.0, 2.0 + 1.0 * sin(p - 0.4), 0.0))
        ch.add('hips', (0.010 * sin(p), 0.004 * sin(2 * p), 0.0)).add('hips_rot', (0.0, 1.5 * sin(p + 0.5), 0.8 * sin(p)))
        ch.add('twirl', (6.0 + 2.0 * sin(p - 0.5),)).add('bell', (1.6 + 0.8 * sin(2 * p),)).add('flapL', (2.0 * sin(p), -3.0)).add('flapR', (2.0 * sin(p), 3.0))
        for s, d in (('L', 0.0), ('R', np.pi)):
            ch.add('foot' + s, (0.0, 0.030 * max(0.0, sin(p + d)), 0.030 * sin(p + d + 0.8)))
    return idles(c.layer(layer).mark(footL=n // 2, footR=n - 1), much=0.5)


def paces(name, n, stride, step, stage):
    """At the head of a procession: upright, unhurried however fast the floor goes by, the weight going over from foot to foot inside the linen, the hem after it."""
    c = looped(name, n, stage, stride)
    much = step / 0.20

    def layer(f, ch):
        p = tau * f / n
        ch.add('hips', (0.016 * much * sin(p), 0.012 * much * sin(2 * p + 0.9), 0.0)).add('hips_rot', (1.0 * much, 5.0 * much * sin(p + 1.5), 1.8 * much * sin(p)))
        ch.add('spine', (0.8 * much, -2.6 * much * sin(p + 1.2), -1.0 * much * sin(p - 0.2))).add('chest', (0.6 * sin(2 * p + 0.4) - 1.2 * much, -4.0 * much * sin(p + 1.0), -1.2 * much * sin(p - 0.5)))
        ch.add('neck', (0.4 * sin(2 * p + 0.2), 1.0 * much * sin(p + 0.8), 0.5 * much * sin(p - 0.7))).add('head', (0.6 * sin(2 * p - 0.1), 1.6 * much * sin(p + 0.7), 0.7 * much * sin(p - 0.9)))
        for s, d in (('L', 0.0), ('R', np.pi)):
            fore, lift = sin(p + d), max(0.0, sin(p + d + 1.57))
            ch.add('foot' + s, (0.0, 0.055 * much * lift, step * fore)).add('foot' + s + '_rot', (10.0 * much * max(0.0, -fore) - 7.0 * max(0.0, fore), 0.0, 0.0))
        ch.add('sweep', (2.2 * much * sin(p - 0.9), -8.0 * much - 1.6 * much * sin(2 * p - 0.5))).add('bell', (0.8 * much * sin(2 * p + 0.3),)).add('twirl', (2.6 * much * sin(p - 0.4),))
        ch.add('flapL', (1.5 * sin(p - 0.8), -7.0 * much - 2.5 * sin(2 * p - 0.9))).add('flapR', (1.5 * sin(p - 0.8), -7.0 * much - 2.5 * sin(2 * p - 0.4)))
        ch.add('hangL', (0.004 * sin(p), 0.008 * sin(2 * p - 0.6), 0.030 * much * sin(p + 3.5))).add('hangR', (0.0, 0.007 * sin(2 * p - 0.9), 0.020 * much * sin(p + 0.3)))
        ch.add('rod', (3.0 * much * sin(p - 0.6), 0.0, 2.0 * sin(2 * p - 0.8)))
    return idles(c.layer(layer).mark(footL=n // 4, footR=3 * n // 4), much=0.6)  # (his weight comes down as the foot is furthest on)


def speak():
    """His words, laid over whatever he does: a mellow voice, a teacher's hand that opens on each thing he names, and the chin."""
    n = 168
    c = looped('speak', n, 0)

    def layer(f, ch):
        p = tau * f / n
        word = max(0.0, sin(4 * p)) * (0.7 + 0.3 * sin(p + 0.6)) + 0.45 * max(0.0, sin(7 * p + 1.1))
        ch.add('morph_say', (0.85 * word,)).add('morph_smile', (0.18 + 0.14 * sin(p),)).add('morph_brow', (0.55 * max(0.0, sin(p + 0.9)) ** 2,))
        ch.add('head', (3.2 * sin(2 * p + 0.3), 5.0 * sin(p), 3.4 * sin(p - 0.8))).add('chest', (0.0, 1.8 * sin(p - 0.4), 0.0))
        beat = max(0.0, sin(2 * p - 0.5))
        ch.add('hangL', (0.045 * sin(p), 0.060 * beat, 0.045 * beat)).add('pointL', (0.16 * sin(p), 0.20 * beat, 0.0)).add('curlL', (-9.0 * beat,)).add('spreadL', (5.0 * beat,))
        ch.add('fingersL', [6.0 * sin(2 * p - 0.5 * i) for i in range(4)]).add('flapL', (3.0 * sin(p - 0.5), 4.0 * sin(2 * p - 1.2)))
    return c.layer(layer)


STRUCK = {'front': (0.0, -1.0), 'back': (0.0, 1.0), 'left': (-1.0, 0.0), 'right': (1.0, 0.0)}  # the way a blow sends him, over (+x, +z)
LOOKS = {'front': (17.0, 0.0), 'back': (4.0, 34.0), 'left': (12.0, 30.0), 'right': (12.0, -30.0)}  # and where on himself he then looks: down, and to his left


def hurt(side, stage):
    """He gives, and it is over; he looks at the place it went in; and then at you, and he is more amused than he was."""
    n = 30
    x, z = STRUCK[side]
    down, to = LOOKS[side]
    h = np.array(rest(stage)['head'])
    c = shot('hurt_' + side, n, stage, head=[(3, h + (-5.0 * z, 0.0, 6.0 * x), 'out'), (11, h + (down, to, 4.0 * x)), (18, h + (down * 0.9, to * 0.95, 3.0 * x)), (26, h + (2.0, 0.0, -4.0))],
             morph_smile=[(4, (0.0,)), (15, (0.35,)), (24, (1.0,))], morph_brow=[(10, (0.8,)), (20, (0.5,))])

    def layer(f, ch):
        end = 1.0 - smooth(n - 8, n, f)
        r, late, last = (end * rung(f - d, b, w) for d, b, w in ((0, 22, 7.0), (3, 20, 8.0), (6, 18, 8.0)))
        ch.add('hips', (0.030 * x * r, -0.012 * abs(r), 0.030 * z * r)).add('hips_rot', (2.0 * z * r, 0.0, -2.0 * x * r)).add('spine', (4.0 * z * r, -3.0 * x * late, -4.0 * x * r))
        ch.add('chest', (4.0 * z * late, -4.0 * x * late, -4.0 * x * late)).add('sweep', (-5.0 * x * late, -5.0 * z * late)).add('bell', (2.0 * abs(last),))
        ch.add('flapL', (6.0 * x * last, 6.0 * z * last)).add('flapR', (6.0 * x * last, 6.0 * z * last)).add('hangR', (0.03 * x * late, -0.02 * abs(late), 0.03 * z * late))
        ch.add('hangL', (0.05 * x * late, -0.03 * abs(late), 0.05 * z * late)).add('fingersL', [14.0 * abs(r), 9.0 * abs(late), 7.0 * abs(late), 5.0 * abs(last)]).add('rod', (8.0 * z * last, 0.0, -8.0 * x * last))
    return c.layer(layer).mark(snd_linen=1)


def stagger(stage):
    """He is put back on his heel, the free hand flung out and the linen after it; he finds that he has been moved, and it delights him."""
    n = MOVES['stagger']['frames']
    h = np.array(rest(stage)['head'])
    out = way((0.330, -0.120, 0.180), (0.60, -0.70, -0.30), (0.80, 0.30, 0.45), (0.10, -0.55, 0.80), 6.0, 2.0, (-10.0, -4.0, 6.0, 12.0), 12.0)
    c = shot('stagger', n, stage, hips=[(6, (0.0, -0.030, -0.085), 'out'), (14, (0.0, -0.045, -0.070)), (26, (0.0, 0.0, 0.008))], hips_rot=[(6, (-7.0, 5.0, 0.0), 'out'), (16, (4.0, 3.0, 0.0))],
             spine=[(7, (-9.0, 4.0, 0.0), 'out'), (17, (5.0, 2.0, 0.0))], chest=[(8, (-13.0, 9.0, 3.0), 'out'), (18, (3.0, 4.0, 0.0))], head=[(5, h + (14.0, -4.0, 0.0), 'out'), (11, h + (-12.0, 0.0, 6.0)), (21, h + (8.0, 0.0, 6.0)), (28, h + (1.0, 0.0, 5.0))],
             morph_smile=[(5, (0.0,)), (14, (0.2,)), (24, (1.0,))], morph_brow=[(6, (1.0,)), (22, (0.3,))])
    arms(c, 'L', (8, out, 'out'), (18, {**out, 'hang': (0.260, -0.200, 0.240)}))
    arms(c, 'R', (7, {**SHOWS, 'hang': (0.150, -0.190, 0.330)}, 'out'), (18, {**SHOWS, 'hang': (0.070, -0.320, 0.350)}))

    def layer(f, ch):
        end = 1.0 - smooth(n - 8, n, f)
        late, last = end * rung(f - 3, 24, 11), end * rung(f - 6, 22, 11)
        ch.add('sweep', (2.0 * last, 11.0 * late)).add('bell', (3.0 * abs(late),)).add('flapL', (9.0 * late, 12.0 * last)).add('flapR', (-5.0 * late, 10.0 * last)).add('rod', (13.0 * late, 0.0, 9.0 * last))
        for s, d in (('L', 0), ('R', 5)):
            ch.add('foot' + s, (0.0, 0.03 * bump(f, 1 + d, 9 + d), -0.10 * bump(f, 1 + d, 30)))
    return c.layer(layer).mark(snd_linen=2)


def clips(sk, mod):
    out = [drift(), speak()]
    for k in range(2):
        out += [idle(k), turn(k), paces('walk', 88, 2.6, 0.20, k), paces('run', 80, 3.5, 0.26, k), *(hurt(s, k) for s in STRUCK), stagger(k)]
    return out
