"""
The Haunter's blows (docs/CREATURE_REVIEWS.md §15, decided 2026-12-07; its sheet, docs/creature_models/haunter_of_the_dark.md), its eye
opening on each wind-up (`shows`: the model's `unseen`), its three lobes one after another:

    haunter_stoop     it stoops from the dark above: up and back on its wings, they fold, and it falls on you, the blackness first
    haunter_talon     no talons: the blackness comes down over you and the wings close about you ("Its wings ... closing about him", the
                      notes; "It is getting me", Blake's diary), and draw it up again
    haunter_snuff     "Lights out": a beat of its wings that puts out the light, and it is gone up into the dark, to fall (haunter_plunge)
    haunter_plunge    out of the dark it made: it falls, as it stooped
    haunter_foetor    "an indefinable odour" that was "the very foetor of the abyss": the heap heaves and looms, the fold under its eye
                      opens, and it wells out and sinks over the floor
    haunter_wingbeat  "a vibration as of flapping wings": one great downstroke swept round from its right to its left, both wings low
    haunter_eclipse   "the titan blur": it throws itself wide, the wings spread their full span, and its dark runs out round it

Made for the game's frame data (build/game.json): each strike's markers are its hit window, and what strikes is in the game's hit
sphere on every frame of it, the game drawing it `HOVER` up (check.py).
"""

from __future__ import annotations

from math import sin, tau

from haunter_of_the_dark_kit import MOVES, alive, beating, heap, opens, rest, smooth, wing
from keykit import Clip


def pose(at=(0.0, 0.0, 0.0), turn=(0.0, 0.0, 0.0), quiver=0.0, loom=0.0, spread=0.0, sag=0.0, wings=None, **lobes):
    return rest(**heap(at, turn, quiver, loom, spread, sag, **lobes), **wing(**(wings or {})))


def _move(name):
    m = MOVES[name]
    return m, m['frames'], (m['hit']['window'] if 'hit' in m else (None, None))


def _shudder(frames, at, until, size=1.0):
    def layer(f, ch):  # the blackness shaking as it strikes and settles
        ch.add('morph_quiver', size * (smooth(at - 6, at, f) - smooth(until - 8, until, f)) * sin(tau * f / 6.5))
    return layer


RISEN = dict(at=(0.0, 0.55, -0.4), turn=(-14.0, 0.0, 0.0), loom=0.5, wings=dict(lift=40.0, sweep=18.0, fold=-8.0, fan=10.0))
FOLDED = dict(lift=18.0, sweep=50.0, twist=-10.0, fold=40.0, fan=-12.0, curl=22.0)  # stooping: drawn back and in along its sides


def _dive(name, fall, h0, h1):
    """Up and back on its wings, the wings folding along its sides, and it falls on you, the front of the blackness first and spreading
    as it lands; it shudders, and beats up again into its place."""
    _, frames, _ = _move(name)
    c = Clip(name, frames)
    return c, [
        (fall - 6, pose(**dict(RISEN, wings=dict(lift=46.0, sweep=26.0, fold=12.0, fan=-4.0, curl=8.0))), 'smooth'),
        (fall, pose(at=(0.0, 0.4, -0.2), turn=(4.0, 0.0, 0.0), loom=0.2, wings=FOLDED)),
        (h0, pose(at=(0.0, -1.05, 0.55), turn=(26.0, 0.0, 0.0), spread=0.35, quiver=0.4, fore=(18.0, 0.0, 0.0), fore_at=(0.0, -0.12, 0.18),
                  wings=dict(lift=14.0, sweep=30.0, twist=-8.0, fold=26.0, curl=12.0)), 'in'),
        (h1, pose(at=(0.0, -1.15, 0.6), turn=(22.0, 0.0, 0.0), spread=0.55, sag=0.1, fore=(20.0, 0.0, 0.0), fore_at=(0.0, -0.16, 0.22),
                  wings=dict(lift=18.0, sweep=4.0, fold=-10.0, fan=10.0))),
        (h1 + 14, pose(at=(0.0, -0.8, 0.4), turn=(10.0, 0.0, 0.0), spread=0.4, sag=0.2, wings=dict(lift=2.0, fold=-10.0, fan=10.0))),
        (h1 + 30, pose(at=(0.0, 0.1, 0.05), loom=0.1, wings=dict(lift=30.0, sweep=-4.0, fold=10.0)), 'smooth'),
    ]


