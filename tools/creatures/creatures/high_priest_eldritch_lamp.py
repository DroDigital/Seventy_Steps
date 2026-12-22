"""
The blows of the High Priest's second body with the small clay lamp (docs/creature_models/high_priest.md; docs/CREATURE_REVIEWS.md §63;
Phase 16c, 2026-12-22). `priest_lamp` and `priest_lamp_2`: reared to its whole height, the lamp in both paws, one at either side of the
dish, drawn up and back against the mask while the hill draws itself tight, then thrust out as it lets go; the second is wound up over
its other shoulder. `priest_sweep`: the lamp in the right paw alone, the bulk swung round on its haunch with it, the left paw held out
over the floor for a counterweight, the silk dragged after. `priest_void`: it stoops as over the lip of a pit, its left paw hooked on
the edge, and what is under the mask draws in: the silk is sucked against it, the hide and the robe go in with it, till
`priest_void_burst` throws it up and the mask is blown out.

The line of light leaves the lamp's mouth on the frame it is struck: no more than 0.9 m ahead of the body's middle, 1.35 m up, held there
through the sweep, while the body goes round as the game's own arc does. Frames and windows are the game's (build/game.json).
"""

from __future__ import annotations

from math import sin

import numpy as np

import high_priest_eldritch_slid as slid
from high_priest_eldritch_kit import (
    GAME, HIPS, LEANT, ROBE, around, borne, bump, clip, cupped, drag, ease_of, ends, grown, heaved, life, lit, marked, pose, reach, rear, rolling,
    shuddering, stand, stirring, swung, through,
)

MOVES = GAME['moves']
HELD_OUT = np.array([0.0, 1.118, 0.700])  # the lamp's foot when it is struck: its mouth is 0.23 m over that and 0.18 ahead
GRASP = {'curlR': (74.0,), 'curlL': (58.0,), 'spreadL': (0.0,)}


def _both(foot, out=(0.0, 0.10, 1.0), palm=(1.0, -0.15, 0.0), elbow=(0.9, -0.5, -0.2)):
    """The lamp in both paws, its foot at `foot`."""
    return {'left': cupped(foot, out, palm, elbow), 'right': lit(foot, out, palm, elbow)}


def _brightened(ch, much):
    """The flame drawn out long, and small at its foot."""
    ch['scale_flame'] = ch.v('scale_flame', (1.0,)) * np.array([1.0 + 0.35 * much, 1.0 + 1.1 * much, 1.0 + 0.35 * much])


BETWEEN = dict(t=0.84, lean=(0, 1, 2, 2, 1, 0, 0), hips=(0.0, -0.01, 0.0), sway=2.0, twist=-3.0, look=(4, -3, 2))  # where the first thrust runs on into the second


def _between():
    more = {k: v for k, v in BETWEEN.items() if k != 't'}
    return {**rear(BETWEEN['t'], **more, **_both((-0.02, 1.20, 0.62))), **GRASP, 'at_robe': ROBE, 'root_rot': (0.0, 0.0, 0.0)}


