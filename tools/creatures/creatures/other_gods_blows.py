"""
What the Other Gods do to those who come up to look at them (docs/creature_models/other_gods.md, "How each blow is danced"). None of it is meant:
they are "mindless", and it is a dance. A paw comes over and down because the weight has gone that way, and the other after it because the weight
has gone back; it opens its arms to the sky, and the sky draws; it curls in over its feet, and the dark curls with it; it stamps; it trips on its own
dance and goes over and over; it puts all four paws down at once, and the symbol breaks open. Every blow is a step, every paw a beat behind
the foot. Each is keyed to the game's own frames (src/data/bossMovesLast.ts). Invented to fit, and listed on the sheet.
"""

from __future__ import annotations

import json
import os
from math import sin, tau

import numpy as np

from other_gods_dance import HOME, Act, bump, held, ring, smooth
from other_gods_ground import rolled

_GAME = json.load(open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'build', 'game.json')))
MOVES = _GAME['other_gods']['moves']
ARMS = ('R', 'L', 'RR', 'LL')


def long(name):
    return MOVES['othergods_' + name]['frames']


def struck(name, start=0):
    a, b = MOVES['othergods_' + name]['hit']['window']
    return start + a, start + b


def reach(a, arm, up, over, hit, stay, back, high, top, down, to=(0.10, -0.62, 0.78), bend=28.0):
    """Arm `arm` taken up to `high` by frame `up`, over by `over`, down on the ground at `down` on frame `hit`, left there till `stay` and let go by `back`."""
    side = -1.0 if arm[0] == 'R' else 1.0
    face = np.array([0.0, -1.0, -0.25])
    first = max(0, up - 18)
    a.keys('go' + arm, (first, 0.0), (up - 4, 1.0), (stay, 1.0), (back, 0.0))
    a.keys('tone' + arm, (first, 4.2), (up, 13.0), (up + 4, 24.0), (over, 34.0), (hit - 1, 48.0), (stay, 30.0), (stay + 8, 7.0), (back + 6, 4.2))
    a.key(first, 'smooth', **{'at' + arm: high}).key(up, 'smooth', **{'at' + arm: high}).key(over, 'in', **{'at' + arm: top}).key(hit, 'linear', **{'at' + arm: down})
    a.key(stay, 'smooth', **{'at' + arm: np.add(down, (0.0, 0.02, -0.18))})
    a.keys('to' + arm, (first, (0.35 * side, 0.85, -0.4)), (up, (0.25 * side, 0.9, -0.35)), (over, (0.1 * side, 0.45, 0.9)), (hit, (to[0] * side, *to[1:])), (hit + 4, (to[0] * side, to[1] * 0.35, to[2])))
    a.keys('palm' + arm, (first, (0.0, 0.3, 1.0)), (up, (0.0, 0.3, 1.0)), (over, (0.0, -0.8, 0.6)), (hit, face))
    a.keys('bend' + arm, (first, 0.0), (up, -34.0), (over, -40.0), (hit, bend), (hit + 7, 4.0), (back, 0.0))
    a.keys('bow' + arm, (first, (0.8 * side, 0.6, -0.2)), (up, (0.8 * side, 0.6, -0.3)), (over, (0.45 * side, 1.0, 0.2)), (hit, (0.4 * side, 1.0, 0.1)))


def lean(a, *keys, share=((0.34, 'hips_rot'), (0.30, 't1'), (0.36, 't2'))):
    """The sack leant (degrees ahead, turned to its left, over to its right) through its three lower joints: (frame, lean[, ease])."""
    for k, name in share:
        a.keys(name, *[(f, np.array(v, float) * k + a.c.base.get(name, np.zeros(3)), *own) for f, v, *own in keys])


def bow(a, *keys):
    """The neck bent (degrees: up and back is less than nought) through its five joints, over what it is carried with."""
    for k, name in ((0.12, 't3'), (0.22, 't4'), (0.26, 't5'), (0.22, 'snout'), (0.18, 'tip')):
        a.keys(name, *[(f, np.array(v, float) * k + a.c.base.get(name, np.zeros(3)), *own) for f, v, *own in keys])


