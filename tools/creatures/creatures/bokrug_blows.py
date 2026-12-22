"""
Bokrug's blows (docs/CREATURE_REVIEWS.md §64 as staged, data/bossMovesDeep.ts), each on its move's frames, what strikes held inside the game's
hit sphere on every frame it is open (check.py). A great lizard's or the lake's, all of them invented to fit:

    jaws      the head drawn back over his right shoulder with the jaws open, and thrown across to his left; they shut on the last frame
    lunge     laid flat, the rump working, and then the whole of him over the ground at a belly-low crawl; he digs in his forefeet to stop
    thrash    which throws his hind end round: the whole of him whirls once to his left and the tail comes round after it like a flail
    mire      the right forefoot lifted high and slapped down, and pressed; the shore wells up (the idol's alone)
    flood     he heaves up on his hind legs with the lake drawn up behind him, and lets the whole weight of him fall
    doom      he sinks flat, the fin standing and shivering, the tail drawn round him, and the lake goes in at his jaws (woken only)
    burst     and it comes out of him: he heaves up and bellows, all of the throat let go
"""

from __future__ import annotations

from math import cos, pi, sin, tau

import numpy as np
from scipy.interpolate import PchipInterpolator

from keykit import Channels

from bokrug_ways import (CONTACTS, FIN, MOVES, TAIL, about, carried_by, fins, home, lifted, lived, paced, reachable, rung, shaken, smooth, spun, strung, swum, tail,
                         told, treads)


def placed(c, pose):
    """A pose given by its own values, however he is carried (the hips' place from where he stands on his ground, bokrug.ONWARD): as what it adds to
    that."""
    return {k: np.atleast_1d(np.asarray(v, float)) + (c.onward if k == 'hips' else 0.0) - home(c, k) for k, v in pose.items()}


def _bone(c, mod, sk, pose, name):
    """Where a bone's head is with `pose` laid over the clip's carriage."""
    ch = Channels({k: np.asarray(v, float) for k, v in c.base.items()})
    for k, v in pose.items():
        ch.add(k, v)
    rot, pos, _ = mod.solve(sk, ch)
    return sk.world(rot, pos)[1][sk.index(name)]


# ---- the jaws

def jaws(sk, mod, stage):
    m = MOVES['bokrug_jaws']
    h0, h1 = m['hit']['window']
    c = told('bokrug_jaws', sk, mod, m['frames'], stage)
    high = 1.0 if stage else 0.0  # (woken he strikes down out of his height)
    rears = {'hips_rot': (-2, -5, -2), 'spine': (-2, -5, 1), 'chest': (-3, -8, 2)} if stage else {'hips_rot': (0, -6, -2), 'spine': (0, -6, 1), 'chest': (0, -9, 1)}
    coil = {**rears, 'hips': (0.13, 0.05 * high, -0.30), 'neck': (-14, -13, 0), 'nape': (-9, -11, 0), 'head': (16, -5, -7), 'jaw': (16, 0, 0),
            'clavL': (0, -4, -5), 'clavR': (0, 6, 6), 'morph_pouch': (0.35,), **tail((3.0, 8.0), (1.0, 1.0)), **fins(0.0 if stage else 0.12)}
    drawn = {**coil, 'hips': (0.16, 0.03 * high, -0.36), 'neck': (-17, -14, 0), 'nape': (-11, -12, 0), 'head': (19, -5, -9), 'jaw': (34, 0, 0), 'morph_pouch': (0.55,),
             **tail((3.6, 10.0), (1.5, 1.0))}

    def across(yaw, ahead, jaw, roll):
        """The head at `yaw` degrees of its sweep to his left, low, at the height the game wounds."""
        return placed(c, {'hips': (0.10 * -yaw / 34, -0.32, ahead), 'hips_rot': (1, 0.12 * yaw, 0), 'spine': (1, 0.15 * yaw, 0), 'chest': (3, 0.22 * yaw, -0.05 * yaw),
                          'neck': (11, 0.22 * yaw, 0), 'nape': (5, 0.16 * yaw, 0), 'head': (-14, 0.13 * yaw, roll), 'jaw': (jaw, 0, 0), 'morph_pouch': (0.0,),
                          'clavL': (0, -0.16 * yaw, 0), 'clavR': (0, -0.16 * yaw, 0)})
    beats = [(20, 'smooth', 0.5, coil), (h0 - 4, 'smooth', 0.2, drawn), (h0, 'in', 0.0, across(-36, 0.10, 12, -8)), (h0 + 2, 'linear', 0.0, across(-9, 0.24, 14, 2)),
             (h1, 'linear', 0.0, across(34, 0.14, -25, 10)), (h1 + 4, 'out', 0.2, across(46, 0.02, -27, 14)),
             (h1 + 6, 'out', 0.0, {**tail((-3.5, -11.0), (0.0, 1.0)), **fins(0.16 if stage == 0 else 0.0)}),
             (h1 + 18, 'smooth', 0.6, {**{k: 0.35 * v for k, v in across(24, 0.05, -22, 4).items() if k != 'jaw'}, 'jaw': (0, 0, 0), **tail((1.5, 6.0), (0.0, 0.0)),
                                       **fins(0.0)})]
    strung(c, beats)

    def swallows(f, ch):
        u = (f - h1 - 14) / 14
        if 0.0 < u < 1.0:
            ch['morph_eyes'] = ch.v('morph_eyes', (0.0,)) + sin(pi * u) ** 0.8
            ch['morph_pouch'] = ch.v('morph_pouch', (0.0,)) + 0.5 * sin(pi * u) ** 2
            ch.add('neck', (4.0 * sin(pi * u), 0.0, 0.0))
            ch.add('head', (-6.0 * sin(pi * u), 0.0, 0.0))
    c.layer(swallows)
    lived(c, lambda f: 1.0 - 0.8 * smooth(18, 30, f) * smooth(h1 + 16, h1 + 4, f))
    shaken(c, 22, h0 - 3, 0.5)
    far = m['motion']['distance']
    treads(c, mod, {'handR': [(29, h0 + 1, (0.0, far), 0.0, 0.20)], 'footL': [(h0 - 3, h1 + 2, (0.0, far), 0.0, 0.24)], 'handL': [(h1, h1 + 11, (0.0, far), 0.0, 0.32)],
                    'footR': [(h1 + 1, h1 + 14, (0.0, far), 0.0, 0.26)]}, carried_by('bokrug_jaws'))
    return c.layer(reachable(mod, sk, c)).mark(hit0=h0, hit1=h1, cry=h0 - 4)


