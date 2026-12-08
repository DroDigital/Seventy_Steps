"""
The Thing in Curwen's Pits: its carried clips (docs/CREATURE_MODELS.md §8), made for the game's frame data
(tools/creatures/export_data.mjs -> build/game.json). What the tale shows of its motion: "something dark was leaping clumsily and
frantically up and down at the bottom of the narrow shaft"; "that sound of blind, futile scrambling and slippery thumping"; "they could
not lie down in their cramped spaces; but must have crouched and whined and waited and feebly leaped". So it never goes anywhere: it
crouches in its well's mouth and heaves with its breath, its jaw quivering on the whine, and now and then leaps feebly in place and
falls back (`idle`); its gait is its scrambling (`walk`: the limbs clawing at the lip in turn, the body heaving) and its frantic leaping
(`run`: up and down, the limbs thrown out). It is footless: no footfall is marked. Struck, it flinches down into the well. `speak` is
its jaw to its whine and its yelps. Every pose and timing invented, fitting (the sheet). Its blows are in _blows.py, its stagger, fall,
coming and phase in _fall.py.
"""

from __future__ import annotations

import json
import os
from math import cos, sin, tau

import numpy as np

from keykit import Clip
from motion import wander

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['curwen_pit_thing']


def pose(b, **add):
    """The carried pose `b` with each channel given turned on by so much (degrees) or moved (metres, `pith_at`)."""
    out = {k: np.asarray(v, float) for k, v in b.items()}
    for k, v in add.items():
        out[k] = out.get(k, np.zeros(len(np.atleast_1d(v)))) + np.asarray(v, float)
    return out


def channels(b):
    return {k: np.asarray(v, float) for k, v in b.items()}


def leap(h):
    """Its haunches' place `h` metres up the well (a little forward as it rises: the shaft is not quite straight)."""
    return np.array([0.0, h, 0.12 * h])


def whine(f, ch, k=1.0, frames=480):
    """The jaw's quiver on the whine and the throat's small heave with it (on beats whole in `frames`, so a loop closes)."""
    beat = lambda p: frames / max(1, round(frames / p))  # noqa: E731
    ch.add('maw', (k * (2.5 + 2.0 * sin(tau * f / beat(9)) * sin(tau * f / beat(53))), 0.0, 0.0))
    ch.add('crown', (k * 0.8 * sin(tau * f / beat(23)), 0.0, 0.0))


def breathe(f, ch, frames, beats, k=1.0):
    u = f / frames
    w = wander(u, beats, seed=2.3)
    ch.add('hulk', (-1.5 * k * w, 0.0, 0.0))
    ch.add('crown', (-1.0 * k * w, 0.0, 0.0))
    ch.add('pith_at', (0.0, 0.025 * k * w, 0.0))


def idle(sk, mod):
    """It crouches and whines and waits, and feebly leaps: once, a little, and falls back, the limbs flopping."""
    F = 480
    b = mod.base(sk)
    c = Clip('idle', F, loop=True, base=b)
    rest = channels(b)
    c.key(0, **rest)
    c.key(150, ease='smooth', **pose(rest, hulk=(4, 6, 0), crown=(-6, 8, 0)))  # it turns its mouth up toward the light, and waits
    c.key(250, ease='smooth', **pose(rest, hulk=(6, 3, 0), crown=(-4, 4, 0), pith_at=(0, -0.08, 0), longA=(4, 0, 0), handA=(4, 0, 0)))  # it crouches
    up = pose(rest, hulk=(-6, 0, 0), crown=(-10, -4, 0), maw=(10, 0, 0), pith_at=leap(0.32), longA=(-12, 0, 8), longB=(-10, 0, 0),
              handA=(-14, 0, -10), handB=(-12, 0, 0), handC=(14, 0, 0))
    c.key(262, ease='out', **up)  # and feebly leaps
    c.key(276, ease='in', **pose(rest, hulk=(5, 0, 0), crown=(4, 0, 0), maw=(-2, 0, 0), pith_at=(0, -0.06, 0), longA=(6, 0, -4), handA=(6, 0, 4)))  # and falls back
    c.key(300, ease='smooth', **pose(rest, hulk=(2, -3, 0), crown=(-2, -4, 0)))
    c.key(400, ease='smooth', **pose(rest, hulk=(1, -6, 0), crown=(-4, -9, 0), longD=(6, 0, 0)))
    c.key(F, ease='smooth', **rest)

    def life(f, ch):
        breathe(f, ch, F, 6)
        whine(f, ch, 1.0 if not 250 < f < 300 else 0.3)
        u = f / F
        ch.add('longD', (5.0 * wander(u, 3, seed=0.7), 0.0, 4.0 * wander(u, 2, seed=5.1)))
        ch.add('longE', (8.0 * wander(u, 4, seed=1.9), 0.0, 0.0))
        ch.add('handC', (6.0 * wander(u, 5, seed=3.3), 0.0, 0.0))
        ch.add('stump', (4.0 * wander(u, 3, seed=4.4), 3.0 * wander(u, 2, seed=0.4), 0.0))
    c.layer(life)
    return c


