"""
Pickman's own clips but for his blows (docs/creature_models/pickman.md), all of them his: nothing of the ghoul's is in them.

  idle   he squats as on his gravestone, the javelin across his knees, his head on one side and then on the other, one claw drawing a line in the dust;
         he leaves off, looks at what he has drawn, looks at you
  walk   upright, a man's walk, for three steps; then he forgets, and slumps, and slouches along; and remembers again
  run    on three limbs, the left hand set down between his feet, the javelin held clear of the ground in the right
  turn   stepped round on the spot, his head going first
  hurt   he barks, each time, and goes with the blow: rocked back, thrown on, folded over the side that was struck
"""

from __future__ import annotations

from math import cos, pi, sin

import numpy as np

import pickman_hold as hold
from keykit import Clip
from motion import wander

from pickman_pose import BODY, FLAT, but, claw_to, contacts, ears, left, ramp, rest, rolled, spear, step_to, tread, yaw_of

tau = 2 * pi


def squat(mod, sk, r, lies=(1.0, 0.0, 0.36), **more):
    """Down on his hunkers, his feet flat and apart, the javelin lying `lies` across his knees under his right hand."""
    keys = dict(r, hips=(0.0, -0.375, -0.185), hips_rot=(12, 0, 0), belly=(4, 0, 0), spine=(4, 0, 0), chest=(2, 0, 0), neck=(-6, 0, 0), head=(-8, 0, 0),
                kneeL=(0.62, 0.55, 1.0), kneeR=(-0.62, 0.55, 1.0), metaL=(58,), metaR=(58,), elbowL=(1.0, 0.1, -0.25), elbowR=(-0.80, 0.12, -0.80),
                **rolled('L', (0.215, 0.088, 0.0), 20.0), **rolled('R', (-0.215, 0.088, -0.03), -22.0))
    keys.update(more)
    return spear(sk, keys, lies, at=(-0.335, 0.655, 0.270))


def drawing(mod, sk, r, x, z, **more):
    """Bent forward over his knees, the first claw of his left hand on the ground at (x, z), the others closed under."""
    keys = squat(mod, sk, r, **{**dict(lies=(0.76, -0.12, 0.65), hips_rot=(15, 0, 0), belly=(6, 0, 0), spine=(7, 3, 0), chest=(5, 7, -5), neck=(0, 3, 0)), **more})
    keys.update(curlL=(46,), thumbL=(20,), f1L=(-40, -44, 2))
    return claw_to(sk, keys, 'firstL', (x, 0.006, z), (0.15, -0.55, -0.80), bend=0.6)