# ---- the rush, and the whirl it ends in

def _brink(c):
    """Where the rush leaves him: pulled up on his dug-in forefeet, bent round to his right with his hind end already going."""
    return placed(c, {'hips': (0.12, -0.24, -0.22), 'hips_rot': (4, -7, -2), 'spine': (1, -5, 0), 'chest': (0, -6, 3), 'neck': (0, -7, 0), 'nape': (0, -6, 0),
                      'head': (-4, -5, -4),
                      'jaw': (2, 0, 0), 'morph_pouch': (0.2,), 'clavL': (0, 0, 4), 'clavR': (0, 0, -4)}) | tail((-2.0, -6.0), (3.0, 1.5))


RUSH = {'handR': -0.08, 'footL': 0.0, 'handL': 0.42, 'footR': 0.5}  # the crawl at its fastest: a hind foot and the other fore together, the fore a little
# before it, so that each forefoot is up and away before the hind foot of its own side comes down behind it


def lunge(sk, mod, stage):
    m = MOVES['bokrug_lunge']
    (w0, w1), far = m['motion']['window'], m['motion']['distance']
    h0, h1 = m['hit']['window']
    c = told('bokrug_lunge', sk, mod, m['frames'], stage)
    n = c.frames
    flat = {'hips_rot': (0, 0, 0), 'spine': (1, 0, 0), 'chest': (4, 0, 0), 'neck': (8, 0, 0), 'nape': (3, 0, 0), 'clavL': (0, 0, 7), 'clavR': (0, 0, -7),
            'morph_pouch': (0.0,)}
    sinks = {**placed(c, {**flat, 'hips': (0.0, -0.36, -0.30), 'head': (-14, 0, 0), 'jaw': (-20, 0, 0)}), **tail((2.0, 7.0), (0.0, 1.0)), **fins(-0.5 if stage else -0.0)}
    gathers = {**placed(c, {**flat, 'hips': (0.0, -0.34, -0.52), 'hips_rot': (3, 0, 0), 'chest': (5, 0, 0), 'neck': (7, 0, 0), 'head': (-16, 0, 0), 'jaw': (-12, 0, 0)}),
               **tail((3.0, 10.0), (3.0, 1.0)), **fins(-0.62 if stage else -0.0)}
    goes = {**placed(c, {**flat, 'hips': (0.0, -0.30, 0.22), 'hips_rot': (1, 0, 0), 'spine': (0, 0, 0), 'chest': (1, 0, 0), 'neck': (5, 0, 0), 'nape': (1, 0, 0),
                         'head': (-8, 0, 0),
                         'jaw': (10, 0, 0), 'clavL': (0, 0, 0), 'clavR': (0, 0, 0)}), **tail((0.0, 0.0), (4.0, 1.0)), **fins(-0.7 if stage else 0.0)}
    stops = {**placed(c, {**flat, 'hips': (0.03, -0.27, -0.30), 'hips_rot': (6, -2, 0), 'chest': (-1, -2, 0), 'neck': (-3, -2, 0), 'nape': (-3, 0, 0),
                          'head': (3, -2, -2), 'jaw': (6, 0, 0),
                          'morph_pouch': (0.3,)}), **tail((-1.0, 0.0), (6.0, 3.0)), **fins(-0.3 if stage else 0.18)}
    strung(c, [(15, 'smooth', 0.5, sinks), (w0 - 4, 'smooth', 0.3, gathers), (w0 + 3, 'in', 0.0, goes), (w1 - 3, 'linear', 0.0, goes), (w1 + 4, 'out', 0.2, stops)],
           end={**_brink(c), **fins(-0.2 if stage else 0.1)})

    def works(f, ch):  # the rump works from side to side before he goes, as a cat's does
        e = smooth(17, 24, f) * smooth(w0 + 1, w0 - 5, f)
        q = sin(tau * f / 9.0)
        ch.add('hips', (0.05 * e * q, 0.0, 0.0))
        ch.add('hips_rot', (0.0, 3.2 * e * q, 1.5 * e * q))
        ch.add('spine', (0.0, -2.6 * e * q, 0.0))
        for k, name in enumerate(TAIL):
            ch.add(name, (0.0, (1.0 + 0.7 * k) * e * sin(tau * f / 9.0 - 0.7 * k), 0.0))
    c.layer(works)
    beats = 2.0
    stride, half = far / beats, 0.92
    duty = 2 * half / stride

    def crawls(f, ch):
        """Two strides of it in the third of a second: every foot down only while the ground goes back under it."""
        if not w0 - 3 < f < w1 + 3:
            return
        u = (f - w0) * beats / (w1 - w0)
        fade = smooth(w0 - 3, w0 + 2, f) * smooth(w1 + 3, w1 - 1, f)
        a = tau * u
        hips, chest = -17.0 * fade * cos(a - 0.4), 15.0 * fade * cos(a + 0.1)
        ch.add('hips_rot', (0.0, hips, 4.0 * fade * sin(a)))
        ch.add('spine', (0.0, 0.45 * (chest - hips), 0.0))
        ch.add('chest', (0.0, 0.55 * (chest - hips), -5.0 * fade * sin(a)))
        ch.add('neck', (0.0, -0.5 * chest, 0.0))
        ch.add('nape', (0.0, -0.3 * chest, 0.0))
        ch.add('head', (0.0, -0.2 * chest + 3.0 * fade * sin(a), 0.0))
        ch.add('hips', (0.06 * fade * sin(a), 0.05 * fade * cos(2 * a), 0.0))
        swum(ch, a - 0.4 - pi / 2, 12.0 * fade, 30.0 * fade, lag=0.75, hips=hips)
        for limb, at in RUSH.items():
            along, air = paced(u - at, duty, half)
            up = 0.0 if air is None else lifted(ch, limb, air, (0.30 if limb.startswith('hand') else 0.24) * fade)
            ch.add(limb, (0.0, up, fade * (along + (0.12 + 0.12 * stage if limb.startswith('hand') else 0.26 - 0.12 * stage))))
    c.layer(crawls)
    lived(c, lambda f: smooth(24, 10, f))
    shaken(c, 22, w0 - 2, 0.7)
    held = {'footL': [(6, 14, (0.0, 0.34), 0.0, 0.16), (w0 - 1, w0, (0.0, 0.0), 0.0, 0.0)], 'footR': [(14, 22, (0.0, 0.34), 0.0, 0.16), (w0 - 1, w0, (0.0, 0.0), 0.0, 0.0)]}
    treads(c, mod, held)
    c.contacts = [(limb, a, min(b, w0 - 4)) for limb, a, b in c.contacts if a < w0 - 6]
    for limb in CONTACTS:
        c.plant(limb, w1 + 4, n)
    return c.layer(reachable(mod, sk, c)).mark(hit0=h0, hit1=h1, cry=w0 - 2, handR=w1, handL=w1 + 2)