def _finish(c, keys, frames, h0=None, h1=None, beats=0, start=0):
    c.key(0, **rest()) if start == 0 else None
    for f, p, *ease in keys:
        c.key(f, *ease, **p)
    c.key(frames, 'smooth', **rest())
    if h0 is not None:
        c.mark(hit0=h0, hit1=h1).layer(_shudder(frames, h0, h1 + 24))
    c.layer(alive(frames * 2, 1.0, 0.5, frames))
    return c.layer(beating(frames, beats, 0.5, frames)) if beats else c


def stoop():
    m, frames, (h0, h1) = _move('haunter_stoop')
    fall = m['motion']['window'][0]
    c, keys = _dive('haunter_stoop', fall, h0, h1)
    keys = [(14, pose(at=(0.0, 0.25, -0.15), loom=0.3, wings=dict(lift=30.0, sweep=6.0)), 'smooth'), (fall - 16, pose(**RISEN))] + keys
    return _finish(c, keys, frames, h0, h1, beats=3)


def talon():
    """The blackness comes down over you and closes, its wings sweeping in round you from its right to its left, hot; then it draws
    itself up off you."""
    m, frames, (h0, h1) = _move('haunter_talon')
    c = Clip('haunter_talon', frames)
    keys = [
        (16, pose(at=(0.0, 0.3, -0.2), turn=(-10.0, -8.0, 0.0), loom=0.6, quiver=0.5, wings=dict(lift=34.0, sweep=10.0, fold=-14.0, fan=18.0)), 'smooth'),
        (h0 - 6, pose(at=(0.0, 0.42, -0.3), turn=(-14.0, -18.0, 0.0), loom=0.8, quiver=-0.6, wings=dict(lift=40.0, sweep=4.0, fold=-18.0, fan=22.0, curl=-6.0))),
        (h0, pose(at=(0.0, -0.95, 0.75), turn=(24.0, -30.0, 0.0), spread=0.45, fore=(22.0, 0.0, 0.0), fore_at=(0.0, -0.1, 0.2),
                  wings=dict(lift=-14.0, sweep=-56.0, fold=-4.0, fan=-12.0, curl=4.0)), 'snap'),
        (h1, pose(at=(0.0, -1.0, 0.8), turn=(26.0, 30.0, 0.0), spread=0.5, fore=(24.0, 0.0, 0.0), fore_at=(0.0, -0.12, 0.22),
                  wings=dict(lift=-16.0, sweep=-64.0, fold=-2.0, fan=-12.0, curl=6.0))),
        (h1 + 16, pose(at=(0.0, -0.6, 0.45), turn=(14.0, 6.0, 0.0), spread=0.4, quiver=0.8, wings=dict(lift=-6.0, sweep=-32.0, fold=10.0, curl=6.0))),
        (h1 + 34, pose(at=(0.0, 0.1, 0.0), loom=0.1, wings=dict(lift=24.0, sweep=4.0, fold=6.0)), 'smooth'),
    ]
    return _finish(c, keys, frames, h0, h1)


HIGH = dict(at=(0.0, 0.75, -0.5), turn=(-8.0, 0.0, 0.0), loom=0.4, wings=dict(lift=44.0, sweep=34.0, fold=26.0, fan=-8.0, curl=16.0))  # (gone up into the dark)


def snuff():
    """A great beat of its wings that puts out the light (the left first: `by: wingL`), and it is gone up into the dark."""
    m, frames, _ = _move('haunter_snuff')
    dark = m['effect']['window'][0]
    c = Clip('haunter_snuff', frames)
    c.key(0, **rest())
    c.key(12, 'smooth', **pose(at=(0.0, 0.2, 0.0), loom=0.4, wings=dict(lift=46.0, sweep=8.0, fold=-16.0, fan=20.0)))
    c.key(dark - 8, **pose(at=(0.0, 0.32, -0.05), turn=(-6.0, 0.0, 0.0), loom=0.5, quiver=0.6,
                           wings=dict(lift=52.0, sweep=4.0, fold=-20.0, fan=24.0, right=(44.0, 10.0, 0.0, -12.0, 16.0, 0.0))))
    c.key(dark, 'snap', **pose(at=(0.0, 0.55, -0.2), turn=(10.0, 0.0, 0.0), loom=0.3, quiver=-0.8,
                               wings=dict(lift=-40.0, sweep=-30.0, fold=30.0, fan=-10.0, curl=20.0, right=(-28.0, -20.0, 0.0, 20.0, -6.0, 14.0))))
    c.key(dark + 14, **pose(**HIGH))
    c.key(frames - 8, 'smooth', **pose(**HIGH))
    c.key(frames, **pose(**HIGH))
    return c.layer(alive(frames * 2, 1.0, 0.5, frames))


