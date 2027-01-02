"""
The Being's clips (docs/CREATURE_MODELS.md §8; its sheet, docs/creature_models/being_from_beyond.md): a jelly afloat that is "never
still", that "flabbily quivered in harmony with the vibrations from the machine", that launches itself at what it devours. It has no
feet: nothing is planted and no clip carries a contact, so it lays no print and no step is heard. Its surface is keyed in its morphs
(`morph_quiver` through -1..1, `morph_gather`, `morph_spread`, `morph_sag`); its mass's bones carry its lumps (it has no threads, which
its tale never gave it: 2026-12-04). Made for the game's frame data (build/game.json).
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np

from keykit import Clip

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['being_from_beyond']
LOBES = ('lobeF', 'lobeB', 'lobeL', 'lobeR', 'crown')


def smooth(lo, hi, x):
    t = min(1.0, max(0.0, (x - lo) / (hi - lo)))
    return t * t * (3 - 2 * t)


def bump(a, b, c, x):
    """0 before a, up to 1 at b, down to 0 at c."""
    return smooth(a, b, x) * (1 - smooth(b, c, x))


def alive(period, rate=1.0, size=1.0, ends=0):
    """What never stops: its lumps heave each in its own time, the skin quivers. `period` frames make a loop close;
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
    return layer


def idle():
    c = Clip('idle', 180, loop=True)
    return c.layer(alive(180))


def gait(name, frames, stride, lean, trail, rate):
    c = Clip(name, frames, loop=True, stride=stride)
    c.key(0, core=(lean, 0.0, 0.0), core_at=(0.0, 0.04, 0.0))
    c.key(0, morph_gather=-0.1 * rate, morph_spread=0.15 * rate)
    k = tau / frames

    def drift(f, ch):  # it floats: no step, a long slow heave through each cycle and the lumps rolled back by the way it goes
        ch.add('core_at', (0.0, 0.035 * sin(k * f), 0.0))
        ch.add('core', (2.5 * sin(k * f + 0.5), 0.0, 3.0 * sin(k * f)))
        ch.add('lobeF_at', (0.0, -0.02 * rate, -0.03 * rate))
        ch.add('lobeB_at', (0.0, 0.02 * rate, 0.04 * rate * (1 + 0.5 * sin(k * f))))
    return c.layer(drift).layer(alive(frames, rate, 0.7))


def turn():
    c = Clip('turn', 60, loop=True, stride=1.6)  # (radians a cycle)
    k = tau / 60

    def sway(f, ch):  # the mass comes round, its lumps late behind it
        ch.add('core', (0.0, 7.0 * sin(k * f), -3.0 * sin(k * f + 0.6)))
        for j, lobe in enumerate(LOBES):
            ch.add(lobe + '_at', (0.02 * sin(k * f - 0.7 - 0.3 * j), 0.0, -0.02 * sin(k * f - 1.2 - 0.3 * j)))
    return c.layer(sway).layer(alive(60, 1.0, 0.8))


def hurt(side):
    """A blow from `side`: the mass dented and thrown off it, its skin shuddering; and back."""
    frames = 18
    away = {'front': (0.0, -1.0), 'back': (0.0, 1.0), 'left': (-1.0, 0.0), 'right': (1.0, 0.0)}[side]  # (its left is +x: struck from the left it goes right)
    c = Clip(f'hurt_{side}', frames)
    c.key(0, core_at=(0.0, 0.0, 0.0), core=(0.0, 0.0, 0.0), morph_sag=0.0, morph_quiver=0.0)
    c.key(4, 'out', core_at=(0.09 * away[0], -0.03, 0.09 * away[1]), core=(-9.0 * away[1], 0.0, 9.0 * away[0]), morph_sag=0.35, morph_quiver=1.0)
    c.key(9, core_at=(0.05 * away[0], 0.01, 0.05 * away[1]), morph_quiver=-0.8)
    c.key(13, morph_quiver=0.45, morph_sag=0.15)
    c.key(frames, 'smooth', core_at=(0.0, 0.0, 0.0), core=(0.0, 0.0, 0.0), morph_sag=0.0, morph_quiver=0.0)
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
    return c


