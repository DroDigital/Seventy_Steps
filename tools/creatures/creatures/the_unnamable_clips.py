"""
The Unnamable's carried clips, its reactions, its fall and its acts (docs/CREATURE_MODELS.md §8; its sheet,
docs/creature_models/the_unnamable.md). A heap of jelly that is never still: its lumps heave each in its own time, its skin shudders,
and it flows over the ground with no step (it lays no print, and no clip carries a contact). Through all of these it is a shimmer
in the air and no more; what a clip shows of it, and when, is `SHOWS` (the model's `unseen`, render/models/modelShows.ts): its eyes
as it comes and as its phase turns, and in its fall its shapes one after another, never the whole of it. Its blows are
the_unnamable_blows.py. Made for the game's frame data (build/game.json).
"""

from __future__ import annotations

import json
import os
from math import pi, sin, tau

from keykit import Clip
from motion import wander

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['the_unnamable']
LUMPS = ('foreL', 'foreR', 'lip', 'back', 'sideL', 'sideR', 'top', 'base')
ZERO = (0.0, 0.0, 0.0)


def smooth(lo, hi, x):
    t = min(1.0, max(0.0, (x - lo) / (hi - lo)))
    return t * t * (3 - 2 * t)


def bump(a, b, c, x):
    """0 before a, up to 1 at b, down to 0 at c."""
    return smooth(a, b, x) * (1 - smooth(b, c, x))


def alive(period, rate=1.0, size=1.0, ends=0):
    """What never stops: each lump heaves in its own uneven time, the skin shudders. `period` frames make a loop close; a one-shot
    of `ends` frames has it swell in and die away at its ends, so it leaves and comes back to the carried pose."""
    whole = size

    def layer(f, ch):
        size = whole * (sin(pi * f / ends) ** 2 if ends else 1.0)
        u = (f % period) / period
        q = max(1, round(3 * rate))
        ch.add('morph_quiver', size * (0.5 * wander(u, q, 0.4) + 0.3 * wander(u, 2 * q + 1, 2.1)))
        ch.add('morph_sag', 0.10 * size * (1 + wander(u, 1, 1.0)))
        ch.add('bulk_at', (0.0, 0.035 * size * wander(u, 1, 0.3), 0.0))
        ch.add('bulk', (1.5 * size * wander(u, 1, 2.0), 0.0, 2.0 * size * wander(u, 2, 0.7)))
        for j, lump in enumerate(LUMPS):  # each lump late behind the one before: the jelly's slow wave round it
            beat = wander(u, 2, 1.3 * j, uneven=0.4)
            ch.add(lump + '_at', (0.03 * size * wander(u, 1, 0.9 * j + 0.5), 0.045 * size * beat, 0.03 * size * wander(u, 2, 1.7 * j)))
            ch.add(lump, (2.5 * size * beat, 0.0, 2.0 * size * wander(u, 1, j + 0.2)))
    return layer


def idle():
    return Clip('idle', 210, loop=True).layer(alive(210))


def gait(name, frames, stride, lean, rate):
    """It flows: its fore pours ahead and its hinder part is dragged up after it, once a cycle, with no step."""
    c = Clip(name, frames, loop=True, stride=stride)
    c.key(0, bulk=(lean, 0.0, 0.0), morph_spread=0.12 * rate, morph_gather=-0.06 * rate)
    k = tau / frames

    def pour(f, ch):
        reach = sin(k * f)
        ch.add('bulk_at', (0.0, -0.03 * rate + 0.03 * sin(k * f + 1.2), 0.05 * rate * reach))
        ch.add('bulk', (2.0 * rate * reach, 0.0, 1.5 * sin(k * f + 0.8)))
        for lump, ahead in (('foreL', 1.0), ('foreR', 0.8), ('lip', 1.3)):
            ch.add(lump + '_at', (0.0, -0.03 * rate * reach, 0.10 * rate * ahead * sin(k * f + 0.3 * ahead)))
        for lump, lag in (('back', 0.9), ('sideL', 0.5), ('sideR', 0.6), ('top', 0.3)):
            ch.add(lump + '_at', (0.0, 0.03 * rate * sin(k * f - lag), -0.07 * rate * (1 + sin(k * f - lag - 1.0))))
        ch.add('morph_spread', 0.10 * rate * reach)
    return c.layer(pour).layer(alive(frames, rate, 0.6))