ROUND = PchipInterpolator((0, 6, 11, 15, 18, 19, 20, 21, 22, 23, 24, 28, 32, 37, 43, 62),  # how far round he has gone, to his left
                          (0, -13, 4, 32, 62, 92, 133, 180, 227, 274, 316, 352, 361, 365, 360, 360))
TRAILS = PchipInterpolator((0, 6, 11, 18, 19, 21, 23, 24, 27, 33, 42, 52, 62), (0, 14, -30, -62, -28, 0, 32, 70, 92, 34, -28, 11, 0))  # and how far the tail is bent off straight behind
FEET = {'footR': (7, 34, 0.50), 'footL': (8, 32, 0.46), 'handR': (9, 30, 0.34), 'handL': (12, 33, 0.24)}  # each foot leaves the ground, lands, and how high it is thrown


def thrash(sk, mod, stage):
    m = MOVES['bokrug_thrash']
    h0, h1 = m['hit']['window']
    c = told('bokrug_thrash', sk, mod, m['frames'], stage)
    begins = {**_brink(c), **fins(-0.2 if stage else 0.1)}
    low = {'jaw': (-8, 0, 0), 'morph_pouch': (0.0,), 'nape': (0, 0, 0)}
    winds = placed(c, {**low, 'hips': (0.10, -0.32, -0.26), 'hips_rot': (3, -3, -3), 'spine': (2, -7, 0), 'chest': (3, -9, 4), 'neck': (3, -10, 0),
                       'nape': (1, -8, 0), 'head': (-7, -6, -7)})
    leads = placed(c, {**low, 'hips': (0.0, -0.24, 0.0), 'hips_rot': (6, 0, -8), 'spine': (1, 7, -2), 'chest': (0, 9, -3), 'neck': (2, 12, 0), 'nape': (0, 10, 0),
                       'head': (-7, 10, 8),
                       'jaw': (4, 0, 0)})
    flung = placed(c, {**low, 'hips': (0.0, -0.20, 0.05), 'hips_rot': (7, 0, -10), 'spine': (1, 8, -2), 'chest': (0, 9, -3), 'neck': (2, 10, 0), 'nape': (0, 8, 0),
                       'head': (-7, 8, 8),
                       'jaw': (12, 0, 0)})
    lands = placed(c, {**low, 'hips': (-0.10, -0.35, 0.02), 'hips_rot': (0, 0, 5), 'spine': (1, -5, 1), 'chest': (4, -6, 3), 'neck': (11, -9, 0),
                       'nape': (4, -7, 0), 'head': (-10, -6, -8),
                       'jaw': (-14, 0, 0)})
    strung(c, [(6, 'smooth', 0.0, {**winds, **fins(-0.3 if stage else 0.05)}), (13, 'smooth', 0.2, leads), (h1, 'smooth', 0.0, {**flung, **fins(-0.15 if stage else 0.28)}),
               (35, 'smooth', 0.3, lands), (47, 'smooth', 0.5, {k: -0.22 * v for k, v in lands.items()} | fins(0.0))], start=begins)
    c.key(0, **{n: home(c, n) + begins[n] for n in TAIL if n not in c.keys})
    bent = np.linspace(0.7, 1.3, len(TAIL)) / len(TAIL)

    def whirls(f, ch):
        go = float(ROUND(f))
        feet = {limb: ch.v(limb).copy() for limb in CONTACTS}
        turns = {limb: ch.v(limb + '_rot').copy() for limb in CONTACTS}
        spun(ch, mod, go)
        for limb, (leaves, down, high) in FEET.items():
            if leaves < f < down:
                u = (f - leaves) / (down - leaves)
                way = go * smooth(0.0, 0.22, u) + (360.0 - go) * smooth(0.80, 1.0, u)
            else:
                u, way = 0.0, 0.0
            ch[limb], ch[limb + '_rot'] = feet[limb], turns[limb]
            up = lifted(ch, limb, u, high) if u else 0.0
            if stage and limb.startswith('hand'):  # (his forefeet stand nearer under him, woken: they are flung wide of his belly)
                ch.add(limb, ((0.42 if limb == 'handL' else -0.42) * smooth(0.0, 0.25, u) * smooth(1.0, 0.75, u), 0.0, 0.0))
            ch[limb] = about(way, ch.v(limb)) + [0.0, up, 0.0]
            ch.add(limb + '_rot', (0.0, way, 0.0))
        air = smooth(8, 15, f) * smooth(38, 27, f)
        for k, name in enumerate(TAIL):
            level = -float(np.asarray(c.base[name])[0]) - (9.0 if k == 0 else 0.0)  # (it goes round level, at the height of a man)
            ch.add(name, (air * level, bent[k] * float(TRAILS(f)), 0.0))
        for k, name in enumerate(FIN):  # the fin dragged over by it, late
            ch.add(name, (0.0, 0.0, 13.0 * smooth(10, 19, f - 0.4 * k) * smooth(33, 25, f - 0.4 * k) * (1.0 if stage else 0.35)))
    c.layer(whirls)
    rung(c, FEET['handL'][1], 0.9)
    lived(c, lambda f: smooth(34, 46, f))
    for limb, (leaves, down, _) in FEET.items():
        c.plant(limb, down + 8, c.frames)
    return c.layer(reachable(mod, sk, c)).mark(hit0=h0, hit1=h1, **{limb: down for limb, (_, down, _) in FEET.items()})


