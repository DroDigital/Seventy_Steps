"""
The old general's blows (docs/creature_models/cats_of_ulthar.md; data/allyMoves.ts), each on its move's frames, what strikes held inside the game's
hit sphere on every frame the simulation opens it (check.py). Before any of them his ears go flat and his tail stands on end: that is the tell.

  the bite     low, his chin along the ground, one quick nip up at them, and he is out again before he can be paid for it
  the throat   he gathers under them looking up, and goes up them on his hind legs, both forepaws round what he has reached, his teeth in it ("they
               would leap seven strong at the throat of an almost-human"); he hangs there an instant, and drops
  the cuffs    sat back on his haunches: the left paw from his left, the right from his right and quicker, then all four feet and his teeth at once, a
               ball of fur; he comes down off them, turns his shoulder and shakes himself
  the spring   belly down, his haunches treading, the tail's tip ticking; flat along the ground at full stretch, both forepaws first
  the leap     crouched looking up at where he will come down; high, his back rounding at the top of it, and down on them from above, forepaws together
  the call     he sits down to it as a general would, looks to one side of him and the other, puts back his head, and gives one long yowl, "the call of
               the clan"; then he looks at the one it is for

All of the staging is invented to fit.
"""

from __future__ import annotations

from math import pi, sin

import numpy as np

from biped_blow import centre
from keykit import Clip

from cats_of_ulthar_clips import sat, turned
from cats_of_ulthar_pose import CONTACTS, ERECT, FLAT, GAME, KEEN, LASHED, LOW, ROUND, STREAMS, bite, ears, lag, paw, ramp, rest, tail, wave, whiskers

MOVES = GAME['moves']
DROOP = (46.0, 0.0, 0.0)  # a forepaw carried through the air: folded under at the wrist
UP = {'morph_bristle': (0.85,)}


def short(hit, fr, back, y=None):
    """The game's hit sphere's middle on frame `fr`, brought `back` metres toward him across the ground (at height `y`, if given)."""
    at = centre(hit, fr)
    at = at - at * [1.0, 0.0, 1.0] * (back / max(np.linalg.norm(at * [1.0, 0.0, 1.0]), 1e-6))
    if y is not None:
        at[1] = y
    return at


def begun(name, sk, mod):
    """A blow's clip, the move it is for, his pose at rest: (clip, move, rest, its frames, the hit's window, the carry's window)."""
    m, r = MOVES[name], rest(mod, sk)
    c = Clip(name, m['frames'], base=dict(mod.base(sk), **{k: r[k] for k in ('tailup', 'tailto')}))
    return c, m, r, m['frames'], m.get('hit', {}).get('window'), m.get('motion', {}).get('window')


def carried(c, window, distance, swings, fold=30.0, ahead=0.0):
    """While the simulation carries him `distance` metres over `window`, each paw named in `swings` {limb: (lift, land, height)} stays where it stood
    until it is lifted, is swung forward through the air, and lands where the rest of the carry brings it home under him; it is held planted wherever
    the carry no longer moves it. The forepaws come down `ahead` metres before their place (they are stepped back after: `home`)."""
    w0, w1 = window
    gone = lambda f: distance * min(1.0, max(0.0, (f - w0) / max(1, w1 - w0)))  # noqa: E731

    def layer(f, ch):
        for limb, (s, e, h) in swings.items():
            reach = ahead * (1.0 - ramp((f - w1 - 6) / 9.0)) if limb.startswith('hand') else 0.0
            if f <= s:
                off, t = -gone(f), 0.0
            elif f >= e:
                off, t = gone(w1) - gone(f) + reach, 0.0
            else:
                t = (f - s) / (e - s)
                off = -gone(s) + (gone(w1) - gone(e) + gone(s) + reach) * ramp(t)
            ch.add(limb, (0.0, h * sin(pi * t), off))
            ch.add(limb + '_rot', (fold * sin(pi * t), 0.0, 0.0))
    c.layer(layer)
    for limb, (s, e, h) in swings.items():
        if min(s, w0) > 1:
            c.plant(limb, 0, min(s, w0))
        back = 6 if ahead and limb.startswith('hand') else 0
        if back:
            c.plant(limb, max(e, w1) + 1, w1 + back)
        if max(e, w1) + 1 + (15 if back else 0) < c.frames:
            c.plant(limb, max(e, w1) + 1 + (15 if back else 0), c.frames)


def but(keys, *names):
    """A key's channels without those that begin with `names`: what a later key sets while they go on their own."""
    return {k: v for k, v in keys.items() if not k.startswith(names)}


def home(c, r, at, gap=3, limbs=('handL', 'handR', 'footL', 'footR'), lift=0.026, where=None):
    """The paws stepped back, one after another from frame `at`, to where he stands at rest."""
    for i, limb in enumerate(limbs):
        s = at + gap * i
        was = np.asarray((where or {}).get(limb, c.at(s).v(limb)), float)
        c.key(s, ease='smooth', **{limb: was, limb + '_rot': c.at(s).v(limb + '_rot')})
        c.key(s + 3, ease='smooth', **{limb: (was + r[limb]) / 2 + [0.0, lift, 0.0], limb + '_rot': (26, 0, 0)})
        c.key(s + 7, ease='smooth', **{limb: r[limb], limb + '_rot': (0, 0, 0)})
        if s + 8 < c.frames:
            c.plant(limb, s + 8, c.frames)


