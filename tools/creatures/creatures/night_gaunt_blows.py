"""
The night-gaunt's blows (src/data/foeMovesLesser.ts; docs/creature_models/night_gaunt.md, "Proposed §10 attacks"), each keyed to the
game's frames for it (build/game.json) so that what strikes is inside the hit sphere on every active frame (check.py), the sphere
reckoned in its own frame as the game draws it, `HOVER` up. "All they ever did was clutch and fly and tickle": its right paw rakes
across a man's face, the fingers trailing (`gaunt_tickle`); the barbed tail swings a wide half-circle as the whole body whirls round
behind it (`gaunt_lash`); both paws open and close on him (`gaunt_clutch`) and, if they held, knead (`gaunt_knead`); it climbs and
stoops horns first, the wings folding back (`gaunt_swoop`); it climbs with a stone in its left paw and lets it fall (`gaunt_drop`,
the tale's dropped prisoner); and it turns the blank where a face ought to be on him and holds it there (`gaunt_blank`). Its wings
never stop, and never sound; the tail never stops lashing. Every pose and timing invented, fitting: the sheet.
"""

from __future__ import annotations

import json
import os
from math import cos, pi, radians, sin, tau

import numpy as np

from keykit import Clip
from rig import between, euler, qinv, qmul, qrot

import night_gaunt_kit as kit
from night_gaunt_kit import beat, wings

GAME = json.load(open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'build', 'game.json')))['night_gaunt']


def centre(mod, hit, f):
    """Where the game's hit sphere is on frame f, in the model's frame (the body drawn `HOVER` up): round its arc through the window."""
    (w0, w1), (a0, a1) = hit['window'], hit['arc']
    a = radians(a0 + (a1 - a0) * min(1.0, max(0.0, (f - w0) / max(1, w1 - w0))))
    return np.array([-sin(a) * hit['reach'], hit['height'] - mod.HOVER, cos(a) * hit['reach']])


