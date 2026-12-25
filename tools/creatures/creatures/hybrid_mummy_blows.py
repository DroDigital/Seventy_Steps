"""
The Hybrid Mummy's seven attacks (docs/CREATURE_MODELS.md §10; docs/creature_models/hybrid_mummy.md; data/foeMovesLesser.ts):
- `mummy_snap`: cranes stitched crocodile skull forward in a quick biting snap
- `mummy_slam`: locks both rigid bandaged arms stiffly overhead and crashes down onto the front
- `mummy_grab`: spreads rigid elbows wide and lunges forward to lock prey in an unblockable priest-grip
- `mummy_swipe` -> `mummy_swipe_2`: stiff wooden right forearm club followed by left forearm return sweep
- `mummy_urn`: raises and heaves a clay funerary offering jar (`loose` on frame 44)
- `mummy_groan`: cranks crocodile jaws open toward the vault ceiling and emits a hollow echoing groan (`mummy_groan`)
"""

from __future__ import annotations

from math import radians, sin, cos

import numpy as np

from keykit import Clip

from hybrid_mummy_clips import GAME, carried, reachable, wraps_pose


def _arc_pt(hit, u, scale=0.84):
    a0, a1 = hit['arc']
    ang = radians(a0 + (a1 - a0) * u)
    r = hit['reach'] * scale
    return np.array([-sin(ang) * r, hit['height'], cos(ang) * r])


def mummy_snap(sk, mod):
    mv = GAME['moves']['mummy_snap']
    f, (w0, w1) = mv['frames'], mv['hit']['window']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('mummy_snap', f, base=b)
    c.key(0, **rest)
    coil = dict(rest, hips=(0.0, -0.02, -0.08), hips_rot=(-6, 0, 0), belly=(-4, 0, 0), chest=(-6, 0, 0),
                neck=(-8, 0, 0), head=(10, 0, 0), jaw=(28, 0, 0),
                handL=(0.56, 1.32, 0.16), handR=(-0.56, 1.32, 0.16), **wraps_pose(pitch=6))
    c.key(w0 - 5, ease='smooth', **coil)
    bite = dict(rest, hips=(0.0, -0.02, 0.24), hips_rot=(12, 0, 0), belly=(10, 0, 0), chest=(12, 0, 0),
                neck=(10, 0, 0), head=(-6, 0, 0), jaw=(2, 0, 0),
                handL=(0.56, 1.26, 0.26), handR=(-0.56, 1.26, 0.26), **wraps_pose(pitch=14))
    c.key(w0, ease='snap', **bite)
    c.key(w1, ease='linear', **dict(bite, hips=(0.0, -0.02, 0.28), jaw=(0, 0, 0)))
    c.key(f, ease='smooth', **rest)
    c.mark(hit0=w0, hit1=w1)
    return c.layer(reachable(mod, sk))


