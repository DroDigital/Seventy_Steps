"""
Pickman's blows by hand (docs/creature_models/pickman.md; data/allyMoves.ts), each on its move's frames, what strikes held inside the game's hit sphere on
every frame the simulation opens it (check.py).

  the butt    he straightens, brings the javelin up across him as a man takes up a brush, and clubs with the short end from his left to his right, looking
              somewhere else before it has landed
  the lever   both fists on the shaft, up over his head on his toes, and the whole of him brought down on it, as three ghouls "used a tombstone lever";
              it sticks: he works it out of the ground
  the gnaw    a short jab of the point; the claws of his other hand hooked round after it, from his left; and then he remembers what he is: his head
              sinks between his shoulders, his jaw comes down, and he goes in with his mouth
  the thrust  two running steps, and the javelin at the length of his arm

All of the staging is invented to fit.
"""

from __future__ import annotations

from math import pi, sin

import numpy as np

import pickman_hold as hold
import pickman_spear as iron
from biped_blow import centre, polar

from pickman_pose import BODY, FLAT, KEEN, begun, but, carried, claw_to, ears, left, ramp, rolled, spear, step_to, tip_to, yaw_of



def held_feet(c, r, *sides):
    """These feet stay where he stands for the whole of it."""
    for s in sides:
        c.key(0, **rolled(s, r['foot' + s], yaw_of(r, s)))
        c.plant('foot' + s, 0, c.frames)


def toward(p, q):
    """The way from p to q."""
    d = np.asarray(q, float) - np.asarray(p, float)
    return d / np.linalg.norm(d)


def pickman_butt(sk, mod):
    c, m, r, f, (h0, h1), _ = begun('pickman_butt', sk, mod)
    tall = dict(r, slump=(0.35,), elbowR=(-0.7, -0.7, 0.1), **ears(back=10))
    c.key(0, **but(r, *BODY))

    def across(p, **more):
        """The javelin held up before him by its middle, its short end out at the game's bearing: `p` of the way from his left to his right."""
        a = m['hit']['arc'][0] + (m['hit']['arc'][1] - m['hit']['arc'][0]) * p
        aim = polar(a, m['hit']['reach'] - 0.10, m['hit']['height'] - 0.02)
        k = ramp(p)
        keys = dict(tall, hips=(0.03 - 0.05 * k, -0.045, 0.06), hips_rot=(5, 27 - 46 * k, 0), belly=(2, 6 - 12 * k, 0), spine=(3, 9 - 17 * k, 0), chest=(3, 13 - 26 * k, 0),
                    neck=(0, -12 + 20 * k, 0), head=(0, -20 + 30 * k, 4 - 8 * k), **more)
        fist = np.array([0.27 - 0.75 * k, 1.20 + 0.20 * ramp(1.6 * p), 0.42 + 0.12 * sin(pi * min(1.0, 1.1 * p))])  # (raised as it goes: the long end passes over his shoulder)
        keys = spear(sk, keys, -toward(fist, aim), at=fist)
        return left(sk, dict(keys, curlL=(12,)), offset=(0.22, -0.40, 0.02 + 0.22 * k), palm=(-0.6, -0.2, 0.7 - 1.2 * k))

    lift = spear(sk, dict(tall, hips=(0.01, -0.02, -0.01), hips_rot=(0, 10, 0), chest=(-2, 8, 0), neck=(0, -4, 0), head=(0, -8, 0)), (-0.25, 0.95, -0.30), at=(-0.17, 1.17, 0.40))
    c.key(8, ease='smooth', **but(left(sk, lift, offset=(0.16, -0.43, 0.12), palm=(-1.0, -0.1, 0.1)), *BODY))
    wound = across(0.0, jaw=(4, 0, 0))
    wound.update(hips=(0.02, -0.050, -0.045), chest=np.asarray(wound['chest']) + [0, 8, 0], handR=np.asarray(wound['handR']) + [0.05, 0.05, -0.06])
    c.key(15, ease='smooth', **but(spear(sk, wound, (-0.90, 0.45, 0.10)), *BODY))
    for fr in range(h0, h1 + 1):
        c.key(fr, ease='in' if fr == h0 else 'linear', **but(across((fr - h0) / (h1 - h0), jaw=(10, 0, 0)), *BODY))
    on = across(1.0)
    on.update(hips=(-0.03, -0.035, 0.03), hips_rot=(3, -25, 0), chest=(0, -20, 0), neck=(0, 22, 0), head=(-2, 30, 8), jaw=(-4, 0, 0))  # (and already looking elsewhere)
    c.key(h1 + 5, ease='out', **but(spear(sk, on, (0.10, 0.62, -0.75), at=(-0.58, 1.22, 0.18)), *BODY))
    c.key(h1 + 11, ease='smooth', **but(spear(sk, dict(r, slump=(0.6,), chest=(0, -6, 0), head=(0, 18, 8), neck=(0, 10, 0)), (0.02, 0.75, 0.75), offset=(0.16, -0.40, 0.18)), *BODY))
    c.key(f, ease='smooth', **but(r, *BODY))
    y = yaw_of(r, 'R')
    held_feet(c, r, 'L')
    there = r['footR'] + [-0.03, 0.0, 0.16]  # (a step into it with the right foot, and back)
    step_to(c, 'R', 11, 19, r['footR'], there, 0.06, (y, y - 4))
    step_to(c, 'R', f - 13, f - 3, there, r['footR'], 0.05, (y - 4, y))
    c.plant('footR', 20, f - 14)
    c.mark(hit0=h0, hit1=h1)
    return c


