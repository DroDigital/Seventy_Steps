"""
The night-gaunt's carried clips (docs/CREATURE_MODELS.md §8; docs/creature_models/night_gaunt.md). It never stands: the game holds it
2.5 m up wherever it is, and plays its `fly` loop in place of standing, going and running (render/models/modelPlayer.ts). It hangs in
the air on slow wing-beats that make no sound ("bat-wings whose beating made no sound"), the body lifted a little by each downstroke and
settling on the up, the legs let down and swinging late behind the beat, the paws closing and opening on their own ("their paws kneaded
one detestably"), the blank head turning slowly as if it looked, and the tail lashing on its own rhythm, never in time with the wings
("barbed tails that lashed needlessly and disquietingly"). Its idle, going and running are the same hover, leaning into the way it goes;
its turn is a bank of the wings. Its blows are night_gaunt_blows.py, its stagger and fall night_gaunt_fall.py; the helpers
night_gaunt_kit.py. Every pose and timing invented, fitting: the sheet.
"""

from __future__ import annotations

from math import pi, sin, tau

import numpy as np

from keykit import Clip
from motion import wander

from night_gaunt_kit import SIDES, add, beat, knead, lash, wings


def _hover(name, n, beats, lean=0.0, trail=0.0, stride=0.0, size=1.0, look=1.0, seed=0.0):
    """A loop of `n` frames hanging on `beats` wing-beats: the body leant `lean` degrees into the way it goes, its legs trailed `trail`
    metres behind; `size` the beat's depth; `look` how far the blank head wanders."""
    def make(sk, mod):
        b = mod.base(sk)
        c = Clip(name, n, loop=True, stride=stride, base=b)

        def life(f, ch):
            u = f / n
            a = tau * beats * u
            w, lift = beat(u, beats, rise=22.0 * size, fall=30.0 * size)
            add(ch, w)
            breath = wander(u, beats, seed=seed + 0.4)
            ch.add('hips', (0.012 * wander(u, 1, seed=seed + 2.1), lift, -0.02 * lean / 20.0))
            ch.add('hips_rot', (lean + 2.0 * sin(a - 2.2), 2.0 * wander(u, 1, seed=seed + 1.3), 2.5 * wander(u, 2, seed=seed + 0.2)))
            ch.add('spine', (1.5 * sin(a - 2.6) + 0.8 * breath, 0.0, 0.0))
            ch.add('chest', (2.0 * sin(a - 2.9), 1.2 * wander(u, 1, seed=seed + 3.0), 0.0))
            ch.add('neck', (-0.6 * lean - 1.5 * sin(a - 3.2), 6.0 * look * wander(u, 1, seed=seed + 0.9), 0.0))
            ch.add('head', (-0.3 * lean - 1.5 * sin(a - 3.5) + 3.0 * look * wander(u, 1, seed=seed + 4.4), 10.0 * look * wander(u, 1, seed=seed + 2.7),
                            3.0 * look * wander(u, 2, seed=seed + 5.1)))
            for s, m in (('L', 1.0), ('R', -1.0)):  # the legs let down, swinging late behind each beat, the toes pointed
                swing = sin(a - 2.4 + (0.5 if s == 'R' else 0.0))
                ch.add('foot' + s, (0.0, 0.02 * swing, -trail - 0.04 * swing))
                ch.add(f'foot{s}_rot', (8.0 * sin(a - 2.9) + 10.0 * trail, 0.0, 0.0))
                ch.add('hand' + s, (0.0, 0.015 * sin(a - 2.0), 0.02 * sin(a - 2.0) - 0.5 * trail * 0.3))  # the arms carried a little late too
                ch.add(f'hand{s}_rot', (6.0 * sin(a - 2.3) + 3.0 * wander(u, 2, seed=seed + (0.0 if s == 'L' else 1.1)), 0.0, m * 4.0 * wander(u, 1, seed=seed + 0.6)))
            add(ch, knead(u, 3, seed=seed))
            add(ch, lash(u, 2, seed=seed))
        c.layer(life)
        if stride:  # (never seen in play, aloft the game plays `fly`: each toe marked at the bottom of its swing, as a gait is stepped)
            for s, off in (('L', 0.0), ('R', 0.5)):
                at = ((2.4 - pi / 2 - off) % tau) / tau / beats
                c.mark(**{'toe' + s: [round(n * (at + k / beats)) % n for k in range(beats)]})
        return c
    return make


