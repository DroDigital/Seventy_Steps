"""
Pickman struck off his balance, and his death (docs/creature_models/pickman.md: "he dies trying to sit"). Staggered, his knees give; he saves himself with
the javelin stuck upright on one side and his left hand on the ground on the other, hangs there, shakes his head, and gets up by the shaft. Dying, he
turns to look for his gravestone, lets himself down by the javelin to sit on it, and there is nothing there: he sits down on the ground, looks up once,
and goes over on his side. Invented to fit.
"""

from __future__ import annotations

import numpy as np

import pickman_hold as hold
from keykit import Clip

from pickman_pose import BODY, FLAT, GAME, but, ears, left, rest, rolled, spear, step_to, yaw_of


def propped(sk, keys, x, z, lean=(0.10, 1.0, -0.06), up=0.0, was=None):
    """The javelin stood on its butt at (x, z) on the ground, his right hand on it (`up`: so much higher than its middle; `was`: a key whose wrist to
    stay near)."""
    d = np.asarray(lean, float) / np.linalg.norm(lean)
    butt = np.array([x, 0.012, z])
    out = dict(keys, slide=(-up,), handR=butt + d * (0.855 + up))
    return dict(hold.drive(sk, out, 'spearButt', butt, d, was, near=0.06))


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    r = rest(mod, sk)
    c = Clip('stagger', f, base=r)
    c.key(0, **but(r, *BODY))
    knees = dict(kneeL=(0.45, 0.35, 1.0), kneeR=(-0.45, 0.35, 1.0))
    give = dict(r, hips=(0.03, -0.290, -0.06), hips_rot=(20, 5, 6), belly=(8, 2, 0), spine=(10, 3, 3), chest=(8, 5, 4), neck=(0, 0, 4), head=(-4, 4, 10), jaw=(18, 0, 0), curlL=(4,), thumbL=(0,),
                elbowL=(0.9, 0.2, -0.4), elbowR=(-0.9, -0.5, -0.1), **knees, **FLAT)
    stood = propped(sk, dict(r, hips=(-0.02, -0.090, 0.01), hips_rot=(8, -4, 0), chest=(4, -4, 0), curlL=(14,), elbowR=(-0.9, -0.5, -0.1), **knees), -0.60, 0.74, (0.06, 1.0, -0.20), 0.12)
    give = propped(sk, give, -0.60, 0.74, (0.20, 1.0, -0.20), -0.10, stood)
    give = dict(hold.lifted(sk, left(sk, give, at=(0.36, 0.17, 0.50), palm=(-0.1, -1.0, -0.3)), 'L', 0.0))
    c.key(6, ease='out', **but(give, *BODY))
    hang = dict(give, hips=(0.01, -0.320, -0.07), hips_rot=(22, 2, 3), neck=(12, 0, 0), head=(12, 0, -6), jaw=(8, 0, 0))
    hang = dict(hold.lifted(sk, propped(sk, hang, -0.60, 0.74, (0.10, 1.0, -0.26), -0.10, give), 'L', 0.0))
    c.key(11, ease='smooth', **but(hang, *BODY))
    for k, fr in enumerate((14, 17, 20)):  # he shakes his head
        side = 1.0 if k % 2 == 0 else -1.0
        c.key(fr, ease='smooth', neck=(8, 7 * side, 0), head=(6, 11 * side, 15 * side), jaw=(2, 0, 0), **ears(back=20, turn=(12 * side, -12 * side), out=8))
    up = left(sk, stood, offset=(0.13, -0.44, 0.22), palm=(-0.8, -0.4, 0.1))
    c.key(24, ease='smooth', **but(up, *BODY, 'neck', 'head', 'jaw', 'ear'))
    c.key(29, ease='smooth', slide=(0.0,))
    c.key(26, ease='smooth', neck=(-2, 0, 0), head=(-4, 0, 0), jaw=(-4, 0, 0))
    c.key(f, ease='smooth', **but(r, *BODY))
    y = yaw_of(r, 'L')
    there = r['footL'] + [0.07, 0.0, 0.08]
    step_to(c, 'L', 1, 7, r['footL'], there, 0.05, (y, y + 8))
    step_to(c, 'L', f - 9, f - 1, there, r['footL'], 0.05, (y + 8, y))
    c.key(0, **rolled('R', r['footR'], yaw_of(r, 'R')))
    c.plant('footR', 0, f)
    c.plant('footL', 8, f - 10)
    return c


