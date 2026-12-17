"""
The Nameless City Reptile's eight blows (docs/CREATURE_MODELS.md §10; docs/creature_models/nameless_city_reptile.md; data/foeMovesLesser.ts):
- `nameless_snap`: whips head forward along the floor, alligator jaws snapping
- `nameless_tail`: plants fore-hands and spins a wide whip of its curled scaly tail across `arc=[-85, 75]`
- `nameless_rush`: flattens low and springs down the passage with jaws open and splayed fore-claws
- `nameless_rend` -> `nameless_rend_2` -> `nameless_rend_3`: delicate left human-like forehand rake, right cross-rake, twin-hand & jaw pounce
- `nameless_shard`: snatches weathered sandstone off the flagstones in `handR` and hurls it flat (`loose` on frame 44)
- `nameless_hiss`: lifts horned brow skyward and vents a dry subterranean rushing hiss (`nameless_hiss`)
"""

from __future__ import annotations

from math import cos, radians, sin

import numpy as np

from keykit import Clip

from nameless_city_reptile_clips import GAME, carried, cloth_pose, reachable, tail_pose


def _arc_pt(hit, u, scale=0.86):
    a0, a1 = hit['arc']
    ang = radians(a0 + (a1 - a0) * u)
    r = hit['reach'] * scale
    return np.array([-sin(ang) * r, hit['height'], cos(ang) * r])


def nameless_snap(sk, mod):
    mv = GAME['moves']['nameless_snap']
    f, (w0, w1) = mv['frames'], mv['hit']['window']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('nameless_snap', f, base=b)
    c.key(0, **rest)
    coil = dict(rest, hips=(0.0, -0.02, -0.10), hips_rot=(-6, 0, 0), spine=(-6, 0, 0), chest=(-8, 0, 0),
                neck=(-8, 0, 0), head=(10, 0, 0), jaw=(28, 0, 0), **tail_pose(yaw0=10, yaw1=-10))
    c.key(w0 - 5, ease='smooth', **coil)
    bite = dict(rest, hips=(0.0, 0.01, 0.28), hips_rot=(6, 0, 0), spine=(6, 0, 0), chest=(8, 0, 0),
                neck=(6, 0, 0), head=(-4, 0, 0), jaw=(2, 0, 0), **cloth_pose(pitch=8))
    c.key(w0, ease='snap', **bite)
    c.key(w1, ease='linear', **dict(bite, hips=(0.0, 0.0, 0.30), jaw=(0, 0, 0)))
    c.key(f, ease='smooth', **rest)
    c.mark(hit0=w0, hit1=w1)
    return c.layer(reachable(mod, sk))


def _rot_y(deg, v):
    a = radians(deg)
    c, s = cos(a), sin(a)
    return np.array([v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c])


_HIPS0 = np.array([0.0, 0.25, -0.28], float)


def _spun(rest, yaw_deg, shift=(0.0, 0.06, 0.26), tail_dict=None, cloth_dict=None):
    """Rotate all four limb IK targets & poles cleanly around the true hips joint while hips spins."""
    pitch = 0.0 if abs(yaw_deg) >= 359.0 else 6.0
    d = dict(rest, hips=shift, hips_rot=(pitch, yaw_deg, 0.0))
    pivot = _HIPS0 + np.array(shift, float)
    for k in ('handL', 'handR', 'footL', 'footR'):
        base_v = np.asarray(rest[k], float) - _HIPS0
        d[k] = pivot + _rot_y(yaw_deg, base_v)
    if abs(yaw_deg) < 359.0:
        d['elbowL'] = _rot_y(yaw_deg, (0.72, 0.25, -0.35))
        d['elbowR'] = _rot_y(yaw_deg, (-0.72, 0.25, -0.35))
        d['kneeL'] = _rot_y(yaw_deg, (0.65, 0.20, 0.20))
        d['kneeR'] = _rot_y(yaw_deg, (-0.65, 0.20, 0.20))
    d['handL_rot'] = (0.0, yaw_deg, 0.0)
    d['handR_rot'] = (0.0, yaw_deg, 0.0)
    d['footL_rot'] = (0.0, yaw_deg, 0.0)
    d['footR_rot'] = (0.0, yaw_deg, 0.0)
    if tail_dict:
        d.update(tail_dict)
    if cloth_dict:
        d.update(cloth_dict)
    return d


