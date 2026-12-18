"""
The Formless Spawn's carried clips (docs/CREATURE_MODELS.md §8; its sheet, docs/creature_models/formless_spawn.md, Phase 15b): slime
that "oozed along stone channels" and "took temporary shapes for various purposes". It has no feet: nothing is planted, it lays no print.
At rest a ridge moves into the next at irregular times and the curls sway; it glides, the leading edge drawn out first and the trailing
edge feeding it; it turns by its leading edge first. Struck, it dents and shudders; staggered it slumps and heaps again; dead it lets go of
every shape and flattens into the stone. Its blows are formless_spawn_blows.py. Its surface is keyed in its morphs (`morph_quiver` and
`morph_roll` through -1..1, `morph_gather`, `morph_flatten`).
"""

from __future__ import annotations

import json
import os
from math import pi, sin, tau

from keykit import Clip

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['formless_spawn']
WORKERS = ('lobeL', 'lobeR', 'tipL', 'tipR')


def alive(period, size=1.0, ends=0):
    """What never stops: the skin's tremor, a ridge rolled through the mass, the curls swaying each in its own time. `period` frames make
    a loop close; a one-shot of `ends` frames has it swell in and die away at its ends, so it leaves and comes back to the carried pose."""
    k = lambda cycles: tau * cycles / period  # noqa: E731  (whole cycles over the clip, so a loop closes)
    whole = size

    def layer(f, ch):
        size = whole * (sin(pi * f / ends) ** 2 if ends else 1.0)
        ch.add('morph_quiver', 0.5 * size * sin(k(3) * f) + 0.2 * size * sin(k(7) * f + 1.1))
        ch.add('morph_roll', 0.7 * size * sin(k(1) * f) + 0.3 * size * sin(k(2) * f + 2.0))  # one ridge into the next, unevenly
        ch.add('core_at', (0.0, 0.02 * size * sin(k(1) * f + 0.6), 0.0))
        ch.add('rear_at', (0.0, 0.025 * size * sin(k(2) * f + 1.4), 0.02 * size * sin(k(1) * f)))
        for j, bone in enumerate(('lobeL', 'lobeR')):  # the curls sway, the right a little behind the left
            ch.add(bone, (4.0 * size * sin(k(1) * f + 1.7 * j), 0.0, 3.0 * size * sin(k(2) * f + 0.9 * j)))
            ch.add(bone + '2', (6.0 * size * sin(k(2) * f + 1.7 * j + 0.8), 0.0, 0.0))
        for j, bone in enumerate(('tipL', 'tipR')):  # the extensions creep and draw back a little
            ch.add(bone + '_at', (0.0, 0.0, 0.03 * size * sin(k(1) * f + 2.3 * j)))
            ch.add(bone + '2', (0.0, 5.0 * size * sin(k(2) * f + 2.3 * j) * (1 if j else -1), 0.0))
    return layer


def idle():
    c = Clip('idle', 240, loop=True)
    return c.layer(alive(240))


def gait(name, frames, stride, reach, rate):
    c = Clip(name, frames, loop=True, stride=stride)
    k = tau / frames

    def glide(f, ch):  # the leading edge drawn out ahead and the trailing edge fed into it, once round each cycle
        a = k * f
        ch.add('core_at', (0.0, 0.0, 0.03 * rate * sin(a)))
        ch.add('rear_at', (0.0, 0.0, -0.05 * rate - 0.05 * rate * sin(a - 1.2)))
        ch.add('core', (2.0 * rate * sin(a), 0.0, 2.0 * sin(a + 0.4)))
        for j, (bone, sign) in enumerate((('tipL', 1.0), ('tipR', -1.0))):  # the extensions reach ahead in turn, as feeding edges
            ch.add(bone + '_at', (0.0, 0.0, reach * (0.5 + 0.5 * sin(a + pi * j))))
            ch.add(bone, (0.0, sign * 4.0 * sin(a + pi * j), 0.0))
        ch.add('morph_roll', 0.8 * sin(a))  # a ridge travels with it
    return c.layer(glide).layer(alive(frames, 0.6))


def turn():
    c = Clip('turn', 60, loop=True, stride=1.6)  # (radians a cycle)
    k = tau / 60

    def round_(f, ch):  # the leading edge comes round first, the mass late behind it
        ch.add('tipL', (0.0, 10.0 + 6.0 * sin(k * f), 0.0))
        ch.add('tipR', (0.0, 10.0 + 6.0 * sin(k * f), 0.0))
        ch.add('core', (0.0, 5.0 * sin(k * f - 0.8), 0.0))
        ch.add('rear_at', (0.04 * sin(k * f - 1.4), 0.0, 0.0))
    return c.layer(round_).layer(alive(60, 0.7))