def scramble(name, frames, stride, high, frantic):
    """Its gait: the limbs clawing at the lip one and then the other, the body heaving (`high`: the leap's height each cycle; `frantic`:
    how far the limbs are thrown)."""
    def make(sk, mod):
        b = mod.base(sk)
        c = Clip(name, frames, loop=True, stride=stride, base=b)

        def gait(f, ch):
            a = tau * f / frames
            for limb, ph, k in (('longA', 0.0, 1.0), ('handA', 0.5 * tau, -1.0)):
                p = a + ph
                ch.add(limb, (-14.0 * frantic * max(0.0, sin(p)), 0.0, 10.0 * k * frantic * cos(p)))
            ch.add('longB', (-10.0 * frantic * max(0.0, sin(a)), 0.0, 0.0))
            ch.add('handB', (-12.0 * frantic * max(0.0, sin(a + 0.5 * tau)), 0.0, 0.0))
            ch.add('handC', (16.0 * frantic * max(0.0, -sin(a + 0.5 * tau)), 0.0, 0.0))
            ch.add('stump', (10.0 * frantic * sin(2 * a), 6.0 * cos(a), 0.0))
            hop = max(0.0, sin(2 * a)) ** 1.5
            ch.add('pith_at', tuple(leap(high * hop - 0.04)))
            ch.add('hulk', (-4.0 * hop + 3.0, 4.0 * sin(a), 2.0 * sin(a)))
            ch.add('crown', (-6.0 * hop + 2.0, 3.0 * sin(a + 0.6), 0.0))
            ch.add('maw', (8.0 * hop, 0.0, 0.0))
            ch.add('longE', (10.0 * cos(2 * a), 0.0, 0.0))
        c.layer(gait)
        return c
    return make


walk = scramble('walk', 72, 1.0, 0.12, 1.0)  # blind, futile scrambling at the lip
run = scramble('run', 48, 1.4, 0.38, 1.6)  # leaping frantically up and down


def turn(sk, mod):
    """Its turn in the well: the trunk wrung round, the limbs dragged after (stride: radians a cycle)."""
    b = mod.base(sk)
    c = Clip('turn', 80, loop=True, stride=0.5, base=b)

    def wring(f, ch):
        a = tau * f / 80.0
        ch.add('hulk', (0.0, 7.0, 2.5 * sin(a)))
        ch.add('crown', (0.0, 6.0, 0.0))
        ch.add('longA', (-8.0 * max(0.0, sin(a)), 0.0, 6.0 * cos(a)))
        ch.add('handA', (-8.0 * max(0.0, -sin(a)), 0.0, -6.0 * cos(a)))
        ch.add('pith_at', (0.0, 0.03 * sin(2 * a), 0.0))
        whine(f, ch, 0.6, 80)
    c.layer(wring)
    return c


def flinch(name, frames, peak, **at_peak):
    """A wound's flinch laid over whatever plays: down into the well, out of its carriage to `at_peak` by `peak`, a little past, home."""
    def make(sk, mod):
        b = mod.base(sk)
        c = Clip(name, frames, base=b)
        at = lambda k, share: np.asarray(b[k], float) + share * np.asarray(at_peak[k], float)  # noqa: E731
        c.key(0, **{k: at(k, 0.0) for k in at_peak})
        c.key(peak, ease='out', **{k: at(k, 1.0) for k in at_peak})
        c.key(int(peak + (frames - peak) * 0.45), ease='smooth', **{k: at(k, -0.2) for k in at_peak})
        c.key(frames, ease='smooth', **{k: at(k, 0.0) for k in at_peak})
        return c
    return make


hurt_front = flinch('hurt_front', 30, 6, hulk=(-8, 0, 0), crown=(-10, 0, 0), maw=(14, 0, 0), pith_at=(0, -0.1, -0.05), longA=(-8, 0, 0), handA=(6, 0, 0))
hurt_back = flinch('hurt_back', 30, 6, hulk=(7, 0, 0), crown=(8, 0, 0), maw=(8, 0, 0), pith_at=(0, -0.08, 0.04))
hurt_left = flinch('hurt_left', 30, 6, hulk=(0, -8, 6), crown=(0, -8, 4), maw=(10, 0, 0), pith_at=(-0.05, -0.08, 0), longA=(8, 0, 6))
hurt_right = flinch('hurt_right', 30, 6, hulk=(0, 8, -6), crown=(0, 8, -4), maw=(10, 0, 0), pith_at=(0.05, -0.08, 0), handA=(8, 0, -6))


def speak(sk, mod):
    """Its jaw to its voice (a loop laid over whatever plays): the whine's quiver and the yelps' snaps, the crown thrown up on each."""
    b = mod.base(sk)
    c = Clip('speak', 72, loop=True, base=b)
    for f, gape, toss in ((0, 0, 0), (8, 22, -5), (16, 4, 0), (26, 26, -7), (36, 6, -1), (46, 12, -2), (58, 28, -8), (72, 0, 0)):
        c.key(f, ease='smooth', maw=b['maw'] + [gape, 0, 0], crown=b['crown'] + [toss, 0.15 * gape, 0], hulk=b['hulk'] + [0.3 * toss, 0, 0])
    return c


def clips(sk, mod):
    carried = [idle(sk, mod)] + [make(sk, mod) for make in (walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right)]
    import curwen_pit_thing_blows as blows
    import curwen_pit_thing_fall as fall
    more = [make(sk, mod) for make in (*fall.made(), *blows.blows())]
    return carried + more + [speak(sk, mod)]