fly = _hover('fly', 72, 2, lean=6.0, seed=0.3)
idle = _hover('idle', 96, 2, lean=0.0, size=0.85, look=1.4, seed=1.7)
walk = _hover('walk', 64, 2, lean=14.0, trail=0.08, stride=1.6, size=1.05, look=0.5, seed=2.9)
run = _hover('run', 44, 2, lean=24.0, trail=0.16, stride=3.7, size=1.25, look=0.3, seed=4.1)


def turn(sk, mod):
    """A turn on the spot to its left as a bank: the right wing beats harder and higher, the left drops and spills its air, the body
    rolls into the turn and the blank head leads it; a loop the game runs backward for a turn to the right."""
    n = 60
    b = mod.base(sk)
    c = Clip('turn', n, loop=True, stride=0.7, base=b)

    def life(f, ch):
        u = f / n
        a = tau * 2 * u
        down = sin(a)
        add(ch, wings(flap=-6.0 - 22.0 * down, sweep=4.0 - 6.0 * sin(a - 0.7), bend=12.0 - 8.0 * down, fold=18.0 - 14.0 * down,
                      right=(-2.0 - 34.0 * down, -6.0 * sin(a - 0.7), 8.0 - 10.0 * down, 10.0 - 22.0 * down, 6.0 * sin(a + 0.9))))
        ch.add('hips', (0.0, 0.035 * sin(a - 1.3), 0.0))
        ch.add('hips_rot', (4.0, 10.0 + 2.0 * sin(a - 2.0), -12.0 + 2.0 * sin(a - 1.6)))
        ch.add('chest', (0.0, 6.0, -3.0))
        ch.add('neck', (0.0, 10.0, 0.0))
        ch.add('head', (2.0, 12.0 + 2.0 * wander(u, 1, seed=0.8), 4.0))
        for s in SIDES:
            ch.add('foot' + s, (0.04, 0.0, -0.04 + 0.03 * sin(a - 2.4)))
            ch.add(f'foot{s}_rot', (8.0 * sin(a - 2.9), 0.0, 0.0))
        add(ch, knead(u, 3, seed=0.9))
        add(ch, lash(u, 2, size=1.2, seed=2.2))
    c.layer(life)
    return c


def _flinch(name, frames, peak, push, turn_, wing):
    """A wound's flinch in the air: knocked from one side by frame `peak`, the wings thrown, the tail curling, and back."""
    def make(sk, mod):
        b = mod.base(sk)
        c = Clip(name, frames, base=b)
        nil = dict(hips=(0.0, 0.0, 0.0), hips_rot=(0.0, 0.0, 0.0), chest=(0.0, 0.0, 0.0), neck=(0.0, 0.0, 0.0), head=(0.0, 0.0, 0.0), **wings())
        hit = dict(hips=push, hips_rot=turn_, chest=tuple(0.6 * v for v in turn_), neck=tuple(-0.5 * v for v in turn_),
                   head=tuple(1.2 * v for v in turn_), **wing)
        back = {k: tuple(-0.2 * v for v in np.ravel(val)) for k, val in hit.items()}
        c.key(0, **nil)
        c.key(peak, ease='out', **hit)
        c.key(int(peak + (frames - peak) * 0.45), ease='smooth', **back)
        c.key(frames, ease='smooth', **nil)

        def life(f, ch):
            k = sin(np.pi * f / frames)  # the paws snatched closed and the tail curled at the blow, let go after
            for s in SIDES:
                ch.add('curl' + s, (30.0 * k,))
            for j in range(6):
                ch.add(f'tail{j + 1}', (-8.0 * k, 0.0, 0.0))
        c.layer(life)
        return c
    return make


hurt_front = _flinch('hurt_front', 20, 4, (0.0, 0.03, -0.1), (-10.0, 0.0, 0.0), wings(flap=18.0, sweep=-6.0, fold=-10.0))
hurt_back = _flinch('hurt_back', 20, 4, (0.0, 0.02, 0.08), (10.0, 0.0, 0.0), wings(flap=-14.0, sweep=10.0, fold=10.0))
hurt_left = _flinch('hurt_left', 20, 4, (-0.08, 0.02, 0.0), (0.0, -8.0, -10.0), wings(flap=6.0, right=(-16.0, 0.0, 0.0, 6.0, 0.0)))
hurt_right = _flinch('hurt_right', 20, 4, (0.08, 0.02, 0.0), (0.0, 8.0, 10.0), wings(flap=-16.0, fold=6.0, right=(6.0, 0.0, 0.0, 0.0, 0.0)))


def clips(sk, mod):
    import night_gaunt_blows as blows
    import night_gaunt_fall as fall
    carried_ = [make(sk, mod) for make in (idle, walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right, fly)]
    return carried_ + [make(sk, mod) for make in (fall.stagger, fall.death, *blows.blows())]
