"""
Carried clips for the Great Race Yithian (docs/CREATURE_MODELS.md §8; docs/creature_models/yithian.md, Phase 14a):
idle (rhythmic cone breathing morph, 3-eyed head scan, subtle pincer click clear of the brass weapon, waving tendrils/flowers,
quivering crimson trumpets), walk & run (viscous peristaltic basal glide wave via morph_ripple/morph_ripple2 — zero foot markers!),
turn, evade (26-frame agile basal surge), and four directional flinches. Attack blows live in yithian_blows.py, stagger/death in
yithian_fall.py.
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np

from keykit import Clip

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['yithian']


def claw_pose(side, raise_deg=0.0, fwd_deg=0.0, yaw_deg=0.0, jaw_open=0.0):
    """Pose one giant ridged claw stalk & clicking pincers smoothly."""
    sx = 1.0 if side == 'L' else -1.0
    out = {
        f'armBase{side}': (fwd_deg * 0.28, yaw_deg * 0.25, sx * raise_deg * 0.25),
        f'stalk{side}0': (fwd_deg * 0.30, yaw_deg * 0.30, sx * raise_deg * 0.30),
        f'stalk{side}1': (fwd_deg * 0.25, yaw_deg * 0.25, sx * raise_deg * 0.25),
        f'stalk{side}2': (fwd_deg * 0.17, yaw_deg * 0.20, sx * raise_deg * 0.20),
        f'wrist{side}': (fwd_deg * 0.10, yaw_deg * 0.10, 0.0),
        # jaw_open > 0 spreads pincers farther apart (clear of weapon on right claw)
        f'pincerA{side}': (-jaw_open, 0.0, 0.0),
        f'pincerB{side}': (jaw_open, 0.0, 0.0),
    }
    return out


def trump_pose(pitch=0.0, yaw=0.0, splay=0.0):
    """Pose the dorsal-rear crimson trumpet stalk & four splayed mouths."""
    out = {
        'trumpBase': (pitch * 0.35, yaw * 0.30, 0.0),
        'trumpStalk0': (pitch * 0.35, yaw * 0.35, 0.0),
        'trumpStalk1': (pitch * 0.25, yaw * 0.25, 0.0),
        'trumpStalk2': (pitch * 0.10, yaw * 0.10, 0.0),
    }
    for k, (sx, sy) in enumerate(((1, 1), (-1, 1), (1, -1), (-1, -1))):
        out[f'trumpet{k}'] = (-sy * splay * 0.6, sx * splay * 0.8, 0.0)
    return out


def neck_pose(pitch=0.0, yaw=0.0, roll=0.0, flower_spread=0.0, tend_sway=0.0):
    """Pose front neck stalk, 3-eyed yellow globe, 4 crown flowers, and 8 sea-green tendrils."""
    out = {
        'neck0': (pitch * 0.28, yaw * 0.25, roll * 0.25),
        'neck1': (pitch * 0.30, yaw * 0.30, roll * 0.25),
        'neck2': (pitch * 0.24, yaw * 0.25, roll * 0.25),
        'headGlobe': (pitch * 0.18, yaw * 0.20, roll * 0.25),
    }
    for k, sx in enumerate((1.0, 1.0, -1.0, -1.0)):
        out[f'flower{k}'] = (flower_spread * (1.0 if k in (0, 3) else -1.0), 0.0, -sx * flower_spread * 0.7)
    for k in range(8):
        out[f'tendril{k}'] = (tend_sway * sin(k * 0.9), 0.0, tend_sway * cos(k * 0.9))
        out[f'tendTip{k}'] = (-tend_sway * 0.8 * cos(k * 0.9), 0.0, tend_sway * 0.8 * sin(k * 0.9))
    return out


def cone_pose(pitch=0.0, yaw=0.0, roll=0.0):
    """Bend the four elastic cone joints gently."""
    return {
        'coneLo': (pitch * 0.25, yaw * 0.25, roll * 0.25),
        'coneMid': (pitch * 0.35, yaw * 0.30, roll * 0.30),
        'coneHi': (pitch * 0.25, yaw * 0.25, roll * 0.25),
        'apex': (pitch * 0.15, yaw * 0.20, roll * 0.20),
    }


def carried(b):
    out = dict(b)
    out['hips'] = np.array([0.0, 0.0, 0.0])
    for n in ('hips_rot', 'skirtF', 'skirtB', 'skirtL', 'skirtR', 'weapon',
              'coneLo', 'coneMid', 'coneHi', 'apex'):
        out[n] = (0.0, 0.0, 0.0)
    out.update(cone_pose())
    out.update(claw_pose('L'))
    out.update(claw_pose('R'))
    out.update(trump_pose())
    out.update(neck_pose())
    for m in ('breathe', 'quiver', 'ripple', 'ripple2', 'deflate'):
        out['morph_' + m] = 0.0
    return out


def idle(sk, mod):
    """Elastic cone breathing, curious 3-eyed scanning, subtle clicking claws, quivering trumpets."""
    n = 180
    b = mod.base(sk)
    c = Clip('idle', n, loop=True, base=b)
    rest = carried(b)
    c.key(0, **rest)

    def life(f, ch):
        u = f / n
        a = tau * u
        ch['morph_breathe'] = 0.5 + 0.5 * sin(2.0 * a)
        ch['morph_quiver'] = 0.25 + 0.20 * sin(5.0 * a)
        ch.add('hips_rot', (1.0 * sin(a), 3.0 * sin(a), 1.0 * cos(a)))
        for k, v in cone_pose(pitch=2.0 * sin(2 * a), yaw=3.0 * cos(a)).items():
            ch[k] = v
        # Keep weapon held steadily while pincerL clicks gently and pincerR opens slightly around weapon
        for k, v in claw_pose('L', raise_deg=3.0 * sin(a), fwd_deg=4.0 * sin(2 * a),
                              jaw_open=6.0 + 7.0 * max(0.0, sin(3 * a))).items():
            ch[k] = v
        for k, v in claw_pose('R', raise_deg=-2.0 * sin(a), fwd_deg=3.0 * cos(a),
                              jaw_open=8.0 + 4.0 * sin(2 * a)).items():
            ch[k] = v
        for k, v in trump_pose(pitch=4.0 * sin(2 * a), yaw=6.0 * cos(a), splay=5.0 + 4.0 * sin(3 * a)).items():
            ch[k] = v
        for k, v in neck_pose(pitch=5.0 * sin(a), yaw=16.0 * sin(a), roll=4.0 * cos(a),
                              flower_spread=4.0 + 3.0 * sin(2 * a), tend_sway=6.0 * sin(3 * a)).items():
            ch[k] = v
    c.layer(life)
    return c


def _glide(name, frames, stride, amp):
    def make(sk, mod):
        b = mod.base(sk)
        c = Clip(name, frames, loop=True, stride=stride, base=b)
        rest = carried(b)
        c.key(0, **rest)

        def wave(f, ch):
            u = f / frames
            a = tau * u
            # Travelling viscous peristaltic basal glide wave (sin/cos quadrature of morph_ripple & morph_ripple2)
            ch['morph_ripple'] = amp * sin(a)
            ch['morph_ripple2'] = amp * cos(a)
            ch['morph_breathe'] = 0.35 + 0.25 * sin(2 * a)
            ch['hips'] = np.array([0.015 * amp * sin(a), 0.0, 0.0])
            ch['hips_rot'] = (2.5 * amp, 4.0 * amp * sin(a), 2.5 * amp * cos(a))
            ch['skirtF'] = (5.0 * amp * sin(a), 0.0, 0.0)
            ch['skirtB'] = (-5.0 * amp * cos(a), 0.0, 0.0)
            ch['skirtL'] = (0.0, 0.0, 4.0 * amp * sin(a + 1.0))
            ch['skirtR'] = (0.0, 0.0, -4.0 * amp * cos(a + 1.0))
            for k, v in cone_pose(pitch=-3.0 * amp, yaw=5.0 * amp * cos(a), roll=3.0 * amp * sin(a)).items():
                ch[k] = v
            for k, v in claw_pose('L', raise_deg=5.0 * sin(a), fwd_deg=6.0, jaw_open=6.0).items():
                ch[k] = v
            for k, v in claw_pose('R', raise_deg=-5.0 * sin(a), fwd_deg=6.0, jaw_open=8.0).items():
                ch[k] = v
            for k, v in trump_pose(pitch=-6.0 * amp, yaw=-6.0 * amp * cos(a), splay=6.0).items():
                ch[k] = v
            for k, v in neck_pose(pitch=4.0 * amp, yaw=-6.0 * amp * cos(a),
                                  flower_spread=4.0, tend_sway=8.0 * amp * sin(a)).items():
                ch[k] = v
        c.layer(wave)
        return c
    return make


def evade(sk, mod):
    """Caster basal surge evade (frames=26 from data/archetypes.ts)."""
    f = GAME['moves']['evade']['frames']
    b = mod.base(sk)
    c = Clip('evade', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    c.key(f // 2, ease='out', **dict(rest, hips=(0.0, 0.02, -0.08), hips_rot=(-10, 0, 0),
                                     **cone_pose(pitch=-14), **claw_pose('L', fwd_deg=-12, raise_deg=10, jaw_open=10),
                                     **claw_pose('R', fwd_deg=-12, raise_deg=10, jaw_open=10),
                                     **trump_pose(pitch=-12, splay=10), **neck_pose(pitch=14, tend_sway=14),
                                     morph_ripple=1.0, morph_quiver=0.8))
    c.key(f, ease='smooth', **rest)
    return c


def _hurt(name, pitch, yaw, roll):
    def make(sk, mod):
        f = 22
        b = mod.base(sk)
        rest = carried(b)
        c = Clip(name, f, base=b)
        c.key(0, **rest)
        hit = dict(
            rest,
            hips=(0.0, 0.0, -0.03), hips_rot=(pitch * 0.4, yaw * 0.4, roll * 0.4),
            **cone_pose(pitch=pitch * 0.8, yaw=yaw * 0.8, roll=roll * 0.8),
            **claw_pose('L', raise_deg=10, fwd_deg=-8, yaw_deg=yaw * 0.5, jaw_open=10),
            **claw_pose('R', raise_deg=10, fwd_deg=-8, yaw_deg=yaw * 0.5, jaw_open=10),
            **trump_pose(pitch=pitch * 0.6, splay=8),
            **neck_pose(pitch=-pitch * 0.5, yaw=yaw * 0.7, roll=-roll * 0.5, flower_spread=10, tend_sway=12),
            morph_quiver=0.9,
        )
        c.key(6, ease='out', **hit)
        c.key(f, ease='smooth', **rest)
        return c
    return make


def clips(sk, mod):
    import yithian_blows as blows
    import yithian_fall as fall
    return [
        idle(sk, mod),
        _glide('walk', 44, 0.65, 0.8)(sk, mod),
        _glide('run', 30, 0.90, 1.15)(sk, mod),
        _glide('turn', 32, 1.0, 0.7)(sk, mod),
        evade(sk, mod),
        _hurt('hurt_front', -10, 4, 0)(sk, mod),
        _hurt('hurt_back', 12, -4, 0)(sk, mod),
        _hurt('hurt_left', -4, 14, -8)(sk, mod),
        _hurt('hurt_right', -4, -14, 8)(sk, mod),
        fall.stagger(sk, mod), fall.death(sk, mod),
        blows.yith_bolt(sk, mod), blows.yith_beam(sk, mod),
        blows.yith_nip(sk, mod), blows.yith_nip_2(sk, mod),
        blows.yith_clamp(sk, mod), blows.yith_arc(sk, mod),
        blows.yith_probe(sk, mod),
    ]
