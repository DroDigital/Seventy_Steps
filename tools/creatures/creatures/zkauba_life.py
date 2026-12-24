"""
How Zkauba carries his costume, and what never rests in it (docs/creature_models/zkauba.md, Phase 19a). He stands as something that has been told
how men stand: upright, one shoulder of the coat higher than the other, and now and then they change over; the Silver Key held up before him in
a mitten that never quite closes on it, the other hand hanging. The wax face looks where he looked a moment ago. When both arms are still the
coat stirs at the ribs. Channels are zkauba_solve.py's. Invented to fit, and listed on the sheet.
"""

from __future__ import annotations

from math import cos, sin, tau

import numpy as np

import zkauba_clock as clock
import zkauba_rig as rig_
from motion import wander
from zkauba_kit import GAME, Sized, away, bump, smooth, step

MOVES = GAME['zkauba']['moves']
HID = 0.24  # how small a claw is drawn in its mitten
FEET = {s: rig_.sided(s, *rig_.FOOT) for s in 'LR'}
BALLS = {s: rig_.sided(s, *rig_.TOE) for s in 'LR'}


class Dressed(Sized):
    groups = rig_.GROUPS


def sided(s, x, y, z):
    return rig_.sided(s, x, y, z)


HANDS = {  # where each wrist is, the way the fingers point, the way the palm faces, the way the elbow points
    'R': ((-0.250, 1.060, 0.310), (0.42, 0.30, 0.86), (0.72, 0.42, -0.52), (-0.80, -0.55, -0.35)),
    'L': ((0.345, 0.800, 0.105), (0.10, -0.98, 0.18), (-0.90, -0.12, -0.42), (0.55, 0.0, -0.85)),
}


def rest():
    """Every channel his clips key, as he is carried: a one-shot's first key and its last."""
    out = {n: (0.0, 0.0, 0.0) for n in ('root', 'root_rot', 'hips_rot', 'neck_at', 'mask', 'mask_at', 'hat', 'hat_at', 'skirt', 'ribL', 'ribL_at', 'ribR', 'ribR_at', 'key', 'key_at', 'mittL', 'mittR', 'thmL', 'thmR',
                                        'mufL', 'mufR', 'mufL2', 'mufR2', 'wristL', 'wristR', *(f'tail{n}{k}' for n in rig_.COLUMNS for k in ('', '2')))}
    out.update({n: (0.0,) for n in ('flare', 'fold', 'tight', 'limp', 'slideL', 'slideR', 'door', 'spreadL', 'spreadR')}, sway=(0.0, 0.0), hands=(0.0, 95.0, 205.0, 310.0), clock_rot=(0.0, 0.0, 0.0))
    out.update(hips=(0.0, -0.030, 0.0), spine=(2.0, 0.0, 0.0), chest=(3.0, 0.0, 1.5), neck=(4.0, 0.0, -1.0), head=(-5.0, 0.0, -2.0))
    out.update(clavL=(0.0, 0.0, 5.5), clavR=(0.0, 0.0, 2.0), openL=(0.0, 0.0), openR=(0.0, 0.0), tieL=(1.0,), tieR=(1.0,))
    out.update(size_clawL=(HID,), size_clawR=(HID,), size_skull=(1.0,), size_key=(1.0,), size_coat=(1.0, 1.0, 1.0), size_legL=(1.0, 1.0, 1.0), size_legR=(1.0, 1.0, 1.0), mittR=(14.0, 0.0, 0.0))
    for s, (hand, point, palm, elbow) in HANDS.items():
        out.update({'hand' + s: hand, 'point' + s: point, 'palm' + s: palm, 'elbow' + s: elbow})
    for s in 'LR':
        out.update({'foot' + s: FEET[s] + (sided(s, -0.030, 0.0, 0.0) + [0.0, 0.0, 0.035 if s == 'L' else -0.030]), f'foot{s}_rot': (0.0, 4.0 if s == 'L' else -9.0, 0.0), 'toe' + s: (0.0, 0.0, 0.0),
                    'knee' + s: sided(s, 0.20, 0.0, 1.0), 'meta' + s: (META,)})
    none = {}
    away(none)
    out.update(none)
    return out


