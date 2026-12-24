"""
What a triton does with his tail (docs/creature_models/tritons.md, §10; Phase 21a), on the game's own frames: the fluke brought round from behind
him low and wide; the sport of three, a slap, a roll back and a higher one, and then right over in the air with the whole tail brought down; and
the dart, arms laid back, through whoever stands there as a fish goes. His tail lashes as a man kicks, the belly leading, the trunk bent up
against it so that he sees what he strikes; the fluke comes last and bends against its own stroke (swim_trail.py), and what is left of the way to
the game's hit sphere is made up by the whole of him, for nothing holds him to the ground (swim_strike.py).
"""

from __future__ import annotations

import numpy as np

from keykit import Clip
from swim_poses import alive, bump, rest
from swim_strike import Struck
from swim_trail import Trail
from tritons_clips import MOVES
from tritons_poses import lash, lobes, tail


def spread(r, left, right, l=16.0, **more):  # noqa: E741
    """The arms thrown out against the tail: each hand moved from where it hangs."""
    return dict(hangL=r['hangL'] + left, hangR=r['hangR'] + right, curlL=(l,), **more)


def fluke(sk, mod):
    m = MOVES['triton_fluke']
    n, (h0, h1) = m['frames'], m['hit']['window']
    b = mod.base(sk)
    r = rest(b)
    c = Clip('triton_fluke', n, base=b)
    c.key(0, **r)
    # he sinks and winds away from it, the tail drawn round behind his left
    c.key(9, ease='smooth', **lash(r, 42.0, 6.0, -14.0, up=-14.0, turn=-26.0, at=(-0.03, -0.09, -0.02), curl=(4.0, 58.0, 10.0), side=(4.0, 12.0, 14.0),
                                   **spread(r, (0.03, 0.06, 0.10), (0.0, 0.02, 0.05)), **lobes(6.0)))
    c.key(16, ease='smooth', **lash(r, 104.0, -30.0, -50.0, up=-40.0, turn=-30.0, at=(0.12, -0.04, -0.12), curl=(14.0, 44.0, 26.0), side=(0.0, 8.0, 10.0),
                                    **spread(r, (0.05, 0.13, 0.02), (-0.10, 0.09, -0.02)), **lobes(14.0)))
    c.key(h0, ease='in', **lash(r, 84.0, -62.0, -74.0, up=-62.0, turn=10.0, at=(0.40, -0.10, 0.0), curl=(2.0, 6.0, 12.0),
                                **spread(r, (0.07, 0.20, -0.04), (-0.13, 0.13, -0.10)), **lobes(16.0)))
    c.key(h1, ease='linear', **lash(r, -52.0, -66.0, -78.0, up=-66.0, turn=48.0, at=(-0.38, -0.10, 0.26), curl=(-14.0, -14.0, -6.0),
                                    **spread(r, (0.10, 0.24, 0.02), (-0.04, 0.12, -0.16)), **lobes(8.0)))
    c.key(h1 + 5, ease='out', **lash(r, -84.0, -46.0, -58.0, up=-46.0, turn=52.0, at=(-0.24, -0.04, 0.12), curl=(-18.0, 4.0, -20.0),
                                     **spread(r, (0.08, 0.16, 0.06), (-0.02, 0.08, -0.08)), **lobes(-8.0)))
    c.key(h1 + 13, ease='smooth', **lash(r, -34.0, -8.0, -16.0, up=-10.0, turn=20.0, at=(-0.04, 0.03, 0.02), curl=(-16.0, 42.0, -30.0),
                                         **spread(r, (0.03, 0.05, 0.03), (0.0, 0.02, 0.0))))
    c.key(n, ease='smooth', **r)
    c.layer(alive(n, depth=0.6, seed=0.6, free='L'))
    trail = Trail(mod, sk, c)
    c.layer(trail).layer(Struck(mod, sk, c, m['hit'], 'fluke'))
    c.mark(hit0=h0, hit1=h1)
    return c