def pickman_lever(sk, mod):
    c, m, r, f, (h0, h1), window = begun('pickman_lever', sk, mod)
    c.key(0, **but(r, *BODY))
    both = dict(r, onL=(1.0,), curlL=hold.FIST[:1], thumbL=hold.FIST[1:], turnL=(1.0,), leanL=(38.0,), elbowL=(0.8, -0.6, -0.3), elbowR=(-0.8, -0.6, -0.3), gripL=(-0.24,), slide=(0.44,), **FLAT)
    out = spear(sk, dict(r, slump=(0.9,), hips=(0.0, -0.02, 0.0), chest=(1, -5, 0), slide=(0.36,), elbowR=(-0.8, -0.2, -0.4)), (0.12, 0.42, 1.0), at=(-0.40, 1.02, 0.36))
    c.key(6, ease='smooth', **but(out, *BODY, 'handL', 'wristL', 'curlL', 'thumbL', 'onL', 'gripL'))  # out from his side first, clear of his thigh
    take = spear(sk, dict(both, slump=(0.8,), hips=(0.0, -0.03, 0.0), chest=(2, -8, 0), head=(2, 6, 0)), (0.10, 0.62, 0.75), at=(-0.16, 1.02, 0.38))
    c.key(12, ease='smooth', **but(take, *BODY))  # the left hand laid to it, the shaft let run out through both till they have its end
    c.key(4, onL=(0.0,), gripL=(-0.32,), curlL=(8.0,), thumbL=(4.0,))
    up = dict(both, slump=(-0.10,), hips=(0.0, 0.005, 0.0), hips_rot=(-4, -3, 0), belly=(-3, 0, 0), spine=(-4, -1, 0), chest=(-5, -2, 0), neck=(-2, 3, 0), head=(4, 3, 0), jaw=(6, 0, 0),
              clavL=(0, -12, 14), clavR=(0, 12, -14), elbowL=(0.8, 0.2, 0.5), elbowR=(-0.8, 0.2, 0.5))
    high = spear(sk, up, (0.0, 0.95, -0.30), at=(-0.04, 1.74, 0.25), was=take)
    c.key(27, ease='smooth', **but(dict(high, gripL=(-0.125,)), *BODY))
    top = spear(sk, dict(up, hips=(0.0, 0.020, -0.010), hips_rot=(-6, -3, 0), chest=(-7, -2, 0), jaw=(14, 0, 0)), (0.0, 0.84, -0.54), at=(-0.03, 1.77, 0.19), was=high)
    c.key(h0 - 6, ease='smooth', **but(top, *BODY))  # on his toes, and held there
    over = spear(sk, dict(up, slump=(0.2,), hips=(0.0, -0.01, 0.05), hips_rot=(2, -2, 0), belly=(2, 0, 0), spine=(2, 0, 0), chest=(4, -2, 0), head=(-4, 2, 0), jaw=(20, 0, 0),
                          elbowL=(0.8, -0.3, 0.2), elbowR=(-0.8, -0.3, 0.2)), (0.03, 0.72, 0.72), at=(-0.11, 1.62, 0.50), was=top)
    c.key(h0 - 3, ease='in', **but(over, *BODY))
    aim = centre(m['hit'], h0)

    def fallen(tip, fist, was, **more):
        keys = dict(both, slump=(0.35,), hips=(0.0, -0.17, 0.05), hips_rot=(6, 0, 0), belly=(1, 0, 0), spine=(2, 0, 0), chest=(5, -3, 0), neck=(0, 2, 0), head=(-2, 2, 0), jaw=(24, 0, 0),
                    clavL=(0, -14, -4), clavR=(0, 14, 4), kneeL=(0.4, 0.2, 1.0), kneeR=(-0.4, 0.2, 1.0))
        return tip_to(sk, dict(keys, **more), 'spearTip', aim + tip, toward(np.add(fist, [0.10, 0.0, 0.0]), aim + tip), fist, was, near=0.05)
    first = fallen([0.0, 0.20, 0.38], (-0.11, 1.18, 0.63), over, hips=(0.0, -0.09, 0.05))
    c.key(h0, ease='linear', **but(first, *BODY))
    down = fallen([0.0, -0.10, 0.38], (-0.11, 0.99, 0.64), first)
    c.key(h0 + 2, ease='linear', **but(down, *BODY))
    end = np.array([0.0, -0.36, 0.31])
    into = fallen(end, (-0.11, 0.86, 0.59), down, hips=(0.0, -0.21, 0.03), jaw=(10, 0, 0))
    c.key(h1, ease='out', **but(into, *BODY))
    rung = fallen(end, (-0.11, 0.875, 0.58), into, hips=(0.0, -0.195, 0.03), head=(2, 4, 0), jaw=(-4, 0, 0))
    c.key(h1 + 5, ease='smooth', **but(rung, *BODY))
    for i, (fr, x) in enumerate(((h1 + 9, 0.02), (h1 + 13, -0.22))):  # stuck: worked from side to side
        side = 1 - 2 * i
        worked = fallen(end, (x, 0.90, 0.56), into, hips=(0.03 * side, -0.17, 0.02), hips_rot=(5, 7 * side, 0), chest=(4, 7 * side, 0), head=(2, -6 * side, 7 * side), jaw=(2, 0, 0))
        c.key(fr, ease='smooth', **but(worked, *BODY))
    free = spear(sk, dict(both, slump=(0.8,), hips=(0.0, -0.05, -0.02), hips_rot=(-3, 0, 0), chest=(-4, -4, 0), head=(4, 2, 0), slide=(0.42,)), (0.06, 0.26, 1.0), at=(-0.15, 1.08, 0.47), was=into)
    c.key(h1 + 19, ease='out', **but(free, *BODY))  # and it comes away
    aside = spear(sk, dict(r, slump=(0.9,), hips=(0.0, -0.02, 0.0), chest=(0, -4, 0), slide=(0.20,), elbowR=(-0.8, -0.1, -0.5)), (0.12, 0.32, 1.0), at=(-0.42, 1.00, 0.32))
    c.key(h1 + 26, ease='smooth', **but(aside, *BODY, 'handL', 'wristL', 'curlL', 'thumbL', 'onL', 'gripL'))
    c.key(h1 + 25, ease='smooth', onL=(0.0,), gripL=(-0.33,), curlL=(16,), thumbL=(8,))
    c.key(f, ease='smooth', **but(r, *BODY))
    w0, w1 = window
    carried(c, window, m['motion']['distance'], {'L': (w0 + 1, h0, 0.09), 'R': (h0, w1 + 1, 0.03)}, planted=False)
    for s in 'LR':  # on his toes at the top of it
        yy = yaw_of(r, s)
        c.key(14, ease='smooth', **rolled(s, r['foot' + s], yy))
        c.key(26, ease='smooth', **rolled(s, r['foot' + s], yy, 20.0))
        c.key(w0, ease='smooth', **rolled(s, r['foot' + s], yy, 24.0))
        c.key(h0, ease='smooth', **rolled(s, r['foot' + s], yy, 0.0))
        c.key(0, **rolled(s, r['foot' + s], yy))
        c.plant('foot' + s, 0, 13)
        c.plant('foot' + s, w1 + 2, f)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 4)
    return c


