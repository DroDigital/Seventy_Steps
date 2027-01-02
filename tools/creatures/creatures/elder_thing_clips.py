"""
The Elder Thing's carried clips (docs/CREATURE_MODELS.md §8; docs/creature_models/elder_thing.md):
- `idle`: five red-irised eye-stalks swivel independently to scan; prismatic cilia shiver; five crinoid frond-tips curl and uncurl;
  five folding wings pulse gently inside their furrows as the barrel breathes.
- `walk` & `run`: swift, assured pentaradial five-paddle stride in a pentagram stepping wave (0 -> 2 -> 4 -> 1 -> 3) with smooth barrel
  glide and counter-swaying crinoid fronds.
- `turn`: smooth pentaradial pivot on its five webbed paddles.
- `hurt_front`, `hurt_back`, `hurt_left`, `hurt_right`: brief recoil flinches with wing flare and crinoid curl.
Stagger and death are in `elder_thing_fall.py`; the six blows are in `elder_thing_blows.py`.
"""

from __future__ import annotations

import json
import os
from math import asin, atan2, cos, degrees, pi, sin, tau

import numpy as np

from keykit import Clip
from motion import wander
from rig import qmul, quat

import elder_thing_ways as ways

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['elder_thing']


def _q_to_yxz(q):
    """Quaternion (x, y, z, w) -> (rx, ry, rz) degrees matching `rig.euler` ('YXZ')."""
    x, y, z, w = q
    r02 = 2.0 * (x * z + y * w)
    r10 = 2.0 * (x * y + z * w)
    r11 = 1.0 - 2.0 * (x * x + z * z)
    r12 = 2.0 * (y * z - x * w)
    r22 = 1.0 - 2.0 * (x * x + y * y)
    rx = asin(float(np.clip(-r12, -1.0, 1.0)))
    ry = atan2(r02, r22)
    rz = atan2(r10, r11)
    return (degrees(rx), degrees(ry), degrees(rz))


def rad_rot(ang, down=0.0, yaw=0.0, roll=0.0):
    """Rotation in degrees (YXZ) for a radial limb at azimuth `ang`: +down pitches downward, +yaw swings CCW (+tdir), +roll twists."""
    q = qmul(qmul(quat((0.0, 1.0, 0.0), yaw), quat(ways.tdir(ang), down)), quat(ways.rdir(ang), roll))
    return _q_to_yxz(q)


def wing_pose(k, open_share=0.0, flutter=0.0, up=0.0):
    """All 5 bones of wing `k` (wingRoot, wingMid, wingTip, wingRibA, wingRibB): 0=pleated sleekly in furrow, 1=fanned wide. `up`: degrees the whole fan is
    lifted at its root, out of the way of the arms that swing beneath it."""
    ang = ways.FURROWS[k]
    t = float(open_share)
    # Closed (t=0): folded sleekly downward along furrow; Open (t=1): fanned dramatically upward and wide
    root_d = 20.0 * (1.0 - t) - 14.0 * t + flutter * 3.0 - up
    mid_d = 32.0 * (1.0 - t) - 10.0 * t + flutter * 4.0
    tip_d = 36.0 * (1.0 - t) - 8.0 * t + flutter * 5.0
    rib_a = 24.0 * (1.0 - t) - 4.0 * t + flutter * 3.0
    rib_b = -6.0 * (1.0 - t) + 12.0 * t + flutter * 2.0
    return {
        f'wingRoot{k}': rad_rot(ang, down=root_d),
        f'wingMid{k}': rad_rot(ang, down=mid_d),
        f'wingTip{k}': rad_rot(ang, down=tip_d),
        f'wingRibA{k}': rad_rot(ang, down=rib_a),
        f'wingRibB{k}': rad_rot(ang, down=rib_b),
    }


def wings_all(open_share=0.0, flutter=0.0, up=0.0):
    out = {}
    for k in range(5):
        out.update(wing_pose(k, open_share, flutter, up))
    return out