def smite():
    """The right paw comes over and down, a beat after the foot that steps under it; and the left after it, because the weight has gone that way."""
    one, two = long('smite'), long('smite_2')
    a = Act('smite', one + two, over=0.50, sway=0.8)
    hit, _ = struck('smite')
    then, _ = struck('smite_2', one)
    a.step('R', 13, hit - 3, (-0.02, 0.62, -6.0), high=0.55, held=0.35, stamp=0.7)
    a.step('L', one - 1, then - 3, (-0.02, 0.78, 8.0), high=0.62, held=0.45, stamp=0.9)
    a.step('R', 98, 111, high=0.20, out=0.06)
    a.step('L', 112, 126, high=0.18, out=0.06)
    reach(a, 'R', 20, hit - 8, hit, hit + 9, hit + 27, (-1.75, 5.35, -0.55), (-1.05, 5.75, 1.55), (-0.38, 0.33, 2.95))
    reach(a, 'L', one + 13, then - 8, then, then + 11, then + 30, (1.70, 5.25, -0.35), (0.95, 5.70, 1.60), (0.36, 0.33, 3.05))
    lean(a, (0, (0, 0, 0)), (22, (-17, -16, -7)), (hit - 8, (-19, -20, -8)), (hit, (33, 15, 6), 'in'), (hit + 7, (37, 17, 7)), (one, (22, 12, 5)), (one + 17, (-13, 18, 8)), (then - 8, (-17, 22, 9)),
         (then, (36, -14, -6), 'in'), (then + 9, (41, -17, -7)), (then + 18, (30, -10, -4)), (one + two - 6, (0, 0, 0)))
    bow(a, (0, (0, 0, 0)), (24, (-46, 14, 8)), (hit - 6, (-52, 18, 10)), (hit + 4, (26, -10, -14)), (one + 2, (14, 8, -6)), (one + 18, (-40, -18, -10)), (then - 6, (-46, -20, -12)), (then + 5, (34, 12, 16)),
        (then + 20, (24, 6, 8)), (one + two - 8, (0, 0, 0)))
    a.keys('hips', (0, (0, 0, 0)), (24, (0, 0.05, -0.16)), (hit, (0, -0.16, 0.26), 'in'), (one, (0, -0.08, 0.18)), (one + 18, (0, 0.06, 0.02)), (then, (0, -0.15, 0.34), 'in'), (then + 12, (0, -0.13, 0.30)), (one + two - 6, (0, 0, 0)))
    _trails(a, {'RR': ((8, 26, hit - 2, hit + 16), 62.0, -30.0), 'LL': ((one + 4, one + 20, then - 2, then + 18), 66.0, -32.0)})
    a.layer(lambda f, ch: ch.add('feel', (34.0 * held(f, 10, 26, hit - 3, hit + 3) - 40.0 * dipped(f, hit + 2) + 34.0 * held(f, one + 6, one + 22, then - 3, then + 3) - 44.0 * dipped(f, then + 2), 0.0, 0.0)))
    a.mark(hit0=[hit, then], hit1=[hit + 5, then + 5], snd_whoosh=[hit - 9, then - 9], snd_slap=[hit, then], snd_drag=[hit + 12, then + 14])
    return a.cut(('othergods_smite', 0, one), ('othergods_smite_2', one, two))


def dipped(f, at, over=26.0):
    return bump(f, at, at + over) * (1.0 - smooth(at, at + over, f)) * 1.6


def _trails(a, arms):
    """Arms that only go up with the rest, to keep it on its feet: {arm: ((from, up, till, down), degrees up, ahead)}."""
    def goes(f, ch):
        for arm, (when, up, ahead) in arms.items():
            k = held(f, *when)
            ch.add('lift' + arm, np.array([up, ahead]) * k)
            ch['tone' + arm] = np.maximum(ch.v('tone' + arm, (4.2,)), 4.2 + 6.0 * k)
    a.layer(goes)