def idle(sk, mod):
    frames = 640
    r = rest(mod, sk)
    c = Clip('idle', frames, loop=True, base=r)
    line = [(0, 0.33, 0.34), (26, 0.29, 0.40), (50, 0.21, 0.42), (74, 0.13, 0.39), (92, 0.10, 0.34)]  # one long curve drawn toward himself ...
    looks = {0: dict(head=(0, 12, -13), jaw=(-4, 0, 0)), 50: dict(head=(3, 8, -16), jaw=(-2, 0, 0)), 92: dict(head=(2, 2, -8), jaw=(-4, 0, 0))}
    for fr, x, z in line:
        c.key(fr, ease='smooth', **but(drawing(mod, sk, r, x, z, **looks.get(fr, {})), 'head', 'jaw'))
    for fr, look in looks.items():
        c.key(fr, ease='smooth', **look)
    c.key(108, ease='smooth', **but(drawing(mod, sk, r, 0.16, 0.32, hips_rot=(12, 0, 0)), 'head', 'jaw') | {'f1L': (-24, -26, 2)})
    knee = left(sk, squat(mod, sk, r, curlL=(26,), thumbL=(14,)), at=(0.345, 0.690, 0.240), palm=(-0.15, -1.0, -0.1))
    seen = dict(knee, hips_rot=(8, -1, 0), belly=(2, 0, 0), chest=(-1, -1, 1), neck=(0, -2, 0))
    c.key(140, ease='smooth', **but(seen, 'head', 'jaw'))
    c.key(118, ease='smooth', head=(13, 10, 6), jaw=(-4, 0, 0), **ears(turn=(10, 0)))  # what he has drawn, his head on the other side
    c.key(158, ease='smooth', head=(12, 6, 17), jaw=(-3, 0, 0), **ears(back=4, turn=(24, 0)))
    c.key(202, ease='smooth', head=(10, 9, 15), jaw=(-4, 0, 0), **ears(back=2, turn=(6, 14)))
    c.key(234, ease='smooth', **but(dict(seen, hips_rot=(5, 3, 0), belly=(1, 0, 0), spine=(-2, 2, 0), chest=(-3, 3, 0), neck=(-5, 1, 0)), 'head', 'jaw', 'ear'))
    c.key(240, ease='smooth', head=(-7, -8, 3), jaw=(-4, 0, 0), **ears(back=-8))  # and you
    c.key(286, ease='smooth', head=(-6, -9, -12), jaw=(3, 0, 0), **ears(back=-8, turn=(0, 8)))
    c.key(330, ease='smooth', **but(dict(seen, hips_rot=(7, -2, 1), belly=(1, 1, 0), spine=(-1, -2, 0), chest=(-2, -2, 1), neck=(-3, -2, 0)), 'head', 'jaw', 'ear'))  # his weight the other way, and still you
    c.key(338, ease='smooth', head=(-6, -4, -13), jaw=(-4, 0, 0), **ears(back=-4, turn=(18, 0)))
    c.key(396, ease='smooth', head=(8, 7, -10), jaw=(-4, 0, 0), **ears(back=2, turn=(4, 10)))  # it, and you again: is it like?
    c.key(448, ease='smooth', **but(dict(seen, hips_rot=(6, 2, 0), belly=(2, 0, 0), spine=(-1, 1, 0), chest=(-3, 2, 0), neck=(-4, 2, 0)), 'head', 'jaw', 'ear'))
    c.key(456, ease='smooth', head=(-6, -7, 8), jaw=(1, 0, 0), **ears(back=-6, turn=(8, 4)))
    c.key(530, ease='smooth', **but(seen, 'head', 'jaw', 'ear'))
    c.key(560, ease='smooth', head=(4, 8, -6), jaw=(-4, 0, 0), **ears())
    c.key(576, ease='smooth', **but(left(sk, dict(seen, hips_rot=(14, 0, 0), belly=(6, 0, 0), spine=(5, 2, 0), chest=(3, 6, -2), curlL=(34,), f1L=(-24, -26, 2)), at=(0.42, 0.46, 0.33),
                                      palm=(-0.2, -0.9, -0.4)), 'head', 'jaw', 'ear'))
    c.key(612, ease='smooth', **but(drawing(mod, sk, r, 0.335, 0.33, hips_rot=(14, 0, 0)), 'head', 'jaw'))

    def life(f, ch):
        u = f / frames
        breath = wander(u, 7, seed=0.6)
        ch.add('chest', (-1.5 * breath, 0.0, 0.0)).add('belly', (0.8 * breath, 0.0, 0.0)).add('clavL', (0, 0, 1.4 * breath)).add('clavR', (0, 0, -1.4 * breath))
        ch.add('hips', (0.004 * wander(u, 4, seed=2.0), 0.0, 0.003 * wander(u, 3, seed=1.0)))
        ch.add('neck', (0.7 * wander(u, 7, seed=1.3), 1.0 * wander(u, 4, seed=0.2), 0.0))
        ch.add('jaw', (1.2 * (1 + wander(u, 7, seed=0.9)), 0.0, 0.0))
        for k in range(1, 5):  # his fingers shifting on the shaft, one after another
            ch.add(f'f{k}R', (-9.0 * max(0.0, wander(u, 6, seed=3.0 + 0.5 * k)) ** 3, 0.0, 0.0))
    c.layer(life)
    c.plant('footL', 0, frames)
    c.plant('footR', 0, frames)
    return c