def thrust(sk, mod):
    """The first: up from the floor, both paws to the lamp, back against the mask, and out."""
    move = MOVES['priest_lamp']
    n, at = move['frames'], move['shot']['frame']
    c = ends(clip('priest_lamp', n, 2, own=False), 0)
    c.key(12, 'smooth', **rear(0.36, (2, 2, 1, 0, 0, 2, 3), (0.0, -0.02, 0.0), 0.0, 2.0, 6.0, (6, -6, 3),
                               left=reach('L', (0.42, 0.78, 0.66), (-0.30, 0.10, 0.95), (-0.70, -0.70, 0.0), (0.95, 0.0, -0.3)),
                               right=lit((-0.16, 0.92, 0.88), palm=(0.94, -0.33, 0.0))), curlL=(10.0,), curlR=(80.0,), spreadL=(8.0,))
    c.key(24, 'smooth', **rear(0.82, sway=-1.0, twist=2.0, look=(3, 2, 0), **_both((0.0, 1.16, 0.66))), **GRASP)
    back = dict(lean=(-5, -7, -8, -9, -9, -8, -6), hips=(0.0, 0.0, -0.05))
    c.key(at - 10, 'smooth', **rear(1.0, **back, sway=-3.0, twist=5.0, look=(9, 5, -3), **_both((0.02, 1.42, 0.41), out=(0.0, 0.24, 0.97))), **GRASP)
    c.key(at - 5, 'smooth', **rear(1.0, **back, sway=-3.0, twist=6.0, look=(11, 6, -3), **_both((0.02, 1.45, 0.38), out=(0.0, 0.28, 0.96))), **GRASP)
    out = dict(lean=(1, 2, 2, 2, 1, -1, -2), hips=(0.0, -0.01, -0.02))
    c.key(at, 'in', **rear(0.86, **out, look=(-5, 0, 0), **_both(HELD_OUT)), **GRASP)
    c.key(at + 3, 'out', **rear(0.86, **out, sway=1.0, look=(-6, -1, 1), **_both(HELD_OUT + [0.0, 0.015, 0.0])), **GRASP)
    c.key(at + 8, 'smooth', **rear(0.90, (-1, -1, 0, 0, 0, 0, 0), (0.0, 0.0, -0.01), 0.0, 2.0, -2.0, (3, -3, 2),
                                   **_both((-0.01, 1.25, 0.60), out=(0.0, 0.2, 0.98))), **GRASP)
    c.key(n, 'smooth', **_between())
    life(c, 0.35, breaths=1, seed=0.2, stir=0.6)
    swung(c, ((0, 0.0), (12, -5.0), (30, 6.0), (at - 6, 10.0), (at + 1, -15.0), (at + 7, 7.0), (n, 0.0)))

    def flesh(f, ch):
        heaved(ch, through(f, ((0, 0.0), (14, -0.3), (at - 5, -1.0), (at + 1, 1.0), (at + 9, 0.2), (n, 0.0))))
        _brightened(ch, 0.35 * ease_of(f, 20, at - 6) * ease_of(f, at + 14, at + 2) + 0.9 * bump(f, at - 2, at + 1, at + 9))
        shuddering(ch, f, 0.55 * bump(f, 24, at - 5, at) + 0.4 * bump(f, at - 1, at + 2, at + 9))
        rolling(ch, 0.05 + (f - at + 7) / 16.0, 1.0 * bump(f, at - 7, at + 1, n))
    c.layer(flesh)
    return drag(c, lag=8, share=0.5)


def thrust_again(sk, mod):
    """The second: swung up over its left shoulder, the hill wrung round, and thrown out across to the same place; then down on its paw."""
    move = MOVES['priest_lamp_2']
    n, at = move['frames'], move['shot']['frame']
    c = clip('priest_lamp_2', n, 2, own=False)
    c.key(0, 'smooth', **_between())
    ends(c, n)
    wound = dict(lean=(-4, -6, -7, -7, -6, -4, -2), hips=(0.02, 0.0, -0.05))
    c.key(at - 15, 'smooth', **rear(0.98, **wound, yaw=8.0, sway=7.0, twist=20.0, look=(8, 5, 6),
                                    **_both((0.20, 1.36, 0.42), out=(0.22, 0.26, 0.94), palm=(0.96, -0.12, -0.20))), **GRASP)
    c.key(at - 6, 'smooth', **rear(1.0, **wound, yaw=10.0, sway=8.0, twist=24.0, look=(10, 6, 7),
                                   **_both((0.23, 1.40, 0.38), out=(0.26, 0.30, 0.92), palm=(0.95, -0.12, -0.24))), **GRASP)
    out = dict(lean=(1, 2, 3, 3, 1, -1, -2), hips=(-0.01, -0.02, -0.02))
    c.key(at, 'in', **rear(0.84, **out, sway=-2.0, twist=-4.0, look=(-4, 2, -2), **_both(HELD_OUT)), **GRASP)
    c.key(at + 4, 'out', **rear(0.82, **out, sway=-4.0, twist=-8.0, look=(-4, 3, -3), **_both(HELD_OUT + [-0.03, 0.0, 0.0])), **GRASP)
    c.key(at + 13, 'smooth', **rear(0.66, (1, 1, 2, 2, 1, 1, 1), (-0.01, -0.02, 0.0), 0.0, -4.0, -6.0, (5, 4, -3),
                                    left=reach('L', (0.46, 0.86, 0.62), (-0.10, -0.10, 0.99), (-0.55, -0.80, -0.10), (0.95, 0.0, -0.3)),
                                    right=lit((-0.14, 1.06, 0.76), out=(-0.05, 0.14, 0.99), palm=(0.95, -0.28, 0.0))), curlL=(8.0,), curlR=(80.0,),
                                    spreadL=(10.0,))
    c.key(at + 25, 'in', **pose(np.add(LEANT, (4, 5, 5, 4, 2, 0, -2)), np.add(HIPS, (0.04, -0.06, 0.03)), 0.0, 6.0, 3.0, (4, -4, 3),
                                left=stand('L', 0.55, 0.77, yaw=12),
                                right=borne(0.0, (-0.02, -0.05, 0.02))), curlL=(8.0,), curlR=(86.0,), spreadL=(10.0,))
    life(c, 0.35, breaths=1, seed=1.1, stir=0.6)
    swung(c, ((0, 0.0), (at - 14, 5.0), (at - 6, 8.0), (at + 1, -15.0), (at + 10, 9.0), (at + 22, -9.0), (at + 32, 5.0), (n, 0.0)))

    def flesh(f, ch):
        heaved(ch, through(f, ((0, 0.0), (at - 6, -1.0), (at + 1, 1.0), (at + 14, -0.1), (at + 27, -0.45), (n, 0.0))))
        _brightened(ch, 0.35 * ease_of(f, 4, at - 6) * ease_of(f, at + 14, at + 2) + 0.9 * bump(f, at - 2, at + 1, at + 9))
        shuddering(ch, f, 0.55 * bump(f, 8, at - 6, at) + 0.4 * bump(f, at - 1, at + 2, at + 9))
        rolling(ch, 1.05 - (f - at - 22) / 18.0, 0.9 * bump(f, at + 20, at + 28, n))
    c.layer(flesh)
    return drag(c, lag=8, share=0.5)