def scream():
    """It opens to the sky, all four arms and the blunt end of it, on one foot; not a sound comes out of it, and the sky draws."""
    n = long('scream')
    a, b = MOVES['othergods_scream']['pull']['window']
    s = Act('othergods_scream', n, over=0.56, sway=0.6, life=0.7)
    s.step('R', 16, b + 12, (-0.12, 0.30, -14.0), high=0.62, held=0.94, out=0.20, stamp=0.5, twirl=0.5)
    s.step('R', 89, 100, high=0.13, out=0.03)
    where = {'R': (-2.45, 5.55, 0.75), 'L': (2.30, 5.45, 0.55), 'RR': (-2.25, 4.35, -1.45), 'LL': (2.40, 4.65, -1.40)}
    for k, arm in enumerate(ARMS):
        side = -1.0 if arm[0] == 'R' else 1.0
        x, y, z = where[arm]
        first = 5 + 4 * k
        s.keys('go' + arm, (first, 0.0), (first + 17, 1.0), (b + 2, 1.0), (b + 21 + 2 * k, 0.0))
        s.keys('tone' + arm, (first, 4.2), (first + 14, 12.0), (b, 9.0), (b + 12, 5.0), (b + 24, 4.2))
        s.keys('to' + arm, (0, (0.50 * side, 0.85, 0.12)))
        s.keys('palm' + arm, (0, (-0.35 * side, 0.45, 0.85)))
        s.keys('bow' + arm, (0, (0.9 * side, -0.35, 0.0)))

        def draws(f, ch, arm=arm, k=k, at=np.array([x, y, z]), side=side):  # (they go on opening, and beckon, no two together)
            t = (f - a) / (b - a)
            beat = sin(tau * (2.0 * t - 0.21 * k))
            ch['at' + arm] = at + np.array([0.22 * side * smooth(0, 1, t), 0.34 * smooth(0, 1, t) + 0.12 * beat, -0.10 * beat]) - np.array([0.5 * side, 1.4, 0.0]) * (1.0 - smooth(4 + 4 * k, 30 + 3 * k, f))
            ch['bend' + arm] = np.array([-22.0 + 34.0 * beat])
        s.layer(draws)
    lean(s, (0, (0, 0, 0)), (13, (13, 0, 0)), (a, (-20, 4, 0)), (b, (-25, -4, 0)), (b + 13, (9, 0, 0)), (n - 6, (0, 0, 0)))
    bow(s, (0, (0, 0, 0)), (13, (24, 0, 0)), (a + 1, (-128, 0, 0)), (b, (-142, 10, 0)), (b + 14, (16, 0, 0)), (n - 6, (0, 0, 0)))
    s.keys('hips', (0, (0, 0, 0)), (13, (0, -0.13, 0.0)), (a, (0, 0.10, -0.05)), (b, (0, 0.13, -0.08)), (b + 13, (0, -0.12, 0.0)), (n - 6, (0, 0, 0)))

    def gapes(f, ch):
        k = held(f, a - 10, a, b - 4, b + 10)
        ch.add('feel', (-18.0 * k, 0.0, 52.0 * k + 5.0 * k * sin(f * 0.9)))
        ch['swell_tip'] = np.array([1.0 + 0.16 * k, 1.0 - 0.06 * k, 1.0 + 0.16 * k])
        for i, b_ in enumerate(('hips', 't1', 't2', 't3')):  # (it draws, and it fills)
            ch['swell_' + b_] = np.array([1.0 + 0.055 * k, 1.0, 1.0 + 0.065 * k]) * (1.0 + 0.012 * k * sin(0.55 * f - 0.8 * i))
        for i, b_ in enumerate(('t4', 't5', 'snout', 'tip')):
            ch.add(b_, (1.5 * k * sin(0.62 * f - 0.9 * i), 2.2 * k * sin(0.41 * f - 0.7 * i), 0.0))
    s.layer(gapes)
    s.mark(snd_breath=[8], snd_slap=[b + 13])
    return s


