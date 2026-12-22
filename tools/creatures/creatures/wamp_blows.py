"""
The wamp's blows at close quarters (docs/creature_models/wamp.md; data/foeMovesLesser.ts), each on its move's frames, what strikes held
inside the game's hit sphere on every frame the simulation opens it (check.py): the wide jaws snapped low across from its right; the
slap, reared on its hind legs and its right front web brought down flat; the long frog-hop with every web out; and the gnawing, the
jaws worrying one way, then the other, then tearing forward. What it does from afar, the muck and the croak, is wamp_far.py. The tale
gives none of it: the staging is invented to fit web feet and a graveyard's business, and listed in the sheet.

While the simulation carries the body, every web keeps its hold of the ground until it is lifted (`carried`): the body goes over them.
"""

from __future__ import annotations

from math import pi, sin, tau

import numpy as np

from keykit import Clip

import wamp_legs as legs
from wamp_clips import GAME, ONE, SIDES, alive, bump, flown, rest, smooth, swung

MOVES = GAME['moves']
FOURS = (('L', 'R1', 'L2', 'R3'), ('R', 'L1', 'R2', 'L3'))  # the webs that step together in a lunge, and the others


def carry(m):
    """How far the simulation has carried the body by frame f of move `m`, metres."""
    (w0, w1), far = m['motion']['window'], m['motion']['distance']
    return lambda f: far * min(1.0, max(0.0, (f - w0) / max(1, w1 - w0)))


def carried(c, m, swings, flourish=swung):
    """While the simulation carries the body, each web named in `swings` {leg: (lift, land, height)} holds the ground it stood on until
    it is lifted, is swung out round and ahead through the air, and comes down where the rest of the carry brings it home under the body."""
    P = carry(m)
    w0, w1 = m['motion']['window']

    def layer(f, ch):
        for s, (up, down, high) in swings.items():
            out = lift = 0.0
            if f <= up:
                off = -P(f)
            elif f >= down:
                off = P(w1) - P(f)
            else:
                t = (f - up) / (down - up)
                off = -P(up) + (P(w1) - P(down) + P(up)) * smooth(0.0, 1.0, t)
                lift = high * sin(pi * t) ** 1.1
                out = 0.6 * high * legs.sign(s) * sin(pi * t) ** 1.3
                flourish(ch, t, s)
            ch.add('foot' + s, (out, lift, off))
    c.layer(layer)
    for s, (up, down, _) in swings.items():
        if min(up, w0) > 1:
            c.plant('foot' + s, 0, int(min(up, w0)))
        if max(down, w1) + 1 < c.frames:
            c.plant('foot' + s, int(max(down, w1)) + 1, c.frames)


def fours(first, second, high=0.07):
    """A lunge's steps: one four of webs over `first` (lift, land), the other over `second`, the fore ones of each a little sooner."""
    out = {}
    for four, (up, down) in zip(FOURS, (first, second)):
        for s in four:
            late = 0.35 * legs.pair(s)
            out[s] = (up + late, down + late, high)
    return out


def worry(ch, f, a, z, roll=9.0, beat=6.5):
    """What the jaws have hold of worried from frame `a` to `z`: the head thrown about its own length, the snout and the trunk after it."""
    e = bump(f, a, z) ** 0.5 if a < f < z else 0.0
    t = tau * (f - a) / beat
    ch.add('head', (e * 2.5 * sin(2 * t), e * 3.0 * sin(t + 0.6), e * roll * sin(t)))
    ch.add('chest', (0.0, 0.0, e * 0.35 * roll * sin(t - 0.7)))
    ch.add('hips_rot', (0.0, 0.0, -e * 0.2 * roll * sin(t - 1.3)))


