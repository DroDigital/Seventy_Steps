"""
The Great Race Yithian's seven attacks (docs/CREATURE_MODELS.md §10; docs/creature_models/yithian.md; data/foeMovesGreater.ts):
- `yith_bolt`: braces `clawR` forward and fires an electrical discharge bolt from its camera-like projector (`loose` on frame 42)
- `yith_beam`: trains the brass electrical lens weapon dead ahead and discharges a continuous lightning ray (`shot` on frame 54)
- `yith_nip` -> `yith_nip_2`: giant clicking right pincer (`arc=[75, -45]`) then left pincer (`arc=[-70, 60]`) snapping forward
- `yith_clamp`: opens both huge serrated pincers wide and slams them shut together in front
- `yith_arc`: elevates the camera projector and whips both stalks round in a 360-degree electrical arc discharge
- `yith_probe`: thrusts the irregular 3-eyed yellow globe forward while crown flowers flare open and crimson trumpets quiver
"""

from __future__ import annotations

import numpy as np

from keykit import Clip

from yithian_clips import GAME, carried, claw_pose, cone_pose, neck_pose, trump_pose


def yith_bolt(sk, mod):
    """Fire an electrical bolt from the brass camera weapon (`muzzle` aligned within <= 10 cm of [0, 1.938, 1.184] on frame 42)."""
    mv = GAME['moves']['yith_bolt']
    f, lf = mv['frames'], mv['volley']['frame']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('yith_bolt', f, base=b)
    c.key(0, **rest)
    brace = dict(
        rest,
        hips=(0.06, 0.0, 0.04), hips_rot=(6, 12, 0),
        **cone_pose(pitch=10, yaw=12),
        **claw_pose('L', raise_deg=-8, fwd_deg=18, yaw_deg=-12, jaw_open=6),
        **claw_pose('R', raise_deg=-18, fwd_deg=26, yaw_deg=24, jaw_open=10),
        weapon=(0.0, 0.0, 0.0),
        **trump_pose(pitch=-8, splay=6),
        **neck_pose(pitch=-8, yaw=-10, flower_spread=8, tend_sway=8),
        morph_breathe=0.8,
    )
    c.key(lf - 14, ease='smooth', **brace)
    # Aim weapon straight onto launch [0.0, 1.938, 1.184] on frame 42
    aim = dict(
        rest,
        hips=(-0.02, 0.04, -0.14), hips_rot=(4, 9, 0),
        **cone_pose(pitch=5, yaw=8),
        **claw_pose('L', raise_deg=-8, fwd_deg=18, yaw_deg=-12, jaw_open=6),
        **claw_pose('R', raise_deg=-22, fwd_deg=10, yaw_deg=30, jaw_open=10),
        weapon=(0.0, 0.0, 0.0),
        **trump_pose(pitch=-6, splay=8),
        **neck_pose(pitch=-6, yaw=-18, flower_spread=12, tend_sway=10),
        morph_quiver=0.9,
    )
    c.key(lf, ease='out', **aim)
    recoil = dict(aim, hips=(-0.02, 0.02, -0.18), hips_rot=(0, 6, 0),
                  **claw_pose('R', raise_deg=-14, fwd_deg=6, yaw_deg=24, jaw_open=10), morph_quiver=1.0)
    c.key(lf + 10, ease='out', **recoil)
    c.key(f, ease='smooth', **rest)
    c.mark(loose=lf)
    return c


def yith_beam(sk, mod):
    """Braced camera projector aims squarely ahead and discharges a continuous lightning beam (`shot` frame 54)."""
    mv = GAME['moves']['yith_beam']
    f, sf = mv['frames'], mv['shot']['frame']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('yith_beam', f, base=b)
    c.key(0, **rest)
    charge = dict(
        rest,
        hips=(0.08, 0.0, 0.04), hips_rot=(8, 12, 0),
        **cone_pose(pitch=8, yaw=14),
        **claw_pose('L', raise_deg=-12, fwd_deg=24, yaw_deg=-14, jaw_open=8),
        **claw_pose('R', raise_deg=-20, fwd_deg=22, yaw_deg=24, jaw_open=10),
        **trump_pose(pitch=-10, splay=10),
        **neck_pose(pitch=-6, yaw=-18, flower_spread=14, tend_sway=10),
        morph_breathe=0.9, morph_quiver=0.6,
    )
    c.key(sf - 18, ease='smooth', **charge)
    fire = dict(
        charge,
        hips=(0.14, 0.0, 0.14), hips_rot=(12, 16, 0),
        **cone_pose(pitch=14, yaw=16),
        **claw_pose('R', raise_deg=-22, fwd_deg=20, yaw_deg=26, jaw_open=10),
        morph_quiver=1.0,
    )
    c.key(sf, ease='out', **fire)
    c.key(sf + 14, ease='linear', **dict(fire, hips=(0.10, 0.0, 0.08), morph_quiver=0.7))
    c.key(f, ease='smooth', **rest)
    return c