def death():
    """It loses its hold on the air: it shudders, sags and sinks toward the ground under it."""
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
    c.mark(hit0=h0, hit1=h1)
    return c.layer(alive(frames * 2, 1.0, 0.4, frames))


def quiver():
    """Its whole mass quivers out all round it at once ("flabbily quivered"): it draws in, then its lumps are flung out on every side,
    shaking, and fall back (2026-12-04: it was its threads, which the tale never gives it)."""
    move = GAME['moves']['being_quiver']
    frames, (h0, h1) = move['frames'], move['hit']['window']
    out = {'lobeF': (0.0, -0.02, 0.14), 'lobeB': (0.0, -0.02, -0.14), 'lobeL': (0.14, -0.02, 0.0), 'lobeR': (-0.14, -0.02, 0.0), 'crown': (0.0, 0.06, 0.0)}
    rest = {f'{b}_at': (0.0, 0.0, 0.0) for b in out}
    c = Clip('being_quiver', frames)
    c.key(0, core_at=(0.0, 0.0, 0.0), morph_sag=0.0, morph_gather=0.0, **rest)
    c.key(30, 'smooth', core_at=(0.0, -0.06, 0.0), morph_gather=0.45, **{f'{b}_at': tuple(-0.3 * v for v in d) for b, d in out.items()})
    c.key(h0 - 2, 'snap', core_at=(0.0, 0.02, 0.0), morph_gather=0.0, morph_sag=0.25, **{f'{b}_at': d for b, d in out.items()})
    c.key(h1, core_at=(0.0, 0.0, 0.0), morph_sag=0.25, **{f'{b}_at': tuple(0.9 * v for v in d) for b, d in out.items()})
    c.key(h1 + 12, morph_sag=0.15, **{f'{b}_at': tuple(0.3 * v for v in d) for b, d in out.items()})
    c.key(frames, 'smooth', core_at=(0.0, 0.0, 0.0), morph_sag=0.0, **rest)

    def shake(f, ch):  # the jelly shakes, hardest while it is flung out
        build = smooth(10, h0, f) * (1 - smooth(h1, frames, f))
        hard = bump(h0 - 6, h0, h1 + 6, f)
        ch.add('morph_quiver', build * sin(tau * f / 6.0))
        for j, lobe in enumerate(out):
            ch.add(lobe + '_at', (0.0, 0.025 * hard * sin(tau * f / 5.0 + 1.3 * j), 0.0))
    c.mark(hit0=h0, hit1=h1)
    return c.layer(shake).layer(alive(frames * 2, 1.0, 0.4, frames))