def flat_down(r, **more):
    """Belly to the ground, gathered on his haunches, his chin low, his eyes up at you."""
    out = dict(r, hips=(0.0, -0.088, -0.030), hips_rot=(5, 0, 0), loin=(-2, 0, 0), spine=(-4, 0, 0), chest=(2, 0, 0), neck=(4, 0, 0), head=(-10, 0, 0),
               metaL=(64,), metaR=(64,), kneeL=(0.5, 0.35, 1.0), kneeR=(-0.5, 0.35, 1.0), **FLAT, **tail(LOW), **UP)
    return dict(out, **more)


def reared(r, pitch=-52.0, up=0.03, ahead=0.05, **more):
    """Up on his hind legs, his head bent down again to keep his eyes on what is before him; the forepaws are left for each blow to set."""
    out = dict(r, hips=(0.0, up, ahead), hips_rot=(pitch, 0, 0), loin=(4, 0, 0), spine=(4, 0, 0), chest=(4, 0, 0), neck=(-0.30 * pitch, 0, 0),
               head=(-0.45 * pitch, 0, 0), metaL=(20,), metaR=(20,), elbowL=(0.35, -0.8, -0.4), elbowR=(-0.35, -0.8, -0.4), **FLAT, **tail(LASHED), **UP)
    return dict(out, **more)


def ulthar_bite(sk, mod):
    c, m, r, f, (h0, h1), window = begun('ulthar_bite', sk, mod)
    c.key(0, **r)
    low = flat_down(r, hips=(0.0, -0.070, -0.035), neck=(14, 8, 0), head=(-14, 4, -8))
    c.key(8, ease='smooth', **low)
    c.key(window[0], ease='smooth', **dict(low, hips=(0.0, -0.076, -0.055), neck=(18, 12, 0), head=(-20, 6, -14), jaw=(8, 0, 0)))
    c.key(window[0] + 3, ease='out', **dict(low, hips=(0.0, -0.040, 0.012), neck=(6, 8, 0), head=(-16, 6, -8), jaw=(34, 0, 0), **tail(LASHED)))
    held = None
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / (h1 - h0)
        aim = short(m['hit'], fr, 0.24, y=0.40 + 0.03 * p)
        keys = dict(low, hips=(0.0, -0.034, 0.105), hips_rot=(-2, 0, 0), chest=(-2, 0, 0), neck=(-8, 0, 0), head=(-12, 0, 0), jaw=(38 * (1 - p) ** 2.2, 0, 0),
                    metaL=(38,), metaR=(38,), **tail(LASHED, up=6))
        keys = bite(mod, sk, keys, aim)
        c.key(fr, ease='linear', **keys)
        held = keys
    c.key(h1 + 3, ease='out', **dict(held, hips=(0.0, -0.040, 0.060), neck=np.asarray(held['neck']) + [10, -14, 0], head=np.asarray(held['head']) + [6, -10, 16],
                                      jaw=(0, 0, 0), **tail(LASHED, to=22)))  # torn away
    c.key(h1 + 9, ease='smooth', **dict(low, hips=(0.0, -0.040, -0.050), neck=(4, -10, 0), head=(-6, -6, 0), jaw=(0, 0, 0), **tail(LASHED, to=-20)))  # and out again
    c.key(f, ease='smooth', **r)
    carried(c, window, m['motion']['distance'], {'handR': (window[0] + 1, window[1] - 3, 0.05), 'handL': (window[0] + 3, window[1] - 1, 0.05),
                                                 'footL': (window[0] + 2, window[1] - 1, 0.045), 'footR': (window[0] + 4, window[1] + 1, 0.045)}, ahead=0.07)
    lag(c, 0.8)
    c.mark(hit0=h0, hit1=h1, cry=window[0])
    return c


