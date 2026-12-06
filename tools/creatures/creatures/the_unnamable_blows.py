"""
The Unnamable's blows (docs/CREATURE_REVIEWS.md §8, decided 2026-12-06; its sheet, docs/creature_models/the_unnamable.md), each by the
part its tale gives it, and that part alone shown as it strikes (`shows`: the model's `unseen`):

    unnamable_engulf    the fore of the mass closing over ("gored or smothered")
    unnamable_lash      the threshing: its bulk thrown across, a split hoof and clawed hands swept round out of it
    unnamable_shriek    itself, unseen ("a piercing shriek just beside me"): nothing shows
    unnamable_boards    its threshing in the house, which brings down "loose bricks and plaster": nothing shows
    unnamable_rush      the whole of it, unseen, the cold air before it: nothing shows
    unnamable_maw       itself, as a wind ("a vortex of withering, ice-cold wind"); then its horns ("marks of horns on his chest"), thrust out
                        before it and tossed across: the harm is where they go

Made for the game's frame data (build/game.json): each strike's markers are its hit window, and what strikes is in the game's hit
sphere on every frame of it (check.py).
"""

from __future__ import annotations

import json
import os
from math import sin, tau

import numpy as np

import the_unnamable_clay as body
from keykit import Clip
from the_unnamable_clips import LUMPS, ZERO, alive, bump, smooth

HERE = os.path.dirname(os.path.abspath(__file__))
MOVES = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['the_unnamable']['moves']
LIMBS = ('hoof', 'handL', 'handR')
LEAN = 0.45  # metres the bulk is thrown toward where it threshes


def _still(*names):
    return {n: ZERO for name in names for n in (name, name + '_at')}


def engulf():
    """The fore of the heap rears and draws back, then is thrown wide and over from its right to its left, and settles, shuddering."""
    move = MOVES['unnamable_engulf']
    frames, (h0, h1) = move['frames'], move['hit']['window']
    c = Clip('unnamable_engulf', frames)
    rest = dict(_still('bulk', 'foreL', 'foreR', 'lip'), morph_gather=0.0, morph_spread=0.0, morph_quiver=0.0)
    c.key(0, **rest)
    c.key(h0 - 10, 'smooth', bulk=(-12.0, 0.0, 0.0), bulk_at=(0.0, 0.10, -0.2), foreL=(-16.0, 0.0, 6.0), foreL_at=(0.05, 0.22, -0.1), foreR=(-14.0, 0.0, -6.0),
          foreR_at=(-0.05, 0.2, -0.08), lip_at=(0.0, 0.05, -0.12), morph_gather=0.8, morph_quiver=0.3)
    c.key(h0 - 4, bulk_at=(0.0, 0.12, -0.24), morph_quiver=-0.5)
    c.key(h0, 'snap', bulk=(10.0, 0.0, 0.0), bulk_at=(0.0, -0.05, 0.22), foreR=(14.0, 0.0, 0.0), foreR_at=(-0.1, 0.1, 0.42), foreL=(4.0, 0.0, 0.0), foreL_at=(0.08, 0.2, 0.2),
          lip_at=(0.0, 0.0, 0.3), morph_gather=0.0, morph_spread=0.8, morph_quiver=0.0)
    c.key(h1, bulk_at=(0.0, -0.08, 0.26), foreR_at=(-0.02, -0.08, 0.38), foreL=(16.0, 0.0, 0.0), foreL_at=(0.0, -0.02, 0.44), morph_spread=1.0)
    c.key(h1 + 12, morph_quiver=1.0, morph_spread=0.6, foreL_at=(0.0, -0.1, 0.3), foreR_at=(0.0, -0.1, 0.26))
    c.key(h1 + 20, morph_quiver=-0.8)
    c.key(h1 + 28, morph_quiver=0.5, morph_spread=0.2)
    c.key(frames, 'smooth', **rest)
    return c.mark(hit0=h0, hit1=h1).layer(alive(frames * 2, 1.0, 0.4, frames))