def wamp_snap(sk, mod):
    """The snap: it sinks low between its front webs and lays its head over on its left cheek, as a toad eyes what it means to take, the
    jaws coming open (the tell); then it darts in along the ground, its webs rippling front to back, the jaws struck out at its right on
    their side and shut across to its left; it snatches its head up and back at once, gulps, and settles."""
    m = MOVES['wamp_snap']
    f, (h0, h1) = m['frames'], m['hit']['window']
    c = Clip('wamp_snap', f, base=mod.base(sk))
    r = rest(c.base)
    jaw = lambda a: r['jaw'] + [a, 0.0, 0.0]  # noqa: E731
    c.key(0, **r)
    low = dict(r, hips=(0.0, -0.030, -0.050), hips_rot=(8, 3, 1), spine=(4, 1, 0), chest=(5, -2, -5), head=(-15, -9, -24), jaw=jaw(3),
               throat=(6, 0, 0), scale_throat=(1.08, 1.22, 1.08))
    c.key(9, ease='smooth', **low)
    c.key(14, ease='smooth', **dict(low, hips=(0.010, -0.044, -0.080), head=(-18, -13, -31), jaw=jaw(20), throat=(2, 0, 0), scale_throat=ONE))
    c.key(h0, ease='in', **dict(r, hips=(-0.060, -0.052, 0.110), hips_rot=(9, -13, -4), spine=(4, -7, 0), chest=(4, -9, -8), head=(-14, -12, -30),
                                snout=(-6, 0, 0), jaw=jaw(50), throat=(-3, 0, 0)))
    c.key(h0 + 2, ease='linear', **dict(r, hips=(-0.035, -0.056, 0.130), hips_rot=(10, -4, -2), spine=(4, -3, 0), chest=(4, -3, -6), head=(-9, -4, -24),
                                        snout=(3, 0, 0), jaw=jaw(9), throat=(2, 0, 0)))
    c.key(h1, ease='linear', **dict(r, hips=(0.010, -0.040, 0.125), hips_rot=(5, 7, 1), spine=(1, 4, 0), chest=(1, 5, -1), head=(-7, 7, -8),
                                    snout=(2, 0, 0), jaw=jaw(-1), throat=(5, 0, 0)))
    c.key(h1 + 5, ease='out', **dict(r, hips=(0.010, 0.012, 0.0), hips_rot=(-9, 5, 3), spine=(-3, 2, 0), chest=(-4, 3, 3), head=(-16, 5, 11), jaw=jaw(5),
                                     throat=(-5, 0, 0)))
    c.key(h1 + 11, ease='smooth', **dict(r, hips=(0.0, -0.014, -0.012), hips_rot=(1, -1, -1), chest=(2, -1, -1), head=(3, -3, -4), jaw=jaw(1), throat=(6, 0, 0),
                                         scale_throat=(1.08, 1.24, 1.08)))  # it gulps
    c.key(f, ease='smooth', **r)
    c.layer(alive(f, 1.1, 0.4))
    late = {'L': 0.0, 'R': 0.5, 'R1': 1.4, 'L1': 1.9, 'L2': 2.8, 'R2': 3.3, 'R3': 4.0, 'L3': 4.5}
    carried(c, m, {s: (10.0 + d, 17.0 + d, 0.06) for s, d in late.items()})
    c.mark(hit0=h0, hit1=h1)
    return c