def ulthar_throat(sk, mod):
    c, m, r, f, (h0, h1), window = begun('ulthar_throat', sk, mod)
    w0, w1 = window
    c.key(0, **r)
    under = flat_down(r, neck=(-14, 0, 0), head=(-22, 0, 0))  # looking up at it
    c.key(9, ease='smooth', **under)
    c.key(w0 - 2, ease='smooth', **dict(under, hips=(0.0, -0.100, -0.045), neck=(-18, 0, 0), head=(-24, 0, 4), jaw=(8, 0, 0), metaL=(70,), metaR=(70,)))

    def tread(fr, ch):
        if 9 < fr < w0 - 1:
            k = min(1.0, (fr - 9) / 3.0, (w0 - 1 - fr) / 2.0)
            ch.add('hips', (0.008 * k * sin(2 * pi * (fr - 9) / 6.5), 0.0, 0.0))
            ch.add('hips_rot', (0.0, -2.0 * k * sin(2 * pi * (fr - 9) / 6.5), 2.4 * k * sin(2 * pi * (fr - 9) / 6.5)))
    c.layer(tread)
    feet = {'footL': r['footL'] + [0.012, 0.0, 0.215], 'footR': r['footR'] + [-0.004, 0.0, 0.180]}
    going = reared(r, pitch=-40, up=0.020, ahead=0.080, jaw=(26, 0, 0), handL=(0.095, 0.40, 0.42), handR=(-0.095, 0.44, 0.40), handL_rot=(-60, 8, 0), handR_rot=(-60, -8, 0),
                   curlL=(-18,), curlR=(-18,), footL=r['footL'] + [0.0, 0.05, 0.02], footR=r['footR'] + [0.0, 0.02, -0.06], footL_rot=(30, 0, 0), footR_rot=(38, 0, 0))
    c.key(w0 + 3, ease='in', **going)
    last = None
    for i, fr in enumerate((h0, h0 + 3, h0 + 6, h1)):
        p = (fr - h0) / (h1 - h0)
        aim = short(m['hit'], fr, 0.26 + 0.02 * p)
        keys = reared(r, pitch=-68 + 4 * p, up=0.082 - 0.010 * p, ahead=0.190, jaw=((34, 30, 6, 4)[i], 0, 0), metaL=(8,), metaR=(12,), **feet)
        for s, mm in (('L', 1.0), ('R', -1.0)):
            wide = 0.105 - 0.065 * ramp(p * 1.8)  # open as he arrives, then closed on it
            keys = paw(mod, sk, keys, s, aim + [wide * mm, 0.015 * mm - 0.03 * p, 0.0], turn=(-52 + 30 * p, -30 * mm * p, -24 * mm * p))
            keys['curl' + s] = (-20 + 62 * ramp(p * 1.6),)
        c.key(fr, ease='out' if i == 0 else 'smooth', **keys)
        last = keys
    hang = dict(last, hips=np.asarray(last['hips']) + [0.0, -0.014, -0.004], head=np.asarray(last['head']) + [6, 14, 16], jaw=(2, 0, 0))  # he hangs on it, worrying it
    c.key(h1 + 3, ease='smooth', **hang)
    c.key(h1 + 7, ease='smooth', **dict(hang, head=np.asarray(last['head']) + [4, -12, -14], jaw=(5, 0, 0)))
    down = dict(r, hips=(0.0, -0.045, 0.100), hips_rot=(8, 0, 0), chest=(4, 0, 0), neck=(-4, 0, 0), head=(-8, 0, 0), jaw=(8, 0, 0), handL=r['handL'] + [0.01, 0.0, 0.150],
                handR=r['handR'] + [-0.01, 0.0, 0.125], metaL=(56,), metaR=(56,), **feet, **FLAT, **tail(LASHED, up=16), **UP)
    c.key(h1 + 12, ease='smooth', **dict(down, hips=(0.0, 0.030, 0.130), hips_rot=(-26, 0, 0), handL=(0.080, 0.26, 0.40), handR=(-0.080, 0.22, 0.38), handL_rot=(20, 0, 0),
                                         handR_rot=(26, 0, 0), curlL=(10,), curlR=(10,)))  # let go
    c.key(h1 + 16, ease='in', **down)
    c.key(h1 + 20, ease='smooth', **but(dict(down, hips=(0.0, -0.052, 0.085), neck=(2, 12, 0), head=(-4, 10, 0), jaw=(0, 0, 0), **tail(LASHED, to=18)), 'hand', 'foot'))
    c.key(f, ease='smooth', **but(r, 'hand', 'foot'))
    home(c, r, f - 17, gap=3, limbs=('footR', 'handL', 'footL'), where={**feet, 'handL': down['handL']})
    home(c, r, f - 11, limbs=('handR',), where={'handR': down['handR']})
    for limb in CONTACTS:
        c.plant(limb, 0, w0 - 1)
    lag(c, 0.8)
    c.mark(hit0=h0, hit1=h1, cry=w0)
    return c


def back_on(r, look=0.0, pitch=-17.0, **more):
    """Sat back on his haunches to cuff, his chest turned after `look` (degrees, + to his left)."""
    turn = float(np.clip(0.5 * look, -22.0, 22.0))
    out = dict(r, hips=(0.0, -0.086, 0.030), hips_rot=(pitch, 0.35 * turn, 0), loin=(4, 0.15 * turn, 0), spine=(4, 0.2 * turn, 0), chest=(2, 0.3 * turn, 0),
               neck=(8, 0.35 * (look - turn), 0), head=(8, 0.3 * (look - turn), 0), metaL=(66,), metaR=(66,), jaw=(10, 0, 0), kneeL=(0.6, 0.4, 1.0), kneeR=(-0.6, 0.4, 1.0),
               elbowL=(0.35, -0.10, -0.95), elbowR=(-0.35, -0.10, -0.95), **FLAT, **tail(LASHED), **UP)
    return dict(out, **more)


def _lifted(keys, s):
    """`keys` with the `s` elbow hung under its paw, for a paw off the ground (the pole of a leg stood on lies behind it: a lifted one's would flip)."""
    return dict(keys, **{'elbow' + s: (0.25 if s == 'L' else -0.25, -0.95, -0.15)})