def _lean():
    d = np.asarray(rig_.FOOT) - rig_.META
    return float(np.degrees(np.arctan2(d[2], -d[1])))


META = _lean()


def breathes(ch, u, beats=5, much=1.0, seed=0.0):
    """The dry buzz under every breath: the breast hardly rises, and something in it shivers."""
    a, b = wander(u, beats, seed), wander(u + 0.07, beats, seed)
    ch.add('chest', (-0.9 * much * a, 0.0, 0.0)).add('spine', (0.5 * much * b, 0.0, 0.0))
    for s, sign in rig_.SIDES.items():
        ch.add('clav' + s, (0.0, 0.0, sign * 0.9 * much * b))
        ch.add('hand' + s, (0.0, 0.004 * much * a, 0.002 * much * b))
    ch.add('ribL_at', (0.006 * much * a, 0.0, 0.006 * much * a)).add('ribR_at', (-0.006 * much * a, 0.0, 0.006 * much * a))


def stirs(ch, u, much=1.0, beats=3, seed=0.0):
    """What is folded under the coat moves: first at one side of the ribs, then the other, as an elbow would that has nowhere to go."""
    for s, sign, late in (('L', 1.0, 0.0), ('R', -1.0, 0.37)):
        a = max(0.0, wander(u + late, beats, seed)) ** 1.6 * much
        b = wander(u + late + 0.05, beats * 2, seed)
        ch.add(f'rib{s}_at', (sign * 0.040 * a, 0.026 * a * b, 0.034 * a))
        ch.add('rib' + s, (10.0 * a * b, sign * 12.0 * a, 0.0))


def fumbles(ch, u, beats=4, much=1.0, seed=0.0):
    """The mitten that holds the key closes on it, never quite, and lets go a little."""
    a, b = wander(u, beats, seed), wander(u + 0.11, beats, seed)
    ch.add('mittR', (7.0 * much * a, 0.0, 0.0)).add('thmR', (5.0 * much * b, 0.0, 6.0 * much * b))
    ch.add('key', (3.0 * much * b, 0.0, 4.0 * much * a))
    ch.add('mittL', (6.0 * much * wander(u + 0.31, beats - 1, seed), 0.0, 0.0)).add('thmL', (0.0, 0.0, 4.0 * much * wander(u + 0.5, beats - 1, seed)))


def hangs(ch, u, much=1.0, seed=0.0):
    """The coat, the ends of the muffler and the hat, which are only hung on him."""
    ch['sway'] = np.array([1.2 * much, u + seed])
    ch.add('skirt', (0.8 * much * wander(u, 2, seed + 1.0), 0.0, 0.8 * much * wander(u + 0.2, 3, seed)))


def looks(ch, u, turn, late=0.045):
    """His head goes to `turn(u)` (pitch, yaw, roll), and the wax follows it a moment after, a little short."""
    now, then = np.asarray(turn(u), float), np.asarray(turn(u - late), float)
    ch.add('head', 0.62 * now).add('neck', 0.38 * now)
    slip = then - now
    ch.add('mask', 0.42 * slip).add('mask_at', (0.0006 * slip[1], -0.0004 * slip[0], 0.0)).add('hat', 0.12 * slip)


# -- standing ------------------------------------------------------------------------------------------------------------------------------------