def wamp_slap(sk, mod):
    """The slap: it gathers, then rears on its hind legs, the forepart thrown up, the left front web drawn in and the right one lifted high
    and spread, its palm to you (the tell); held there, swaying; then the whole forepart falls behind the web, which comes down flat on
    the ground before it, palm down, and is pressed there while the body goes on over it; the web peels off, sticky, and is drawn home."""
    m = MOVES['wamp_slap']
    f, (h0, h1) = m['frames'], m['hit']['window']
    P = carry(m)
    c = Clip('wamp_slap', f, base=mod.base(sk))
    r = rest(c.base)
    jaw = lambda a: r['jaw'] + [a, 0.0, 0.0]  # noqa: E731
    fl, fr_ = r['footL'], r['footR']
    trunk = lambda **k: {n: k.get(n, r[n]) for n in ('hips', 'hips_rot', 'spine', 'chest', 'head', 'snout', 'jaw', 'throat')}  # noqa: E731
    c.key(0, **trunk())
    c.key(8, ease='smooth', **trunk(hips=(0.0, -0.055, -0.045), hips_rot=(5, -2, 0), spine=(4, 0, 0), chest=(3, 0, 0), head=(-6, 2, 0)))
    up = trunk(hips=(0.015, 0.105, -0.065), hips_rot=(-35, 5, 3), spine=(-6, 2, 0), chest=(-7, 3, 2), head=(26, -5, -3), jaw=jaw(10), throat=(-6, 0, 0))
    c.key(18, ease='smooth', **up)
    c.key(24, ease='smooth', **dict(up, hips=(0.025, 0.120, -0.075), hips_rot=(-39, 8, 4), chest=(-8, 6, 3), head=(28, -9, -4), jaw=jaw(16)))
    c.key(h0, ease='in', **trunk(hips=(-0.01, 0.005, 0.085), hips_rot=(3, -5, -3), spine=(3, -3, 0), chest=(4, -5, -2), head=(-6, 4, 2), jaw=jaw(8), throat=(6, 0, 0)))
    c.key(h0 + 3, ease='linear', **trunk(hips=(-0.01, -0.055, 0.105), hips_rot=(9, -6, -4), spine=(5, -3, 0), chest=(5, -5, -2), head=(-9, 4, 2), jaw=jaw(2), throat=(12, 0, 0)))
    c.key(h1 + 4, ease='out', **trunk(hips=(-0.01, -0.030, 0.090), hips_rot=(5, -5, -3), spine=(3, -2, 0), chest=(3, -4, -1), head=(-2, 6, 2), throat=(-3, 0, 0)))
    c.key(49, ease='smooth', **trunk(hips=(0.02, -0.025, -0.020), hips_rot=(-3, 3, 4), spine=(-1, 1, 0), chest=(-2, 2, 2), head=(6, -6, -2)))
    c.key(56, ease='smooth', **trunk(hips=(0.005, 0.004, -0.004), hips_rot=(-1, 1, 1), head=(-2, 1, 0)))
    c.key(f, ease='smooth', **trunk())

    # the right front web: lifted, spread high, slapped flat ahead and held on the ground while the body is carried over it
    land = np.array([-0.115, fr_[1], 0.985])
    web = lambda fr, at, ease='smooth', tip=0.0, yaw=0.0, loose=0.0, cup=0.0, fan=0.0: c.key(  # noqa: E731
        fr, ease=ease, footR=at, footR_rot=(tip, yaw, 0.0), looseR=(loose,), cupR=(cup,), fanR=(fan,))
    web(0, fr_)
    web(6, fr_ + [0.0, 0.02, 0.0], tip=16.0, cup=8.0)
    web(12, (-0.37, 0.36, 0.40), tip=26.0, loose=0.7, cup=34.0, fan=-10.0)
    web(18, (-0.31, 0.80, 0.36), tip=4.0, yaw=10.0, loose=1.0, cup=4.0, fan=6.0)
    web(25, (-0.33, 0.86, 0.28), tip=-6.0, yaw=10.0, loose=1.0, cup=-7.0, fan=15.0)  # held high, every ray spread
    web(27.3, (-0.31, 0.80, 0.62), 'in', tip=-16.0, yaw=12.0, loose=0.9, cup=-9.0, fan=17.0)  # over, the web lagging behind its shin
    web(28.8, (-0.21, 0.47, 0.92), 'linear', tip=-14.0, yaw=16.0, loose=0.5, cup=-8.0, fan=18.0)
    web(h0, land, 'linear', yaw=18.0, fan=16.0)
    web(h1, land - [0.0, 0.0, P(h1) - P(h0)], 'linear', yaw=18.0, fan=12.0)
    down = land - [0.0, 0.0, P(h1) - P(h0)]
    web(44, down, 'linear', yaw=18.0, fan=5.0)
    web(50, (-0.20, 0.21, 0.63), tip=34.0, yaw=10.0, loose=0.4, cup=36.0, fan=-13.0)  # peeled off, toes last
    web(56, (-0.33, 0.15, 0.45), tip=2.0, loose=0.2, cup=4.0, fan=6.0)
    web(59, fr_, 'in', fan=5.0)
    web(f, fr_)
    # and the left: drawn up before the chest, set down beside the slap
    web2 = lambda fr, at, ease='smooth', tip=0.0, loose=0.0, cup=0.0, fan=0.0: c.key(  # noqa: E731
        fr, ease=ease, footL=at, footL_rot=(tip, 0.0, 0.0), looseL=(loose,), cupL=(cup,), fanL=(fan,))
    web2(0, fl)
    web2(8, fl + [0.0, 0.02, 0.0], tip=16.0, cup=8.0)
    web2(15, (0.33, 0.36, 0.46), tip=26.0, loose=0.8, cup=34.0, fan=-10.0)
    web2(20, (0.29, 0.52, 0.47), tip=30.0, loose=1.0, cup=42.0, fan=-14.0)
    web2(25, (0.29, 0.55, 0.46), tip=26.0, loose=1.0, cup=46.0, fan=-15.0)
    home = fl + [0.01, 0.0, 0.07]
    web2(28.5, (0.34, 0.33, 0.58), 'in', tip=2.0, loose=0.6, cup=6.0, fan=4.0)
    web2(32, home + [0.0, 0.0, P(35) - P(32)], 'linear', fan=9.0)
    web2(35, home, 'linear', fan=6.0)
    web2(46, home, 'linear', fan=2.0)
    web2(51, (fl + home) / 2 + [0.0, 0.055, 0.0], tip=18.0, cup=20.0, fan=-6.0)
    web2(56, fl, fan=4.0)
    web2(f, fl)

    def sway(fr, ch):
        reared = smooth(3, 14, fr) * smooth(50, 38, fr)  # (the elbows stand out while the arms are up: they swing down round, not through)
        ch.add('kneeL', (1.5 * reared, -0.5 * reared, 0.0))
        ch.add('kneeR', (-1.5 * reared, -0.5 * reared, 0.0))
        e = bump(fr, 14, 30)
        ch.add('hips_rot', (0.0, 0.0, e * 1.8 * sin(tau * fr / 9.0)))
        ch.add('ripR', (e * 5.0 * sin(tau * fr / 5.0), e * 5.0 * sin(tau * fr / 5.0 - 1.0), e * 5.0 * sin(tau * fr / 5.0 - 2.0)))
    c.layer(sway)
    c.layer(alive(f, 1.1, 1.3))
    carried(c, m, {'L1': (25, 32, 0.07), 'R1': (26, 33, 0.07), 'R2': (27.5, 35, 0.06), 'L2': (28.5, 36, 0.06), 'L3': (30, 38, 0.06), 'R3': (31, 39, 0.06)})
    c.plant('footR', h1 + 1, 43)
    c.mark(hit0=h0, hit1=h1, palmR=h0)
    return c