def _nip1_end(rest):
    return dict(
        rest,
        hips=(0.10, 0.0, 0.24), hips_rot=(18, 28, -4),
        **cone_pose(pitch=26, yaw=24),
        **claw_pose('L', raise_deg=-8, fwd_deg=-16, yaw_deg=-18, jaw_open=8),
        **claw_pose('R', raise_deg=-36, fwd_deg=42, yaw_deg=24, jaw_open=8),
        **trump_pose(pitch=-14, splay=8),
        **neck_pose(pitch=-12, yaw=-32, tend_sway=10),
        morph_quiver=0.7,
    )


def _nip2_end(rest):
    return dict(
        rest,
        hips=(-0.18, 0.0, 0.26), hips_rot=(12, -30, 0),
        **cone_pose(pitch=14, yaw=-26),
        **claw_pose('L', raise_deg=-22, fwd_deg=28, yaw_deg=-28, jaw_open=2),
        **claw_pose('R', raise_deg=-8, fwd_deg=-16, yaw_deg=18, jaw_open=10),
        **trump_pose(pitch=-10, splay=8),
        **neck_pose(pitch=-10, yaw=30, tend_sway=10),
        morph_quiver=0.7,
    )


def yith_nip(sk, mod):
    """Right giant clicking pincer sweeps wide right-to-left (`arc=[75, -45]`) and snaps shut."""
    mv = GAME['moves']['yith_nip']
    f, (w0, w1) = mv['frames'], mv['hit']['window']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('yith_nip', f, base=b)
    c.key(0, **rest)
    wind = dict(
        rest,
        hips=(-0.12, 0.0, 0.02), hips_rot=(6, -34, 4),
        **cone_pose(pitch=10, yaw=-26),
        **claw_pose('R', raise_deg=-18, fwd_deg=16, yaw_deg=-32, jaw_open=16),
        **claw_pose('L', raise_deg=-6, fwd_deg=-12, yaw_deg=-14, jaw_open=8),
        **neck_pose(pitch=-4, yaw=30),
    )
    c.key(w0 - 6, ease='smooth', **wind)
    wm = (w0 + w1) // 2
    end = _nip1_end(rest)
    c.key(w0, ease='snap', **dict(wind, hips=(-0.16, 0.0, 0.16), hips_rot=(16, -24, 0),
                                  **cone_pose(pitch=24, yaw=-20),
                                  **claw_pose('R', raise_deg=-34, fwd_deg=34, yaw_deg=-22, jaw_open=14)))
    c.key(wm, ease='linear', **dict(end, hips=(0.0, 0.0, 0.28), hips_rot=(20, 6, 0),
                                    **cone_pose(pitch=28, yaw=4),
                                    **claw_pose('R', raise_deg=-40, fwd_deg=44, yaw_deg=4, jaw_open=8)))
    c.key(w1, ease='linear', **end)
    c.key(f, ease='smooth', **end)
    c.mark(hit0=w0, hit1=w1)
    return c


def yith_nip_2(sk, mod):
    """Left giant pincer sweeps left-to-right (`arc=[-70, 60]`) directly from `yith_nip`."""
    mv = GAME['moves']['yith_nip_2']
    f, (w0, w1) = mv['frames'], mv['hit']['window']
    b = mod.base(sk)
    rest = carried(b)
    start = _nip1_end(rest)
    c = Clip('yith_nip_2', f, base=b)
    c.key(0, **start)
    wind = dict(
        start,
        hips=(0.14, 0.0, 0.16), hips_rot=(8, 30, -4),
        **cone_pose(pitch=10, yaw=22),
        **claw_pose('L', raise_deg=-14, fwd_deg=16, yaw_deg=32, jaw_open=16),
        **claw_pose('R', raise_deg=-8, fwd_deg=-14, yaw_deg=16, jaw_open=10),
        **neck_pose(pitch=-4, yaw=-26),
    )
    c.key(w0 - 6, ease='smooth', **wind)
    wm = (w0 + w1) // 2
    end = _nip2_end(rest)
    c.key(w0, ease='snap', **dict(wind, hips=(0.18, 0.0, 0.24), hips_rot=(12, 32, 0),
                                  **cone_pose(pitch=14, yaw=26),
                                  **claw_pose('L', raise_deg=-22, fwd_deg=26, yaw_deg=28, jaw_open=14)))
    c.key(wm, ease='linear', **dict(end, hips=(0.0, 0.0, 0.34), hips_rot=(12, -4, 0),
                                    **cone_pose(pitch=16, yaw=-4),
                                    **claw_pose('L', raise_deg=-24, fwd_deg=30, yaw_deg=-8, jaw_open=6)))
    c.key(w1, ease='linear', **end)
    c.key(f, ease='smooth', **rest)
    c.mark(hit0=w0, hit1=w1)
    return c