def alive(n, wings_=1.0, tail=1.0, paws=1.0, beats=None, ins=8, outs=10, seed=0.0, quiet=()):
    """A blow's layer of what never stops, eased in from its first frame and out to its last (each begins and ends in the carried
    pose): the silent wing-beat (`wings_` deep), the tail's lash (`tail`), the paws flexing (`paws`); `quiet` [(from, to, share)] stills
    them a while (the stare)."""
    beats = beats or max(1, round(n / 34))

    def env(f):
        k = (min(1.0, f / ins) if ins else 1.0) * (min(1.0, (n - f) / outs) if outs else 1.0)
        k = k * k * (3 - 2 * k)
        for a, b, share in quiet:
            if a - 6 <= f <= b + 6:
                t = min(1.0, (f - (a - 6)) / 6.0, ((b + 6) - f) / 6.0)
                k *= 1.0 - share * t * t * (3 - 2 * t)
        return k

    def life(f, ch):
        u, k = f / n, env(f)
        w, lift = beat(u, beats)
        for name, v in w.items():
            ch.add(name, np.asarray(v) * k * wings_)
        ch.add('hips', (0.0, lift * k * wings_, 0.0))
        for name, v in kit.lash(u, 2 * max(1, beats // 2), seed=seed).items():
            ch.add(name, np.asarray(v) * k * tail)
        for name, v in kit.knead(u, 3, seed=seed).items():
            ch.add(name, np.asarray(v) * k * paws)
    return life


def _swing(sk, hips_rot, chain, direction):
    """Each bone of `chain` (from the hips down) turned the least that lays it along `direction` (the model's frame, the root unturned),
    the hips turned `hips_rot`: their channels."""
    q = euler(*hips_rot)
    out = {}
    d = np.asarray(direction, float) / np.linalg.norm(direction)
    for name in chain:
        i = sk.index(name)
        kids = sk.children(i)
        rest = (sk.tail.get(name, sk.head[kids[0]] if kids else sk.head[i]) - sk.head[i])
        world = qmul(between(qrot(q, rest), d), q)
        out[name] = tuple(kit_yxz(qmul(qinv(q), world)))
        q = world
    return out


def kit_yxz(q):
    import night_gaunt
    return night_gaunt.yxz(q)


def tickle(sk, mod):
    """The right paw drawn back out to its right and low, the fingers spread and hooked; it sinks and sweeps across in front from its
    right to its left, the fingers trailing after the paw; the arm carried on round past the left, and up, and back to the hover."""
    m = GAME['moves']['gaunt_tickle']
    n, hit = m['frames'], m['hit']
    b = mod.base(sk)
    rest = kit.rest_of(b)
    c = Clip('gaunt_tickle', n, base=b)
    c.key(0, **rest)
    low = dict(rest, hips=(0.04, -0.42, 0.12), hips_rot=(18.0, -18.0, 8.0), chest=(6.0, -12.0, 4.0), neck=(-6.0, 8.0, 0.0), head=(-8.0, 14.0, 0.0),
               clavR=(0.0, 10.0, -6.0), curlR=(-10.0,), handR_rot=(0.0, 30.0, 0.0), curlL=(30.0,), handL=b['handL'] + [-0.04, 0.12, 0.06])
    wind = kit.place(mod, sk, low, 'R', 'tipsR', centre(mod, hit, hit['window'][0] - 6) + [-0.25, 0.12, -0.35])
    c.key(8, ease='smooth', **{k: v for k, v in wind.items() if k in rest})
    c.key(16, ease='smooth', **{k: v for k, v in wind.items() if k in rest})
    w0, w1 = hit['window']
    for f in range(w0 - 2, w1 + 1):
        t = (f - w0) / (w1 - w0)
        pose = dict(low, hips=(0.04 + 0.1 * t, -0.46, 0.14), hips_rot=(20.0, -16.0 + 34.0 * max(0.0, t), 8.0 - 14.0 * max(0.0, t)),
                    chest=(6.0, -12.0 + 22.0 * max(0.0, t), 4.0 - 8.0 * max(0.0, t)), curlR=(-10.0 + 30.0 * max(0.0, t),),
                    handR_rot=(10.0, 30.0 - 60.0 * max(0.0, t), 0.0))
        aim = centre(mod, hit, f)
        got = kit.place(mod, sk, {k: v for k, v in pose.items() if k in rest} | {'handR': wind['handR']}, 'R', 'tipsR', aim)
        for _ in range(3):  # what the arm cannot reach the body leans down and out after
            miss = aim - kit.point(mod, sk, got, 'tipsR')
            if np.linalg.norm(miss) < 0.25:
                break
            got['hips'] = np.asarray(got['hips'], float) + miss * 0.6
            got = kit.place(mod, sk, got, 'R', 'tipsR', aim)
        c.key(f, ease='linear', **{k: v for k, v in got.items() if k in rest})
    after = dict(low, hips=(0.1, -0.3, 0.1), hips_rot=(10.0, 22.0, -8.0), chest=(2.0, 14.0, -6.0), head=(-4.0, -6.0, 0.0), curlR=(40.0,),
                 handR=b['handR'] + [0.32, 0.22, 0.2], handR_rot=(20.0, -40.0, 0.0))
    c.key(36, ease='out', **{k: v for k, v in after.items() if k in rest})
    c.key(n, ease='smooth', **rest)
    c.layer(alive(n, wings_=1.0, tail=1.0, paws=0.4, seed=0.5))
    clear = wings(right=(18.0, 10.0, 0.0, -6.0, 0.0))  # (the right wing raised and back off the arm drawn back under it, its web open)

    def lift(f, ch):
        k = min(1.0, max(0.0, (f - 2) / 8.0), max(0.0, (40 - f) / 10.0))
        k = k * k * (3 - 2 * k)
        for name, v in clear.items():
            if name.endswith('R1') or name.endswith('R2') or name.startswith('webR'):
                ch.add(name, np.asarray(v) * k)
    c.layer(lift)
    c.mark(hit0=w0, hit1=w1)
    return c


def lash(sk, mod):
    """It whirls: turning first a little the other way, it swings round to its left, the barbed tail thrown out straight behind it and
    the whole body carried round after it, so that the barb sweeps a half-circle about it, from its right round through the front to
    its left; then it comes on round, the tail curling in, and back to face where it began."""
    m = GAME['moves']['gaunt_lash']
    n, hit = m['frames'], m['hit']
    w0, w1 = hit['window']
    b = mod.base(sk)
    rest = kit.rest_of(b, *[f'tail{k}' for k in range(1, 7)])
    for k in range(1, 7):
        rest[f'tail{k}'] = np.zeros(3)
    c = Clip('gaunt_lash', n, base=b)
    c.key(0, **rest)
    tail = [f'tail{k}' for k in range(1, 7)]
    out = _swing(sk, (0.0, 0.0, 0.0), tail, (0.0, -sin(radians(LASH['droop'])), -cos(radians(LASH['droop']))))
    coil = {name: (6.0, 14.0 + 3.0 * k, 0.0) for k, name in enumerate(tail)}  # the tail drawn round to its left, ready
    wide = wings(flap=16.0, sweep=-8.0, bend=6.0, fold=4.0)  # held out open, for its balance as it whirls
    thrown = dict(rest, hips=(0.0, LASH['drop'], -LASH['out']), hips_rot=(10.0, 0.0, 0.0), chest=(6.0, 0.0, 0.0), neck=(-8.0, 0.0, 0.0),
                  head=(-6.0, 0.0, 0.0), **out, **wide)
    c.key(12, ease='smooth', **dict(rest, root_rot=(0.0, -14.0, 0.0), hips=(0.0, -0.12, -0.1), hips_rot=(-4.0, -8.0, 6.0), **coil,
                                    **wings(flap=20.0, sweep=-6.0, fold=-8.0)))
    c.key(26, **dict(thrown, root_rot=(0.0, 24.0, 0.0), hips=(0.0, LASH['drop'] * 0.7, -LASH['out'] * 0.6)))
    for f in range(w0, w1 + 1):  # the barb on the sphere: the body turned so the tail points round the arc
        a = hit['arc'][0] + (hit['arc'][1] - hit['arc'][0]) * (f - w0) / (w1 - w0)
        c.key(f, ease='linear', **dict(thrown, root_rot=(0.0, 180.0 - a, 0.0)))
    curl = {name: (-6.0, -10.0 - 4.0 * k, 0.0) for k, name in enumerate(tail)}
    c.key(52, ease='out', **dict(rest, root_rot=(0.0, 330.0, 0.0), hips=(0.0, -0.3, -0.25), hips_rot=(4.0, 6.0, -6.0), **curl,
                                 **wings(flap=16.0, sweep=4.0, fold=6.0)))
    c.key(64, ease='smooth', **dict(rest, root_rot=(0.0, 356.0, 0.0), hips=(0.0, -0.06, -0.04), **{k: tuple(0.3 * x for x in v) for k, v in curl.items()}))
    c.key(n, ease='smooth', **dict(rest, root_rot=(0.0, 360.0, 0.0)))
    c.layer(alive(n, wings_=0.7, tail=0.0, paws=1.0, seed=1.1))
    c.mark(hit0=w0, hit1=w1)
    return c


LASH = {'droop': 18.0, 'drop': -0.55, 'out': 0.75}  # the tail thrown out this far below level (degrees); the body dropped and carried out after it (metres)


def _clutch_pose(mod, sk, b, rest, f, hit, close, spread):
    """Both paws on the sphere at frame f, `close` how far the fingers have shut, `spread` how far apart the paws are held."""
    pose = dict(rest, hips=(0.0, -0.4, 0.16), hips_rot=(22.0, 0.0, 0.0), chest=(8.0, 0.0, 0.0), neck=(-10.0, 0.0, 0.0), head=(-12.0, 0.0, 0.0),
                curlL=(close,), curlR=(close,), handL_rot=(30.0, -20.0, 0.0), handR_rot=(30.0, 20.0, 0.0))
    at = centre(mod, hit, f)
    for s, m in (('L', 1.0), ('R', -1.0)):
        pose = kit.place(mod, sk, pose, s, 'tips' + s, at + [m * spread, 0.12, -0.12])
    return {k: v for k, v in pose.items() if k in rest}


def clutch(sk, mod):
    """It rises a little and opens both arms wide, the fingers spread; then drops on its prey and both paws close on him from either
    side, the fingers shutting; and holds him there (the knead goes on from this)."""
    m = GAME['moves']['gaunt_clutch']
    n, hit = m['frames'], m['hit']
    w0, w1 = hit['window']
    b = mod.base(sk)
    rest = kit.rest_of(b)
    c = Clip('gaunt_clutch', n, base=b)
    c.key(0, **rest)
    wide = dict(rest, hips=(0.0, 0.12, -0.06), hips_rot=(-6.0, 0.0, 0.0), chest=(-6.0, 0.0, 0.0), head=(-4.0, 0.0, 0.0), curlL=(-25.0,), curlR=(-25.0,),
                handL=b['handL'] + [0.38, 0.32, 0.12], handR=b['handR'] + [-0.38, 0.32, 0.12], handL_rot=(0.0, -20.0, 40.0), handR_rot=(0.0, 20.0, -40.0),
                **wings(flap=24.0, sweep=-4.0, fold=-10.0))
    c.key(14, ease='smooth', **wide)
    c.key(24, ease='smooth', **dict(wide, hips=(0.0, 0.16, -0.08)))
    for f in range(w0 - 2, w1 + 1):
        t = max(0.0, (f - w0) / (w1 - w0))
        c.key(f, ease='linear', **_clutch_pose(mod, sk, b, rest, f, hit, -10.0 + 70.0 * t, 0.2 - 0.12 * t))
    hold = _clutch_pose(mod, sk, b, rest, w1, hit, 60.0, 0.08)
    c.key(n, ease='smooth', **dict(hold, hips=np.asarray(hold['hips']) + [0.0, 0.04, 0.0]))
    c.layer(alive(n, wings_=1.0, tail=1.0, paws=0.0, beats=2, outs=0, seed=2.3))  # (still beating as it holds: the knead goes on from here)
    c.mark(hit0=w0, hit1=w1)
    return c


def knead(sk, mod):
    """Holding him, the paws knead: each closes and opens in turn, the body pumping over him, the wings beating to hold it there; then
    it lets go and rises back to its hover."""
    m = GAME['moves']['gaunt_knead']
    n, hit = m['frames'], m['hit']
    w0, w1 = hit['window']
    b = mod.base(sk)
    rest = kit.rest_of(b)
    clutched = GAME['moves']['gaunt_clutch']['hit']
    hold = _clutch_pose(mod, sk, b, rest, clutched['window'][1], clutched, 60.0, 0.08)
    c = Clip('gaunt_knead', n, base=b)
    c.key(0, **dict(hold, hips=np.asarray(hold['hips']) + [0.0, 0.04, 0.0]))
    for f in range(w0, w1 + 1, 2):
        pose = _clutch_pose(mod, sk, b, rest, f, hit, 40.0, 0.06)
        c.key(f, **pose)
    c.key(w1 + 8, ease='out', **dict(rest, hips=(0.0, 0.08, -0.06), curlL=(-10.0,), curlR=(-10.0,), **wings(flap=20.0, fold=-6.0)))
    c.key(n, ease='smooth', **rest)

    def pump(f, ch):  # the kneading: each paw closes and opens in turn, the body pumping with them
        if f >= w1 + 8:
            return
        k = min(1.0, f / 4.0) * min(1.0, (w1 + 8 - f) / 6.0)
        a = tau * f / 10.0
        ch.add('curlL', (24.0 * k * sin(a),))
        ch.add('curlR', (24.0 * k * sin(a + pi),))
        ch.add('hips', (0.0, 0.02 * k * sin(2 * a), 0.0))
        ch.add('chest', (3.0 * k * sin(2 * a + 0.6), 0.0, 2.0 * k * sin(a)))
    c.layer(pump)

    c.layer(alive(n, wings_=1.0, tail=1.0, paws=0.0, beats=2, ins=0, seed=2.3))  # (taken up beating, as the clutch left it)
    c.mark(hit0=w0, hit1=w1)
    return c


def swoop(sk, mod):
    """It climbs on great slow beats, the wings raised high; then folds them back and stoops horns first, the body laid out along its
    dive and the legs trailing, through the man; and opens them wide to brake, pulls up and beats back to its hover."""
    m = GAME['moves']['gaunt_swoop']
    n, hit = m['frames'], m['hit']
    w0, w1 = hit['window']
    b = mod.base(sk)
    rest = kit.rest_of(b)
    c = Clip('gaunt_swoop', n, base=b)
    c.key(0, **rest)
    trail = {'footL': b['footL'] + [0.0, 0.06, -0.12], 'footR': b['footR'] + [0.0, 0.06, -0.16], 'footL_rot': (60.0, 0.0, 0.0), 'footR_rot': (60.0, 0.0, 0.0)}
    c.key(10, ease='smooth', **dict(rest, hips=(0.0, 0.2, -0.06), hips_rot=(-8.0, 0.0, 0.0), neck=(-6.0, 0.0, 0.0), head=(-10.0, 0.0, 0.0),
                                    **wings(flap=-24.0, sweep=-8.0, fold=-12.0)))
    c.key(20, ease='smooth', **dict(rest, hips=(0.0, 0.34, -0.1), hips_rot=(-4.0, 0.0, 0.0), head=(-6.0, 0.0, 0.0), **wings(flap=34.0, sweep=4.0, bend=6.0)))
    folded = wings(flap=12.0, sweep=22.0, bend=22.0, fold=26.0, cup=6.0)
    dive = dict(rest, hips=(0.0, -0.62, 0.08), hips_rot=(68.0, 0.0, 0.0), spine=(4.0, 0.0, 0.0), chest=(4.0, 0.0, 0.0), neck=(-6.0, 0.0, 0.0),
                head=(-4.0, 0.0, 0.0), handL=b['handL'] + [0.04, 0.1, -0.12], handR=b['handR'] + [-0.04, 0.1, -0.12], curlL=(40.0,), curlR=(40.0,),
                **trail, **folded)
    c.key(w0 - 4, ease='in', **dict(dive, hips=(0.0, -0.2, 0.0), hips_rot=(46.0, 0.0, 0.0)))
    c.key(w0, ease='out', **dive)
    c.key(w1, **dict(dive, hips=(0.0, -0.66, 0.1), hips_rot=(64.0, 0.0, 0.0)))
    brake = dict(rest, hips=(0.0, -0.3, -0.06), hips_rot=(-14.0, 0.0, 0.0), chest=(-6.0, 0.0, 0.0), head=(-8.0, 0.0, 0.0), curlL=(-10.0,), curlR=(-10.0,),
                 **wings(flap=30.0, sweep=-14.0, fold=-16.0, cup=-12.0))
    c.key(w1 + 10, ease='out', **brake)
    c.key(64, ease='smooth', **dict(rest, hips=(0.0, -0.08, 0.0), **wings(flap=-20.0, fold=-6.0)))
    c.key(n, ease='smooth', **rest)
    c.layer(alive(n, wings_=1.0, tail=1.0, paws=0.5, seed=3.1, quiet=((w0 - 6, w1 + 2, 0.85),)))
    c.mark(hit0=w0, hit1=w1)
    return c


def drop(sk, mod):
    """A fieldstone held close in its left paw, it climbs on hard beats, the paw carried out before it and low over the man; the
    paw opens and the stone falls; it watches it go, then sinks back to its hover."""
    m = GAME['moves']['gaunt_drop']
    n, at = m['frames'], m['volley']['frame']
    b = mod.base(sk)
    rest = kit.rest_of(b)
    c = Clip('gaunt_drop', n, base=b)
    c.key(0, **rest)
    grip = dict(rest, curlL=(55.0,), handL=b['handL'] + [-0.06, 0.1, 0.06], handL_rot=(20.0, 0.0, 0.0))
    c.key(10, ease='smooth', **dict(grip, hips=(0.0, 0.06, 0.0)))
    high = dict(grip, hips=DROP['hips'], hips_rot=(12.0, 0.0, 0.0), neck=(6.0, 0.0, 0.0), head=(16.0, 0.0, 0.0), handL=b['handL'] + DROP['paw'],
                handL_rot=(40.0, 0.0, 0.0), elbowL=(0.6, 0.0, -0.5))
    c.key(34, ease='smooth', **high)
    c.key(at - 4, ease='smooth', **dict(high, handL=b['handL'] + DROP['paw'] + [0.0, 0.03, 0.0]))
    c.key(at, ease='out', **dict(high, curlL=(-28.0,), handL_rot=(46.0, 0.0, 0.0)))
    c.key(at + 8, ease='smooth', **dict(high, curlL=(-20.0,), handL=b['handL'] + DROP['paw'] + [0.0, 0.04, 0.02], head=(24.0, 0.0, 0.0)))
    c.key(70, ease='smooth', **dict(rest, hips=(0.0, 0.14, 0.0), head=(10.0, 0.0, 0.0)))
    c.key(n, ease='smooth', **rest)
    c.layer(alive(n, wings_=1.15, tail=1.0, paws=0.0, seed=4.7))
    c.mark(loose=at)
    return c


DROP = {'hips': (0.0, 0.55, 0.04), 'paw': (-0.08, 0.0, 0.3)}  # how high it climbs; where its left paw is held out from its wrist's rest


def blank(sk, mod):
    """It turns the blank where a face ought to be on him: drawing back and up, the wings spreading wide and slowing till they hang
    still, it lowers the head and pushes it forward on the neck, and holds it there, quite still but for the barb; then lets go."""
    m = GAME['moves']['gaunt_blank']
    n = m['frames']
    s0, s1 = m['effect']['window']
    b = mod.base(sk)
    rest = kit.rest_of(b)
    c = Clip('gaunt_blank', n, base=b)
    c.key(0, **rest)
    spread = wings(flap=6.0, sweep=-10.0, bend=-6.0, fold=-22.0, cup=-4.0)
    c.key(18, ease='smooth', **dict(rest, hips=(0.0, 0.16, -0.1), hips_rot=(-6.0, 0.0, 0.0), neck=(-8.0, 0.0, 0.0), head=(-10.0, 0.0, 0.0),
                                    curlL=(-15.0,), curlR=(-15.0,), **wings(flap=20.0, sweep=-8.0, fold=-16.0)))
    stare = dict(rest, hips=(0.0, 0.1, -0.06), hips_rot=(8.0, 0.0, 0.0), chest=(6.0, 0.0, 0.0), neck=(18.0, 0.0, 0.0), head=(-4.0, 0.0, 0.0),
                 curlL=(-20.0,), curlR=(-20.0,), handL=b['handL'] + [0.08, 0.06, 0.0], handR=b['handR'] + [-0.08, 0.06, 0.0], **spread)
    c.key(s0 - 4, ease='smooth', **stare)
    c.key(s1, ease='linear', **dict(stare, neck=(20.0, 0.0, 0.0), head=(-6.0, 0.0, 2.0)))
    c.key(s1 + 10, ease='smooth', **dict(rest, hips=(0.0, 0.04, 0.0), head=(6.0, 0.0, 0.0), **wings(flap=-14.0, fold=-4.0)))
    c.key(n, ease='smooth', **rest)
    c.layer(alive(n, wings_=1.0, tail=1.0, paws=0.6, seed=5.3, quiet=((s0 - 2, s1, 0.92),)))
    return c


def blows():
    return (tickle, lash, clutch, knead, swoop, drop, blank)