HOP = {  # each pair in the long hop: lifted, trailing, flung ahead, and down: (frame, the ankle off its rest: out, up, ahead)
    0: (18.5, ((21, 0.03, 0.12, -0.12), (26, 0.03, 0.27, 0.10), (31, 0.045, 0.27, 0.29)), 34.5, 0.12),
    1: (19.5, ((22, 0.00, 0.11, -0.24), (27, 0.05, 0.25, -0.08), (32, 0.075, 0.22, 0.20)), 35.5, 0.07),
    2: (20.5, ((23, -0.03, 0.10, -0.36), (28, 0.03, 0.24, -0.24), (33, 0.080, 0.18, 0.10)), 36.5, 0.04),
    3: (21, ((24, -0.06, 0.11, -0.42), (29, -0.01, 0.24, -0.32), (34, 0.060, 0.17, 0.04)), 38, 0.02),
}


def wamp_hop(sk, mod):
    """The long hop: it lifts its head at you, then sinks between its knees, all eight webs gripping and the throat filled (the tell), and
    trembles there; then every leg is let go at once, the hind ones last, and it comes flat and far, the legs streaming, then flung out
    with every web spread before it; it lands on them front to back, the belly goes on down over them, and it rocks back and settles."""
    m = MOVES['wamp_hop']
    f, (h0, h1) = m['frames'], m['hit']['window']
    P = carry(m)
    c = Clip('wamp_hop', f, base=mod.base(sk))
    r = rest(c.base)
    jaw = lambda a: r['jaw'] + [a, 0.0, 0.0]  # noqa: E731
    trunk = lambda **k: {n: k.get(n, r[n]) for n in ('hips', 'hips_rot', 'spine', 'chest', 'head', 'jaw', 'throat', 'scale_throat', 'scale_spine')}  # noqa: E731
    c.key(0, **trunk())
    c.key(5, ease='smooth', **trunk(hips=(0.0, 0.018, 0.010), hips_rot=(-4, 0, 0), head=(-7, 3, 0)))
    low = trunk(hips=(0.0, -0.090, -0.050), hips_rot=(-3, 0, 0), spine=(5, 0, 0), chest=(4, 0, 0), head=(-13, 0, 0), jaw=jaw(2), throat=(-6, 0, 0),
                scale_throat=(1.22, 1.16, 1.18), scale_spine=(1.05, 1.03, 1.0))
    c.key(14, ease='smooth', **low)
    c.key(19, ease='smooth', **dict(low, hips=(0.0, -0.100, -0.062), head=(-15, 0, 0)))
    c.key(23, ease='smooth', **trunk(hips=(0.0, 0.060, -0.130), hips_rot=(-14, 0, 0), spine=(-5, 0, 0), chest=(-4, 0, 0), head=(7, 0, 0), throat=(-8, 0, 0)))
    c.key(28, ease='out', **trunk(hips=(0.0, 0.225, -0.030), hips_rot=(-6, 0, 2), spine=(-4, 0, 0), chest=(-3, 0, 0), head=(2, 0, -2), jaw=jaw(12), throat=(-4, 0, 0)))
    c.key(33, ease='linear', **trunk(hips=(0.0, 0.130, 0.0), hips_rot=(6, 0, 2), spine=(0, 0, 0), chest=(-2, 0, 0), head=(-8, 0, -1), jaw=jaw(16)))
    c.key(36, ease='linear', **trunk(hips=(0.0, 0.015, 0.040), hips_rot=(10, 0, 1), spine=(3, 0, 0), chest=(0, 0, 0), head=(-11, 0, 0), jaw=jaw(10), throat=(8, 0, 0)))
    c.key(40, ease='out', **trunk(hips=(0.0, -0.088, 0.105), hips_rot=(3, 0, -2), spine=(6, 0, 0), chest=(3, 0, 0), head=(-10, 0, 2), jaw=jaw(3), throat=(-4, 0, 0),
                                  scale_spine=(1.08, 0.95, 1.0), scale_throat=(1.15, 1.08, 1.1)))
    c.key(48, ease='smooth', **trunk(hips=(0.0, -0.005, -0.035), hips_rot=(-6, 0, 2), spine=(-2, 0, 0), chest=(-2, 0, 0), head=(4, -4, -2), throat=(-6, 0, 0)))
    c.key(56, ease='smooth', **trunk(hips=(0.0, -0.018, 0.012), hips_rot=(2, 0, -1), head=(-2, 2, 1), throat=(2, 0, 0)))
    c.key(f, ease='smooth', **trunk())
    for s in SIDES:
        up, air, down, ahead = HOP[legs.pair(s)]
        o, late = legs.sign(s), 0.5 if s[0] == 'R' else 0.0
        up, down = up + late, down + late
        at = lambda out, high, z: r['foot' + s] + [o * out, high, z]  # noqa: E731,B023
        c.key(0, **{'foot' + s: r['foot' + s]})
        c.key(min(up, 20), ease='linear', **{'foot' + s: r['foot' + s]})
        if up > 20:
            c.key(up, ease='linear', **{'foot' + s: at(0.0, 0.0, -P(up))})
        for fr, out, high, z in air:
            c.key(fr + late, ease='cr', **{'foot' + s: at(out, high, z)})
        c.key(down, ease='in', **{'foot' + s: at(0.03, 0.0, P(36) - P(down) + ahead)})
        if down < 36:
            c.key(36, ease='linear', **{'foot' + s: at(0.03, 0.0, ahead)})
        back = 44 + 2.0 * legs.pair(s) + (3.0 if o < 0 else 0.0)  # (then each web drawn home from where it landed, one after another)
        c.key(back, ease='linear', **{'foot' + s: at(0.03, 0.0, ahead)})
        c.key(back + 9, ease='linear', **{'foot' + s: r['foot' + s]})
        c.key(f, ease='linear', **{'foot' + s: r['foot' + s]})
        c.plant('foot' + s, 0, int(min(up, 20)))
        c.plant('foot' + s, max(37, int(down) + 1), int(back))
        c.plant('foot' + s, int(back) + 10, f)

        def webs(fr, ch, s=s, up=up, down=down, back=back):
            flown(ch, (fr - up) / (down - up), s, 1.1)
            ch.add('fan' + s, (9.0 * bump(fr, 6, 24) + 9.0 * bump(fr, down - 1, down + 12),))
            t = (fr - back) / 9.0
            if 0.0 < t < 1.0:
                ch.add('foot' + s, (0.0, 0.05 * sin(pi * t), 0.0))
                swung(ch, t, s, 0.9)
        c.layer(webs)

    def shiver(fr, ch):
        e = bump(fr, 9, 22)
        ch.add('hips', (0.0025 * e * sin(tau * fr / 3.4), 0.0, 0.0))
        ch.add('hips_rot', (0.0, 0.0, e * 1.0 * sin(tau * fr / 4.1)))
    c.layer(shiver)
    c.layer(alive(f, 1.0, 2.1))
    c.mark(hit0=h0, hit1=h1, footL=35, footR=36, footL3=38, footR3=39)
    return c


