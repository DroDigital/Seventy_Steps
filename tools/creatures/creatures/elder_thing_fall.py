"""
The Elder Thing's stagger and death collapse (docs/CREATURE_MODELS.md §8; docs/creature_models/elder_thing.md):
- `stagger`: reels back on its five pseudofeet as its five serrated wings burst half-open for balance and its crinoid arms splay wide.
- `death`: shudders upright with wings flared wide, then topples sideways/forward onto its barrel with the five serrated wings half-spilled
  out of their furrows and its starfish crown resting on the ice.
"""

from __future__ import annotations

from keykit import Clip

from elder_thing_clips import GAME, arms_all, carried, feet_all, foot_pose, wings_all


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('stagger', f, base=b)
    c.key(0, **rest)
    back = dict(
        rest,
        hips=(0.0, -0.04, -0.10), hips_rot=(-12, 8, -6), belly=(-8, 4, -4), chest=(-10, 6, -4),
        neck=(-8, 8, 0), head=(-12, 12, -6),
        **wings_all(open_share=0.72),
        **arms_all(down=4.0, branch_down=6.0, tip_down=10.0),
    )
    c.key(6, ease='out', **back)
    c.key(16, ease='smooth', **dict(back, hips_rot=(-8, -8, 6), chest=(-6, -6, 6), head=(-8, -10, 6),
                                    **wings_all(open_share=0.58)))
    c.key(26, ease='smooth', **dict(rest, hips=(0.0, -0.03, 0.03), hips_rot=(6, 0, 0), **wings_all(open_share=0.24)))
    c.key(f, ease='smooth', **rest)
    return c


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('death', f, base=b)
    c.key(0, **rest)
    shudder = dict(
        rest,
        hips=(0.0, 0.02, -0.06), hips_rot=(-14, 0, 6), belly=(-8, 0, 4), chest=(-10, 0, 6),
        neck=(-10, 0, 4), head=(-16, 0, 8),
        **wings_all(open_share=0.92),
        **arms_all(down=-10.0, branch_down=0.0, tip_down=12.0),
    )
    c.key(14, ease='out', **shudder)
    tilt = dict(
        rest,
        hips=(0.08, -0.14, 0.14), hips_rot=(38, 10, 14), belly=(10, 4, 4), chest=(8, 4, 4),
        neck=(-6, 6, 4), head=(-10, 8, 6),
        **wings_all(open_share=0.75),
        **arms_all(down=12.0, branch_down=16.0, tip_down=14.0),
        **feet_all(lift=0.35, stretch=0.15),
    )
    c.key(32, ease='in', **tilt)
    down = dict(
        rest,
        hips=(0.14, -0.26, 0.34), hips_rot=(82, 16, 12), belly=(4, 4, 2), chest=(4, 4, 2),
        neck=(-6, 6, 4), head=(-8, 6, 4),
        **wings_all(open_share=0.62),  # wings half-spilled across the ground
        **arms_all(down=14.0, branch_down=14.0, tip_down=16.0),
        **{**feet_all(lift=0.25, stretch=0.30), **foot_pose(0, lift=0.05, stretch=0.45)},
    )
    c.key(48, ease='out', **down)
    c.key(58, ease='smooth', **dict(down, hips=(0.14, -0.23, 0.36), **wings_all(open_share=0.68)))
    c.key(66, ease='smooth', **down)
    c.key(f, ease='hold', **down)
    return c
