"""
The Gnoph-keh's eight blows (docs/CREATURE_MODELS.md §10; docs/creature_models/gnoph_keh.md; data/foeMovesLesser.ts):
- `gnoph_gore` (bite): drops snout low and snaps forward—sharp horn and cannibal jaws lunging together
- `gnoph_sweep` (sweep): rears upright onto its two hind legs and rakes its long right arm wide across
- `gnoph_maul` -> `gnoph_maul_2` -> `gnoph_maul_3` (combo chain): upper-left rake, middle-right rib-claw slash, then both long arms crashing down
- `gnoph_rush` (lunge): drops onto all six limbs and bounds low straight ahead, sharp horn leading
- `gnoph_ice` (projectile): scoops a jagged shard of glacial ice from the snow and heaves it straight (`loose` on frame 48 at `clawR`)
- `gnoph_howl` (roar): rears tall onto its two hind legs, spreads all four upper limbs wide and howls skyward
"""

from __future__ import annotations

from math import cos, radians, sin

import numpy as np

from keykit import Clip

from gnoph_keh_clips import GAME, carried, mids, reachable


def _arc_pt(hit, u, scale=0.86):
    """Point along the hit sphere's arc at progress u (0..1) inside the sphere."""
    a0, a1 = hit['arc']
    ang = radians(a0 + (a1 - a0) * u)
    r = hit['reach'] * scale
    return np.array([-sin(ang) * r, hit['height'], cos(ang) * r])


def gnoph_gore(sk, mod):
    mv = GAME['moves']['gnoph_gore']
    f, (w0, w1) = mv['frames'], mv['hit']['window']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('gnoph_gore', f, base=b)
    c.key(0, **rest)
    coil = dict(
        rest,
        hips=(0.0, -0.06, -0.10), hips_rot=(-6, 0, 0), belly=(-6, 0, 0), chest=(-8, 0, 0),
        neck=(-10, 0, 0), head=(14, 0, 0), jaw=(22, 0, 0),
        handL=(0.72, 0.54, 0.14), handR=(-0.72, 0.54, 0.14),
        **mids(pitch=10, out=10, fore=-16, claw=12),
    )
    c.key(w0 - 5, ease='smooth', **coil)
    gore = dict(
        rest,
        hips=(0.0, -0.05, 0.24), hips_rot=(18, 0, 0), belly=(12, 0, 0), chest=(12, 0, 0),
        neck=(8, 0, 0), head=(-4, 0, 0), jaw=(6, 0, 0),
        handL=(0.74, 0.52, 0.20), handR=(-0.74, 0.52, 0.20),
        **mids(pitch=-14, out=16, fore=8, claw=-8),
    )
    c.key(w0, ease='snap', **gore)
    c.key(w1, ease='linear', **dict(gore, hips=(0.0, -0.04, 0.28), head=(-10, 0, 0), jaw=(2, 0, 0)))
    c.key(w1 + 8, ease='out', **dict(rest, hips=(0.0, -0.04, 0.12), hips_rot=(8, 0, 0), chest=(6, 0, 0)))
    c.key(f, ease='smooth', **rest)
    c.mark(hit0=w0, hit1=w1)
    return c.layer(reachable(mod, sk))


