"""
Stagger and death clips for the Great Race Yithian (docs/CREATURE_MODELS.md §8; docs/creature_models/yithian.md).
"""

from __future__ import annotations

from keykit import Clip

from yithian_clips import GAME, carried, claw_pose, cone_pose, neck_pose, trump_pose


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('stagger', f, base=b)
    c.key(0, **rest)
    reeling = dict(
        rest,
        hips=(0.0, 0.0, -0.06), hips_rot=(-12, 8, -5),
        **cone_pose(pitch=-18, yaw=12, roll=-8),
        **claw_pose('L', raise_deg=18, fwd_deg=-14, yaw_deg=12, jaw_open=14),
        **claw_pose('R', raise_deg=18, fwd_deg=-14, yaw_deg=-12, jaw_open=14),
        **trump_pose(pitch=-14, yaw=14, splay=12),
        **neck_pose(pitch=-18, yaw=18, roll=-10, flower_spread=12, tend_sway=14),
        morph_quiver=0.9,
    )
    c.key(8, ease='out', **reeling)
    c.key(18, ease='smooth', **dict(reeling, hips_rot=(-8, -8, 5), **cone_pose(pitch=-10, yaw=-10, roll=8),
                                    **neck_pose(pitch=-12, yaw=-16, roll=10)))
    c.key(f, ease='smooth', **rest)
    return c


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('death', f, base=b)
    c.key(0, **rest)
    convulse = dict(
        rest,
        hips=(0.0, 0.0, -0.04), hips_rot=(-14, 14, 8),
        **cone_pose(pitch=-18, yaw=16, roll=10),
        **claw_pose('L', raise_deg=26, fwd_deg=-16, yaw_deg=16, jaw_open=16),
        **claw_pose('R', raise_deg=24, fwd_deg=-16, yaw_deg=-16, jaw_open=16),
        **trump_pose(pitch=-14, splay=16),
        **neck_pose(pitch=-18, yaw=16, roll=10, flower_spread=16, tend_sway=16),
        morph_quiver=1.0,
    )
    c.key(16, ease='out', **convulse)
    collapsed = dict(
        rest,
        hips=(0.0, -0.02, 0.0), hips_rot=(12, 16, 18),
        **cone_pose(pitch=28, yaw=12, roll=16),
        **claw_pose('L', raise_deg=-40, fwd_deg=30, yaw_deg=28, jaw_open=12),
        **claw_pose('R', raise_deg=-38, fwd_deg=28, yaw_deg=-28, jaw_open=10),
        weapon=(0.0, 6.0, -10.0),
        **trump_pose(pitch=34, yaw=-12, splay=-4),
        **neck_pose(pitch=42, yaw=22, roll=18, flower_spread=-10, tend_sway=-14),
        morph_breathe=0.0, morph_quiver=0.0, morph_deflate=1.0,
    )
    c.key(48, ease='out', **collapsed)
    c.key(f, ease='hold', **collapsed)
    return c