def arm_pose(k, down=34.0, yaw=0.0, branch_down=22.0, tip_down=18.0, branch_yaw=0.0, tip_yaw=0.0):
    """All 3 bones of crinoid arm `k`."""
    ang = ways.RIDGES[k]
    return {
        f'armStalk{k}': rad_rot(ang, down=down, yaw=yaw),
        f'armBranch{k}': rad_rot(ang, down=branch_down, yaw=branch_yaw),
        f'armTips{k}': rad_rot(ang, down=tip_down, yaw=tip_yaw),
    }


def arms_all(down=34.0, yaw=0.0, branch_down=22.0, tip_down=18.0):
    out = {}
    for k in range(5):
        out.update(arm_pose(k, down=down, yaw=yaw, branch_down=branch_down, tip_down=tip_down))
    return out


def foot_pose(k, lift=0.0, stride_yaw=0.0, stretch=0.0):
    """All 4 bones of lower muscular starfish limb `k`: lift (0..1) raises knee & curls paddle, stride_yaw swings tangentially."""
    ang = ways.RIDGES[k]
    hip_d = -26.0 * lift - 10.0 * stretch
    knee_d = 38.0 * lift + 14.0 * stretch
    ankle_d = -10.0 * lift - 4.0 * stretch
    pad_d = 12.0 * lift
    return {
        f'footHip{k}': rad_rot(ang, down=hip_d, yaw=stride_yaw),
        f'footKnee{k}': rad_rot(ang, down=knee_d),
        f'footAnkle{k}': rad_rot(ang, down=ankle_d),
        f'footPaddle{k}': rad_rot(ang, down=pad_d),
    }


def feet_all(lift=0.0, stretch=0.0):
    out = {}
    for k in range(5):
        out.update(foot_pose(k, lift=lift, stretch=stretch))
    return out


def carried(b, sk=None):
    """Every channel at the carried poised pentaradial stance: wings neatly pleated in furrows, crinoid arms folded cleanly along ridges."""
    out = dict(b)
    for n in ('belly', 'chest', 'neck', 'head', 'mouthRing', 'ciliaL', 'ciliaR', 'emitterBase', 'emitter', 'emitterRing', 'emitterTip'):
        out[n] = (0.0, 0.0, 0.0)
    for k in range(5):
        out[f'eyeStalk{k}'] = (0.0, 0.0, 0.0)
    out['hips'] = np.array([0.0, 0.0, 0.0])
    out['hips_rot'] = (0.0, 0.0, 0.0)
    out.update(wings_all(open_share=0.08))
    out.update(arms_all(down=30.0, branch_down=22.0, tip_down=16.0))
    out.update(feet_all(lift=0.0, stretch=0.0))
    # The front arm holds its device out before the belly, its mouth to the ground
    out.update(arm_pose(0, down=12.0, branch_down=18.0, tip_down=14.0))
    return out