def hurt(side):
    """A blow from `side`: the mass dented and thrown off it, its skin shuddering; and back."""
    frames = 20
    away = {'front': (0.0, -1.0), 'back': (0.0, 1.0), 'left': (-1.0, 0.0), 'right': (1.0, 0.0)}[side]  # (its left is +x: struck from the left it goes right)
    c = Clip(f'hurt_{side}', frames)
    c.key(0, core_at=(0.0, 0.0, 0.0), core=(0.0, 0.0, 0.0), morph_gather=0.0, morph_quiver=0.0)
    c.key(4, 'out', core_at=(0.07 * away[0], -0.04, 0.07 * away[1]), core=(-6.0 * away[1], 0.0, 6.0 * away[0]), morph_gather=-0.3, morph_quiver=1.0)
    c.key(9, core_at=(0.04 * away[0], 0.01, 0.04 * away[1]), morph_quiver=-0.8)
    c.key(14, morph_quiver=0.4, morph_gather=-0.1)
    c.key(frames, 'smooth', core_at=(0.0, 0.0, 0.0), core=(0.0, 0.0, 0.0), morph_gather=0.0, morph_quiver=0.0)
    return c


def stagger():
    """Thrown: it slumps back and spreads, the curls dropped and the skin shaking, and heaps itself up again."""
    frames = GAME['moves']['stagger']['frames']
    c = Clip('stagger', frames)
    zero = dict(core_at=(0.0, 0.0, 0.0), core=(0.0, 0.0, 0.0), lobeL=(0.0, 0.0, 0.0), lobeR=(0.0, 0.0, 0.0), morph_gather=0.0, morph_quiver=0.0)
    c.key(0, **zero)
    c.key(6, 'out', core_at=(0.0, -0.08, -0.12), core=(8.0, 0.0, -4.0), lobeL=(-14.0, 0.0, -10.0), lobeR=(-12.0, 0.0, 12.0), morph_gather=-0.6, morph_quiver=1.0)
    c.key(12, morph_quiver=-1.0, core_at=(0.0, -0.1, -0.14))
    c.key(18, morph_quiver=0.7, morph_gather=-0.4)
    c.key(24, morph_quiver=-0.4, core=(3.0, 0.0, 1.0), lobeL=(-4.0, 0.0, -3.0), lobeR=(-4.0, 0.0, 3.0))
    c.key(frames, 'smooth', **zero)
    return c


def death():
    """It loses every shape: it shudders, the curls fall outward, the extensions slacken, and it flattens into the stone."""
    frames = GAME['moves']['death']['frames']
    c = Clip('death', frames)
    zero = dict(core_at=(0.0, 0.0, 0.0), core=(0.0, 0.0, 0.0), lobeL=(0.0, 0.0, 0.0), lobeR=(0.0, 0.0, 0.0), lobeL2=(0.0, 0.0, 0.0),
                lobeR2=(0.0, 0.0, 0.0), tipL2=(0.0, 0.0, 0.0), tipR2=(0.0, 0.0, 0.0), morph_flatten=0.0, morph_quiver=0.0, morph_gather=0.0)
    c.key(0, **zero)
    c.key(8, 'out', **dict(zero, core_at=(0.0, 0.06, -0.04), morph_gather=0.5, morph_quiver=1.0, lobeL=(-8.0, 0.0, -6.0), lobeR=(-8.0, 0.0, 6.0)))
    c.key(18, morph_quiver=-1.0)
    c.key(28, morph_quiver=0.7)
    fall = dict(zero, core_at=(0.0, -0.2, 0.0), core=(2.0, 0.0, -1.0), lobeL=(10.0, 0.0, -48.0), lobeR=(10.0, 0.0, 48.0), lobeL2=(30.0, 0.0, 0.0),
                lobeR2=(30.0, 0.0, 0.0), tipL2=(0.0, -8.0, 0.0), tipR2=(0.0, 8.0, 0.0), morph_flatten=0.7, morph_quiver=-0.3, morph_gather=-0.2)
    c.key(46, 'in', **fall)
    c.key(56, morph_quiver=0.15)
    still = dict(fall, core_at=(0.0, -0.24, 0.0), morph_flatten=0.85, morph_quiver=0.0)
    c.key(66, 'smooth', **still)
    c.key(frames, 'hold', **still)
    return c


def clips(sk, mod):
    import formless_spawn_blows as blows
    carried = [idle(), gait('walk', 90, 1.1, 0.12, 1.0), gait('run', 60, 2.0, 0.2, 1.6), turn()]
    more = [*[hurt(s) for s in ('front', 'back', 'left', 'right')], stagger(), death()]
    return carried + more + blows.made(sk, mod)
