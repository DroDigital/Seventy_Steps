"""
Swarm of Flying Polyps boss clips (`game.json`): 5.84 m max height (`OVER = 0`), semi-material dome over
5 circular basal suction pads, continuous swirling wind veils & low floor vortices, plus §9 reshaped moveset
(`polyp_wind`, `polyp_grip`, `polyp_lash`, `polyp_gale -> polyp_gale_burst`, `polyp_burst`, `polyp_whistle`). Zero footfalls.
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

from keykit import Clip
from motion import wander

import flying_polyp_boss_body as bd
import flying_polyp_kit as kit

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['flying_polyp_boss']
MOVES = GAME['moves']

H, R = bd.HEIGHT, bd.RADIUS
PODS = bd.pod_specs()
ZERO = (0.0, 0.0, 0.0)


def _carried(vspin: float = 0.0):
    d = {
        'base': ZERO, 'core': ZERO, 'mid': ZERO, 'crown': ZERO, 'siphon': ZERO,
        'base_at': ZERO, 'core_at': ZERO, 'mid_at': ZERO, 'crown_at': ZERO,
        'v_hub': ZERO, 'v_vort': ZERO, 'vort_spin': vspin, 'vort_out': 0.0,
        'veil_flare': 0.0, 'veil_push': 0.0,
        'morph_quiver': 0.0, 'morph_quiver2': 0.0,
        'morph_swell': 0.0, 'morph_sink': 0.0, 'morph_squeeze': 0.0,
    }
    for sp in PODS:
        p = sp['part']
        d[f'{p}_ext'] = 0.04
        d[f'{p}_aim'] = tuple(sp['joints'][-1])
        d[f'{p}_bow'] = (0.16, 0.14)
    return d


REST = _carried()


def _swells():
    return kit.apply_swells(PODS)


def alive(period: int, amp: float = 1.0, ends: int = 0):
    def layer(f, ch):
        fade = (sin(pi * f / ends) ** 2) if ends else 1.0
        u = (f % period) / period
        ch.add('morph_quiver', amp * fade * 0.45 * wander(u, 2, 0.5))
        ch.add('morph_quiver2', amp * fade * 0.40 * wander(u, 3, 2.2))
        ch.add('siphon', (2.5 * amp * fade * sin(tau * u * 2.0), 0.0, 0.0))
        ch.add('veil_flare', 0.20 * amp * fade * (0.5 + 0.5 * sin(tau * u * 2.0)))
        ch.add('vort_out', 0.25 * amp * fade * (0.5 + 0.5 * cos(tau * u)))
        if ends == 0:
            ch['vort_spin'] = 38.0 * sin(tau * u)
        else:
            ch['vort_spin'] = 32.0 * fade * sin(tau * u * 2.0)
    return layer


def idle():
    n = 150
    c = Clip('idle', n, loop=True, base=REST)
    c.key(0, core=(1.0, 0.0, 0.0), mid=(-1.2, 0.0, 0.0), morph_swell=0.05)
    c.key(50, core=(-1.5, 2.2, 1.4), mid=(2.0, -1.8, -1.2), crown=(1.5, 0.0, 1.4), morph_swell=0.22, morph_squeeze=-0.05)
    c.key(100, core=(0.8, -2.2, -1.4), mid=(-1.8, 1.8, 1.2), crown=(-1.8, 0.0, -1.4), morph_swell=0.08, morph_sink=0.08)
    c.key(n, core=(1.0, 0.0, 0.0), mid=(-1.2, 0.0, 0.0), morph_swell=0.05)
    return c.layer(alive(n, 0.85)).layer(_swells())


def walk():
    n = 104
    c = Clip('walk', n, loop=True, stride=3.6, base=REST)
    c.key(0, core=(3.2, 0.0, 0.0), mid=(2.2, 0.0, 0.0), morph_sink=0.06)
    c.key(26, core=(4.8, 2.6, 2.2), mid=(3.0, -2.0, -1.8), base_at=(0.0, 0.03, 0.04), morph_swell=0.14)
    c.key(52, core=(3.4, 0.0, 0.0), mid=(1.6, 0.0, 0.0), morph_sink=0.10)
    c.key(78, core=(4.8, -2.6, -2.2), mid=(3.0, 2.0, 1.8), base_at=(0.0, 0.03, 0.04), morph_swell=0.14)
    c.key(n, core=(3.2, 0.0, 0.0), mid=(2.2, 0.0, 0.0), morph_sink=0.06)
    return c.layer(alive(n, 1.0)).layer(_swells())


def run():
    n = 68
    c = Clip('run', n, loop=True, stride=6.0, base=REST)
    c.key(0, core=(7.2, 0.0, 0.0), mid=(4.5, 0.0, 0.0), veil_flare=0.35, morph_squeeze=0.12)
    c.key(17, core=(9.5, 3.5, 3.0), mid=(6.0, -2.5, -2.0), base_at=(0.0, 0.04, 0.06), veil_flare=0.65, morph_swell=0.18)
    c.key(34, core=(7.6, 0.0, 0.0), mid=(4.0, 0.0, 0.0), veil_flare=0.40, morph_sink=0.08)
    c.key(51, core=(9.5, -3.5, -3.0), mid=(6.0, 2.5, 2.0), base_at=(0.0, 0.04, 0.06), veil_flare=0.65, morph_swell=0.18)
    c.key(n, core=(7.2, 0.0, 0.0), mid=(4.5, 0.0, 0.0), veil_flare=0.35, morph_squeeze=0.12)
    return c.layer(alive(n, 1.2)).layer(_swells())


def turn():
    n = 72
    c = Clip('turn', n, loop=True, stride=3.2, base=REST)
    c.key(0, core=(2.0, 3.5, 0.0), mid=(1.0, -2.0, 0.0), v_hub=(0.0, 0.0, 0.0))
    c.key(36, core=(2.0, -3.5, 0.0), mid=(1.0, 2.0, 0.0), v_hub=(0.0, 10.0, 0.0))
    c.key(n, core=(2.0, 3.5, 0.0), mid=(1.0, -2.0, 0.0), v_hub=(0.0, 0.0, 0.0))
    return c.layer(alive(n, 0.9)).layer(_swells())


def stagger():
    n = MOVES['stagger']['frames']
    c = Clip('stagger', n, base=REST)
    c.key(0, **REST)
    c.key(8, 'snap', core=(-9.0, 4.0, -4.0), mid=(-7.0, -3.0, 2.0), base_at=(0.0, -0.05, -0.06), morph_sink=0.22)
    c.key(20, 'smooth', core=(4.0, -2.0, 2.0), mid=(2.5, 2.0, 0.0), morph_swell=0.12)
    c.key(n, 'smooth', **REST)
    return c.layer(alive(n, 0.7, ends=n)).layer(_swells())


def hurt(side: str):
    n = 28
    tilt = {'front': (-8.0, 0.0, 0.0), 'back': (8.0, 0.0, 0.0), 'left': (0.0, 0.0, -8.0), 'right': (0.0, 0.0, 8.0)}[side]
    c = Clip(f'hurt_{side}', n, base=REST)
    c.key(0, **REST)
    c.key(7, 'snap', core=tilt, mid=tuple(v * 0.7 for v in tilt), morph_sink=0.16)
    c.key(n, 'smooth', **REST)
    return c.layer(alive(n, 0.6, ends=n)).layer(_swells())


def death():
    n = MOVES['death']['frames']
    c = Clip('death', n, base=REST)
    c.key(0, **REST)
    c.key(18, 'snap', core=(-7.0, 5.0, 3.0), mid=(-8.0, -6.0, -4.0),
          podL0_ext=0.90, podR0_ext=0.90, podL2_ext=0.85, podR2_ext=0.85,
          podL0_aim=(1.8, 3.8, 2.2), podR0_aim=(-1.8, 3.8, 2.2),
          podL2_aim=(2.6, 2.6, 1.0), podR2_aim=(-2.6, 2.6, 1.0),
          morph_squeeze=0.28, veil_flare=1.0)
    c.key(48, 'in', base_at=(0.0, -0.10, 0.0), morph_sink=0.75,
          podL0_ext=0.35, podR0_ext=0.35, podL2_ext=0.35, podR2_ext=0.35, veil_flare=0.4)
    c.key(n, 'smooth', base_at=(0.0, -0.18, 0.0), core=(5.0, 0.0, 0.0), morph_sink=1.0, veil_flare=0.0)
    return c.layer(_swells())


def act(name: str, frames: int, pitch: float):
    c = Clip(name, frames, base=REST)
    c.key(0, **REST)
    c.key(frames * 0.32, 'smooth', core=(-6.0 * pitch, 0.0, 0.0), morph_swell=0.42, veil_flare=0.8,
          podL0_ext=0.55, podR0_ext=0.55, podL1_ext=0.50, podR1_ext=0.50,
          podL0_aim=(1.6, 3.9, 1.8), podR0_aim=(-1.6, 3.9, 1.8),
          podL1_aim=(2.2, 3.1, 1.2), podR1_aim=(-2.2, 3.1, 1.2),
          vort_spin=24.0, vort_out=0.8)
    c.key(frames * 0.68, 'smooth', core=(6.0 * pitch, 0.0, 0.0), morph_sink=0.18, veil_flare=0.65, vort_spin=-18.0)
    c.key(frames, 'smooth', **REST)
    return c.layer(alive(frames, 0.9, ends=frames)).layer(_swells())


# --- §9 Boss Moveset Clips ---

def polyp_wind():
    m = MOVES['polyp_wind']
    n = m['frames']
    h0, h1 = m['hit']['window']
    c = Clip('polyp_wind', n, base=REST).mark(hit0=h0, hit1=h1)
    c.key(0, **REST)
    c.key(14, 'smooth', core=(-8.0, 0.0, 0.0), mid=(-5.0, 0.0, 0.0), morph_squeeze=0.40, veil_flare=0.25, vort_spin=-16.0)
    c.key(h0, 'snap', core=(11.0, 0.0, 0.0), mid=(8.0, 0.0, 0.0), crown=(6.0, 0.0, 0.0),
          morph_swell=0.65, morph_squeeze=-0.12, veil_flare=1.0, veil_push=1.0, vort_spin=24.0, vort_out=1.0)
    c.key(h1 + 8, 'smooth', core=(8.0, 0.0, 0.0), mid=(6.0, 0.0, 0.0), morph_swell=0.40, veil_flare=0.75, veil_push=0.7, vort_spin=10.0)
    c.key(n, 'smooth', **REST)
    return c.layer(alive(n, 0.9, ends=n)).layer(_swells())


def polyp_grip():
    m = MOVES['polyp_grip']
    n = m['frames']
    h0, h1 = m['hit']['window']
    c = Clip('polyp_grip', n, base=REST).mark(hit0=h0, hit1=h1)
    c.key(0, **REST)
    c.key(24, 'smooth', core=(-6.0, 0.0, 0.0), morph_swell=0.24,
          **{f'pod{s}_ext': 0.45 for s in ('L0', 'R0', 'L1', 'R1', 'L2', 'R2')},
          podL0_aim=(1.6, 3.6, 2.2), podR0_aim=(-1.6, 3.6, 2.2),
          podL1_aim=(2.0, 2.8, 1.8), podR1_aim=(-2.0, 2.8, 1.8),
          podL2_aim=(2.2, 2.2, 1.4), podR2_aim=(-2.2, 2.2, 1.4))
    c.key(h0, 'snap', core=(9.0, 0.0, 0.0), mid=(6.0, 0.0, 0.0), morph_squeeze=0.28,
          **{f'pod{s}_ext': 1.0 for s in ('L0', 'R0', 'L1', 'R1', 'L2', 'R2')},
          podL0_aim=(0.55, 3.1, 3.85), podR0_aim=(-0.55, 3.1, 3.85),
          podL1_aim=(0.75, 2.4, 3.65), podR1_aim=(-0.75, 2.4, 3.65),
          podL2_aim=(0.95, 1.9, 3.35), podR2_aim=(-0.95, 1.9, 3.35))
    c.key(h1 + 10, 'smooth', core=(5.0, 0.0, 0.0),
          **{f'pod{s}_ext': 0.85 for s in ('L0', 'R0', 'L1', 'R1', 'L2', 'R2')},
          podL0_aim=(0.35, 2.8, 3.45), podR0_aim=(-0.35, 2.8, 3.45),
          podL1_aim=(0.50, 2.2, 3.25), podR1_aim=(-0.50, 2.2, 3.25),
          podL2_aim=(0.65, 1.8, 3.00), podR2_aim=(-0.65, 1.8, 3.00))
    c.key(n, 'smooth', **REST)
    return c.layer(alive(n, 0.85, ends=n)).layer(_swells())


def polyp_lash():
    m = MOVES['polyp_lash']
    n = m['frames']
    h0, h1 = m['hit']['window']
    front8 = ('L0', 'R0', 'L1', 'R1', 'L2', 'R2', 'L3', 'R3')
    c = Clip('polyp_lash', n, base=REST).mark(hit0=h0, hit1=h1)
    c.key(0, **REST)
    c.key(24, 'smooth', core=(-5.0, -24.0, 5.0), mid=(-3.0, -16.0, 3.0),
          **{f'pod{s}_ext': 0.72 for s in front8},
          podL0_aim=(1.8, 3.6, 1.8), podR0_aim=(-2.8, 3.5, 1.4),
          podL1_aim=(2.2, 2.9, 1.5), podR1_aim=(-3.0, 2.8, 1.1),
          podL2_aim=(2.4, 2.2, 1.0), podR2_aim=(-3.1, 2.2, 0.8),
          podL3_aim=(2.6, 1.8, 0.4), podR3_aim=(-3.0, 1.8, 0.3), veil_flare=0.6)
    c.key(h0, 'snap', core=(6.0, -18.0, 4.0), mid=(4.0, -12.0, 3.0),
          **{f'pod{s}_ext': 0.95 for s in front8},
          podL0_aim=(1.0, 2.2, 2.4), podR0_aim=(-3.1, 1.4, 0.2),
          podL1_aim=(1.2, 1.9, 2.0), podR1_aim=(-3.0, 1.4, 0.4),
          podL2_aim=(1.5, 1.8, 1.5), podR2_aim=(-2.9, 1.4, -0.2),
          podL3_aim=(1.9, 1.6, 0.8), podR3_aim=(-2.7, 1.5, -0.4), veil_flare=0.85)
    c.key((h0 + h1) // 2, 'smooth', core=(8.0, 4.0, -1.0), mid=(6.0, 3.0, -1.0),
          **{f'pod{s}_ext': 1.0 for s in front8},
          podL0_aim=(0.5, 1.4, 3.4), podR0_aim=(-0.5, 1.4, 3.4),
          podL1_aim=(0.8, 1.4, 3.1), podR1_aim=(-0.8, 1.4, 3.1),
          podL2_aim=(1.4, 1.6, 2.7), podR2_aim=(-1.4, 1.6, 2.7),
          podL3_aim=(1.8, 1.5, 2.2), podR3_aim=(-1.8, 1.5, 2.2), veil_flare=1.0)
    c.key(h1, 'smooth', core=(6.0, 22.0, -4.0), mid=(4.0, 14.0, -3.0),
          **{f'pod{s}_ext': 0.95 for s in front8},
          podL0_aim=(3.1, 1.4, 0.2), podR0_aim=(0.6, 1.8, 2.2),
          podL1_aim=(3.0, 1.4, 0.4), podR1_aim=(0.4, 1.8, 1.9),
          podL2_aim=(2.8, 1.4, -0.2), podR2_aim=(-0.5, 1.7, 1.6),
          podL3_aim=(2.6, 1.5, -0.4), podR3_aim=(-1.1, 1.6, 1.2), veil_flare=0.75)
    c.key(n, 'smooth', **REST)
    return c.layer(alive(n, 0.9, ends=n)).layer(_swells())


def polyp_gale():
    """Chain link 1 (`polyp_gale -> polyp_gale_burst`): tight inward whirlpool draw; ends coiled."""
    m = MOVES['polyp_gale']
    n = m['frames']
    gale_end = dict(
        REST,
        core=(-7.0, 0.0, 0.0), mid=(-5.0, 0.0, 0.0), crown=(-3.0, 0.0, 0.0),
        morph_squeeze=0.65, morph_swell=-0.15, veil_flare=0.45, vort_spin=-22.0, vort_out=1.0,
    )
    c = Clip('polyp_gale', n, base=REST)
    c.key(0, **REST)
    c.key(24, 'smooth', core=(-4.0, 0.0, 0.0), morph_squeeze=0.35, veil_flare=0.35, vort_spin=14.0)
    c.key(54, 'smooth', **gale_end)
    c.key(n, 'smooth', **gale_end)
    return c.layer(alive(n, 1.0, ends=n)).layer(_swells()), gale_end


def polyp_gale_burst(gale_start: dict):
    """Chain link 2: starts at `polyp_gale` coiled pose, detonates outward at `[8, 14]`, and settles."""
    m = MOVES['polyp_gale_burst']
    n = m['frames']
    h0, h1 = m['hit']['window']
    c = Clip('polyp_gale_burst', n, base=REST).mark(hit0=h0, hit1=h1)
    c.key(0, **gale_start)
    c.key(h0, 'snap', core=(10.0, 0.0, 0.0), mid=(7.0, 0.0, 0.0), crown=(5.0, 0.0, 0.0),
          morph_swell=0.78, morph_squeeze=-0.18, veil_flare=1.0, veil_push=1.0, vort_spin=28.0, vort_out=1.0)
    c.key(h1 + 10, 'smooth', core=(6.0, 0.0, 0.0), morph_swell=0.45, veil_flare=0.75, veil_push=0.6, vort_spin=12.0)
    c.key(n, 'smooth', **REST)
    return c.layer(alive(n, 0.9, ends=n)).layer(_swells())


def polyp_burst():
    """All 14 hidden tentacles violently erupting radially around the column (`[38, 44]`)."""
    m = MOVES['polyp_burst']
    n = m['frames']
    h0, h1 = m['hit']['window']
    c = Clip('polyp_burst', n, base=REST).mark(hit0=h0, hit1=h1)
    c.key(0, **REST)
    c.key(26, 'smooth', morph_squeeze=0.58, morph_sink=0.14, veil_flare=0.35, vort_spin=-16.0)
    aims_out = {}
    for sp in PODS:
        p = sp['part']
        d = sp['dir']
        root = sp['surface']
        target = root + d * 2.85 + [0.0, -0.15, 0.0]
        target[1] = min(target[1], H * 0.88)
        aims_out[f'{p}_ext'] = 1.0
        aims_out[f'{p}_aim'] = tuple(float(v) for v in target)
    c.key(h0, 'snap', core=(4.0, 0.0, 0.0), morph_swell=0.72, morph_squeeze=-0.15,
          veil_flare=1.0, veil_push=1.0, vort_spin=26.0, vort_out=1.0, **aims_out)
    c.key(h1 + 10, 'smooth', morph_swell=0.35, veil_flare=0.65,
          **{f"{sp['part']}_ext": 0.68 for sp in PODS})
    c.key(n, 'smooth', **REST)
    return c.layer(alive(n, 1.0, ends=n)).layer(_swells())


def polyp_whistle():
    m = MOVES['polyp_whistle']
    n = m['frames']
    c = Clip('polyp_whistle', n, base=REST)
    c.key(0, **REST)
    c.key(26, 'smooth', core=(-6.0, 0.0, 0.0), mid=(-6.0, 0.0, 0.0), siphon=(-12.0, 0.0, 0.0),
          morph_swell=0.40, veil_flare=0.45, vort_spin=-16.0)
    c.key(44, 'snap', core=(9.0, 4.0, -3.0), mid=(6.0, -4.0, 3.0), siphon=(16.0, 0.0, 0.0),
          morph_swell=0.60, veil_flare=1.0, veil_push=0.95, vort_spin=22.0, vort_out=0.9)
    c.key(72, 'smooth', core=(4.0, -4.0, 3.0), siphon=(6.0, 0.0, 0.0), morph_swell=0.30, veil_flare=0.60, vort_spin=-12.0)
    c.key(n, 'smooth', **REST)
    return c.layer(alive(n, 1.15, ends=n)).layer(_swells())


SHOWS = {
    'phase': [
        ('mass', 4, 22, 68, 92, 0.90),
        *[('pod' + s, 10, 26, 56, 82, 0.92) for s in ('L0', 'R0', 'L1', 'R1')],
    ],
    'arrive': [
        ('mass', 6, 26, 76, 104, 0.88),
        *[('pod' + s, 14, 34, 68, 94, 0.85) for s in ('L0', 'R0', 'L1', 'R1')],
    ],
    'polyp_wind': [('mass', 6, 18, 46, 68, 0.90)],
    'polyp_grip': [
        ('mass', 8, 22, 64, 86, 0.90),
        *[('pod' + s, 10, 24, 60, 84, 1.0) for s in ('L0', 'R0', 'L1', 'R1', 'L2', 'R2')],
    ],
    'polyp_lash': [
        ('mass', 8, 22, 64, 86, 0.90),
        *[('pod' + s, 10, 24, 60, 84, 1.0) for s in ('L0', 'R0', 'L1', 'R1', 'L2', 'R2', 'L3', 'R3')],
    ],
    'polyp_gale': [('mass', 8, 22, 75, 75, 0.88)],
    'polyp_gale_burst': [('mass', 0, 0, 42, 60, 0.95)],
    'polyp_burst': [
        ('mass', 10, 26, 62, 84, 0.95),
        *[(sp['part'], 26, 36, 56, 80, 1.0) for sp in PODS],
    ],
    'polyp_whistle': [('mass', 8, 22, 72, 96, 0.90)],
    'death': [
        ('mass', 2, 12, 66, 80, 0.92),
        *[('pod' + s, 6, 18, 52, 74, 1.0) for s in ('L0', 'R0', 'L2', 'R2')],
    ],
}


def clips(sk):
    gl1, gale_end = polyp_gale()
    gl2 = polyp_gale_burst(gale_end)
    return [
        idle(), walk(), run(), turn(),
        *[hurt(s) for s in ('front', 'back', 'left', 'right')],
        stagger(), death(), act('phase', 92, 1.0), act('arrive', 104, -0.7),
        polyp_wind(), polyp_grip(), polyp_lash(), gl1, gl2, polyp_burst(), polyp_whistle(),
    ]