def eclipse():
    """It curls in over its feet, and the dark curls in with it; then it opens."""
    n = long('eclipse')
    hit, shut = struck('eclipse')
    a = Act('othergods_eclipse', n, over=0.40, sway=0.7)
    a.step('L', 7, 21, (-0.12, 0.10, -6.0), high=0.14, out=0.02)
    a.step('R', hit - 12, hit, (-0.34, 0.10, -20.0), high=0.32, out=0.22, stamp=1.0, peel=6)
    a.step('L', 68, 79, high=0.15, out=0.04)
    a.step('R', 80, 92, high=0.15, out=0.04)
    close = {'R': (0.10, 0.80, 2.05), 'L': (-0.05, 1.62, 2.10), 'RR': (-2.05, 0.75, 0.20), 'LL': (2.45, 0.70, -0.25)}
    wide = {'R': (-3.15, 3.55, 1.60), 'L': (3.00, 3.75, 1.30), 'RR': (-3.00, 2.15, -1.45), 'LL': (3.15, 2.30, -1.50)}
    for k, arm in enumerate(ARMS):
        side = -1.0 if arm[0] == 'R' else 1.0
        if len(arm) == 1:
            a.keys('go' + arm, (4 + 3 * k, 0.0), (24 + 3 * k, 1.0), (shut + 4, 1.0), (shut + 22, 0.0))
        else:  # (the two behind only hang, till it opens)
            a.keys('go' + arm, (hit - 13, 0.0), (hit - 1, 1.0), (shut + 4, 1.0), (shut + 22, 0.0))
        a.keys('tone' + arm, (4, 4.2), (24, 11.0), (hit - 8, 24.0), (hit, 40.0), (shut, 24.0), (shut + 12, 5.0), (n - 6, 4.2))
        a.key(0, 'smooth', **{'at' + arm: np.add(close[arm], (0.9 * side, -0.2, 0.3))}).key(hit - 9, 'smooth', **{'at' + arm: close[arm]}).key(hit + 1, 'snap', **{'at' + arm: wide[arm]})
        a.key(shut + 8, 'smooth', **{'at' + arm: np.add(wide[arm], (0.0, 0.35 if len(arm) == 1 else -0.40, 0.0))})
        a.keys('to' + arm, (0, (-0.75 * side, -0.35, 0.25)), (hit - 8, (-0.8 * side, -0.25, -0.1)), (hit + 1, (0.95 * side, 0.12, 0.2)))
        a.keys('palm' + arm, (0, (0.0, 0.0, -1.0)), (hit - 8, (0.0, 0.0, -1.0)), (hit + 1, (0.0, 0.15, 1.0)))
        a.keys('bow' + arm, (0, (0.9 * side, 0.2, 0.7)), (hit - 6, (0.9 * side, 0.2, 0.7)), (hit, (0.0, 1.0, 0.0)))
        a.keys('bend' + arm, (0, 0.0), (hit - 8, 38.0), (hit + 1, -30.0), (shut + 14, 0.0))
    lean(a, (0, (0, 0, 0)), (hit - 14, (40, 0, 0)), (hit - 7, (45, 0, 0)), (hit + 3, (-21, 0, 0), 'out'), (shut + 8, (-17, 0, 0)), (n - 5, (0, 0, 0)))
    bow(a, (0, (0, 0, 0)), (hit - 14, (22, 10, 0)), (hit - 6, (28, 12, 0)), (hit + 5, (-76, -8, 0)), (shut + 9, (-54, -4, 0)), (n - 5, (0, 0, 0)))
    a.keys('hips', (0, (0, 0, 0)), (hit - 12, (0, -0.22, -0.14)), (hit - 7, (0, -0.26, -0.16)), (hit + 2, (0, 0.12, 0.10), 'out'), (shut + 8, (0, 0.02, 0.04)), (n - 5, (0, 0, 0)))

    def folds(f, ch):
        k, o = held(f, 8, hit - 14, hit - 6, hit + 1), held(f, hit - 3, hit + 2, shut + 4, shut + 26)
        ch.add('feel', (-46.0 * k, 0.0, -14.0 * k + 58.0 * o + 5.0 * o * sin(f * 1.1)))
        for b in ('hips', 't1', 't2', 't3'):
            ch['swell_' + b] = np.array([1.0 + 0.05 * k + 0.06 * o, 1.0 - 0.03 * k, 1.0 + 0.04 * k + 0.05 * o])
    a.layer(folds)
    a.mark(hit0=hit, hit1=shut, snd_creep=[10], snd_breath=[24], snd_stamp=[hit])
    return a


