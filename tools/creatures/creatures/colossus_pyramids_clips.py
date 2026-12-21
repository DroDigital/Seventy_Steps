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
# The solver projects a direction perpendicular to the shoulder-to-wrist line.
# Let the elbow fold behind it, with enough outward clearance for the ribs.
EL_POLE = (.38, 0.0, -1.0)
ER_POLE = (-.38, 0.0, -1.0)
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
                # Keep short flinches from compressing a whole idle's worth of darts.
                cycles = max(1, round(period / (23 + (7 * k + int(sx)) % 14)))
                beat = tau * u * cycles + k * 2.1 + sx + .48 * sin(tau * u + k + sx)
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

    def watch(f, ch):
        a = tau * f / n
        sway = sin(a) + .18 * sin(2 * a + .7)
        ch.add('hips', (.095 * sway, -.055 + .045 * sin(2 * a - .7), .055 * cos(a)))
        ch.add('hips_rot', (.43 * cos(2 * a), 1.2 * sway, -.75 * sway))
        ch.add('spine', (0, -1.6 * sway, .85 * sin(a - .45)))
        ch.add('neck', (.9 * sin(2 * a - .55), 2.4 * sin(a - .3), 0))
        ch.add('head', (1.3 * cos(2 * a - .9), 4.3 * sin(a - .72), 1.3 * cos(a)))
        for side, sign in (('L', 1), ('R', -1)):
            ch.add('paw_snap' + side, .22 + sign * .14 * sin(a))
            ch.add('t_ext' + side, .1 + sign * .05 * sin(a - .3))

    return c.layer(watch).layer(alive(n, .9)).layer(apply_swells(n))


def gait(running):
    """Four beats at a walk. At speed the hind pair drives, then the wrists catch in succession."""
    if running:
        n, stride, stance = 68, 6.2, 26
        land = dict(footR=0, footL=9, palmR=33, palmL=42)
    else:
        n, stride, stance = 104, 2.10, 70
        land = dict(footR=0, palmR=25, footL=52, palmL=77)
    c = Clip('run' if running else 'walk', n, loop=True, stride=stride, base=REST)
    c.mark(**land)
    for anchor, start in land.items():
        c.plant(anchor, start, start + stance)

    def stride_pose(f, ch):
        a = tau * f / n
        if running:
            # Sit into the hind legs, spring forward, then let the shoulders take the weight.
            load = cos(a - 1.0)
            ch.add('hips', (-.14 * cos(a - .45), -.32 - .16 * load, -.12 * sin(a)))
            ch.add('hips_rot', (-1.6 * load, 2.3 * sin(a), 1.2 * cos(a)))
            ch.add('spine', (-2.4 * load, -2 * sin(a), -cos(a)))
            ch.add('chest', (-2.8 * cos(a - 1.4), -2 * sin(a - .5), 1.5 * sin(a)))
            ch.add('head', (4 * cos(a - 1.85), 1.8 * sin(a - .95), 0))
            ch.add('jaw', (8 + 4 * sin(a), 0, 0))
        else:
            # Transfer weight before the free leg swings. Shoulders trail the pelvis.
            sway = sin(a - .44)
            ch.add('hips', (-.21 * sway, -.19 - .088 * sin(2 * a + .5), .06 * cos(2 * a)))
            ch.add('hips_rot', (.65 * sin(2 * a), 2.5 * cos(a), 1.65 * sway))
            ch.add('spine', (0, -3.2 * cos(a), -1.5 * sin(a - .32)))
            ch.add('chest', (-1.15 * sin(2 * a - .3), -1.8 * cos(a - .4), -1.25 * sin(a - .55)))
            ch.add('head', (.9 * sin(2 * a - .9), 2 * cos(a - .8), .7 * sway))
        for anchor, start in land.items():
            front, side = anchor.startswith('palm'), anchor[-1]
            sign = 1 if side == 'L' else -1
            limb = ('hand' if front else 'foot') + side
            t = (f - start) % n
            # The smooth return adds exactly a stride and meets the ground at zero world speed.
            u = max(0, (t - stance) / (n - stance))
            z = stride * ((.5 * stance - t) / n + u * u * (3 - 2 * u))
            z += (-.28 if front else .86) if running else (0 if front else .38)
            up = sin(pi * u) ** 2
            lift = (.93 if front else .72) if running else (.56 if front else .42)
            ch.add(limb, (sign * .14 * up, -.072 + lift * up, z))
            ch.add(limb + '_rot', ((9 - 18 * u) * up, sign * 5 * up, sign * 3 * up))
            if front:
                ch.add('clav' + side, (-5 * up, -sign * 4 * up, 0))
                ch.add('paw_snap' + side, .16 + .28 * up)
                ch.add('t_ext' + side, .08 + .15 * up)

    return c.layer(stride_pose).layer(alive(n, .8 if running else .5)).layer(apply_swells(n))


def turn():
    n = 80
    c = Clip('turn', n, loop=True, stride=2.4, base=REST)

    def pivot(f, ch):
        a = tau * f / n
        ch.add('hips', (-.19 * sin(a), -.12 - .075 * cos(2 * a), .06 * sin(a)))
        ch.add('hips_rot', (0, 3 * sin(a), 1.4 * cos(a)))
        ch.add('chest', (1.3 * cos(2 * a - .55), 4 * sin(a + .42), -1.6 * cos(a)))
        ch.add('head', (0, 6 * sin(a + .91), sin(a)))
        for side, start, sign in (('L', 0, 1), ('R', 40, -1)):
            for limb, delay, height in (('hand', 0, .47), ('foot', 20, .34)):
                u = (f - start - delay) % n / 20
                up = sin(pi * u) ** 2 if u < 1 else 0
                ch.add(limb + side, (sign * .24 * up, height * up - .07, .32 * up))
                ch.add(limb + side + '_rot', (-6 * up, 12 * sign * up, 0))

    return c.layer(pivot).layer(alive(n, .7)).layer(apply_swells(n))