def grounded(sk, keys):
    """His left hand flat on the ground where `keys` put it."""
    return dict(hold.lifted(sk, keys, 'L', 0.0))


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    r = rest(mod, sk)
    c = Clip('death', f, base=r)
    c.key(0, **but(r, *BODY))
    hit = dict(r, slump=(0.7,), hips=(0.0, -0.02, -0.06), hips_rot=(-8, 4, 0), belly=(-4, 0, 0), spine=(-5, 0, 0), chest=(6, 4, 0), neck=(6, 0, 0), head=(-6, -6, 8), jaw=(28, 0, 0), curlL=(-6,), **FLAT)
    c.key(5, ease='out', **but(left(sk, spear(sk, hit, (0.15, 0.6, 1.0), offset=(0.16, -0.36, 0.30)), offset=(0.18, -0.28, 0.34), palm=(-0.6, -0.6, 0.4)), *BODY))
    look = dict(r, hips=(0.02, -0.085, -0.03), hips_rot=(6, 12, 0), belly=(2, 6, 0), spine=(2, 9, 0), chest=(2, 12, 0), neck=(6, 24, 0), head=(14, 32, 0), jaw=(4, 0, 0), curlL=(6,), elbowR=(-0.9, -0.4, -0.2),
                **ears(back=14, out=10))
    look = left(sk, propped(sk, look, -0.52, 0.46, (0.10, 1.0, -0.10), 0.10), offset=(0.24, -0.46, -0.10), palm=(-0.3, -0.9, 0.3))
    c.key(18, ease='smooth', **but(look, *BODY))  # looking behind him for the stone
    knees = dict(kneeL=(0.45, 0.8, 0.8), kneeR=(-0.45, 0.8, 0.8))
    lower = dict(r, hips=(0.03, -0.36, -0.20), hips_rot=(6, 6, 0), belly=(4, 3, 0), spine=(6, 4, 0), chest=(6, 5, 0), neck=(4, 10, 0), head=(6, 14, 4), jaw=(4, 0, 0), curlL=(0,), elbowL=(0.9, 0.3, -0.7),
                 elbowR=(-0.9, -0.4, -0.2), metaL=(62,), metaR=(62,), **knees, **ears(back=16, out=12))
    lower = left(sk, propped(sk, lower, -0.52, 0.46, (0.12, 1.0, -0.26), 0.06), at=(0.40, 0.42, -0.34), palm=(-0.1, -1.0, 0.1))
    c.key(32, ease='smooth', **but(lower, *BODY))  # his hand feels for the seat of it
    sat = dict(lower, hips=(0.05, -0.645, -0.31), hips_rot=(-12, 4, 0), belly=(8, 2, 0), spine=(12, 2, -3), chest=(12, 2, -4), neck=(10, 4, 0), head=(8, 4, -4), jaw=(20, 0, 0), metaL=(40,), metaR=(44,))
    sat = spear(sk, dict(sat, slide=(0.0,)), (0.45, 0.45, 0.75), at=(-0.34, 0.62, 0.22))
    sat = dict(hold.lifted(sk, left(sk, sat, at=(0.42, 0.17, -0.24), palm=(0.0, -1.0, 0.2)), 'L', 0.0))
    c.key(41, ease='in', **but(sat, *BODY))  # and it is not there
    c.key(46, ease='out', **but(grounded(sk, dict(sat, hips=(0.05, -0.632, -0.31), chest=(8, 2, -4), neck=(2, 4, 0), head=(-4, 4, -4), jaw=(8, 0, 0))), *BODY))
    up = dict(sat, neck=(-10, 2, 0), head=(-20, 0, -6), jaw=(6, 0, 0), chest=(6, 2, -5), **ears(back=4, out=8))
    c.key(54, ease='smooth', **but(grounded(sk, up), *BODY))
    tip = dict(sat, hips=(0.07, -0.650, -0.30), hips_rot=(-4, 4, -36), belly=(8, 0, -7), spine=(8, 0, -9), chest=(8, 0, -9), neck=(10, 0, 4), head=(8, 4, 8), jaw=(4, 0, 0), curlL=(10,), elbowL=(0.6, 0.6, -0.6),
               kneeL=(1.0, 0.35, 0.5), kneeR=(0.5, 0.9, 0.7), **ears(back=12, out=14))
    tip = spear(sk, tip, (0.60, 0.10, 0.80), at=(-0.06, 0.46, 0.36))
    c.key(64, ease='in', **but(grounded(sk, left(sk, tip, at=(0.70, 0.14, 0.06), palm=(-0.1, -1.0, 0.2))), *BODY))  # his arm gives under him
    down = dict(tip, hips=(0.10, -0.655, -0.26), hips_rot=(0, 6, -68), belly=(6, 0, -3), spine=(6, 0, 0), chest=(6, 0, 4), neck=(4, 0, 12), head=(4, 4, 18), jaw=(12, 0, 0), curlL=(22,), elbowL=(0.7, -0.1, 0.8),
                kneeL=(0.9, 0.05, 0.6), kneeR=(0.8, 0.45, 0.6))
    down = dict(hold.drive(sk, dict(down, handR=(0.36, 0.10, 0.52)), 'spearTip', (0.98, 0.03, 1.34), (0.60, -0.03, 0.80), near=0.10))
    down = left(sk, down, at=(0.92, 0.075, 0.30), palm=(-0.4, 0.8, 0.5))
    c.key(72, ease='in', **but(down, *BODY))
    c.key(76, ease='out', **but(dict(down, hips=(0.10, -0.645, -0.26), neck=(4, 0, 15), head=(2, 4, 22), jaw=(6, 0, 0)), *BODY))  # his head strikes and lifts a little
    c.key(f, ease='smooth', **but(dict(down, chest=(8, 0, 4), neck=(6, 0, 12), head=(6, 4, 17), jaw=(14, 0, 0), curlL=(30,)), *BODY))
    # his feet: one step back toward it, then they slide out before him as he sits down, and go over with his knees
    for s, m in (('L', 1.0), ('R', -1.0)):
        y = yaw_of(r, s)
        back = np.array([0.215 * m, 0.088, -0.13 + 0.02 * m])
        a = 8 if s == 'L' else 15
        step_to(c, s, a, a + 9, r['foot' + s], back, 0.06, (y, 14 * m))
        c.key(32, ease='smooth', **rolled(s, back, 14 * m))
        c.key(41, ease='in', **{'foot' + s: (0.205 * m + 0.03, 0.105, 0.225 + 0.03 * m), f'foot{s}_rot': (-16, 14 * m, 0), f'toe{s}_bend': (8,)})
        c.key(56, ease='smooth', **{'foot' + s: (0.205 * m + 0.03, 0.092, 0.24 + 0.03 * m), f'foot{s}_rot': (-4, 14 * m, 0), f'toe{s}_bend': (0,)})
        c.key(72, ease='in', **{'foot' + s: ((0.14, 0.135, 0.30) if s == 'L' else (0.02, 0.21, 0.17)), f'foot{s}_rot': ((20, 20, -62) if s == 'L' else (28, 16, -52)), f'toe{s}_bend': (-14,)})
        c.plant('foot' + s, 0, a)
        c.plant('foot' + s, a + 10, 32)
    return c


MAKES = {'stagger': stagger, 'death': death}