def mummy_slam(sk, mod):
    mv = GAME['moves']['mummy_slam']
    f, (w0, w1), hit = mv['frames'], mv['hit']['window'], mv['hit']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('mummy_slam', f, base=b)
    c.key(0, **rest)
    tgt = _arc_pt(hit, 0.5, 0.85)
    raise_up = dict(rest, hips=(0.0, -0.02, -0.06), hips_rot=(-10, 0, 0), spine=(-4, 0, 0), chest=(-8, 0, 0),
                    head=(-12, 0, 0), jaw=(22, 0, 0),
                    handL=(0.40, 1.88, 0.16), handR=(-0.40, 1.88, 0.16),
                    elbowL=(0.54, 0.45, -0.30), elbowR=(-0.54, 0.45, -0.30),
                    curlL=np.array([24.0]), curlR=np.array([24.0]), **wraps_pose(pitch=16))
    c.key(12, ease='smooth', **dict(raise_up, hips_rot=(-6, 0, 0), handL=(0.50, 1.62, 0.20), handR=(-0.50, 1.62, 0.20)))
    c.key(w0 - 6, ease='smooth', **raise_up)
    c.key(w0 - 3, ease='smooth', **dict(raise_up, hips=(0.0, -0.04, 0.12), hips_rot=(8, 0, 0), chest=(8, 0, 0),
                                        handL=(0.36, 1.44, 0.62), handR=(-0.36, 1.44, 0.62)))
    slam = dict(rest, hips=(0.0, -0.10, 0.26), hips_rot=(24, 0, 0), spine=(12, 0, 0), chest=(18, 0, 0),
                head=(6, 0, 0), jaw=(8, 0, 0),
                handL=tgt + np.array([0.24, 0.10, -0.14]), handR=tgt + np.array([-0.24, 0.10, -0.14]),
                curlL=np.array([28.0]), curlR=np.array([28.0]), **wraps_pose(pitch=20))
    c.key(w0, ease='out', **slam)
    c.key(w1, ease='linear', **dict(slam, hips=(0.0, -0.11, 0.28), chest=(20, 0, 0)))
    c.key(w1 + 12, ease='out', **dict(rest, hips=(0.0, -0.04, 0.12), hips_rot=(8, 0, 0), chest=(8, 0, 0)))
    c.key(f, ease='smooth', **rest)
    c.mark(hit0=w0, hit1=w1)
    return c.layer(reachable(mod, sk))


def mummy_grab(sk, mod):
    mv = GAME['moves']['mummy_grab']
    f, (w0, w1) = mv['frames'], mv['hit']['window']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('mummy_grab', f, base=b)
    c.key(0, **rest)
    open_wide = dict(rest, hips=(0.0, -0.02, -0.08), hips_rot=(-8, 0, 0), chest=(-8, 0, 0), jaw=(24, 0, 0),
                     handL=(0.62, 1.38, 0.18), handR=(-0.62, 1.38, 0.18),
                     elbowL=(0.65, 0.15, -0.55), elbowR=(-0.65, 0.15, -0.55),
                     curlL=np.array([-16.0]), curlR=np.array([-16.0]), **wraps_pose(pitch=12))
    c.key(w0 - 7, ease='smooth', **open_wide)
    shut = dict(rest, hips=(0.0, -0.04, 0.26), hips_rot=(12, 0, 0), chest=(12, 0, 0), jaw=(6, 0, 0),
                handL=(0.24, 1.34, 0.72), handR=(-0.24, 1.34, 0.72),
                elbowL=(0.55, 0.10, -0.35), elbowR=(-0.55, 0.10, -0.35),
                curlL=np.array([32.0]), curlR=np.array([32.0]), **wraps_pose(pitch=18))
    c.key(w0, ease='out', **shut)
    c.key(w1, ease='linear', **dict(shut, hips=(0.0, -0.04, 0.28)))
    c.key(f, ease='smooth', **rest)
    c.mark(hit0=w0, hit1=w1)
    return c.layer(reachable(mod, sk))


def _swipe1_end(rest, hit):
    return dict(
        rest, hips=(0.14, -0.03, 0.26), hips_rot=(8, 28, 0), spine=(4, 14, 0), chest=(8, 20, 0),
        head=(-6, -16, 0), jaw=(12, 0, 0),
        handR=np.array([0.34, 1.29, 0.76]), elbowR=(-0.45, -0.75, -0.45),
        handL=np.array([0.54, 1.26, 0.18]), **wraps_pose(pitch=14, sway=10),
    )