def pickman_gnaw(sk, mod):
    c, m, r, f, (h0, h1), window = begun('pickman_gnaw', sk, mod)
    c.key(0, **but(r, *BODY))
    low = dict(r, elbowR=(-0.8, 0.1, -0.8), **FLAT)
    c.key(10, ease='smooth', **but(left(sk, spear(sk, dict(low, hips=(-0.01, -0.05, -0.05), hips_rot=(2, -15, 0), chest=(2, -14, 0), neck=(0, 10, 0), head=(-2, 14, 0)), (0.12, 0.10, 1.0),
                                                 at=(-0.42, 1.00, 0.02)), offset=(0.14, -0.36, 0.30), palm=(-0.6, -0.7, 0.2)), *BODY))
    drawn = spear(sk, dict(low, hips=(-0.015, -0.065, -0.075), hips_rot=(3, -21, 0), spine=(0, -4, 0), chest=(2, -20, 0), neck=(0, 14, 0), head=(-2, 20, 0), jaw=(4, 0, 0)), (0.05, 0.05, 1.0),
                  at=(-0.47, 1.02, -0.07))
    c.key(18, ease='smooth', **but(left(sk, drawn, offset=(0.15, -0.30, 0.36), palm=(-0.5, -0.8, 0.2)), *BODY))
    last = None
    for fr in range(h0, h1 + 1, 2):
        p = (fr - h0) / (h1 - h0)
        aim = centre(m['hit'], fr)
        keys = dict(low, hips=(0.0, -0.075, 0.075), hips_rot=(6, 5 + 9 * p, 0), spine=(3, 3 + 3 * p, 0), chest=(4, 8 + 7 * p, 0), neck=(-3, -5 - 6 * p, 0), head=(-4, -8 - 8 * p, 0), jaw=(12, 0, 0),
                    elbowR=(-0.8, -0.3, -0.5))
        fist = np.array([-0.30 + 0.18 * p, 1.12, 0.48])
        keys = tip_to(sk, keys, 'spearTip', aim, toward(fist, aim), fist, last)
        last = left(sk, keys, offset=(0.24, -0.40 + 0.06 * p, 0.05 - 0.10 * p), palm=(-0.6, -0.3, 0.7))
        c.key(fr, ease='out' if fr == h0 else 'linear', **but(last, *BODY))
    c.key(f, ease='out', **but(hooked(sk, r), *BODY))
    d = m['motion']['distance']
    carried(c, window, d, {'L': (window[0] + 1, h0 + 1, 0.07), 'R': (h0 + 0.5, window[1] + 2, 0.06)})
    held(c, r)
    c.mark(hit0=h0, hit1=h1)
    return c