def gnoph_sweep(sk, mod):
    mv = GAME['moves']['gnoph_sweep']
    f, (w0, w1), hit = mv['frames'], mv['hit']['window'], mv['hit']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('gnoph_sweep', f, base=b)
    c.key(0, **rest)
    # Tell: rears upright onto its 2 hind legs ("walked sometimes on two legs"), winding the long right arm wide right
    rear = dict(
        rest,
        hips=(0.0, 0.04, -0.04), hips_rot=(-14, -22, 0), belly=(-8, -12, 0), chest=(-8, -18, 0),
        neck=(6, 16, 0), head=(8, 22, 0), jaw=(20, 0, 0),
        handL=(0.70, 0.88, 0.20), handR=(-0.98, 1.32, 0.18), elbowR=(-0.85, 0.2, -0.55),
        **mids(pitch=16, out=14, fore=-24, claw=14),  # middle limbs tucked neatly back during bipedal rear
    )
    c.key(w0 - 7, ease='smooth', **rear)
    p0, pm, p1 = _arc_pt(hit, 0.0, 0.80), _arc_pt(hit, 0.5, 0.84), _arc_pt(hit, 1.0, 0.78)
    wm = (w0 + w1) // 2
    c.key(w0, ease='snap', **dict(rear, hips=(0.0, 0.03, 0.18), hips_rot=(-10, -14, 0), chest=(-6, -12, 0),
                                  handR=p0 + [0.10, 0.02, -0.08], elbowR=(-0.75, -0.35, -0.55), curlR=np.array([-12.0])))
    c.key(wm, ease='linear', **dict(rear, hips=(0.0, 0.02, 0.24), hips_rot=(-6, 12, 0), chest=(-4, 16, 0), head=(6, -10, 0),
                                    handR=pm + [0.0, 0.02, -0.08], elbowR=(-0.55, -0.55, -0.55), handL=(0.76, 0.72, 0.04)))
    c.key(w1, ease='linear', **dict(rear, hips=(0.0, 0.0, 0.24), hips_rot=(-4, 28, 0), chest=(-2, 26, 0), head=(-8, -20, 0),
                                    handR=p1 + [-0.34, 0.06, 0.34], elbowR=(-0.42, -0.45, -0.45), handL=(0.78, 0.64, -0.06),
                                    **mids(pitch=14, out=14, fore=-28, claw=12, right=(10, -24, -36, 10))))
    c.key(w1 + 4, ease='out', **dict(rear, hips=(0.0, -0.02, 0.16), hips_rot=(-2, 22, 0), chest=(0, 20, 0), head=(-4, -14, 0),
                                     handR=(-0.10, 1.24, 0.86), elbowR=(-0.55, -0.35, -0.45), handL=(0.74, 0.60, 0.02),
                                     **mids(pitch=4, out=14, fore=-28, claw=12, right=(12, -24, -36, 10))))
    c.key(w1 + 12, ease='out', **dict(rest, hips=(0.0, -0.04, 0.08), hips_rot=(2, 12, 0), chest=(4, 10, 0),
                                      handR=(-0.82, 1.06, 0.56), elbowR=(-0.70, -0.30, -0.50),
                                      **mids(pitch=-14, out=16, fore=-26, claw=10, right=(8, -20, -34, 10))))
    c.key(f, ease='smooth', **rest)
    c.mark(hit0=w0, hit1=w1)
    return c.layer(reachable(mod, sk))


def _maul_end(b):
    rest = carried(b)
    return dict(
        rest,
        hips=(0.0, -0.05, 0.14), hips_rot=(6, -22, 0), belly=(4, -10, 0), chest=(4, -14, 0),
        head=(-4, 16, 0), jaw=(14, 0, 0),
        handL=(0.64, 1.24, 0.80), elbowL=(0.72, 0.42, -0.45), handR=(-0.92, 0.90, 0.04),
        **mids(pitch=-18, out=18, fore=-38, claw=8, right=(-18, 22, -16, 10)),
    )


def _maul2_end(b):
    rest = carried(b)
    return dict(
        rest,
        hips=(0.0, -0.06, 0.16), hips_rot=(6, 18, 0), belly=(4, 10, 0), chest=(4, 12, 0),
        head=(-4, -14, 0), jaw=(16, 0, 0),
        handL=(0.72, 0.78, 0.12), handR=(-0.72, 0.78, 0.12),
        **mids(pitch=6, out=8, fore=-12, claw=6, right=(-22, -26, 8, -10)),
    )