# ---- the shore, the lake and the doom

def mire(sk, mod, stage=0):
    m = MOVES['bokrug_mire']
    at = m['pool']['frame']
    c = told('bokrug_mire', sk, mod, m['frames'], stage)
    leans = {'hips': (0.17, 0.02, -0.12), 'hips_rot': (-2, 4, -2), 'spine': (-2, 3, -3), 'chest': (-3, 4, -8), 'neck': (-3, -8, 0), 'nape': (-3, -7, 0), 'head': (7, -8, 5),
             'jaw': (3, 0, 0), 'clavR': (0, 8, -14), 'clavL': (0, 0, -5), 'morph_pouch': (0.25,), **tail((-2.0, -7.0), (1.0, 1.0)), **fins(0.16)}
    raised = {**leans, 'hips': (0.20, 0.03, -0.15), 'chest': (-5, 5, -11), 'neck': (-7, -7, 0), 'head': (9, -8, 6), 'jaw': (9, 0, 0), 'clavR': (0, 10, -20),
              'morph_pouch': (0.55,),
              **tail((-2.6, -9.0), (1.5, 1.5)), **fins(0.30)}
    falls = {'hips': (-0.10, 0.0, 0.14), 'hips_rot': (1, -4, 4), 'spine': (1, -3, 3), 'chest': (2, -5, 7), 'neck': (2, 3, 0), 'nape': (1, 4, 0),
             'head': (-3, 4, -6), 'jaw': (-2, 0, 0),
             'clavR': (0, -8, 8), 'clavL': (0, 0, -3), 'morph_pouch': (0.0,), **tail((2.0, 8.0), (2.0, 2.0)), **fins(0.05)}
    presses = {**falls, 'hips': (-0.13, 0.0, 0.17), 'chest': (2, -7, 8), 'head': (-3, 1, -7), 'jaw': (4, 0, 0), **tail((0.5, 3.0), (0.0, 0.5))}
    strung(c, [(16, 'smooth', 0.4, leans), (at - 6, 'smooth', 0.2, raised), (at, 'in', 0.0, falls), (at + 12, 'smooth', 0.3, presses),
               (at + 24, 'smooth', 0.5, {'hips': (0.05, 0.0, -0.04), 'chest': (-1, 1, -2), 'neck': (-2, 0, 0), 'head': (2, 0, 1), **tail((-1.0, -3.0), (0.0, 0.0)),
                                         **fins(0.0)})])
    hand, back = 'handR', 11
    stand = c.base[hand]
    c.key(6, ease='linear', slapR=(0.0, 0.0, 0.0), palmR=(0.0, 0.0, 0.0))
    c.key(19, ease='smooth', slapR=(-0.18, 1.25, 0.30), palmR=(16.0, 8.0, 0.0))
    c.key(at - 6, ease='smooth', slapR=(-0.10, 1.62, 0.42), palmR=(-38.0, -16.0, 1.0))
    c.key(at - 4, ease='smooth', slapR=(-0.10, 1.66, 0.46), palmR=(-40.0, -18.0, 1.0))
    c.key(at, ease='in', slapR=(-0.06, 0.0, 0.62), palmR=(0.0, 0.0, 0.0))
    c.key(at + 13, ease='smooth', slapR=(-0.06, 0.0, 0.62), palmR=(0.0, 0.0, 0.0))
    treads(c, mod)
    c.contacts = [(limb, a, b) for limb, a, b in c.contacts if limb != hand] + [(hand, 0, 5), (hand, at + 1, at + 12), (hand, at + 14 + back, c.frames)]

    def slaps(f, ch):
        """The forefoot by where it is from its stand (`slapR`), its palm by its pitch and its toes' (`palmR`); then it is set back under him."""
        turn = ch.v('palmR')
        where = ch.v('slapR').copy()
        if f > at + 13:
            u = min(1.0, (f - at - 13) / back)
            where = where * [1.0, 0.0, 1.0] * (1.0 - smooth(0.0, 1.0, u)) + [0.0, lifted(ch, hand, u, 0.26) if u < 1.0 else 0.0, 0.0]
        else:
            ch.add(hand + '_rot', (turn[0], 0.0, 0.0))
            ch.add('toesR', (turn[1], 0.0, 0.0))
        ch[hand] = np.asarray(stand, float) + where
    c.layer(slaps)
    rung(c, at, 1.1)
    lived(c, lambda f: 1.0 - smooth(18, 28, f) * smooth(at + 24, at + 10, f))
    shaken(c, at - 14, at - 5, 0.5)
    return c.layer(reachable(mod, sk, c)).mark(cast=at, handR=[at, at + 13 + back])