def mummy_swipe(sk, mod):
    mv = GAME['moves']['mummy_swipe']
    f, (w0, w1), hit = mv['frames'], mv['hit']['window'], mv['hit']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('mummy_swipe', f, base=b)
    c.key(0, **rest)
    wind = dict(rest, hips=(-0.08, -0.02, 0.04), hips_rot=(-6, -24, 0), spine=(-4, -10, 0), chest=(-6, -18, 0),
                head=(4, 18, 0), jaw=(14, 0, 0),
                handR=np.array([-0.56, 1.40, 0.40]), elbowR=(-0.58, -0.50, -0.45), **wraps_pose(pitch=10, sway=-8))
    c.key(w0 - 7, ease='smooth', **wind)
    wm = (w0 + w1) // 2
    end = _swipe1_end(rest, hit)
    c.key(w0, ease='out', **dict(wind, hips=(-0.10, -0.02, 0.22), hips_rot=(6, -16, 0),
                                 handR=np.array([-0.54, 1.32, 0.62]), elbowR=(-0.52, -0.60, -0.45)))
    c.key(wm, ease='linear', **dict(end, hips=(0.04, -0.03, 0.30), hips_rot=(8, 8, 0), spine=(4, 4, 0), chest=(8, 6, 0),
                                    handR=np.array([0.04, 1.30, 0.76]), elbowR=(-0.48, -0.65, -0.45)))
    c.key(w1, ease='linear', **end)
    c.key(f, ease='smooth', **end)
    c.mark(hit0=w0, hit1=w1)
    return c.layer(reachable(mod, sk))


def mummy_swipe_2(sk, mod):
    mv = GAME['moves']['mummy_swipe_2']
    f, (w0, w1), hit = mv['frames'], mv['hit']['window'], mv['hit']
    b = mod.base(sk)
    rest = carried(b)
    mv1 = GAME['moves']['mummy_swipe']
    start = _swipe1_end(rest, mv1['hit'])
    c = Clip('mummy_swipe_2', f, base=b)
    c.key(0, **start)
    # Spread retract smoothly through frames 4 -> 9 -> 13 so handR / foreArmR stay well under 75 deg/frame
    c.key(4, ease='smooth', **dict(start, hips=(0.12, -0.02, 0.25), hips_rot=(7, 24, 0),
                                   handL=np.array([0.56, 1.32, 0.26]),
                                   handR=np.array([0.04, 1.26, 0.70]), elbowR=(-0.50, -0.72, -0.45)))
    c.key(9, ease='smooth', **dict(start, hips=(0.10, -0.02, 0.24), hips_rot=(6, 21, 0),
                                   handL=np.array([0.56, 1.38, 0.36]),
                                   handR=np.array([-0.34, 1.25, 0.50]), elbowR=(-0.56, -0.40, -0.48)))
    wind = dict(start, hips=(0.08, -0.02, 0.24), hips_rot=(6, 18, 0), spine=(4, 8, 0), chest=(6, 10, 0),
                handL=np.array([0.58, 1.36, 0.42]), elbowL=(0.56, -0.50, -0.45),
                handR=np.array([-0.54, 1.26, 0.24]), elbowR=(-0.58, 0.10, -0.50))
    c.key(w0 - 5, ease='smooth', **wind)
    wm = (w0 + w1) // 2
    end = dict(rest, hips=(-0.14, -0.04, 0.26), hips_rot=(10, -28, 0), spine=(4, -14, 0), chest=(8, -20, 0),
               head=(-6, 16, 0), jaw=(14, 0, 0),
               handL=np.array([-0.42, 1.28, 0.72]), elbowL=(0.45, -0.75, -0.45),
               handR=np.array([-0.56, 1.28, 0.20]), elbowR=(-0.58, 0.10, -0.50), **wraps_pose(pitch=14, sway=-10))
    c.key(w0, ease='out', **dict(wind, hips=(0.08, -0.02, 0.26), hips_rot=(6, 10, 0),
                                 handL=np.array([0.54, 1.28, 0.66]), elbowL=(0.52, -0.60, -0.45),
                                 handR=np.array([-0.56, 1.28, 0.22])))
    c.key(wm, ease='linear', **dict(end, hips=(-0.02, -0.03, 0.34), hips_rot=(10, -10, 0), spine=(4, -4, 0), chest=(8, -8, 0),
                                    handL=np.array([0.00, 1.28, 0.80]), elbowL=(0.48, -0.65, -0.45),
                                    handR=np.array([-0.56, 1.28, 0.20])))
    c.key(w1, ease='linear', **end)
    c.key(f, ease='smooth', **rest)
    c.mark(hit0=w0, hit1=w1)
    return c.layer(reachable(mod, sk))


