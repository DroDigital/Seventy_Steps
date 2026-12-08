"""
The Thing in Curwen's Pits: its stagger, its fall, its coming and its phase's change (docs/CREATURE_MODELS.md §8), on the game's frames
for them. Every pose and timing invented, fitting (the sheet): the tale gives only "crouched and whined and waited and feebly leaped",
"leaping clumsily and frantically up and down", and the yelps that answered the dog. Reeling, it is knocked down into its well, its
limbs jerked up off the floor, and heaves itself back up. Its fall: a last feeble leap, and it falls back and slumps over the rim to its
left, the limbs gone slack on the floor, the mouth open; the game's treatment sinks it from there (data/bossDeathsWaking.ts: "sink").
Its coming (`arrive`): crouched with its mouth shut, whining, it turns the mouth up toward you and yelps, three times, leaping a little
on each. Its phase's change (`phase`): it leaps frantically, higher each time, the limbs slapping the floor, and gapes.
"""

from __future__ import annotations

import numpy as np

from keykit import Clip

from curwen_pit_thing_clips import GAME, channels, leap, pose, whine

SLACK = {  # the limbs gone slack on the floor over the rim (its fall)
    'longA': (0.7, -0.5, 0.5), 'longB': (0.45, -0.25, 0.85), 'longC': (0.5, -0.15, 0.85), 'longD': (0.45, -0.08, 0.9), 'longE': (0.2, -0.05, 1.0),
    'handA': (-0.65, -0.45, 0.6), 'handB': (-0.45, -0.3, 0.84), 'handC': (-0.5, -0.4, 0.75),
}


def stagger(sk, mod):
    F = GAME['moves']['stagger']['frames']
    b = mod.base(sk)
    c = Clip('stagger', F, base=b)
    rest = channels(b)
    c.key(0, **rest)
    c.key(5, ease='out', **pose(rest, hulk=(-8, 4, 0), crown=(-12, 6, 0), maw=(26, 0, 0), pith_at=(0, -0.12, -0.04), longA=(-6, 0, -4), longB=(-6, 0, 0),
                                handA=(-6, 0, -6), handB=(-6, 0, 0), stump=(-20, 0, 0)))  # knocked down into its well, the limbs jerked up off the floor
    c.key(14, ease='smooth', **pose(rest, hulk=(-6, 3, 0), crown=(-8, 4, 0), maw=(12, 0, 0), pith_at=(0, -0.1, -0.03), longA=(-4, 0, 0), handA=(-5, 0, 0)))
    c.key(24, ease='smooth', **pose(rest, hulk=(5, -2, 0), crown=(4, -2, 0), maw=(4, 0, 0), pith_at=(0, 0.03, 0.01)))  # heaved back up
    c.key(F, ease='smooth', **rest)
    return c


def death(sk, mod):
    F = GAME['moves']['death']['frames']
    b = mod.base(sk)
    c = Clip('death', F, base=b)
    rest = channels(b)
    c.key(0, **rest)
    c.key(7, ease='out', **pose(rest, hulk=(-10, 0, 0), crown=(-14, 0, 0), maw=(30, 0, 0), pith_at=(0, -0.08, 0), longA=(-8, 0, 0), handA=(-10, 0, 0)))
    c.key(18, ease='out', **pose(rest, hulk=(-8, 4, 0), crown=(-10, 2, 0), maw=(20, 0, 0), pith_at=leap(0.18), longA=(-6, 0, 0), handA=(-8, 0, 0)))  # a last feeble leap
    c.key(28, ease='in', **pose(rest, hulk=(8, 2, 0), crown=(4, 0, 0), maw=(8, 0, 0), pith_at=(0, -0.1, 0)))  # and it falls back
    slump = pose(rest, hulk=(20, 10, 10), crown=(14, -8, -6), maw=(18, 0, 0), pith_at=(0, -0.12, 0.04))
    slump = dict(slump, **mod.lay(sk, slump, dict(SLACK, stump=(-0.9, 0.25, 0.2))))  # (the stump laid out over the rim, not in it)
    c.key(48, ease='smooth', **slump)  # slumped over the rim to its left, the limbs gone slack
    c.key(F, ease='smooth', **dict(slump, hulk=slump['hulk'] + [3, 0, 0], pith_at=slump['pith_at'] + [0, -0.03, 0]))  # held so: the treatment sinks it
    return c