LEFT = dict(hips=(0.050, -0.032, 0.035), hips_rot=(2, 13, 2), spine=(1, 6, 0), chest=(1, 8, 1), head=(5, 15, 8))  # where each worry ends: hung
RIGHT = dict(hips=(-0.050, -0.032, 0.035), hips_rot=(2, -13, -2), spine=(1, -6, 0), chest=(1, -8, -1), head=(5, -15, -8))  # on what it holds


def _side(o, **more):
    """The bite out at one side (`o` 1 its left, -1 its right): the trunk bowed that way and the head carried on round."""
    keys = dict(hips=(0.075 * o, -0.034, 0.100), hips_rot=(4, 16 * o, 3 * o), spine=(2, 8 * o, 0), chest=(2, 10 * o, 2 * o), head=(4, 13 * o, 9 * o))
    keys.update(more)
    return keys


def wamp_gnaw(sk, mod):
    """The first worry: it draws back with the head round to its right and the jaws open (the tell), is thrown in, shuts them out at its
    right and drags what they have hold of across to its left, the head thrown about; it hangs on there."""
    m = MOVES['wamp_gnaw']
    f, (h0, h1) = m['frames'], m['hit']['window']
    c = Clip('wamp_gnaw', f, base=mod.base(sk))
    r = rest(c.base)
    jaw = lambda a: r['jaw'] + [a, 0.0, 0.0]  # noqa: E731
    c.key(0, **r)
    back = dict(r, hips=(0.020, -0.040, -0.065), hips_rot=(-3, 4, 2), spine=(-2, -2, 0), chest=(-3, -8, 0), head=(-5, -20, 5), jaw=jaw(8))
    c.key(10, ease='smooth', **back)
    c.key(16, ease='smooth', **dict(back, hips=(0.025, -0.052, -0.080), head=(-8, -27, 8), jaw=jaw(28)))
    c.key(h0, ease='in', **dict(r, **_side(-1.0, head=(-2, -13, -9)), snout=(-5, 0, 0), jaw=jaw(48)))
    c.key(h0 + 2, ease='linear', **dict(r, **_side(-0.45), snout=(3, 0, 0), jaw=jaw(6), throat=(5, 0, 0)))
    c.key(h1, ease='linear', **dict(r, **_side(1.0), jaw=jaw(4), throat=(-3, 0, 0)))
    c.key(f, ease='out', **dict(r, **LEFT, jaw=jaw(5)))
    c.layer(lambda fr, ch: worry(ch, fr, h0 + 1, f, 9.0))
    c.layer(alive(f, 1.0, 0.9))
    carried(c, m, fours((11, 18.5), (15.5, 23.5)))
    c.mark(hit0=h0, hit1=h1)
    return c