def idle():
    n = 300
    c = Dressed('idle', n, loop=True, base=rest())

    def glance(u):
        u %= 1.0
        a = smooth(0.10, 0.15, u) - smooth(0.42, 0.46, u)
        b = smooth(0.58, 0.62, u) - smooth(0.88, 0.94, u)
        return (2.0 * a - 3.0 * b, 17.0 * a - 13.0 * b, 5.0 * a - 7.0 * b)

    def lives(f, ch):
        u = f / n
        over = smooth(0.46, 0.56, u) - smooth(0.93, 1.03, u) + (1.0 - smooth(-0.07, 0.03, u))  # (his shoulders change over)
        over = min(1.0, max(0.0, over))
        jolt = bump(u, 0.45, 0.60) + bump(u, 0.92, 1.0)
        ch.add('clavL', (0.0, 0.0, -5.0 * over)).add('clavR', (0.0, 0.0, -5.0 * over)).add('chest', (0.0, 0.0, -3.0 * over)).add('hips', (0.012 * (over - 0.5), -0.006 * jolt, 0.0))
        breathes(ch, u)
        stirs(ch, u, 1.0, 3)
        fumbles(ch, u)
        hangs(ch, u)
        looks(ch, u, glance)
        ch.add('hips_rot', (0.0, 1.6 * wander(u, 2, 0.4), 0.9 * wander(u + 0.15, 2, 0.4)))
        ch.add('handR', (0.006 * wander(u, 3, 2.0), 0.008 * wander(u + 0.3, 2, 2.0), 0.006 * wander(u + 0.6, 3, 1.0)))
        ch.add('handL', (0.005 * wander(u + 0.2, 2, 1.4), 0.0, 0.012 * wander(u + 0.7, 2, 0.8)))
    return c.layer(lives).mark(snd_tick=[int(0.12 * n)])


# -- going ---------------------------------------------------------------------------------------------------------------------------------------


def _goes(name, frames, stride, duty, lift, lean, drop, much):
    """He walks as something that has been told how men walk: the knee bends, and then something below the knee does; each arm swings, late, and a
    little too far back; the head is carried level, as though it were set down on him."""
    c = Dressed(name, frames, loop=True, stride=stride, base=rest())

    def walks(f, ch):
        u = f / frames
        for s, late in (('L', 0.0), ('R', 0.5)):
            v = (u + late) % 1.0
            at, pitch, toe, t = step(v, stride, duty, lift, FEET[s] + sided(s, -0.075, 0.0, 0.0), BALLS[s] + sided(s, -0.075, 0.0, 0.0))
            ch['foot' + s] = at
            ch[f'foot{s}_rot'] = np.array([pitch + 26.0 * bump(t, 0.02, 0.75), 3.0 if s == 'L' else -3.0, 0.0])
            ch['toe' + s] = np.array([toe, 0.0, 0.0])
            ch['meta' + s] = np.array([META - 58.0 * bump(t, 0.16, 0.80) - 14.0 * smooth(0.70, 1.0, v / duty if v < duty else 0.0) * (1.0 if v < duty else 0.0) - (14.0 * (1.0 - smooth(0.0, 0.25, t)) if v >= duty else 0.0)])
            ch['knee' + s] = sided(s, 0.10, 0.0, 1.0)
        a = sin(tau * u)
        b = sin(tau * (2 * u - 0.10))
        ch.add('hips', (-0.022 * sin(tau * (u - 0.06)) * -1.0, drop + 0.016 * b, 0.02 * lean))
        ch.add('hips_rot', (1.5 * lean, 6.0 * cos(tau * u) * much, 2.4 * sin(tau * (u + 0.02))))
        ch.add('spine', (3.0 * lean, -3.0 * cos(tau * (u - 0.03)) * much, -1.6 * sin(tau * (u - 0.04))))
        ch.add('chest', (2.0 * lean, -5.5 * cos(tau * (u - 0.07)) * much, -1.5 * sin(tau * (u - 0.09))))
        ch.add('neck', (-3.0 * lean, 1.6 * cos(tau * (u - 0.12)), 0.8 * a)).add('head', (-3.5 * lean + 1.0 * b, 1.0 * cos(tau * (u - 0.16)), 1.4 * sin(tau * (u - 0.15))))
        ch.add('mask', (0.8 * sin(tau * (2 * u - 0.30)), 1.6 * sin(tau * (u - 0.25)), 0.0)).add('hat', (1.2 * sin(tau * (2 * u - 0.36)), 0.0, 1.0 * sin(tau * (u - 0.3))))
        swing = cos(tau * (u - 0.22))
        ch.add('handL', (0.02 * abs(swing), 0.030 * swing * swing + 0.02 * much, -0.155 * much * swing + 0.03)).add('pointL', (0.0, 0.0, -0.40 * much * swing + 0.10))
        ch.add('handR', (0.012 * a, 0.018 * sin(tau * (2 * u - 0.25)), 0.050 * much * cos(tau * (u - 0.20))))
        ch.add('clavL', (0.0, 3.0 * swing, 1.6 * b)).add('clavR', (0.0, 3.0 * swing, 1.6 * sin(tau * (2 * u - 0.2))))
        breathes(ch, 2 * u, 1, 0.8)
        stirs(ch, u, 0.55, 2, 0.7)
        fumbles(ch, u, 2, 0.8)
        ch['sway'] = np.array([2.6 * much, u - 0.12])
        ch.add('skirt', (-4.0 * lean + 2.2 * b, 0.0, 2.6 * sin(tau * (u - 0.10))))
        for s, sign in rig_.SIDES.items():
            ch.add('muf' + s, (3.0 * b, 0.0, 2.0 * sign * a))
    c.layer(walks)
    c.mark(footL=[int(0.03 * frames)], footR=[int(0.53 * frames)])
    return c