def tremor():
    """It stamps: the right foot, and the left after it."""
    one, two = long('tremor'), long('tremor_2')
    first, then = MOVES['othergods_tremor']['wave']['frame'], one + MOVES['othergods_tremor_2']['wave']['frame']
    a = Act('tremor', one + two, over=0.62, sway=1.25)
    a.step('R', 9, first, (-0.10, 0.30, -10.0), high=0.95, held=0.72, out=0.10, stamp=1.0, twirl=0.4)
    a.step('L', first + 13, then, (0.10, 0.34, 8.0), high=1.00, held=0.66, out=0.10, stamp=1.0)
    a.step('R', then + 13, then + 25, high=0.16, out=0.04)
    a.step('L', then + 26, then + 39, high=0.16, out=0.04)
    lean(a, (0, (0, 0, 0)), (24, (-9, 9, 9)), (first - 5, (-11, 10, 11)), (first + 3, (19, -6, -3), 'in'), (first + 12, (9, -4, -2)), (then - 6, (-13, -10, -11)), (then + 3, (24, 7, 3), 'in'), (then + 17, (13, 3, 1)),
         (one + two - 6, (0, 0, 0)))
    bow(a, (0, (0, 0, 0)), (24, (-30, 0, 12)), (first - 4, (-38, 0, 16)), (first + 7, (30, 0, -8)), (first + 18, (4, 0, 0)), (then - 4, (-44, 0, -16)), (then + 8, (36, 0, 10)), (then + 22, (12, 0, 4)), (one + two - 6, (0, 0, 0)))
    a.keys('hips', (0, (0, 0, 0)), (24, (0, 0.09, 0)), (first - 5, (0, 0.12, 0)), (first + 4, (0, -0.16, 0.06), 'in'), (first + 14, (0, 0.0, 0.03)), (then - 5, (0, 0.13, 0.02)), (then + 4, (0, -0.21, 0.08), 'in'),
           (then + 18, (0, -0.05, 0.03)), (one + two - 6, (0, 0, 0)))

    def flung(f, ch):  # (its arms go up to keep it on the one foot, and come down with it)
        for arm, up in (('R', 34.0), ('L', 62.0), ('RR', 26.0), ('LL', 56.0)):
            k, m = held(f, 8, 26, first - 1, first + 7), held(f, first + 11, then - 14, then - 1, then + 7)
            other = {'R': 62.0, 'L': 34.0, 'RR': 56.0, 'LL': 26.0}[arm]
            ch.add('lift' + arm, (up * k + other * m - 14.0 * (bump(f, first, first + 16) + bump(f, then, then + 18)), 14.0 * (k + m)))
            ch['tone' + arm] = np.array([4.2 + 6.0 * max(k, m)])
        ch.add('feel', (24.0 * ring(f - first - 3) + 28.0 * ring(f - then - 3), 0.0, 20.0 * held(f, 8, 26, first, first + 20) + 24.0 * held(f, first + 14, then - 10, then, then + 24)))
        for i, b in enumerate(('hips', 't1', 't2', 't3')):  # (and the whole of it is jarred, from the ground up)
            j = 0.085 * ring(f - first - 1.5 * i, 15.0, 9.0) + 0.105 * ring(f - then - 1.5 * i, 15.0, 9.0)
            ch['swell_' + b] = np.array([1.0 + j, 1.0 - 0.8 * j, 1.0 + j])
    a.layer(flung)
    a.mark(snd_stamp=[first, then], snd_slap=[first + 5], snd_breath=[then + 16])
    return a.cut(('othergods_tremor', 0, one), ('othergods_tremor_2', one, two))


