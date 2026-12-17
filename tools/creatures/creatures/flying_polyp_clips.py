"""
Standard Flying Polyp clips (`game.json`): semi-material quivering mound over 5 suction pads,
swirling disjoint wind veils & floor dust vortices, plus §10 moveset (`polyp_gust`, `polyp_snare`,
`polyp_flail -> polyp_flail_2`, `polyp_stamp`, `polyp_squall`, `polyp_pipe`). Zero footfalls (`footless`).
"""

from __future__ import annotations

import json
import os
from math import cos, pi, radians, sin, tau

from keykit import Clip
from motion import wander

import flying_polyp_body as bd
import flying_polyp_kit as kit

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['flying_polyp']
MOVES = GAME['moves']

H, R = bd.HEIGHT, bd.RADIUS
PODS = bd.pod_specs()
VEIL = bd.veil_layout()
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
    """Per-frame gelatinous siphon pulse, body sway, and continuous wind-vortex swirl (zero crossings)."""
    def layer(f, ch):
        fade = (sin(pi * f / ends) ** 2) if ends else 1.0
        u = (f % period) / period
        ch.add('morph_quiver', amp * fade * 0.48 * wander(u, 2, 0.3))
        ch.add('morph_quiver2', amp * fade * 0.42 * wander(u, 3, 1.9))
        ch.add('siphon', (2.5 * amp * fade * sin(tau * u * 2.0), 0.0, 0.0))
        ch.add('veil_flare', 0.18 * amp * fade * (0.5 + 0.5 * sin(tau * u * 2.0)))
        ch.add('vort_out', 0.25 * amp * fade * (0.5 + 0.5 * cos(tau * u)))
        if ends == 0:
            ch['vort_spin'] = 38.0 * sin(tau * u)
        else:
            ch['vort_spin'] = 32.0 * fade * sin(tau * u * 2.0)
    return layer


def idle():
    n = 144
    c = Clip('idle', n, loop=True, base=REST)
    c.key(0, core=(1.2, 0.0, 0.0), mid=(-1.5, 0.0, 0.0), morph_swell=0.05)
    c.key(48, core=(-1.6, 2.0, 1.4), mid=(2.2, -1.5, -1.2), crown=(1.8, 0.0, 1.5), morph_swell=0.22, morph_squeeze=-0.05)
    c.key(96, core=(0.8, -2.2, -1.4), mid=(-1.8, 2.0, 1.2), crown=(-2.0, 0.0, -1.5), morph_swell=0.08, morph_sink=0.08)
    c.key(n, core=(1.2, 0.0, 0.0), mid=(-1.5, 0.0, 0.0), morph_swell=0.05)
    return c.layer(alive(n, 0.85)).layer(_swells())


def walk():
    n = 96
    c = Clip('walk', n, loop=True, stride=1.9, base=REST)
    c.key(0, core=(3.5, 0.0, 0.0), mid=(2.5, 0.0, 0.0), base_at=(0.0, 0.02, 0.0), morph_sink=0.06)
    c.key(24, core=(5.2, 3.0, 2.5), mid=(3.5, -2.0, -2.0), base_at=(0.0, 0.06, 0.02), morph_swell=0.14)
    c.key(48, core=(3.8, 0.0, 0.0), mid=(1.8, 0.0, 0.0), base_at=(0.0, 0.01, 0.0), morph_sink=0.10)
    c.key(72, core=(5.2, -3.0, -2.5), mid=(3.5, 2.0, 2.0), base_at=(0.0, 0.06, 0.02), morph_swell=0.14)
    c.key(n, core=(3.5, 0.0, 0.0), mid=(2.5, 0.0, 0.0), base_at=(0.0, 0.02, 0.0), morph_sink=0.06)
    return c.layer(alive(n, 1.0)).layer(_swells())


def run():
    n = 60
    c = Clip('run', n, loop=True, stride=3.4, base=REST)
    c.key(0, core=(8.0, 0.0, 0.0), mid=(5.0, 0.0, 0.0), base_at=(0.0, 0.04, 0.0), veil_flare=0.35, morph_squeeze=0.12)
    c.key(15, core=(10.5, 4.0, 3.5), mid=(6.5, -3.0, -2.5), base_at=(0.0, 0.11, 0.03), veil_flare=0.60, morph_swell=0.18)
    c.key(30, core=(8.5, 0.0, 0.0), mid=(4.5, 0.0, 0.0), base_at=(0.0, 0.03, 0.0), veil_flare=0.40, morph_sink=0.08)
    c.key(45, core=(10.5, -4.0, -3.5), mid=(6.5, 3.0, 2.5), base_at=(0.0, 0.11, 0.03), veil_flare=0.60, morph_swell=0.18)
    c.key(n, core=(8.0, 0.0, 0.0), mid=(5.0, 0.0, 0.0), base_at=(0.0, 0.04, 0.0), veil_flare=0.35, morph_squeeze=0.12)
    return c.layer(alive(n, 1.2)).layer(_swells())