def plunge():
    """Out of the dark it made: from where the snuff left it, it falls, as it stooped."""
    m, frames, (h0, h1) = _move('haunter_plunge')
    fall = m['motion']['window'][0]
    c, keys = _dive('haunter_plunge', fall, h0, h1)
    c.key(0, **pose(**HIGH))
    keys = [(fall - 14, pose(**dict(HIGH, at=(0.0, 0.8, -0.55), quiver=0.4)), 'smooth')] + keys
    return _finish(c, keys, frames, h0, h1, start=1)


def foetor():
    """The heap heaves and gathers, the eye opening; the fold under its eye opens and its foetor wells out (`cloud` frame) and goes on
    welling as it sinks; the fold closes."""
    m, frames, _ = _move('haunter_foetor')
    out = m['cloud']['frame']
    c = Clip('haunter_foetor', frames)
    keys = [
        (14, pose(at=(0.0, 0.2, -0.1), loom=0.6, quiver=0.6, wings=dict(lift=28.0, sweep=14.0, fold=-10.0, fan=14.0)), 'smooth'),
        (out - 8, pose(at=(0.0, 0.3, -0.15), turn=(-10.0, 0.0, 0.0), loom=0.9, quiver=-0.8, hood=(-8.0, 0.0, 0.0), fore=(-14.0, 0.0, 0.0), fore_at=(0.0, 0.06, -0.08),
                       wings=dict(lift=34.0, sweep=20.0, fold=-14.0, fan=18.0))),
        (out, pose(at=(0.0, 0.05, 0.12), turn=(12.0, 0.0, 0.0), loom=0.3, spread=0.2, quiver=1.0, hood=(6.0, 0.0, 0.0), fore=(26.0, 0.0, 0.0), fore_at=(0.0, -0.12, 0.2),
                   wings=dict(lift=14.0, sweep=10.0, fold=10.0, curl=6.0)), 'snap'),
        (out + 26, pose(at=(0.0, -0.05, 0.1), turn=(10.0, 0.0, 0.0), spread=0.2, sag=0.1, quiver=-0.9, fore=(22.0, 0.0, 0.0), fore_at=(0.0, -0.1, 0.16),
                        wings=dict(lift=14.0, sweep=8.0, fold=10.0, curl=6.0))),
        (out + 44, pose(at=(0.0, 0.02, 0.02), sag=0.1, quiver=0.5, fore=(8.0, 0.0, 0.0), wings=dict(lift=6.0, fold=6.0)), 'smooth'),
    ]
    c = _finish(c, keys, frames)

    def welling(f, ch):  # the foetor heaves out of it in pulses
        on = smooth(out - 2, out + 4, f) * (1 - smooth(out + 34, out + 46, f))
        ch.add('fore_at', (0.0, -0.04 * on * (1 + sin(tau * f / 11.0)), 0.05 * on * (1 + sin(tau * f / 11.0))))
        ch.add('morph_spread', 0.08 * on * (1 + sin(tau * f / 11.0 + 0.8)))
    return c.layer(welling)