def fall():
    """It trips on its own dance: one foot set down across the other, all four arms go round for something to hold, and it goes over, once, on you."""
    name, n = 'othergods_fall', long('fall')
    (go, stop), far = MOVES[name]['motion']['window'], MOVES[name]['motion']['distance']
    hit, shut = struck('fall')
    a = Act(name, n, over=0.46, sway=0.5, travel=lambda f: far * min(1.0, max(0.0, (f - go) / (stop - go))))
    a.step('R', 6, 27, (0.78, 1.08, 20.0), high=0.46, held=0.2, out=0.42, stamp=0.3)  # (across, and before the other)
    a.step('R', go - 3, stop + 3, (-0.10, far + 0.30, -10.0), high=0.10, out=0.0, stamp=0.8)
    a.step('L', go, stop + 7, (HOME['L'][0], far + HOME['L'][1], HOME['L'][2]), high=0.10, out=0.0, stamp=0.8)
    a.step('R', n - 20, n - 9, (HOME['R'][0], far + HOME['R'][1], HOME['R'][2]), high=0.12, out=0.02)
    over = [(go - 10, 0.0), (go - 2, 9.0), (hit, 54.0), (hit + 7, 108.0), (stop - 13, 262.0), (stop - 3, 326.0), (stop + 7, 356.0), (stop + 13, 360.0)]

    def goes(f, ch):
        th = float(np.interp(f, [k for k, _ in over], [v for _, v in over]))
        th = float(np.mean([np.interp(f + d, [k for k, _ in over], [v for _, v in over]) for d in np.linspace(-3.5, 3.5, 15)])) if go - 12 < f < stop + 17 else th
        if th > 0.01:
            for k, v in rolled(th, 1.30 * held(f, go - 2, hit + 6, stop - 6, stop + 12)).items():
                ch.add(k, v)
        ball = held(f, go - 2, hit + 3, stop - 9, stop + 9)
        for s, late in (('R', 0), ('L', 3)):
            ch['tuck' + s] = np.array([held(f, go - 3 + late, go + 6 + late, stop - 8 + late, stop + 1 + late)])
            m = 1.0 if s == 'L' else -1.0
            ch['tuckat' + s] = np.array([0.05 * m, 0.42, 0.46]) * ball
            ch['tuckrot' + s] = np.array([-24.0 * ball, 6.0 * m, 0.0])
        for b, k in (('hips_rot', 0.0), ('t1', 13.0), ('t2', 17.0), ('t3', 10.0), ('t4', 5.0), ('t5', 0.0), ('snout', -4.0), ('tip', -4.0)):  # (it goes round itself)
            ch.add(b, (k * ball, 0.0, 0.0))
        ch['carry'] = np.array([0.62 + 0.38 * held(f, go - 8, go, stop + 2, stop + 16)])
        w = held(f, 14, 24, go + 1, hit + 3)  # (the arms go round, for something to hold)
        for k, arm in enumerate(ARMS):
            beat = tau * (f - 14) / 15.0 * (1.0 if arm[0] == 'R' else -1.0) + 1.3 * k
            ch.add('lift' + arm, (w * (46.0 + 40.0 * sin(beat)) + 38.0 * ball, w * 48.0 * sin(beat + 1.57)))
            ch['tone' + arm] = np.array([4.2 + 9.0 * w + 5.0 * ball])
        ch.add('feel', (30.0 * w + 104.0 * ball, 0.0, 34.0 * w * (1.0 - ball) - 22.0 * ball))  # (its crown is laid flat along it)
        for i, b in enumerate(('hips', 't1', 't2', 't3')):  # (a sack of it, flattened where it lies)
            j = 0.05 * ball * sin(np.radians(2.0 * th) + 0.9 * i) + 0.06 * ring(f - stop - 4 - i, 17.0, 10.0)
            ch['swell_' + b] = np.array([1.0 + 0.04 * ball + 0.5 * j, 1.0 - j, 1.0 + j])
    a.layer(goes)
    lean(a, (0, (0, 0, 0)), (16, (-6, -12, -4)), (27, (14, 13, 5)), (34, (-9, 4, 10)), (go, (18, 0, 0)), (hit, (12, 0, 0)), (stop - 6, (10, 0, 0)), (stop + 6, (24, 0, 0)), (stop + 17, (-10, 5, 3)), (n - 6, (0, 0, 0)))
    bow(a, (0, (0, 0, 0)), (16, (-12, 8, 0)), (27, (22, -8, 0)), (34, (-40, 0, 14)), (go + 2, (10, 0, 0)), (stop - 4, (0, 0, 0)), (stop + 8, (26, 0, 0)), (stop + 20, (-26, 14, 8)), (n - 5, (0, 0, 0)))
    a.keys('hips', (0, (0, 0, 0)), (27, (0.20, -0.08, 0.12)), (34, (0.10, 0.04, 0.02)), (go + 2, (0.0, 0.0, 0.10)), (hit, (0, 0, 0)), (stop, (0, 0, 0)), (stop + 9, (0, -0.34, 0.0)), (stop + 20, (0, 0.02, 0.0)), (n - 6, (0, 0, 0)))
    a.rolls.append((go - 1, stop + 9))
    a.mark(hit0=hit, hit1=shut, snd_slap=[hit + 6, hit + 24, stop - 2], snd_tumble=[hit], snd_stamp=[stop + 4], snd_breath=[stop + 14])
    return a