def held(c, r):
    """His feet keyed where he stands at both ends: what `carried` lays its steps over."""
    for s in 'LR':
        for fr in (0, c.frames):
            c.key(fr, **rolled(s, r['foot' + s], yaw_of(r, s)))


def hooked(sk, r):
    """Where the jab leaves him and the claws begin: the point drawn back to his right, his left hand gone out wide behind it, open."""
    keys = dict(r, hips=(0.02, -0.06, 0.01), hips_rot=(4, 14, 0), belly=(0, 4, 0), spine=(2, 9, 0), chest=(2, 14, 0), neck=(-2, -12, 0), head=(-4, -18, 0), jaw=(8, 0, 0), curlL=(-8,), thumbL=(-10,),
                elbowL=(0.9, 0.3, -0.5), elbowR=(-0.8, 0.1, -0.7), **FLAT)
    keys = spear(sk, keys, (0.20, 0.22, 1.0), offset=(0.22, -0.40, 0.12))
    return left(sk, keys, offset=(0.46, -0.16, 0.02), palm=(-0.45, -0.25, 0.85))


def after_hook(sk, r):
    """The hook gone through, his weight over it, his head beginning to sink: where the bite begins."""
    keys = dict(r, hips=(-0.02, -0.075, 0.03), hips_rot=(6, -12, 0), belly=(2, -4, 0), spine=(4, -8, 0), chest=(4, -13, 0), neck=(2, 12, 0), head=(-2, 18, 6), jaw=(4, 0, 0), curlL=(42,), thumbL=(20,),
                elbowL=(0.8, 0.1, -0.2), elbowR=(-0.8, 0.1, -0.7), **FLAT)
    keys = spear(sk, keys, (0.08, 0.18, 1.0), offset=(0.22, -0.43, 0.0))
    return left(sk, keys, offset=(-0.12, -0.40, 0.34), palm=(-0.8, -0.2, -0.6))


