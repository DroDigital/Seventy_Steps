"""
The gug staggered and the gug dead (docs/creature_models/gug.md). Struck off its guard it rocks back on its heels, the arms thrown wide and
the face knocked open, throws a foot behind it, and comes forward again. Killed, it makes no sound, as the tale's gugs make none: it rears to
its whole height with the mouth wide, the legs give under it, it comes down on its four paws and stays there a moment with the head hanging;
then the arms go, one after the other, and it falls on its face, and the head rolls over on its cheek with the mouth fallen open. Judged by eye.
"""

from __future__ import annotations

import gug_life as life
from gug_blows import eyed, gaping, overlap
from gug_life import GAME, rest
from keykit import Clip


def stagger(sk, mod):
    n = GAME['stagger'] if isinstance(GAME.get('stagger'), int) else 34
    c = Clip('stagger', n, base=mod.base(sk))
    r = rest(c.base)
    c.key(0, **r)
    foot = lambda S, dz, dy=0.0: r['foot' + S] + [0.0, dy, dz]  # noqa: E731
    struck = dict(r, hips=(-0.05, -0.12, -0.20), hips_rot=(-7, -7, 3), spine=(-7, -5, 2), chest=(-9, -8, 4), belly=(-9, 0, 0), face=(-18, 8, 10), hangL=r['hangL'] + [0.50, 0.62, 0.42],
                  hangR=r['hangR'] + [-0.42, 0.78, 0.30], curlL=(6,), curlR=(4,), fanL=(10,), fanR=(10,), scapL=(0, 0, 10), scapR=(0, 0, -10), footR=foot('R', -0.12, 0.16), footR_rot=(12, 0, 0),
                  **gaping(24.0, 5.0), **eyed(1.25, 0.04, 0.09))
    c.key(6, ease='out', **struck)
    back = dict(struck, hips=(-0.04, -0.25, -0.34), hips_rot=(-3, -8, 0), spine=(-3, -5, 0), chest=(-1, -8, 0), belly=(8, 0, 0), face=(2, 4, -9), hangL=r['hangL'] + [0.36, 0.26, -0.12],
                hangR=r['hangR'] + [-0.42, 0.34, -0.20], footR=foot('R', -0.42), footR_rot=(0, 0, 0), **gaping(14.0, -3.0), **eyed(1.10, 0.02, 0.05))
    c.key(11, ease='smooth', **back)
    sway = dict(r, hips=(0.03, -0.24, -0.12), hips_rot=(21, 2, -2), spine=(12, 2, 0), chest=(13, 4, -2), belly=(-5, 0, 0), face=(20, -5, 8), hangL=r['hangL'] + [0.02, 0.05, 0.30], hangR=r['hangR'] + [-0.02, 0.05, 0.36],
                footR=foot('R', -0.42), curlL=(34,), curlR=(34,), **gaping(6.0), **eyed(1.0, 0.0, 0.0, 0.4))
    c.key(19, ease='smooth', **sway)
    c.key(24, ease='smooth', footR=foot('R', -0.24, 0.12), footR_rot=(9, 0, 0))
    c.key(26, ease='smooth', **{k: v for k, v in dict(r, hips=(0.05, -0.13, -0.07), hips_rot=(14, 2, -1), face=(7, -1, -3), hangL=r['hangL'] + [0.03, 0.03, 0.05], hangR=r['hangR'] + [-0.03, 0.03, 0.02]).items() if not k.startswith('footR')})
    c.key(29, ease='smooth', footR=r['footR'], footR_rot=(0, 0, 0))
    c.key(n, ease='smooth', **r)
    overlap(c, {'spine': 1, 'chest': 1, 'belly': 3, 'neck': 2, 'face': 2, 'head': 2, 'hangL': 2, 'hangR': 1, 'curlL': 3, 'curlR': 2, 'fanL': 3, 'fanR': 2})
    c.layer(life.alive(n, 1.3, 1.8, 0.5, face=1.2))
    c.layer(life.trailing(mod, sk, c, 4, 0.5))
    c.layer(life.within(mod, sk))
    c.plant('footL', 0, n)
    c.plant('footR', 12, 19)
    return c


