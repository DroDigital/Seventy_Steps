"""
Carried clips for the Nameless City Reptile (docs/CREATURE_MODELS.md §8; docs/creature_models/nameless_city_reptile.md, Phase 14a):
idle (low alert rib-breathing, flickering alligator jaw & subtle tail/finger flex on the desert stone), walk (low quadrupedal croc-seal
crawl on all four limbs with human-like forehands planting alternately), run (fast sinuous low rush), turn, and four directional
flinches. Attack blows live in nameless_city_reptile_blows.py, stagger/death in nameless_city_reptile_fall.py.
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
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['nameless_city_reptile']


def step(u, duty, half, lift):
    u = u % 1.0
    if u < duty:
        return half * (1.0 - 2.0 * u / duty), 0.0, 0.0
    s = (u - duty) / (1.0 - duty)
    return -half * cos(pi * s), lift * sin(pi * s), s


def tail_pose(yaw0=0.0, yaw1=0.0, pitch0=0.0):
    return {
        'tail0': (pitch0 * 0.4, yaw0 * 0.35, 0.0),
        'tail1': (pitch0 * 0.3, yaw0 * 0.45 + yaw1 * 0.25, 0.0),
        'tail2': (0.0, yaw0 * 0.35 + yaw1 * 0.45, 0.0),
        'tail3': (0.0, yaw1 * 0.45, 0.0),
        'tail4': (-4.0, yaw1 * 0.35, 0.0),
    }


def cloth_pose(pitch=0.0, sway=0.0):
    return {
        'robeL': (pitch * 0.35, sway * 0.5, 0.0),
        'robeR': (pitch * 0.35, -sway * 0.5, 0.0),
        'hemB0': (pitch * 0.25, sway * 0.6, 0.0),
        'hemB1': (pitch * 0.35, -sway * 0.5, 0.0),
        'sashL': (pitch * 0.25, sway * 0.4, 0.0),
        'sashR': (pitch * 0.25, -sway * 0.4, 0.0),
    }


def carried(b):
    out = {n: (0.0, 0.0, 0.0) for n in (
        'hips_rot', 'spine', 'chest', 'neck', 'head', 'jaw',
        'clavL', 'clavR', 'handL', 'handR', 'handL_rot', 'handR_rot',
        'fingersL', 'fingersR', 'thumbL', 'thumbR', 'toeL', 'toeR', 'heelL', 'heelR',
    )}
    out.update(tail_pose())
    out.update(cloth_pose())
    out['hips'] = np.asarray(b['hips'], float)
    for k in ('handL', 'handR', 'footL', 'footR', 'footL_rot', 'footR_rot', 'elbowL', 'elbowR', 'kneeL', 'kneeR'):
        if k in b:
            out[k] = np.asarray(b[k], float)
    # Note: 'handL'/'handR' channels drive IK wrist target; 'handL_rot'/'handR_rot' rotate wristL/R,
    # and bone names 'handL'/'handR' (palms) are in free with zero rotation at carried rest; 'shard' concealed via SCALES
    out['handL_bone'] = (0.0, 0.0, 0.0)
    out['scale_shard'] = np.full(3, 0.02)
    return out


def reachable(mod, sk):
    """Clamp IK hind-foot and fore-wrist targets smoothly within 96% of actual posed limb length."""
    lm = mod.limbs(sk)
    leg_lim = {s: (lm.length['thigh' + s] + lm.length['shin' + s]) * 0.96 for s in 'LR'}
    arm_lim = {s: (lm.length['upperArm' + s] + lm.length['foreArm' + s]) * 0.96 for s in 'LR'}
    hips0 = sk.head[sk.index('hips')]
    off_leg = {s: sk.offset(sk.index('thigh' + s)) for s in 'LR'}
    off_sp = sk.offset(sk.index('spine'))
    off_ch = sk.offset(sk.index('chest'))
    off_sh = {s: sk.offset(sk.index('shoulder' + s)) for s in 'LR'}
    off_ua = {s: sk.offset(sk.index('upperArm' + s)) for s in 'LR'}

    def fix(f, ch):
        h = ch.v('hips')
        qh = euler(*ch.v('hips_rot'))
        for s in 'LR':
            hip = hips0 + h + qrot(qh, off_leg[s])
            foot = ch.v('foot' + s)
            d = foot - hip
            r = float(np.linalg.norm(d))
            if r > leg_lim[s]:
                ch['foot' + s] = hip + d * (leg_lim[s] / r)
        wp_h = hips0 + h
        qsp = qmul(qh, euler(*ch.v('spine')))
        wp_sp = wp_h + qrot(qh, off_sp)
        qch = qmul(qsp, euler(*ch.v('chest')))
        wp_ch = wp_sp + qrot(qsp, off_ch)
        for s in 'LR':
            qcl = qmul(qch, euler(*ch.v('clav' + s)))
            sh = wp_ch + qrot(qch, off_sh[s]) + qrot(qcl, off_ua[s])
            tgt = ch.v('hand' + s)
            d = tgt - sh
            r = float(np.linalg.norm(d))
            if r > arm_lim[s]:
                ch['hand' + s] = sh + d * (arm_lim[s] / r)
    return fix


def idle(sk, mod):
    n = 210
    b = mod.base(sk)
    c = Clip('idle', n, loop=True, base=b)
    rest = carried(b)
    c.key(0, **rest)
    c.key(55, ease='smooth', **dict(rest, neck=(3, 10, 2), head=(5, 14, 3), jaw=(7, 0, 0),
                                    **tail_pose(yaw0=6, yaw1=-8), fingersL=(-8, 0, 0)))
    c.key(110, ease='smooth', **dict(rest, neck=(6, -2, -2), head=(8, -6, -2), jaw=(11, 0, 0),
                                     **tail_pose(yaw0=-4, yaw1=8), fingersR=(-9, 0, 0)))
    c.key(160, ease='smooth', **dict(rest, neck=(2, -10, -3), head=(4, -14, -4), jaw=(4, 0, 0),
                                     **tail_pose(yaw0=-7, yaw1=-5)))
    c.key(n, ease='smooth', **rest)

    def life(f, ch):
        u = f / n
        br = sin(tau * 3 * u)
        sw = wander(u, 3, seed=1.9)
        ch.add('hips', (0.008 * sw, 0.006 * br, 0.0))
        ch.add('spine', (1.2 * br, 0.0, 1.0 * sw))
        ch.add('chest', (-1.8 * br, 0.0, 1.2 * sw))
        ch.add('tail2', (0.0, 4.0 * sin(tau * 2 * u), 0.0))
        ch.add('tail4', (0.0, 7.0 * cos(tau * 4 * u), 0.0))
    c.layer(life)
    c.layer(reachable(mod, sk))
    c.plant('footL', 0, n)
    c.plant('footR', 0, n)
    return c


def walk(sk, mod):
    """Low sinuous quadrupedal crocodile-seal S-crawl on human-like forehands and splayed hind feet."""
    frames, stride, duty = 36, 0.36, 0.66
    half = stride * duty / 2
    b = mod.base(sk)
    c = Clip('walk', frames, loop=True, stride=stride, base=b)

    def crawl(f, ch):
        u = f / frames
        a = tau * u
        for s, ph, m in (('L', 0.0, 1.0), ('R', 0.5, -1.0)):
            dz, dy, sw = step(u - ph, duty, half, 0.08)
            ch['foot' + s] = np.array([0.29 * m, 0.055 + dy, -0.32 + dz])
            ch['foot' + s + '_rot'] = (-14.0 * sin(pi * sw), m * 4.0, 0.0)
            adz, ady, asw = step(u - (ph + 0.5), duty, half, 0.10)
            ch['hand' + s] = np.array([0.34 * m, 0.068 + ady, 0.44 + adz])
            ch['hand' + s + '_rot'] = (-16.0 * sin(pi * asw), 0.0, 0.0)
            ch['fingers' + s] = (14.0 * sin(pi * asw), 0.0, 0.0)
        ch['hips'] = np.array([0.016 * sin(a), -0.028 + 0.008 * cos(2 * a), 0.015])
        ch['hips_rot'] = (0.0, -7.0 * cos(a), 5.0 * sin(a))
        ch['spine'] = (2.0, 13.0 * cos(a), -4.0 * sin(a))
        ch['chest'] = (3.0, 13.0 * cos(a), -4.0 * sin(a))
        ch['neck'] = (-5.0, -10.0 * cos(a), 0.0)
        ch['head'] = (-6.0 + 2.0 * cos(2 * a), -10.0 * cos(a), 0.0)
        ch['jaw'] = (8.0 + 3.0 * cos(2 * a), 0.0, 0.0)
        for k, v in tail_pose(yaw0=20.0 * cos(a), yaw1=-22.0 * sin(a)).items():
            ch[k] = v
        for k, v in cloth_pose(pitch=4.0, sway=4.0 * sin(a)).items():
            ch[k] = v
    c.layer(crawl)
    c.layer(reachable(mod, sk))
    c.plant('footL', 1, int(duty * frames) - 1)
    c.plant('footR', int(0.5 * frames) + 1, int((0.5 + duty) * frames) - 1)
    c.mark(footL=0, handR=0, footR=frames // 2, handL=frames // 2)
    return c


def run(sk, mod):
    """Low predatory rushing gallop down the desert passages ("a nightmare horde of rushing devils")."""
    frames, stride, duty = 36, 0.42, 0.50
    half = stride * duty / 2
    b = mod.base(sk)
    c = Clip('run', frames, loop=True, stride=stride, base=b)

    def rush(f, ch):
        u = f / frames
        a = tau * u
        for s, ph, m in (('L', 0.0, 1.0), ('R', 0.45, -1.0)):
            dz, dy, sw = step(u - ph, duty, half, 0.10)
            ch['foot' + s] = np.array([0.29 * m, 0.055 + dy, -0.32 + dz])
            ch['foot' + s + '_rot'] = (-20.0 * sin(pi * sw), m * 5.0, 0.0)
            adz, ady, asw = step(u - (ph + 0.5), duty, half, 0.055)
            ch['hand' + s] = np.array([0.34 * m, 0.066 + ady, 0.44 + adz])
            ch['hand' + s + '_rot'] = (-10.0 * sin(pi * asw), 0.0, 0.0)
            ch['fingers' + s] = (10.0 * sin(pi * asw), 0.0, 0.0)
        ch['hips'] = np.array([0.018 * sin(a), -0.048 + 0.010 * sin(2 * a), 0.024])
        ch['hips_rot'] = (4.0, -9.0 * sin(a), 5.0 * cos(a))
        ch['spine'] = (5.0 * sin(a), 14.0 * sin(a), 0.0)
        ch['chest'] = (6.0 * cos(a), 14.0 * sin(a), 0.0)
        ch['neck'] = (-6.0, -12.0 * sin(a), 0.0)
        ch['head'] = (-7.0, -12.0 * sin(a), 0.0)
        ch['jaw'] = (22.0 + 5.0 * cos(a), 0.0, 0.0)
        for k, v in tail_pose(yaw0=22.0 * sin(a), yaw1=-24.0 * cos(a), pitch0=-4.0).items():
            ch[k] = v
        for k, v in cloth_pose(pitch=6.0, sway=6.0 * sin(a)).items():
            ch[k] = v
    c.layer(rush)
    c.layer(reachable(mod, sk))
    c.plant('footL', 1, int(duty * frames) - 1)
    c.plant('footR', int(0.45 * frames) + 1, int((0.45 + duty) * frames) - 1)
    c.mark(footL=0, handR=0, footR=frames // 2, handL=frames // 2)
    return c


def turn(sk, mod):
    """Quick scuttling pivot in low space."""
    frames = 28
    b = mod.base(sk)
    c = Clip('turn', frames, loop=True, stride=1.0, base=b)
    rest = carried(b)

    def spin(f, ch):
        u = f / frames
        a = tau * u
        for s, ph, m in (('L', 0.0, 1.0), ('R', 0.5, -1.0)):
            _, dy, sw = step(u - ph, 0.6, 0.05, 0.06)
            ch['foot' + s] = np.array([0.35 * m, 0.055 + dy, -0.35])
            _, ady, asw = step(u - (ph + 0.5), 0.6, 0.05, 0.06)
            ch['hand' + s] = np.array([0.34 * m, 0.068 + ady, 0.44])
        ch['hips_rot'] = (0.0, 8.0 * sin(a), 2.5 * sin(a))
        ch['spine'] = (0.0, 6.0 * cos(a), 0.0)
        ch['head'] = (4.0, 10.0 * sin(a), 0.0)
        for k, v in tail_pose(yaw0=10.0 * sin(a), yaw1=-12.0 * cos(a)).items():
            ch[k] = v
    c.layer(spin)
    c.layer(reachable(mod, sk))
    return c


def _hurt(name, body_rot, head_rot, jaw=10.0):
    def make(sk, mod):
        frames = 22
        b = mod.base(sk)
        rest = carried(b)
        c = Clip(name, frames, base=b)
        c.key(0, **rest)
        hit = dict(
            rest,
            hips=(0.0, -0.02, -0.04), hips_rot=body_rot, spine=(body_rot[0] * 0.5, body_rot[1] * 0.5, 0.0),
            chest=(body_rot[0] * 0.5, body_rot[1] * 0.5, 0.0),
            neck=(-head_rot[0] * 0.4, head_rot[1] * 0.4, 0.0), head=head_rot, jaw=(jaw, 0.0, 0.0),
            handL=(0.36, 0.08, 0.43), handR=(-0.36, 0.08, 0.43),
            **tail_pose(yaw0=head_rot[1] * 0.5, yaw1=-head_rot[1] * 0.4),
            **cloth_pose(pitch=6.0, sway=head_rot[1] * 0.3),
        )
        c.key(8, ease='smooth', **hit)
        c.key(frames, ease='smooth', **rest)
        c.plant('footL', 0, frames)
        c.plant('footR', 0, frames)
        return c.layer(reachable(mod, sk))
    return make


def clips(sk, mod):
    import nameless_city_reptile_blows as blows
    import nameless_city_reptile_fall as fall
    return [
        idle(sk, mod), walk(sk, mod), run(sk, mod), turn(sk, mod),
        _hurt('hurt_front', (-6, 0, 0), (-12, 4, 0))(sk, mod),
        _hurt('hurt_back', (6, 0, 0), (10, -4, 0))(sk, mod),
        _hurt('hurt_left', (-3, 8, -4), (-6, 12, -4))(sk, mod),
        _hurt('hurt_right', (-3, -8, 4), (-6, -12, 4))(sk, mod),
        fall.stagger(sk, mod), fall.death(sk, mod),
        blows.nameless_snap(sk, mod), blows.nameless_tail(sk, mod), blows.nameless_rush(sk, mod),
        blows.nameless_rend(sk, mod), blows.nameless_rend_2(sk, mod), blows.nameless_rend_3(sk, mod),
        blows.nameless_shard(sk, mod), blows.nameless_hiss(sk, mod),
    ]