def sweep(sk, mod):
    """The lamp in the one paw, and the whole bulk swung round with it on its haunch, from its left to its right; the left paw is held out
    low over the floor against the weight of it, and catches it at the end; it hauls itself back round."""
    move = MOVES['priest_sweep']
    n, (a, b), (from_, to) = move['frames'], move['sweep']['window'], move['sweep']['arc']
    start, stop = -from_, -to  # (the game counts to its right; its own yaw is to its left)
    pace = (stop - start) / (b - a)
    c = ends(clip('priest_sweep', n, 2, own=False))
    side = reach('L', (0.98, 0.52, 0.10), (0.80, -0.22, 0.56), (0.02, -0.95, -0.30), (0.5, 0.6, -0.6))
    c.key(15, 'smooth', **rear(0.52, (0, 0, 1, 1, 1, 2, 2), (0.0, -0.02, 0.0), 0.0, 5.0, 8.0, (5, 10, 3),
                               left=reach('L', (0.72, 0.60, 0.44), (0.25, -0.35, 0.90), (-0.10, -0.92, -0.38), (0.8, 0.2, -0.5)),
                               right=lit((-0.10, 1.04, 0.82), out=(0.10, 0.10, 1.0))), curlR=(78.0,), curlL=(4.0,))
    wound = dict(lean=(-2, -2, -1, 0, 0, 1, 2), hips=(0.02, 0.0, -0.02))
    c.key(a - 8, 'smooth', **rear(0.80, **wound, sway=8.0, twist=16.0, look=(5, 6, 4), left=side,
                                  right=lit((0.10, 1.14, 0.66), out=(0.18, 0.10, 0.98), palm=(0.96, -0.20, -0.16))), curlR=(76.0,), curlL=(-4.0,))
    going = dict(lean=(0, 0, 0, 0, 0, 0, 0), hips=(0.03, -0.01, -0.03))
    held = lit(HELD_OUT, out=(0.0, 0.10, 1.0), palm=(0.98, -0.18, 0.0))
    c.key(a, 'in', **rear(0.80, **going, sway=5.0, twist=4.0, look=(1, -3, 2), left=side, right=held), curlR=(76.0,), curlL=(-6.0,))
    c.key((a + b) // 2, 'smooth', **rear(0.78, **going, sway=2.0, twist=-3.0, look=(0, -7, 0),
                                         left=reach('L', (1.00, 0.46, -0.02), (0.88, -0.20, 0.42), (0.04, -0.95, -0.30), (0.5, 0.6, -0.6)),
                                         right=held), curlR=(76.0,), curlL=(-8.0,))
    c.key(b, 'smooth', **rear(0.76, **going, sway=-4.0, twist=-6.0, look=(1, -5, -3),
                              left=reach('L', (0.96, 0.44, 0.10), (0.80, -0.20, 0.56), (0.02, -0.96, -0.26), (0.5, 0.6, -0.6)), right=held),
          curlR=(76.0,), curlL=(-6.0,))
    c.key(b + 11, 'smooth', **rear(0.50, (4, 5, 5, 4, 2, 1, 0), (0.05, -0.04, 0.03), 0.0, 6.0, -4.0, (6, 5, 2),
                                   left=reach('L', (0.72, 0.42, 0.52), (0.30, -0.30, 0.90), (-0.05, -0.95, -0.32), (0.8, 0.3, -0.5)),
                                   right=lit((-0.14, 1.00, 0.84), out=(-0.05, 0.10, 1.0))), curlR=(80.0,), curlL=(2.0,))
    c.key(b + 27, 'smooth', **pose(np.add(LEANT, (2, 3, 3, 2, 1, 1, 1)), np.add(HIPS, (0.03, -0.045, 0.02)), 0.0, 5.0, 8.0, (4, 9, 2),
                                   left=stand('L', 0.56, 0.76, yaw=14, up=0.03, floor=0.0),
                                   right=borne(0.0, (-0.02, -0.04, 0.0))), curlR=(86.0,), curlL=(10.0,))
    for f, ease, yaw in ((16, 'smooth', 34.0), (a - 9, 'smooth', start + 13.0), (a - 6, 'smooth', start + 12.0), (a, 'in', start),
                         (b, 'linear', stop), (b + 9, 'out', stop + 4.5 * pace), (b + 15, 'smooth', stop + 4.0 * pace), (n - 6, 'smooth', 0.0)):
        c.key(f, ease, root_rot=(0.0, yaw, 0.0))
    turned = sorted(c.keys['root_rot'], key=lambda k: k[0])
    life(c, 0.4, breaths=1, seed=2.0, stir=0.6)

    def yaw_at(f):
        from keykit import _sample
        return float(np.asarray(_sample(turned, min(max(f, 0.0), n), 0))[1])

    def flesh(f, ch):
        late = float(np.clip(yaw_at(f - 7) - yaw_at(f), -26.0, 26.0)) * ease_of(f, n, n - 14)
        ch.add('robe', (0.0, late, 0.0))
        for k in range(slid.FOLDS):
            ch.add(f'at_fold{k}', around(k) * 0.05 * abs(late) / 26.0 * (1.0 + 0.5 * sin(1.3 * k + 0.2 * f)))
            ch.add(f'at_hem{k}', around(k) * 0.06 * abs(late) / 26.0)
        going_round = ease_of(f, a - 3, a + 3) * ease_of(f, b + 8, b)
        for k in range(1, 5):  # the fall before stands out behind the way it goes, and swings past as it stops
            ch.add(f'maskF{k}', (0.0, 0.0, (1.0 if k == 1 else 0.35) * (24.0 * going_round - 13.0 * bump(f, b + 2 + k, b + 10 + k, b + 22))))
        heaved(ch, through(f, ((0, 0.0), (a - 7, -0.95), (a + 3, 0.75), (b - 4, 0.45), (b + 8, -0.35), (b + 28, -0.2), (n, 0.0))))
        grown(ch, 'flankL', 0.10 * going_round * sin(0.30 * f))
        grown(ch, 'flankR', 0.10 * going_round * sin(0.30 * f + 1.4))
        _brightened(ch, 0.35 * ease_of(f, 14, a - 6) * ease_of(f, b + 16, b) + 0.55 * going_round)
        shuddering(ch, f, 0.5 * bump(f, 20, a - 4, a + 2) + 0.3 * going_round)
        rolling(ch, ((f - a) / 30.0) % 1.3, 0.8 * going_round)
        rolling(ch, 1.05 - (f - b - 22) / 20.0, 0.8 * bump(f, b + 18, b + 28, n))
    return c.layer(flesh)