def death(sk, mod):
    n = 80
    c = Clip('death', n, base=mod.base(sk))
    r = rest(c.base)
    c.key(0, **r)
    foot = lambda S, x, y, z: r['foot' + S] + [x * (1 if S == 'L' else -1), y, z]  # noqa: E731
    rear = dict(r, hips=(0.03, -0.04, -0.16), hips_rot=(-9, 5, -3), spine=(-9, 3, -1), chest=(-13, 6, -2), belly=(-9, 0, 0), face=(-26, 7, -11), hangL=r['hangL'] + [0.42, 0.50, 0.30],
                hangR=r['hangR'] + [-0.34, 0.66, 0.18], curlL=(6,), curlR=(4,), fanL=(10,), fanR=(10,), scapL=(0, 0, 12), scapR=(0, 0, -12), **gaping(44.0, 5.0), **eyed(1.45, 0.06, 0.12))
    c.key(9, ease='out', **rear)
    c.key(17, ease='smooth', **dict(rear, hips=(-0.07, -0.06, -0.22), hips_rot=(-10, 2, 3), chest=(-12, 2, 3), belly=(3, 0, 0), face=(-20, -6, 13), hangL=r['hangL'] + [0.30, 0.22, 0.02], hangR=r['hangR'] + [-0.30, 0.30, -0.06],
                                    curlL=(14,), curlR=(12,), **gaping(38.0, -4.0, 5.0), **eyed(1.40, 0.05, 0.10)))
    give = dict(rear, hips=(-0.03, -0.52, 0.10), hips_rot=(15, 1, 1), spine=(5, 0, 0), chest=(-1, 0, 0), belly=(9, 0, 0), face=(4, -3, 6), hangL=r['hangL'] + [0.24, 0.62, 0.20], hangR=r['hangR'] + [-0.24, 0.62, 0.10],
                kneeL=(0.75, 0.0, 1.0), kneeR=(-0.75, 0.0, 1.0), footL_rot=(14, 0, 0), footR_rot=(18, 0, 0), toesL=(-14, 0, 0), toesR=(-18, 0, 0), footL=foot('L', 0, 0.05, -0.03), footR=foot('R', 0, 0.06, -0.04),
                standL=(1.34, 2.72, 0.0), standR=(-1.30, 2.56, 0.0), **gaping(30.0, 3.0), **eyed(1.25, 0.04, 0.07))
    c.key(26, ease='in', **give)
    paws = dict(give, hips=(0.0, -0.88, 0.62), hips_rot=(46, 0, 0), spine=(13, 0, 0), chest=(4, 0, 0), belly=(14, 0, 0), face=(22, 0, 0), standL=(1.34, 2.72, 1.0), standR=(-1.30, 2.56, 1.0), kneeL=(0.95, -0.35, 0.8),
                kneeR=(-0.95, -0.35, 0.8), footL=foot('L', 0.05, 0.36, -0.16), footR=foot('R', 0.05, 0.32, -0.18), footL_rot=(62, 0, 0), footR_rot=(64, 0, 0), toesL=(-48, 0, 0), toesR=(-50, 0, 0),
                scapL=(0, 0, 10), scapR=(0, 0, -10), **gaping(22.0, -4.0), **eyed(1.10, 0.02, 0.02))
    c.key(35, ease='in', **paws)
    hang = dict(paws, hips=(0.03, -0.93, 0.64), hips_rot=(50, 1, 0), spine=(14, 0, 0), chest=(8, 2, 1), belly=(-5, 0, 0), face=(66, 5, -9), **gaping(14.0, -5.0), **eyed(1.0, 0.0, -0.01, 0.4))
    c.key(34, ease='smooth', hungL=(1.0,), hungR=(1.0,))
    hang.update(hungL=(0.0,), hungR=(0.0,), handL=(1.50, 0.80, 2.72), handR=(-1.45, 0.78, 2.56), elbowL=(0.8, 0.6, -0.4), elbowR=(-0.8, 0.6, -0.4), setL=(1.0,), setR=(1.0,))
    c.key(41, ease='smooth', **hang)
    c.key(47, ease='smooth', **dict(hang, hips=(-0.02, -0.92, 0.66), hips_rot=(49, -2, -1), chest=(4, -3, -2), face=(52, -6, 10), **gaping(20.0, -4.0, 3.0), **eyed(1.05, 0.01, 0.03)))
    c.key(48, ease='linear', standL=(1.34, 2.72, 1.0), standR=(-1.30, 2.56, 1.0))
    flat = {'L': ((-0.42, -0.12, 0.90), (-0.05, -1.0, -0.12)), 'R': ((0.34, -0.12, 0.93), (0.05, -1.0, -0.12))}
    for S, x, z, f in (('R', -1.42, 2.62, 52), ('L', 1.48, 2.80, 54)):  # the right pair goes first: laid over off its knuckles, and out
        c.key(f - 3, ease='smooth', **{'fing' + S: r['fing' + S], 'down' + S: r['down' + S], 'curl' + S: (80.0,)})
        c.key(f - 2, ease='smooth', **{'hand' + S: (x, 1.04, z + 0.04), 'set' + S: (0.35,)})  # (up off them as it goes over)
        c.key(f, ease='in', **{'stand' + S: (x / 1.07, z, 0.0), 'hand' + S: (x, 0.72, z), 'fing' + S: flat[S][0], 'down' + S: flat[S][1], 'curl' + S: (70.0,), 'palm' + S: (0.0, -1.0, 0.0), 'clasp' + S: (-1.0,), 'set' + S: (1.0,)})
    gone = dict(hang, hips=(0.0, -0.96, 0.78), hips_rot=(66, -3, -3), spine=(12, -1, -1), chest=(8, -3, -4), face=(76, 4, 4), kneeL=(1.0, -0.2, 0.45), kneeR=(-1.0, -0.2, 0.45), hungL=(0.0,), hungR=(0.0,), handL=(2.12, 0.74, 3.50),
                handR=(-2.12, 0.68, 3.02), elbowL=(1.0, 0.0, -0.35), elbowR=(-1.0, -0.1, -0.35), fingL=(-0.42, -0.12, 0.90), fingR=(0.34, -0.12, 0.93), downL=(-0.05, -1.0, -0.12), downR=(0.05, -1.0, -0.12), palmL=(0.0, -1.0, 0.0), palmR=(0.0, -1.0, 0.0),
                claspL=(-1.0,), claspR=(-1.0,),
                curlL=(46,), curlR=(40,), **gaping(18.0, -3.0), **eyed(1.0, 0.0, 0.0))
    for k in ('standL', 'standR'):
        gone.pop(k)
    c.key(57, ease='in', **gone)
    c.key(60, ease='linear', footL=foot('L', 0.10, 0.56, -0.38), footR=foot('R', 0.09, 0.48, -0.42), footL_rot=(94, 0, 0), footR_rot=(97, 0, 0), toesL=(-36, 0, 0), toesR=(-36, 0, 0))  # (up over their toes as they slide out)
    c.key(61, ease='linear', footL=foot('L', 0.12, 0.40, -0.49), footR=foot('R', 0.11, 0.32, -0.54), footL_rot=(118, 0, 0), footR_rot=(123, 0, 0), toesL=(-27, 0, 0), toesR=(-26, 0, 0))
    floor = dict(gone, hips=(0.02, -0.83, 0.92), hips_rot=(87, -2, -2), spine=(5, 0, 0), chest=(2, 0, 0), belly=(9, 0, 0), neck=(20, 0, 0), face=(94, 0, 4), handL=(2.36, 0.64, 4.02), handR=(-2.30, 0.61, 3.36), elbowL=(0.9, -0.36, -0.25),
                 elbowR=(-0.9, -0.33, -0.25), curlL=(30,), curlR=(26,),
                 footL=foot('L', 0.14, 0.12, -0.60), footR=foot('R', 0.12, 0.10, -0.66), footL_rot=(140, 0, 0), footR_rot=(146, 0, 0), toesL=(-20, 0, 0), toesR=(-18, 0, 0), **gaping(30.0, 4.0), **eyed(1.0, 0.0, 0.03))
    c.key(62, ease='in', **floor)
    still = dict(floor, hips=(0.02, -0.86, 0.95), belly=(-4, 0, 0), face=(94, 0, 8), head=(0, 46, 0), curlL=(40,), curlR=(36,), **gaping(24.0, 2.0), **eyed(0.95, 0.0, 0.0))
    c.key(70, ease='smooth', **still)
    c.key(76, ease='smooth', **dict(still, hips=(0.02, -0.865, 0.95), belly=(0, 0, 0), face=(94, 0, 9), head=(0, 52, 0), curlL=(33,), curlR=(30,), **gaping(27.0, 3.0), **eyed(0.92, 0.0, -0.01)))
    c.key(n, ease='hold', **dict(still, hips=(0.02, -0.865, 0.95), belly=(0, 0, 0), face=(94, 0, 9), head=(0, 52, 0), curlL=(33,), curlR=(30,), **gaping(27.0, 3.0), **eyed(0.92, 0.0, -0.01)))
    overlap(c, {'spine': 1, 'chest': 2, 'belly': 3, 'face': 2, 'jawL': 3, 'jawR': 2, 'curlL': 2, 'curlR': 3, 'eyeL': 2, 'eyeR': 4})

    def ebbing(f, ch):
        """What moves in it goes out of it."""
        e = life.smooth(f / 8.0) * life.smooth((74.0 - f) / 40.0)
        u = 1.6 * f / 300.0
        life.speech(ch, u, 0.8 * e, 1.2)
        life.paws(ch, u, 1.2 * e, 1.2)
        life.breath(ch, u, 6, 1.2 * e, 1.2)
    c.layer(ebbing)
    c.layer(life.trailing(mod, sk, c, 5, 0.5))
    c.layer(life.standing(mod, sk))
    c.layer(life.within(mod, sk))
    return c


def made():
    return (stagger, death)
