"""
The being of Ib struck, staggered and slain (docs/creature_models/being_of_ib.md). It is soft: a wound does not jar it, it goes through
it. Each flinch gives at the place struck and the rest of it follows; the flames fly the other way. Staggered, it all but loses the
platter. Slain, the dish goes out of its paws and falls first, its flames gone; then its knees give, it sinks down into itself, its trunk
folds over them, and it lies there and spreads a little, as a jelly does that has nothing to hold it. All of it is invented to fit.
"""

from __future__ import annotations

from math import cos, sin, tau

import numpy as np

from keykit import Clip

import being_of_ib_jelly as jelly
from being_of_ib_kit import MOVES, alive, begin, burning, ears, end, put, rest, smooth, stand

FLINCH = 26


def _flinch(name, jolt, hit, over):
    """Struck: at its worst by frame 5 (`hit`: offsets from the carried pose), thrown a little past rest the other way (`over`) by 14."""
    def make(sk, mod):
        c = Clip(name, FLINCH, base=mod.base(sk))
        r = rest(c.base)
        begin(c, r)
        at = lambda d, k=1.0: {n: np.asarray(r[n], float) + k * np.asarray(v, float) for n, v in d.items()}  # noqa: E731
        put(c, 5, 'out', 0.5, **at(hit))
        put(c, 14, 'smooth', 0.6, **{**at(hit, -0.12), **at(over)})
        end(c, {k: r[k] for k in {**hit, **over}})
        c.layer(alive(FLINCH, 1.0, 1.3, lips=1.6))
        c.layer(burning(c))
        c.layer(jelly.Jelly([(1, *jolt)]).layer(FLINCH, 5))
        stand(c)
        return c
    return make


hurt_front = _flinch('hurt_front', (-0.9, 0.2), dict(
    hips=(0.0, -0.030, -0.060), hips_rot=(-5, 0, 0), spine=(-9, 0, 0), chest=(-7, 0, 0), neck=(6, 0, 0), head=(-14, 3, 5), neck_at=(0.0, 0.0, -0.022),
    plate=(0.0, 0.055, 0.030), plate_rot=(-14, 0, 5), jaw=(2, 0, 0), lipU_at=(0.0, 0.004, 0.018), lipD_at=(0.0, -0.004, 0.018), morph_empty=(0.7,),
    morph_bulge=(1.0,), morph_pout=(0.7,), scapL=(0, 0, 8), scapR=(0, 0, -8), pressL=(18,), pressR=(18,), **ears(26, 0)),
    dict(plate=(0.0, -0.030, 0.0), plate_rot=(5, 0, -3), head=(7, -2, -3), spine=(3, 0, 0), **ears(-6, 0)))
hurt_back = _flinch('hurt_back', (0.8, 0.2), dict(
    hips=(0.0, -0.035, 0.050), hips_rot=(4, 0, 0), spine=(9, 0, 0), chest=(6, 0, 0), neck=(-9, 0, 0), head=(-13, -3, -4), neck_at=(0.0, 0.006, 0.020),
    plate=(0.0, -0.035, 0.045), plate_rot=(12, 0, -4), jaw=(3, 0, 0), lipD_at=(0.0, -0.003, 0.014), morph_full=(0.8,), morph_bulge=(1.0,),
    scapL=(0, -9, 6), scapR=(0, 9, -6), pressL=(16,), pressR=(16,), **ears(-14, 6)),
    dict(plate=(0.0, 0.030, -0.010), plate_rot=(-5, 0, 3), head=(8, 2, 3), spine=(-3, 0, 0), **ears(8, 0)))
hurt_left = _flinch('hurt_left', (0.3, -1.0), dict(
    hips=(-0.055, -0.025, -0.010), hips_rot=(0, -5, 5), spine=(2, -5, 9), chest=(2, -7, 8), neck=(0, -5, -6), head=(3, 14, -14), neck_at=(-0.016, 0.0, 0.0),
    plate=(-0.040, 0.020, 0.0), plate_rot=(2, 0, 15), jaw=(2, 0, 4), lipU_at=(-0.010, 0.0, 0.010), lipD_at=(-0.012, 0.0, 0.010), morph_bulge=(1.0,),
    morph_pout=(0.6,), scapL=(0, 0, 10), pressL=(20,), pressR=(8,), earL=(0, 34, 0), ear2L=(0, 40, 0), earR=(0, 8, 6)),
    dict(plate=(0.024, -0.016, 0.0), plate_rot=(0, 0, -6), head=(2, -6, 5), chest=(0, 3, -3), earL=(0, -10, 0), ear2L=(0, -16, 0)))
