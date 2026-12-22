"""
What the wamp does from afar (docs/creature_models/wamp.md; data/foeMovesLesser.ts): the muck, its left front web digging twice at the
ground, closing on a clod of the grave-earth it has dug and flinging it over; and the croak, its throat swelled out under it as great as
its head and the mouth opened on it. The tale gives neither: they follow from web feet, graveyards and a toad's throat, and the sheet
lists them as invented.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

from keykit import Clip

import wamp_legs as legs
from wamp_clips import GAME, SIDES, alive, bump, rest, smooth, swell

MOVES = GAME['moves']


def wamp_muck(sk, mod):
    """The muck: it leans off its left front web, which goes out ahead and digs, the toes stabbed in and dragged back, and again, the head
    bent down over the work; the web closes on what it has dug and is swung up and back beside the head, the trunk turning after it (the
    tell); then the trunk turns through and the web comes over and opens, and the clod goes; it follows on across and down, shakes the
    last of it off its toes, and is set down."""
    m = MOVES['wamp_muck']
    f, at = m['frames'], m['volley']['frame']
    c = Clip('wamp_muck', f, base=mod.base(sk))
    r = rest(c.base)
    jaw = lambda a: r['jaw'] + [a, 0.0, 0.0]  # noqa: E731
    trunk = lambda **k: {n: k.get(n, r[n]) for n in ('hips', 'hips_rot', 'spine', 'chest', 'head', 'jaw', 'throat')}  # noqa: E731
    c.key(0, **trunk())
    c.key(7, ease='smooth', **trunk(hips=(-0.040, -0.012, -0.010), hips_rot=(2, 3, -4), chest=(3, 4, -1), head=(8, 13, 3)))
    c.key(12, ease='smooth', **trunk(hips=(-0.035, -0.030, 0.030), hips_rot=(7, 1, -3), spine=(2, 1, 0), chest=(4, 5, 0), head=(10, 15, 5)))
    c.key(18, ease='smooth', **trunk(hips=(-0.045, -0.015, -0.035), hips_rot=(2, 7, -4), spine=(1, 3, 0), chest=(3, 7, 0), head=(12, 12, 2)))
    c.key(25, ease='smooth', **trunk(hips=(-0.035, -0.036, 0.034), hips_rot=(8, 0, -3), spine=(2, 0, 0), chest=(4, 4, 0), head=(9, 15, 6), jaw=jaw(3)))
    c.key(32, ease='smooth', **trunk(hips=(-0.050, -0.020, -0.045), hips_rot=(0, 10, -3), spine=(-1, 5, 0), chest=(0, 9, 1), head=(4, -3, 1)))
    c.key(39, ease='smooth', **trunk(hips=(-0.055, 0.012, -0.070), hips_rot=(-9, 15, -4), spine=(-4, 7, 0), chest=(-4, 12, 2), head=(6, -25, -2), jaw=jaw(6)))
    c.key(at, ease='in', **trunk(hips=(-0.015, 0.006, 0.060), hips_rot=(-2, -7, 2), spine=(0, -4, 0), chest=(0, -8, -2), head=(0, 12, 2), jaw=jaw(12), throat=(-5, 0, 0)))
    c.key(at + 6, ease='out', **trunk(hips=(0.005, -0.035, 0.085), hips_rot=(8, -13, 5), spine=(3, -5, 0), chest=(4, -11, -3), head=(-6, 19, -2), jaw=jaw(3), throat=(7, 0, 0)))
    c.key(60, ease='smooth', **trunk(hips=(-0.025, -0.006, 0.010), hips_rot=(-2, -2, -2), spine=(0, 0, 0), chest=(-1, 1, 0), head=(2, 7, 3), throat=(-3, 0, 0)))
    c.key(70, ease='smooth', **trunk(hips=(-0.018, -0.010, 0.0), hips_rot=(1, 1, -1), head=(5, 6, 1)))
    c.key(f, ease='smooth', **trunk())

    foot = r['footL']
    web = lambda fr, p, ease='smooth', tip=0.0, yaw=0.0, roll=0.0, loose=0.0, cup=0.0, fan=0.0: c.key(  # noqa: E731
        fr, ease=ease, footL=p, footL_rot=(tip, yaw, roll), looseL=(loose,), cupL=(cup,), fanL=(fan,))
    web(0, foot)
    web(4, foot + [0.0, 0.03, 0.01], tip=22.0, cup=14.0)
    web(8, (0.325, 0.205, 0.565), tip=0.0, yaw=-6.0, loose=0.3, cup=-4.0, fan=10.0)
    web(12, (0.285, 0.080, 0.600), 'in', tip=34.0, yaw=-8.0, loose=0.2, cup=20.0, fan=8.0)  # stabbed in
    web(18, (0.290, 0.080, 0.400), tip=30.0, yaw=-4.0, loose=0.1, cup=50.0, fan=-6.0)  # and dragged back
    web(21, (0.330, 0.190, 0.500), tip=8.0, yaw=-8.0, loose=0.3, cup=2.0, fan=10.0)
    web(25, (0.260, 0.080, 0.615), 'in', tip=36.0, yaw=-12.0, loose=0.2, cup=22.0, fan=9.0)  # again, deeper
    web(30, (0.270, 0.085, 0.420), tip=32.0, yaw=-6.0, loose=0.1, cup=58.0, fan=-10.0)
    web(34, (0.330, 0.250, 0.300), tip=20.0, yaw=0.0, loose=0.7, cup=66.0, fan=-16.0)  # closed on the clod
    web(39, (0.385, 0.560, 0.120), tip=-8.0, yaw=0.0, loose=1.0, cup=62.0, fan=-16.0)  # swung up and back beside the head
    web(41, (0.375, 0.640, 0.250), 'smooth', tip=-14.0, yaw=0.0, loose=1.0, cup=54.0, fan=-12.0)
    web(at, (0.235, 0.560, 0.610), 'linear', tip=-14.0, yaw=-8.0, loose=1.0, cup=-4.0, fan=13.0)  # over, and opened: it lets go
    web(at + 5, (0.100, 0.260, 0.720), 'out', tip=16.0, yaw=-14.0, loose=0.8, cup=8.0, fan=8.0)
    web(55, (0.190, 0.190, 0.600), tip=24.0, yaw=-8.0, loose=0.6, cup=22.0, fan=-4.0)
    web(63, (0.330, 0.200, 0.470), tip=16.0, yaw=0.0, loose=0.5, cup=12.0, fan=4.0)
    web(69, foot + [0.0, 0.06, 0.02], tip=-6.0, loose=0.1, cup=-4.0, fan=8.0)
    web(72, foot, 'in', fan=7.0)
    web(f, foot)

    def shake(fr, ch):
        e = bump(fr, 52, 68)
        for k, a in enumerate((0.0, 1.1, 2.2)):
            ch.setdefault('ripL', np.zeros(3))
            ch['ripL'] = np.asarray(ch['ripL'], float) + np.eye(3)[k] * (e * 16.0 * sin(tau * fr / 4.6 - a))
        ch.add('footL', (0.012 * e * sin(tau * fr / 4.6), 0.0, 0.0))
        ch.add('footL_rot', (0.0, 0.0, 12.0 * e * sin(tau * fr / 4.6 + 0.5)))
        aloft = smooth(32, 38, fr) * smooth(52, 45, fr)  # (the elbow out and back of it while the arm goes over, never across the head)
        ch.add('kneeL', (1.8 * aloft, -0.6 * aloft, -0.3 * aloft))
        d = bump(fr, 9, 36)  # (the digging felt through the trunk and in the other front web, which takes the weight)
        ch.add('fanR', (6.0 * d + 6.0 * bump(fr, 36, 58),))
    c.layer(shake)
    c.layer(alive(f, 1.0, 0.2))
    for s in SIDES:
        if s != 'L':
            c.plant('foot' + s, 0, f)
    c.plant('footL', 73, f)
    c.mark(loose=at, footL=72)
    return c


def wamp_croak(sk, mod):
    """The croak: it sinks and gulps the air in, the flanks filling; then rises on its front legs with the head up, the throat pumped out
    under it gulp by gulp till it hangs as great as the head (the tell); the mouth opens on it, and the croak goes through all of it: the
    sac beating, the jaws and the flanks shaken, the spread webs trembling on the ground; it is let out, the mouth shuts, and it sags."""
    m = MOVES['wamp_croak']
    f, (s0, s1) = m['frames'], m['sanity']['window']
    c = Clip('wamp_croak', f, base=mod.base(sk))
    r = rest(c.base)
    jaw = lambda a: r['jaw'] + [a, 0.0, 0.0]  # noqa: E731
    trunk = lambda **k: {n: k.get(n, r[n]) for n in ('hips', 'hips_rot', 'spine', 'chest', 'head', 'jaw')}  # noqa: E731
    c.key(0, **trunk())
    c.key(9, ease='smooth', **trunk(hips=(0.0, -0.045, -0.015), hips_rot=(4, 0, 0), spine=(3, 0, 0), chest=(2, 0, 0), head=(-10, 0, 0), jaw=jaw(14)))
    c.key(15, ease='smooth', **trunk(hips=(0.0, -0.035, -0.015), hips_rot=(1, 0, 0), spine=(1, 0, 0), chest=(0, 0, 0), head=(-2, 0, 0), jaw=jaw(0)))
    c.key(34, ease='smooth', **trunk(hips=(0.0, 0.050, -0.035), hips_rot=(-15, 0, 0), spine=(-4, 0, 0), chest=(-4, 0, 0), head=(-3, 0, 0), jaw=jaw(0)))
    c.key(s0 - 1, ease='smooth', **trunk(hips=(0.0, 0.056, -0.040), hips_rot=(-17, 0, 0), spine=(-4, 0, 0), chest=(-5, 0, 0), head=(-6, 0, 0), jaw=jaw(2)))
    c.key(s0 + 4, ease='out', **trunk(hips=(0.0, 0.046, 0.005), hips_rot=(-15, 0, 0), spine=(-3, 0, 0), chest=(-4, 0, 0), head=(-17, 0, 0), snout=(-6, 0, 0), jaw=jaw(48)))
    c.key(s1 - 4, ease='linear', **trunk(hips=(0.0, 0.040, 0.012), hips_rot=(-14, 0, 0), spine=(-3, 0, 0), chest=(-4, 0, 0), head=(-15, 0, 0), jaw=jaw(42)))
    c.key(s1 + 5, ease='smooth', **trunk(hips=(0.0, 0.005, 0.0), hips_rot=(-6, 0, 0), chest=(-1, 0, 0), head=(-2, 0, 0), jaw=jaw(2)))
    c.key(73, ease='smooth', **trunk(hips=(0.0, -0.040, 0.010), hips_rot=(4, 0, 0), spine=(3, 0, 0), chest=(2, 0, 0), head=(4, 0, 0)))
    c.key(82, ease='smooth', **trunk(hips=(0.0, -0.004, 0.0), hips_rot=(-1, 0, 0), head=(-3, 0, 0), jaw=jaw(3)))
    c.key(f, ease='smooth', **trunk())

    def sac(fr, ch):
        """The throat's swell: pumped up in four gulps, beating through the croak, let down after it; the flanks give the air."""
        full = 0.0
        for k, start in enumerate((14, 20, 26, 32)):
            full += 0.25 * smooth(start, start + 5, fr)
        out = smooth(s1 - 3, s1 + 10, fr)
        beat = smooth(s0, s0 + 3, fr) * smooth(s1 + 3, s1 - 3, fr)
        size = full * (1.0 - out) * (1.0 - beat * (0.16 + 0.16 * sin(tau * fr / 3.6)))
        swell(ch, 'throat', (0.85 * size, 1.45 * size, 0.85 * size))
        ch.add('throat', (-9.0 * size + 3.0 * beat * sin(tau * fr / 3.6 + 0.8), 0.0, 0.0))  # (blown out forward, under the chin)
        air = smooth(4, 14, fr) * (1.0 - smooth(18, 36, fr) * 0.55) * (1.0 - smooth(s0, s1, fr))
        shake = beat * sin(tau * fr / 3.6 + 1.6)
        swell(ch, 'spine', (0.10 * air + 0.018 * shake, 0.07 * air, 0.0))
        swell(ch, 'chest', (0.06 * air, 0.05 * air + 0.012 * shake, 0.0))
        swell(ch, 'hips', (0.06 * air, 0.05 * air, 0.0))
        ch.add('jaw', (2.6 * shake, 0.0, 0.0))
        ch.add('head', (0.9 * beat * sin(tau * fr / 3.6), 1.2 * beat * sin(tau * fr / 11.0), 0.0))
        ch.add('hips', (0.0, 0.0025 * shake, 0.0))
        for k, s in enumerate(SIDES):
            o = legs.sign(s)
            ch.add('fan' + s, (8.0 * full * (1.0 - out),))
            tremble = beat * 3.0 * max(0.0, sin(tau * fr / 3.6 + 0.9 * k))
            ch.add('rip' + s, (-tremble, -0.6 * tremble, -tremble))
            ch.add('knee' + s, (0.10 * o * full * (1.0 - out), 0.0, 0.0))  # (the elbows out as it props itself up)
    c.layer(sac)
    c.layer(alive(f, 0.7, 1.0))
    for s in SIDES:
        c.plant('foot' + s, 0, f)
    c.mark(cry=s0)
    return c


def made():
    return (wamp_muck, wamp_croak)