def _wound(mod, sk, r, s):
    """The `s` paw drawn back out to its side to cuff, claws out, the other on the ground under him."""
    m = 1.0 if s == 'L' else -1.0
    keys = _lifted(back_on(r, look=16.0 * m, hips_rot=(-18, -6 * m, 5 * m)), s)
    keys = paw(mod, sk, keys, s, (0.235 * m, 0.40, 0.270), turn=(-46, 34 * m, 44 * m))
    keys['curl' + s] = (-16,)
    return keys


def _through(mod, sk, r, s):
    """The `s` paw gone through across him, the weight coming over onto it."""
    m = 1.0 if s == 'L' else -1.0
    keys = _lifted(back_on(r, look=-20.0 * m, hips=(-0.010 * m, -0.080, 0.050), hips_rot=(-15, 4 * m, -5 * m)), s)
    keys = paw(mod, sk, keys, s, (-0.150 * m, 0.300, 0.400), turn=(14, -46 * m, -40 * m))
    keys['curl' + s] = (34,)
    return keys


def _cuff(name, s, before):
    """A cuff with the `s` paw from its own side round to the front: from where the last one left him (`before`), through the game's arc, and on."""
    def make(sk, mod):
        c, m, r, f, (h0, h1), window = begun(name, sk, mod)
        o = 'R' if s == 'L' else 'L'
        c.key(0, **(_through(mod, sk, r, before) if before else r))
        if not before:
            c.key(6, ease='smooth', **dict(back_on(r, look=6), handL=r['handL'] + [0.08, 0.14, 0.06], handL_rot=DROOP))
        else:
            mm = 1.0 if s == 'L' else -1.0
            c.key(5, ease='smooth', **dict(paw(mod, sk, _lifted(back_on(r), s), s, (0.070 * mm, 0.285, 0.370), turn=(-10, 0, 0)), **{'curl' + s: (6,)}))  # drawn back past his chin
        c.key(h0 - (4 if before else 7), ease='smooth', **_wound(mod, sk, r, s))
        c.key(h0 - 2, ease='smooth', **dict(_wound(mod, sk, r, s), jaw=(18, 0, 0)))
        for fr in range(h0, h1 + 1, 2):
            p = (fr - h0) / (h1 - h0)
            aim = short(m['hit'], fr, 0.36)
            look = float(np.degrees(np.arctan2(aim[0], aim[2])))
            mm = 1.0 if s == 'L' else -1.0
            keys = _lifted(back_on(r, look=0.7 * look, hips=(0.0, -0.080, 0.060), hips_rot=(-16, 0.2 * look, 0), jaw=(20, 0, 0)), s)
            keys = paw(mod, sk, keys, s, aim, turn=(-30 + 30 * p, (40 - 80 * p) * mm, (46 - 80 * p) * mm))  # (the pads lead round)
            keys['curl' + s] = (-14 + 40 * p,)
            c.key(fr, ease='linear' if fr > h0 else 'in', **keys)
        c.key(f, ease='out', **_through(mod, sk, r, s))
        side = {'handL', 'handR'} - {'hand' + s}
        swings = {limb: (window[0] + 1, h1 - 1, 0.03) for limb in side}
        swings.update({'foot' + s: (window[0] + 1, window[1] - 3, 0.03), 'foot' + o: (window[0] + 3, window[1] - 1, 0.03)})
        if before:  # (the paw that struck last comes down from where it was, and is home before the next)
            swings = {k: v for k, v in swings.items() if k.startswith('foot')}
            c.key(8, ease='smooth', **{'hand' + o: r['hand' + o], 'hand' + o + '_rot': (0, 0, 0), 'curl' + o: (0,)})
        carried(c, window, m['motion']['distance'], swings, fold=14.0)
        lag(c, 0.6)
        c.mark(hit0=h0, hit1=h1, cry=h0 - 4)
        return c
    return make


ulthar_cuff = _cuff('ulthar_cuff', 'L', None)
ulthar_cuff_2 = _cuff('ulthar_cuff_2', 'R', 'L')