def spokes():
    """All four paws put down at once about it, and one foot: and what is cut in the stone breaks open again."""
    n, on = long('spokes'), MOVES['othergods_spokes']['marks']['frame']
    a = Act('othergods_spokes', n, over=0.44, sway=0.8)
    a.step('L', 10, on, (0.20, 0.26, 14.0), high=0.60, held=0.5, stamp=1.0)
    a.step('L', 55, 70, high=0.18, out=0.05)
    high = {'R': (-2.25, 5.10, 1.05), 'L': (2.25, 5.00, 0.95), 'RR': (-2.25, 4.30, -1.15), 'LL': (2.35, 4.50, -1.20)}
    down = {'R': (-1.70, 0.30, 2.50), 'L': (1.65, 0.30, 2.30), 'RR': (-2.45, 0.30, -1.40), 'LL': (2.55, 0.30, -1.45)}
    for k, arm in enumerate(ARMS):
        side = -1.0 if arm[0] == 'R' else 1.0
        z = 0.75 if len(arm) == 1 else -0.45
        late = (0, 1, 2, 1)[k]
        a.keys('go' + arm, (4 + 2 * k, 0.0), (19 + 2 * k, 1.0), (on + 14, 1.0), (on + 31, 0.0))
        a.keys('tone' + arm, (4, 4.2), (20, 13.0), (on - 9, 30.0), (on - 1, 48.0), (on + 12, 26.0), (on + 22, 6.0), (n - 5, 4.2))
        a.key(0, 'smooth', **{'at' + arm: np.add(high[arm], (0, -1.6, 0))}).key(on - 9, 'smooth', **{'at' + arm: high[arm]}).key(on + late, 'in', **{'at' + arm: down[arm]}).key(on + 14, 'smooth', **{'at' + arm: np.add(down[arm], (0.10 * side, 0.02, -0.1))})
        a.keys('to' + arm, (0, (0.45 * side, 0.85, 0.0)), (on - 8, (0.35 * side, 0.9, 0.1)), (on + late, (0.55 * side, -0.55, z)), (on + late + 4, (0.55 * side, -0.22, z)))
        a.keys('palm' + arm, (0, (0.0, 0.2, 1.0)), (on - 9, (0.0, 0.2, 1.0)), (on, (0.0, -1.0, 0.0)))
        a.keys('bend' + arm, (0, 0.0), (on - 9, -30.0), (on, 26.0), (on + 8, 4.0), (on + 26, 0.0))
        a.keys('bow' + arm, (0, (0.9 * side, 0.4, 0.0)), (on - 8, (0.9 * side, 0.4, 0.0)), (on, (0.7 * side, 0.9, 0.0)))
    lean(a, (0, (0, 0, 0)), (on - 10, (-19, 6, 0)), (on - 7, (-20, 6, 0)), (on + 1, (28, 0, 0), 'in'), (on + 13, (31, 0, 0)), (n - 6, (0, 0, 0)))
    bow(a, (0, (0, 0, 0)), (on - 9, (-66, 0, 0)), (on - 5, (-68, 0, 0)), (on + 6, (38, 0, 0)), (on + 18, (30, 10, 0)), (n - 6, (0, 0, 0)))
    a.keys('hips', (0, (0, 0, 0)), (on - 9, (0, 0.11, 0)), (on + 1, (0, -0.24, 0.06), 'in'), (on + 13, (0, -0.25, 0.06)), (n - 6, (0, 0, 0)))

    def jarred(f, ch):
        ch.add('feel', (22.0 * held(f, 8, on - 8, on, on + 5) - 38.0 * dipped(f, on + 2), 0.0, 26.0 * held(f, 8, on - 8, on + 2, on + 24)))
        for i, b in enumerate(('hips', 't1', 't2', 't3')):
            j = 0.10 * ring(f - on - 1.5 * i, 15.0, 9.0)
            ch['swell_' + b] = np.array([1.0 + j, 1.0 - 0.8 * j, 1.0 + j])
    a.layer(jarred)
    a.mark(snd_whoosh=[on - 8], snd_slap=[on, on + 1], snd_stamp=[on], snd_drag=[on + 18])
    return a


def acts():
    return [smite(), scream(), eclipse(), tremor(), fall(), spokes()]