def yith_clamp(sk, mod):
    """Spreads both colossal pincer stalks wide, pitches cone forward, and snaps both claws shut ahead."""
    mv = GAME['moves']['yith_clamp']
    f, (w0, w1) = mv['frames'], mv['hit']['window']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('yith_clamp', f, base=b)
    c.key(0, **rest)
    wide = dict(
        rest,
        hips=(0.0, 0.0, -0.06), hips_rot=(-6, 0, 0),
        **cone_pose(pitch=-10),
        **claw_pose('L', raise_deg=12, fwd_deg=10, yaw_deg=28, jaw_open=16),
        **claw_pose('R', raise_deg=12, fwd_deg=10, yaw_deg=-28, jaw_open=16),
        **trump_pose(pitch=-8, splay=10),
        **neck_pose(pitch=8, flower_spread=12, tend_sway=10),
        morph_breathe=1.0,
    )
    c.key(w0 - 8, ease='smooth', **wide)
    shut = dict(
        rest,
        hips=(0.0, 0.0, 0.32), hips_rot=(12, 0, 0),
        **cone_pose(pitch=16),
        **claw_pose('L', raise_deg=-22, fwd_deg=30, yaw_deg=-10, jaw_open=0),
        **claw_pose('R', raise_deg=-22, fwd_deg=30, yaw_deg=10, jaw_open=6),
        **trump_pose(pitch=-12, splay=6),
        **neck_pose(pitch=-10, flower_spread=6, tend_sway=12),
        morph_quiver=0.9,
    )
    c.key(w0, ease='snap', **shut)
    c.key(w1, ease='linear', **dict(shut, hips=(0.0, 0.0, 0.34)))
    c.key(f, ease='smooth', **rest)
    c.mark(hit0=w0, hit1=w1)
    return c


def yith_arc(sk, mod):
    """360-degree shock discharge from weapon & wide-sweeping stalks (`reach=0, rad=2.54`)."""
    mv = GAME['moves']['yith_arc']
    f, (w0, w1) = mv['frames'], mv['hit']['window']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('yith_arc', f, base=b)
    c.key(0, **rest)
    coil = dict(
        rest,
        hips=(0.0, -0.02, -0.04), hips_rot=(-8, 0, 0),
        **cone_pose(pitch=-10),
        **claw_pose('L', raise_deg=18, fwd_deg=-10, yaw_deg=24, jaw_open=12),
        **claw_pose('R', raise_deg=20, fwd_deg=-10, yaw_deg=-24, jaw_open=12),
        **trump_pose(pitch=-10, splay=14),
        **neck_pose(pitch=10, flower_spread=16, tend_sway=14),
        morph_breathe=1.0, morph_quiver=0.7,
    )
    c.key(w0 - 10, ease='smooth', **coil)
    burst = dict(
        rest,
        hips=(0.0, 0.02, 0.06), hips_rot=(6, 0, 0),
        **cone_pose(pitch=8),
        **claw_pose('L', raise_deg=6, fwd_deg=24, yaw_deg=-28, jaw_open=14),
        **claw_pose('R', raise_deg=6, fwd_deg=24, yaw_deg=28, jaw_open=14),
        **trump_pose(pitch=8, splay=16),
        **neck_pose(pitch=-6, flower_spread=18, tend_sway=18),
        morph_quiver=1.0, morph_ripple=0.8,
    )
    c.key(w0, ease='out', **burst)
    c.key(w1, ease='linear', **dict(burst, hips_rot=(6, -12, 0)))
    c.key(f, ease='smooth', **rest)
    c.mark(hit0=w0, hit1=w1)
    return c


def yith_probe(sk, mod):
    """Telepathic temporal gaze: extends 3-eyed yellow globe forward while crown flowers bloom and crimson trumpets pulse."""
    mv = GAME['moves']['yith_probe']
    f, (w0, w1) = mv['frames'], mv['sanity']['window']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('yith_probe', f, base=b)
    c.key(0, **rest)
    draw = dict(
        rest,
        hips_rot=(-4, 0, 0),
        **cone_pose(pitch=-4),
        **claw_pose('L', raise_deg=14, fwd_deg=6, yaw_deg=16, jaw_open=12),
        **claw_pose('R', raise_deg=14, fwd_deg=6, yaw_deg=-16, jaw_open=12),
        **trump_pose(pitch=8, splay=12),
        **neck_pose(pitch=6, flower_spread=10, tend_sway=8),
    )
    c.key(w0 - 10, ease='smooth', **draw)
    stare = dict(
        draw,
        hips=(0.0, 0.0, 0.12), hips_rot=(6, 0, 0),
        **cone_pose(pitch=8),
        **neck_pose(pitch=22, yaw=0, flower_spread=20, tend_sway=12),
        **trump_pose(pitch=14, splay=18),
        morph_quiver=0.9,
    )
    c.key(w0, ease='out', **stare)
    c.key((w0 + w1) // 2, ease='smooth', **dict(stare, **neck_pose(pitch=24, yaw=12, flower_spread=22, tend_sway=-12)))
    c.key(w1, ease='smooth', **dict(stare, **neck_pose(pitch=22, yaw=-12, flower_spread=18, tend_sway=12)))
    c.key(f, ease='smooth', **rest)
    return c