def ulthar_cuff_3(sk, mod):
    c, m, r, f, (h0, h1), window = begun('ulthar_cuff_3', sk, mod)
    w0, w1 = window
    c.key(0, **_through(mod, sk, r, 'R'))
    ball = flat_down(r, hips=(0.0, -0.080, -0.050), hips_rot=(-6, 0, 0), loin=(10, 0, 0), spine=(8, 0, 0), chest=(4, 0, 0), neck=(-4, 0, 0), head=(-6, 0, 0), jaw=(16, 0, 0),
                     metaL=(70,), metaR=(70,), morph_bristle=(1.0,), **tail(LASHED, up=20))
    c.key(9, ease='smooth', **ball)
    c.key(w0 - 1, ease='smooth', **dict(ball, hips=(0.0, -0.092, -0.066), jaw=(26, 0, 0)))
    last = None
    for i, fr in enumerate((w0 + 3, h0, h0 + 2, h1)):
        p = max(0.0, (fr - h0) / (h1 - h0))
        roll = (-8, -22, -34, -42)[i]
        aim = short(m['hit'], fr, 0.34)
        keys = dict(ball, hips=(0.0, (0.03, 0.11, 0.115, 0.085)[i], (0.05, 0.14, 0.15, 0.15)[i]), hips_rot=((-34, -66, -70, -62)[i], 0, roll), loin=(14, 0, 0), spine=(12, 0, 0), chest=(8, 0, 0),
                    neck=(20, 6, 0), head=(24, 6, 0), jaw=((30, 40, 30, 10)[i], 0, 0), metaL=(30,), metaR=(20,), kneeL=(0.7, 0.8, 0.6), kneeR=(-0.7, 0.8, 0.6),
                    elbowL=(0.6, -0.5, -0.5), elbowR=(-0.6, -0.5, -0.5), **tail(LASHED, up=-10, to=30))
        go = (0.35, 1.0, 1.0, 0.95)[i]
        beat = (0.0, 0.045, -0.045, 0.040)[i]  # the four feet going by turns
        for s, mm in (('L', 1.0), ('R', -1.0)):
            keys = paw(mod, sk, keys, s, np.array([0.105 * mm, 0.20, 0.36]) * (1 - go) + (aim + [0.095 * mm, 0.120 + beat * mm, -0.02]) * go, turn=(-40, 0, 14 * mm))
            keys = paw(mod, sk, keys, s, np.array([0.09 * mm, 0.05, 0.02]) * (1 - go) + (aim + [0.075 * mm, -0.165 - beat * mm, -0.13]) * go, turn=(-62, 0, 0), anchor='hclaw', limb='foot')
            keys['curl' + s] = (-14,)
        c.key(fr, ease='out' if i < 2 else 'smooth', **keys)
        last = keys
    land = dict(r, hips=(0.010, -0.070, 0.050), hips_rot=(4, 12, 6), chest=(3, -6, 0), neck=(-2, -14, 0), head=(-6, -8, 0), jaw=(8, 0, 0), metaL=(60,), metaR=(60,),
                handL=r['handL'] + [0.03, 0.0, 0.07], handR=r['handR'] + [-0.02, 0.0, 0.10], footL=r['footL'] + [0.03, 0.0, 0.05], footR=r['footR'] + [-0.02, 0.0, 0.02],
                **FLAT, **tail(LASHED, up=24), **UP)
    c.key(h1 + 5, ease='in', **land)
    c.key(h1 + 10, ease='out', **dict(land, hips=(0.0, -0.030, 0.020), hips_rot=(-2, 8, 0), neck=(-4, -4, 0), head=(0, -4, 0), jaw=(0, 0, 0), **tail(ERECT, curl=-30)))
    for k, fr in enumerate((h1 + 13, h1 + 16, h1 + 19)):  # and he shakes himself, from the head down
        side = 1.0 if k % 2 == 0 else -1.0
        c.key(fr, ease='smooth', **but(dict(land, hips=(0.0, -0.022, 0.010), hips_rot=(0, 3, -5 * side), loin=(0, 0, -4 * side), chest=(0, 0, 9 * side), neck=(0, 0, 8 * side),
                                            head=(6, 0, 20 * side), jaw=(0, 0, 0), morph_bristle=(0.5,), **ears(back=14, flat=20 * abs(side)), **tail(ERECT)), 'hand', 'foot'))
    c.key(f, ease='smooth', **but(r, 'hand', 'foot'))
    where = {limb: land[limb] for limb in CONTACTS}
    home(c, r, f - 14, gap=2, limbs=('handR', 'footL', 'handL', 'footR'), where=where)
    lag(c, 0.8)
    c.mark(hit0=h0, hit1=h1, cry=w0)
    return c


def _tread(c, start, stop, beat=7.0):
    """His haunches treading before he goes: the weight from one hind paw to the other, quicker as it comes, the tail's tip ticking to it."""
    def layer(fr, ch):
        if start < fr < stop:
            k = min(1.0, (fr - start) / 4.0, (stop - fr) / 2.0)
            a = 2 * pi * (fr - start) / beat * (1.0 + 0.25 * (fr - start) / (stop - start))
            ch.add('hips', (0.013 * k * sin(a), 0.004 * k * abs(sin(a)), 0.0))
            ch.add('hips_rot', (0.0, -3.0 * k * sin(a), 3.4 * k * sin(a)))
            ch.add('metaL', (5.0 * k * sin(a),))
            ch.add('metaR', (-5.0 * k * sin(a),))
            ch.add('tailto', 22.0 * k * np.array([0, 0, 0, 0, 0.2, 0.6, 1.0]) * sin(1.3 * a + 0.8))
            ch.add('tailup', 12.0 * k * np.array([0, 0, 0, 0, 0.1, 0.5, 1.0]))
    c.layer(layer)


