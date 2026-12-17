"""
Carried clips for the Hybrid Mummy (docs/CREATURE_MODELS.md §8; docs/creature_models/hybrid_mummy.md, Phase 14a):
idle (mechanical rigid tilt-sway, crocodile jaw twitching open, frayed linen wraps stirring), walk (stiff unbending funerary march),
run (lumbering Tomb-juggernaut advance), turn, and four directional flinches. Attacks in hybrid_mummy_blows.py, stagger/death in
hybrid_mummy_fall.py.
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
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['hybrid_mummy']


def step(u, duty, half, lift):
    u = u % 1.0
    if u < duty:
        return half * (1.0 - 2.0 * u / duty), 0.0, 0.0
    s = (u - duty) / (1.0 - duty)
    return -half * cos(pi * s), lift * sin(pi * s), s


def wraps_pose(pitch=0.0, sway=0.0):
    return {
        'wrapArmL0': (pitch * 0.4, sway * 0.35, 0.0),
        'wrapArmL1': (pitch * 0.3, -sway * 0.25, 0.0),
        'wrapArmR0': (pitch * 0.4, -sway * 0.35, 0.0),
        'wrapArmR1': (pitch * 0.3, sway * 0.25, 0.0),
        'wrapHipL0': (pitch * 0.35, sway * 0.3, 0.0),
        'wrapHipL1': (pitch * 0.4, -sway * 0.25, 0.0),
        'wrapHipR0': (pitch * 0.35, -sway * 0.3, 0.0),
        'wrapHipR1': (pitch * 0.4, sway * 0.25, 0.0),
    }


def carried(b):
    out = {n: (0.0, 0.0, 0.0) for n in (
        'hips_rot', 'spine', 'belly', 'chest', 'neck', 'head', 'jaw',
        'clavL', 'clavR', 'handL_rot', 'handR_rot', 'toeL', 'toeR', 'heelL', 'heelR',
    )}
    out.update(wraps_pose())
    out['jaw'] = (-3.0, 0.0, 0.0)
    out['hips'] = np.asarray(b['hips'], float)
    for k in ('handL', 'handR', 'footL', 'footR', 'footL_rot', 'footR_rot', 'elbowL', 'elbowR', 'kneeL', 'kneeR'):
        out[k] = np.asarray(b[k], float)
    out['curlL'] = np.array([10.0])
    out['curlR'] = np.array([10.0])
    out['scale_urn'] = np.full(3, 0.02)
    return out


def reachable(mod, sk):
    """Clamp IK ankles within leg reach and clamp hands inside 96% of actual arm length."""
    lm = mod.limbs(sk)
    leg_lim = {s: (lm.length['thigh' + s] + lm.length['shin' + s]) * 0.96 for s in 'LR'}
    arm_lim = {s: (lm.length['upperArm' + s] + lm.length['foreArm' + s]) * 0.96 for s in 'LR'}
    hips0 = sk.head[sk.index('hips')]
    off_leg = {s: sk.offset(sk.index('thigh' + s)) for s in 'LR'}
    off_sp = sk.offset(sk.index('spine'))
    off_be = sk.offset(sk.index('belly'))
    off_ch = sk.offset(sk.index('chest'))
    off_cl = {s: sk.offset(sk.index('clavicle' + s)) for s in 'LR'}
    off_ua = {s: sk.offset(sk.index('upperArm' + s)) for s in 'LR'}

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
        wp_h = hips0 + h
        qsp = qmul(qh, euler(*ch.v('spine')))
        wp_sp = wp_h + qrot(qh, off_sp)
        qbe = qmul(qsp, euler(*ch.v('belly')))
        wp_be = wp_sp + qrot(qsp, off_be)
        qch = qmul(qbe, euler(*ch.v('chest')))
        wp_ch = wp_be + qrot(qbe, off_ch)
        for s in 'LR':
            qcl = qmul(qch, euler(*ch.v('clav' + s)))
            sh = wp_ch + qrot(qch, off_cl[s]) + qrot(qcl, off_ua[s])
            tgt = ch.v('hand' + s)
            d = tgt - sh
            r = float(np.linalg.norm(d))
            if r > arm_lim[s]:
                ch['hand' + s] = sh + d * (arm_lim[s] / r)
    return fix


def idle(sk, mod):
    n = 220
    b = mod.base(sk)
    c = Clip('idle', n, loop=True, base=b)
    rest = carried(b)
    c.key(0, **rest)
    c.key(55, ease='smooth', **dict(rest, chest=(3, 0, 4), neck=(4, 10, 4), head=(4, 14, 5), jaw=(1, 0, 0)))
    c.key(115, ease='smooth', **dict(rest, chest=(4, 0, -2), neck=(5, -8, -4), head=(5, -12, -5), jaw=(3, 0, 0)))
    c.key(170, ease='smooth', **dict(rest, chest=(2, 0, 3), neck=(2, 6, 3), head=(2, 8, 2), jaw=(0, 0, 0)))
    c.key(n, ease='smooth', **rest)

    def life(f, ch):
        u = f / n
        sw = wander(u, 3, seed=3.1)
        ch.add('hips_rot', (0.0, 0.0, 2.0 * sw))
        ch.add('belly', (1.2 * sin(tau * 3 * u), 0.0, 1.5 * sw))
        for k, v in wraps_pose(pitch=3.0 * sin(tau * 2 * u), sway=4.0 * sw).items():
            ch.add(k, v)
    c.layer(life)
    c.layer(reachable(mod, sk))
    c.plant('footL', 0, n)
    c.plant('footR', 0, n)
    return c


def walk(sk, mod):
    """Stiff unbending processional tomb march."""
    frames, stride, duty = 44, 0.72, 0.64
    half = stride * duty / 2
    b = mod.base(sk)
    c = Clip('walk', frames, loop=True, stride=stride, base=b)

    def march(f, ch):
        u = f / frames
        a = tau * u
        for s, ph, m in (('L', 0.0, 1.0), ('R', 0.5, -1.0)):
            dz, dy, sw = step(u - ph, duty, half, 0.08)
            ch['foot' + s] = np.array([0.18 * m, 0.115 + dy, dz])
            ch['foot' + s + '_rot'] = (-12.0 * sin(pi * sw), m * 3.0, 0.0)
            sw_a = sin(a + ph * tau)
            ch['hand' + s] = np.array([0.525 * m, 1.24 + 0.03 * cos(a + ph * tau), 0.26 + 0.10 * sw_a])
            ch['hand' + s + '_rot'] = (-6.0 * sw_a, 0.0, 0.0)
        ch['hips'] = np.array([0.02 * sin(a), -0.02 + 0.015 * abs(sin(a)), 0.0])
        ch['hips_rot'] = (2.0, -4.0 * cos(a), 3.5 * sin(a))
        ch['spine'] = (2.0, 3.0 * cos(a), -2.5 * sin(a))
        ch['belly'] = (2.0, 3.0 * cos(a), -2.0 * sin(a))
        ch['chest'] = (3.0, 4.0 * cos(a), -2.0 * sin(a))
        ch['head'] = (-4.0, -4.0 * cos(a), 2.0 * sin(a))
        ch['jaw'] = (0.0 + 3.0 * cos(2 * a), 0.0, 0.0)
        for k, v in wraps_pose(pitch=8.0, sway=6.0 * sin(a)).items():
            ch[k] = v
    c.layer(march)
    c.layer(reachable(mod, sk))
    c.plant('footL', 1, int(duty * frames) - 1)
    c.plant('footR', int(0.5 * frames) + 1, int((0.5 + duty) * frames) - 1)
    c.mark(footL=0, footR=frames // 2)
    return c


def run(sk, mod):
    """Heavy stiff-legged funeral stride."""
    frames, stride, duty = 32, 0.96, 0.56
    half = stride * duty / 2
    b = mod.base(sk)
    c = Clip('run', frames, loop=True, stride=stride, base=b)

    def stride_fn(f, ch):
        u = f / frames
        a = tau * u
        for s, ph, m in (('L', 0.0, 1.0), ('R', 0.5, -1.0)):
            dz, dy, sw = step(u - ph, duty, half, 0.11)
            ch['foot' + s] = np.array([0.18 * m, 0.115 + dy, dz])
            ch['foot' + s + '_rot'] = (-18.0 * sin(pi * sw), m * 4.0, 0.0)
            sw_a = sin(a + ph * tau)
            ch['hand' + s] = np.array([0.545 * m, 1.28 + 0.05 * cos(a + ph * tau), 0.28 + 0.16 * sw_a])
            ch['hand' + s + '_rot'] = (-10.0 * sw_a, 0.0, 0.0)
        ch['hips'] = np.array([0.025 * sin(a), -0.04 + 0.02 * abs(sin(a)), 0.02])
        ch['hips_rot'] = (6.0, -6.0 * cos(a), 4.5 * sin(a))
        ch['spine'] = (4.0, 4.0 * cos(a), -2.5 * sin(a))
        ch['chest'] = (6.0, 6.0 * cos(a), -2.5 * sin(a))
        ch['head'] = (-6.0, -5.0 * cos(a), 2.0 * sin(a))
        ch['jaw'] = (4.0 + 3.0 * cos(2 * a), 0.0, 0.0)
        for k, v in wraps_pose(pitch=14.0, sway=9.0 * sin(a)).items():
            ch[k] = v
    c.layer(stride_fn)
    c.layer(reachable(mod, sk))
    c.plant('footL', 1, int(duty * frames) - 1)
    c.plant('footR', int(0.5 * frames) + 1, int((0.5 + duty) * frames) - 1)
    c.mark(footL=0, footR=frames // 2)
    return c


def turn(sk, mod):
    frames = 28
    b = mod.base(sk)
    c = Clip('turn', frames, loop=True, stride=1.0, base=b)

    def step_turn(f, ch):
        u = f / frames
        a = tau * u
        for s, ph, m in (('L', 0.0, 1.0), ('R', 0.5, -1.0)):
            _, dy, _ = step(u - ph, 0.6, 0.05, 0.07)
            ch['foot' + s] = np.array([0.18 * m, 0.115 + dy, 0.0])
        ch['hips_rot'] = (0.0, 6.0 * sin(a), 3.0 * sin(a))
        ch['chest'] = (0.0, 6.0 * cos(a), 0.0)
        ch['head'] = (4.0, 10.0 * sin(a), 0.0)
        for k, v in wraps_pose(pitch=4.0, sway=5.0 * sin(a)).items():
            ch[k] = v
    c.layer(step_turn)
    c.layer(reachable(mod, sk))
    return c


def _hurt(name, body_rot, head_rot):
    def make(sk, mod):
        frames = 22
        b = mod.base(sk)
        rest = carried(b)
        c = Clip(name, frames, base=b)
        c.key(0, **rest)
        hit = dict(
            rest,
            hips=(0.0, -0.02, -0.04), hips_rot=body_rot, spine=(body_rot[0] * 0.5, body_rot[1] * 0.5, 0.0),
            chest=body_rot, neck=(-head_rot[0] * 0.4, head_rot[1] * 0.4, 0.0), head=head_rot, jaw=(16.0, 0.0, 0.0),
            handL=(0.56, 1.30, 0.20), handR=(-0.56, 1.30, 0.20),
            **wraps_pose(pitch=10.0, sway=head_rot[1] * 0.4),
        )
        c.key(6, ease='out', **hit)
        c.key(frames, ease='smooth', **rest)
        c.plant('footL', 0, frames)
        c.plant('footR', 0, frames)
        return c.layer(reachable(mod, sk))
    return make


def clips(sk, mod):
    import hybrid_mummy_blows as blows
    import hybrid_mummy_fall as fall
    return [
        idle(sk, mod), walk(sk, mod), run(sk, mod), turn(sk, mod),
        _hurt('hurt_front', (-8, 0, 0), (-14, 4, 0))(sk, mod),
        _hurt('hurt_back', (8, 0, 0), (12, -4, 0))(sk, mod),
        _hurt('hurt_left', (-4, 10, -6), (-8, 14, -6))(sk, mod),
        _hurt('hurt_right', (-4, -10, 6), (-8, -14, 6))(sk, mod),
        fall.stagger(sk, mod), fall.death(sk, mod),
        blows.mummy_snap(sk, mod), blows.mummy_slam(sk, mod), blows.mummy_grab(sk, mod),
        blows.mummy_swipe(sk, mod), blows.mummy_swipe_2(sk, mod), blows.mummy_urn(sk, mod), blows.mummy_groan(sk, mod),
    ]
