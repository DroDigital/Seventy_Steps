"""
Colossus Beneath the Pyramids carried clips, reactions, crumble death, and boss entrance (`phase`, `arrive`)
for `game.json['colossus_pyramids']`. Attack blows are in `colossus_pyramids_blows.py`.
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau
import numpy as np

from keykit import Clip
from motion import wander

import colossus_pyramids_body as bd

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['colossus_pyramids']
MOVES = GAME['moves']

ZERO = (0.0, 0.0, 0.0)
HL_REST = tuple(float(v) for v in bd.WRIST_L)
HR_REST = tuple(float(v) for v in bd.WRIST_R)
FL_REST = (1.66, 0.95, -4.09)
FR_REST = (-1.66, 0.95, -4.09)
EL_POLE = (2.46, 4.35, 0.62)
ER_POLE = (-2.46, 4.35, 0.62)
KL_POLE = (1.54, 2.50, -5.40)
KR_POLE = (-1.54, 2.50, -5.40)


def _carried():
    d = {
        'hips': ZERO, 'hips_rot': ZERO, 'spine': ZERO, 'chest': ZERO, 'neck': ZERO, 'head': ZERO, 'jaw': ZERO,
        'tail0': ZERO, 'tail1': ZERO, 'tail2': ZERO, 'tail3': ZERO,
        'clavL': ZERO, 'clavR': ZERO,
        'handL': HL_REST, 'handR': HR_REST, 'handL_rot': ZERO, 'handR_rot': ZERO,
        'elbowL': EL_POLE, 'elbowR': ER_POLE,
        'footL': FL_REST, 'footR': FR_REST, 'footL_rot': ZERO, 'footR_rot': ZERO,
        'kneeL': KL_POLE, 'kneeR': KR_POLE,
        'morph_breathe': 0.0, 'morph_heave': 0.0, 'morph_crumble': 0.0,
        't_extL': 0.14, 't_extR': 0.14,
        'paw_snapL': 0.0, 'paw_snapR': 0.0,
        'paw_fanL': 0.0, 'paw_fanR': 0.0,
    }
    for sp in bd.ALL_PAW_SPECS:
        d[sp['h_name']] = ZERO
        d[sp['j_name']] = ZERO
        d[sp['ta_name']] = ZERO
        d[sp['tb_name']] = ZERO
    return d


REST = _carried()


def apply_swells(period: int, ends: int = 0):
    """Populate `scale_*` channels for the 20 darting paw tentacles cleanly closing at loop/one-shot ends."""
    def layer(f, ch):
        fade = (sin(pi * f / ends) ** 2) if ends else 1.0
        u = (f % period) / period
        ext_l = float(np.clip(np.asarray(ch.get('t_extL', 0.14)).ravel()[0], 0.08, 1.25))
        ext_r = float(np.clip(np.asarray(ch.get('t_extR', 0.14)).ravel()[0], 0.08, 1.25))
        snap_l = float(np.asarray(ch.get('paw_snapL', 0.0)).ravel()[0])
        snap_r = float(np.asarray(ch.get('paw_snapR', 0.0)).ravel()[0])
        fan_l = float(np.asarray(ch.get('paw_fanL', 0.0)).ravel()[0])
        fan_r = float(np.asarray(ch.get('paw_fanR', 0.0)).ravel()[0])

        for specs, ext, snap, fan, sx in ((bd.PAW_SPECS_L, ext_l, snap_l, fan_l, 1.0),
                                           (bd.PAW_SPECS_R, ext_r, snap_r, fan_r, -1.0)):
            for sp in specs:
                k = sp['k']
                beat = tau * u * (4 + k % 3 + int(sx > 0)) + k * 2.1 + sx
                wave = fade * sin(beat)
                dart = fade * max(0., cos(beat)) ** 4
                cwave = fade * (cos(tau * u * 2.0 + k * 1.3 + sx * 0.7) if ends == 0 else (cos(tau * u * 2.0) - 1.0))
                # Both hooks telescope about the mouth. The second catches up late.
                for j, hook in enumerate(('ta_name', 'tb_name')):
                    phase = beat - j * (1.1 + .26 * k)
                    thrust = fade * max(0., cos(phase)) ** 4
                    reach = min(1.38, .1 + .65 * ext + .77 * thrust)
                    ch['scale_' + sp[hook]] = np.full(3, reach)
                    ch.add(sp[hook], (8 * fade * sin(phase), 7 * fade * cos(phase), 0))
                spread = (k - 2) * 3.5 * sx * fan
                ch.add(sp['h_name'], (-3.5 * snap + 4.5 * wave - 5 * dart, spread + 2 * wave, 1.6 * cwave))
                ch.add(sp['j_name'], (16.0 * max(0.0, snap) + 9 * dart, 0.0, 0.0))
    return layer


def alive(period: int, amp: float = 1.0, ends: int = 0):
    def layer(f, ch):
        fade = (sin(pi * f / ends) ** 2) if ends else 1.0
        u = (f % period) / period
        ch.add('morph_breathe', amp * fade * 0.50 * (0.5 + 0.5 * wander(u, 2, 0.4)))
        ch.add('chest', (0.8 * amp * fade * wander(u, 2, 0.9), 0.0, 0.0))
        ch.add('head', (-1.0 * amp * fade * wander(u, 2, 1.1), 1.2 * amp * fade * sin(tau * u), 0.0))
        ch.add('jaw', (3.0 * amp * fade * (0.5 + 0.5 * wander(u, 2, 1.8)), 0.0, 0.0))
        for i, name in enumerate(bd.CURLS):
            sign = 1 if 'L' in name else -1
            angle = tau * u * (2 + i % 2) + i * 1.7
            opening = float(ch.v('jaw')[0]) / 42
            ch.add(name, (-7 * opening + 5 * fade * sin(angle),
                          sign * (16 * opening + 5 * fade * cos(angle)), 0))
            ch.add(name + 'tip', (12 * fade * sin(angle - .8), 11 * fade * cos(angle), sign * 12 * opening))
        for j, tname in enumerate(('tail0', 'tail1', 'tail2', 'tail3')):
            ch.add(tname, (1.5 * fade * cos(tau * u + j * 0.7), 4.5 * amp * fade * sin(tau * u - j * 0.6), 0.0))
    return layer


def idle():
    n = 160
    c = Clip('idle', n, loop=True, base=REST)
    c.key(0, **REST)
    c.key(55, head=(1.5, 4.0, 0.0), neck=(1.0, 2.5, 0.0), paw_snapL=0.35, paw_snapR=0.20, t_extL=0.28, t_extR=0.22)
    c.key(110, head=(2.0, -4.0, 0.0), neck=(1.2, -2.5, 0.0), paw_snapL=0.20, paw_snapR=0.35, t_extL=0.22, t_extR=0.28)
    c.key(n, **REST)
    return c.layer(alive(n, 0.9)).layer(apply_swells(n))


def walk():
    """Heavy quadruped prowling gait (`stride = 2.10 m`, exact linear stance over 44 frames -> < 2 cm slide)."""
    n = 104
    stride = 2.10
    # Wait: `plant(anchor, s, e)` verifies planted anchor world position = stride * f / n, so local Z
    # while planted goes linearly from +half to -half by `-(e - s) / n * stride = -44/104 * 2.45 = -1.0365 m`.
    dz = (44 / n) * stride
    z_front = +0.5 * dz
    z_back = -0.5 * dz
    y_ground = -0.08  # anchors `palm*` and `foot*` rest at y=0.08, so -0.08 seats them right on y=0.00!

    c = Clip('walk', n, loop=True, stride=stride, base=REST)
    c.mark(palmR=10, footL=22, palmL=62, footR=74)
    c.plant('palmR', 0, 44).plant('footL', 0, 44)
    c.plant('palmL', 52, 96).plant('footR', 52, 96)

    c.key(0, hips=(0.0, -0.10, 0.0), spine=(0.0, -1.5, 0.0), chest=(0.5, 1.5, 0.0),
          handR=(HR_REST[0], HR_REST[1] + y_ground, HR_REST[2] + z_front),
          handL=(HL_REST[0], HL_REST[1] + y_ground, HL_REST[2] + z_back),
          footL=(FL_REST[0], FL_REST[1] + y_ground, FL_REST[2] + z_front),
          footR=(FR_REST[0], FR_REST[1] + y_ground, FR_REST[2] + z_back),
          t_extL=0.22, t_extR=0.22, paw_snapL=0.20)
    c.key(22, 'linear', hips=(0.0, -0.10, 0.0),
          handR=(HR_REST[0], HR_REST[1] + y_ground, HR_REST[2]),
          handL=(HL_REST[0], HL_REST[1] + 0.55, HL_REST[2]),
          footL=(FL_REST[0], FL_REST[1] + y_ground, FL_REST[2]),
          footR=(FR_REST[0], FR_REST[1] + 0.55, FR_REST[2]))
    c.key(44, 'linear', hips=(0.0, -0.10, 0.0),
          handR=(HR_REST[0], HR_REST[1] + y_ground, HR_REST[2] + z_back),
          handL=(HL_REST[0], HL_REST[1] + y_ground, HL_REST[2] + z_front),
          footL=(FL_REST[0], FL_REST[1] + y_ground, FL_REST[2] + z_back),
          footR=(FR_REST[0], FR_REST[1] + y_ground, FR_REST[2] + z_front))
    c.key(52, 'smooth', hips=(0.0, -0.10, 0.0), spine=(0.0, 1.5, 0.0), chest=(0.5, -1.5, 0.0),
          handR=(HR_REST[0], HR_REST[1] + y_ground, HR_REST[2] + z_back),
          handL=(HL_REST[0], HL_REST[1] + y_ground, HL_REST[2] + z_front),
          footL=(FL_REST[0], FL_REST[1] + y_ground, FL_REST[2] + z_back),
          footR=(FR_REST[0], FR_REST[1] + y_ground, FR_REST[2] + z_front),
          paw_snapR=0.20)
    c.key(74, 'linear', hips=(0.0, -0.10, 0.0),
          handR=(HR_REST[0], HR_REST[1] + 0.55, HR_REST[2]),
          handL=(HL_REST[0], HL_REST[1] + y_ground, HL_REST[2]),
          footL=(FL_REST[0], FL_REST[1] + 0.55, FL_REST[2]),
          footR=(FR_REST[0], FR_REST[1] + y_ground, FR_REST[2]))
    c.key(96, 'linear', hips=(0.0, -0.10, 0.0),
          handR=(HR_REST[0], HR_REST[1] + y_ground, HR_REST[2] + z_front),
          handL=(HL_REST[0], HL_REST[1] + y_ground, HL_REST[2] + z_back),
          footL=(FL_REST[0], FL_REST[1] + y_ground, FL_REST[2] + z_front),
          footR=(FR_REST[0], FR_REST[1] + y_ground, FR_REST[2] + z_back))
    c.key(n, 'smooth', hips=(0.0, -0.10, 0.0), spine=(0.0, -1.5, 0.0), chest=(0.5, 1.5, 0.0),
          handR=(HR_REST[0], HR_REST[1] + y_ground, HR_REST[2] + z_front),
          handL=(HL_REST[0], HL_REST[1] + y_ground, HL_REST[2] + z_back),
          footL=(FL_REST[0], FL_REST[1] + y_ground, FL_REST[2] + z_front),
          footR=(FR_REST[0], FR_REST[1] + y_ground, FR_REST[2] + z_back),
          t_extL=0.22, t_extR=0.22, paw_snapL=0.20)
    return c.layer(alive(n, 0.4)).layer(apply_swells(n))


def run():
    """Heavy bounding Sphinx lumber (`stride = 6.2 m`, >= 4 valid anchor footfall markers)."""
    n = 68
    c = Clip('run', n, loop=True, stride=6.2, base=REST)
    c.mark(palmL=12, palmR=14, footL=44, footR=46)
    c.key(0, hips=(0.0, -0.18, 0.0), spine=(-2.0, 0.0, 0.0), chest=(-3.0, 0.0, 0.0), head=(4.0, 0.0, 0.0),
          handL=(HL_REST[0], HL_REST[1] + 0.65, HL_REST[2] + 0.60),
          handR=(HR_REST[0], HR_REST[1] + 0.65, HR_REST[2] + 0.60),
          footL=(FL_REST[0], FL_REST[1] - 0.05, FL_REST[2] + 0.25),
          footR=(FR_REST[0], FR_REST[1] - 0.05, FR_REST[2] + 0.25),
          jaw=(10.0, 0.0, 0.0), t_extL=0.38, t_extR=0.38, paw_snapL=0.4)
    c.key(20, hips=(0.0, -0.22, 0.0), spine=(2.0, 0.0, 0.0), chest=(3.0, 0.0, 0.0), head=(-2.0, 0.0, 0.0),
          handL=(HL_REST[0], HL_REST[1], HL_REST[2] + 0.25),
          handR=(HR_REST[0], HR_REST[1], HR_REST[2] + 0.25),
          footL=(FL_REST[0], FL_REST[1] + 0.45, FL_REST[2] + 0.45),
          footR=(FR_REST[0], FR_REST[1] + 0.45, FR_REST[2] + 0.45),
          paw_snapR=0.4)
    c.key(44, hips=(0.0, -0.15, 0.0), spine=(3.0, 0.0, 0.0), chest=(1.5, 0.0, 0.0),
          handL=(HL_REST[0], HL_REST[1] + 0.15, HL_REST[2] - 0.40),
          handR=(HR_REST[0], HR_REST[1] + 0.15, HR_REST[2] - 0.40),
          footL=(FL_REST[0], FL_REST[1], FL_REST[2] + 0.30),
          footR=(FR_REST[0], FR_REST[1], FR_REST[2] + 0.30))
    c.key(n, hips=(0.0, -0.18, 0.0), spine=(-2.0, 0.0, 0.0), chest=(-3.0, 0.0, 0.0), head=(4.0, 0.0, 0.0),
          handL=(HL_REST[0], HL_REST[1] + 0.65, HL_REST[2] + 0.60),
          handR=(HR_REST[0], HR_REST[1] + 0.65, HR_REST[2] + 0.60),
          footL=(FL_REST[0], FL_REST[1] - 0.05, FL_REST[2] + 0.25),
          footR=(FR_REST[0], FR_REST[1] - 0.05, FR_REST[2] + 0.25),
          jaw=(10.0, 0.0, 0.0), t_extL=0.38, t_extR=0.38, paw_snapL=0.4)
    return c.layer(alive(n, 0.85)).layer(apply_swells(n))


def turn():
    n = 80
    c = Clip('turn', n, loop=True, stride=2.4, base=REST)
    c.key(0, **REST)
    c.key(24, hips=(0.0, 0.06, 0.0), chest=(0.0, 5.0, 0.0), head=(0.0, 7.0, 0.0),
          handL=(HL_REST[0], HL_REST[1] + 0.40, HL_REST[2] + 0.25))
    c.key(56, hips=(0.0, 0.06, 0.0), chest=(0.0, -5.0, 0.0), head=(0.0, -7.0, 0.0),
          handR=(HR_REST[0], HR_REST[1] + 0.40, HR_REST[2] + 0.25))
    c.key(n, **REST)
    return c.layer(alive(n, 0.7)).layer(apply_swells(n))


def stagger():
    n = MOVES['stagger']['frames']
    c = Clip('stagger', n, base=REST)
    c.key(0, **REST)
    c.key(9, 'snap', hips=(0.0, -0.35, -0.15), hips_rot=(-3.0, 2.0, 0.0), chest=(-4.0, -3.0, 0.0),
          head=(-10.0, 5.0, 0.0), jaw=(22.0, 0.0, 0.0),
          handL=(HL_REST[0], HL_REST[1] + 0.40, HL_REST[2]),
          handR=(HR_REST[0], HR_REST[1] + 0.40, HR_REST[2]),
          handL_rot=(-10.0, 0.0, 0.0), handR_rot=(-10.0, 0.0, 0.0),
          paw_snapL=0.6, paw_snapR=0.6, t_extL=0.45, t_extR=0.45)
    c.key(22, 'smooth', hips=(0.0, 0.04, 0.0), chest=(3.0, 2.0, 0.0), head=(4.0, -3.0, 0.0), jaw=(6.0, 0.0, 0.0))
    c.key(n, 'smooth', **REST)
    return c.layer(alive(n, 0.6, ends=n)).layer(apply_swells(n, ends=n))


def hurt(side: str):
    n = 28
    rot_m = {'front': (-6.0, 0.0, 0.0), 'back': (6.0, 0.0, 0.0), 'left': (0.0, 0.0, -5.0), 'right': (0.0, 0.0, 5.0)}[side]
    c = Clip(f'hurt_{side}', n, base=REST)
    c.key(0, **REST)
    c.key(8, 'snap', chest=rot_m, head=rot_m, jaw=(14.0, 0.0, 0.0), paw_snapL=0.4, paw_snapR=0.4)
    c.key(n, 'smooth', **REST)
    return c.layer(alive(n, 0.5, ends=n)).layer(apply_swells(n, ends=n))


def death():
    """Crumbles down toward the sandstone temple floor (`morph_crumble = 1.0`, limbs splayed wide)."""
    n = MOVES['death']['frames']
    c = Clip('death', n, base=REST)
    c.key(0, **REST)
    c.key(22, 'snap', hips=(0.0, -0.35, 0.0), chest=(-6.0, 4.0, 0.0), head=(-12.0, 7.0, 0.0), jaw=(32.0, 0.0, 0.0),
          handL=(HL_REST[0] + 0.45, HL_REST[1] + 0.85, HL_REST[2]),
          handR=(HR_REST[0] - 0.45, HR_REST[1] + 0.85, HR_REST[2]),
          morph_crumble=0.30, t_extL=0.95, t_extR=0.95, paw_snapL=0.9, paw_snapR=0.9)
    c.key(52, 'in', hips=(0.0, -1.35, 0.0), hips_rot=(6.0, 0.0, 4.0), chest=(12.0, -4.0, -5.0),
          head=(20.0, 6.0, 8.0), jaw=(18.0, 0.0, 0.0),
          handL=(HL_REST[0] + 0.55, HL_REST[1] - 0.50, HL_REST[2] + 0.40),
          handR=(HR_REST[0] - 0.55, HR_REST[1] - 0.50, HR_REST[2] + 0.40),
          morph_crumble=0.80, t_extL=0.35, t_extR=0.35)
    c.key(n, 'smooth', hips=(0.0, -1.85, 0.0), chest=(16.0, 0.0, 0.0), head=(24.0, 4.0, 6.0), jaw=(8.0, 0.0, 0.0),
          handL=(HL_REST[0] + 0.55, HL_REST[1] - 0.65, HL_REST[2] + 0.40),
          handR=(HR_REST[0] - 0.55, HR_REST[1] - 0.65, HR_REST[2] + 0.40),
          morph_crumble=1.0, t_extL=0.14, t_extR=0.14)
    return c.layer(alive(n, .35, ends=n)).layer(apply_swells(n, ends=n))


def act(name: str, frames: int, roar: float):
    c = Clip(name, frames, base=REST)
    c.key(0, **REST)
    c.key(frames * 0.35, 'smooth', hips=(0.0, -0.10, 0.0), chest=(-8.0 * roar, 0.0, 0.0),
          neck=(-12.0 * roar, 0.0, 0.0), head=(-18.0 * roar, 0.0, 0.0), jaw=(34.0, 0.0, 0.0),
          handL=(HL_REST[0], HL_REST[1] + 0.90, HL_REST[2] + 0.40),
          handR=(HR_REST[0], HR_REST[1] + 0.90, HR_REST[2] + 0.40),
          morph_heave=0.65, t_extL=0.95, t_extR=0.95, paw_snapL=0.85, paw_snapR=0.85, paw_fanL=0.8, paw_fanR=0.8)
    c.key(frames * 0.72, 'smooth', hips=(0.0, -0.10, 0.0), chest=(4.0, 0.0, 0.0),
          head=(4.0, 0.0, 0.0), jaw=(12.0, 0.0, 0.0), morph_heave=0.25, t_extL=0.45, t_extR=0.45)
    c.key(frames, 'smooth', **REST)
    return c.layer(alive(frames, 0.75, ends=frames)).layer(apply_swells(frames, ends=frames))


def stoop():
    """Recovery stoop: Colossus bows chest, neck, and Sphinx head down low between grounded forepaws."""
    n = 120
    c = Clip('stoop', n, loop=True, base=REST)
    pose = dict(
        hips=(0.0, -0.45, 0.20), spine=(8.0, 0.0, 0.0), chest=(16.0, 0.0, 0.0),
        neck=(18.0, 0.0, 0.0), head=(14.0, 0.0, 0.0), jaw=(12.0, 0.0, 0.0),
    )
    c.key(0, **pose)
    c.key(n // 2, hips=(0.0, -0.52, 0.22), spine=(9.0, 0.0, 0.0), chest=(17.0, 0.0, 0.0),
          neck=(19.0, 0.0, 0.0), head=(16.0, 2.5, 0.0), jaw=(16.0, 0.0, 0.0))
    c.key(n, **pose)
    return c.layer(alive(n, 0.5)).layer(apply_swells(n))


def reveal():
    """The hands brace one after the other. The throat strains, gives and calls."""
    c = Clip('phase', 96, base=REST)
    c.key(0, 'smooth', **REST)
    c.key(15, 'smooth', hips=(.22, -.26, -.21), chest=(6, 3, -4), neck=(8, -4, 0),
          handR=(-2.72, 1.62, 3.78), handR_rot=(-12, 6, 3), paw_snapR=.64)
    c.key(26, 'smooth', handR=(-2.68, 1.26, 3.87), handR_rot=ZERO, t_extR=.91,
          handL=(2.65, 1.81, 3.65), handL_rot=(-14, -5, -6))
    c.key(36, 'smooth', hips=(-.18, -.56, .26), chest=(12, -4, 3), neck=(13, 6, 0),
          head=(14, -4, 5), handL=(2.8, 1.26, 3.54), handL_rot=ZERO, morph_heave=.8,
          jaw=(5, 0, 0), paw_snapL=.95, t_extL=1.12)
    c.key(45, 'smooth', hips=(-.07, -.15, .12), chest=(-5, -2, 1), neck=(-11, 0, 0),
          jaw=(33, 0, 0), t_extR=1.21, paw_snapR=1, paw_fanR=.8)
    c.key(54, 'smooth', head=(-21, 6, -6), morph_heave=1, paw_fanL=1, t_extL=.82,
          handL=(2.74, 2.25, 3.63), handL_rot=(-23, -8, 0))
    c.key(69, 'smooth', hips=(.14, -.32, .03), chest=(6, 5, -2), neck=(3, -4, 0),
          handL=HL_REST, handL_rot=ZERO, jaw=(18, 0, 0), morph_heave=.37)
    c.key(78, 'smooth', handR=(-2.46, 1.65, 3.4), head=(7, -3, 0))
    c.key(96, 'smooth', **REST)

    def strain(f, ch):
        tremor = sin(1.33 * f) * np.exp(-((f - 38) / 14) ** 2)
        ch.add('spine', (1.6 * tremor, 0, tremor))
        ch.add('head', (-3 * tremor, 2 * tremor, 0))

    c.mark(cry=42, swap=43, snd_sandstrain=4, snd_hookclack=[24, 35, 46],
           snd_pitbellow=42, snd_sandshed=53)
    return c.layer(strain).layer(alive(96, ends=96)).layer(apply_swells(96, ends=96))


def carriage(clip, stage):
    def layer(f, ch):
        k = stage
        if clip.name == 'phase':
            t = np.clip((f - 34) / 19, 0, 1)
            k = t * t * (3 - 2 * t)
        # Bow the great mouth behind the row in the first phase.
        ch.add('neck', (6 - 10 * k, 0, 0))
        ch.add('head', (14 * (1 - k), 0, 0))
        # Keep the seam of teeth shut until the throat gives.
        ch['jaw'] = ch['jaw'] * k
        ch.add('jaw', (12 * k, 0, 0))
        for side in 'LR':
            ch.add('t_ext' + side, .25 * k)
    clip.layers.insert(0, layer)
    return clip


def clips(sk):
    import colossus_pyramids_blows as blows
    import colossus_pyramids as model
    out = [carriage(reveal(), 0)]
    for stage in (0, 1):
        for c in [idle(), walk(), run(), turn(), stoop(), *[hurt(s) for s in ('front', 'back', 'left', 'right')],
                  stagger(), death(), act('arrive', 110, .8), *blows.clips()]:
            if c.name in model.STAGES:
                if not stage:
                    continue
            elif c.name in ('arrive', 'colossus_grasp', 'colossus_hammer'):
                if stage:
                    continue
            elif stage:
                c.name += '@1'
            out.append(carriage(c, stage))
    return out