def turn():
    n, stride = 60, 1.0
    c = Dressed('turn', n, loop=True, stride=stride, base=rest())

    def shuffles(f, ch):
        u = f / n
        for s, late in (('L', 0.0), ('R', 0.5)):
            v = (u + late) % 1.0
            t = min(1.0, v / 0.36)
            up = sin(np.pi * smooth(0.0, 1.0, t)) if v < 0.36 else 0.0
            around = 14.0 * (smooth(0.0, 1.0, t) - 0.5) if v < 0.36 else 14.0 * (0.5 - (v - 0.36) / 0.64)
            c0, s0 = cos(np.radians(around)), sin(np.radians(around))
            p = FEET[s] + sided(s, -0.03, 0.0, 0.0)
            ch['foot' + s] = np.array([p[0] * c0 + p[2] * s0, p[1] + 0.075 * up, p[2] * c0 - p[0] * s0])
            ch[f'foot{s}_rot'] = np.array([12.0 * up, around + (4.0 if s == 'L' else -4.0), 0.0])
            ch['meta' + s] = np.array([META - 26.0 * bump(v, 0.03, 0.34)])
        ch.add('hips', (0.020 * cos(tau * (u - 0.18)), -0.010 + 0.008 * sin(tau * 2 * u), 0.0))
        ch.add('hips_rot', (0.0, 3.0 * sin(tau * (u - 0.1)), 1.8 * cos(tau * (u - 0.18)))).add('chest', (0.0, 3.5 * sin(tau * (u - 0.2)), -1.6 * cos(tau * (u - 0.2)))).add('head', (0.0, 3.0 * sin(tau * (u - 0.3)), 1.2 * cos(tau * (u - 0.3))))
        ch.add('mask', (0.0, 1.8 * sin(tau * (u - 0.42)), 0.0))
        ch.add('handL', (0.012 * sin(tau * (u - 0.2)), 0.0, 0.030 * sin(tau * (u - 0.26)))).add('handR', (0.012 * sin(tau * (u - 0.15)), 0.008 * sin(tau * 2 * u), 0.0))
        breathes(ch, u, 1)
        stirs(ch, u, 0.6, 1)
        fumbles(ch, u, 2, 0.8)
        ch['sway'] = np.array([3.0, u])
    c.layer(shuffles)
    return c.mark(footL=[int(0.36 * n)], footR=[int(0.86 * n)])


def clips(sk, mod):
    return [idle(), _goes('walk', 62, 1.20, 0.62, 0.070, 1.0, -0.045, 0.8), _goes('run', 44, 1.90, 0.52, 0.110, 2.6, -0.130, 1.25), turn()]
