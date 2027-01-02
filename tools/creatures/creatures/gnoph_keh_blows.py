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

from gnoph_keh_clips import GAME, PAW, carried, claws, mids, reachable


def _way(hit, u):
    """Which way a claw that goes along the hit sphere's arc is going at progress u: where the palm of a rake looks."""
    a0, a1 = hit['arc']
    ang = radians(a0 + (a1 - a0) * u)
    return np.array([-cos(ang), 0.0, -sin(ang)]) * (1.0 if a1 > a0 else -1.0)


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
        handL=(0.76, 0.62, 0.38), handR=(-0.78, 0.58, 0.30), wristL=np.array([0.5]), wristR=np.array([0.5]),
        **mids(pitch=10, out=10, fore=-16, claw=12),
    )
    c.key(w0 - 5, ease='smooth', **coil)
    gore = dict(
        rest,
        hips=(0.0, -0.05, 0.24), hips_rot=(18, 0, 0), belly=(12, 0, 0), chest=(12, 0, 0),
        neck=(8, 0, 0), head=(-4, 0, 0), jaw=(6, 0, 0),
        handL=(0.86, 0.60, -0.10), handR=(-0.88, 0.64, -0.02), wristL=np.array([0.7]), wristR=np.array([0.7]),  # (its arms swing back as it goes in)
        curlL=np.array([-14.0]), curlR=np.array([-14.0]),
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
    # Tell: rears upright onto its 2 hind legs ("walked sometimes on two legs"), winding the long right arm wide right and back, its claws open
    rear = dict(
        rest,
        hips=(0.0, 0.04, -0.04), hips_rot=(-14, -22, 0), belly=(-8, -12, 0), chest=(-8, -18, 0),
        neck=(6, 16, 0), head=(8, 22, 0), jaw=(20, 0, 0),
        handL=(0.70, 0.88, 0.20), wristL=np.array([0.6]), handR=(-1.06, 1.40, -0.12), elbowR=(-0.50, -0.25, -0.90),
        **claws('R', (0.2, -0.2, 1.0), hook=-24.0, curl=-20.0, spread=18.0),
        **mids(pitch=16, out=14, fore=-24, claw=14),  # middle limbs tucked neatly back during bipedal rear
    )
    c.key(w0 - 7, ease='smooth', **rear)
    p0, pm, p1 = _arc_pt(hit, 0.0, 0.80), _arc_pt(hit, 0.5, 0.84), _arc_pt(hit, 1.0, 0.78)
    wm = (w0 + w1) // 2
    c.key(w0, ease='snap', **dict(rear, hips=(0.0, 0.03, 0.18), hips_rot=(-10, -14, 0), chest=(-6, -12, 0),
                                  handR=p0 + [0.10, 0.02, -0.08], elbowR=(-0.55, -0.50, -0.60), **claws('R', _way(hit, 0.0), hook=-8.0, curl=-12.0, spread=18.0)))
    c.key(wm, ease='linear', **dict(rear, hips=(0.0, 0.02, 0.24), hips_rot=(-6, 12, 0), chest=(-4, 16, 0), head=(6, -10, 0),
                                    handR=pm + [0.0, 0.02, -0.08], elbowR=(-0.70, -0.55, -0.10), handL=(0.76, 0.72, 0.04),
                                    **claws('R', _way(hit, 0.5), hook=16.0, curl=14.0, spread=10.0)))
    over = dict(rear, hips=(0.0, 0.0, 0.24), hips_rot=(-4, 28, 0), chest=(-2, 26, 0), head=(-8, -20, 0),
                handR=p1 + [-0.36, 0.06, 0.42], elbowR=(-0.45, -0.55, 0.60), handL=(0.80, 0.64, -0.10),
                **claws('R', _way(hit, 1.0), hook=26.0, curl=26.0, spread=4.0),
                **mids(pitch=14, out=14, fore=-28, claw=12, right=(10, -24, -36, 10)))
    c.key(w1, ease='linear', **over)
    # and past it: the arm goes on round before it is taken back, and the trunk after the arm
    c.key(w1 + 5, ease='out', **dict(over, hips=(0.0, -0.03, 0.18), hips_rot=(0, 32, 0), chest=(4, 30, 0), head=(-6, -26, 0),
                                     handR=p1 + [-0.28, -0.08, 0.44], elbowR=(-0.50, -0.55, 0.55), handL=(0.84, 0.60, -0.14),
                                     **mids(pitch=4, out=14, fore=-28, claw=12, right=(18, -10, -30, 10))))
    c.key(w1 + 15, ease='smooth', **dict(rest, hips=(0.0, -0.05, 0.08), hips_rot=(6, 10, 0), chest=(8, 8, 0), head=(-2, -8, 0),
                                         handR=(-0.62, 0.84, 0.76), elbowR=(-0.80, -0.20, -0.25), handL=(0.74, 0.56, 0.06),
                                         **claws('R', (0.6, -0.5, -0.4), hook=10.0, curl=14.0, wrist=0.8),
                                         **mids(pitch=-14, out=16, fore=-26, claw=10, right=(12, 4, -24, 10))))
    c.key(f, ease='smooth', **rest)
    c.mark(hit0=w0, hit1=w1)
    return c.layer(reachable(mod, sk))


def _maul_end(b):
    rest = carried(b)
    return dict(
        rest,
        hips=(0.0, -0.05, 0.14), hips_rot=(6, -22, 0), belly=(4, -10, 0), chest=(4, -14, 0),
        head=(-4, 16, 0), jaw=(14, 0, 0),
        handL=(0.16, 1.04, 0.92), elbowL=(0.55, -0.70, 0.05), handR=(-0.92, 0.90, 0.04), wristR=np.array([0.6]),
        **claws('L', (-0.6, -0.3, -0.6), hook=16.0, curl=16.0),
        **mids(pitch=-18, out=18, fore=-38, claw=8, right=(-18, 22, -16, 10)),
    )


def _maul2_end(b):
    rest = carried(b)
    return dict(
        rest,
        hips=(0.0, -0.06, 0.16), hips_rot=(6, 18, 0), belly=(4, 10, 0), chest=(4, 12, 0),
        head=(-4, -14, 0), jaw=(16, 0, 0),
        handL=(0.78, 0.82, 0.10), handR=(-0.76, 0.86, 0.10), wristL=np.array([0.6]), wristR=np.array([0.6]),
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
        handL=(1.04, 1.34, -0.04), elbowL=(0.50, -0.20, -0.90), handR=(-0.76, 0.60, 0.16),
        **claws('L', (-0.2, -0.2, 1.0), hook=-22.0, curl=-18.0, spread=18.0),
        **mids(pitch=-18, out=18, fore=-38, claw=8, right=(4, 8, -16, 8)),
    )
    c.key(w0 - 6, ease='smooth', **wind)
    p0, pm, p1 = _arc_pt(hit, 0.0, 0.80), _arc_pt(hit, 0.5, 0.84), _arc_pt(hit, 1.0, 0.78)
    wm = (w0 + w1) // 2
    c.key(w0, ease='snap', **dict(wind, hips=(0.0, -0.04, 0.16), hips_rot=(4, 14, 0), chest=(4, 12, 0),
                                  handL=p0 + [-0.08, 0.12, -0.02], elbowL=(0.55, -0.50, -0.60), **claws('L', _way(hit, 0.0), hook=-8.0, curl=-12.0, spread=18.0)))
    c.key(wm, ease='linear', **dict(wind, hips=(0.0, -0.04, 0.20), hips_rot=(6, -6, 0), chest=(4, -6, 0), head=(-4, 8, 0),
                                    handL=pm + [0.0, 0.10, 0.02], elbowL=(0.70, -0.55, -0.10), **claws('L', _way(hit, 0.5), hook=14.0, curl=12.0, spread=10.0)))
    c.key(w1, ease='linear', **dict(wind, hips=(0.0, -0.05, 0.20), hips_rot=(6, -22, 0), chest=(4, -16, 0), head=(-4, 16, 0),
                                    handL=p1 + [0.36, 0.06, 0.24], elbowL=(0.30, -0.80, 0.25), handR=(-0.88, 0.80, 0.04), wristR=np.array([0.5]),
                                    **claws('L', _way(hit, 1.0), hook=24.0, curl=24.0, spread=4.0)))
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
        handL=(0.88, 0.92, 0.62), elbowL=(0.85, -0.10, -0.40), handR=(-1.04, 1.08, 0.20), elbowR=(-0.95, 0.15, -0.30),
        wristL=np.array([0.8]), wristR=np.array([0.8]), curlL=np.array([-10.0]), curlR=np.array([-10.0]),
        midShoulderR=(-28, -22, -24), midUpperR=(-56, -24, -20), midForeR=(10, 0, 0), midHandR=(12, 0, 0), midClawR=(-10, 0, 0),
    )
    c.key(5, ease='smooth', **dict(start, hips=(-0.05, -0.02, 0.25), hips_rot=(8, -28, 0), handL=(0.56, 1.00, 1.02), elbowL=(0.80, -0.30, -0.20),
                                   handR=(-1.02, 0.96, 0.24), elbowR=(-0.90, 0.0, -0.40), wristL=np.array([0.8]), wristR=np.array([0.7])))
    c.key(w0 - 5, ease='smooth', **wind)
    wm = (w0 + w1) // 2
    c.key(w0, ease='snap', **dict(wind, hips=(-0.18, 0.06, 0.56), hips_rot=(8, -32, 0), belly=(8, -16, 0),
                                  footL=np.array([0.28, 0.15, 0.18]), footR=np.array([-0.28, 0.15, 0.26]),
                                  midShoulderR=(-34, -11, -14), midUpperR=(-62, -11, -8), midForeR=(26, 0, 0), midHandR=(12, 0, 0)))
    c.key(wm, ease='linear', **dict(wind, hips=(0.0, 0.08, 0.72), hips_rot=(10, 4, 0), belly=(10, 8, 0), chest=(6, 6, 0),
                                    footL=np.array([0.28, 0.15, 0.28]), footR=np.array([-0.28, 0.15, 0.34]),
                                    midShoulderR=(-40, 8, -4), midUpperR=(-74, 12, 4), midForeR=(36, 0, 0), midHandR=(10, 0, 0)))
    c.key(w1, ease='linear', **dict(wind, hips=(0.18, 0.06, 0.58), hips_rot=(8, 34, 0), belly=(8, 18, 0), chest=(6, 14, 0),
                                    footL=np.array([0.28, 0.15, 0.22]), footR=np.array([-0.28, 0.15, 0.26]),
                                    handR=(-0.86, 1.00, 0.62), elbowR=(-0.95, 0.0, -0.10),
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
        hips=(0.0, -0.01, -0.06), hips_rot=(-13, 0, 0), belly=(-8, 0, 0), chest=(-10, 0, 0),
        neck=(-2, 0, 0), head=(-2, 0, 0), jaw=(26, 0, 0),
        handL=(0.62, 1.78, 0.20), handR=(-0.66, 1.72, 0.14),
        elbowL=(0.80, -0.20, -0.30), elbowR=(-0.80, -0.20, -0.30),
        **claws('L', (0.0, 0.0, 1.0), hook=-22.0, curl=-16.0, spread=16.0), **claws('R', (0.0, 0.0, 1.0), hook=-18.0, curl=-14.0, spread=16.0),
        **mids(pitch=14, out=14, fore=-24, claw=14),
    )
    c.key(w0 - 10, ease='smooth', **high)
    c.key(w0 - 4, ease='smooth', **dict(high, hips=(0.0, 0.01, -0.02), hips_rot=(-15, 0, 0), handL=(0.56, 1.84, 0.22), handR=(-0.58, 1.82, 0.20)))
    slam = dict(
        rest,
        hips=(0.0, -0.14, 0.24), hips_rot=(24, 0, 0), belly=(14, 0, 0), chest=(16, 0, 0),
        neck=(-8, 0, 0), head=(-10, 0, 0), jaw=(12, 0, 0),
        handL=(0.30, hit['height'] + 0.10, hit['reach'] - 0.16),
        handR=(-0.30, hit['height'] + 0.14, hit['reach'] - 0.16),
        elbowL=(0.85, 0.30, -0.30), elbowR=(-0.85, 0.30, -0.30),
        **claws('L', (0.0, -1.0, 0.1), hook=-4.0, curl=-8.0, spread=14.0), **claws('R', (0.0, -1.0, 0.1), hook=-4.0, curl=-8.0, spread=14.0),
        **mids(pitch=-30, out=28, fore=10, claw=-8),
    )
    c.key(w0, ease='snap', **slam)
    c.key(w1, ease='linear', **dict(slam, hips=(0.0, -0.20, 0.28),
                                    handL=(0.34, hit['height'] - 0.28, hit['reach'] - 0.14),
                                    handR=(-0.34, hit['height'] - 0.24, hit['reach'] - 0.14)))
    # both hands come down on the snow, and it stands on them a moment
    down = dict(slam, hips=(0.0, -0.24, 0.26), hips_rot=(28, 0, 0), neck=(-14, 0, 0), head=(-18, 0, 0),
                handL=(0.42, 0.24, 1.00), handR=(-0.40, 0.24, 1.04),
                **claws('L', (0.0, -1.0, 0.0), hook=-42.0, curl=6.0, spread=16.0), **claws('R', (0.0, -1.0, 0.0), hook=-42.0, curl=6.0, spread=16.0))
    c.key(w1 + 4, ease='out', **down)
    c.key(w1 + 13, ease='smooth', **dict(down, hips=(0.0, -0.20, 0.20), hips_rot=(24, 0, 0), jaw=(6, 0, 0), **mids(pitch=-26, out=28, fore=-10, claw=8)))
    c.key(w1 + 24, ease='smooth', **dict(rest, hips=(0.0, -0.08, 0.06), hips_rot=(10, 0, 0), chest=(6, 0, 0), handL=(0.64, 0.46, 0.44), handR=(-0.66, 0.52, 0.36),
                                         wristL=np.array([0.4]), wristR=np.array([0.4]), curlL=np.array([10.0]), curlR=np.array([10.0])))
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
    paws = {'handL_rot': (-36, 0, 0), 'handR_rot': (-36, 0, 0), 'faceL': PAW, 'faceR': PAW, 'curlL': np.array([10.0]), 'curlR': np.array([10.0])}
    coil = dict(
        rest,
        hips=(0.0, -0.12, -0.10), hips_rot=(14, 0, 0), belly=(8, 0, 0), chest=(8, 0, 0),
        neck=(-10, 0, 0), head=(-10, 0, 0), jaw=(18, 0, 0),
        handL=(0.72, 0.27, 0.46), handR=(-0.72, 0.27, 0.46), **paws,
        **mids(pitch=-52, out=24, fore=20, claw=10),
    )
    c.key(w0 - 8, ease='smooth', **coil)
    drive = dict(
        rest,
        hips=(0.0, -0.20, 0.34), hips_rot=(28, 0, 0), belly=(12, 0, 0), chest=(12, 0, 0),
        neck=(-4, 0, 0), head=(-6, 0, 0), jaw=(14, 0, 0),  # (its brow goes down, so that the horn leads)
        handL=(0.76, 0.30, 0.68), handR=(-0.76, 0.30, 0.68), **paws,
        **mids(pitch=-46, out=26, fore=16, claw=12),
    )
    c.key(w0, ease='snap', **drive)
    c.key((w0 + w1) // 2, ease='linear', **dict(drive, hips=(0.0, -0.18, 0.38), handL=(0.76, 0.42, 0.80), handR=(-0.76, 0.27, 0.50), handL_rot=(-10, 0, 0),
                                                **mids(pitch=-38, out=26, fore=10, claw=8, right=(-50, 26, 18, 12))))
    c.key(w1, ease='linear', **dict(drive, hips=(0.0, -0.20, 0.34), handL=(0.76, 0.27, 0.50), handR=(-0.76, 0.42, 0.80), handR_rot=(-10, 0, 0),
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
        handL=(0.78, 0.36, 0.36), handR=(-0.38, 0.26, 0.46), **claws('R', (0.2, 0.3, 1.0), hook=20.0, curl=40.0),
        **mids(pitch=-32, out=30, fore=-18, claw=10),
    )
    c.key(18, ease='smooth', **scoop)
    wind = dict(
        rest,
        hips=(0.0, -0.02, -0.04), hips_rot=(-10, -24, 0), belly=(-6, -12, 0), chest=(-8, -16, 0),
        head=(6, 22, 0), jaw=(16, 0, 0),
        handL=(0.62, 1.02, 0.56), elbowL=(0.80, -0.30, -0.30), wristL=np.array([0.8]), handR=(-0.86, 1.56, -0.12), elbowR=(-0.80, -0.20, -0.50),
        **claws('R', (0.0, 0.5, 1.0), hook=-30.0, curl=42.0),
        **mids(pitch=-14, out=22, fore=-20, claw=12),
    )
    c.key(vf - 12, ease='smooth', **wind)
    c.key(vf - 5, ease='in', **dict(wind, hips=(0.0, -0.02, 0.04), hips_rot=(-5, -6, 0), belly=(-2, -3, 0), chest=(-4, -4, 0), head=(2, 6, 0),
                                    handL=(0.74, 0.78, 0.30), handR=(-0.78, 1.55, 0.45), elbowR=(-0.80, -0.20, -0.50), **claws('R', (0.0, 0.0, 1.0), hook=-34.0, curl=42.0)))
    release = dict(
        rest,
        hips=(0.0, -0.02, 0.14), hips_rot=(4, 18, 0), belly=(4, 10, 0), chest=(4, 12, 0),
        head=(-4, -18, 0), jaw=(12, 0, 0),
        handL=(0.78, 0.56, -0.04), wristL=np.array([0.6]),
        handR=leaves + [-0.07, 0.10, -0.24], elbowR=(-0.75, 0.05, -0.35), **claws('R', (0.0, -0.8, 0.6), hook=6.0, curl=-14.0, spread=14.0),
    )
    c.key(vf, ease='linear', **release)
    c.key(vf + 12, ease='out', **dict(release, hips=(0.0, -0.04, 0.12), hips_rot=(8, 24, 0),
                                      handR=leaves + [0.10, -0.34, 0.02], **claws('R', (0.2, -0.8, -0.5), hook=22.0, curl=12.0)))
    c.key(vf + 26, ease='smooth', **dict(rest, hips=(0.0, -0.04, 0.05), hips_rot=(6, 8, 0), chest=(6, 6, 0), head=(-2, -6, 0), handL=(0.76, 0.56, 0.08),
                                         handR=(-0.60, 0.72, 0.66), elbowR=(-0.80, -0.20, -0.30), wristR=np.array([0.7]), curlR=np.array([12.0]),
                                         **mids(pitch=-6, out=10, fore=-12, claw=8, right=(12, 6, -18, 8))))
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
        handL=(0.72, 0.36, 0.30), handR=(-0.72, 0.36, 0.30),
        **mids(pitch=-20, out=26, fore=-16, claw=10),
    )
    c.key(s0 - 16, ease='smooth', **gather)
    howl = dict(
        rest,
        hips=(0.0, -0.01, -0.04), hips_rot=(-14, 0, 0), belly=(-11, 0, 0), chest=(-13, 0, 0),
        neck=(-14, 0, 0), head=(-22, 0, 0), jaw=(32, 0, 0),
        handL=(0.98, 1.56, 0.16), handR=(-1.02, 1.50, 0.12),  # (its arms thrown wide, claws up and palms ahead)
        elbowL=(0.70, -0.60, -0.40), elbowR=(-0.70, -0.60, -0.40),
        **claws('L', (0.0, 0.1, 1.0), hook=-20.0, curl=14.0, spread=22.0), **claws('R', (0.0, 0.1, 1.0), hook=-20.0, curl=14.0, spread=22.0),
        **mids(pitch=-26, out=34, fore=-14, claw=-12),
    )
    c.key(s0, ease='out', **howl)
    c.key((s0 + s1) // 2, ease='smooth', **dict(howl, chest=(-16, 4, 0), head=(-26, 6, 0), jaw=(35, 0, 0)))
    c.key(s1, ease='smooth', **dict(howl, chest=(-14, -4, 0), head=(-22, -6, 0), jaw=(28, 0, 0)))
    c.key(f, ease='smooth', **rest)
    return c.layer(reachable(mod, sk))


def blows():
    return (gnoph_gore, gnoph_sweep, gnoph_maul, gnoph_maul_2, gnoph_maul_3, gnoph_rush, gnoph_ice, gnoph_howl)