def pickman_gnaw_2(sk, mod):
    c, m, r, f, (h0, h1), window = begun('pickman_gnaw_2', sk, mod)
    begin = hooked(sk, r)
    c.key(0, **but(begin, *BODY))
    wide = dict(begin, hips=(0.03, -0.075, -0.03), hips_rot=(4, 21, 0), spine=(2, 12, 0), chest=(2, 21, 0), neck=(-2, -18, 0), head=(-4, -26, 0), jaw=(12, 0, 0), curlL=(-14,), thumbL=(-14,))
    wide = left(sk, spear(sk, wide, (0.30, 0.26, 1.0), offset=(0.31, -0.38, 0.08)), offset=(0.50, -0.10, -0.05), palm=(-0.40, -0.25, 0.9))
    c.key(9, ease='smooth', **but(wide, *BODY))
    for fr in range(h0, h1 + 1, 2):
        p = (fr - h0) / (h1 - h0)
        aim = centre(m['hit'], fr)
        look = -60 + 100 * p
        keys = dict(begin, hips=(0.03 - 0.06 * p, -0.075, 0.09), hips_rot=(7, 21 - 40 * p, 0), belly=(2, 4 - 9 * p, 0), spine=(4, 9 - 20 * p, 0), chest=(4, 16 - 36 * p, 0), neck=(-3, -12 + 24 * p, 0),
                    head=(-4, -18 + 34 * p, 4 * p), jaw=(14, 0, 0), curlL=(-12 + 34 * p,), thumbL=(-12 + 20 * p,), elbowL=(0.7, 0.35 - 0.2 * p, -0.3))
        keys = spear(sk, keys, (0.28 - 0.18 * p, 0.24, 1.0), offset=(0.30 - 0.05 * p, -0.39, 0.08 - 0.07 * p))
        a = np.radians(look)
        ahead = np.array([-np.cos(a), -0.10, -np.sin(a)])  # (the way the claws go: the palm goes first)
        back = aim * [1.0, 0.0, 1.0] / np.linalg.norm(aim * [1.0, 0.0, 1.0])
        keys = claw_to(sk, keys, 'clawL', aim - 0.16 * back + [0.0, -0.02, 0.0], ahead - 0.25 * back, bend=0.8, rounds=5)
        c.key(fr, ease='in' if fr == h0 else 'linear', **but(keys, *BODY))
    c.key(f, ease='out', **but(after_hook(sk, r), *BODY))
    carried(c, window, m['motion']['distance'], {'L': (window[0] + 1, h0 + 1, 0.07), 'R': (h0, window[1] + 2, 0.06)})
    held(c, r)
    c.mark(hit0=h0, hit1=h1)
    return c