def wamp_gnaw_2(sk, mod):
    """The second: from where it hangs at its left it lets go, draws back a little with the jaws open, shuts them again there and drags
    across to its right; it hangs on there."""
    m = MOVES['wamp_gnaw_2']
    f, (h0, h1) = m['frames'], m['hit']['window']
    c = Clip('wamp_gnaw_2', f, base=mod.base(sk))
    r = rest(c.base)
    jaw = lambda a: r['jaw'] + [a, 0.0, 0.0]  # noqa: E731
    c.key(0, **dict(r, **LEFT, jaw=jaw(5)))
    c.key(8, ease='smooth', **dict(r, hips=(0.010, -0.048, -0.045), hips_rot=(-3, 8, -2), spine=(-2, 5, 0), chest=(-3, 9, 0), head=(-7, 25, -7), jaw=jaw(27)))
    c.key(h0, ease='in', **dict(r, **_side(1.0, head=(-2, 13, 9)), snout=(-5, 0, 0), jaw=jaw(46)))
    c.key(h0 + 2, ease='linear', **dict(r, **_side(0.45), snout=(3, 0, 0), jaw=jaw(6), throat=(5, 0, 0)))
    c.key(h1, ease='linear', **dict(r, **_side(-1.0), jaw=jaw(4), throat=(-3, 0, 0)))
    c.key(f, ease='out', **dict(r, **RIGHT, jaw=jaw(5)))
    c.layer(lambda fr, ch: worry(ch, fr, h0 + 1, f, -9.0))
    c.layer(alive(f, 1.0, 1.7))
    carried(c, m, fours((10, 17.5), (4.5, 12)))
    c.mark(hit0=h0, hit1=h1)
    return c