def gnoph_maul(sk, mod):
    mv = GAME['moves']['gnoph_maul']
    f, (w0, w1), hit = mv['frames'], mv['hit']['window'], mv['hit']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('gnoph_maul', f, base=b)
    c.key(0, **rest)
    wind = dict(
        rest,
        hips=(0.0, -0.05, -0.04), hips_rot=(4, 22, 0), belly=(2, 12, 0), chest=(2, 16, 0),
        head=(-4, -16, 0), jaw=(14, 0, 0),
        handL=(0.94, 1.28, 0.18), elbowL=(0.8, 0.25, -0.5), handR=(-0.76, 0.60, 0.16),
        **mids(pitch=-18, out=18, fore=-38, claw=8, right=(4, 8, -16, 8)),
    )
    c.key(w0 - 6, ease='smooth', **wind)
    p0, pm, p1 = _arc_pt(hit, 0.0, 0.80), _arc_pt(hit, 0.5, 0.84), _arc_pt(hit, 1.0, 0.78)
    wm = (w0 + w1) // 2
    c.key(w0, ease='snap', **dict(wind, hips=(0.0, -0.04, 0.16), hips_rot=(4, 14, 0), chest=(4, 12, 0),
                                  handL=p0 + [-0.08, 0.12, -0.02], elbowL=(0.75, -0.35, -0.55)))
    c.key(wm, ease='linear', **dict(wind, hips=(0.0, -0.04, 0.20), hips_rot=(6, -6, 0), chest=(4, -6, 0), head=(-4, 8, 0),
                                    handL=pm + [0.0, 0.16, 0.04], elbowL=(0.55, -0.55, -0.55)))
    c.key(w1, ease='linear', **dict(wind, hips=(0.0, -0.05, 0.20), hips_rot=(6, -22, 0), chest=(4, -16, 0), head=(-4, 16, 0),
                                    handL=p1 + [0.46, 0.18, 0.28], elbowL=(0.55, 0.25, -0.45), handR=(-0.88, 0.80, 0.04)))
    c.key(f, ease='smooth', **_maul_end(b))
    c.mark(hit0=w0, hit1=w1)
    return c.layer(reachable(mod, sk))


def gnoph_maul_2(sk, mod):
    mv = GAME['moves']['gnoph_maul_2']
    f, (w0, w1) = mv['frames'], mv['hit']['window']
    b = mod.base(sk)
    start = _maul_end(b)
    c = Clip('gnoph_maul_2', f, base=b)
    c.key(0, **start)
    # Step forward into the strike so the middle-right rib-limb (FK) sweeps cleanly through the hit sphere (reach 1.18, r 0.45, h 1.02, arc +55..-45)
    wind = dict(
        start,
        hips=(-0.10, 0.0, 0.36), hips_rot=(10, -34, 0), belly=(8, -18, 0), chest=(6, -12, 0),
        handL=(0.94, 0.86, 0.64), elbowL=(0.82, 0.1, -0.45), handR=(-0.98, 1.08, -0.02), elbowR=(-0.85, 0.25, -0.55),
        midShoulderR=(-28, -22, -24), midUpperR=(-56, -24, -20), midForeR=(10, 0, 0), midHandR=(12, 0, 0), midClawR=(-10, 0, 0),
    )
    c.key(w0 - 5, ease='smooth', **wind)
    wm = (w0 + w1) // 2
    c.key(w0, ease='snap', **dict(wind, hips=(-0.18, 0.06, 0.56), hips_rot=(8, -32, 0), belly=(8, -16, 0),
                                  footL=np.array([0.28, 0.15, 0.18]), footR=np.array([-0.28, 0.15, 0.26]),
                                  midShoulderR=(-36, -16, -16), midUpperR=(-68, -16, -10), midForeR=(28, 0, 0), midHandR=(12, 0, 0)))
    c.key(wm, ease='linear', **dict(wind, hips=(0.0, 0.08, 0.72), hips_rot=(10, 4, 0), belly=(10, 8, 0), chest=(6, 6, 0),
                                    footL=np.array([0.28, 0.15, 0.28]), footR=np.array([-0.28, 0.15, 0.34]),
                                    midShoulderR=(-40, 8, -4), midUpperR=(-74, 12, 4), midForeR=(36, 0, 0), midHandR=(10, 0, 0)))
    c.key(w1, ease='linear', **dict(wind, hips=(0.18, 0.06, 0.58), hips_rot=(8, 34, 0), belly=(8, 18, 0), chest=(6, 14, 0),
                                    footL=np.array([0.28, 0.15, 0.22]), footR=np.array([-0.28, 0.15, 0.26]),
                                    midShoulderR=(-34, 24, 10), midUpperR=(-64, 24, 14), midForeR=(28, 0, 0), midHandR=(10, 0, 0)))
    c.key(f, ease='smooth', **_maul2_end(b))
    c.mark(hit0=w0, hit1=w1)
    return c.layer(reachable(mod, sk))