def idle(sk, mod):
    n = 240
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('idle', n, loop=True, base=b)
    c.key(0, **rest)
    c.key(n, **rest)

    def life(f, ch):
        u = f / n
        env = sin(pi * u)  # zero at frame 0 & n so idle starts and ends on exact carried()
        breath = sin(tau * 3 * u)
        ch['hips'] = np.array([0.0, 0.008 * breath, 0.0])
        ch['belly'] = (1.2 * breath, 0.0, 0.8 * sin(tau * 2 * u))
        ch['chest'] = (-1.6 * breath, 0.0, -0.8 * sin(tau * 2 * u))
        ch['neck'] = (1.5 * breath, 3.0 * sin(tau * 2 * u), 0.0)
        ch['head'] = (-2.0 * breath, 5.0 * env * wander(u, 2, seed=1.3), 2.0 * sin(tau * 2 * u))
        ch['mouthRing'] = (4.0 * breath, 3.0 * sin(tau * 4 * u), 0.0)
        # Prismatic cilia shimmer gently
        sh = sin(tau * 8 * u)
        ch['ciliaL'] = (3.0 * sh, 0.0, 4.0 * env * cos(tau * 7 * u))
        ch['ciliaR'] = (-3.0 * sh, 0.0, -4.0 * env * cos(tau * 7 * u))
        # Five eye-stalks swivel independently to scan the surroundings
        for k, ang in enumerate(ways.RIDGES):
            w1 = env * wander(u, 3, seed=0.7 + 1.9 * k)
            w2 = env * wander(u, 4, seed=3.1 + 1.3 * k)
            ch[f'eyeStalk{k}'] = rad_rot(ang, down=10.0 * w1, yaw=18.0 * w2)
        # Five crinoid arm fronds curl & uncurl gently
        for k in range(5):
            curl = env * sin(tau * 3 * u + k * 1.25)
            d0, b0, t0 = (12.0, 18.0, 14.0) if k == 0 else (30.0, 22.0, 16.0)
            ch.update(arm_pose(k, down=d0 + 3.0 * curl, branch_down=b0 + 6.0 * curl, tip_down=t0 + 10.0 * env * cos(tau * 4 * u + k)))
        # Five wings pulse subtly inside their furrows as the central aperture breathes
        for k in range(5):
            ch.update(wing_pose(k, open_share=0.08 + 0.05 * env * (0.5 + 0.5 * breath), flutter=0.4 * env * sin(tau * 3 * u + k * 0.6)))
    c.layer(life)
    return c


def _stride_clip(name, frames, stride, lift_max, yaw_amp, lean_x, wing_open):
    def make(sk, mod):
        b = mod.base(sk)
        rest = carried(b)
        c = Clip(name, frames, loop=True, stride=stride, base=b)
        # Pentagram stepping order: 0 -> 2 -> 4 -> 1 -> 3 (keeps 3-4 webbed paddles grounded at every instant!)
        phases = (0.0, 0.6, 0.2, 0.8, 0.4)

        def step_fn(f, ch):
            u = f / frames
            a = tau * u
            ch.update(rest)
            ch['hips'] = np.array([0.015 * sin(a), -0.025 + 0.020 * cos(5.0 * a), 0.02 * sin(a)])
            ch['hips_rot'] = (lean_x, 2.5 * sin(a), 1.8 * cos(a))
            ch['belly'] = (lean_x * 0.4, -2.0 * sin(a), -1.0 * cos(a))
            ch['chest'] = (-lean_x * 0.5, 2.0 * sin(a), 0.0)
            ch['head'] = (-lean_x * 0.8, -3.0 * sin(a), 0.0)
            for k in range(5):
                ph = (u - phases[k]) % 1.0
                # Swing phase for 0..0.34, stance push for 0.34..1.0
                if ph < 0.34:
                    s = ph / 0.34
                    lift = lift_max * sin(pi * s)
                    sw = -1.0 + 2.0 * s  # -1 -> +1 along forward direction
                else:
                    s = (ph - 0.34) / 0.66
                    lift = 0.0
                    sw = 1.0 - 2.0 * s  # +1 -> -1 pushing backward
                # Project forward (+z) stepping into each radial limb's own (radial stretch, tangential yaw) components!
                ang = ways.RIDGES[k]
                # Forward (+z) dot radial = cos(ang), dot tangent = -sin(ang)
                fwd_r = cos(ang) * sw
                fwd_t = -sin(ang) * sw
                ch.update(foot_pose(k, lift=lift, stride_yaw=yaw_amp * fwd_t, stretch=0.45 * fwd_r))
                # Crinoid arms trail smoothly with swift motion (the front one held higher: its device is in it)
                d_arm = 12.0 if k == 0 else 34.0
                ch.update(arm_pose(k, down=d_arm + 4.0 * sin(a + k), branch_down=18.0 + 4.0 * cos(a + k), tip_down=16.0))
                # Wings stay sleekly folded (lifting slightly more at a run)
                ch.update(wing_pose(k, open_share=wing_open + 0.04 * sin(a + k * 0.7)))
        c.layer(step_fn)
        c.mark(paddle0=0, paddle2=int(frames * 0.2), paddle4=int(frames * 0.4), paddle1=int(frames * 0.6), paddle3=int(frames * 0.8))
        return c
    return make