def flood(sk, mod, stage):
    """Up off his belly by his hind legs and the tail, the forefeet hanging, the head going back and the throat filling; there he hangs; and comes
    down flat."""
    m = MOVES['bokrug_flood']
    at = m['wave']['frame']
    c = told('bokrug_flood', sk, mod, m['frames'], stage)
    crouch = placed(c, {'hips': (0.0, -0.35, -0.10), 'hips_rot': (2, 0, 0), 'spine': (1, 0, 0), 'chest': (3, 0, 0), 'neck': (11, 0, 0), 'nape': (4, 0, 0),
                        'head': (-14, 0, 0),
                        'jaw': (-23, 0, 0), 'clavL': (0, 0, 5), 'clavR': (0, 0, -5)}) | tail((1.0, 3.0), (0.0, 0.0)) | fins(-0.2 if stage else 0.0)
    top = placed(c, {'hips': (0.0, -0.10, -0.34), 'hips_rot': (-29, 0, 2), 'spine': (-13, 1, 0), 'chest': (-10, 2, 1), 'neck': (-7, 2, 0), 'nape': (-6, 1, 0),
                     'head': (13, 2, -3),
                     'jaw': (-2, 0, 0), 'clavL': (0, 0, 6), 'clavR': (0, 0, -6), 'morph_pouch': (0.9,), 'morph_breath': (0.9,),
                     'tail1': (9, -3, 0), 'tail2': (8, -4, 0), 'tail3': (5, -5, 0), 'tail4': (3, -6, 0), 'tail5': (3, -7, 0), 'tail6': (3, -8, 0),
                     'tail7': (2, -8, 0), 'tail8': (1, -8, 0)})
    hangs = {**top, **placed(c, {'hips': (0.03, -0.04, -0.36), 'hips_rot': (-33, 0, 3), 'spine': (-14, 1, 0), 'chest': (-11, 2, 2), 'neck': (-10, 2, 0),
                                 'nape': (-7, 1, 0), 'head': (16, 2, -4),
                                 'jaw': (9, 0, 0), 'morph_pouch': (1.25,)})}
    down = placed(c, {'hips': (0.0, -0.33, 0.26), 'hips_rot': (1, 0, 0), 'spine': (1, 0, 0), 'chest': (4, 0, 0), 'neck': (11, 0, 0), 'nape': (5, 0, 0),
                      'head': (-15, 0, 0), 'jaw': (6, 0, 0),
                      'clavL': (0, 0, 9), 'clavR': (0, 0, -9), 'morph_pouch': (0.0,), 'morph_breath': (1.3,)}) | tail((0.0, 0.0), (5.0, 5.0)) | fins(-0.45 if stage else 0.42)
    shut = {**down, **placed(c, {'hips': (0.0, -0.34, 0.20), 'jaw': (-22, 0, 0), 'head': (-17, 0, 0), 'morph_breath': (0.4,)})} | tail((0.0, 0.0),
            (0.0, 0.0)) | fins(-0.10 if stage else 0.05)
    strung(c, [(11, 'smooth', 0.4, crouch), (33, 'smooth', 0.4, {**top, **fins(0.0 if stage else 0.34)}), (at - 6, 'smooth', 0.2, {**hangs, **fins(0.0 if stage else 0.40)}),
               (at, 'in', 0.0, down), (at + 9, 'out', 0.3, shut), (at + 30, 'smooth', 0.6, {k: 0.3 * v for k, v in shut.items()})])
    hung = {s: _bone(c, mod, sk, hangs, 'arm' + s) for s in 'LR'}

    def paws(f, ch):
        """The forefeet let go of the ground one after the other, hang before him with the claws spread, and are set down ahead of where they stood."""
        for s, m_, leaves, by in (('L', 1.0, 13, 0.0), ('R', -1.0, 16, 1.0)):
            limb, stand = 'hand' + s, np.asarray(c.base['hand' + s], float)
            land, home_ = stand + [0.16 * m_, 0.0, 0.52], at + 22 + 9 * by
            hang = hung[s] + [0.62 * m_, -1.12 + 0.10 * by, 0.86 - 0.12 * by] + [0.0, 0.05 * sin(tau * f / 27.0 + by), 0.04 * sin(tau * f / 33.0 + 2.0 * by)]
            if f < leaves:
                continue
            if f <= at:
                up, fall = smooth(leaves, 34 + 2 * by, f), min(1.0, max(0.0, (f - at + 7) / 7)) ** 2
                place = (stand + (hang - stand) * up) * (1.0 - fall) + land * fall
                ch.add(limb + '_rot', (46.0 * up * (1.0 - fall) * (1.0 - 0.9 * smooth(at - 14, at - 5, f)) - 24.0 * smooth(at - 14, at - 5, f) * (1.0 - fall), 0.0,
                                       14.0 * m_ * up * (1.0 - fall)))
                ch.add('toes' + s, (18.0 * up * smooth(at - 6, at - 16, f) - 16.0 * smooth(at - 14, at - 5, f) * (1.0 - fall), 0.0, 0.0))
                ch[limb] = place
            elif f <= home_:
                ch[limb] = land
            else:
                u = min(1.0, (f - home_) / 12)
                ch[limb] = land + (stand - land) * smooth(0.0, 1.0, u) + [0.0, lifted(ch, limb, u, 0.28) if u < 1.0 else 0.0, 0.0]
    treads(c, mod)
    c.contacts = [(limb, a, b) for limb, a, b in c.contacts if limb.startswith('foot')]
    for limb, leaves, home_ in (('handL', 13, at + 22), ('handR', 16, at + 31)):
        c.contacts += [(limb, 0, leaves), (limb, at + 1, home_), (limb, home_ + 13, c.frames)]
    c.layer(paws)
    rung(c, at, 1.5, long=34)
    lived(c, lambda f: smooth(20, 8, f) + smooth(at + 14, at + 30, f))
    shaken(c, 26, at - 4, 1.0)
    return c.layer(reachable(mod, sk, c)).mark(cast=at, cry=at - 14, handL=[at, at + 34], handR=[at, at + 43])