def turn():
    n = 72
    c = Clip('turn', n, loop=True, stride=1.6, base=REST)
    c.key(0, core=(2.0, 4.0, 0.0), mid=(1.0, -2.0, 0.0), v_hub=(0.0, 0.0, 0.0))
    c.key(36, core=(2.0, -4.0, 0.0), mid=(1.0, 2.0, 0.0), v_hub=(0.0, 12.0, 0.0))
    c.key(n, core=(2.0, 4.0, 0.0), mid=(1.0, -2.0, 0.0), v_hub=(0.0, 0.0, 0.0))
    return c.layer(alive(n, 0.9)).layer(_swells())


def stagger():
    n = MOVES['stagger']['frames']
    c = Clip('stagger', n, base=REST)
    c.key(0, **REST)
    c.key(8, 'snap', core=(-10.0, 4.0, -4.0), mid=(-8.0, -3.0, 2.0), base_at=(0.0, -0.02, -0.03), morph_sink=0.22, morph_squeeze=-0.12)
    c.key(20, 'smooth', core=(4.0, -2.0, 2.0), mid=(3.0, 2.0, 0.0), morph_swell=0.12)
    c.key(n, 'smooth', **REST)
    return c.layer(alive(n, 0.7, ends=n)).layer(_swells())


def hurt(side: str):
    n = 28
    tilt = {'front': (-9.0, 0.0, 0.0), 'back': (9.0, 0.0, 0.0), 'left': (0.0, 0.0, -9.0), 'right': (0.0, 0.0, 9.0)}[side]
    c = Clip(f'hurt_{side}', n, base=REST)
    c.key(0, **REST)
    c.key(7, 'snap', core=tilt, mid=tuple(v * 0.7 for v in tilt), morph_sink=0.16)
    c.key(n, 'smooth', **REST)
    return c.layer(alive(n, 0.6, ends=n)).layer(_swells())


def death():
    n = MOVES['death']['frames']
    c = Clip('death', n, base=REST)
    c.key(0, **REST)
    c.key(18, 'snap', core=(-8.0, 6.0, 4.0), mid=(-10.0, -8.0, -5.0), crown=(0.0, 14.0, 0.0),
          podL0_ext=0.85, podR0_ext=0.85, podL1_ext=0.75, podR1_ext=0.75,
          podL0_aim=(0.8, 1.8, 0.9), podR0_aim=(-0.8, 1.8, 0.9),
          podL1_aim=(1.1, 1.3, 0.4), podR1_aim=(-1.1, 1.3, 0.4),
          morph_squeeze=0.25, veil_flare=0.9)
    c.key(48, 'in', core=(4.0, -4.0, 2.0), base_at=(0.0, -0.04, 0.0), morph_sink=0.75, morph_squeeze=-0.10,
          podL0_ext=0.40, podR0_ext=0.40, podL1_ext=0.35, podR1_ext=0.35, veil_flare=0.45)
    c.key(n, 'smooth', base_at=(0.0, -0.08, 0.0), core=(6.0, 0.0, 0.0), morph_sink=1.0,
          podL0_ext=0.04, podR0_ext=0.04, podL1_ext=0.04, podR1_ext=0.04, veil_flare=0.0)
    return c.layer(_swells())


# --- §10 Attack Clips ---

def polyp_gust():
    """Telegraphed wind-gust sweep: body swells, veils flare and push outward over `[40, 48]`."""
    m = MOVES['polyp_gust']
    n = m['frames']
    h0, h1 = m['hit']['window']
    c = Clip('polyp_gust', n, base=REST).mark(hit0=h0, hit1=h1)
    c.key(0, **REST)
    c.key(24, 'smooth', core=(-10.0, 0.0, 0.0), mid=(-6.0, 0.0, 0.0), base_at=(0.0, 0.05, -0.04),
          morph_squeeze=0.42, morph_swell=-0.10, veil_flare=0.20, vort_spin=-18.0)
    c.key(h0, 'snap', core=(14.0, 0.0, 0.0), mid=(10.0, 0.0, 0.0), crown=(8.0, 0.0, 0.0),
          morph_swell=0.68, morph_squeeze=-0.15, veil_flare=1.0, veil_push=1.2, vort_spin=24.0, vort_out=1.0)
    c.key(h1, 'smooth', core=(12.0, 0.0, 0.0), mid=(8.0, 0.0, 0.0), morph_swell=0.55, veil_flare=0.9, veil_push=1.0, vort_spin=12.0)
    c.key(n, 'smooth', **REST)
    return c.layer(alive(n, 0.9, ends=n)).layer(_swells())