def lash():
    """The threshing. The hoof and the hands are drawn back behind it; the bulk is thrown across from behind round its right to before
    it, and they are swept round out of it at arm's length; they go on round and are drawn in again."""
    move = MOVES['unnamable_lash']
    frames, (h0, h1) = move['frames'], move['hit']['window']
    arc0, arc1 = move['hit']['arc']
    c = Clip('unnamable_lash', frames)

    def swept(f):
        """How far round (degrees) the limbs have gone, how far out they are thrown (metres), and how far the bulk leans."""
        if f <= h0:
            return -28.0 * bump(4, h0 - 10, h0, f), -0.12 * bump(4, h0 - 12, h0 - 2, f) + 0.34 * smooth(h0 - 6, h0, f), smooth(h0 - 8, h0, f)
        if f <= h1:
            return (arc0 - arc1) * (f - h0) / (h1 - h0), 0.34, 1.0
        t = min(1.0, (f - h1) / (frames - 4 - h1))  # on round at the pace they struck at, slowing, home behind it again
        return (arc0 - arc1) + 180.0 * (1 - (1 - t) ** 3.6), 0.34 * (1 - smooth(h1 + 4, h1 + 22, f)), 1 - smooth(h1, h1 + 16, f)

    def thresh(f, ch):
        yaw, out, lean = swept(f)
        mid = body.way(arc0 - yaw)  # where the hit sphere is (and, before and after, where the limbs are)
        ch.add('bulk_at', tuple(LEAN * lean * mid + [0.0, -0.06 * lean, 0.0]))
        ch.add('morph_quiver', bump(h0 - 12, h0, h1 + 18, f) * sin(tau * f / 6.0))
        for limb in LIMBS:
            arc = body.LIMBS[limb][0] - yaw
            reach = out * (1.25 if limb == 'hoof' else 1.0)  # the hoof is kicked out furthest
            ch.add(limb, (0.0, yaw, 0.0))
            ch.add(limb + '_at', tuple(reach * body.way(arc)))
        for j, lump in enumerate(LUMPS[:-1]):  # the heap's lumps thrown about as it goes
            ch.add(lump + '_at', (0.0, 0.06 * lean * sin(tau * f / 9.0 + 1.7 * j), 0.0))
    c.key(0, bulk=ZERO)
    return c.mark(hit0=h0, hit1=h1).layer(thresh).layer(alive(frames * 2, 1.0, 0.3, frames))


def shriek():
    """Unseen: the heap draws up and shudders through its cry, and sinks back."""
    move = MOVES['unnamable_shriek']
    frames, (s0, s1) = move['frames'], move['sanity']['window']
    c = Clip('unnamable_shriek', frames)
    rest = dict(_still('bulk', 'top'), morph_gather=0.0)
    c.key(0, **rest)
    c.key(s0 - 4, 'smooth', bulk=(-7.0, 0.0, 0.0), bulk_at=(0.0, 0.12, -0.04), top=(-14.0, 0.0, 0.0), top_at=(0.0, 0.14, 0.0), morph_gather=0.7)
    c.key(s1 + 4, bulk=(-9.0, 0.0, 3.0), top=(-18.0, 0.0, -4.0), top_at=(0.0, 0.16, 0.02), morph_gather=0.5)
    c.key(frames, 'smooth', **rest)
    c.layer(lambda f, ch: ch.add('morph_quiver', bump(s0 - 8, s0, s1 + 14, f) * sin(tau * f / 3.5)))
    return c.mark(cry=s0).layer(alive(frames * 2, 1.0, 0.3, frames))