def turn():
    c = Clip('turn', 72, loop=True, stride=1.4)  # (radians a cycle)
    k = tau / 72

    def roll(f, ch):  # the heap comes round, its lumps dragged late behind its middle
        ch.add('bulk', (0.0, 8.0 * sin(k * f), -3.0 * sin(k * f + 0.6)))
        for j, lump in enumerate(LUMPS):
            ch.add(lump, (0.0, -5.0 * sin(k * f - 0.5 - 0.25 * j), 0.0))
            ch.add(lump + '_at', (0.03 * sin(k * f - 0.7 - 0.3 * j), 0.0, -0.03 * sin(k * f - 1.2 - 0.3 * j)))
    return c.layer(roll).layer(alive(72, 1.0, 0.7))


def hurt(side):
    """A blow from `side`: the jelly dented where it lands and thrown off it, shuddering; and back."""
    frames = 20
    away = {'front': (0.0, -1.0), 'back': (0.0, 1.0), 'left': (-1.0, 0.0), 'right': (1.0, 0.0)}[side]  # (its left is +x: struck from the left it goes right)
    c = Clip(f'hurt_{side}', frames)
    still = dict(bulk_at=ZERO, bulk=ZERO, morph_sag=0.0, morph_quiver=0.0, morph_gather=0.0)
    c.key(0, **still)
    c.key(4, 'out', bulk_at=(0.14 * away[0], -0.05, 0.14 * away[1]), bulk=(-10.0 * away[1], 0.0, 10.0 * away[0]), morph_sag=0.25, morph_quiver=1.0, morph_gather=0.2)
    c.key(9, bulk_at=(0.08 * away[0], 0.02, 0.08 * away[1]), morph_quiver=-0.9)
    c.key(14, morph_quiver=0.5, morph_sag=0.1, morph_gather=0.0)
    c.key(frames, 'smooth', **still)
    return c


def stagger():
    """Its hold on its heap breaks: it slumps back and wide, shaking, and draws itself up again."""
    frames = GAME['moves']['stagger']['frames']
    c = Clip('stagger', frames)
    still = dict(bulk_at=ZERO, bulk=ZERO, top_at=ZERO, morph_sag=0.0, morph_quiver=0.0)
    c.key(0, **still)
    c.key(6, 'out', bulk_at=(0.05, -0.16, -0.22), bulk=(-13.0, 0.0, 6.0), top_at=(0.04, -0.12, -0.14), morph_sag=0.6, morph_quiver=1.0)
    c.key(12, morph_quiver=-1.0, bulk_at=(0.06, -0.2, -0.26))
    c.key(18, morph_quiver=0.8, morph_sag=0.5)
    c.key(25, morph_quiver=-0.45, bulk=(-4.0, 0.0, -3.0), top_at=(0.0, -0.04, -0.04))
    c.key(frames, 'smooth', **still)
    return c