def polyp_snare():
    """Invisible snare/grab: 6 tendrils gradually telescoped forward (`ext = 0.04 -> 1.0`) to wrap target."""
    m = MOVES['polyp_snare']
    n = m['frames']
    h0, h1 = m['hit']['window']
    c = Clip('polyp_snare', n, base=REST).mark(hit0=h0, hit1=h1)
    c.key(0, **REST)
    c.key(20, 'smooth', core=(-6.0, 0.0, 0.0), morph_swell=0.22,
          podL0_ext=0.42, podR0_ext=0.42, podL1_ext=0.38, podR1_ext=0.38, podL2_ext=0.30, podR2_ext=0.30,
          podL0_aim=(0.65, 1.55, 0.85), podR0_aim=(-0.65, 1.55, 0.85),
          podL1_aim=(0.80, 1.10, 0.70), podR1_aim=(-0.80, 1.10, 0.70),
          podL2_aim=(0.88, 1.05, 0.35), podR2_aim=(-0.88, 1.05, 0.35))
    c.key(h0, 'snap', core=(10.0, 0.0, 0.0), mid=(6.0, 0.0, 0.0), morph_swell=-0.10, morph_squeeze=0.28,
          podL0_ext=1.0, podR0_ext=1.0, podL1_ext=1.0, podR1_ext=1.0, podL2_ext=0.95, podR2_ext=0.95,
          podL0_aim=(0.24, 1.35, 1.72), podR0_aim=(-0.24, 1.35, 1.72),
          podL1_aim=(0.30, 0.92, 1.65), podR1_aim=(-0.30, 0.92, 1.65),
          podL2_aim=(0.55, 0.98, 1.42), podR2_aim=(-0.55, 0.98, 1.42))
    c.key(h1 + 8, 'smooth', core=(6.0, 0.0, 0.0),
          podL0_ext=0.88, podR0_ext=0.88, podL1_ext=0.88, podR1_ext=0.88, podL2_ext=0.80, podR2_ext=0.80,
          podL0_aim=(0.14, 1.25, 1.50), podR0_aim=(-0.14, 1.25, 1.50),
          podL1_aim=(0.18, 0.88, 1.45), podR1_aim=(-0.18, 0.88, 1.45),
          podL2_aim=(0.45, 0.90, 1.20), podR2_aim=(-0.45, 0.90, 1.20))
    c.key(n, 'smooth', **REST)
    return c.layer(alive(n, 0.8, ends=n)).layer(_swells())


def polyp_flail():
    """Chain link 1 (`polyp_flail -> polyp_flail_2`): whip right-to-left across arc `[110, -80]`."""
    m = MOVES['polyp_flail']
    n = m['frames']
    h0, h1 = m['hit']['window']
    mid_f = (h0 + h1) // 2
    link_end = dict(
        REST,
        core=(6.0, 26.0, -5.0), mid=(4.0, 16.0, -4.0), crown=(2.0, 8.0, 0.0),
        podL0_ext=1.02, podR0_ext=0.90, podL1_ext=0.95, podR1_ext=0.85,
        podL0_aim=(1.95, 1.21, 0.35), podR0_aim=(0.65, 1.21, 1.45),
        podL1_aim=(1.75, 1.15, 0.25), podR1_aim=(0.55, 1.15, 1.35),
        veil_flare=0.55, morph_swell=0.18,
    )
    c = Clip('polyp_flail', n, base=REST).mark(hit0=h0, hit1=h1)
    c.key(0, **REST)
    c.key(14, 'smooth', core=(-4.0, -24.0, 5.0), mid=(-3.0, -16.0, 4.0),
          podL0_ext=0.65, podR0_ext=0.90, podL1_ext=0.60, podR1_ext=0.85,
          podL0_aim=(0.80, 1.40, 0.85), podR0_aim=(-1.85, 1.30, -0.52),
          podL1_aim=(0.75, 1.10, 0.75), podR1_aim=(-1.65, 1.15, -0.42),
          veil_flare=0.4)
    c.key(h0, 'snap', core=(6.0, -18.0, 4.0), mid=(4.0, -12.0, 3.0),
          podL0_ext=0.85, podR0_ext=1.12, podL1_ext=0.80, podR1_ext=1.05,
          podL0_aim=(0.75, 1.25, 1.25), podR0_aim=(-1.92, 1.21, -0.68),
          podL1_aim=(0.70, 1.15, 1.15), podR1_aim=(-1.72, 1.18, -0.55),
          veil_flare=0.85)
    c.key(mid_f, 'smooth', core=(7.0, 6.0, -2.0), mid=(5.0, 4.0, -1.0),
          podL0_ext=1.05, podR0_ext=1.05, podL1_ext=1.0, podR1_ext=1.0,
          podL0_aim=(-0.15, 1.21, 1.92), podR0_aim=(-0.55, 1.21, 1.88),
          podL1_aim=(0.15, 1.15, 1.72), podR1_aim=(-0.50, 1.15, 1.72),
          veil_flare=0.85)
    c.key(h1, 'smooth', **link_end)
    c.key(n, 'smooth', **link_end)
    return c.layer(alive(n, 0.8, ends=n)).layer(_swells()), link_end