hurt_right = _flinch('hurt_right', (0.3, 1.0), dict(
    hips=(0.055, -0.025, -0.010), hips_rot=(0, 5, -5), spine=(2, 5, -9), chest=(2, 7, -8), neck=(0, 5, 6), head=(3, -14, 14), neck_at=(0.016, 0.0, 0.0),
    plate=(0.040, 0.020, 0.0), plate_rot=(2, 0, -15), jaw=(2, 0, -4), lipU_at=(0.010, 0.0, 0.010), lipD_at=(0.012, 0.0, 0.010), morph_bulge=(1.0,),
    morph_pout=(0.6,), scapR=(0, 0, -10), pressR=(20,), pressL=(8,), earR=(0, -34, 0), ear2R=(0, -40, 0), earL=(0, -8, -6)),
    dict(plate=(-0.024, -0.016, 0.0), plate_rot=(0, 0, 6), head=(2, 6, -5), chest=(0, -3, 3), earR=(0, 10, 0), ear2R=(0, 16, 0)))


def stagger(sk, mod):
    """Driven back on its heels: the trunk goes over backward a joint at a time, the head flung last; the right paw comes off the platter,
    which swings out and tips in the left, its flames streaming; it gropes after it, catches it under the rim, sways too far the other way,
    and is itself again by the last frame. (The game plays it slower for a broken guard and for a parry.)"""
    n = MOVES['stagger']['frames']
    c = Clip('stagger', n, base=mod.base(sk))
    r = rest(c.base)
    begin(c, r)
    put(c, 7, 'out', 0.6, hips=(0.03, -0.055, -0.10), hips_rot=(-9, 6, 3), spine=(-12, 5, 4), chest=(-10, 7, 5), neck=(5, -4, 4), head=(-15, -9, 9), neck_at=(0.0, 0.0, -0.02),
        plate=(0.105, 1.045, 0.475), plate_rot=(-9, 10, -24), gripR=(0.0,), handR=(-0.50, 1.24, 0.24), wristR=(-28.0, 14.0, 0.0), curlR=(-14,), spreadR=(16,),
        elbowR=(-0.9, -0.3, -0.4), jaw=(2, 0, 5), lipD_at=(0.0, -0.002, 0.018), lipU_at=(0.0, 0.002, 0.018), morph_bulge=(1.0,), morph_pout=(0.9,),
        morph_empty=(0.6,), scapL=(0, 0, 6), scapR=(0, 8, -12), pressL=(22,), kneeL=r['kneeL'] + [0.25, 0, 0], kneeR=r['kneeR'] - [0.30, 0, 0], **ears(30, 8))
    put(c, 14, 'smooth', 0.7, hips=(-0.045, -0.075, -0.035), hips_rot=(4, -6, -4), spine=(7, -5, -6), chest=(7, -8, -6), neck=(4, 3, -5), head=(5, 10, -11), neck_at=(0.0, 0.0, 0.01),
        plate=(0.015, 0.905, 0.52), plate_rot=(9, -6, 15), gripR=(0.55,), handR=(-0.40, 0.96, 0.36), wristR=(8.0, 60.0, 0.0), curlR=(6,), spreadR=(8,),
        elbowR=(-0.6, -0.6, -0.4), jaw=(4, 0, -3), lipD_at=(0.0, 0.0, 0.004), lipU_at=(0.0, 0.0, 0.004), morph_bulge=(0.6,), morph_pout=(0.6,), morph_empty=(0.0,),
        morph_full=(0.7,), scapL=(0, 0, 9), scapR=(0, 0, -4), pressL=(10,), **ears(-10, -6))
    put(c, 21, 'smooth', 0.7, hips=(0.022, -0.045, 0.012), hips_rot=(2, 3, 2), spine=(3, 3, 3), chest=(2, 4, 3), neck=(-2, 0, 2), head=(-3, -4, 5),
        plate=(-0.008, 0.975, 0.495), plate_rot=(-4, 2, -7), gripR=(1.0,), handR=r['handR'], wristR=r['wristR'], elbowR=r['elbowR'], curlR=r['curlR'], spreadR=(0,),
        jaw=(2, 0, 0), morph_full=(0.2,), morph_pout=(0.4,), pressL=(8,), pressR=(14,), **ears(10, 2))
    end(c, r)
    c.layer(alive(n, 1.0, 2.2, lips=1.4))
    c.layer(burning(c))
    c.layer(jelly.Jelly([(1, -0.9, 0.5), (12, 0.8, -0.7)]).layer(n, 6))
    stand(c)
    return c


DISH_LIES = np.array([0.47, 0.050, 0.885])  # where the platter comes to lie: on its foot, a little ahead and to its left