# --- the pit -------------------------------------------------------------------------------------------------------------------------------
def _over_the_pit(more=0.0):
    """Stooped over the edge of it: the left paw hooked far forward, the lamp held low, the mask bent down to look."""
    return {**pose(np.add(LEANT, (8 + more, 10 + more, 9, 6, 6, 12 + more, 14 + more)), np.add(HIPS, (0.0, -0.05, 0.06)), 0.0, 5.0, 3.0, (15, -5, 2),
                   left=stand('L', 0.52, 0.86, yaw=4),
                   right=lit((-0.40, 0.52, 0.88), out=(-0.08, 0.02, 1.0), palm=(0.95, -0.28, 0.0), elbow=(1.0, -0.2, -0.4))), 'curlL': (26.0,),
                   'spreadL': (12.0,), 'curlR': (82.0,),
            'at_robe': ROBE, 'root_rot': (0.0, 0.0, 0.0), 'morph_suck': (1.0,), 'maskF1': (15.0, 0.0, 0.0), 'maskF2': (5.0, 0.0, 0.0)}


def void(sk, mod):
    """It leans out over the lip and draws in: the breath goes in and in, the silk against what is under it, rolls of the hide running up
    into the head, the folds of the robe dragged in to it over the floor."""
    move = MOVES['priest_void']
    n, (a, b) = move['frames'], move['pull']['window']
    c = ends(clip('priest_void', n, 2, own=False), 0)
    c.key(0, 'smooth', morph_suck=(0.0,), maskF1=(0.0, 0.0, 0.0), maskF2=(0.0, 0.0, 0.0))
    c.key(11, 'smooth', **rear(0.24, (-3, -3, -2, -1, 0, -3, -4), (0.0, 0.0, -0.03), 0.0, -3.0, -4.0, (-6, 4, 0),
                               left=stand('L', 0.53, 0.78, yaw=8, pitch=-6, up=0.12),
                               right=lit((-0.36, 0.86, 0.86), out=(-0.05, 0.10, 1.0), palm=(0.95, -0.28, 0.0))), curlL=(-8.0,), spreadL=(14.0,),
                               curlR=(84.0,), morph_suck=(0.0,),
          maskF1=(-6.0, 0.0, 0.0), maskF2=(-2.0, 0.0, 0.0))
    c.key(a - 5, 'in', **{**_over_the_pit(-2.0), 'morph_suck': (0.15,), 'maskF1': (-4.0, 0.0, 0.0), 'maskF2': (2.0, 0.0, 0.0)})
    c.key(a + 8, 'smooth', **{**_over_the_pit(0.0), 'morph_suck': (0.80,)})
    c.key(56, 'smooth', **{**_over_the_pit(1.0), 'morph_suck': (0.95,)})
    c.key(n, 'smooth', **_over_the_pit(2.0))
    life(c, 0.3, breaths=1, seed=0.8, stir=0.3)

    def drawing(f, ch):
        pull = ease_of(f, a - 3, a + 12)
        heaved(ch, -1.0 * pull * (0.82 + 0.18 * sin(0.20 * f)) + 0.35 * bump(f, 0, 11, a))
        grown(ch, 'throat', 0.10 * pull * sin(0.42 * f))
        shuddering(ch, f, (0.35 + 0.55 * ease_of(f, a + 10, n)) * pull * ease_of(f, n + 3, n - 3))
        rolling(ch, ((f - a) / 19.0) % 1.15, 0.9 * pull * ease_of(f, n, n - 8))
        for k in range(slid.FOLDS):
            tug = pull * (1.0 + 0.25 * sin(0.33 * f + 0.9 * k) * ease_of(f, n, n - 6))
            ch.add(f'at_fold{k}', (-0.055 * around(k) + [0.0, -0.01, 0.03]) * tug)
            ch.add(f'at_hem{k}', (-0.045 * around(k) + [0.0, 0.0, 0.03]) * tug)
        # the flame lies over toward it
        ch.add('flame', (0.0, 0.0, 52.0 * pull))
    c.layer(drawing)
    return drag(c, lag=8, share=0.4)


