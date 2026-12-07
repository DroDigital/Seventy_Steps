"""
The Horror at Martin's Beach: its stagger, its fall, its coming and its phase's change (docs/CREATURE_MODELS.md §8), on the game's frames.
Reeling, the reared fore-body is rocked back and the head shaken. Its fall is the sheet's and its death's (data/bossDeathsWaking.ts: "it
goes down into the waves in bands of brine under a thunderclap, its great eye the last of it"): it rears once, the jaw wide, and goes
down under the floor, the head lifted so that the eye is the last of it above the flood. Its coming (`arrive`, bid by its scene:
data/cutscenesRest.ts) is the sheet's: the fore-part down in the flood, then rearing out of it, the jaw opening on its cry. Its
phase's change (`phase`: the moon goes under cloud and the thunder begins) is little of its body's: it rears into the thunder and cries
out. Every pose and timing invented, fitting (the sheet).
"""

from __future__ import annotations

from keykit import Clip

from martins_beach_horror_clips import GAME, channels, pose, turned


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk)
    c = Clip('stagger', f, base=b)
    rest = channels(b)
    c.key(0, **rest)
    c.key(6, ease='out', **turned(mod, pose(rest, spine1=(-8, 6, 5), head=(-10, 8, 6), jaw=(16, 0, 0), gillL=(0, 22, 0), gillR=(0, -22, 0)), x=-5))
    c.key(15, ease='smooth', **turned(mod, pose(rest, spine1=(-4, -5, -4), head=(-4, -7, -4), jaw=(10, 0, 0)), x=-3))
    c.key(24, ease='smooth', **turned(mod, pose(rest, spine1=(3, 2, 0), head=(4, 2, 0), jaw=(6, 0, 0)), x=2))
    c.key(f, ease='smooth', **rest)
    return c


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = mod.base(sk)
    c = Clip('death', f, base=b)
    rest = channels(b)
    c.key(0, **rest)
    c.key(12, ease='out', **turned(mod, pose(rest, spine1=(-8, 0, 0), head=(-12, 0, 0), jaw=(26, 0, 0), gillL=(0, 26, 0), gillR=(0, -26, 0)), x=-8))  # it rears once
    c.key(40, ease='smooth', **turned(mod, pose(rest, spine1=(-6, 0, 4), head=(-14, 0, 0), jaw=(18, 0, 0)), x=-6, lift=(0.0, -2.4, -0.3)))  # and goes down
    c.key(f, ease='in', **turned(mod, pose(rest, spine1=(-8, 0, 6), head=(-20, 0, 0), jaw=(8, 0, 0)), x=-4, lift=(0.0, -4.6, -0.4)))  # the eye the last of it
    return c


def arrive(sk, mod):
    """Laid over what it plays as its scene bids (render/models/modelPlayer.ts `act`)."""
    b = mod.base(sk)
    c = Clip('arrive', 150, base=b)
    rest = channels(b)
    c.key(0, **rest)
    low = turned(mod, pose(rest, spine1=(10, 0, 0), head=(10, 0, 0), jaw=(-4, 0, 0)), x=10, lift=(0.0, -1.6, 0.0))  # down in the flood, the head in it
    c.key(10, ease='out', **low)
    c.key(60, ease='smooth', **dict(low, head=low['head'] + [-2, 0, 0]))
    up = turned(mod, pose(rest, spine1=(-8, 0, 0), head=(-8, 0, 0), jaw=(24, 0, 0), gillL=(0, 24, 0), gillR=(0, -24, 0)), x=-6, lift=(0.0, 0.15, 0.0))
    c.key(100, ease='smooth', **up)  # rearing out of it, the jaw open on its cry
    c.key(118, ease='smooth', **dict(up, jaw=up['jaw'] - [10, 0, 0]))
    c.key(150, ease='smooth', **rest)
    c.mark(cry=96)
    return c


def phase(sk, mod):
    """Laid over what it plays as its second phase begins (`act`)."""
    b = mod.base(sk)
    c = Clip('phase', 120, base=b)
    rest = channels(b)
    c.key(0, **rest)
    up = turned(mod, pose(rest, spine1=(-10, 0, 0), head=(-14, 0, 0), jaw=(30, 0, 0), gillL=(0, 28, 0), gillR=(0, -28, 0)), x=-8, lift=(0.0, 0.2, 0.0))
    c.key(26, ease='smooth', **up)  # reared into the thunder, crying out
    c.key(60, ease='smooth', **dict(up, jaw=up['jaw'] - [6, 0, 0], head=up['head'] + [0, 4, 0]))
    c.key(80, ease='smooth', **dict(up, jaw=up['jaw'] - [14, 0, 0], head=up['head'] + [0, -3, 0]))
    c.key(120, ease='smooth', **rest)
    c.mark(cry=24)
    return c


def made():
    return (stagger, death, arrive, phase)