def death(sk, mod):
    """Slain: it stands a moment as if it listened, the platter slides out of its paws, falls, rings over on its rim and lies, its flames gone
    out as it lands; the knees give and go apart, it sinks down through its own height, the trunk folding forward a joint at a time and the
    arms let go; it comes down on its breast between its knees, the head last and turned on its cheek, and all of it shakes, slackens and
    spreads. Its lips go on a little after."""
    n = MOVES['death']['frames']
    c = Clip('death', n, base=mod.base(sk))
    r = rest(c.base)
    begin(c, r)
    k = c.key
    # the trunk: stands, sags, folds, lies
    put(c, 6, 'out', 0.6, hips=(0.0, -0.045, -0.045), hips_rot=(-5, 0, 0), spine=(-8, 0, 1), chest=(-7, 2, 2), neck=(4, 0, 0), head=(-13, 6, 6), neck_at=(0.0, 0.0, -0.015))
    put(c, 20, 'smooth', 0.8, hips=(0.0, -0.200, -0.075), hips_rot=(2, 0, 2), spine=(5, 2, 3), chest=(8, 4, 4), neck=(12, 5, 4), head=(12, 9, 10), neck_at=(0.0, -0.01, 0.0))
    put(c, 34, 'in', 0.8, hips=(0.015, -0.520, -0.060), hips_rot=(14, 2, 3), spine=(17, 4, 4), chest=(16, 6, 5), neck=(10, 10, 5), head=(2, 18, 12), neck_at=(0.0, -0.01, 0.01))
    put(c, 48, 'in', 0.5, hips=(0.020, -0.665, -0.030), hips_rot=(33, 3, 2), spine=(27, 5, 3), chest=(13, 9, 5), neck=(-26, 23, 10), head=(-19, 35, 24), neck_at=(0.0, 0.0, 0.03))
    put(c, 56, 'out', 0.6, hips=(0.020, -0.690, -0.020), hips_rot=(36, 3, 2), spine=(30, 5, 3), chest=(9, 10, 6), neck=(-26, 26, 11), head=(-20, 38, 27), neck_at=(0.0, 0.0, 0.035))
    k(n, ease='smooth', hips=(0.020, -0.704, -0.012), hips_rot=(37, 3, 2), spine=(31, 5, 3), chest=(5, 10, 6), neck=(-26, 28, 12), head=(-20, 40, 28), neck_at=(0.0, -0.004, 0.040))
    # the knees going apart, frog-wise, over feet that stay
    for s, m in (('L', 1.0), ('R', -1.0)):
        k(20, ease='smooth', **{'knee' + s: np.array([0.50 * m, 0.10, 1.0])})
        k(38, ease='smooth', **{'knee' + s: np.array([1.25 * m, 0.0, 0.75])})
        k(n, ease='smooth', **{'knee' + s: np.array([1.45 * m, -0.05, 0.70])})
        k(18, ease='smooth', **{'foot' + s: r['foot' + s], 'foot' + s + '_rot': (0.0, 0.0, 0.0)})
        k(44, ease='smooth', **{'foot' + s: r['foot' + s] + [0.035 * m, 0.0, 0.0], 'foot' + s + '_rot': (0.0, 16.0 * m, 0.0)})
    # the platter: it slides out to the left, turns over its rim, lands and rocks still
    k(5, ease='smooth', plate=(0.03, 0.965, 0.505), plate_rot=(4, 0, -6), rideP=(1.0,), gripL=(1.0,), gripR=(1.0,))
    k(12, ease='in', plate=(0.12, 0.900, 0.565), plate_rot=(14, 10, -26), rideP=(0.6,), gripL=(0.55,), gripR=(0.0,))
    k(17, ease='in', plate=(0.225, 0.660, 0.640), plate_rot=(30, 24, -40), rideP=(0.0,), gripL=(0.0,))
    k(24, ease='in', plate=(0.345, 0.150, 0.745), plate_rot=(24, 48, -44), rideP=(0.0,))
    k(28, ease='out', plate=(0.400, 0.155, 0.805), plate_rot=(-16, 62, 20))
    k(33, ease='in', plate=(0.440, 0.062, 0.850), plate_rot=(7, 72, 8))
    k(38, ease='smooth', plate=(0.460, 0.066, 0.872), plate_rot=(-5, 77, -4))
    k(43, ease='smooth', plate=DISH_LIES, plate_rot=(2, 80, 1.5))
    k(48, ease='smooth', plate=DISH_LIES, plate_rot=(0, 81, 0))
    k(n, plate=DISH_LIES, plate_rot=(0, 81, 0), rideP=(0.0,))
    k(17, ease='smooth', morph_flare=(0.5,), morph_flameout=(0.0,))
    k(26, ease='in', morph_flare=(0.0,), morph_flameout=(0.65,))
    k(36, ease='smooth', morph_flameout=(1.0,))
    # the arms let go: they drop, swing in under the trunk, and are laid out on the ground beside the head
    lies = {'L': ((0.540, 0.058, 0.355), (0.565, 0.055, 0.362)), 'R': ((-0.500, 0.076, 0.500), (-0.525, 0.074, 0.510))}  # each wrist on the ground: as it lands, as it lies
    for s, m in (('L', 1.0), ('R', -1.0)):
        landed, slid = lies[s]

        def arm(f, ease, s=s, **at):
            k(f, ease=ease, **{name + s: v for name, v in at.items()})
        arm(12, 'smooth', hand=(0.40 * m, 0.90, 0.36), ride=(1.0,), wrist=(18.0, 40.0, 0.0), curl=(4.0,), elbow=(0.6 * m, -0.5, -0.5))
        arm(22, 'smooth', face=(0.0, -1.0, 0.0, 0.0))
        arm(24, 'in', hand=(0.46 * m, 0.64, 0.12), ride=(0.7,), wrist=(24.0, 5.0, 0.0), curl=(16.0,), thumb=(0.0,), elbow=(0.9 * m, -0.1, -0.5))
        arm(31, 'smooth', face=(0.0, -1.0, 0.0, 0.85))
        arm(38, 'in', hand=(0.50 * m, 0.165, 0.28), ride=(0.0,), wrist=(-22.0, -40.0, 0.0), face=(0.0, -1.0, 0.0, 1.0), curl=(-20.0,), thumb=(-40.0,),
            elbow=(1.0 * m, 0.45, -0.3))
        arm(50, 'out', hand=landed, wrist=(-28.0, -70.0, 0.0), face=(-0.2 * m, -1.0, 0.0, 1.0), curl=(-16.0,), thumb=(-60.0,), elbow=(1.0 * m, 0.30, -0.2))
        arm(n, 'smooth', hand=slid, wrist=(-24.0, -74.0, 0.0), face=(-0.2 * m, -1.0, 0.0, 1.0), curl=(-13.0,), thumb=(-60.0,), spread=(9.0,))
        k(8, ease='out', **{'scap' + s: (0, 0, 7 * m)})
        k(40, ease='smooth', **{'scap' + s: (0, -14 * m, 5 * m)})
        k(n, ease='smooth', **{'scap' + s: (0, -20 * m, 9 * m)})
    # the face: the breath gone out of it, the eyes swelling and then sunk, the lips hung open
    k(6, ease='out', jaw=(4, 0, 0), morph_bulge=(1.0,), morph_empty=(0.7,), morph_pout=(0.9,))
    k(30, ease='smooth', jaw=(5, 0, 2), morph_bulge=(0.5,), morph_empty=(0.3,), morph_pout=(0.5,))
    k(52, ease='smooth', jaw=(9, 4, 3), morph_bulge=(0.2,), morph_empty=(0.6,), morph_pout=(0.8,), morph_slump=(0.35,))
    k(n, ease='smooth', jaw=(11, 5, 4), morph_bulge=(0.0,), morph_empty=(0.9,), morph_pout=(0.7,), morph_slump=(1.0,))
    k(28, ease='smooth', morph_slump=(0.0,))
    for f_, fold in ((8, 28), (30, -10), (54, 22), (n, 30)):
        put(c, f_, 'smooth', 0.5, **ears(fold, -10 if f_ > 40 else 4))

    def after(f, ch):
        e = smooth(f / 10) * (1.0 - smooth((f - 44) / (n - 46)))
        s = f / 60.0
        ch.add('lipU', (e * 8.0 * sin(tau * 2.1 * s), 0.0, 0.0))
        ch.add('lipD', (e * 9.0 * sin(tau * 2.6 * s + 1.0), 0.0, 0.0))
        under = smooth((f - 44) / 9)  # (the ear it lies on is folded flat along the head)
        ch.add('earR', (0.0, -42.0 * under, 0.0))
        ch.add('ear2R', (0.0, -26.0 * under, 0.0))
        ch.add('eyeL', (14.0 * smooth((f - 30) / 30), 10.0 * smooth((f - 20) / 34) + e * 5.0 * sin(tau * 1.1 * s), 0.0))
        ch.add('eyeR', (-6.0 * smooth((f - 34) / 30), 16.0 * smooth((f - 26) / 34) + e * 5.0 * cos(tau * 0.9 * s), 0.0))
        for k_, name in enumerate(('flame0', 'flame1', 'flame2')):
            ch.add(name, (e * 9.0 * sin(tau * 5.0 * s + 2 * k_), 0.0, e * 11.0 * sin(tau * 4.1 * s + k_)))
    c.layer(after)
    c.layer(jelly.Jelly([(1, -0.7, 0.3), (24, 0.5, 0.2), (44, 1.2, 0.5), (50, 0.9, -0.5)]).layer(n, 6))
    c.plant('ballL', 0, 18)
    c.plant('ballR', 0, 18)
    return c


def made():
    return (hurt_front, hurt_back, hurt_left, hurt_right, stagger, death)
