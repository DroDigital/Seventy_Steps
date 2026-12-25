"""
The Thousand Young's stagger and its fall (docs/CREATURE_MODELS.md §8), on the game's frames for them. Reeling, it is knocked back off its
forehooves, the tentacles flung up and thrashing, the maw gaping; it comes down heavily again and its front sways. Dying, it rears half
up with the maw wide and every tentacle flung high, then the trunk-legs give and the bulk sinks onto its belly, the front drops to the
ground and the tentacles fall slack across its back and flanks, the last of them still twitching.
"""

from __future__ import annotations

import numpy as np

from keykit import Clip

from thousand_young_kit import GAME, all_tents, base, carried, reachable, tents, writhe


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = base(sk, mod)
    c = Clip('stagger', f, base=b)
    rest = carried(b)
    hl, hr = np.asarray(b['handL'], float), np.asarray(b['handR'], float)
    c.key(0, **rest)
    back = dict(rest, hips=(0.0, -0.02, -0.08), hips_rot=(-12, 3, -3), spine=(-2, 0, 0), chest=(-4, 4, 2), head=(-12, 8, 6), jaw=(30, 0, 0),
                **tents(tentL=(20, -10, -8), tentR=(26, -14, -10), curlL=(24, 4, -12), curlR=(18, 8, -14)))
    back['handL'], back['handR'] = hl + [0.0, 0.14, -0.04], hr + [0.0, 0.18, -0.02]
    back['handL_rot'] = back['handR_rot'] = (30.0, 0.0, 0.0)
    c.key(5, ease='out', **back)
    c.key(12, ease='smooth', **dict(back, hips_rot=(-10, 6, -4), head=(-8, 12, 6), jaw=(22, 0, 0)))
    down = dict(rest, hips=(0.0, -0.06, -0.02), hips_rot=(4, 0, 0), chest=(2, 0, 0), head=(6, -8, -4), jaw=(10, 0, 0), **tents(tentL=(-8, 0, 6), tentR=(-8, 0, 6)))  # (the curls held clear of the brow)
    c.key(19, ease='in', **down)
    c.key(26, ease='smooth', **dict(down, head=(6, 8, 4)))  # its front sways
    c.key(f, ease='smooth', **rest)

    def thrash(fr, ch):
        k = max(0.0, 1.0 - abs(fr - 9) / 9.0)  # (still at its first frame: every clip begins as the stagger does)
        writhe(ch, fr / 20.0, 10.0 * k, seed=0.6, cycles=1)
    c.layer(thrash)
    for a in ('footL', 'footR'):
        c.plant(a, 0, f)
    return c.layer(reachable(mod, sk))


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = base(sk, mod)
    c = Clip('death', f, base=b)
    rest = carried(b)
    hl, hr, fl, fr_ = (np.asarray(b[k], float) for k in ('handL', 'handR', 'footL', 'footR'))
    c.key(0, **rest)
    struck = dict(rest, hips=(0.0, 0.02, -0.04), hips_rot=(-10, 0, 0), chest=(-6, 0, 0), head=(-16, 0, 0), jaw=(44, 0, 0), **all_tents(lift=30, swing=-10, curl=-20))
    struck['handL'], struck['handR'] = hl + [0.0, 0.12, 0.0], hr + [0.0, 0.08, 0.02]
    c.key(10, ease='out', **struck)  # half up, the maw wide, every tentacle flung high
    c.key(18, ease='smooth', **dict(struck, head=(-12, 6, 4), jaw=(36, 0, 0)))
    sunk = dict(rest, hips=(0.0, -0.2, -0.02), hips_rot=(2, 0, 4), spine=(2, 0, 2), chest=(4, 0, 0), head=(12, 6, 6), jaw=(18, 0, 0),
                **tents(tentL=(-10, 6, 14), tentR=(-14, -4, 16), curlL=(14, 36, 8), curlR=(12, 40, 10)))
    sunk['handL'], sunk['handR'] = hl + [0.2, 0.0, 0.06], hr + [-0.28, 0.0, 0.04]  # the trunk-legs splay out as the bulk sinks between them
    sunk['footL'], sunk['footR'] = fl + [0.2, 0.0, -0.04], fr_ + [-0.2, 0.0, -0.02]
    sunk['metaL'] = sunk['metaR'] = np.array([50.0])
    c.key(32, ease='in', **dict(sunk, hips=(0.0, -0.12, -0.02), head=(4, 4, 2), jaw=(30, 0, 0)))
    c.key(42, ease='out', **sunk)  # down on its belly
    c.key(50, ease='smooth', **dict(sunk, hips=(0.0, -0.21, -0.02), head=(14, 6, 6)))
    c.key(60, ease='smooth', **sunk)
    c.key(f, ease='hold', **sunk)

    def twitch(fr, ch):
        if 42 <= fr <= 70:
            k = (70 - fr) / 28.0
            ch.add('tentR4', (0.0, 0.0, 14.0 * k * np.sin(fr * 0.9)))
            ch.add('curlL4', (10.0 * k * np.sin(fr * 1.1 + 1.0), 0.0, 0.0))
    c.layer(twitch)
    for a in ('handL', 'handR', 'footL', 'footR'):
        c.plant(a, 42, f)
    return c.layer(reachable(mod, sk))