def nameless_tail(sk, mod):
    mv = GAME['moves']['nameless_tail']
    f, (w0, w1) = mv['frames'], mv['hit']['window']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('nameless_tail', f, base=b)
    c.key(0, **rest)
    # Yaw > 0 uncurls the resting +x tail straight behind hips so tailTip sweeps cleanly through [-85, 75]
    uncurl = dict(tail0=(3, 14, 0), tail1=(3, 22, 0), tail2=(3, 24, 0), tail3=(2, 20, 0), tail4=(2, 16, 0))
    c.key(8, ease='smooth', **_spun(rest, 12.0, (0.0, 0.05, 0.06), uncurl, cloth_pose(pitch=10, sway=6)))
    wm = (w0 + w1) // 2
    c.key(15, ease='smooth', **_spun(rest, -45.0, (0.0, 0.08, 0.16), uncurl, cloth_pose(pitch=12, sway=-6)))
    c.key(w0 - 5, ease='smooth', **_spun(rest, -75.0, (0.0, 0.12, 0.28), uncurl, cloth_pose(pitch=12, sway=-6)))
    c.key(w0, ease='snap', **_spun(rest, -95.0, (0.0, 0.14, 0.36), uncurl, cloth_pose(pitch=12, sway=-8)))
    c.key(w0 + (wm - w0) // 2, ease='linear', **_spun(rest, -135.0, (0.0, 0.14, 0.38), uncurl, cloth_pose(pitch=12, sway=-8)))
    c.key(wm, ease='linear', **_spun(rest, -180.0, (0.0, 0.14, 0.40), uncurl, cloth_pose(pitch=12, sway=-8)))
    c.key(wm + (w1 - wm) // 2, ease='linear', **_spun(rest, -215.0, (0.0, 0.14, 0.38), uncurl, cloth_pose(pitch=12, sway=-8)))
    c.key(w1, ease='linear', **_spun(rest, -255.0, (0.0, 0.14, 0.36), uncurl, cloth_pose(pitch=12, sway=-8)))
    c.key(w1 + 8, ease='out', **_spun(rest, -310.0, (0.0, 0.06, 0.16), cloth_dict=cloth_pose(pitch=8, sway=6)))
    c.key(f - 6, ease='smooth', **_spun(rest, -342.0, (0.0, 0.01, 0.04)))
    c.key(f, ease='smooth', **_spun(rest, -360.0, (0.0, 0.0, 0.0)))
    c.mark(hit0=w0, hit1=w1)
    return c.layer(reachable(mod, sk))


def nameless_rush(sk, mod):
    mv = GAME['moves']['nameless_rush']
    f, (w0, w1) = mv['frames'], mv['hit']['window']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('nameless_rush', f, base=b)
    c.key(0, **rest)
    crouch = dict(rest, hips=(0.0, -0.04, -0.10), hips_rot=(-8, 0, 0), spine=(-6, 0, 0), chest=(-6, 0, 0),
                  neck=(8, 0, 0), head=(8, 0, 0), jaw=(18, 0, 0),
                  handL=(0.38, 0.14, 0.40), handR=(-0.38, 0.14, 0.40), **cloth_pose(pitch=8))
    c.key(w0 - 7, ease='smooth', **crouch)
    leap = dict(rest, hips=(0.0, 0.05, 0.26), hips_rot=(8, 0, 0), spine=(6, 0, 0), chest=(6, 0, 0),
                neck=(-4, 0, 0), head=(-4, 0, 0), jaw=(22, 0, 0),
                handL=(0.38, 0.18, 0.58), handR=(-0.38, 0.18, 0.58), fingersL=(-12, 0, 0), fingersR=(-12, 0, 0),
                **tail_pose(pitch0=-8), **cloth_pose(pitch=10))
    c.key(w0, ease='snap', **leap)
    c.key(w1, ease='linear', **dict(leap, jaw=(6, 0, 0), handL=(0.36, 0.12, 0.52), handR=(-0.36, 0.12, 0.52)))
    c.key(f, ease='smooth', **rest)
    c.mark(hit0=w0, hit1=w1)
    return c.layer(reachable(mod, sk))


def _rend1_end(rest):
    return dict(
        rest, hips=(-0.10, 0.05, 0.34), hips_rot=(-2, -18, 0), spine=(0, -6, 0), chest=(4, -14, 0),
        head=(-4, 10, 0), jaw=(12, 0, 0),
        handL=np.array([-0.08, 0.32, 0.72]), elbowL=(0.76, 0.28, -0.25), fingersL=(-12, 0, 0),
        handR=np.array([-0.42, 0.10, 0.44]), **cloth_pose(pitch=10, sway=-6),
    )


def _rend2_end(rest):
    return dict(
        rest, hips=(0.10, 0.05, 0.36), hips_rot=(-2, 18, 0), spine=(0, 6, 0), chest=(4, 14, 0),
        head=(-4, -10, 0), jaw=(14, 0, 0),
        handR=np.array([0.08, 0.32, 0.72]), elbowR=(-0.76, 0.28, -0.25), fingersR=(-12, 0, 0),
        handL=np.array([0.46, 0.14, 0.52]), **tail_pose(yaw0=16, yaw1=14), **cloth_pose(pitch=10, sway=6),
    )


def nameless_rend(sk, mod):
    mv = GAME['moves']['nameless_rend']
    f, (w0, w1) = mv['frames'], mv['hit']['window']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('nameless_rend', f, base=b)
    c.key(0, **rest)
    wind = dict(rest, hips=(0.06, 0.04, 0.10), hips_rot=(-6, 14, 0), chest=(-6, 12, 0), neck=(4, -10, 0), head=(6, -12, 0),
                handL=np.array([0.52, 0.34, 0.42]), elbowL=(0.80, 0.30, -0.35), fingersL=(-20, 0, 0),
                handR=np.array([-0.40, 0.08, 0.44]), **cloth_pose(pitch=10, sway=6))
    c.key(w0 - 7, ease='smooth', **wind)
    wm = (w0 + w1) // 2
    end = _rend1_end(rest)
    c.key(w0, ease='out', **dict(wind, hips=(0.06, 0.05, 0.28), hips_rot=(-4, 8, 0), chest=(0, 6, 0),
                                 handL=np.array([0.46, 0.34, 0.62]), elbowL=(0.80, 0.28, -0.20)))
    c.key(wm, ease='linear', **dict(end, hips=(-0.02, 0.05, 0.34), hips_rot=(-2, -6, 0), chest=(2, -4, 0),
                                    handL=np.array([0.22, 0.34, 0.72]), elbowL=(0.78, 0.28, -0.22)))
    c.key(w1, ease='linear', **end)
    c.key(f, ease='smooth', **end)
    c.mark(hit0=w0, hit1=w1)
    return c.layer(reachable(mod, sk))


def nameless_rend_2(sk, mod):
    mv = GAME['moves']['nameless_rend_2']
    f, (w0, w1) = mv['frames'], mv['hit']['window']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('nameless_rend_2', f, base=b)
    start = _rend1_end(rest)
    c.key(0, **start)
    wind = dict(start, hips=(-0.06, 0.05, 0.26), hips_rot=(-4, -14, 0), spine=(0, -4, 0), chest=(2, -10, 0),
                handL=np.array([0.44, 0.14, 0.48]),
                handR=np.array([-0.52, 0.34, 0.44]), elbowR=(-0.80, 0.30, -0.35), fingersR=(-20, 0, 0))
    c.key(w0 - 7, ease='smooth', **wind)
    c.key(w0 - 3, ease='smooth', **dict(wind, hips=(-0.06, 0.05, 0.30), hips_rot=(-4, -8, 0),
                                        handR=np.array([-0.50, 0.34, 0.54])))
    wm = (w0 + w1) // 2
    end = _rend2_end(rest)
    c.key(w0, ease='out', **dict(wind, hips=(-0.06, 0.05, 0.34), hips_rot=(-4, -6, 0), chest=(2, -4, 0),
                                 handL=np.array([0.46, 0.14, 0.50]),
                                 handR=np.array([-0.46, 0.34, 0.62]), elbowR=(-0.80, 0.28, -0.20),
                                 **tail_pose(yaw0=16, yaw1=14)))
    c.key(wm, ease='linear', **dict(end, hips=(0.02, 0.05, 0.36), hips_rot=(-2, 6, 0), chest=(2, 4, 0),
                                    handR=np.array([-0.22, 0.34, 0.72]), elbowR=(-0.78, 0.28, -0.22)))
    c.key(w1, ease='linear', **end)
    c.key(f, ease='smooth', **end)
    c.mark(hit0=w0, hit1=w1)
    return c.layer(reachable(mod, sk))


def nameless_rend_3(sk, mod):
    mv = GAME['moves']['nameless_rend_3']
    f, (w0, w1) = mv['frames'], mv['hit']['window']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('nameless_rend_3', f, base=b)
    start = _rend2_end(rest)
    c.key(0, **start)
    rear = dict(rest, hips=(-0.06, 0.07, 0.14), hips_rot=(-10, 12, -4), spine=(-8, 8, -2), chest=(-8, 10, -2),
                head=(-8, -10, 4), jaw=(32, 0, 0),
                handL=(0.46, 0.24, 0.50), handR=(-0.44, 0.36, 0.48),
                elbowL=(0.80, 0.25, -0.35), elbowR=(-0.80, 0.25, -0.35),
                fingersL=(-18, 0, 0), fingersR=(-22, 0, 0),
                **tail_pose(yaw0=24, yaw1=-26, pitch0=8), **cloth_pose(pitch=12, sway=6))
    c.key(8, ease='smooth', **dict(rear, hips=(-0.04, 0.05, 0.22), handL=(0.44, 0.20, 0.50), handR=(-0.42, 0.32, 0.54)))
    c.key(w0 - 8, ease='smooth', **rear)
    pounce = dict(rest, hips=(0.04, 0.02, 0.42), hips_rot=(10, -8, 2), spine=(8, -6, 2), chest=(6, -8, 0),
                  neck=(4, 6, 0), head=(-4, 8, 0), jaw=(2, 0, 0),
                  handL=(0.44, 0.14, 0.66), handR=(-0.44, 0.22, 0.68),
                  elbowL=(0.78, 0.22, -0.25), elbowR=(-0.82, 0.26, -0.25),
                  fingersL=(-6, 0, 0), fingersR=(-12, 0, 0),
                  **tail_pose(yaw0=-20, yaw1=24, pitch0=-8), **cloth_pose(pitch=10, sway=-6))
    c.key(w0, ease='out', **pounce)
    c.key(w1, ease='linear', **dict(pounce, hips=(0.04, 0.0, 0.44), jaw=(0, 0, 0)))
    c.key(f, ease='smooth', **rest)
    c.mark(hit0=w0, hit1=w1)
    return c.layer(reachable(mod, sk))


def nameless_shard(sk, mod):
    mv = GAME['moves']['nameless_shard']
    f, lf = mv['frames'], mv['volley']['frame']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('nameless_shard', f, base=b)
    c.key(0, **rest)
    c.key(11, **rest)
    scoop = dict(rest, hips=(0.0, -0.02, 0.04), hips_rot=(4, -10, 0), spine=(6, -6, 0), chest=(6, -6, 0),
                 handR=(-0.36, 0.08, 0.52), elbowR=(-0.76, 0.28, -0.30), fingersR=(12, 0, 0), jaw=(4, 0, 0),
                 scale_shard=np.full(3, 1.0))
    c.key(16, ease='smooth', **scoop)
    wind = dict(rest, hips=(0.02, 0.08, 0.04), hips_rot=(-10, -14, 0), spine=(-6, -8, 0), chest=(-6, -10, 0),
                head=(4, 14, 0), handR=(-0.48, 0.42, 0.44), elbowR=(-0.80, 0.32, -0.35), fingersR=(18, 0, 0),
                scale_shard=np.full(3, 1.0), **cloth_pose(pitch=6, sway=-6))
    c.key(lf - 10, ease='smooth', **wind)
    mid = dict(rest, hips=(0.04, 0.12, 0.16), hips_rot=(-12, 4, 0), spine=(-6, 2, 0), chest=(-6, 4, 0),
               handR=(-0.34, 0.50, 0.64), elbowR=(-0.72, 0.28, -0.30), fingersR=(4, 0, 0),
               scale_shard=np.full(3, 1.0))
    c.key(lf - 5, ease='smooth', **mid)
    c.key(lf - 1, ease='smooth', **dict(mid, handR=(-0.16, 0.52, 0.72), scale_shard=np.full(3, 1.0)))
    fling = dict(rest, hips=(0.06, 0.14, 0.28), hips_rot=(-14, 18, 0), spine=(-8, 12, 0), chest=(-6, 12, 0),
                 head=(-2, -12, 0), handR=(-0.04, 0.54, 0.78), elbowR=(-0.55, 0.25, -0.35),
                 handL=(0.38, 0.10, 0.44), fingersR=(-20, 0, 0), scale_shard=np.full(3, 0.02),
                 **cloth_pose(pitch=6, sway=6))
    c.key(lf, ease='out', **fling)
    c.key(lf + 12, ease='out', **fling)
    c.key(f, ease='smooth', **rest)
    c.mark(loose=lf)
    return c.layer(reachable(mod, sk))


def nameless_hiss(sk, mod):
    mv = GAME['moves']['nameless_hiss']
    f, (w0, w1) = mv['frames'], mv['sanity']['window']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('nameless_hiss', f, base=b)
    c.key(0, **rest)
    coil = dict(rest, hips=(0.0, -0.02, -0.04), hips_rot=(-6, 0, 0), spine=(-6, 0, 0), chest=(-8, 0, 0),
                neck=(-10, 0, 0), head=(-8, 0, 0), jaw=(10, 0, 0), **cloth_pose(pitch=12))
    c.key(w0 - 8, ease='smooth', **coil)
    hiss = dict(rest, hips=(0.0, 0.04, 0.04), hips_rot=(-12, 0, 0), spine=(-10, 0, 0), chest=(-12, 0, 0),
                neck=(-14, 0, 0), head=(-18, 0, 0), jaw=(28, 0, 0),
                handL=(0.40, 0.14, 0.46), handR=(-0.40, 0.14, 0.46), fingersL=(-14, 0, 0), fingersR=(-14, 0, 0),
                **tail_pose(yaw0=10, yaw1=-10), **cloth_pose(pitch=16))
    c.key(w0, ease='out', **hiss)
    c.key((w0 + w1) // 2, ease='smooth', **dict(hiss, head=(-16, 10, 0), jaw=(32, 0, 0)))
    c.key(w1, ease='smooth', **dict(hiss, head=(-16, -8, 0), jaw=(26, 0, 0)))
    c.key(f, ease='smooth', **rest)
    return c.layer(reachable(mod, sk))