def burst(sk, mod):
    """And lets it go: thrown up and back to its whole height, the mask blown out from it like a sail, the robe off the floor all round; it
    hangs there and sways, and comes down on its paw, slack."""
    move = MOVES['priest_void_burst']
    n, (a, b) = move['frames'], move['hit']['window']
    c = marked(clip('priest_void_burst', n, 2, own=False), move)
    c.key(0, 'smooth', **_over_the_pit(2.0))
    ends(c, n)
    c.key(n, 'smooth', morph_suck=(0.0,), maskF1=(0.0, 0.0, 0.0), maskF2=(0.0, 0.0, 0.0))
    c.key(a - 5, 'smooth', **_over_the_pit(5.0))
    up = dict(left=reach('L', (0.90, 0.96, 0.30), (0.62, 0.10, 0.78), (-0.05, -0.75, 0.66), (0.6, 0.1, -0.7)),
              right=lit((-0.56, 1.16, 0.50), out=(-0.22, 0.20, 0.95), palm=(0.88, -0.40, 0.12)))
    c.key(a + 2, 'snap', **rear(0.95, (-8, -9, -8, -6, -5, -8, -10), (0.0, 0.03, 0.0), 0.0, 2.0, -3.0, (-14, -3, 0), **up), curlL=(-10.0,),
          spreadL=(20.0,), curlR=(76.0,), morph_suck=(0.0,),
          maskF1=(-34.0, 0.0, 0.0), maskF2=(-14.0, 0.0, 0.0))
    c.key(b + 3, 'smooth', **rear(0.99, (-10, -11, -10, -8, -6, -8, -10), (0.0, 0.03, -0.02), 0.0, 4.0, -6.0, (-15, -6, 2), **up), curlL=(-8.0,),
          spreadL=(18.0,), curlR=(76.0,), morph_suck=(0.0,),
          maskF1=(-24.0, 0.0, 0.0), maskF2=(-10.0, 0.0, 0.0))
    c.key(31, 'smooth', **rear(0.80, (0, 1, 2, 2, 2, 3, 4), (0.0, -0.01, -0.01), 0.0, -3.0, 4.0, (7, 5, -3),
                               left=reach('L', (0.74, 0.70, 0.40), (0.22, -0.40, 0.88), (-0.12, -0.86, -0.46), (0.8, 0.0, -0.5)),
                               right=lit((-0.40, 1.04, 0.64), out=(-0.10, 0.12, 1.0), palm=(0.94, -0.32, 0.0))), curlL=(4.0,), spreadL=(10.0,),
                               curlR=(80.0,), morph_suck=(0.10,),
          maskF1=(10.0, 0.0, 0.0), maskF2=(4.0, 0.0, 0.0))
    c.key(47, 'in', **pose(np.add(LEANT, (4, 5, 5, 3, 2, 3, 3)), np.add(HIPS, (0.03, -0.06, 0.02)), 0.0, 5.0, 3.0, (9, -2, 2),
                           left=stand('L', 0.55, 0.75, yaw=12),
                           right=borne(0.0, (-0.02, -0.06, 0.0))), curlL=(10.0,), spreadL=(10.0,), curlR=(86.0,), morph_suck=(0.0,),
                           maskF1=(-8.0, 0.0, 0.0), maskF2=(-3.0, 0.0, 0.0))
    life(c, 0.35, breaths=1, seed=1.3, stir=0.6)

    def flesh(f, ch):
        out = through(f, ((0, 0.0), (a - 3, 0.0), (a + 1, 1.0), (b + 1, 1.0), (b + 7, 0.35), (b + 11, 0.55), (30, 0.10), (36, 0.0)))
        ch.add('morph_blow', out)
        heaved(ch, through(f, ((0, -0.93), (a - 4, -1.0), (a + 2, 1.0), (b + 2, 0.9), (30, 0.1), (47, -0.5), (n, 0.0))))
        flung = through(f, ((a - 3, 0.0), (a + 2, 1.0), (b + 2, 0.75), (28, -0.15), (36, 0.0)))
        first = ease_of(f, a, 0)
        for k in range(slid.FOLDS):
            ch.add(f'at_fold{k}', around(k) * (0.15 * flung - 0.055 * first) + [0.0,
                    0.07 * max(0.0, flung) * (1.0 + 0.4 * sin(1.7 * k + 0.6 * f)) - 0.01 * first, 0.03 * first])
            ch.add(f'at_hem{k}', around(k) * (0.13 * flung - 0.045 * first) + [0.0, 0.09 * max(0.0, flung) * (1.0 + 0.5 * sin(2.3 * k + 0.7 * f)),
                    0.03 * first])
        shuddering(ch, f, 1.0 * bump(f, a - 1, b, 34))
        rolling(ch, 0.05 + (f - a + 4) / 14.0, 1.0 * bump(f, a - 4, a + 3, 28))
        rolling(ch, 1.05 - (f - 45) / 16.0, 0.9 * bump(f, 43, 51, n))
        ch.add('flame', (-38.0 * bump(f, a - 3, a + 2, 26), 0.0, 52.0 * first))
        ch['scale_flame'] = ch.v('scale_flame', (1.0,)) * (1.0 - 0.55 * bump(f, a - 2, a + 2, 24))  # (all but blown out)
        stirring(ch, f / n, 1.2 * bump(f, b, 26, 44), 0.4)
    c.layer(flesh)
    return drag(c, lag=8, share=0.4)


def clips(sk, mod):
    return [make(sk, mod) for make in (thrust, thrust_again, sweep, void, burst)]