def _brim(c):
    """The lake in him: down over it on bent forelegs as a lizard drinks, the throat and the flanks swollen, the tail drawn round to his left, the
    jaws laid wide on the water."""
    return placed(c, {'hips': (0.0, -0.30, -0.10), 'hips_rot': (-2, 2, 0), 'spine': (-3, 2, 0), 'chest': (0, 2, 0), 'neck': (17, 2, 0), 'nape': (9, 1, 0),
                      'head': (-20, 0, 0), 'jaw': (14, 0, 0),
                      'clavL': (0, 0, 9), 'clavR': (0, 0, -9), 'morph_pouch': (1.5,), 'morph_breath': (2.0,), 'morph_eyes': (0.35,),
                      'tail1': (-4, -12, 0), 'tail2': (-4, -15, 0), 'tail3': (-3, -18, 0), 'tail4': (0, -20, 0), 'tail5': (2, -21, 0), 'tail6': (3, -21, 0),
                      'tail7': (3, -19, 0), 'tail8': (2, -16, 0)}
                  ) | {n: np.array([4.0 - 0.8 * k, 0.0, 0.0]) for k, n in enumerate(FIN)}


SPRAWLED = {'handL': (0.30, 0.30), 'handR': (0.30, 0.30)}  # where the forefeet are set as he sinks: (out, ahead)
DROPS = 42  # the frame of the burst on which he comes down on his forefeet again