FLATS = {'L': np.array([0.165, 0.088, -0.095]), 'R': np.array([-0.165, 0.088, -0.095])}  # his fetlocks under him as he goes


def walk(sk, mod):
    """Four strides: three steps as a man, then slumped, slouching, and gathered up again as the last goes."""
    rounds, frames, stride, duty = 4, 236, 4 * 1.02, 0.62
    r = rest(mod, sk)
    c = Clip('walk', frames, loop=True, stride=stride, base=r)
    phases = {'L': 0.0, 'R': 0.5}
    half = stride / rounds * duty / 2

    def life(f, ch):
        u = rounds * f / frames  # strides gone
        up = ramp((u - 3.35) / 0.55) if u > 2.0 else 1.0 - ramp((u - 1.35) / 0.55)  # 1 a man, 0 forgotten
        a = tau * u  # (the left foot lands at nought)
        ch['slump'] = (1.12 - 1.02 * up,)
        for s, phase in phases.items():
            got, _ = tread(s, u - phase, duty, half, 0.075 + 0.035 * up, FLATS[s], 7.0 if s == 'L' else -9.0, push=34.0 + 8.0 * up)
            ch.update(got)
            ch['meta' + s] = np.array([38.0 - 8.0 * up + 12.0 * max(0.0, sin(tau * (u - phase - duty) / (1 - duty) / 2)) * (((u - phase) % 1.0) > duty)])
        ch.add('hips', (0.020 * cos(a - 1.1), -0.022 - 0.016 * cos(2 * a) + 0.012 * up, 0.0))
        ch.add('hips_rot', (2.0 * (1 - up), -6.0 * cos(a), 2.6 * sin(a)))
        ch.add('belly', (0.0, 3.0 * cos(a), -1.6 * sin(a)))
        ch.add('spine', (0.0, 4.0 * cos(a - 0.3), -1.2 * sin(a - 0.3)))
        ch.add('chest', (1.2 * cos(2 * a - 0.8), 5.0 * cos(a - 0.5), 1.0 * sin(a)))
        ch.add('neck', (-1.5 * cos(2 * a - 1.2), -3.0 * cos(a - 0.7), 0.0))
        ch.add('head', ((3.0 - 4.0 * up) - 2.2 * cos(2 * a - 1.6), -3.0 * cos(a - 0.9), 3.0 * (1 - up) * sin(a - 0.6)))
        ch.add('jaw', (4.0 * (1 - up), 0.0, 0.0))
        for k, v in ears(back=6.0 * (1 - up) + 3.0 * cos(2 * a - 2.4), out=6.0 * (1 - up)).items():
            ch.add(k, v)
        swing = cos(a - 0.35)  # (the arms go against the feet: the left hand back as the left foot lands)
        out = hold.rides(sk, ch, 'L', (0.160 + 0.01 * up, -0.450 + 0.015 * swing, (0.17 - 0.06 * up) - (0.16 + 0.05 * up) * swing))
        out['curlL'] = np.array([18.0 + 8.0 * swing])
        out = hold.palm(sk, out, 'L', (-1.0, 0.0, -0.35), 0.7)
        out['wristL'] = np.asarray(out['wristL']) + [0.0, 0.0, -10.0 * cos(a - 1.3)]
        out = hold.rides(sk, out, 'R', (0.115, -0.505 + 0.01 * swing, (0.11 - 0.03 * up) + 0.075 * swing))
        out = hold.shaft(sk, out, (0.03 - 0.05 * swing, 0.10 + 0.05 * swing + 0.08 * up, 1.0))
        ch.update(out)
    c.layer(life)
    c.mark(**contacts(c, frames, phases, duty, rounds))
    return c