def bricks():
    """Its threshing in the house: the heap throws itself from side to side and down, and the bricks and plaster come away."""
    move = MOVES['unnamable_boards']
    frames, at = move['frames'], move['marks']['frame']
    c = Clip('unnamable_boards', frames)
    rest = dict(_still('bulk', 'top', 'sideL', 'sideR'), morph_sag=0.0, morph_gather=0.0)
    c.key(0, **rest)
    c.key(at - 22, 'smooth', bulk=(0.0, 0.0, 14.0), bulk_at=(-0.3, 0.06, 0.0), sideR_at=(-0.14, 0.0, 0.0), top_at=(-0.12, 0.04, 0.0))
    c.key(at - 12, bulk=(0.0, 0.0, -16.0), bulk_at=(0.32, 0.1, 0.0), sideR_at=ZERO, sideL_at=(0.16, 0.0, 0.0), top_at=(0.14, 0.08, 0.0), morph_gather=0.5)
    c.key(at - 5, bulk=(-8.0, 0.0, 4.0), bulk_at=(-0.06, 0.26, -0.05), sideL_at=ZERO, top_at=(0.0, 0.14, 0.0), morph_gather=0.8)
    c.key(at, 'in', bulk=(6.0, 0.0, 0.0), bulk_at=(0.0, -0.2, 0.04), top_at=(0.0, -0.14, 0.0), morph_gather=0.0, morph_sag=0.75)  # it comes down on the floor
    c.key(at + 14, bulk_at=(0.0, -0.12, 0.0), morph_sag=0.5)
    c.key(frames, 'smooth', **rest)
    c.layer(lambda f, ch: ch.add('morph_quiver', bump(at - 2, at + 2, at + 30, f) * sin(tau * f / 5.0)))
    return c.layer(alive(frames * 2, 1.0, 0.3, frames))


def rush():
    """The whole of it comes: it gathers low and back, then pours itself the length of the room, flattened and wide, and slumps."""
    move = MOVES['unnamable_rush']
    frames, (h0, h1), (m0, _) = move['frames'], move['hit']['window'], move['motion']['window']
    c = Clip('unnamable_rush', frames)
    rest = dict(_still('bulk', 'foreL', 'foreR', 'lip', 'back'), morph_gather=0.0, morph_spread=0.0, morph_sag=0.0)
    c.key(0, **rest)
    c.key(m0 - 8, 'smooth', bulk=(-10.0, 0.0, 0.0), bulk_at=(0.0, -0.1, -0.28), back_at=(0.0, 0.1, -0.1), morph_gather=0.9)
    c.key(m0, bulk_at=(0.0, -0.12, -0.3), morph_gather=1.0)
    c.key(h0, 'snap', bulk=(14.0, 0.0, 0.0), bulk_at=(0.0, -0.1, 0.2), foreL=(10.0, 0.0, 0.0), foreL_at=(0.0, 0.0, 0.26), foreR=(12.0, 0.0, 0.0), foreR_at=(0.0, 0.06, 0.3),
          lip_at=(0.0, 0.0, 0.32), back_at=(0.0, -0.06, -0.26), morph_gather=0.0, morph_spread=0.7)
    c.key(h1, bulk=(11.0, 0.0, 0.0), bulk_at=(0.0, -0.12, 0.22), morph_spread=0.8)
    c.key(h1 + 14, bulk=(4.0, 0.0, 0.0), bulk_at=(0.0, -0.18, 0.1), foreL_at=(0.0, -0.06, 0.1), foreR_at=(0.0, -0.04, 0.1), lip_at=(0.0, 0.0, 0.1), back_at=(0.0, -0.04, 0.1),
          morph_spread=0.3, morph_sag=0.5)
    c.key(frames, 'smooth', **rest)
    c.layer(lambda f, ch: ch.add('morph_quiver', bump(m0 - 10, h0, h1 + 20, f) * 0.8 * sin(tau * f / 5.0)))
    return c.mark(hit0=h0, hit1=h1).layer(alive(frames * 2, 1.0, 0.3, frames))


def _horns(draw):
    """The horns drawn back into it and tipped up (`draw` 1), as they stand (0), or thrust out and down at the chest (-1)."""
    return {'horns': (-14.0 * draw if draw > 0 else -30.0 * draw, 0.0, 0.0), 'horns_at': (0.0, 0.05 * draw if draw > 0 else 0.1 * draw, -0.3 * draw if draw > 0 else -0.62 * draw)}