def ulthar_spring(sk, mod):
    c, m, r, f, (h0, h1), window = begun('ulthar_spring', sk, mod)
    w0, w1 = window
    c.key(0, **r)
    flat = flat_down(r, neck=(8, 0, 0), head=(-14, 0, 0))
    c.key(9, ease='smooth', **flat)
    c.key(w0 - 1, ease='smooth', **dict(flat, hips=(0.0, -0.100, -0.060), neck=(10, 0, 0), head=(-16, 0, 0), metaL=(72,), metaR=(72,)))
    _tread(c, 8, w0 - 1)
    stretch = dict(r, hips=(0.0, 0.010, 0.110), hips_rot=(-7, 0, 0), loin=(-5, 0, 0), spine=(-5, 0, 0), chest=(-2, 0, 0), neck=(8, 0, 0), head=(2, 0, 0), jaw=(22, 0, 0),
                   footL=(0.070, 0.13, -0.335), footR=(-0.070, 0.11, -0.350), footL_rot=(96, 0, 0), footR_rot=(100, 0, 0), metaL=(118,), metaR=(122,), kneeL=(0.4, -0.5, 1.0),
                   kneeR=(-0.4, -0.5, 1.0), elbowL=(0.35, -0.8, -0.4), elbowR=(-0.35, -0.8, -0.4), **FLAT, **tail(STREAMS), **UP)
    for i, (fr, y, z) in enumerate(((w0 + 3, 0.330, 0.520), (h0, 0.355, 0.560), (h0 + 6, 0.330, 0.575), (h1 - 2, 0.200, 0.560))):
        keys = dict(stretch, hips=(0.0, (0.005, 0.030, 0.024, -0.020)[i], (0.070, 0.115, 0.125, 0.120)[i]), hips_rot=((-10, -7, -2, 6)[i], 0, (0, 3, -3, 0)[i]))
        for s, mm in (('L', 1.0), ('R', -1.0)):
            keys = paw(mod, sk, keys, s, (0.070 * mm, y + 0.012 * mm, z), turn=((-34, -40, -30, -6)[i], 0, 0))
            keys['curl' + s] = ((-6, -20, -20, -4)[i],)
        c.key(fr, ease='out' if i == 0 else 'smooth', **keys)
    land = dict(r, hips=(0.0, -0.050, 0.075), hips_rot=(12, 0, 0), chest=(4, 0, 0), neck=(-8, 0, 0), head=(-10, 0, 0), jaw=(10, 0, 0), handL=r['handL'] + [0.01, 0.0, 0.130],
                handR=r['handR'] + [-0.01, 0.0, 0.150], footL=(0.080, 0.110, -0.265), footR=(-0.080, 0.095, -0.285), footL_rot=(66, 0, 0), footR_rot=(70, 0, 0), metaL=(92,),
                metaR=(96,), **FLAT, **tail(LASHED, up=30), **UP)
    c.key(w1 + 1, ease='in', **land)  # forepaws first...
    feet = {'footL': r['footL'] + [0.012, 0.0, 0.110], 'footR': r['footR'] + [-0.012, 0.0, 0.085]}
    c.key(w1 + 6, ease='in', **but(dict(land, hips=(0.0, -0.085, 0.060), hips_rot=(-4, 0, 0), loin=(6, 0, 0), spine=(6, 0, 0), footL_rot=(0, 0, 0), footR_rot=(0, 0, 0), **feet), 'hand'))
    c.key(w1 + 12, ease='out', **but(dict(land, hips=(0.0, -0.064, 0.040), hips_rot=(2, 4, 0), neck=(0, 14, 0), head=(-8, 10, 0), jaw=(0, 0, 0), **tail(LASHED, to=20)), 'hand', 'foot'))
    c.key(f, ease='smooth', **but(r, 'hand', 'foot'))
    where = {'handL': land['handL'], 'handR': land['handR'], **feet}
    home(c, r, f - 17, gap=3, limbs=('footR', 'handL', 'footL', 'handR'), where=where)
    for s in 'LR':
        c.plant('hand' + s, 0, w0 - 1)
        c.plant('foot' + s, 0, w0 - 1)
        c.plant('hand' + s, w1 + 2, w1 + 11)
    lag(c, 0.7)
    c.mark(hit0=h0, hit1=h1, cry=w0 - 6)
    return c


