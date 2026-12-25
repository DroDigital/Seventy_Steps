"""
The blows of the Whisperer's second body (docs/creature_models/whisperer.md, "Rework 3"; their numbers data/bossMovesMiddle.ts), each on
its move's frames, what strikes inside the game's hit sphere on every frame the simulation opens it (check.py; the sphere is 0.4 m lower
in its own frame, for it is drawn that far over the floor). It hangs low and brings its nippers down to strike.

The shear: it rolls and cocks its right nipper-limb wide and back, the nipper gaping, then swings down and round and shears it across
its front from its right to its left, the thorax turning with it, the left limb thrown back for balance. The seize: it rears in the
air with both great nippers spread high and wide, then drops forward and they close together on what is before it, and hoist. The
stoop: three hard beats carry it up, it hangs a breath with its limbs gathered, then falls forward nippers first, the wings half shut,
and its wings catch it above the floor. The buzz: it rears, spreads its wings wide and holds them shivering, and its ellipsoid
trembles, the ropes shaking, while the drone lasts. The summons: it lifts its ellipsoid and both great nippers and clacks them, calling.
"""

from __future__ import annotations

from math import pi, sin, tau

import numpy as np

from biped_blow import ease, point
from keykit import Clip

from whisperer_eldritch_kit import GAME, PAIRS, base, beat, carried, hang, limb, pose, quiver, search, strike_centre, tail, wings


def _reach(mod, sk, keys, s, anchor, target):
    """`keys` with the great limb of side `s` turned so that `anchor` is at `target`, as near as it goes: the thigh by all its turns,
    the shank and the claw sharing them."""
    return search(mod, sk, keys, anchor, target, {f'legA{s}1': ((1, 1, 1), 1.0), f'legA{s}2': ((0.3, 0, 1), 0.7), f'legA{s}3': ((0.3, 0, 1), 0.3)}, lim=95.0)


def _within(hit, f, deep=0.35):
    """A point inside the hit sphere of frame f: `deep` of its radius in from its edge, on the body's side of it."""
    c = strike_centre(hit, f)
    flat = np.array([c[0], 0.0, c[2]])
    return c - flat / np.linalg.norm(flat) * hit['radius'] * (1.0 - deep)


def shear(sk, mod):
    m = GAME['moves']['whisperer_shear']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = base(sk, mod)
    c = Clip('whisperer_shear', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    cocked = pose(b, hips=(0.1, 0.12, -0.1), hips_rot=(-6, -26, 10), head=(-4, -14, 0), **tail((-2, 6, 0), (-4, 8, 0), (-6, 6, 0), (-8, 0, 0)),
                  **wings(lift=20, sweep=8, fold=-4), **limb('A', 'R', thigh=(-10, 34, 44), shank=(-6, 0, 20), claw=(-10, 0, 10), nip=(0, 0, -40)),
                  **limb('A', 'L', thigh=(-16, -24, -8), shank=(-20, 0, -30), claw=(-10, 0, -10)))  # rolled, the right nipper cocked wide and back, gaping: its tell
    c.key(14, ease='smooth', **cocked)
    c.key(h0 - 6, ease='smooth', **pose(b, {**cocked, 'hips': (0.14, 0.16, -0.12), 'hips_rot': (-8, -30, 12)}))
    prev = None
    for fr in range(h0, h1 + 1):  # swung down and round, the nipper carried through the sphere a frame at a time
        go = (fr - h0) / (h1 - h0)
        turn = -28.0 + 62.0 * ease(go)  # the thorax comes round with it, from its right to its left
        lean = np.sin(np.radians(turn))
        keys = pose(b, hips=(-0.3 * lean, -0.22 - 0.06 * sin(pi * go), 0.26), hips_rot=(16, turn, -8 + 16 * go), head=(-10, 0.3 * turn, 0),
                    **tail((10, -6 * lean, 0), (12, -8 * lean, 0), (10, -8 * lean, 0), (6, 0, 0)), **wings(lift=-18 + 10 * go, sweep=-6, fold=4),
                    **limb('A', 'R', thigh=(-20, 10, 20), shank=(-10, 0, 24), claw=(-16, 0, 16), nip=(0, 0, -40 + 36 * ease(go))),
                    **limb('A', 'L', thigh=(20, 20, 30), shank=(0, 0, -10), claw=(0, 0, 0)))
        prev = _reach(mod, sk, keys, 'R', 'nipperR', _within(hit, fr))
        c.key(fr, ease='linear', **prev)
    c.key(h1 + 9, ease='out', **pose(b, {**prev, 'hips': (-0.2, -0.12, 0.2), 'hips_rot': (8, 40, 10), 'head': (-4, 16, 0)}, wings(lift=12, sweep=6, fold=2)))  # carried on past
    c.key(f - 12, ease='smooth', **pose(b, hips=(-0.04, 0.03, 0.04), hips_rot=(0, 8, 2), **wings(lift=8)))
    c.key(f, ease='smooth', **rest)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 5)
    return c