def death():
    """ "It boils through its thousand shapes, its eyes opening and shutting, and is only a slime soaking into the old burying ground"
    (data/bossDeathsWaking.ts): the heap convulses, each shape thrust out of it in turn (SHOWS), and it sinks flat."""
    frames = GAME['moves']['death']['frames']
    c = Clip('death', frames)
    c.key(0, bulk_at=ZERO, bulk=ZERO, morph_sag=0.0, morph_quiver=0.0, morph_gather=0.0, horns_at=ZERO, hoof_at=ZERO, handL_at=ZERO, handR_at=ZERO, horns=ZERO)
    c.key(8, 'out', bulk_at=(0.0, 0.10, -0.06), bulk=(-9.0, 0.0, 5.0), morph_gather=0.5, horns_at=(0.0, 0.1, 0.25), horns=(-18.0, 0.0, 0.0))
    c.key(18, bulk=(6.0, 0.0, -8.0), morph_gather=0.0, hoof_at=(0.06, 0.0, -0.3), horns_at=ZERO, horns=ZERO)
    c.key(30, bulk=(-5.0, 0.0, 7.0), bulk_at=(0.0, -0.05, 0.0), morph_sag=0.25, hoof_at=ZERO, handL_at=(-0.05, 0.1, -0.3), handR_at=(-0.05, -0.05, -0.3))
    c.key(44, bulk=(3.0, 0.0, -3.0), bulk_at=(0.0, -0.2, 0.0), morph_sag=0.6, handL_at=ZERO, handR_at=ZERO)
    c.key(62, 'in', bulk=(1.0, 0.0, 1.0), bulk_at=(0.0, -0.42, 0.0), morph_sag=0.95)
    c.key(frames, 'smooth', bulk=ZERO, bulk_at=(0.0, -0.46, 0.0), morph_sag=1.0, morph_gather=0.0, horns_at=ZERO, hoof_at=ZERO, handL_at=ZERO, handR_at=ZERO, horns=ZERO)

    def boil(f, ch):  # it boils, hardest at first, stilling as it sinks
        hard = 1 - smooth(40, frames, f)
        ch.add('morph_quiver', hard * sin(tau * f / 7.0))
        for j, lump in enumerate(LUMPS[:-1]):
            ch.add(lump + '_at', (0.0, 0.07 * hard * sin(tau * f / 11.0 + 1.9 * j), 0.0))
    return c.layer(boil)


def act(name, frames, lurch):
    """An act laid over what it plays: the heap draws itself up and its eyes open (SHOWS), then it sinks back."""
    c = Clip(name, frames)
    still = dict(bulk=ZERO, bulk_at=ZERO, top=ZERO, top_at=ZERO, foreL=ZERO, foreR=ZERO, morph_gather=0.0, morph_quiver=0.0)
    c.key(0, **still)
    c.key(frames * 0.3, 'smooth', bulk=(-9.0 * lurch, 4.0 * lurch, 6.0 * lurch), bulk_at=(0.0, 0.10, -0.05), top=(-12.0, 0.0, 8.0 * lurch), top_at=(0.0, 0.10, 0.03),
          foreL=(-8.0, 0.0, 6.0), foreR=(-6.0, 0.0, -8.0), morph_gather=0.45, morph_quiver=0.3)
    c.key(frames * 0.62, bulk=(-6.0 * lurch, -5.0 * lurch, -4.0 * lurch), top=(-8.0, 0.0, -6.0 * lurch), foreL=(-5.0, 0.0, 3.0), foreR=(-9.0, 0.0, -4.0), morph_quiver=-0.4)
    c.key(frames, 'smooth', **still)
    return c.layer(alive(frames * 2, 1.4, 0.5, frames))


PHASE, ARRIVE = 96, 110
EYES = ('eyes', 'eyesFore')
SHOWS = {  # (part, in from, in by, out from, out by, how opaque)
    'phase': [*[(e, 6, 26, 62, 90, 1.0) for e in EYES], ('horns', 30, 44, 54, 70, 0.8)],  # its eyes open on you; the horns stand out of it a moment
    'arrive': [(e, 14, 40, 78, 104, 1.0) for e in EYES],  # "There were eyes—and a blemish"
    'death': [('horns', 1, 7, 12, 20, 1.0), ('hoof', 12, 18, 24, 32, 1.0), ('handL', 24, 30, 36, 44, 1.0), ('handR', 26, 32, 38, 46, 1.0),
              *[(e, a, a + 8, a + 14, a + 24, 1.0) for e in EYES for a in (2, 30)], ('bulk', 40, 60, 80, 80, 0.55)],  # each shape in turn, the eyes opening and shutting; then a slime
}


def clips(sk, mod):
    return [idle(), gait('walk', 104, 1.7, 4.0, 1.0), gait('run', 68, 3.3, 9.0, 1.7), turn(), *[hurt(s) for s in ('front', 'back', 'left', 'right')],
            stagger(), death(), act('phase', PHASE, 1.0), act('arrive', ARRIVE, -0.7)]