def drift():
    """It goes through him (2027-01-02; "occasionally walking or drifting through my supposedly solid body"): it draws off and thins, leans
    into its way and comes on without haste, drawn out long with its lumps parted to either side of what it passes through and its hinder
    part late behind; past him it slows, the whole mass washes on forward over itself, back, and comes to rest shuddering."""
    move = GAME['moves']['being_drift']
    frames, (h0, h1) = move['frames'], move['hit']['window']
    at = lambda f, b, c, l, r, k: dict(lobeF_at=f, lobeB_at=b, crown_at=c, lobeL_at=l, lobeR_at=r, core=k)  # noqa: E731
    rest = at((0.0, 0.0, 0.0), (0.0, 0.0, 0.0), (0.0, 0.0, 0.0), (0.0, 0.0, 0.0), (0.0, 0.0, 0.0), (0.0, 0.0, 0.0))
    c = Clip('being_drift', frames)
    c.key(0, core_at=(0.0, 0.0, 0.0), morph_gather=0.0, morph_spread=0.0, morph_sag=0.0, **rest)
    c.key(24, 'smooth', core_at=(0.03, 0.09, -0.14), morph_gather=0.65, morph_sag=0.0,
          **at((0.0, 0.05, -0.05), (0.0, -0.03, -0.07), (0.02, 0.06, -0.05), (-0.03, 0.02, -0.02), (0.03, -0.01, -0.03), (-12.0, 5.0, 3.0)))  # drawn off, heaped back
    c.key(h0 - 7, 'smooth', core_at=(0.0, 0.07, -0.17), morph_gather=0.5,
          **at((0.0, 0.03, -0.02), (0.0, 0.02, -0.11), (0.0, 0.05, -0.09), (-0.02, 0.0, -0.05), (0.02, 0.02, -0.06), (-9.0, -4.0, -3.0)))  # and hangs there
    c.key(h0 + 2, 'smooth', core_at=(0.0, -0.01, 0.07), morph_gather=0.0, morph_spread=0.4,
          **at((0.0, 0.0, 0.15), (0.0, 0.03, -0.15), (0.0, 0.03, -0.10), (0.07, 0.0, -0.02), (-0.06, 0.02, -0.06), (11.0, 3.0, 0.0)))  # leaned into its way, drawn out long
    mid = (h0 + h1) // 2
    c.key(mid, 'smooth', core_at=(0.0, 0.03, 0.04), morph_spread=0.25, morph_sag=0.12,
          **at((0.0, 0.03, 0.12), (0.0, -0.02, -0.19), (0.03, 0.05, -0.15), (0.15, 0.02, 0.02), (-0.15, -0.01, -0.02), (7.0, -4.0, 4.0)))  # parted either side of him
    c.key(h1, 'smooth', core_at=(0.0, -0.02, 0.03), morph_spread=0.15, morph_sag=0.2,
          **at((0.0, -0.02, 0.05), (0.0, 0.03, -0.10), (-0.02, 0.03, -0.05), (0.06, -0.02, -0.07), (-0.07, 0.02, -0.09), (1.0, 4.0, -3.0)))  # closed again behind him
    c.key(h1 + 11, 'smooth', core_at=(0.0, -0.05, 0.10), morph_spread=0.3, morph_sag=0.35,
          **at((0.0, -0.03, 0.10), (0.0, 0.05, 0.07), (0.0, 0.0, 0.08), (0.02, 0.0, 0.05), (-0.01, 0.0, 0.07), (10.0, 0.0, 2.0)))  # its way stopped, the mass washes on over itself
    c.key(h1 + 22, 'smooth', core_at=(0.0, 0.02, -0.04), morph_spread=0.0, morph_sag=0.12,
          **at((0.0, 0.02, -0.03), (0.0, -0.01, -0.04), (0.0, 0.02, -0.03), (0.0, 0.01, -0.02), (0.0, 0.0, -0.03), (-4.0, 0.0, -1.0)))
    c.key(frames, 'smooth', core_at=(0.0, 0.0, 0.0), morph_gather=0.0, morph_spread=0.0, morph_sag=0.0, **rest)

    def ripple(f, ch):  # a slow wave run back along it from its fore edge as it goes, quickest where it stops
        build = smooth(16, h0, f) * (1 - smooth(h1 + 8, frames, f))
        ch.add('morph_quiver', build * (0.7 * sin(tau * f / 13.0) + 0.25 * sin(tau * f / 8.0 + 0.7)))
        for j, lobe in enumerate(('lobeF', 'lobeL', 'lobeR', 'crown', 'lobeB')):
            ch.add(lobe + '_at', (0.012 * build * sin(tau * f / 17.0 - 0.9 * j), 0.028 * build * sin(tau * f / 17.0 - 0.9 * j + 0.8), 0.0))
    c.mark(hit0=h0, hit1=h1)
    return c.layer(ripple).layer(alive(frames * 2, 1.0, 0.4, frames))


def clips(sk, mod):
    return [idle(), gait('walk', 90, 1.3, 5.0, 16.0, 1.0), gait('run', 60, 2.6, 11.0, 34.0, 1.6), turn(),
            *[hurt(s) for s in ('front', 'back', 'left', 'right')], stagger(), death(), devour(), quiver(), drift()]