def gnoph_maul_3(sk, mod):
    mv = GAME['moves']['gnoph_maul_3']
    f, (w0, w1), hit = mv['frames'], mv['hit']['window'], mv['hit']
    b = mod.base(sk)
    rest = carried(b)
    start = _maul2_end(b)
    c = Clip('gnoph_maul_3', f, base=b)
    c.key(0, **start)
    high = dict(
        rest,
        hips=(0.0, 0.04, -0.06), hips_rot=(-16, 0, 0), belly=(-10, 0, 0), chest=(-12, 0, 0),
        neck=(-6, 0, 0), head=(-10, 0, 0), jaw=(26, 0, 0),
        handL=(0.56, 1.86, 0.24), handR=(-0.56, 1.86, 0.24),
        elbowL=(0.75, 0.4, -0.4), elbowR=(-0.75, 0.4, -0.4),
        **mids(pitch=14, out=14, fore=-24, claw=14),
    )
    c.key(w0 - 10, ease='smooth', **high)
    c.key(w0 - 4, ease='smooth', **dict(high, hips=(0.0, 0.06, -0.02), handL=(0.52, 1.92, 0.30), handR=(-0.52, 1.92, 0.30)))
    slam = dict(
        rest,
        hips=(0.0, -0.14, 0.24), hips_rot=(24, 0, 0), belly=(14, 0, 0), chest=(16, 0, 0),
        neck=(-8, 0, 0), head=(-10, 0, 0), jaw=(12, 0, 0),
        handL=(0.30, hit['height'] + 0.06, hit['reach'] - 0.14),
        handR=(-0.30, hit['height'] + 0.06, hit['reach'] - 0.14),
        elbowL=(0.8, 0.4, -0.4), elbowR=(-0.8, 0.4, -0.4),
        **mids(pitch=-30, out=28, fore=10, claw=-8),
    )
    c.key(w0, ease='snap', **slam)
    c.key(w1, ease='linear', **dict(slam, hips=(0.0, -0.18, 0.28),
                                    handL=(0.32, hit['height'] - 0.08, hit['reach'] - 0.10),
                                    handR=(-0.32, hit['height'] - 0.08, hit['reach'] - 0.10)))
    c.key(w1 + 14, ease='smooth', **dict(slam, hips=(0.0, -0.14, 0.16), handL=(0.48, 0.62, 0.64), handR=(-0.48, 0.62, 0.64),
                                         **mids(pitch=-26, out=28, fore=-10, claw=8)))
    c.key(f, ease='smooth', **rest)
    c.mark(hit0=w0, hit1=w1)
    return c.layer(reachable(mod, sk))


def gnoph_rush(sk, mod):
    mv = GAME['moves']['gnoph_rush']
    f, (w0, w1) = mv['frames'], mv['hit']['window']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('gnoph_rush', f, base=b)
    c.key(0, **rest)
    coil = dict(
        rest,
        hips=(0.0, -0.12, -0.10), hips_rot=(14, 0, 0), belly=(8, 0, 0), chest=(8, 0, 0),
        neck=(-12, 0, 0), head=(-14, 0, 0), jaw=(18, 0, 0),
        handL=(0.72, 0.26, 0.46), handR=(-0.72, 0.26, 0.46),
        **mids(pitch=-52, out=24, fore=20, claw=10),
    )
    c.key(w0 - 8, ease='smooth', **coil)
    drive = dict(
        rest,
        hips=(0.0, -0.20, 0.34), hips_rot=(28, 0, 0), belly=(12, 0, 0), chest=(12, 0, 0),
        neck=(-14, 0, 0), head=(-18, 0, 0), jaw=(14, 0, 0),
        handL=(0.76, 0.30, 0.68), handR=(-0.76, 0.30, 0.68),
        **mids(pitch=-46, out=26, fore=16, claw=12),
    )
    c.key(w0, ease='snap', **drive)
    c.key((w0 + w1) // 2, ease='linear', **dict(drive, hips=(0.0, -0.18, 0.38), handL=(0.76, 0.38, 0.76), handR=(-0.76, 0.26, 0.58),
                                                **mids(pitch=-38, out=26, fore=10, claw=8, right=(-50, 26, 18, 12))))
    c.key(w1, ease='linear', **dict(drive, hips=(0.0, -0.20, 0.34), handL=(0.76, 0.26, 0.58), handR=(-0.76, 0.38, 0.76),
                                    **mids(pitch=-50, out=26, fore=18, claw=12, right=(-38, 26, 10, 8))))
    c.key(w1 + 14, ease='out', **dict(coil, hips=(0.0, -0.14, 0.10), hips_rot=(14, 0, 0)))
    c.key(f, ease='smooth', **rest)
    c.mark(hit0=w0, hit1=w1)
    return c.layer(reachable(mod, sk))


