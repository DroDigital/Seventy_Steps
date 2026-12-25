"""
The Mi-Go's stagger and its fall (docs/CREATURE_MODELS.md §8), on the game's frames for them. Reeling, it is knocked back off its
nipper-limbs, the wings thrown open and the feelers shaking, the ellipsoid lolling; it comes down clattering on its claws again. Dying, it
rears with its wings flung wide, then its legs give and fold in under it as a crab's do, the under-body sinks to the ground, the wings
slump out across it and the ellipsoid droops; the feelers twitch a while and are still ("it all evaporated in a few hours": the game's).
"""

from __future__ import annotations

import numpy as np

from keykit import Clip

from mi_go_kit import GAME, SIDES, base, carried, contact, quiver, reachable, wings


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = base(sk, mod)
    c = Clip('stagger', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    back = dict(rest, hips=(0.0, 0.02, -0.08), hips_rot=(-12, 4, -4), head=(-12, 8, 6), abdomen=(12, 0, 0), **wings(spread=22, sweep=10, fold=-12))
    for side in ('NL', 'NR'):
        back['foot' + side] = np.asarray(b['foot' + side], float) + [0.0, 0.14, -0.04]
        back['foot' + side + '_rot'] = (-20.0, 0.0, 0.0)
    c.key(5, ease='out', **back)
    c.key(12, ease='smooth', **dict(back, hips_rot=(-10, 6, -5), head=(-8, 12, 6)))
    down = dict(rest, hips=(0.0, -0.04, -0.02), hips_rot=(4, 0, 0), head=(6, -5, -3), **wings(spread=3, fold=8))
    c.key(19, ease='in', **down)  # down clattering on its claws
    c.key(26, ease='smooth', **dict(down, head=(4, 6, 3)))
    c.key(f, ease='smooth', **rest)

    def shake(fr, ch):
        k = max(0.0, 1.0 - abs(fr - 9) / 9.0)  # (still at its first frame: every clip begins as the stagger does)
        quiver(ch, fr / 20.0, 18.0 * k, seed=0.6, cycles=2)
    c.layer(shake)
    for side in ('ML', 'MR', 'HL', 'HR'):
        c.plant(contact(side), 0, f)
    return c.layer(reachable(mod, sk))


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = base(sk, mod)
    c = Clip('death', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    struck = dict(rest, hips=(0.0, 0.06, -0.04), hips_rot=(-14, 0, 0), head=(-14, 0, 0), abdomen=(14, 0, 0), **wings(spread=30, fold=-16, sweep=-6))
    for side in ('NL', 'NR'):
        struck['foot' + side] = np.asarray(b['foot' + side], float) + [0.0, 0.12, 0.02]
    c.key(10, ease='out', **struck)  # reared, the wings flung wide
    c.key(18, ease='smooth', **dict(struck, head=(-10, 6, 4)))
    sunk = dict(rest, hips=(0.0, -0.3, -0.02), hips_rot=(6, 4, 6), head=(26, 8, 10), abdomen=(-6, 6, 0),
                **wings(spread=34, sweep=8, fold=30, right=(28, 6, 36, 0, 0)))  # the wings slumped out across the ground
    for side in SIDES:  # the legs folded in under it, the claws drawn toward the middle as a crab's
        m = 1.0 if side[1] == 'L' else -1.0
        p = np.asarray(b['foot' + side], float)
        sunk['foot' + side] = np.array([p[0] * 0.72, 0.1, p[2] * 0.8])
        sunk['foot' + side + '_rot'] = (-40.0, 0.0, m * 20.0)
    c.key(32, ease='in', **dict(sunk, hips=(0.0, -0.18, -0.02), head=(14, 4, 4)))
    c.key(42, ease='out', **sunk)  # down on its under-body
    c.key(50, ease='smooth', **dict(sunk, hips=(0.0, -0.31, -0.02), head=(30, 8, 10)))
    c.key(60, ease='smooth', **sunk)
    c.key(f, ease='hold', **sunk)

    def twitch(fr, ch):
        if 42 <= fr <= 72:
            k = (72 - fr) / 30.0
            quiver(ch, fr / 16.0, 14.0 * k, seed=1.7, cycles=2)
    c.layer(twitch)
    for side in ('HL', 'HR', 'ML', 'MR'):
        c.plant(contact(side), 0, 12)
    return c.layer(reachable(mod, sk))