def sport(sk, mod):
    """The three, each leaving from where the one before it lets him go."""
    b = mod.base(sk)
    r = rest(b)
    m1, m2, m3 = (MOVES[k] for k in ('triton_sport', 'triton_sport_2', 'triton_sport_3'))

    # he rolls half over to his left for the joy of it and slaps from his right
    n, (h0, h1) = m1['frames'], m1['hit']['window']
    a = Clip('triton_sport', n, base=b)
    a.key(0, **r)
    a.key(8, ease='smooth', **lash(r, -34.0, 8.0, 24.0, up=16.0, turn=22.0, at=(0.03, 0.05, -0.02), curl=(2.0, 56.0, 8.0), side=(-4.0, -12.0, -14.0),
                                   **spread(r, (0.05, 0.12, 0.05), (-0.04, 0.06, 0.04)), **lobes(6.0)))
    a.key(17, ease='smooth', **lash(r, -100.0, -30.0, 56.0, up=42.0, turn=32.0, at=(-0.12, 0.05, -0.12), curl=(14.0, 44.0, 26.0),
                                    **spread(r, (0.10, 0.20, -0.02), (-0.05, 0.14, 0.02)), **lobes(14.0)))
    a.key(h0, ease='in', **lash(r, -80.0, -60.0, 78.0, up=64.0, turn=-6.0, at=(-0.36, -0.22, 0.0), curl=(2.0, 4.0, 12.0),
                                **spread(r, (0.13, 0.25, -0.08), (-0.10, 0.20, -0.06)), **lobes(16.0)))
    a.key(h1, ease='linear', **lash(r, 44.0, -62.0, 80.0, up=66.0, turn=-44.0, at=(0.34, -0.22, 0.26), curl=(-14.0, -14.0, -6.0),
                                    **spread(r, (0.03, 0.19, -0.12), (-0.12, 0.22, 0.02)), **lobes(8.0)))
    on = lash(r, 84.0, -44.0, 34.0, up=30.0, turn=-40.0, at=(0.16, -0.04, 0.06), curl=(-10.0, 20.0, 4.0),
              **spread(r, (0.08, 0.16, -0.04), (-0.08, 0.14, 0.02)), **lobes(-4.0))
    a.key(n, ease='out', **on)
    a.layer(alive(n, depth=0.5, seed=1.1, end=4, free='L'))
    swung = Trail(mod, sk, a, ends='on')
    a.layer(swung).layer(Struck(mod, sk, a, m1['hit'], 'fluke', follow=6))
    a.mark(hit0=h0, hit1=h1)

    # rolls back over his own length and slaps higher the other way, his head thrown back at it
    n, (h0, h1) = m2['frames'], m2['hit']['window']
    d = Clip('triton_sport_2', n, base=b)
    d.key(0, **on)
    d.key(8, ease='smooth', **lash(r, 112.0, -52.0, -34.0, up=-26.0, turn=-8.0, at=(0.12, 0.10, -0.12), curl=(10.0, 40.0, 26.0),
                                   **spread(r, (0.06, 0.18, 0.06), (-0.12, 0.12, -0.04)), **lobes(16.0)))
    d.key(h0, ease='in', **lash(r, 80.0, -86.0, -78.0, up=-60.0, turn=12.0, at=(0.36, 0.02, 0.0), curl=(2.0, 4.0, 12.0),
                                **spread(r, (0.10, 0.26, -0.04), (-0.12, 0.18, -0.10)), **lobes(16.0)))
    d.key(h1, ease='linear', **lash(r, -44.0, -90.0, -80.0, up=-62.0, turn=44.0, at=(-0.34, 0.02, 0.26), curl=(-14.0, -14.0, -6.0),
                                    **spread(r, (0.13, 0.30, 0.02), (-0.05, 0.16, -0.16)), **lobes(8.0)))
    off = lash(r, -70.0, -58.0, -36.0, up=-20.0, turn=40.0, at=(-0.12, 0.06, 0.04), curl=(-12.0, 26.0, -4.0),
               **spread(r, (0.10, 0.20, 0.06), (-0.03, 0.10, -0.08)), **lobes(-6.0))
    d.key(n, ease='out', **off)
    d.layer(alive(n, depth=0.4, seed=0.3, begin=4, end=4, free='L'))
    slapped = Trail(mod, sk, d, before=swung, ends='on')
    d.layer(slapped).layer(Struck(mod, sk, d, m2['hit'], 'fluke', follow=6))
    d.mark(hit0=h0, hit1=h1)

    # and right over: he draws himself together, goes head down, and the whole tail comes over after him
    n, (h0, h1) = m3['frames'], m3['hit']['window']
    e = Clip('triton_sport_3', n, base=b)
    e.key(0, **off)
    e.key(9, ease='smooth', **lash(r, -16.0, -14.0, -8.0, at=(0.0, -0.10, 0.03), curl=(-14.0, 62.0, 16.0), **spread(r, (0.05, 0.02, 0.10), (0.0, 0.0, 0.06)),
                                   **lobes(4.0)))
    tuck = dict(spine=(12.0, 0.0, 0.0), chest=(16.0, 0.0, 0.0), neck=(14.0, 0.0, 0.0), head=(20.0, 0.0, 0.0))
    e.key(18, ease='smooth', **lash(r, 0.0, 74.0, 0.0, at=(0.0, 0.16, 0.02), curl=(10.0, 48.0, 30.0), **spread(r, (0.05, 0.05, 0.09), (-0.03, 0.02, 0.10)), **lobes(10.0), **tuck))
    e.key(27, ease='linear', **lash(r, 0.0, 170.0, 0.0, at=(0.0, 0.18, 0.16), curl=(10.0, 34.0, 34.0), **spread(r, (0.06, 0.08, 0.07), (-0.05, 0.04, 0.06)), **lobes(16.0), **tuck))
    flung = dict(spine=(-6.0, 0.0, 0.0), chest=(-8.0, 0.0, 0.0), neck=(8.0, 0.0, 0.0), head=(16.0, 0.0, 0.0))
    e.key(h0, ease='linear', **lash(r, 0.0, 228.0, 0.0, at=(0.0, -0.12, 0.30), curl=(6.0, 12.0, 14.0), **spread(r, (0.14, 0.22, -0.04), (-0.12, 0.16, -0.04)), **lobes(16.0), **flung))
    e.key(h1, ease='linear', **lash(r, 0.0, 312.0, 0.0, at=(0.0, -0.30, 0.26), curl=(-14.0, -14.0, -4.0), **spread(r, (0.12, 0.26, 0.0), (-0.12, 0.20, 0.0)),
                                    spine=(10.0, 0.0, 0.0), chest=(14.0, 0.0, 0.0), neck=(14.0, 0.0, 0.0), head=(18.0, 0.0, 0.0), **lobes(6.0)))
    e.key(h1 + 6, ease='out', **lash(r, 0.0, 337.0, 0.0, at=(0.0, -0.26, 0.14), curl=(-18.0, 10.0, -22.0), **spread(r, (0.10, 0.16, 0.04), (-0.08, 0.12, 0.03)),
                                     spine=(10.0, 0.0, 0.0), chest=(12.0, 0.0, 0.0), neck=(6.0, 0.0, 0.0), head=(6.0, 0.0, 0.0), **lobes(-8.0)))
    e.key(h1 + 18, ease='smooth', **lash(r, 0.0, 366.0, 0.0, at=(0.0, 0.03, 0.02), curl=(-10.0, 62.0, -26.0), **spread(r, (0.04, 0.04, 0.0), (0.0, 0.03, 0.0)),
                                         chest=r['chest'] - [4.0, 0.0, 0.0], head=r['head'] - [6.0, -5.0, -3.0]))
    e.key(n, ease='smooth', **dict(r, swim=(0.0, 360.0, 0.0)))
    e.layer(alive(n, depth=0.6, seed=2.0, begin=4, free='L'))
    e.layer(Trail(mod, sk, e, before=slapped)).layer(Struck(mod, sk, e, m3['hit'], 'fluke', slack=0.6))
    e.mark(hit0=h0, hit1=h1)
    return [a, d, e]


