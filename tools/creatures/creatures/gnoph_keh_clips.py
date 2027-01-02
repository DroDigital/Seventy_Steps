"""
The Gnoph-keh's carried clips (docs/CREATURE_MODELS.md §8; docs/creature_models/gnoph_keh.md): "walked sometimes on two legs, sometimes
on four, and sometimes on six." At rest it stands hunched with frosty breathing through the shoulders, middle rib-limbs twitching and
testing the air, horned head scenting the snow; it prowls on FOUR limbs (2 long upper arms + 2 hind legs) in `walk`; it charges low
on ALL SIX limbs (long arms, middle rib-limbs, hind legs) in `run`; it shuffles round to `turn`; and it flinches from four sides.
Its blows are in gnoph_keh_blows.py, stagger and death in gnoph_keh_fall.py.
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np

from keykit import Clip
from motion import wander
from rig import euler, qmul, qrot

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['gnoph_keh']


def step(u, duty, half, lift):
    u = u % 1.0
    if u < duty:
        return half * (1.0 - 2.0 * u / duty), 0.0, 0.0
    s = (u - duty) / (1.0 - duty)
    return -half * cos(pi * s), lift * sin(pi * s), s


def mids(pitch=0.0, out=0.0, fore=0.0, claw=0.0, right=None):
    """Both middle rib-limbs (FK): `pitch` swings forward/down (- forward/up, + back/down), `out` swings forward-outward clear of thighs."""
    def one(pi_, ou, fo, cl, s):
        m = 1.0 if s == 'L' else -1.0
        return {
            'midShoulder' + s: (pi_ * 0.35, -m * ou * 0.45, m * ou * 0.15),
            'midUpper' + s: (pi_ * 0.65, -m * ou * 0.35, m * ou * 0.20),
            'midFore' + s: (fo, 0.0, 0.0),
            'midHand' + s: (-fo * 0.3, 0.0, 0.0),
            'midClaw' + s: (cl, 0.0, 0.0),
        }
    r = right if right is not None else (pitch, out, fore, claw)
    return {**one(pitch, out, fore, claw, 'L'), **one(*r, 'R')}


def carried(b):
    """Every channel a one-shot clip keys, at the carried hunched stance."""
    out = {n: (0.0, 0.0, 0.0) for n in ('hips_rot', 'belly', 'chest', 'neck', 'head', 'jaw', 'horn',
                                         'clavicleL', 'clavicleR', 'handL_rot', 'handR_rot',
                                         'toeL', 'toeR', 'heelL', 'heelR', 'shag0', 'shag1', 'shag2', 'shag3')}
    out.update(mids())
    out['hips'] = np.asarray(b['hips'], float)
    for k in ('handL', 'handR', 'footL', 'footR', 'footL_rot', 'footR_rot', 'elbowL', 'elbowR', 'kneeL', 'kneeR'):
        out[k] = np.asarray(b[k], float)
    for s in 'LR':
        out.update({k + s: np.array([0.0]) for k in ('curl', 'spread', 'wrist', 'hook')})
        out['face' + s] = np.zeros(3)
    return out


def claws(s, face, hook=0.0, curl=0.0, spread=0.0, wrist=1.0):
    """A long hand at work (gnoph_keh.solve): going on from its forearm as far as `wrist` says, its palm looking `face`'s way, bent toward it by `hook`, its claws
    closed by `curl` and apart by `spread` degrees."""
    return {'wrist' + s: np.array([wrist]), 'face' + s: np.asarray(face, float), 'hook' + s: np.array([hook]), 'curl' + s: np.array([curl]), 'spread' + s: np.array([spread])}


PAW = (0.0, -0.4, -1.0)  # where a long hand's palm looks that is walked on: down and back, its claws in the snow ahead of it


def reachable(mod, sk):
    """Keep planted hind feet within reach (dipping hips if needed) and clamp upper-arm IK targets inside 97% of arm length."""
    lm = mod.limbs(sk)
    leg_lim = {s: lm.length['thigh' + s] + lm.length['shin' + s] - 0.01 for s in 'LR'}
    arm_lim = {s: (lm.length['upperArm' + s] + lm.length['foreArm' + s]) * 0.965 for s in 'LR'}
    hips0 = sk.head[sk.index('hips')]
    off_leg = {s: sk.offset(sk.index('thigh' + s)) for s in 'LR'}
    off_b = sk.offset(sk.index('belly'))
    off_c = sk.offset(sk.index('chest'))
    off_cl = {s: sk.offset(sk.index('clavicle' + s)) for s in 'LR'}
    off_sh = {s: sk.offset(sk.index('upperArm' + s)) for s in 'LR'}

    def fix(f, ch):
        h = ch.v('hips')
        qh = euler(*ch.v('hips_rot'))
        drop = 0.0
        for s in 'LR':
            hip = hips0 + h + qrot(qh, off_leg[s])
            foot = ch.v('foot' + s)
            d = hip - foot
            r = float(np.linalg.norm(d))
            if r > leg_lim[s]:
                horiz = float(d[0] * d[0] + d[2] * d[2])
                avail = np.sqrt(max(leg_lim[s] * leg_lim[s] - horiz, 1e-6))
                drop = max(drop, max(0.0, d[1] - avail))
        if drop > 0.0:
            h = h + [0.0, -drop, 0.0]
            ch['hips'] = h
        # Clamp upper arms cleanly inside actual posed shoulder reach
        wp_h = hips0 + h
        qb = qmul(qh, euler(*ch.v('belly')))
        wp_b = wp_h + qrot(qh, off_b)
        qc = qmul(qb, euler(*ch.v('chest')))
        wp_c = wp_b + qrot(qb, off_c)
        for s in 'LR':
            qcl = qmul(qc, euler(*ch.v('clavicle' + s)))
            sh = wp_c + qrot(qc, off_cl[s]) + qrot(qcl, off_sh[s])
            tgt = ch.v('hand' + s)
            d = tgt - sh
            r = float(np.linalg.norm(d))
            if r > arm_lim[s]:
                ch['hand' + s] = sh + d * (arm_lim[s] / r)
    return fix


def idle(sk, mod):
    n = 240
    b = mod.base(sk)
    c = Clip('idle', n, loop=True, base=b)
    rest = carried(b)
    c.key(0, **rest)
    c.key(55, ease='smooth', **dict(rest, neck=(4, 12, 3), head=(6, 18, 4), jaw=(6, 0, 0),
                                    **mids(pitch=-10, out=8, fore=-8, claw=10, right=(0, 2, 0, 0))))
    c.key(115, ease='smooth', **dict(rest, neck=(8, -4, -2), head=(10, -8, -3), jaw=(10, 0, 0),
                                     **mids(pitch=0, out=2, fore=0, claw=0, right=(-12, 10, -10, 12))))
    c.key(175, ease='smooth', **dict(rest, neck=(3, -12, -4), head=(5, -18, -5), jaw=(4, 0, 0),
                                     **mids(pitch=-6, out=6, fore=-4, claw=6)))
    c.key(n, ease='smooth', **rest)

    def life(f, ch):
        u = f / n
        breath = sin(tau * 3 * u)
        sway = wander(u, 3, seed=2.1)
        ch.add('hips', (0.012 * sway, 0.010 * breath, 0.0))
        ch.add('belly', (1.5 * breath, 0.0, 1.0 * sway))
        ch.add('chest', (-2.5 * breath, 0.0, 1.0 * sway))
        for s, m, ph in (('L', 1.0, 0.0), ('R', -1.0, 1.8)):
            tw = sin(tau * 5 * u + ph)
            ch.add('midUpper' + s, (4.0 * tw, 0.0, m * 3.0 * cos(tau * 4 * u + ph)))
            ch.add('midClaw' + s, (12.0 * tw, 0.0, 0.0))
            ch['hand' + s] = ch.v('hand' + s) + [0.01 * m * breath, -0.008 * breath, 0.0]
        for k in range(4):
            ch.add(f'shag{k}', (3.5 * breath + 2.0 * wander(u, 4, seed=0.4 + k), 0.0, 0.0))
    c.layer(life)
    c.layer(reachable(mod, sk))
    c.plant('footL', 0, n)
    c.plant('footR', 0, n)
    return c


def walk(sk, mod):
    """Four-limbed knuckle prowl: heavy hind feet and long upper arms alternating, middle rib-limbs carried tucked clear."""
    frames, stride, duty = 48, 0.92, 0.62
    half = stride * duty / 2
    b = mod.base(sk)
    c = Clip('walk', frames, loop=True, stride=stride, base=b)

    def prowl(f, ch):
        u = f / frames
        a = tau * u
        for s, ph, m in (('L', 0.0, 1.0), ('R', 0.5, -1.0)):
            dz, dy, sw = step(u - ph, duty, half, 0.11)
            ch['foot' + s] = np.array([0.27 * m, 0.15 + dy, -0.14 + dz])
            ch['foot' + s + '_rot'] = (-16.0 * sin(pi * sw), m * 4.0, 0.0)
            adz, ady, asw = step(u - (ph + 0.5), duty, half * 0.85, 0.13)
            ch['hand' + s] = np.array([0.74 * m, 0.28 + ady, 0.34 + adz])
            ch['hand' + s + '_rot'] = (-34.0 + 40.0 * sin(pi * asw), 0.0, 0.0)  # (it trails as it is lifted, and reaches out as it comes down)
            ch['face' + s] = np.asarray(PAW)
            ch['curl' + s] = np.array([10.0 + 22.0 * sin(pi * asw)])
            # the middle limbs hang before the thighs, inside the long arms, and swing with the leg of the other side: the forearm later than the shoulder, the claws last
            ch['midShoulder' + s] = (-9.0 + 6.0 * sin(a + ph * tau), -m * 8.0, m * 3.0)
            ch['midUpper' + s] = (-13.0 + 9.0 * sin(a + ph * tau - 0.4), -m * 5.0, m * 3.0)
            ch['midFore' + s] = (-16.0 + 9.0 * sin(a + ph * tau - 1.0), 0.0, 0.0)
            ch['midHand' + s] = (10.0 + 8.0 * sin(a + ph * tau - 1.6), 0.0, 0.0)
            ch['midClaw' + s] = (12.0 + 6.0 * sin(a + ph * tau - 2.0), 0.0, 0.0)
        ch['hips'] = np.array([0.025 * sin(a), -0.08 + 0.02 * cos(2 * a), 0.04])
        ch['hips_rot'] = (8.0 + 2.0 * cos(2 * a), -5.0 * cos(a), 4.0 * sin(a))
        ch['belly'] = (6.0, 3.0 * cos(a), -2.0 * sin(a))
        ch['chest'] = (6.0, 4.0 * cos(a), -2.5 * sin(a))
        ch['neck'] = (-12.0, -3.0 * cos(a), 0.0)
        ch['head'] = (-14.0 + 2.0 * cos(2 * a), -4.0 * cos(a), 0.0)
    c.layer(prowl)
    c.layer(reachable(mod, sk))
    c.plant('footL', 1, int(duty * frames) - 1)
    c.plant('footR', int(0.5 * frames) + 1, int((0.5 + duty) * frames) - 1)
    c.mark(footL=0, handR=0, footR=frames // 2, handL=frames // 2)
    return c


def run(sk, mod):
    """Low, ferocious SIX-LIMBED polar sprint: long upper arms, middle rib-limbs reaching down to the snow, and stout hind legs driving."""
    frames, stride, duty = 28, 1.85, 0.44
    half = stride * duty / 2
    b = mod.base(sk)
    c = Clip('run', frames, loop=True, stride=stride, base=b)

    def sprint6(f, ch):
        u = f / frames
        a = tau * u
        for s, ph_h, ph_m, ph_a, m in (('L', 0.0, 0.38, 0.68, 1.0), ('R', 0.14, 0.52, 0.82, -1.0)):
            dz, dy, sw = step(u - ph_h, duty, half * 0.60, 0.10)
            ch['foot' + s] = np.array([0.30 * m, 0.15 + dy, -0.30 + dz])
            ch['foot' + s + '_rot'] = (-16.0 * sin(pi * sw), m * 5.0, 0.0)
            # the middle limbs run too, inside the long arms: each claws the snow at `ph_m`, is drawn back under the belly, and comes forward folded
            am = tau * (u - ph_m) + 1.25
            fold = max(0.0, -sin(am))
            ch['midShoulder' + s] = (-10.0 - 13.0 * cos(am), -m * 16.0, m * 7.0)
            ch['midUpper' + s] = (-16.0 - 19.0 * cos(am - 0.2), -m * 10.0, m * 7.0)
            ch['midFore' + s] = (-6.0 - 46.0 * fold, 0.0, 0.0)
            ch['midHand' + s] = (-8.0 + 42.0 * fold, 0.0, 0.0)
            ch['midClaw' + s] = (-6.0 + 30.0 * fold, 0.0, 0.0)
            # Long upper arms drive wide and low ahead
            adz, ady, asw = step(u - ph_a, duty, half * 0.68, 0.15)
            ch['hand' + s] = np.array([0.78 * m, 0.26 + ady, 0.56 + adz])
            ch['hand' + s + '_rot'] = (-38.0 + 52.0 * sin(pi * asw), 0.0, 0.0)
            ch['face' + s] = np.asarray(PAW)
            ch['curl' + s] = np.array([8.0 + 24.0 * sin(pi * asw)])
        ch['hips'] = np.array([0.02 * sin(a), -0.13 + 0.035 * cos(a), 0.08])
        ch['hips_rot'] = (19.0 + 4.0 * sin(a), 3.0 * cos(a), 3.0 * sin(a))
        ch['belly'] = (10.0 + 4.0 * sin(a - 0.5), 0.0, 0.0)
        ch['chest'] = (8.0 + 4.0 * sin(a - 0.8), 0.0, 0.0)
        ch['neck'] = (-18.0, 0.0, 0.0)
        ch['head'] = (-20.0 - 4.0 * sin(a), 0.0, 0.0)
        ch['jaw'] = (12.0 + 5.0 * sin(a), 0.0, 0.0)
    c.layer(sprint6)
    c.layer(reachable(mod, sk))
    c.mark(footL=0, footR=4, midClawL=11, midClawR=15, handL=19, handR=23)
    return c


def turn(sk, mod):
    frames, stride, duty = 40, 0.85, 0.60
    half = stride * duty / 2
    b = mod.base(sk)
    c = Clip('turn', frames, loop=True, stride=stride, base=b)

    def pivot(f, ch):
        u = f / frames
        a = tau * u
        for s, ph, m in (('L', 0.0, 1.0), ('R', 0.5, -1.0)):
            ang, dy, sw = step(u - ph, duty, half, 0.08)
            p = np.asarray(b['foot' + s], float)
            ch['foot' + s] = np.array([p[0] * cos(ang) + p[2] * sin(ang), p[1] + dy, -p[0] * sin(ang) + p[2] * cos(ang)])
            ch['foot' + s + '_rot'] = (-10.0 * sin(pi * sw), np.degrees(ang), 0.0)
        ch['hips'] = np.array([0.02 * sin(a), -0.04, 0.0])
        ch['hips_rot'] = (2.0, 6.0, 3.0 * sin(a))
        ch['chest'] = (0.0, 8.0, 0.0)
        ch['head'] = (0.0, 14.0, 0.0)
    c.layer(pivot)
    c.layer(reachable(mod, sk))
    c.mark(footL=0, footR=frames // 2)
    return c


def _flinch(name, frames, peak, **at_peak):
    def make(sk, mod):
        b = mod.base(sk)
        rest = carried(b)
        c = Clip(name, frames, base=b)
        c.key(0, **rest)
        hit = dict(rest, **at_peak)
        c.key(peak, ease='out', **hit)
        rebound = dict(rest)
        for k, v in at_peak.items():
            if k.startswith(('hand', 'foot')):
                continue
            bv = np.asarray(rest[k], float)
            rebound[k] = bv - 0.18 * (np.asarray(v, float) - bv)
        c.key(int(peak + (frames - peak) * 0.48), ease='smooth', **rebound)
        c.key(frames, ease='smooth', **rest)
        c.plant('footL', 0, frames)
        c.plant('footR', 0, frames)
        return c.layer(reachable(mod, sk))
    return make


hurt_front = _flinch(
    'hurt_front', 20, 4,
    hips=(0.0, -0.05, -0.08), hips_rot=(-10, 0, 0), belly=(-6, 0, 0), chest=(-8, 0, 0), head=(-14, 0, 0), jaw=(18, 0, 0),
    handL=(0.72, 0.58, 0.12), handR=(-0.72, 0.58, 0.12), **mids(pitch=-14, out=16, fore=-10, claw=10),
)
hurt_back = _flinch(
    'hurt_back', 20, 4,
    hips=(0.0, -0.06, 0.08), hips_rot=(10, 0, 0), belly=(6, 0, 0), chest=(8, 0, 0), head=(10, 0, 0), jaw=(14, 0, 0),
    handL=(0.66, 0.42, 0.30), handR=(-0.66, 0.42, 0.30), **mids(pitch=12, out=10, fore=8, claw=6),
)
hurt_left = _flinch(
    'hurt_left', 20, 4,
    hips=(-0.05, -0.04, 0.0), hips_rot=(0, -8, -8), chest=(0, -10, -6), head=(-4, -14, -8), jaw=(14, 0, 0),
    handL=(0.76, 0.62, 0.14), handR=(-0.78, 0.60, 0.22), **mids(pitch=-14, out=14, fore=-18, claw=12, right=(-18, 8, -26, 8)),
)
hurt_right = _flinch(
    'hurt_right', 20, 4,
    hips=(0.05, -0.04, 0.0), hips_rot=(0, 8, 8), chest=(0, 10, 6), head=(-4, 14, 8), jaw=(14, 0, 0),
    handL=(0.64, 0.52, 0.18), handR=(-0.74, 0.60, 0.14), **mids(pitch=4, out=6, fore=0, claw=0, right=(-14, 18, -10, 12)),
)


def clips(sk, mod):
    import gnoph_keh_blows as blows
    import gnoph_keh_fall as fall
    carried_ = [make(sk, mod) for make in (idle, walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right)]
    return carried_ + [make(sk, mod) for make in (fall.stagger, fall.death, *blows.blows())]
