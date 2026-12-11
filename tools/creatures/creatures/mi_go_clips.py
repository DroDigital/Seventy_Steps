"""
The Mi-Go's carried clips (docs/CREATURE_MODELS.md §8; docs/creature_models/mi_go.md). At rest it stands on its six legs, never quite
still: the short feelers about the ellipsoid twitch each to itself, the ellipsoid turns slowly as if it heard ("They have other, subtler
senses"), the great wings shiver and settle, a claw shifts. It walks clumsily on all its legs ("they are clumsy in getting about"), three
claws down while three swing, the under-body rocking over them, its footfalls a loose clattering; it runs in a lurching scuttle, the
wings half open and flapping for its balance ("their wings are not much use for short flights on earth"). In Yuggoth it flies: the wings
beat wide and clumsy, the legs drawn up under it ("clumsy, powerful wings"). Its blows are mi_go_blows.py, its stagger and fall
mi_go_fall.py; the shared helpers mi_go_kit.py.
"""

from __future__ import annotations

from math import pi, sin, tau

import numpy as np

from keykit import Clip
from motion import wander

from mi_go_kit import SIDES, base, contact, quiver, reachable, step, wings, zero

TRIPOD = {'NL': 0.0, 'MR': 0.0, 'HL': 0.0, 'NR': 0.5, 'ML': 0.5, 'HR': 0.5}  # three claws down while the other three swing
LIFT = {'N': 0.07, 'M': 0.09, 'H': 0.08}


def idle(sk, mod):
    n = 240
    b = base(sk, mod)
    c = Clip('idle', n, loop=True, base=b)
    rest = dict(zero('head', 'abdomen'), **wings())
    c.key(0, **rest)
    c.key(50, ease='smooth', **dict(rest, head=(4, 10, 3)))  # the ellipsoid turned toward something it senses on its left
    c.key(95, ease='smooth', **dict(rest, head=(2, 12, 2), **wings(spread=4, fold=6)))
    c.key(140, ease='smooth', **dict(rest, head=(-3, -4, -2), abdomen=(4, 0, 0), **wings(spread=-3, sweep=4)))  # the wings settle back
    c.key(190, ease='smooth', **dict(rest, head=(2, -7, -2), **wings(spread=5, fold=10)))
    c.key(n, ease='smooth', **rest)

    def life(f, ch):
        u = f / n
        breath = sin(tau * 4 * u)
        ch.add('hips', (0.0, 0.006 * breath, 0.0))
        ch.add('hips_rot', (0.8 * breath, 0.0, 0.6 * wander(u, 3, seed=0.4)))
        ch.add('abdomen', (2.0 * sin(tau * 3 * u + 0.5), 1.5 * wander(u, 4, seed=1.1), 0.0))
        shiver = 1.2 * wander(u, 9, seed=0.2)  # the webs never quite still
        for k, v in wings(spread=shiver, fold=2.0 * wander(u, 6, seed=2.4)).items():
            ch.add(k, v)
        quiver(ch, u, 10.0, seed=0.3, cycles=5)
    c.layer(life)
    c.layer(reachable(mod, sk))
    for side in SIDES:
        c.plant(contact(side), 0, n)
    return c


def gait(name, frames, stride, duty, lifts, life):
    """Six claws through a cycle, three by three (TRIPOD): `lifts` how high each pair's claws swing."""
    def make(sk, mod):
        b = base(sk, mod)
        c = Clip(name, frames, loop=True, stride=stride, base=b)
        half = stride * duty / 2

        def limbs(f, ch):
            u = f / frames
            for side in SIDES:
                dz, dy, s = step(u - TRIPOD[side], duty, half, lifts * LIFT[side[0]])
                wide = {'N': 0.0, 'M': 0.08, 'H': 0.14}[side[0]] * sin(pi * s) * (1.0 if side[1] == 'L' else -1.0)
                # (the middle and hind claws swing out past each other)
                ch['foot' + side] = np.asarray(b['foot' + side], float) + [wide, dy, dz]
                ch['foot' + side + '_rot'] = (-18.0 * sin(pi * s), 0.0, 0.0)  # the claw's point lifted clear as it swings
            life(u, ch)
        c.layer(limbs)
        c.layer(reachable(mod, sk))
        marks = {}
        for side in SIDES:
            start = TRIPOD[side] * frames
            a, e = int(np.ceil(start)) + 1, int(np.floor(start + duty * frames)) - 1
            if e > a:
                c.plant(contact(side), a, e)
            marks[contact(side)] = int(round(start)) % frames
        c.mark(**marks)
        return c
    return make