def yelp(c, rest, f, k):
    """A yelp on frame f: the crown thrown up, the jaw snapped open and shut, a little leap (`k` its size)."""
    c.key(f - 5, ease='smooth', **pose(rest, hulk=(4, 0, 0), crown=(6, 0, 0), maw=(0, 0, 0), pith_at=(0, -0.04, 0)))
    c.key(f, ease='out', **pose(rest, hulk=(-6 * k, 0, 0), crown=(-12 * k, 0, 0), maw=(30 * k, 0, 0), pith_at=leap(0.12 * k), longA=(-6 * k, 0, 0),
                                handA=(-8 * k, 0, 0), handC=(16 * k, 0, 0)))
    c.key(f + 7, ease='in', **pose(rest, hulk=(3, 0, 0), crown=(2, 0, 0), maw=(4, 0, 0), pith_at=(0, -0.03, 0)))


def arrive(sk, mod):
    """Laid over what it plays as its scene bids (render/models/modelPlayer.ts `act`)."""
    b = mod.base(sk)
    c = Clip('arrive', 150, base=b)
    rest = channels(b)
    c.key(0, **rest)
    hunched = pose(rest, hulk=(14, -6, 0), crown=(18, -8, 0), maw=(-6, 0, 0), pith_at=(0, -0.1, 0), handC=(16, 0, 0))
    c.key(14, ease='smooth', **hunched)  # crouched, its mouth shut, whining
    c.key(52, ease='smooth', **pose(hunched, hulk=(0, 4, 0), crown=(0, 6, 0)))
    c.key(66, ease='smooth', **pose(rest, hulk=(-4, 2, 0), crown=(-6, 2, 0), maw=(6, 0, 0)))  # it turns its mouth up toward you
    for f, k in ((78, 0.8), (98, 1.0), (118, 1.2)):
        yelp(c, rest, f, k)  # and yelps
    c.key(150, ease='smooth', **rest)
    c.layer(lambda f, ch: whine(f, ch, min(1.0, f / 12.0) * min(1.0, max(0.0, (66 - f) / 10.0)), 150))
    c.mark(cry=78)
    return c


def phase(sk, mod):
    """Laid over what it plays as its next phase begins (`act`)."""
    b = mod.base(sk)
    c = Clip('phase', 120, base=b)
    rest = channels(b)
    c.key(0, **rest)
    for f, h in ((18, 0.16), (42, 0.26), (68, 0.38)):  # it leaps frantically, higher each time
        c.key(f - 8, ease='smooth', **pose(rest, hulk=(8, 0, 0), crown=(6, 0, 0), pith_at=(0, -0.1, 0), longA=(4, 0, 0), handA=(4, 0, 0)))
        c.key(f, ease='out', **pose(rest, hulk=(-10, 3, 0), crown=(-14, -3, 0), maw=(22, 0, 0), pith_at=leap(h), longA=(-10, 0, 0), longB=(-8, 0, 0),
                                    handA=(-12, 0, 0), handB=(-8, 0, 0), stump=(-16, 0, 0)))
        c.key(f + 9, ease='in', **pose(rest, hulk=(6, 0, 0), crown=(4, 0, 0), maw=(6, 0, 0), pith_at=(0, -0.08, 0), longA=(5, 0, 0), handA=(6, 0, 0)))  # slapped down
    gape = pose(rest, hulk=(-12, 0, 0), crown=(-18, 0, 0), maw=(34, 0, 0), pith_at=leap(0.1))
    c.key(88, ease='smooth', **gape)  # and gapes
    c.key(104, ease='smooth', **pose(gape, maw=(-6, 0, 0)))
    c.key(120, ease='smooth', **rest)
    c.mark(cry=88)
    return c


def made():
    return (stagger, death, arrive, phase)