def dart(sk, mod):
    """He rears back with the tail drawn up under him, lays his arms along his sides and goes."""
    m = MOVES['triton_dart']
    n, (h0, h1) = m['frames'], m['hit']['window']
    g0, g1 = m['motion']['window']
    b = mod.base(sk)
    r = rest(b)
    c = Clip('triton_dart', n, base=b)
    sides = dict(hangL=(0.13, -0.42, -0.10), hangR=(-0.15, -0.41, -0.07), elbowL=(0.7, 0.0, -0.8), elbowR=(-0.7, 0.0, -0.8), curlL=(8.0,), rollL=(10.0,))
    lie = lambda pitch, at, curl, up, **more: dict(lash(r, 0.0, pitch, 0.0, at=at, curl=curl), spine=np.array([-0.14 * up, 0.0, 0.0]),  # noqa: E731
                                                   chest=np.array([-0.24 * up, 0.0, 0.0]), neck=np.array([-0.26 * up, 0.0, 0.0]),
                                                   head=np.array([-0.36 * up, 0.0, 0.0]), **more)
    c.key(0, **r)
    c.key(12, ease='smooth', **lie(-13.0, (0.0, -0.05, -0.10), (-26.0, 74.0, 16.0), -18.0, **spread(r, (0.04, 0.06, 0.12), (0.0, 0.03, 0.05)), **lobes(6.0)))
    c.key(23, ease='smooth', **lie(-24.0, (0.0, 0.05, -0.22), (-46.0, 88.0, 34.0), -26.0, **spread(r, (0.10, 0.12, 0.02), (-0.06, 0.06, -0.02)), **lobes(16.0)))
    c.key(g0, ease='smooth', **lie(34.0, (0.0, -0.02, -0.06), (18.0, 66.0, 40.0), 34.0, **dict(sides, hangL=(0.20, -0.36, -0.12), hangR=(-0.20, -0.36, -0.08)), **lobes(18.0)))
    c.key(h0, ease='out', **lie(84.0, (0.0, -0.26, 0.24), (-16.0, -26.0, -30.0), 66.0, **sides, **lobes(-14.0)))
    c.key(42, ease='smooth', **lie(83.0, (0.0, -0.25, 0.24), (4.0, 14.0, 12.0), 62.0, **sides, **lobes(8.0)))
    c.key(h1, ease='smooth', **lie(76.0, (0.0, -0.23, 0.24), (-10.0, -14.0, -14.0), 62.0, **sides, **lobes(-6.0)))
    c.key(h1 + 9, ease='smooth', **lie(26.0, (0.0, -0.10, 0.10), (-22.0, 26.0, -16.0), 22.0, **spread(r, (0.11, 0.17, 0.06), (-0.07, 0.10, 0.02)), wristL=(-24.0, 0.0, 0.0),
                                      **lobes(-10.0)))
    c.key(h1 + 18, ease='smooth', **lie(-11.0, (0.0, 0.05, -0.05), (-26.0, 60.0, -18.0), -8.0, **spread(r, (0.06, 0.08, 0.05), (-0.02, 0.05, 0.03))))
    c.key(n, ease='smooth', **r)

    def roll(f, ch):  # he goes through turning a little about his length, as fish do
        ch.add('swim', (0.0, 0.0, 26.0 * bump((f - g0) / (h1 + 6 - g0))))
        ch.add('head', (0.0, -10.0 * bump((f - g0) / (h1 + 6 - g0)), 0.0))
    c.layer(roll)
    c.layer(alive(n, depth=0.6, seed=0.2, free='L'))
    c.layer(Trail(mod, sk, c, carry=((g0, g1), m['motion']['distance'])))
    c.layer(Struck(mod, sk, c, m['hit'], 'head', slack=0.55))
    c.mark(hit0=h0, hit1=h1)
    return c


def clips(sk, mod):
    return [fluke(sk, mod), *sport(sk, mod), dart(sk, mod)]


__all__ = ['clips', 'tail']