def polyp_flail_2(link_start: dict):
    """Chain link 2: starts at `polyp_flail` end pose, whips across arc `[-90, 100]` `[16, 22]`, returns to rest."""
    m = MOVES['polyp_flail_2']
    n = m['frames']
    h0, h1 = m['hit']['window']
    mid_f = (h0 + h1) // 2
    c = Clip('polyp_flail_2', n, base=REST).mark(hit0=h0, hit1=h1)
    c.key(0, **link_start)
    c.key(h0, 'snap', core=(6.0, 18.0, -4.0), mid=(4.0, 12.0, -3.0),
          podL0_ext=1.05, podR0_ext=0.85, podL1_ext=0.98, podR1_ext=0.80,
          podL0_aim=(1.85, 1.21, 0.05), podR0_aim=(-0.35, 1.21, 1.35),
          podL1_aim=(1.65, 1.18, 0.05), podR1_aim=(-0.35, 1.15, 1.25),
          veil_flare=0.85, morph_swell=0.20)
    c.key(mid_f, 'smooth', core=(7.0, 0.0, 0.0), mid=(5.0, 0.0, 0.0),
          podL0_ext=1.0, podR0_ext=1.0, podL1_ext=0.95, podR1_ext=0.95,
          podL0_aim=(0.15, 1.21, 1.72), podR0_aim=(-0.30, 1.21, 1.75),
          podL1_aim=(0.20, 1.15, 1.58), podR1_aim=(-0.35, 1.15, 1.60),
          veil_flare=0.85)
    c.key(h1, 'smooth', core=(6.0, -22.0, 5.0), mid=(4.0, -14.0, 4.0),
          podL0_ext=0.85, podR0_ext=1.05, podL1_ext=0.80, podR1_ext=0.98,
          podL0_aim=(-0.45, 1.21, 1.25), podR0_aim=(-1.80, 1.21, -0.32),
          podL1_aim=(-0.40, 1.15, 1.15), podR1_aim=(-1.60, 1.18, -0.25),
          veil_flare=0.75, morph_swell=0.22)
    c.key(h1 + 8, 'smooth', core=(3.0, -14.0, 3.0),
          podL0_ext=0.50, podR0_ext=0.55, podL1_ext=0.45, podR1_ext=0.50,
          veil_flare=0.35)
    c.key(n, 'smooth', **REST)
    return c.layer(alive(n, 0.8, ends=n)).layer(_swells())


def polyp_stamp():
    """Body heaves up on compressed column, then slams down onto the five circular suction pads."""
    m = MOVES['polyp_stamp']
    n = m['frames']
    h0, h1 = m['hit']['window']
    c = Clip('polyp_stamp', n, base=REST).mark(hit0=h0, hit1=h1)
    c.key(0, **REST)
    c.key(15, 'smooth', core=(-10.0, 0.0, 0.0), base_at=(0.0, 0.14, 0.06), morph_squeeze=0.38, morph_swell=-0.12)
    c.key(h0, 'snap', core=(12.0, 0.0, 0.0), mid=(6.0, 0.0, 0.0), base_at=(0.0, -0.05, 0.12),
          morph_sink=0.72, morph_swell=0.48, veil_flare=0.85, vort_out=1.0, vort_spin=26.0)
    c.key(h1 + 5, 'smooth', core=(6.0, 0.0, 0.0), base_at=(0.0, -0.03, 0.06), morph_sink=0.40, morph_swell=0.25)
    c.key(n, 'smooth', **REST)
    return c.layer(alive(n, 0.9, ends=n)).layer(_swells())