def doom(sk, mod, stage=1):
    m = MOVES['bokrug_doom']
    a, b = m['pull']['window']
    c = told('bokrug_doom', sk, mod, m['frames'], stage)
    brim = _brim(c)
    lifts = {'hips': (0.0, 0.0, -0.08), 'hips_rot': (-1, 0, 0), 'chest': (-1, 0, 0), 'neck': (-5, 0, 0), 'nape': (-3, 0, 0), 'head': (4, 0, 0), 'jaw': (6, 0, 0),
             **tail((-1.0, -3.0), (1.0, 1.0))}
    sinks = {k: 1.0 * v for k, v in brim.items()} | placed(c,
            {'morph_pouch': (0.0,), 'morph_breath': (0.0,), 'morph_eyes': (0.0,), 'jaw': (-4, 0, 0), 'head': (-16, 0, 0)}) | tail((-7.0, -10.0), (-7.0, 1.0))
    strung(c, [(8, 'smooth', 0.2, lifts), (a - 1, 'smooth', 0.4, sinks), (a + 14, 'smooth', 0.2, placed(c, {'jaw': (9, 0, 0), 'head': (-20, 0, 0)}))], end=brim)

    def draws(f, ch):
        """The lake goes in at his jaws in four long draughts, each deeper: the throat and the flanks fill by them, and the fin shivers the more."""
        u = min(1.0, max(0.0, (f - a) / (b - a)))
        full = u + 0.055 * sin(tau * 4 * u) * smooth(1.0, 0.86, u)
        gulp = max(0.0, sin(tau * 4 * u - 0.6)) * smooth(0.0, 0.08, u) * smooth(1.0, 0.94, u)
        ch['morph_pouch'] = home(c, 'morph_pouch') * (1.0 - smooth(4, a, f)) + 1.5 * full
        ch['morph_breath'] = np.array([2.0 * full])
        ch['morph_eyes'] = np.array([0.35 * u + 0.5 * gulp])
        over = sin(tau * 1.5 * u) * smooth(0.0, 0.15, u) * smooth(1.0, 0.85, u)  # (and the head goes over the water from side to side)
        ch.add('hips', (0.05 * over, 0.035 * gulp, 0.05 * gulp))
        ch.add('hips_rot', (0.0, 1.5 * over, 1.5 * over))
        ch.add('chest', (-1.5 * gulp, 2.0 * over, 0.0))
        ch.add('neck', (4.0 * gulp, 3.0 * over, 0.0))
        ch.add('head', (-4.5 * gulp, 4.0 * over, 3.0 * over))
        within = smooth(a - 14, a, f) * smooth(c.frames, c.frames - 4, f)
        ch.add('jaw', (7.0 * gulp - 3.0 * within, 0.0, 0.0))
        shiver = (0.6 + 3.2 * u) * within
        for k, name in enumerate(FIN):
            ch.add(name, (0.5 * shiver * sin(tau * f / 6.0 - 0.9 * k), 0.0, shiver * sin(tau * f / 5.0 - 0.7 * k)))
    c.layer(draws)
    shaken(c, a + 20, c.frames - 5, 0.9)
    treads(c, mod, {'handL': [(7, 18, SPRAWLED['handL'], 8.0, 0.22)], 'handR': [(12, 23, SPRAWLED['handR'], 8.0, 0.22)]})
    return c.layer(reachable(mod, sk, c)).mark(cast=a, handL=18, handR=23)