def _walk_life(u, ch):
    a = tau * u
    ch.add('hips', (0.015 * sin(a), -0.02 + 0.01 * sin(2 * a + 0.6), 0.0))  # the under-body rocking over each three
    ch.add('hips_rot', (1.5 * sin(2 * a), 3.0 * sin(a), 4.0 * sin(a + 0.4)))
    ch.add('head', (2.0 + 1.5 * sin(2 * a + 0.9), -2.0 * sin(a + 0.5), -3.0 * sin(a + 0.8)))  # the ellipsoid late behind it
    ch.add('abdomen', (2.0 * sin(2 * a + 1.2), -4.0 * sin(a + 0.9), 0.0))
    for k, v in wings(spread=3.0 * sin(2 * a + 1.0), sweep=4.0, fold=12.0 + 3.0 * sin(2 * a + 1.4)).items():  # held half drawn in, jolted
        ch.add(k, v)
    quiver(ch, u, 6.0, seed=1.1, cycles=2)


def _run_life(u, ch):
    a = tau * u
    ch.add('hips', (0.02 * sin(a), -0.03 + 0.035 * sin(2 * a + 1.2), 0.03))  # a lurching scuttle, thrown up by each three
    ch.add('hips_rot', (5.0 + 2.5 * sin(2 * a), 5.0 * sin(a), 6.0 * sin(a + 0.5)))
    ch.add('head', (4.0 + 3.0 * sin(2 * a + 1.6), -3.0 * sin(a + 0.7), -4.0 * sin(a + 1.0)))
    ch.add('abdomen', (-4.0 + 3.0 * sin(2 * a + 1.8), -5.0 * sin(a + 1.1), 0.0))
    for k, v in wings(spread=22.0 + 16.0 * sin(2 * a), sweep=8.0, fold=-4.0, pitch=4.0 * sin(2 * a + 0.5)).items():  # flapped for balance
        ch.add(k, v)
    quiver(ch, u, 5.0, seed=2.0, cycles=2)


walk = gait('walk', 48, 0.7, 0.6, 1.0, _walk_life)
run = gait('run', 26, 1.3, 0.46, 1.6, _run_life)


def turn(sk, mod):
    """A clattering shuffle round on the spot, to its left, three claws by three: a cycle turns it 0.7 rad; the game runs it backward
    for a turn to the right."""
    frames, stride, duty = 40, 0.7, 0.6
    b = base(sk, mod)
    c = Clip('turn', frames, loop=True, stride=stride, base=b)
    half = stride * duty / 2

    def limbs(f, ch):
        u = f / frames
        for side in SIDES:
            ang, dy, s = step(u - TRIPOD[side], duty, half, LIFT[side[0]])
            p = np.asarray(b['foot' + side], float)
            ch['foot' + side] = np.array([p[0] * np.cos(ang) + p[2] * np.sin(ang), p[1] + dy, -p[0] * np.sin(ang) + p[2] * np.cos(ang)])
            ch['foot' + side + '_rot'] = (-14.0 * sin(pi * s), np.degrees(ang), 0.0)
        a = tau * u
        ch.add('hips', (0.0, -0.02, 0.0))
        ch.add('hips_rot', (0.0, 4.0, 3.0 * sin(2 * a)))
        ch.add('head', (2.0, 8.0, 0.0))  # its ellipsoid leads where it turns
        for k, v in wings(sweep=6.0, fold=12.0, right=(0.0, -6.0, 12.0, 0.0, 0.0)).items():  # the webs late behind the turn
            ch.add(k, v)
        quiver(ch, u, 6.0, seed=0.2, cycles=2)
    c.layer(limbs)
    c.layer(reachable(mod, sk))
    for side in SIDES:
        c.mark(**{contact(side): int(round(TRIPOD[side] * frames)) % frames})
    return c