def gnoph_ice(sk, mod):
    mv = GAME['moves']['gnoph_ice']
    f, vf = mv['frames'], mv['volley']['frame']
    leaves = np.array([0.0, GAME['aim'], GAME['radius'] + 0.3])
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('gnoph_ice', f, base=b)
    c.key(0, **rest)
    scoop = dict(
        rest,
        hips=(0.0, -0.20, 0.04), hips_rot=(20, 12, 0), belly=(10, 8, 0), chest=(12, 10, 0),
        head=(-6, -12, 0),
        handL=(0.78, 0.36, 0.36), handR=(-0.38, 0.24, 0.46), curlR=np.array([45.0]),
        **mids(pitch=-32, out=30, fore=-18, claw=10),
    )
    c.key(18, ease='smooth', **scoop)
    wind = dict(
        rest,
        hips=(0.0, -0.02, -0.04), hips_rot=(-10, -24, 0), belly=(-6, -12, 0), chest=(-8, -16, 0),
        head=(6, 22, 0), jaw=(16, 0, 0),
        handL=(0.68, 0.78, 0.30), handR=(-0.82, 1.54, -0.04), elbowR=(-0.85, 0.2, -0.5), curlR=np.array([48.0]),
        **mids(pitch=-14, out=22, fore=-20, claw=12),
    )
    c.key(vf - 10, ease='smooth', **wind)
    release = dict(
        rest,
        hips=(0.0, -0.02, 0.14), hips_rot=(4, 18, 0), belly=(4, 10, 0), chest=(4, 12, 0),
        head=(-4, -18, 0), jaw=(12, 0, 0),
        handL=(0.74, 0.52, 0.06),
        handR=leaves + [-0.08, 0.17, -0.22], handR_rot=(-48.0, 0.0, 0.0), elbowR=(-0.55, 0.35, -0.5), curlR=np.array([-18.0]),
    )
    c.key(vf, ease='snap', **release)
    c.key(vf + 12, ease='out', **dict(release, hips=(0.0, -0.04, 0.12), hips_rot=(8, 24, 0),
                                      handR=leaves + [0.10, -0.14, 0.04], handR_rot=(-20.0, 0.0, 0.0)))
    c.key(f, ease='smooth', **rest)
    c.mark(loose=vf)
    return c.layer(reachable(mod, sk))


def gnoph_howl(sk, mod):
    mv = GAME['moves']['gnoph_howl']
    f, (s0, s1) = mv['frames'], mv['sanity']['window']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('gnoph_howl', f, base=b)
    c.key(0, **rest)
    gather = dict(
        rest,
        hips=(0.0, -0.14, 0.0), hips_rot=(14, 0, 0), belly=(8, 0, 0), chest=(8, 0, 0),
        head=(10, 0, 0), jaw=(6, 0, 0),
        handL=(0.66, 0.36, 0.26), handR=(-0.66, 0.36, 0.26),
        **mids(pitch=8, out=8, fore=-16, claw=10),
    )
    c.key(s0 - 16, ease='smooth', **gather)
    howl = dict(
        rest,
        hips=(0.0, 0.06, -0.04), hips_rot=(-18, 0, 0), belly=(-12, 0, 0), chest=(-14, 0, 0),
        neck=(-14, 0, 0), head=(-22, 0, 0), jaw=(32, 0, 0),
        handL=(0.92, 1.24, 0.08), handR=(-0.92, 1.24, 0.08),
        elbowL=(0.8, 0.1, -0.6), elbowR=(-0.8, 0.1, -0.6),
        **mids(pitch=-26, out=34, fore=-14, claw=-12),
        curlL=np.array([-20.0]), curlR=np.array([-20.0]),
    )
    c.key(s0, ease='out', **howl)
    c.key((s0 + s1) // 2, ease='smooth', **dict(howl, chest=(-16, 4, 0), head=(-26, 6, 0), jaw=(35, 0, 0)))
    c.key(s1, ease='smooth', **dict(howl, chest=(-14, -4, 0), head=(-22, -6, 0), jaw=(28, 0, 0)))
    c.key(f, ease='smooth', **rest)
    return c.layer(reachable(mod, sk))


def blows():
    return (gnoph_gore, gnoph_sweep, gnoph_maul, gnoph_maul_2, gnoph_maul_3, gnoph_rush, gnoph_ice, gnoph_howl)