def doom_burst(sk, mod, stage=1):
    m = MOVES['bokrug_doom_burst']
    h0, h1 = m['hit']['window']
    c = told('bokrug_doom_burst', sk, mod, m['frames'], stage)
    brim = _brim(c)
    clench = {**brim, **placed(c, {'hips': (0.0, -0.34, -0.34), 'hips_rot': (-1, 2, 0), 'chest': (3, 2, 0), 'neck': (16, 1, 0), 'nape': (8, 0, 0),
                                   'head': (-18, 0, 0), 'jaw': (-20, 0, 0),
                                   'morph_pouch': (1.75,), 'morph_breath': (2.2,), 'morph_eyes': (1.0,)}), **fins(-0.35)}
    up = placed(c, {'hips': (0.0, -0.10, 0.02), 'hips_rot': (-14, 0, 0), 'spine': (-10, 0, 0), 'chest': (-9, 0, 0), 'neck': (-15, 0, 0), 'nape': (-10, 0, 0),
                    'head': (4, 0, -2),
                    'jaw': (24, 0, 0), 'morph_pouch': (0.7,), 'morph_breath': (0.4,), 'morph_eyes': (0.0,), 'clavL': (0, 0, -4), 'clavR': (0, 0, 4)}) | tail((3.0,
                            8.0), (7.0, 7.0)) | fins(0.0)
    let = {**up, **placed(c, {'hips_rot': (-15, 1, 2), 'head': (0, 3, 4), 'nape': (-11, 2, 0), 'jaw': (28, 0, 0), 'morph_pouch': (-0.25,),
                              'morph_breath': (-0.5,)}), **tail((-3.0, -10.0), (4.0, 5.0))}
    spent = placed(c, {'hips': (0.02, -0.28, 0.12), 'hips_rot': (-1, 0, 0), 'spine': (0, 0, 0), 'chest': (2, 0, 0), 'neck': (5, -2, 0), 'nape': (2, -2, 0),
                       'head': (-6, -2, 2), 'jaw': (0, 0, 0),
                       'morph_pouch': (-0.1,), 'morph_breath': (0.7,)}) | tail((1.0, 5.0), (0.0, 0.0)) | fins(-0.16)
    strung(c, [(12, 'smooth', 0.1, clench), (h0, 'in', 0.0, up), (h0 + 5, 'linear', 0.0, let),
               (h1 + 8, 'smooth', 0.2, {**let, 'hips_rot': let['hips_rot'] + [2.0, 0.0, -3.0], 'jaw': let['jaw'] - 8.0}),
               (DROPS, 'in', 0.0, spent), (DROPS + 11, 'smooth', 0.5, {k: 0.45 * v for k, v in spent.items()})], start=brim)

    def bellows(f, ch):  # the cry shakes the head and the fin as it leaves him
        e = smooth(h0 - 2, h0 + 2, f) * smooth(h1 + 14, h1 + 4, f)
        ch.add('head', (1.6 * e * sin(tau * f / 4.3), 1.2 * e * sin(tau * f / 5.1), 0.0))
        ch.add('jaw', (2.4 * e * sin(tau * f / 4.3 + 0.6), 0.0, 0.0))
        for k, name in enumerate(FIN):
            ch.add(name, (0.0, 0.0, 3.5 * e * sin(tau * f / 5.0 - 0.7 * k)))
    c.layer(bellows)
    shaken(c, 3, h0 - 3, 1.3)
    rung(c, DROPS, 1.0)
    lived(c, lambda f: smooth(DROPS + 4, DROPS + 16, f))
    lands = {'handL': DROPS + 2, 'handR': DROPS}
    stood = {limb: np.asarray(c.base[limb], float) for limb in lands}
    held = {s: _bone(c, mod, sk, let, 'arm' + s) for s in 'LR'}

    def paws(f, ch):
        """The forefeet, set wide in the water as he sank, thrown up and out with him while he cries, and brought down where he stands."""
        for limb, down in lands.items():
            m_ = 1.0 if limb.endswith('L') else -1.0
            out, ahead = SPRAWLED[limb]
            wide = np.array([m_ * out, 0.0, ahead])
            if f <= h0 - 3:
                ch[limb] = stood[limb] + wide
                ch.add(limb + '_rot', (0.0, m_ * 8.0, 0.0))
            elif f < down:
                up, falls = smooth(h0 - 4, h0 + 5, f), min(1.0, max(0.0, (f - down + 6) / 6)) ** 2
                hang = held[limb[-1]] + [0.95 * m_, -1.02, 0.72] + [0.0, 0.05 * sin(tau * f / 7.0 + m_), 0.0]
                ch[limb] = ((stood[limb] + wide) * (1.0 - up) + hang * up) * (1.0 - falls) + stood[limb] * falls
                ch.add(limb + '_rot', (-34.0 * up * (1.0 - falls), m_ * (8.0 - 8.0 * up + 16.0 * up * (1.0 - falls)), 12.0 * m_ * up * (1.0 - falls)))
                ch.add('toes' + limb[-1], (-14.0 * up * (1.0 - falls), 0.0, 0.0))
    c.layer(paws)
    treads_only_hind(c, mod)
    for limb, down in lands.items():
        c.contacts += [(limb, 0, h0 - 3), (limb, down + 1, c.frames)]
    return c.layer(reachable(mod, sk, c)).mark(hit0=h0, hit1=h1, cry=h0 - 1, **lands)


def treads_only_hind(c, mod):
    """The hind feet held where they stand (the clip moves the forefeet itself)."""
    for limb in ('footL', 'footR'):
        c.plant(limb, 0, c.frames)


SHARED = (jaws, lunge, thrash, flood)
OWN = (mire, doom, doom_burst)