def ulthar_leap(sk, mod):
    c, m, r, f, (h0, h1), window = begun('ulthar_leap', sk, mod)
    w0, w1 = window
    c.key(0, **r)
    under = flat_down(r, hips=(0.0, -0.080, -0.035), hips_rot=(-4, 0, 0), neck=(-10, 0, 0), head=(-20, 0, 0), **KEEN)
    c.key(10, ease='smooth', **dict(under, **KEEN))
    c.key(18, ease='smooth', **dict(under, hips=(0.010, -0.084, -0.040), neck=(-12, 6, 0), head=(-22, 4, 6), **KEEN))  # measuring it, his head going from side to side
    c.key(24, ease='smooth', **dict(under, hips=(-0.008, -0.090, -0.048), neck=(-12, -6, 0), head=(-22, -4, -6), **ears(back=6)))
    c.key(w0 - 4, ease='smooth', **dict(under, hips=(0.0, -0.108, -0.070), hips_rot=(-8, 0, 0), neck=(-12, 0, 0), head=(-20, 0, 0), metaL=(76,), metaR=(76,)))
    c.key(w0 - 1, ease='in', **dict(under, hips=(0.0, -0.090, -0.050), hips_rot=(-18, 0, 0), neck=(-8, 0, 0), head=(-14, 0, 0), metaL=(72,), metaR=(72,), handL=r['handL'] + [0.0, 0.170, 0.075],
                                    handR=r['handR'] + [0.0, 0.150, 0.066], handL_rot=(-34, 0, 0), handR_rot=(-30, 0, 0)))  # his forehand comes up first
    _tread(c, 20, w0 - 3, beat=6.0)
    air = dict(r, loin=(0, 0, 0), jaw=(14, 0, 0), kneeL=(0.5, 0.2, 1.0), kneeR=(-0.5, 0.2, 1.0), elbowL=(0.4, -0.8, -0.4), elbowR=(-0.4, -0.8, -0.4), **FLAT, **UP)
    rows = (  # frame, how high, ahead, pitch, back, forepaws (y, z off his chest), hind paws (y, z off his hips), their turn, the tail
        (w0 + 2, 0.110, 0.080, -46, -4, (0.170, 0.280), (-0.330, -0.130), 60, STREAMS),
        (w0 + 6, 0.420, 0.040, -30, 0, (0.090, 0.330), (-0.230, -0.230), 88, STREAMS),
        (w0 + 11, 0.560, 0.000, 0, 10, (-0.050, 0.310), (-0.190, -0.080), 50, LASHED),
        (w0 + 15, 0.360, 0.040, 26, 8, (-0.130, 0.330), (-0.090, -0.190), 70, LASHED),
        (w1 - 1, 0.050, 0.080, 30, 4, None, (-0.030, -0.180), 76, LASHED),
    )
    from biped_blow import point
    for fr, high, on, pitch, bend, fore, hind, toes, how in rows:
        keys = dict(air, hips=(0.0, high, on), hips_rot=(pitch, 0, 0), loin=(bend, 0, 0), spine=(bend, 0, 0), chest=(0.5 * bend, 0, 0), neck=(-0.55 * pitch, 0, 0), head=(-0.40 * pitch - 4, 0, 0),
                    metaL=(60 + pitch,), metaR=(66 + pitch,), **tail(how, up=0.6 * pitch))
        chest, hips = point(mod, sk, keys, 'chest'), np.asarray(mod.J['hips']) + keys['hips']
        for s, mm in (('L', 1.0), ('R', -1.0)):
            at = (0.074 * mm, 0.010, 0.420 + 0.012 * mm) if fore is None else (0.080 * mm, chest[1] + fore[0] + 0.01 * mm, chest[2] - 0.02 + fore[1])
            keys = paw(mod, sk, keys, s, at, turn=(-56 if fr == w0 + 2 else -40 if fore and fore[0] > 0 else 6, 0, 0))
            keys['curl' + s] = (-18 if fore else 0,)
            keys['foot' + s] = hips + [0.080 * mm, hind[0] + 0.012 * mm, hind[1]]
            keys['foot' + s + '_rot'] = (toes, 0, 0)
        c.key(fr, ease='out' if fr == w0 + 2 else 'cr', **keys)
    fell = dict(r, hips=(0.0, -0.010, 0.130), hips_rot=(20, 0, 0), loin=(4, 0, 0), chest=(4, 0, 0), neck=(-14, 0, 0), head=(-12, 0, 0), jaw=(20, 0, 0), handL=r['handL'] + [0.006, 0.0, 0.205],
                handR=r['handR'] + [-0.006, 0.0, 0.185], footL=(0.080, 0.250, -0.215), footR=(-0.080, 0.230, -0.235), footL_rot=(72, 0, 0), footR_rot=(76, 0, 0), metaL=(90,), metaR=(94,),
                **FLAT, **tail(LASHED, up=40), **UP)
    c.key(w1 + 1, ease='in', **fell)
    feet = {'footL': r['footL'] + [0.016, 0.0, 0.180], 'footR': r['footR'] + [-0.016, 0.0, 0.150]}
    c.key(w1 + 7, ease='in', **but(dict(fell, hips=(0.0, -0.096, 0.105), hips_rot=(-4, 0, 0), loin=(6, 0, 0), spine=(6, 0, 0), jaw=(8, 0, 0), footL_rot=(0, 0, 0), footR_rot=(0, 0, 0),
                                         **feet, **tail(LASHED, up=10)), 'hand'))  # the haunches come down after, and he goes low over what he has landed on
    c.key(w1 + 13, ease='out', **but(dict(fell, hips=(0.0, -0.078, 0.080), hips_rot=(0, -4, 0), neck=(4, -16, 0), head=(-6, -12, 0), jaw=(0, 0, 0), **tail(LASHED, to=-22)), 'hand', 'foot'))
    c.key(f, ease='smooth', **but(r, 'hand', 'foot'))
    home(c, r, f - 18, gap=3, limbs=('footL', 'handR', 'footR', 'handL'), where={'handL': fell['handL'], 'handR': fell['handR'], **feet})
    for s in 'LR':
        c.plant('hand' + s, 0, w0 - 4)
        c.plant('foot' + s, 0, w0 - 1)
        c.plant('hand' + s, w1 + 2, w1 + 12)
    lag(c, 0.8)
    c.mark(hit0=h0, hit1=h1, cry=w0 - 8)
    return c


