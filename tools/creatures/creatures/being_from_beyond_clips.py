"""
The Being's clips (docs/CREATURE_MODELS.md §8; its sheet, docs/creature_models/being_from_beyond.md): a jelly afloat that is "never
still", that "flabbily quivered in harmony with the vibrations from the machine", that launches itself at what it devours. It has no
feet: nothing is planted and no clip carries a contact, so it lays no print and no step is heard. Its surface is keyed in its morphs
(`morph_quiver` through -1..1, `morph_gather`, `morph_spread`, `morph_sag`); its mass's bones carry its lumps; its threads hang, drift
and lash (being_from_beyond.py `solve`: lift, swing, trail). Made for the game's frame data (build/game.json).
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np

from keykit import Clip

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['being_from_beyond']
N = 6  # threads
LOBES = ('lobeF', 'lobeB', 'lobeL', 'lobeR', 'crown')


def smooth(lo, hi, x):
    t = min(1.0, max(0.0, (x - lo) / (hi - lo)))
    return t * t * (3 - 2 * t)


def bump(a, b, c, x):
    """0 before a, up to 1 at b, down to 0 at c."""
    return smooth(a, b, x) * (1 - smooth(b, c, x))


def alive(period, rate=1.0, size=1.0, ends=0):
    """What never stops: its lumps heave each in its own time, the skin quivers, the threads drift. `period` frames make a loop close;
    a one-shot of `ends` frames has it swell in and die away at its ends, so it leaves and comes back to the carried pose."""
    k = lambda cycles: tau * cycles / period  # (whole cycles over the clip, so a loop closes)
    whole = size

    def layer(f, ch):
        size = whole * (sin(pi * f / ends) ** 2 if ends else 1.0)
        q = round(4 * rate) or 1
        ch.add('morph_quiver', 0.55 * size * sin(k(q) * f) + 0.25 * size * sin(k(2 * q + 1) * f + 1.3))
        ch.add('morph_sag', 0.12 * size * (1 + sin(k(1) * f)))
        ch.add('core_at', (0.0, 0.03 * size * sin(k(1) * f + 0.6), 0.0))
        ch.add('core', (2.0 * size * sin(k(1) * f + 2.0), 3.0 * size * sin(k(1) * f), 2.5 * size * sin(k(2) * f + 0.4)))
        for j, lobe in enumerate(LOBES):  # each lump heaves late behind the one before: the jelly's slow wave round it
            ch.add(lobe + '_at', (0.012 * size * sin(k(2) * f + j * 1.3), 0.022 * size * sin(k(2) * f + j * 1.3 + 0.8), 0.012 * size * sin(k(2) * f + j * 1.3 + 1.7)))
        for i in range(N):
            ph = i * 1.07
            ch.add(f't{i}0', (7.0 * size * sin(k(1) * f + ph), 6.0 * size * sin(k(1) * f + ph + 1.1), 0.0))
            ch.add(f't{i}1', (6.0 * size * sin(k(2) * f + ph + 0.7), 0.0, 0.0))
            ch.add(f't{i}2', (8.0 * size * sin(k(2) * f + ph + 1.5), 0.0, 0.0))
    return layer


def threads(c, frame, ease='cr', lift=0.0, curl=0.0, trail=0.0, swing=0.0, only=None, out=None, stretch=None):
    """Keys every thread (or `only` those) at `frame`: the root's lift, the curl down its length, its trail behind, its swing aside;
    `out` (metres out, metres up) carries each root with a flank that spreads; `stretch` (metres) draws each of its first two lengths
    out further: it is semi-fluid, and a thread lashed out is drawn thinner and longer."""
    from being_from_beyond import THREADS, thread_points
    for i in range(N) if only is None else only:
        keys = {f't{i}0': (lift, swing, trail), f't{i}1': (curl, 0.0, trail * 0.6), f't{i}2': (curl * 1.3, 0.0, trail * 0.5)}
        if stretch is not None:
            p = thread_points(i)
            for k in (1, 2):
                way = (p[k] - p[k - 1]) / np.linalg.norm(p[k] - p[k - 1])
                keys[f't{i}{k}_at'] = tuple(float(v) for v in way * stretch)
        if out is not None:
            a = THREADS[i][0] * pi / 180
            keys[f't{i}0_at'] = (out[0] * sin(a), out[1], out[0] * cos(a))
        c.key(frame, ease, **keys)


def idle():
    c = Clip('idle', 180, loop=True)
    return c.layer(alive(180))


def gait(name, frames, stride, lean, trail, rate):
    c = Clip(name, frames, loop=True, stride=stride)
    c.key(0, core=(lean, 0.0, 0.0), core_at=(0.0, 0.04, 0.0))
    threads(c, 0, lift=-trail * 0.15, curl=4.0, trail=trail)
    c.key(0, morph_gather=-0.1 * rate, morph_spread=0.15 * rate)
    k = tau / frames

    def drift(f, ch):  # it floats: no step, a long slow heave through each cycle and the lumps rolled back by the way it goes
        ch.add('core_at', (0.0, 0.035 * sin(k * f), 0.0))
        ch.add('core', (2.5 * sin(k * f + 0.5), 0.0, 3.0 * sin(k * f)))
        ch.add('lobeF_at', (0.0, -0.02 * rate, -0.03 * rate))
        ch.add('lobeB_at', (0.0, 0.02 * rate, 0.04 * rate * (1 + 0.5 * sin(k * f))))
        for i in range(N):
            ch.add(f't{i}1', (0.0, 0.0, 6.0 * rate * sin(k * f + i)))
            ch.add(f't{i}2', (0.0, 0.0, 9.0 * rate * sin(k * f + i + 0.9)))
    return c.layer(drift).layer(alive(frames, rate, 0.7))


def turn():
    c = Clip('turn', 60, loop=True, stride=1.6)  # (radians a cycle)
    k = tau / 60

    def sway(f, ch):  # the mass comes round, its lumps and threads late behind it
        ch.add('core', (0.0, 7.0 * sin(k * f), -3.0 * sin(k * f + 0.6)))
        for i in range(N):
            ch.add(f't{i}0', (0.0, -8.0 * sin(k * f - 0.7), 0.0))
            ch.add(f't{i}1', (0.0, -6.0 * sin(k * f - 1.2), 0.0))
    return c.layer(sway).layer(alive(60, 1.0, 0.8))


def hurt(side):
    """A blow from `side`: the mass dented and thrown off it, its skin shuddering, its threads flicked; and back."""
    frames = 18
    away = {'front': (0.0, -1.0), 'back': (0.0, 1.0), 'left': (-1.0, 0.0), 'right': (1.0, 0.0)}[side]  # (its left is +x: struck from the left it goes right)
    c = Clip(f'hurt_{side}', frames)
    c.key(0, core_at=(0.0, 0.0, 0.0), core=(0.0, 0.0, 0.0), morph_sag=0.0, morph_quiver=0.0)
    c.key(4, 'out', core_at=(0.09 * away[0], -0.03, 0.09 * away[1]), core=(-9.0 * away[1], 0.0, 9.0 * away[0]), morph_sag=0.35, morph_quiver=1.0)
    c.key(9, core_at=(0.05 * away[0], 0.01, 0.05 * away[1]), morph_quiver=-0.8)
    c.key(13, morph_quiver=0.45, morph_sag=0.15)
    c.key(frames, 'smooth', core_at=(0.0, 0.0, 0.0), core=(0.0, 0.0, 0.0), morph_sag=0.0, morph_quiver=0.0)
    threads(c, 0)
    threads(c, 5, 'out', lift=10.0, curl=-6.0, trail=-14.0 * away[1], swing=12.0 * away[0])
    threads(c, frames, 'smooth')
    return c


def stagger():
    frames = GAME['moves']['stagger']['frames']
    c = Clip('stagger', frames)
    c.key(0, core_at=(0.0, 0.0, 0.0), core=(0.0, 0.0, 0.0), morph_sag=0.0, morph_quiver=0.0, morph_gather=0.0)
    c.key(6, 'out', core_at=(0.0, -0.10, -0.14), core=(14.0, 0.0, -5.0), morph_sag=0.7, morph_quiver=1.0)
    c.key(12, morph_quiver=-1.0, core_at=(0.0, -0.13, -0.16))
    c.key(18, morph_quiver=0.8, morph_sag=0.55)
    c.key(24, morph_quiver=-0.45, core=(4.0, 0.0, 2.0))
    c.key(frames, 'smooth', core_at=(0.0, 0.0, 0.0), core=(0.0, 0.0, 0.0), morph_sag=0.0, morph_quiver=0.0)
    threads(c, 0)
    threads(c, 7, 'out', lift=16.0, curl=-8.0, trail=-12.0)
    threads(c, 20, lift=-4.0, curl=6.0, trail=4.0)
    threads(c, frames, 'smooth')
    return c


def death():
    """It loses its hold on the air: it shudders, sags and sinks until its threads crumple on the ground under it."""
    frames = GAME['moves']['death']['frames']
    c = Clip('death', frames)
    c.key(0, core_at=(0.0, 0.0, 0.0), core=(0.0, 0.0, 0.0), morph_sag=0.0, morph_quiver=0.0, morph_spread=0.0)
    c.key(8, 'out', core_at=(0.0, 0.05, -0.05), core=(-8.0, 0.0, 4.0), morph_quiver=1.0, morph_sag=0.1)
    c.key(18, morph_quiver=-1.0, morph_sag=0.35)
    c.key(28, morph_quiver=0.8)
    c.key(38, morph_quiver=-0.5)
    c.key(52, 'in', core_at=(0.0, -0.24, 0.0), core=(3.0, 0.0, -2.0), morph_sag=0.6, morph_quiver=0.25, morph_spread=0.1)
    c.key(60, morph_quiver=-0.15, core_at=(0.0, -0.25, 0.0))
    c.key(frames, 'smooth', morph_quiver=0.0, core_at=(0.0, -0.26, 0.0), core=(3.0, 0.0, -2.0), morph_sag=0.65, morph_spread=0.1)
    threads(c, 0)
    threads(c, 10, 'out', lift=12.0, curl=-10.0)
    threads(c, 40, lift=24.0, curl=4.0)
    threads(c, 54, 'in', lift=28.0, curl=16.0)
    threads(c, frames, 'smooth', lift=30.0, curl=18.0)
    return c


def devour():
    """It gathers itself, heaped and drawn in, then launches itself and its fore part opens over its prey; it settles, shuddering."""
    move = GAME['moves']['being_devour']
    frames, (h0, h1) = move['frames'], move['hit']['window']
    c = Clip('being_devour', frames)
    c.key(0, core_at=(0.0, 0.0, 0.0), core=(0.0, 0.0, 0.0), lobeF_at=(0.0, 0.0, 0.0), morph_gather=0.0, morph_spread=0.0, morph_quiver=0.0)
    c.key(26, 'smooth', core_at=(0.0, 0.10, -0.16), core=(-10.0, 0.0, 0.0), lobeF_at=(0.0, 0.03, -0.06), morph_gather=1.0, morph_quiver=0.3)
    c.key(30, core_at=(0.0, 0.11, -0.18), morph_quiver=-0.5)
    c.key(h0, 'snap', core_at=(0.0, -0.06, 0.26), core=(12.0, 0.0, 0.0), lobeF_at=(0.0, -0.05, 0.26), morph_gather=0.0, morph_spread=1.0, morph_quiver=0.0)
    c.key(h1, core_at=(0.0, -0.08, 0.30), lobeF_at=(0.0, -0.08, 0.30), morph_spread=1.0)
    c.key(56, morph_quiver=1.0, morph_spread=0.6)
    c.key(64, morph_quiver=-0.8)
    c.key(72, morph_quiver=0.5)
    c.key(frames, 'smooth', core_at=(0.0, 0.0, 0.0), core=(0.0, 0.0, 0.0), lobeF_at=(0.0, 0.0, 0.0), morph_gather=0.0, morph_spread=0.0, morph_quiver=0.0)
    threads(c, 0)
    threads(c, 26, lift=-6.0, curl=6.0, trail=6.0)
    threads(c, h0, 'snap', lift=4.0, curl=-4.0, trail=30.0)
    threads(c, h1, lift=6.0, curl=-6.0, trail=34.0)
    threads(c, 64, lift=2.0, curl=4.0, trail=8.0)
    threads(c, frames, 'smooth')
    c.mark(hit0=h0, hit1=h1)
    return c.layer(alive(frames * 2, 1.0, 0.4, frames))


def quiver():
    """Its threads quiver out all round it at once, stiff and shaking, and fall again."""
    move = GAME['moves']['being_quiver']
    frames, (h0, h1) = move['frames'], move['hit']['window']
    c = Clip('being_quiver', frames)
    c.key(0, core_at=(0.0, 0.0, 0.0), morph_sag=0.0, morph_gather=0.0)
    c.key(30, 'smooth', core_at=(0.0, -0.06, 0.0), morph_gather=0.45)
    c.key(h0, 'snap', core_at=(0.0, 0.02, 0.0), morph_gather=0.0, morph_sag=0.25)
    c.key(h1, core_at=(0.0, 0.0, 0.0), morph_sag=0.25)
    c.key(frames, 'smooth', core_at=(0.0, 0.0, 0.0), morph_sag=0.0)
    threads(c, 0, stretch=0.0)
    threads(c, 30, 'smooth', lift=-8.0, curl=10.0, stretch=0.0)
    threads(c, h0 - 2, 'snap', lift=32.0, curl=24.0, stretch=0.12)
    threads(c, h1, lift=28.0, curl=20.0, stretch=0.11)
    threads(c, h1 + 12, lift=14.0, curl=10.0, stretch=0.03)
    threads(c, frames, 'smooth', stretch=0.0)

    def shake(f, ch):  # the threads shake as the jelly quivers, hardest while they are out
        out = bump(h0 - 6, h0, h1 + 6, f)
        build = smooth(10, h0, f) * (1 - smooth(h1, frames, f))
        ch.add('morph_quiver', build * sin(tau * f / 6.0))
        for i in range(N):
            ch.add(f't{i}1', (6.0 * out * sin(tau * f / 5.0 + i), 0.0, 0.0))
            ch.add(f't{i}2', (9.0 * out * sin(tau * f / 5.0 + i + 1.4), 0.0, 0.0))
    c.mark(hit0=h0, hit1=h1)
    return c.layer(shake).layer(alive(frames * 2, 1.0, 0.4, frames))


def clips(sk, mod):
    return [idle(), gait('walk', 90, 1.3, 5.0, 16.0, 1.0), gait('run', 60, 2.6, 11.0, 34.0, 1.6), turn(),
            *[hurt(s) for s in ('front', 'back', 'left', 'right')], stagger(), death(), devour(), quiver()]