def pickman_gnaw_3(sk, mod):
    c, m, r, f, (h0, h1), window = begun('pickman_gnaw_3', sk, mod)
    begin = after_hook(sk, r)
    c.key(0, **but(begin, *BODY))
    # his head comes round, tilts, sinks between his shoulders: he remembers
    think = dict(r, hips=(0.0, -0.055, -0.02), hips_rot=(4, 0, 0), chest=(6, 0, 0), neck=(6, -4, 0), head=(2, -6, -15), jaw=(-4, 0, 0), curlL=(20,), thumbL=(10,), **KEEN)
    think = left(sk, spear(sk, think, (0.02, 0.10, 1.0), offset=(0.16, -0.48, 0.08)), offset=(0.13, -0.42, 0.20), palm=(-0.9, -0.3, 0.1))
    c.key(11, ease='smooth', **but(think, *BODY))
    sunk = dict(r, hips=(0.0, -0.110, -0.075), hips_rot=(11, 0, 0), belly=(4, 0, 0), spine=(5, 0, 0), chest=(7, 0, 0), neck=(14, 0, 0), head=(-16, 0, 6), jaw=(16, 0, 0), clavL=(0, 0, 15), clavR=(0, 0, -15),
                curlL=(-6,), thumbL=(-6,), elbowL=(0.9, 0.2, -0.6), **FLAT)
    sunk = left(sk, spear(sk, sunk, (0.0, 0.05, 1.0), offset=(0.26, -0.34, -0.12)), offset=(0.30, -0.26, 0.10), palm=(-0.5, -0.4, 0.8))
    c.key(h0 - 8, ease='smooth', **but(sunk, *BODY))
    c.key(h0 - 5, ease='smooth', **but(dict(sunk, hips=(0.0, -0.118, -0.090), jaw=(24, 0, 0)), *BODY))
    aim = centre(m['hit'], h0)
    last = None
    for i, fr in enumerate((h0, h0 + 2, h1)):
        keys = dict(r, hips=(0.0, -0.075 - 0.01 * i, 0.170 + 0.02 * i), hips_rot=(16 + 2 * i, 0, 0), belly=(5, 0, 0), spine=(7, 0, 0), chest=(8, 0, 0), neck=(3 + 4 * i, 0, 0), head=(-30 + 7 * i, 0, (4, 0, -6)[i]),
                    jaw=((40, 22, 0)[i], 0, 0), curlL=(6 + 14 * i,), thumbL=(4,), clavL=(0, -8, 4), clavR=(0, 0, -6), elbowL=(1.0, 0.2, -0.3), **FLAT)
        keys = spear(sk, keys, (0.0, 0.02, 1.0), offset=(0.30, -0.30, -0.22))
        keys = left(sk, keys, offset=(0.10 - 0.04 * i, -0.18, 0.44 - 0.03 * i), palm=(-0.95, -0.1, 0.15))  # (the hand comes up to hold what he bites)
        c.key(fr, ease=('in', 'linear', 'out')[i], **but(keys, *BODY))
        last = keys
    for i, fr in enumerate((h1 + 4, h1 + 8, h1 + 12)):  # worried like a rat
        side = 1.0 if i % 2 == 0 else -1.0
        c.key(fr, ease='smooth', **but(dict(last, hips=np.asarray(last['hips']) - [0.0, 0.0, 0.04 * i], neck=(8, 10 * side, 0), head=(-14, 14 * side, 16 * side), jaw=(2 + 3 * i, 0, 0),
                                            chest=(8, 5 * side, 0), **ears(back=30, turn=(8 * side, -8 * side))), *BODY))
    gone = dict(r, hips=(0.0, -0.04, -0.02), hips_rot=(0, 0, 0), neck=(-4, 6, 0), head=(-8, 10, -8), jaw=(8, 0, 0), curlL=(10,))
    c.key(h1 + 21, ease='smooth', **but(left(sk, spear(sk, gone, (0.05, 0.14, 1.0), offset=(0.15, -0.47, 0.10)), offset=(0.10, -0.24, 0.30), palm=(-0.8, 0.1, -0.6)), *BODY))  # the back of a hand to his lips
    c.key(h1 + 26, ease='smooth', head=(-4, 10, -10), jaw=(-4, 0, 0))
    c.key(f, ease='smooth', **but(r, *BODY))
    carried(c, window, m['motion']['distance'], {'L': (window[0] + 1, h0 + 1, 0.09), 'R': (h0 - 2.5, window[1] + 1, 0.08)})
    held(c, r)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 6)
    return c