def run(sk, mod):
    """A lope on three limbs: the feet together, one a little after the other, and then the left hand, his back rounding and stretching over it."""
    frames, stride = 34, 2.35
    duty = 0.30
    r = rest(mod, sk)
    c = Clip('run', frames, loop=True, stride=stride, base=r)
    phases = {'L': 0.0, 'R': 0.13}
    palm_at, palm_duty = 0.57, 0.16
    half, reach = stride * duty / 2, stride * palm_duty / 2

    def life(f, ch):
        u = f / frames
        a = tau * u
        gather = cos(a - tau * 0.02)  # 1 as the feet come down far under him, -1 as he is stretched out to the hand
        ch['slump'] = (1.0,)
        ch['hips'] = np.array([0.0, -0.170 + 0.055 * sin(a - tau * 0.90), -0.02])  # (lowest as the hand bears him)
        ch['hips_rot'] = np.array([41.0 - 12.0 * gather, 4.0 * sin(a), 3.0 * sin(a + 0.5)])
        ch['belly'] = np.array([8.0 + 7.0 * gather, 0.0, 0.0])
        ch['spine'] = np.array([8.0 + 7.0 * cos(a - tau * 0.05), 5.0 * sin(a - 0.4), 0.0])
        ch['chest'] = np.array([5.0 + 5.0 * cos(a - tau * 0.08), 8.0 * sin(a - 0.9), 0.0])
        ch['neck'] = np.array([-25.0 - 4.0 * cos(a - tau * 0.10), -5.0 * sin(a - 0.8), 0.0])
        ch['head'] = np.array([-29.0 - 5.0 * cos(a - tau * 0.14), -5.0 * sin(a - 1.0), 0.0])
        ch['jaw'] = np.array([9.0 + 5.0 * sin(a - 1.0), 0.0, 0.0])
        for k, v in ears(back=30.0 + 7.0 * sin(a - 1.4), out=6.0).items():
            ch[k] = np.asarray(v, float)
        for s, phase in phases.items():
            got, _ = tread(s, u - phase, duty, half, 0.17, FLATS[s] * [0.80, 1.0, 1.0] + [0.0, 0.0, 0.02], 4.0 if s == 'L' else -5.0, push=46.0, rise=0.5)
            ch.update(got)
            ch['meta' + s] = np.array([46.0 + 22.0 * max(0.0, sin(pi * ((u - phase) % 1.0 - duty) / (1 - duty))) * (((u - phase) % 1.0) > duty)])
        v = (u - palm_at) % 1.0  # the left hand: set down flat, the weight goes over it, picked up and swung through
        home = np.array([0.368, 0.0, 0.358])  # (set down wide of his knees, which come up between his arms)
        if v < palm_duty:
            k = v / palm_duty
            z, lift, roll = reach - 2 * reach * k, 0.0, 30.0 * max(0.0, (k - 0.55) / 0.45) ** 1.4
        else:
            t = (v - palm_duty) / (1 - palm_duty)
            e = t * t * (3 - 2 * t)
            z, lift, roll = -reach + 2 * reach * e, 0.24 * sin(pi * t) ** 1.1, 30.0 * (1 - t) ** 2 - 8.0 * sin(pi * t)
        down = v < palm_duty
        ch['elbowL'] = np.array([1.0, 0.35, -0.15])
        ch['kneeL'], ch['kneeR'] = np.array([-0.06, 0.15, 1.0]), np.array([0.02, 0.15, 1.0])
        ch['curlL'] = np.array([4.0 if down else 4.0 + 34.0 * sin(pi * (v - palm_duty) / (1 - palm_duty))])
        ch['thumbL'] = ch['curlL'] * 0.5
        ch['handL'] = home + [0.0 if down else 0.10 * sin(pi * t), 0.165 + lift + 0.0016 * roll, z - 0.03 - 0.001 * roll]
        ch['clavL'] = np.array([0.0, -10.0 * (1.0 if down else 0.3), -8.0 if down else 0.0])
        out = hold.palm(sk, ch, 'L', (0.0, -1.0, -0.55), 1.0)
        out = hold.lifted(sk, out, 'L', 0.0 if down else 0.012, down)
        out = hold.rides(sk, out, 'R', (0.24, -0.33 + 0.03 * sin(a), 0.21 + 0.05 * sin(a - 0.6)))  # clear of the ground
        out['elbowR'] = np.array([-1.0, 0.25, -0.5])
        out = hold.shaft(sk, out, (-0.10, 0.10 + 0.07 * sin(a - 0.3), 1.0))
        ch.update(out)
    c.layer(life)
    marks = contacts(c, frames, phases, duty, rise=0.5)
    c.mark(**marks)
    return c