walk = _stride_clip('walk', frames=40, stride=1.05, lift_max=0.65, yaw_amp=16.0, lean_x=6.0, wing_open=0.06)
run = _stride_clip('run', frames=26, stride=1.85, lift_max=0.88, yaw_amp=22.0, lean_x=11.0, wing_open=0.22)


def turn(sk, mod):
    frames, stride = 40, 0.90
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('turn', frames, loop=True, stride=stride, base=b)
    phases = (0.0, 0.6, 0.2, 0.8, 0.4)

    def pivot(f, ch):
        u = f / frames
        ch.update(rest)
        ch['hips'] = np.array([0.0, -0.015 + 0.01 * cos(5.0 * tau * u), 0.0])
        ch['head'] = (0.0, 12.0, 0.0)
        for k in range(5):
            ph = (u - phases[k]) % 1.0
            if ph < 0.34:
                s = ph / 0.34
                lift = 0.55 * sin(pi * s)
                sw = -1.0 + 2.0 * s
            else:
                s = (ph - 0.34) / 0.66
                lift = 0.0
                sw = 1.0 - 2.0 * s
            ch.update(foot_pose(k, lift=lift, stride_yaw=16.0 * sw, stretch=0.0))
    c.layer(pivot)
    c.mark(paddle0=0, paddle2=8, paddle4=16, paddle1=24, paddle3=32)
    return c


def _flinch(name, frames, peak, **at_peak):
    def make(sk, mod):
        b = mod.base(sk)
        rest = carried(b)
        c = Clip(name, frames, base=b)
        c.key(0, **rest)
        hit = dict(rest, **at_peak)
        c.key(peak, ease='out', **hit)
        c.key(int(peak + (frames - peak) * 0.55), ease='smooth', **rest)
        c.key(frames, ease='smooth', **rest)
        return c
    return make


hurt_front = _flinch(
    'hurt_front', 20, 5,
    hips=(0.0, -0.04, -0.09), hips_rot=(-9, 5, -3), belly=(-5, 4, 2), chest=(-7, -6, -3), head=(-10, 8, 4),
    **wings_all(open_share=0.42), **arms_all(down=12.0, branch_down=8.0, tip_down=10.0),
)
hurt_back = _flinch(
    'hurt_back', 20, 6,
    hips=(0.0, -0.02, 0.09), hips_rot=(8, -6, 3), belly=(5, -5, -2), chest=(7, 7, 3), head=(9, -10, -4),
    **wings_all(open_share=0.40), **arms_all(down=16.0, branch_down=10.0, tip_down=10.0),
)
hurt_left = _flinch(
    'hurt_left', 20, 5,
    hips=(-0.07, -0.03, 0.02), hips_rot=(-3, -11, -7), belly=(2, -6, -4), chest=(4, -12, -5), head=(-5, -14, -7),
    **wings_all(open_share=0.44), **arms_all(down=14.0, branch_down=10.0, tip_down=12.0),
)
hurt_right = _flinch(
    'hurt_right', 20, 6,
    hips=(0.07, -0.03, 0.02), hips_rot=(-3, 11, 7), belly=(2, 6, 4), chest=(4, 12, 5), head=(-5, 14, 7),
    **wings_all(open_share=0.44), **arms_all(down=14.0, branch_down=10.0, tip_down=12.0),
)


def clips(sk, mod):
    import elder_thing_blows as blows
    import elder_thing_fall as fall
    carried_ = [make(sk, mod) for make in (idle, walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right)]
    return carried_ + [make(sk, mod) for make in (fall.stagger, fall.death, *blows.blows())]