def seize(sk, mod):
    m = GAME['moves']['whisperer_seize']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = base(sk, mod)
    c = Clip('whisperer_seize', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    wide = {**limb('A', 'L', thigh=(-34, 10, 40), shank=(-10, 0, 26), claw=(-20, 0, 14), nip=(0, 0, -44)),
            **limb('A', 'R', thigh=(-34, 10, 40), shank=(-10, 0, 26), claw=(-20, 0, 14), nip=(0, 0, -44))}
    reared = pose(b, hips=(0.0, 0.22, -0.16), hips_rot=(-20, 0, 0), head=(-12, 0, 0), **tail((-16, 0, 0), (-18, 0, 0), (-16, 0, 0), (-12, 0, 0)),
                  **wings(lift=34, sweep=10, fold=-10), **wide,
                  **{k: v for g in 'BC' for s in 'LR' for k, v in limb(g, s, thigh=(-10, 0, 22), shank=(-6, 0, 4), claw=(-10, 0, 0), nip=(0, 0, -20)).items()})
    c.key(16, ease='smooth', **reared)  # reared in the air, both great nippers spread high and wide: its tell
    c.key(h0 - 8, ease='smooth', **pose(b, {**reared, 'hips': (0.0, 0.28, -0.2), 'hips_rot': (-24, 0, 0)}))
    shut = None
    for fr in (h0, (h0 + h1) // 2, h1):  # dropped forward, the nippers closing together on what is before it
        go = (fr - h0) / (h1 - h0)
        keys = pose(b, hips=(0.0, -0.2 - 0.05 * go, 0.3), hips_rot=(22, 0, 0), head=(-14, 0, 0), **tail((14, 0, 0), (14, 0, 0), (10, 0, 0), (6, 0, 0)),
                    **wings(lift=-24, sweep=-8, fold=6), **limb('A', 'L', thigh=(-40, -30, 10), shank=(-10, 0, 10), claw=(-10, 0, 0), nip=(0, 0, -40 + 36 * go)),
                    **limb('A', 'R', thigh=(-40, -30, 10), shank=(-10, 0, 10), claw=(-10, 0, 0), nip=(0, 0, -40 + 36 * go)))
        centre = strike_centre(hit, fr)
        gap = 0.32 - 0.14 * go  # (shut on what is between them, a hand's breadth apart: nearer, the claws pass into each other)
        keys = _reach(mod, sk, keys, 'L', 'nipperL', np.array([gap, centre[1], centre[2] - 0.25]))
        shut = _reach(mod, sk, keys, 'R', 'nipperR', np.array([-gap, centre[1], centre[2] - 0.25]))
        c.key(fr, ease='out' if fr == h0 else 'linear', **shut)
    c.key(h1 + 12, ease='smooth', **pose(b, {**shut, 'hips': (0.0, 0.0, 0.2), 'hips_rot': (4, 0, 0), 'head': (-6, 0, 0)}, wings(lift=20, sweep=4, fold=-4)))  # hoisted
    c.key(f - 14, ease='smooth', **pose(b, hips=(0.0, 0.06, 0.06), hips_rot=(-2, 0, 0), **wings(lift=8)))
    c.key(f, ease='smooth', **rest)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 6)
    return c


def stoop(sk, mod):
    m = GAME['moves']['whisperer_stoop']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = base(sk, mod)
    c = Clip('whisperer_stoop', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    gathered = {k: v for g in PAIRS for s in 'LR' for k, v in limb(g, s, thigh=(-20, -4, -2), shank=(-16, 0, -22), claw=(-20, 0, -2), nip=(0, 0, -24)).items()}  # (drawn in, each side's clear of the other's)
    high = pose(b, hips=(0.0, 0.95, -0.2), hips_rot=(-14, 0, 0), head=(10, 0, 0), **tail((-20, 0, 0), (-22, 0, 0), (-20, 0, 0), (-14, 0, 0)), **gathered)
    c.key(h0 - 14, ease='smooth', **high)  # carried up on three hard beats, its limbs gathered
    c.key(h0 - 6, ease='smooth', **pose(b, {**high, 'hips': (0.0, 1.0, -0.24), 'hips_rot': (10, 0, 0), 'head': (-10, 0, 0)}, wings(lift=40, sweep=-10, fold=30)))  # it hangs, the wings half shut over it
    thrust = {**limb('A', 'L', thigh=(-50, -30, -10), shank=(-20, 0, 10), claw=(-30, 0, 4), nip=(0, 0, -40)),
              **limb('A', 'R', thigh=(-50, -30, -10), shank=(-20, 0, 10), claw=(-30, 0, 4), nip=(0, 0, -40))}
    fall = pose(b, hips=(0.0, -0.08, 0.3), hips_rot=(38, 0, 0), head=(-26, 0, 0), **tail((16, 0, 0), (18, 0, 0), (14, 0, 0), (8, 0, 0)),
                **wings(lift=44, sweep=-24, fold=46), **thrust)
    c.key(h0, ease='in', **pose(b, {**fall, 'hips': (0.0, 0.5, 0.1)}))  # it falls forward, nippers first
    c.key(h1 - 2, ease='linear', **fall)
    c.key(h1 + 6, ease='out', **pose(b, hips=(0.0, -0.16, 0.2), hips_rot=(14, 0, 0), head=(-10, 0, 0), **wings(lift=-26, sweep=6, fold=-8),
                                     **limb('A', 'L', thigh=(-30, -20, 0), shank=(-10, 0, 0), claw=(-10, 0, 0), nip=(0, 0, -6)),
                                     **limb('A', 'R', thigh=(-30, -20, 0), shank=(-10, 0, 0), claw=(-10, 0, 0), nip=(0, 0, -6))))  # the wings thrown open, catching it over the floor
    c.key(f - 16, ease='smooth', **pose(b, hips=(0.0, 0.06, 0.06), hips_rot=(-4, 0, 0), **wings(lift=14)))
    c.key(f, ease='smooth', **rest)

    def climb(fr, ch):
        if 2 < fr < h0 - 8:
            k = min(1.0, (fr - 2) / 5.0) * min(1.0, (h0 - 8 - fr) / 6.0)
            beat(ch, tau * (fr - 2) / 12.0 + 0.5 * pi, depth=1.5 * k, give=0.5 * k)
    c.layer(climb)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 8)
    return c


def buzz(sk, mod):
    m = GAME['moves']['whisperer_buzz']
    f = m['frames']
    s0, s1 = m['sanity']['window']
    b = base(sk, mod)
    c = Clip('whisperer_buzz', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    spread = {k: v for g in PAIRS for s in 'LR' for k, v in limb(g, s, thigh=(-8, 0, 20), shank=(-6, 0, 6), claw=(-8, 0, 4), nip=(0, 0, -26)).items()}
    raised = pose(b, hips=(0.0, 0.14, -0.08), hips_rot=(-14, 0, 0), head=(-4, 0, 0), **tail((-14, 0, 0), (-14, 0, 0), (-12, 0, 0), (-10, 0, 0)),
                  **wings(lift=26, sweep=10, fold=-12), **spread)
    c.key(s0 - 12, ease='smooth', **raised)  # it rears, its wings spread wide and its limbs open: its tell
    c.key(s0, ease='out', **pose(b, {**raised, 'head': (8, 0, 0)}))  # the ellipsoid thrust at its prey
    c.key((s0 + s1) // 2, ease='smooth', **pose(b, {**raised, 'head': (6, 8, 0)}))
    c.key(s1, ease='smooth', **pose(b, {**raised, 'head': (6, -8, 0)}))
    c.key(s1 + 14, ease='smooth', **pose(b, {**raised, 'hips': (0.0, 0.08, -0.04), 'hips_rot': (-8, 0, 0)}))
    c.key(f, ease='smooth', **rest)

    def drone(fr, ch):
        if s0 - 6 <= fr <= s1 + 6:
            k = sin(pi * (fr - s0 + 6) / (s1 - s0 + 12))
            ch.add('head', (1.5 * k * sin(fr * 2.1), 2.0 * k * sin(fr * 2.9), 2.0 * k * sin(fr * 2.5)))  # the ellipsoid trembling
            for s in 'LR':
                for n, r in (('F1', 3.1), ('F2', 2.7), ('F3', 3.5)):
                    ch.add(f'wing{n}{s}', (0.0, 0.0, 2.2 * k * sin(fr * r)))  # the webs held open, thrumming
            quiver(ch, fr / 20.0, 24.0 * k, seed=0.9, cycles=3)
    c.layer(drone)
    c.mark(cry=s0)
    return c


def summon(sk, mod):
    m = GAME['moves']['summon']
    f = m['frames']
    at = m['effect']['window'][0]
    b = base(sk, mod)
    c = Clip('summon', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    up = {**limb('A', 'L', thigh=(-50, 6, 46), shank=(-14, 0, 30), claw=(-24, 0, 20), nip=(0, 0, -40)),
          **limb('A', 'R', thigh=(-50, 6, 46), shank=(-14, 0, 30), claw=(-24, 0, 20), nip=(0, 0, -40))}
    called = pose(b, hips=(0.0, 0.16, -0.06), hips_rot=(-12, 0, 0), head=(-22, 0, 0), **tail((-10, 0, 0), (-12, 0, 0), (-10, 0, 0), (-8, 0, 0)),
                  **wings(lift=30, sweep=6, fold=-10), **up)
    c.key(at - 16, ease='smooth', **called)  # its ellipsoid and both great nippers lifted: calling
    for k in range(3):  # the nippers clacked, thrice
        c.key(at - 10 + 6 * k, ease='snap', nipAL=(0, 0, -2), nipAR=(0, 0, 2))
        c.key(at - 7 + 6 * k, ease='out', nipAL=(0, 0, -40), nipAR=(0, 0, 40))
    c.key(at + 12, ease='smooth', **called)
    c.key(f, ease='smooth', **rest)

    def call(fr, ch):
        if at - 18 <= fr <= at + 14:
            k = sin(pi * (fr - at + 18) / 32.0)
            quiver(ch, fr / 18.0, 18.0 * k, seed=2.1, cycles=2)
    c.layer(call)
    c.mark(cry=at - 10)
    return c