def ulthar_clan(sk, mod):
    c, m, r, f, _, _ = begun('ulthar_clan', sk, mod)
    at = m['marks']['frame']
    c.key(0, **r)
    s = sat(r, **{**KEEN, **tail(LASHED, up=-20)})
    s['hips'], s['footL'], s['footR'] = (0.0, -0.168, 0.030), r['footL'] + [0.020, 0.0, 0.176], r['footR'] + [-0.020, 0.0, 0.176]
    hands = {'handL': (0.056, 0.052, 0.150), 'handR': (-0.056, 0.052, 0.150)}
    s.update(hands)
    for limb, (a, z) in {'footL': (1, 8), 'footR': (3, 10), 'handL': (4, 10), 'handR': (6, 12)}.items():  # he sits down to it
        c.key(a, ease='smooth', **{limb: r[limb], limb + '_rot': (0, 0, 0)})
        c.key((a + z) / 2, ease='smooth', **{limb: (r[limb] + np.asarray(s[limb])) / 2 + [0, 0.02, 0], limb + '_rot': (14, 0, 0)})
        c.key(z, ease='smooth', **{limb: s[limb], limb + '_rot': s.get(limb + '_rot', (0, 0, 0))})
        c.plant(limb, z + 1, f - 24)
    body = but(s, 'hand', 'foot')
    c.key(12, ease='smooth', **body)
    c.key(18, ease='smooth', **but(dict(turned(body, (-2, 22, 0), (-4, 18, 0), 0.3), **KEEN), 'hand', 'foot'))  # to one side of him, and the other
    c.key(25, ease='smooth', **but(dict(turned(body, (-2, -20, 0), (-4, -18, 0), 0.3), **KEEN), 'hand', 'foot'))
    drawn = dict(body, chest=(11, 0, 0), neck=(16, 0, 0), head=(14, 0, 0), jaw=(0, 0, 0), **ears(back=20, flat=8), **tail(LASHED, up=4), morph_bristle=(0.4,))
    c.key(32, ease='smooth', **drawn)  # the breath drawn, his chin down
    call = dict(body, spine=(15, 0, 0), chest=(6, 0, 0), neck=(-38, 0, 0), head=(-38, 0, 0), jaw=(30, 0, 0), **ears(back=34, flat=10), **whiskers(-10), **tail(ERECT, up=-14), morph_bristle=(1.0,))
    c.key(at - 6, ease='smooth', **call)
    c.key(at, ease='smooth', **dict(call, neck=(-42, 0, 0), head=(-42, 0, 0), jaw=(40, 0, 0)))  # the head back in one long yowl
    c.key(at + 9, ease='smooth', **dict(call, neck=(-40, 4, 0), head=(-40, 3, 3), jaw=(34, 0, 0)))
    c.key(at + 16, ease='smooth', **dict(call, neck=(-26, 0, 0), head=(-22, 0, 0), jaw=(16, 0, 0), morph_bristle=(0.7,)))

    def yowl(fr, ch):  # it wavers, all through him
        if at - 6 < fr < at + 16:
            k = min(1.0, (fr - at + 6) / 5.0, (at + 16 - fr) / 6.0)
            ch.add('jaw', (4.0 * k * sin(fr * 0.9), 0.0, 0.0))
            ch.add('head', (1.6 * k * sin(fr * 0.9 + 1.0), 2.0 * k * sin(fr * 0.41), 0.0))
            ch.add('chest', (1.2 * k * sin(fr * 0.45), 0.0, 0.0))
            ch.add('tailto', 9.0 * k * np.arange(7) / 6.0 * np.sin(fr * 0.35 - 0.5 * np.arange(7)))
    c.layer(yowl)
    stare = dict(body, neck=(10, 0, 0), head=(4, 0, 0), jaw=(0, 0, 0), morph_bristle=(0.3,), **KEEN, **tail(LASHED, up=6))
    c.key(f - 18, ease='smooth', **stare)  # and he looks at the one it is for
    for limb, a in {'handL': f - 20, 'handR': f - 17, 'footL': f - 14, 'footR': f - 11}.items():
        c.key(a, ease='smooth', **{limb: s[limb], limb + '_rot': s.get(limb + '_rot', (0, 0, 0))})
        c.key(a + 4, ease='smooth', **{limb: (r[limb] + np.asarray(s[limb])) / 2 + [0, 0.02, 0], limb + '_rot': (14, 0, 0)})
        c.key(a + 8, ease='smooth', **{limb: r[limb], limb + '_rot': (0, 0, 0)})
    c.key(f, ease='smooth', **but(r, 'hand', 'foot'))
    lag(c, 0.8)
    c.mark(cry=at - 6)
    return c


MAKES = {'ulthar_bite': ulthar_bite, 'ulthar_throat': ulthar_throat, 'ulthar_cuff': ulthar_cuff, 'ulthar_cuff_2': ulthar_cuff_2, 'ulthar_cuff_3': ulthar_cuff_3,
         'ulthar_spring': ulthar_spring, 'ulthar_leap': ulthar_leap, 'ulthar_clan': ulthar_clan}