def fly(sk, mod):
    """Its flight in Yuggoth (render/models/modelPlayer.ts plays it while the game holds it aloft): the great wings beat wide and
    clumsy, down and forward, then up and half drawn in; the legs hang drawn up under it, trailing; the ellipsoid steadies."""
    n = 36
    b = base(sk, mod)
    c = Clip('fly', n, loop=True, base=b)
    tuck = {}
    for side in SIDES:
        m = 1.0 if side[1] == 'L' else -1.0
        up = {'N': (-0.05, 0.12, 0.0), 'M': (-0.12, 0.12, -0.02), 'H': (-0.12, 0.06, -0.1)}[side[0]]  # (the hind knees kept under the webs' lowest ribs)
        tuck['foot' + side] = np.asarray(b['foot' + side], float) + [m * up[0], up[1], up[2]]
        tuck['foot' + side + '_rot'] = (-30.0, 0.0, 0.0)
    c.key(0, **tuck)
    c.key(n, **tuck)

    def beat(f, ch):
        u = f / n
        a = tau * u
        down = sin(a)  # 1 at the bottom of the stroke
        for k, v in wings(spread=24.0 + 26.0 * down, sweep=-4.0 + 10.0 * sin(a - 0.6), fold=10.0 - 10.0 * down, pitch=-2.0 + 5.0 * sin(a + 0.8)).items():
            ch.add(k, v)
        ch.add('hips', (0.0, 0.03 * sin(a + pi), 0.0))  # thrown up by each downstroke, sinking on the up
        ch.add('hips_rot', (8.0 + 3.0 * sin(a + 1.0), 0.0, 2.0 * wander(u, 2, seed=0.3)))  # leaning into its flight
        ch.add('head', (-4.0 + 2.0 * sin(a + 2.0), 0.0, 0.0))
        ch.add('abdomen', (6.0 + 4.0 * sin(a + 1.6), 0.0, 0.0))
        for side in SIDES:
            ch.add('foot' + side, (0.0, 0.02 * sin(a + 1.5 + (0.6 if side[0] == 'H' else 0.0)), 0.0))
        quiver(ch, u, 4.0, seed=2.6, cycles=2)
    c.layer(beat)
    return c.layer(reachable(mod, sk))


def _flinch(name, frames, peak, **at_peak):
    """A wound's flinch from one side: out of the carried pose to `at_peak` by frame `peak` and back, the claws where they stand."""
    def make(sk, mod):
        c = Clip(name, frames, base=base(sk, mod))
        nil = {k: tuple(0.0 for _ in v) for k, v in at_peak.items()}
        c.key(0, **nil)
        c.key(peak, ease='out', **at_peak)
        c.key(int(peak + (frames - peak) * 0.45), ease='smooth', **{k: tuple(-0.2 * x for x in v) for k, v in at_peak.items()})
        c.key(frames, ease='smooth', **nil)
        for side in SIDES:
            c.plant(contact(side), 0, frames)
        return c.layer(reachable(mod, sk))
    return make


hurt_front = _flinch('hurt_front', 20, 4, hips=(0.0, -0.01, -0.05), hips_rot=(-6, 0, 0), head=(-12, 0, 0), abdomen=(8, 0, 0),
                     **wings(spread=-8, sweep=-6, fold=-10))
hurt_back = _flinch('hurt_back', 20, 4, hips=(0.0, -0.01, 0.04), hips_rot=(5, 0, 0), head=(10, 0, 0), abdomen=(-10, 0, 0),
                    **wings(spread=12, sweep=10, fold=8))
hurt_left = _flinch('hurt_left', 20, 4, hips=(-0.03, -0.01, 0.0), hips_rot=(0, -5, -6), head=(-4, -12, -8), abdomen=(0, 8, 0),
                    **wings(spread=-6, fold=-6, right=(14, 6, 10, 0, 0)))
hurt_right = _flinch('hurt_right', 20, 4, hips=(0.03, -0.01, 0.0), hips_rot=(0, 5, 6), head=(-4, 12, 8), abdomen=(0, -8, 0),
                     **wings(spread=14, sweep=6, fold=10, right=(-6, 0, -6, 0, 0)))


def clips(sk, mod):
    import mi_go_blows as blows
    import mi_go_fall as fall
    carried_ = [make(sk, mod) for make in (idle, walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right)]
    return carried_ + [make(sk, mod) for make in (fall.stagger, fall.death, fly, *blows.blows())]