def stagger():
    n = MOVES['stagger']['frames']
    c = Clip('stagger', n, base=REST)
    c.key(0, **REST)
    c.key(6, 'smooth', chest=(-5, -4, 1), handL=(HL_REST[0], HL_REST[1] + .44, HL_REST[2]),
          handL_rot=(-11, 0, 0), paw_snapL=.6, t_extL=.45)
    c.key(10, 'smooth', hips=(-.13, -.36, -.17), hips_rot=(-3, 2, 1), head=(-10, 5, 0),
          handR=(HR_REST[0], HR_REST[1] + .32, HR_REST[2]), handR_rot=(-8, 0, 0),
          paw_snapR=.6, t_extR=.45)
    c.key(13, 'smooth', jaw=(22, 0, 0))
    c.key(17, 'smooth', handL=HL_REST, handL_rot=ZERO)
    c.key(20, 'smooth', hips=(.09, -.12, .07), chest=(3, 2, -1), handR=HR_REST, handR_rot=ZERO)
    c.key(24, 'smooth', head=(4, -3, 0), jaw=(6, 0, 0))
    c.key(n, 'smooth', **REST)
    return c.layer(alive(n, .6, ends=n)).layer(apply_swells(n, ends=n))


def hurt(side: str):
    n = 28
    # The chest yields first, then the hindquarters take the load and the jaw swings loose.
    x, z = {'front': (0, -1), 'back': (0, 1), 'left': (-1, 0), 'right': (1, 0)}[side]
    c = Clip(f'hurt_{side}', n, base=REST)
    c.key(0, **REST)
    c.key(5, 'smooth', chest=(5 * z, 3 * x, 4 * x), spine=(1.5 * z, 0, x),
          paw_snapL=.45 + .22 * x, paw_snapR=.45 - .22 * x)
    c.key(8, 'smooth', hips=(.17 * x, -.15, .16 * z), hips_rot=(z, 2 * x, x))
    c.key(10, 'smooth', head=(5 * z, 4 * x, 4 * x), jaw=(14, 0, 0))
    c.key(16, 'smooth', chest=(-1.6 * z, -x, -1.5 * x), spine=ZERO)
    c.key(19, 'smooth', hips=(-.035 * x, -.025, -.035 * z))
    c.key(21, 'smooth', head=(-2 * z, -1.5 * x, -1.5 * x), jaw=(2, 0, 0))
    c.key(n, 'smooth', **REST)
    return c.layer(alive(n, .5, ends=n)).layer(apply_swells(n, ends=n))


def death():
    """Crumbles down toward the sandstone temple floor (`morph_crumble = 1.0`, limbs splayed wide)."""
    n = MOVES['death']['frames']
    c = Clip('death', n, base=REST)
    c.key(0, **REST)
    c.key(12, 'smooth', hips=(-.12, -.18, -.07), chest=(-3, 2, 2),
          handL=(HL_REST[0] + .23, HL_REST[1] + .63, HL_REST[2]))
    c.key(22, 'smooth', hips=(0.0, -0.35, 0.0), chest=(-6.0, 4.0, 0.0), head=(-12.0, 7.0, 0.0), jaw=(32.0, 0.0, 0.0),
          handL=(HL_REST[0] + 0.45, HL_REST[1] + 0.85, HL_REST[2]),
          handR=(HR_REST[0] - 0.45, HR_REST[1] + 0.85, HR_REST[2]),
          morph_crumble=0.30, t_extL=0.95, t_extR=0.95, paw_snapL=0.9, paw_snapR=0.9)
    c.key(44, 'in', handR=(HR_REST[0] - .53, HR_REST[1] - .32, HR_REST[2] + .35))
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
    c.key(frames * .18, 'smooth', hips=(-.15, -.22, -.09), chest=(3, -3, 2),
          handL=(HL_REST[0] + .12, HL_REST[1] + .64, HL_REST[2] + .12))
    c.key(frames * 0.35, 'smooth', hips=(0.0, -0.10, 0.0), chest=(-8.0 * roar, 0.0, 0.0),
          neck=(-12.0 * roar, 0.0, 0.0), head=(-18.0 * roar, 0.0, 0.0), jaw=(34.0, 0.0, 0.0),
          handL=(HL_REST[0], HL_REST[1] + 0.90, HL_REST[2] + 0.40),
          handR=(HR_REST[0], HR_REST[1] + 0.90, HR_REST[2] + 0.40),
          morph_heave=0.65, t_extL=0.95, t_extR=0.95, paw_snapL=0.85, paw_snapR=0.85, paw_fanL=0.8, paw_fanR=0.8)
    c.key(frames * .57, 'smooth', handL=HL_REST, hips=(.13, -.18, .07))
    c.key(frames * 0.72, 'smooth', handR=HR_REST, hips=(0.0, -0.10, 0.0), chest=(4.0, 0.0, 0.0),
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
    c.key(n * .23, hips=(-.11, -.48, .24), chest=(16, -1, 1))
    c.key(n * .78, hips=(.09, -.5, .21), chest=(16, 1, -.8))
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
        tremor = sin(.91 * f) * np.exp(-((f - 36) / 11) ** 2)
        ch.add('spine', (1.05 * tremor, 0, .7 * tremor))
        ch.add('head', (-2 * tremor, 1.4 * tremor, 0))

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
        for c in [idle(), gait(False), gait(True), turn(), stoop(), *[hurt(s) for s in ('front', 'back', 'left', 'right')],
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