def pickman_thrust(sk, mod):
    c, m, r, f, (h0, h1), window = begun('pickman_thrust', sk, mod)
    w0, w1 = window
    c.key(0, **but(r, *BODY))
    low = dict(r, elbowR=(-0.8, 0.25, -0.7), **FLAT)
    drawn = spear(sk, dict(low, hips=(-0.01, -0.085, -0.075), hips_rot=(6, -20, 0), spine=(2, -5, 0), chest=(4, -20, 0), neck=(-4, 14, 0), head=(-4, 22, 0)), (0.12, 0.02, 1.0), at=(-0.50, 1.00, -0.08))
    c.key(13, ease='smooth', **but(left(sk, drawn, offset=(0.12, -0.28, 0.42), palm=(-0.4, -0.9, 0.2)), *BODY))
    more = spear(sk, dict(low, hips=(-0.01, -0.105, -0.095), hips_rot=(8, -23, 0), spine=(2, -5, 0), chest=(5, -22, 0), neck=(-5, 16, 0), head=(-5, 24, 0), jaw=(8, 0, 0)), (0.12, 0.02, 1.0), at=(-0.51, 0.99, -0.12))
    c.key(w0 - 1, ease='smooth', **but(left(sk, more, offset=(0.12, -0.26, 0.44), palm=(-0.4, -0.9, 0.2)), *BODY))
    aim, last = centre(m['hit'], h0), more
    for i, (fr, go) in enumerate(((h0 - 3, 0.30), (h0, 0.86), (h0 + 3, 1.0), (h1, 1.0), (h1 + 6, 0.90))):
        p = min(1.0, max(0.0, (fr - h0) / (h1 - h0)))
        keys = dict(low, hips=(0.0, -0.11 - 0.03 * p, 0.10 * go + 0.03 * p), hips_rot=(10, -14 + 28 * go + 5 * p, 0), belly=(3, 3 * go, 0), spine=(3, -2 + 9 * go + 2 * p, 0), chest=(4, -14 + 31 * go + 5 * p, 0),
                    neck=(-8, 10 - 22 * go - 5 * p, 0), head=(-10, 14 - 32 * go - 5 * p, 0), jaw=((14, 22, 24, 14, 2)[i], 0, 0), clavR=(0, 12 * go, 0), slide=(0.12 * go,))
        fist = np.array([-0.50 + 0.22 * go, 0.98, 0.05 + 0.74 * go])
        tip = np.array([-0.10 * (1 - go), 1.0, fist[2] + (iron.AHEAD + 0.12 * go) * 0.97])
        keys = tip_to(sk, keys, 'spearTip', np.minimum(tip, [1.0, 2.0, aim[2] + 0.20]), toward(fist, tip), fist, last)
        last = left(sk, dict(keys, curlL=(0,)), offset=(0.12 + 0.18 * go, -0.28, 0.34 - 0.50 * go - 0.10 * p), palm=(-0.3, -0.7 + 0.2 * go, 0.2 + 0.7 * go))
        c.key(fr, ease=('in', 'linear', 'out', 'smooth', 'smooth')[i], **but(last, *BODY))
    pulled = spear(sk, dict(r, hips=(-0.01, -0.05, -0.02), hips_rot=(2, -10, 0), chest=(0, -10, 0), neck=(0, 6, 0), head=(-2, 10, 0), elbowR=(-0.8, 0.2, -0.7)), (0.06, 0.10, 1.0), offset=(0.18, -0.42, 0.05))
    c.key(h1 + 11, ease='smooth', **{k: v for k, v in left(sk, dict(pulled, curlL=(4,)), offset=(0.32, -0.40, -0.04), palm=(-0.8, -0.2, 0.4)).items() if k in ('handL', 'wristL', 'curlL')})
    c.key(h1 + 16, ease='smooth', **but(left(sk, pulled, offset=(0.15, -0.44, 0.16), palm=(-0.9, -0.2, 0.2)), *BODY))
    c.key(f, ease='smooth', **but(r, *BODY))
    # two running steps: the left, the right, and the left home under him as he lands
    d = m['motion']['distance']
    gone = lambda fr: d * min(1.0, max(0.0, (fr - w0) / (w1 - w0)))  # noqa: E731
    wide = {'L': np.array([0.02, 0.0, 0.21]), 'R': np.array([-0.02, 0.0, -0.16])}
    paces = {'L': ((w0 - 3, w0 + 4, 0.96), (w0 + 7, w1 - 1, d)), 'R': ((w0, w0 + 9, 2.02), (w1 - 5, w1 + 2, d))}

    def feet(fr, ch):
        for s, steps in paces.items():
            on, lift, push = 0.0, 0.0, 0.0
            for a, b, to in steps:
                if fr >= b:
                    on = to
                elif fr > a:
                    t = (fr - a) / (b - a)
                    on, lift, push = on + (to - on) * ramp(t), 0.11 * sin(pi * t), 40.0 * sin(pi * min(1.0, 1.5 * t)) * (t < 0.67)
                    break
                else:
                    break
            out = ramp((fr - w0 + 2) / 8.0) * (1.0 - ramp((fr - (h1 + 12)) / 12.0))
            ch['foot' + s] = np.asarray(r['foot' + s], float) + wide[s] * out * [1, 0, 1] + [0.0, lift, on - gone(fr)]
            ch[f'foot{s}_rot'] = np.array([push, yaw_of(r, s), 0.0])
            ch[f'toe{s}_bend'] = np.array([-14.0 * lift / 0.11])
        for s, at in (('L', h1 + 12), ('R', h1 + 18)):  # (brought back under him a foot at a time)
            t = min(1.0, max(0.0, (fr - at) / 9.0))
            if fr > h1:
                ch['foot' + s] = np.asarray(r['foot' + s], float) + wide[s] * (1.0 - ramp(t)) + [0.0, 0.05 * sin(pi * t), 0.0]
                ch[f'foot{s}_rot'] = np.array([20.0 * sin(pi * t), yaw_of(r, s), 0.0])
        if h0 - 2 < fr < h1 + 12:
            ch['footR_rot'] = ch['footR_rot'] + [26.0 * ramp((fr - h0 - 2) / 5.0) * (1.0 - ramp((fr - h1 - 5) / 6.0)), 0.0, 0.0]
    c.layer(feet)
    c.plant('footL', 0, w0 - 4)
    c.plant('footR', 0, w0 - 3)
    c.plant('footL', w1 + 1, h1 + 11)
    c.mark(hit0=h0, hit1=h1, cry=w0)
    return c


MAKES = {'pickman_butt': pickman_butt, 'pickman_lever': pickman_lever, 'pickman_gnaw': pickman_gnaw, 'pickman_gnaw_2': pickman_gnaw_2, 'pickman_gnaw_3': pickman_gnaw_3, 'pickman_thrust': pickman_thrust}