def polyp_squall():
    """Draws body in sharply and fires a focused squall bolt from its whistling siphon at frame 40 (`loose`)."""
    m = MOVES['polyp_squall']
    n = m['frames']
    lf = m['volley']['frame']
    c = Clip('polyp_squall', n, base=REST).mark(loose=lf)
    c.key(0, **REST)
    c.key(26, 'smooth', core=(-9.0, 0.0, 0.0), mid=(-6.0, 0.0, 0.0), siphon=(-8.0, 0.0, 0.0),
          base_at=(0.0, 0.0, -0.08), morph_swell=0.45, morph_squeeze=-0.10, veil_flare=0.35)
    c.key(lf, 'snap', core=(6.0, 0.0, 0.0), mid=(4.0, 0.0, 0.0), siphon=(0.0, 0.0, 0.0),
          base_at=(0.0, -0.02, 0.36), morph_squeeze=0.58, morph_swell=-0.15, veil_flare=1.0, veil_push=1.0)
    c.key(lf + 14, 'smooth', core=(4.0, 0.0, 0.0), siphon=(4.0, 0.0, 0.0), morph_squeeze=0.18, veil_flare=0.45)
    c.key(n, 'smooth', **REST)
    return c.layer(alive(n, 0.85, ends=n)).layer(_swells())


def polyp_pipe():
    """Shrill maddening piping through the whistling siphon (sanity drain over `[46, 68]`)."""
    m = MOVES['polyp_pipe']
    n = m['frames']
    c = Clip('polyp_pipe', n, base=REST)
    c.key(0, **REST)
    c.key(28, 'smooth', core=(-6.0, 0.0, 0.0), mid=(-8.0, 0.0, 0.0), siphon=(-8.0, 0.0, 0.0),
          morph_swell=0.36, veil_flare=0.35, vort_spin=-16.0)
    c.key(46, 'smooth', core=(5.0, 5.0, -4.0), mid=(6.0, -6.0, 4.0), crown=(6.0, 0.0, 0.0), siphon=(10.0, 4.0, 0.0),
          morph_swell=0.55, morph_quiver=0.5, veil_flare=0.95, vort_spin=22.0, vort_out=0.8)
    c.key(68, 'smooth', core=(5.0, -5.0, 4.0), mid=(6.0, 6.0, -4.0), crown=(6.0, 0.0, 0.0), siphon=(10.0, -4.0, 0.0),
          morph_swell=0.45, morph_quiver=-0.5, veil_flare=0.85, vort_spin=-14.0, vort_out=0.6)
    c.key(n, 'smooth', **REST)
    return c.layer(alive(n, 1.15, ends=n)).layer(_swells())


SHOWS = {
    'polyp_gust': [('mass', 6, 18, 52, 74, 0.86)],
    'polyp_snare': [
        ('mass', 6, 18, 56, 78, 0.88),
        *[('pod' + s, 10, 24, 52, 76, 1.0) for s in ('L0', 'R0', 'L1', 'R1', 'L2', 'R2')],
    ],
    'polyp_flail': [
        ('mass', 4, 14, 42, 42, 0.88),
        *[('pod' + s, 6, 18, 42, 42, 1.0) for s in ('L0', 'R0', 'L1', 'R1')],
    ],
    'polyp_flail_2': [
        ('mass', 0, 0, 32, 48, 0.88),
        *[('pod' + s, 0, 0, 28, 46, 1.0) for s in ('L0', 'R0', 'L1', 'R1')],
    ],
    'polyp_stamp': [('mass', 6, 16, 38, 55, 0.90)],
    'polyp_squall': [('mass', 8, 22, 54, 72, 0.86)],
    'polyp_pipe': [('mass', 14, 34, 72, 95, 0.92)],
    'death': [
        ('mass', 2, 12, 66, 80, 0.92),
        *[('pod' + s, 6, 18, 52, 74, 1.0) for s in ('L0', 'R0', 'L1', 'R1')],
    ],
}


def clips(sk):
    fl1, link_end = polyp_flail()
    fl2 = polyp_flail_2(link_end)
    return [
        idle(), walk(), run(), turn(),
        *[hurt(s) for s in ('front', 'back', 'left', 'right')],
        stagger(), death(),
        polyp_gust(), polyp_snare(), fl1, fl2, polyp_stamp(), polyp_squall(), polyp_pipe(),
    ]
