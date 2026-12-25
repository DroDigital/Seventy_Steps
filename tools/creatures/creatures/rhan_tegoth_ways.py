"""
The ways Rhan-Tegoth's blows are keyed by (rhan_tegoth_blows.py, rhan_tegoth_feast.py, rhan_tegoth_fed.py, rhan_tegoth_fall.py): a value led
from frame to frame; a claw led through the air from where it stands and set down again, its palm turned the way it goes; claws that step
under him while the game carries him forward; and how he sits back when a blow is spent, the head and the proboscis down where they can be
reached.
"""

from __future__ import annotations

import numpy as np

import rhan_tegoth_gait as gait
import rhan_tegoth_life as life
from keykit import Clip
from rhan_tegoth_life import MOVES, bump, held, smooth


def path(*keys, ease='smooth'):
    """A value led through `keys`, each (frame, value[, ease]): before the first and after the last it is held."""
    c = Clip('path', 1)
    for f, v, *own in keys:
        c.key(f, ease=own[0] if own else ease, v=np.atleast_1d(np.asarray(v, float)))
    return lambda f: c.at(f)['v']


def strike(name, stage=0):
    """A clip of the move's own length in the carried pose of that half, with the game's marks on it."""
    move = MOVES[name.split('@')[0]]
    c = Clip(name, move['frames'], base=life.rest(stage))
    if 'hit' in move:
        a, b = move['hit']['window']
        c.mark(hit0=a, hit1=b)
    return c


def travel(name):
    """How far the game has carried him by a frame of the move."""
    move = MOVES[name].get('motion')
    if not move:
        return lambda f: 0.0
    (a, b), far = move['window'], move['distance']
    return lambda f: far * min(1.0, max(0.0, (f - a) / (b - a)))


def borne(ch, f, gone, steps, lift=0.24):
    """Claws that keep their place on the ground while he is carried over it: `steps` {limb: ((off the ground, down again, how far ahead of where
    it began), ...)}; one not named goes with him."""
    for s, plan in steps.items():
        at, up, sw = 0.0, 0.0, 0.0
        for a, b, far in plan:
            if f >= b:
                at = far
            elif f > a:
                sw = (f - a) / (b - a)
                up, at = lift * bump(sw, 0.0, 1.0) ** 0.85, at + (far - at) * smooth(0.0, 1.0, sw)
        ch.add('claw' + s, (0.0, up, at - gone))
        gait.lifted(ch, s, sw)


def led(ch, f, s, share, place, aim=None, palm=None, bow=None, jaw=None):
    """The claw of the limb `s` led along `place` by `share` of the way there from where it is carried; the way it points, faces and bows with
    it."""
    e = float(share(f)[0])
    if e <= 0.0:
        return
    for name, way in (('claw', place), ('aim', aim), ('palm', palm), ('bow', bow)):
        if way is not None:
            own = ch.v(name + s)
            ch[name + s] = own + (way(f) - own) * e
    if jaw is not None:
        ch.add('jaw' + s, jaw(f) * e)


def shaken(f, share, deep, *seeds):
    """A tremor of something held against its own strength (metres or degrees), one number a seed."""
    return share * deep * np.array([np.sin(2 * np.pi * f / (4.3 + 0.7 * (k % 3)) + 1.9 * k) for k in seeds])


def spent(ch, f, on, full, off, end, deep=1.0, side=0.0):
    """He sits back on his haunches, and his front comes down: from frame `on` to `full`, up again from `off` to `end`."""
    e = deep * held(f, on, full, off, end)
    late = deep * held(f - 3.0, on, full, off, end - 3.0)
    ch.add('root', (0.03 * side * e, -0.17 * e, -0.10 * e))
    ch.add('root_rot', (15.0 * e, 0.0, 2.5 * side * e))
    ch.add('low', (-15.0 * late, 0.0, 0.0))
    ch.add('breast', (7.0 * late, 0.0, 0.0))
    ch.add('look', (12.0 * late, -5.0 * side * late, 4.0 * side * late))
    ch.add('level', (-0.34 * e,))
    ch.add('prob', (-16.0 * late, 9.0 * side * late))
    ch.add('locks', (-10.0 * late,))
    ch.add('morph_ahead', (-0.15 * e,))
    for i, bone in enumerate(('breast', 'root', 'low')):  # (he blows: three breaths, less each time)
        t = f - full - 1.5 * i
        if t > 0:
            life.swell(ch, bone, 0.032 * e * np.sin(2 * np.pi * t / 15.0) * np.exp(-t / 30.0))
    ch.add('morph_gill', (0.35 * e * (0.5 + 0.5 * np.sin(2 * np.pi * (f - full) / 15.0)),))


def waved(ch, f, n, deep, aside, turns):
    """A wave down the proboscis through a blow of `n` frames, nought where that meets the carried pose."""
    e = life.envelope(f, n, 9)
    life.wave_down(ch, deep * e, aside * e, turns)


def lie_flat(ch, e):
    """The coat laid down along him, by `e` of it, from the head to the haunches."""
    ch.add('morph_ahead', (-0.22 * e,))
    ch.add('comb', (-9.0 * e, 0.0, 0.0))
    for n in ('furT', 'furM', 'furB', 'furH'):
        life.swell(ch, n, -0.020 * e)


def reaches(ch, f, e):
    """Every mouth of the coat stretched toward what is before him, by `e` of it, and shaking there."""
    ch.add('morph_ahead', (0.80 * e + 0.10 * e * np.sin(2 * np.pi * f / 6.5),))
    for i, n in enumerate(('furH', 'furT', 'furM', 'furB')):
        life.swell(ch, n, 0.030 * e * (1.0 - 0.2 * i))