def mummy_urn(sk, mod):
    mv = GAME['moves']['mummy_urn']
    f, lf = mv['frames'], mv['volley']['frame']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('mummy_urn', f, base=b)
    c.key(0, **rest)
    wind = dict(rest, hips=(0.0, -0.02, -0.04), hips_rot=(-8, -20, 0), spine=(-4, -10, 0), chest=(-6, -14, 0),
                head=(4, 16, 0), jaw=(14, 0, 0),
                handR=np.array([-0.54, 1.84, 0.16]), elbowR=(-0.64, 0.35, -0.45),
                curlR=np.array([26.0]), **wraps_pose(pitch=10, sway=-8))
    c.key(lf - 10, ease='smooth', **wind)
    mid = dict(rest, hips=(0.0, -0.02, 0.06), hips_rot=(0, 0, 0), chest=(0, 0, 0),
               handR=np.array([-0.38, 1.54, 0.46]), elbowR=(-0.60, 0.25, -0.25), curlR=np.array([12.0]))
    c.key(lf - 5, ease='smooth', **mid)
    heave = dict(rest, hips=(0.0, -0.02, 0.18), hips_rot=(10, 18, 0), spine=(6, 10, 0), chest=(8, 14, 0),
                 head=(-4, -14, 0), jaw=(18, 0, 0),
                 handR=np.array([-0.08, 1.24, 0.66]), elbowR=(-0.54, 0.15, -0.15),
                 curlR=np.array([-18.0]), **wraps_pose(pitch=12, sway=8))
    c.key(lf, ease='out', **heave)
    c.key(lf + 12, ease='out', **heave)
    c.key(f, ease='smooth', **rest)
    c.mark(loose=lf)

    def show_urn(fr, ch):
        if 6 <= fr < 15:
            s = 0.02 + 0.98 * (fr - 6) / 9.0
        elif 15 <= fr < lf:
            s = 1.0
        else:
            s = 0.02
        ch['scale_urn'] = np.full(3, s)
    return c.layer(reachable(mod, sk)).layer(show_urn)


def mummy_groan(sk, mod):
    mv = GAME['moves']['mummy_groan']
    f, (w0, w1) = mv['frames'], mv['sanity']['window']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('mummy_groan', f, base=b)
    c.key(0, **rest)
    draw = dict(rest, hips=(0.04, -0.02, -0.04), hips_rot=(-6, -12, 4), spine=(-4, -6, 2), chest=(-6, -10, 2),
                neck=(-8, -6, 0), head=(-10, -8, 0), jaw=(12, 0, 0),
                handL=(0.56, 1.24, 0.24), handR=(-0.48, 1.48, 0.24), **wraps_pose(pitch=10, sway=-6))
    c.key(w0 - 8, ease='smooth', **draw)
    groan = dict(rest, hips=(-0.06, -0.02, 0.06), hips_rot=(-10, 18, -6), belly=(-6, 10, -4), chest=(-10, 16, -4),
                 neck=(-16, 12, 0), head=(-22, 14, -6), jaw=(38, 0, 0),
                 handL=(0.58, 1.40, 0.26), handR=(-0.44, 1.78, 0.26), elbowR=(-0.56, 0.30, -0.35),
                 **wraps_pose(pitch=16, sway=10))
    c.key(w0, ease='out', **groan)
    c.key((w0 + w1) // 2, ease='smooth', **dict(groan, hips_rot=(-10, -16, 6), chest=(-10, -14, 4),
                                               head=(-20, -18, 6), handR=(-0.42, 1.72, 0.28), jaw=(42, 0, 0)))
    c.key(w1, ease='smooth', **dict(groan, hips_rot=(-8, 8, -4), head=(-18, 10, 0), jaw=(32, 0, 0)))
    c.key(f, ease='smooth', **rest)
    return c.layer(reachable(mod, sk))