def wamp_gnaw_3(sk, mod):
    """The tear: it lets go and sinks back low and square on all its webs, the throat working, the jaws opening a breath late (the tell);
    then the front webs are flung far ahead and it hauls itself over them, the jaws shut on what is before them and are wrenched up and
    away with the whole trunk behind; it flings its head one way and the other, gulps, and stands."""
    m = MOVES['wamp_gnaw_3']
    f, (h0, h1) = m['frames'], m['hit']['window']
    c = Clip('wamp_gnaw_3', f, base=mod.base(sk))
    r = rest(c.base)
    jaw = lambda a: r['jaw'] + [a, 0.0, 0.0]  # noqa: E731
    c.key(0, **dict(r, **RIGHT, jaw=jaw(5)))
    sunk = dict(r, hips=(0.0, -0.075, -0.090), hips_rot=(1, 2, 0), spine=(5, 0, 0), chest=(4, 0, 0), head=(-12, 0, 0), jaw=jaw(6), throat=(6, 0, 0),
                scale_throat=(1.10, 1.25, 1.10))
    c.key(12, ease='smooth', **sunk)
    c.key(22, ease='smooth', **dict(sunk, hips=(0.0, -0.088, -0.115), head=(-16, 0, 0), jaw=jaw(26)))
    c.key(h0, ease='in', **dict(r, hips=(0.0, -0.030, 0.045), hips_rot=(-3, 0, 0), spine=(-2, 0, 0), chest=(0, 0, 0), head=(-4, 0, 0), jaw=jaw(52)))
    c.key(h0 + 4, ease='linear', **dict(r, hips=(0.0, -0.055, 0.135), hips_rot=(7, 0, 0), spine=(3, 0, 0), chest=(4, 0, 0), head=(6, 0, 0), jaw=jaw(5), throat=(8, 0, 0)))
    c.key(h1, ease='smooth', **dict(r, hips=(0.0, -0.030, 0.090), hips_rot=(-4, 5, 4), spine=(-3, 3, 0), chest=(-4, 5, 3), head=(-14, 9, 12), jaw=jaw(6)))
    c.key(h1 + 6, ease='out', **dict(r, hips=(0.0, 0.030, -0.060), hips_rot=(-15, -7, -4), spine=(-5, -4, 0), chest=(-6, -7, -3), head=(-16, -17, -14), jaw=jaw(7), throat=(-8, 0, 0)))
    c.key(h1 + 12, ease='smooth', **dict(r, hips=(0.0, 0.010, -0.030), hips_rot=(-9, 5, 3), spine=(-3, 3, 0), chest=(-4, 6, 2), head=(-9, 15, 11), jaw=jaw(6)))
    c.key(h1 + 19, ease='smooth', **dict(r, hips=(0.0, -0.016, 0.0), hips_rot=(-2, -1, -1), chest=(-1, -2, 0), head=(-12, -3, -2), jaw=jaw(9), throat=(7, 0, 0),
                                         scale_throat=(1.12, 1.35, 1.12)))  # it gulps it down
    c.key(h1 + 24, ease='smooth', **dict(r, hips=(0.0, 0.004, 0.0), head=(3, 0, 0), throat=(-3, 0, 0), scale_throat=ONE))
    c.key(f, ease='smooth', **r)
    c.layer(lambda fr, ch: worry(ch, fr, h0 + 3, h1 + 16, 6.0, 8.0))
    c.layer(alive(f, 1.0, 2.6))
    late = {'L': 0.0, 'R': 0.7, 'L1': 1.5, 'R1': 2.0, 'R2': 3.0, 'L2': 3.6, 'L3': 5.0, 'R3': 5.6}
    carried(c, m, {s: (20 + d, 27.5 + d, 0.085) for s, d in late.items()})
    c.mark(hit0=h0, hit1=h1)
    return c


def made():
    import wamp_far as far
    return (wamp_snap, wamp_slap, wamp_hop, wamp_gnaw, wamp_gnaw_2, wamp_gnaw_3, *far.made())