def turn(sk, mod):
    """Round on the spot to his left, a foot at a time, his head and shoulders there before the rest of him: a cycle turns him 0.8 rad."""
    frames, stride, duty = 46, 0.8, 0.66
    r = rest(mod, sk)
    c = Clip('turn', frames, loop=True, stride=stride, base=r)
    phases = {'L': 0.0, 'R': 0.5}

    def life(f, ch):
        u = f / frames
        a = tau * u
        for s, phase in phases.items():
            v = (u - phase) % 1.0
            half = stride * duty / 2
            if v < duty:
                ang, lift = half - 2 * half * v / duty, 0.0
            else:
                t = (v - duty) / (1 - duty)
                ang, lift = -half + 2 * half * t * t * (3 - 2 * t), sin(pi * t)
            p = np.asarray(r['foot' + s], float) * [1.0, 1.0, 1.0] + [0.0, 0.0, 0.04]
            ch['foot' + s] = np.array([p[0] * np.cos(ang) + p[2] * np.sin(ang), p[1] + 0.065 * lift, -p[0] * np.sin(ang) + p[2] * np.cos(ang)])
            ch[f'foot{s}_rot'] = np.array([18.0 * lift, yaw_of(r, s) + np.degrees(ang), 0.0])
            ch[f'toe{s}_bend'] = np.array([-10.0 * lift])
        ch.add('hips', (0.022 * cos(a - 1.0), -0.018 - 0.010 * cos(2 * a), 0.0))
        ch.add('hips_rot', (0.0, 3.0 * sin(a), 2.0 * sin(a + 0.4)))
        ch.add('spine', (0.0, 5.0 + 2.0 * sin(a), 0.0)).add('chest', (0.0, 7.0 + 3.0 * sin(a - 0.4), 1.5 * sin(a)))
        ch.add('neck', (0.0, 9.0, 0.0)).add('head', (2.0 * cos(2 * a), 12.0 + 2.0 * sin(a - 0.8), -4.0))
        for k, v in ears(back=2.0 * cos(2 * a), turn=(0.0, 14.0)).items():
            ch.add(k, v)
        out = hold.rides(sk, ch, 'L', (0.11, -0.48, 0.17 + 0.05 * sin(a)))
        out = hold.palm(sk, out, 'L', (-1.0, 0.0, -0.4), 0.7)
        out = hold.rides(sk, out, 'R', (0.13, -0.50, 0.11 - 0.03 * sin(a)))
        ch.update(hold.shaft(sk, out, (0.30, 0.12 + 0.03 * sin(a), 1.0)))
    c.layer(life)
    c.mark(footL=0, footR=frames // 2)
    return c


def _struck(name, blow, steps, bark=9):
    """Struck: `blow(sk, mod, r)` his pose as it lands; then the bark, thrown back at whoever it was, and he settles. `steps` {side: (frame, how far)}:
    the foot that gives, and comes home."""
    def make(sk, mod):
        frames = 30
        r = rest(mod, sk)
        c = Clip(name, frames, base=r)
        c.key(0, **r)
        hit, back = blow(sk, mod, r)
        c.key(4, ease='out', **but(hit, *BODY, 'jaw'))
        c.key(bark, ease='smooth', **but(back, *BODY, 'jaw', 'neck', 'head'))
        c.key(bark - 1, ease='smooth', neck=hit['neck'], head=hit['head'])
        c.key(bark + 2, ease='out', neck=back['neck'], head=back['head'])  # (the head comes round after the shoulders, and snaps to it)
        c.key(0, jaw=r['jaw'])
        c.key(4, ease='out', jaw=(12, 0, 0))
        c.key(bark - 1, ease='smooth', jaw=(2, 0, 0))
        c.key(bark + 2, ease='out', jaw=(33, 0, 0))  # the bark, and a shorter one on its heels
        c.key(bark + 5, ease='smooth', jaw=(6, 0, 0))
        c.key(bark + 7, ease='out', jaw=(22, 0, 0))
        c.key(bark + 11, ease='smooth', jaw=r['jaw'])
        half = {k: np.asarray(r[k], float) + (np.asarray(v, float) - np.asarray(r[k], float)) * 0.4 for k, v in back.items()}
        c.key(bark + 9, ease='smooth', **but(half, *BODY, 'jaw', 'ear'))
        c.key(bark + 11, ease='smooth', **{k: v for k, v in FLAT.items()})
        c.key(frames, ease='smooth', **but(r, *BODY))
        for s in 'LR':
            at, far = steps.get(s, (None, None))
            if at is None:
                c.key(0, **rolled(s, r['foot' + s], yaw_of(r, s)))
                c.plant('foot' + s, 0, frames)
                continue
            there, y = np.asarray(r['foot' + s], float) + far, yaw_of(r, s)
            step_to(c, s, at, at + 6, r['foot' + s], there, 0.06, (y, y * 1.3))
            step_to(c, s, frames - 9, frames - 1, there, r['foot' + s], 0.05, (y * 1.3, y))
            c.plant('foot' + s, at + 7, frames - 10)
        c.mark(cry=bark + 1)
        return c
    return make


def _front(sk, mod, r):
    """In the breast: he is rocked back off it, his arms flung forward of him."""
    hit = dict(r, hips=(0.0, -0.035, -0.095), hips_rot=(-13, 4, 0), belly=(-8, 2, 0), spine=(-7, 2, 0), chest=(8, 4, 0), neck=(16, 0, 0), head=(14, -4, 0), **FLAT)
    hit = left(sk, dict(hit, curlL=(-8,)), offset=(0.13, -0.26, 0.42), palm=(-0.4, -0.7, 0.5))
    hit = spear(sk, hit, (0.35, 0.50, 1.0), offset=(0.14, -0.36, 0.34))
    back = dict(r, hips=(0.0, -0.075, -0.040), hips_rot=(8, -3, 0), belly=(4, 0, 0), spine=(4, 0, 0), chest=(4, -6, 0), neck=(-10, 2, 0), head=(-10, 4, 5), **FLAT)
    back = left(sk, dict(back, curlL=(24,)), offset=(0.17, -0.42, 0.24), palm=(-0.8, -0.3, 0.2))
    return hit, spear(sk, back, (0.15, 0.25, 1.0), offset=(0.15, -0.46, 0.16))


def _back(sk, mod, r):
    """From behind: thrown on over his front foot, and his head whipped round over his left shoulder to bark at it."""
    hit = dict(r, hips=(0.0, -0.055, 0.075), hips_rot=(4, 0, 0), belly=(-9, 0, 0), spine=(-10, 0, 0), chest=(-10, 0, 0), neck=(-12, 0, 0), head=(-6, 0, 0), **FLAT)
    hit = left(sk, dict(hit, curlL=(-6,)), offset=(0.30, -0.38, -0.10), palm=(-0.4, -0.3, 1.0))
    hit = spear(sk, hit, (0.12, 0.10, 1.0), offset=(0.26, -0.45, -0.03))
    back = dict(r, hips=(0.010, -0.060, 0.050), hips_rot=(-2, 16, 2), belly=(0, 9, 0), spine=(-2, 12, 0), chest=(-3, 15, 0), neck=(-4, 28, 4), head=(6, 34, 8), **FLAT)
    back = left(sk, dict(back, curlL=(16,)), offset=(0.34, -0.40, 0.14), palm=(-0.5, -0.2, 0.8))
    return hit, spear(sk, back, (0.25, 0.22, 1.0), at=(-0.42, 0.98, 0.32))


def _side(m):
    """On his left (m 1) or his right (-1): he folds over the place, and turns his head on whoever did it."""
    def make(sk, mod, r):
        hit = dict(r, hips=(-0.060 * m, -0.030, 0.0), hips_rot=(3, -4 * m, -6 * m), belly=(0, 0, -7 * m), spine=(2, -4 * m, -10 * m), chest=(2, -5 * m, -9 * m), neck=(2, 0, 12 * m),
                   head=(4, -6 * m, 14 * m), **FLAT)  # (folded over the side struck: that shoulder down)
        back = dict(r, hips=(-0.035 * m, -0.060, 0.0), hips_rot=(4, 10 * m, 0), belly=(2, 5 * m, 0), spine=(2, 8 * m, 0), chest=(2, 9 * m, 0), neck=(-6, 18 * m, 0),
                    head=(-4, 20 * m, -6 * m), **FLAT)
        if m > 0:  # the free arm clapped to it
            hit = left(sk, dict(hit, curlL=(34,)), offset=(0.05, -0.40, 0.26), palm=(-0.9, -0.1, -0.4))
            hit = spear(sk, hit, (0.10, 0.45, 1.0), offset=(0.28, -0.42, 0.18))
            back = left(sk, dict(back, curlL=(4,)), offset=(0.20, -0.36, 0.30), palm=(-0.3, -0.6, 0.7))
            back = spear(sk, back, (0.35, 0.25, 1.0), offset=(0.15, -0.47, 0.14))
        else:  # the javelin's arm knocked in across him, its point jerked up
            hit = left(sk, dict(hit, curlL=(-4,)), offset=(0.32, -0.34, 0.20), palm=(-0.3, -0.8, 0.4))
            hit = spear(sk, hit, (0.45, 0.70, 1.0), offset=(0.06, -0.40, 0.30))
            back = left(sk, dict(back, curlL=(20,)), offset=(0.19, -0.44, 0.18), palm=(-0.8, -0.3, 0.2))
            back = spear(sk, back, (-0.35, 0.25, 1.0), offset=(0.18, -0.46, 0.14))
        return hit, back
    return make


hurt_front = _struck('hurt_front', _front, {'R': (2, np.array([-0.02, 0.0, -0.11]))})
hurt_back = _struck('hurt_back', _back, {'L': (1, np.array([0.02, 0.0, 0.13]))}, bark=11)
hurt_left = _struck('hurt_left', _side(1.0), {'R': (1, np.array([-0.09, 0.0, 0.0]))}, bark=10)
hurt_right = _struck('hurt_right', _side(-1.0), {'L': (1, np.array([0.09, 0.0, 0.0]))}, bark=8)

MAKES = {'idle': idle, 'walk': walk, 'run': run, 'turn': turn, 'hurt_front': hurt_front, 'hurt_back': hurt_back, 'hurt_left': hurt_left, 'hurt_right': hurt_right}


def _all():
    out = dict(MAKES)
    for name in ('pickman_fall', 'pickman_blows', 'pickman_throws'):
        out.update(__import__(name).MAKES)
    return out


def one(name, sk, mod):
    """One of his clips, made (to look at while it is keyed)."""
    return (MAKES.get(name) or _all()[name])(sk, mod)


def clips(sk, mod):
    return [make(sk, mod) for make in _all().values()]