def maw():
    """The pull: it draws in about its middle and turns on itself once, the pit its wind goes to; its horns stand out of it as it ends."""
    move = MOVES['unnamable_maw']
    frames, (p0, _) = move['frames'], move['pull']['window']
    c = Clip('unnamable_maw', frames)
    c.key(0, bulk_at=ZERO, top_at=ZERO, morph_gather=0.0, **_horns(0))
    c.key(p0, 'smooth', bulk_at=(0.0, 0.06, 0.0), top_at=(0.0, -0.08, 0.0), morph_gather=0.9)
    c.key(52, morph_gather=1.0, **_horns(0))
    c.key(frames, 'smooth', bulk_at=(0.0, 0.1, -0.12), top_at=(0.0, -0.1, 0.0), morph_gather=0.8, **_horns(1))

    def whirl(f, ch):  # one whole turn of the heap on itself, come round to where it began before the horns show
        ch.add('bulk', (0.0, 360.0 * smooth(4, 54, f), 3.0 * bump(4, 30, 54, f) * sin(tau * f / 12.0)))
        ch.add('morph_quiver', smooth(8, p0, f) * 0.7 * sin(tau * f / 6.0))
    return c.layer(whirl)


def gore():
    """Its end: the horns are thrust out before it and tossed across, from its right to its left (the game's arc), and drawn in again."""
    move = MOVES['unnamable_maw_shut']
    frames, (h0, h1) = move['frames'], move['hit']['window']
    a0, a1 = move['hit']['arc']
    c = Clip('unnamable_maw_shut', frames)
    c.key(0, bulk_at=(0.0, 0.1, -0.12), top_at=(0.0, -0.1, 0.0), morph_gather=0.8, morph_spread=0.0, **_horns(1))
    c.key(h0, 'in', bulk_at=(0.0, 0.0, 0.2), morph_gather=0.2, **_horns(-0.8))
    c.key(h1, bulk_at=(0.0, 0.04, 0.24), top_at=ZERO, morph_gather=0.0, **_horns(-0.6))
    c.key(h1 + 14, 'out', bulk_at=(0.0, 0.0, 0.1), horns=(-4.0, 0.0, 0.0), horns_at=(0.0, 0.1, 0.3))
    c.key(frames, 'smooth', bulk_at=ZERO, top_at=ZERO, morph_gather=0.0, **_horns(0))

    def toss(f, ch):  # the heap turned to carry its horns across: at the arc's start as the hit opens, at its end as it shuts, then round again
        if f <= h0:
            yaw = -a0 * smooth(0, h0, f)
        elif f <= h1:
            yaw = -a0 + (a0 - a1) * (f - h0) / (h1 - h0)
        else:
            yaw = -a1 * (1 - smooth(h1 + 2, frames - 6, f)) + 6.0 * bump(h1, h1 + 4, h1 + 12, f)  # (it runs on a little past its end)
        ch.add('bulk', (5.0 * bump(0, h0, h1 + 10, f), yaw, 0.0))
        ch.add('morph_quiver', bump(h0, h1 + 4, h1 + 30, f) * sin(tau * f / 6.0))
    return c.layer(toss).mark(hit0=h0, hit1=h1)


def shows():
    """What each blow shows of it, and when (part, in from, in by, out from, out by, how opaque): the part that strikes, come in over
    its wind-up so the blow can be read, gone as it recovers."""
    w = lambda name: MOVES[name]['hit']['window']  # noqa: E731
    (e0, e1), (l0, l1), (g0, g1) = w('unnamable_engulf'), w('unnamable_lash'), w('unnamable_maw_shut')
    end = MOVES['unnamable_maw']['frames']
    return {
        'unnamable_engulf': [(part, 4, e0 - 12, e1 + 10, e1 + 30, 1.0) for part in ('mass', 'eyesFore')],
        'unnamable_lash': [(limb, 4, l0 - 14, l1 + 4, l1 + 18, 1.0) for limb in LIMBS],
        'unnamable_maw': [('horns', end - 26, end - 8, end + 1, end + 1, 1.0)],
        'unnamable_maw_shut': [('horns', 0, 0, g1 + 14, g1 + 34, 1.0)],
    }


def clips(sk, mod):
    return [engulf(), lash(), shriek(), bricks(), rush(), maw(), gore()]