def wingbeat():
    """Both wings raised high and back; one great downstroke swept round low from its right to its left, the right wing down and
    forward first and the left after it, the heap thrown forward under them and leaning into each; and up."""
    m, frames, (h0, h1) = _move('haunter_wingbeat')
    c = Clip('haunter_wingbeat', frames)

    def w(lift, sweep, fold=-6.0, fan=10.0, curl=0.0):
        return (lift, sweep, 10.0, fold, fan, curl)
    keys = [
        (12, pose(at=(0.0, 0.2, -0.15), turn=(-6.0, 0.0, -4.0), loom=0.3, wings=dict(lift=40.0, sweep=26.0, fold=6.0)), 'smooth'),
        (h0 - 6, pose(at=(0.0, 0.42, -0.3), turn=(-10.0, 0.0, -6.0), loom=0.3, quiver=0.6,
                      wings=dict(lift=50.0, sweep=20.0, twist=-14.0, fold=6.0, fan=-6.0, right=(46.0, 16.0, -14.0, 4.0, -6.0, 0.0)))),
        (h0, pose(at=(0.0, -0.3, 0.2), turn=(8.0, 0.0, 10.0), wings=dict(zip(('lift', 'sweep', 'twist', 'fold', 'fan', 'curl'), w(24.0, 12.0)), right=w(-36.0, -22.0))), 'snap'),
        ((h0 + h1) // 2, pose(at=(0.0, -0.55, 0.95), turn=(14.0, 0.0, 0.0), spread=0.3, wings=dict(zip(('lift', 'sweep', 'twist', 'fold', 'fan', 'curl'), w(-30.0, -84.0))))),
        (h1, pose(at=(0.0, -0.3, 0.2), turn=(8.0, 0.0, -10.0), wings=dict(zip(('lift', 'sweep', 'twist', 'fold', 'fan', 'curl'), w(-36.0, -22.0)), right=w(-16.0, -76.0, 10.0, 0.0, 8.0)))),
        (h1 + 14, pose(at=(0.0, -0.15, 0.1), turn=(4.0, 0.0, -4.0), quiver=0.8, wings=dict(lift=-20.0, sweep=-10.0, fold=20.0, curl=14.0))),
        (h1 + 30, pose(at=(0.0, 0.05, 0.0), wings=dict(lift=24.0, sweep=4.0, fold=12.0)), 'smooth'),
    ]
    return _finish(c, keys, frames, h0, h1)


def eclipse():
    """It throws itself wide: the heap spread out and low, the wings spread to their full span and held, shaking; its dark runs out
    round it (the `marks` frame); and it draws itself in."""
    m, frames, _ = _move('haunter_eclipse')
    at = m['marks']['frame']
    c = Clip('haunter_eclipse', frames)
    wide = dict(lift=10.0, sweep=-8.0, fold=-24.0, fan=26.0, curl=-10.0)
    keys = [
        (18, pose(at=(0.0, -0.15, 0.0), sag=0.3, loom=-0.1, wings=dict(lift=6.0, sweep=30.0, fold=30.0, fan=-12.0, curl=14.0)), 'smooth'),
        (at - 10, pose(at=(0.0, -0.22, -0.05), sag=0.4, quiver=0.8, wings=dict(lift=10.0, sweep=36.0, fold=36.0, fan=-14.0, curl=16.0))),
        (at, pose(at=(0.0, 0.25, 0.0), turn=(-8.0, 0.0, 0.0), spread=0.9, loom=0.3, quiver=-1.0, wings=wide), 'snap'),
        (at + 26, pose(at=(0.0, 0.2, 0.0), turn=(-6.0, 0.0, 0.0), spread=0.8, loom=0.25, quiver=0.8, wings=dict(wide, lift=14.0))),
        (at + 44, pose(at=(0.0, 0.05, 0.0), spread=0.2, wings=dict(lift=16.0, fold=-6.0, fan=6.0)), 'smooth'),
    ]
    c = _finish(c, keys, frames)

    def shaking(f, ch):  # the full span held, shaking
        on = smooth(at, at + 4, f) * (1 - smooth(at + 26, at + 40, f))
        for k, v in wing(lift=4.0 * on * sin(tau * f / 5.0), fan=3.0 * on * sin(tau * f / 7.0)).items():
            ch.add(k, v)
        ch.add('morph_quiver', 0.6 * on * sin(tau * f / 4.0))
    return c.layer(shaking)


def shows():
    """The eye opening on each wind-up, its lobes one after another, shut again as it recovers."""
    out = {}
    for name, start, held in (('haunter_stoop', 8, None), ('haunter_talon', 6, None), ('haunter_snuff', 4, MOVES['haunter_snuff']['frames'] + 10),
                              ('haunter_foetor', 6, MOVES['haunter_foetor']['cloud']['frame'] + 30), ('haunter_wingbeat', 4, None),
                              ('haunter_eclipse', 8, MOVES['haunter_eclipse']['marks']['frame'] + 26)):
        out[name] = opens(start, held if held is not None else MOVES[name]['hit']['window'][1] + 6)
    plunge_shut = MOVES['haunter_plunge']['hit']['window'][1] + 6  # open from the snuff, which never shut it
    out['haunter_plunge'] = [(p, 0, 0, plunge_shut + 2 * i, plunge_shut + 24 + 2 * i, 1.0) for i, p in enumerate(('eye', 'eye2', 'eye3'))]
    return out


def clips(sk, mod):
    return [stoop(), talon(), snuff(), plunge(), foetor(), wingbeat(), eclipse()]
