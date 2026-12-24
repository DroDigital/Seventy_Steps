"""
The tritons' clips (docs/creature_models/tritons.md, Phase 21a): how one hangs in the air as in water, swims, turns and is struck here; what he
does with his tail is tritons_blows.py's, with his shell tritons_blasts.py's, his reeling and his death tritons_fall.py's.

"Sportive tritons": he is never still. Upright, his tail hangs in an S and works under him; he turns his conch over to look at it, holds it to his
ear to hear what is in it, takes it to his lips and thinks better of it. When he goes he lies into it and one wave runs through the whole of him
from the breast to the fluke, the left arm sculling, the shell carried along his side; he turns by rolling his hip. Struck, he folds round the
blow. What trails (tail, fluke, curls) swings in the water after him: swim_trail.py, the last layer of every clip.
"""

from __future__ import annotations

import json
import os
from math import cos, sin, tau

import numpy as np

from keykit import Clip
from motion import wander
from swim_poses import alive, body, bump, fit, hold, points, reach, rest, smooth
from swim_rig import SIGN
from swim_trail import Trail
from tritons_poses import MOUTH_WAY, POINT_WAY, blowing, lobes, tail, under, wave

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['tritons']
MOVES = GAME['moves']
ARMS = tuple(k + s for k in ('hang', 'elbow', 'roll', 'wrist', 'curl', 'thumb', 'grip', 'spread', 'clav') for s in 'LR')
TRUNK = ('swim', 'hips', 'hips_rot', 'spine', 'chest', 'neck', 'head')


def work(n, beats, size=2.6, root=0.0, seed=0.0, ahead=0.55):
    """The tail working under him: an uneven wave of `beats` to the clip, the end of it most."""
    def layer(f, ch):
        u = f / n
        slow = u + 0.018 * sin(tau * 2 * u + seed)
        ch.add('tail', wave(beats * slow + seed, size * (1.0 + 0.22 * wander(u, 1, seed)), ahead=ahead, root=root, side=0.35))
        for s, m in (('L', 1.0), ('R', -1.0)):
            a = tau * (beats * slow + seed - ahead - 0.16)
            ch.add('fluke' + s, np.array([[size * k * sin(a - 0.3 * m), 0.0, 0.5 * size * k * m * cos(a)] for k in (0.7, 1.2, 1.5)]).ravel())
    return layer


def idle(sk, mod, n=600):
    b = mod.base(sk)
    c = Clip('idle', n, loop=True, base=b)
    r = rest(b)
    at = lambda keys, a: points(mod, sk, keys, [a])[0]  # noqa: E731

    look = body(r, (0.0, 0.0, 0.0), 6.0, -10.0, -2.0, -14.0, 17.0, swim=(10.0, 0.0, 0.0))
    look = reach(mod, sk, look, 'R', 'conch', (-0.09, 1.44, 0.41), held=(('conch', POINT_WAY, (0.55, 0.55, 0.25)), ('conch', MOUTH_WAY, (-0.15, 0.3, -1.0))))
    look = under(mod, sk, look, (0.5, -0.9, 0.0), off=0.135, whole=(0.8, -0.6, 0.1))
    over = body(r, (0.0, 0.012, 0.0), 6.0, -4.0, 3.0, -16.0, 18.0, swim=(-6.0, 0.0, 0.0))
    over = reach(mod, sk, over, 'R', 'conch', (-0.12, 1.45, 0.41), held=(('conch', POINT_WAY, (0.25, 0.9, 0.1)), ('conch', MOUTH_WAY, (0.9, -0.1, -0.35))))
    over = under(mod, sk, over, (1.0, -0.2, 0.1), off=0.135, whole=(0.8, -0.6, 0.1))
    hear = body(r, (0.0, 0.01, 0.0), 2.0, 8.0, 5.0, 14.0, 4.0, swim=(-14.0, 0.0, 0.0), head=(4.0, 9.0, 11.0))
    ear = at(hear, 'earR')
    hear = fit(mod, sk, dict(hear, elbowR=np.array([-0.5, -1.0, 0.25])), 'R', 'conchMouth', ear + np.array([-0.045, -0.005, 0.015]),
               [('conch', MOUTH_WAY, (0.8, 0.1, -0.5)), ('conch', POINT_WAY, (-0.66, -0.30, 0.68))], near=ear + np.array([-0.24, -0.12, 0.16]))
    lips = blowing(mod, sk, body(r, (0.0, 0.0, 0.02), 0.0, 0.0, 0.0, 0.0, 4.0, swim=(6.0, 0.0, 0.0)), up=-6.0, left=False)
    no = dict(lips, neck=lips['neck'] + [0.0, 5.0, 0.0], head=lips['head'] + [3.0, 9.0, 3.0])
    no = reach(mod, sk, no, 'R', 'conch', at(lips, 'conch') + np.array([-0.07, -0.11, 0.04]), held=(('conch', POINT_WAY, (0.35, 0.65, -0.65)),))

    # then he lets it be, and looks about him with the shell held as he carries it: the longest part of the loop, and where he is struck (hurt_bake.mjs)
    left = dict(r, chest=r['chest'] + [1.0, 5.0, 1.5], neck=r['neck'] + [1.0, 9.0, 0.0], head=r['head'] + [3.0, 13.0, 5.0])
    right = dict(r, chest=r['chest'] + [-1.0, -4.0, -1.0], neck=r['neck'] + [-2.0, -8.0, 0.0], head=r['head'] + [-3.0, -12.0, -4.0])
    for f, keys in ((0, r), (64, look), (104, dict(look, head=look['head'] + [2.0, 5.0, 2.0])), (134, over), (196, hear), (246, hear), (290, lips), (308, lips),
                    (330, no), (346, dict(no, neck=no['neck'] - [0.0, 9.0, 0.0], head=no['head'] - [0.0, 15.0, 4.0])), (384, r), (430, left), (468, left), (520, right), (550, right)):
        c.key(f, ease='smooth', **hold(keys, TRUNK))
    for f, keys in ((0, r), (12, r), (58, look), (98, look), (130, over), (150, over), (192, hear), (250, hear), (286, lips), (312, lips), (340, no), (394, r),
                    (450, dict(r, hangL=r['hangL'] + [0.03, 0.02, 0.03], hangR=r['hangR'] + [0.01, -0.02, 0.02])), (530, dict(r, hangL=r['hangL'] + [-0.01, -0.03, 0.01], hangR=r['hangR'] + [-0.02, 0.03, 0.02]))):
        c.key(f, ease='smooth', **hold(keys, ARMS))
    c.key(114, ease='smooth', hangL=0.5 * (look['hangL'] + over['hangL']) + [0.055, -0.045, -0.015])  # (the left hand gives as the shell is turned over in it)

    def life(f, ch):
        u = f / n
        ch.add('hips', (0.010 * wander(u, 3, 0.4), 0.014 * wander(u, 4, 1.1), 0.012 * wander(u, 3, 2.0)))
        ch.add('hips_rot', (1.6 * wander(u, 4, 0.3), 3.0 * wander(u, 3, 1.9), 1.7 * wander(u, 3, 0.7)))
        ch['morph_cheeks'] = np.array([0.55 * bump((f - 292) / 26.0)])
        ch.add('hangR', 0.012 * bump((f - 196) / 50.0) * np.array([0.0, sin(f * 0.21), 0.0]))
    c.layer(work(n, 7, size=2.9, seed=0.2))
    c.layer(life)
    c.layer(alive(n, loop=True, breaths=6, seed=0.4, free='L'))
    c.layer(Trail(mod, sk, c))
    return c


def swims(name, sk, mod, n, stride, pitch, size, beats=2, heave=0.03, arch=1.0, scull=1.0, seed=0.0):
    """One wave through the whole of him, `beats` to the clip: the breast dips, the hips rise after it and the tail beats last."""
    b = mod.base(sk)
    c = Clip(name, n, loop=True, stride=stride, base=b)
    r = rest(b)
    keep = {'L': r['hangL'], 'R': r['hangR']}
    k = pitch / 65.0
    flank = np.array([-0.150 - 0.06 * k, -0.33 - 0.03 * k, 0.17 - 0.12 * k])  # the shell carried along his right side

    def go(f, ch):
        u = f / n
        late = lambda d: tau * (beats * (u + 0.02 * sin(tau * u + seed)) - d)  # noqa: E731
        lean = 1.0 + 0.16 * sin(tau * u + 0.6 + seed)  # (no two beats alike)
        roll = 7.0 * k * sin(tau * u + seed) + 3.0
        ch['swim'] = np.array([2.2 * sin(tau * u + seed + 0.8), pitch + 5.5 * arch * lean * sin(late(0.10)), roll])
        ch['hips'] = np.array([0.016 * sin(tau * u + seed), 0.035 - 0.13 * k + heave * lean * sin(late(0.16)), 0.02 + 0.20 * k + 0.02 * cos(late(0.1))])
        ch['hips_rot'] = np.zeros(3)
        ch['spine'] = np.array([-0.09 * pitch + 4.0 * arch * sin(late(-0.06)), 2.5 * sin(tau * u + seed), -0.25 * roll])
        ch['chest'] = np.array([-0.16 * pitch + 5.0 * arch * sin(late(-0.14)), 3.5 * sin(tau * u + seed - 0.3), -0.30 * roll])
        ch['neck'] = np.array([-0.24 * pitch - 3.4 * arch * sin(late(-0.05)), -2.5 * sin(tau * u + seed), -0.2 * roll])
        ch['head'] = np.array([-0.38 * pitch - 4.2 * arch * sin(late(0.02)), -3.5 * sin(tau * u + seed - 0.3), -0.2 * roll])
        ch['tail'] = tail(-5.0 - 2.0 * k, 24.0 * (1.0 - 0.8 * k), -10.0 * (1.0 - 0.6 * k)) + wave(beats * (u + 0.02 * sin(tau * u + seed)) - 0.18, size * lean, ahead=0.60, root=0.30, side=0.12)
        for i, s in enumerate('LR'):
            m = SIGN[s]
            ch['fluke' + s] = np.array([[size * q * sin(late(0.95 + 0.03 * i)), 0.0, 1.5 * m * q * cos(late(0.95))] for q in (0.9, 1.5, 1.9)]).ravel()
        a = tau * (u * (beats // 2 or 1) - 0.12) + seed
        out, drive = 0.5 + 0.5 * cos(a), sin(a)  # the left arm: out and ahead slowly, then drawn back along him with the palm behind it
        side = np.array([0.20 + 0.15 * out * scull, -0.37 + 0.17 * out * scull, 0.02 + (0.15 * out + 0.05 * drive) * scull - 0.05 * k])
        ch['hangL'] = keep['L'] + (side - keep['L']) * min(1.0, 0.75 + k)
        ch['rollL'] = np.array([-14.0 + 48.0 * out])
        ch['wristL'] = np.array([16.0 * drive * scull, 9.0 * cos(a - 0.5), 0.0])
        ch['curlL'] = np.array([13.0 - 8.0 * drive])
        ch['clavL'] = np.array([0.0, -7.0 * out * scull, 4.0 * out])
        ch['hangR'] = keep['R'] + (flank - keep['R']) * min(1.0, 0.5 + 0.6 * k) + 0.016 * np.array([sin(late(0.3)), sin(late(0.2)), cos(late(0.25))])
        ch['wristR'] = np.array([4.0 * sin(late(0.32)), 5.0 * sin(late(0.4)), 0.0])
        ch['clavR'] = np.array([0.0, 4.0 * sin(late(0.2)), -3.0 * sin(late(0.12))])
        ch['morph_breath'] = np.array([0.35 + 0.35 * sin(tau * u + 0.8)])
    c.layer(go)
    c.layer(alive(n, loop=True, depth=0.3, breaths=1, seed=1.2 + seed, free=''))
    c.layer(Trail(mod, sk, c))
    return c


def about(sk, mod, n=60):
    """Round to his left on a roll of the hip: the head goes first, the shoulders after it, the tail swept round wide behind."""
    b = mod.base(sk)
    c = Clip('turn', n, loop=True, stride=1.15, base=b)
    r = rest(b)

    def go(f, ch):
        u = f / n
        beat, again = sin(tau * u), cos(tau * u - 0.6)
        ch['swim'] = np.array([4.0 * beat, 9.0 + 2.5 * again, 0.0])
        ch['hips'] = r['hips'] + np.array([0.022 * again, 0.012 * beat, 0.03])
        ch['hips_rot'] = np.array([-3.0, 6.0 + 4.0 * beat, -11.0 - 3.5 * again])
        ch['spine'] = r['spine'] + np.array([1.0, 6.0 + 3.0 * sin(tau * u - 0.4), 4.0 + 1.5 * again])
        ch['chest'] = r['chest'] + np.array([-3.0 + 1.5 * again, 9.0 + 3.0 * sin(tau * u - 0.7), 4.0 + 2.0 * beat])
        ch['neck'] = r['neck'] + np.array([-3.0, 9.0 + 2.0 * beat, 1.5])
        ch['head'] = r['head'] + np.array([-5.0, 14.0 + 3.0 * again, 2.5])
        ch['tail'] = tail(-10.0, 38.0 + 7.0 * again, -20.0, side=(-7.0, -15.0 - 6.0 * beat, -16.0 - 9.0 * sin(tau * u - 0.9)), twist=9.0 * beat)
        for i, s in enumerate('LR'):
            m = SIGN[s]
            ch['fluke' + s] = np.array([[4.0 * q * sin(tau * u - 1.4 - 0.4 * i), 0.0, 3.0 * q * m * again] for q in (0.6, 1.0, 1.4)]).ravel()
        ch['hangL'] = r['hangL'] + np.array([0.075 + 0.02 * again, 0.10 + 0.03 * beat, -0.05 - 0.07 * sin(tau * u - 0.5)])
        ch['rollL'] = np.array([34.0 + 14.0 * beat])
        ch['wristL'] = np.array([10.0 * sin(tau * u - 0.9), 6.0 * again, 0.0])
        ch['curlL'] = np.array([11.0 + 5.0 * again])
        ch['hangR'] = r['hangR'] + np.array([-0.015, 0.02 * sin(tau * u - 1.1), 0.03 + 0.015 * again])
        ch['morph_breath'] = np.array([0.35 + 0.35 * sin(tau * u + 0.4)])
    c.layer(go)
    c.layer(alive(n, loop=True, depth=0.35, breaths=1, seed=0.9, free=''))
    c.layer(Trail(mod, sk, c))
    return c


HURT = {  # from where the blow comes: he folds round it, and the tail goes on where he was
    'front': dict(at=(0.0, 0.01, -0.15), pitch=22.0, yaw=7.0, roll=2.0, gaze=-8.0, nod=16.0, swim=(6.0, -9.0, 0.0), curl=(-34.0, 14.0, -26.0),
                  side=(0.0, 6.0, 8.0), L=(-0.10, 0.13, 0.12), R=(0.03, 0.07, 0.02)),
    'back': dict(at=(0.0, 0.0, 0.13), pitch=-24.0, yaw=-8.0, roll=-3.0, gaze=10.0, nod=-20.0, swim=(-7.0, 12.0, 0.0), curl=(8.0, 72.0, 6.0),
                 side=(0.0, -6.0, -8.0), L=(0.10, 0.12, -0.16), R=(-0.05, 0.03, -0.06)),
    'left': dict(at=(-0.12, 0.0, -0.02), pitch=7.0, yaw=9.0, roll=-22.0, gaze=22.0, nod=7.0, swim=(0.0, 0.0, 8.0), curl=(-14.0, 44.0, -28.0),
                 side=(14.0, 20.0, 12.0), L=(-0.09, 0.10, 0.02), R=(-0.04, 0.11, -0.02)),
    'right': dict(at=(0.12, 0.0, -0.02), pitch=7.0, yaw=-9.0, roll=22.0, gaze=-22.0, nod=7.0, swim=(0.0, 0.0, -8.0), curl=(-14.0, 44.0, -28.0),
                  side=(-14.0, -20.0, -12.0), L=(0.09, 0.17, 0.0), R=(0.05, 0.02, 0.05)),
}


def hurts(sk, mod, n=26, peak=5):
    out = []
    for name, h in HURT.items():
        b = mod.base(sk)
        r = rest(b)
        c = Clip('hurt_' + name, n, base=b)
        far = body(r, h['at'], h['pitch'], h['yaw'], h['roll'], h['gaze'], h['nod'], swim=h['swim'], tail=tail(*h['curl'], side=h['side']),
                   hangL=r['hangL'] + h['L'], hangR=r['hangR'] + h['R'], curlL=(34.0,), curlR=(58.0,), thumbL=(20.0,), clavL=(0.0, -6.0, 9.0), clavR=(0.0, 6.0, -8.0),
                   **lobes(-9.0 if h['pitch'] > 0 else 9.0, 4.0))
        back = dict(r, hips=r['hips'] - 0.16 * np.asarray(h['at']), chest=r['chest'] - 0.14 * (far['chest'] - r['chest']),
                    head=r['head'] - 0.16 * (far['head'] - r['head']), tail=r['tail'] - 0.10 * (far['tail'] - r['tail']),
                    hangL=r['hangL'] + 0.18 * np.array([0.10, 0.05, -0.02]), curlL=(9.0,), curlR=(46.0,))
        c.key(0, **r)
        first = ('hips', 'swim', 'hips_rot', 'spine', 'chest', 'hangR', 'hangL', 'clavL', 'clavR')
        c.key(peak, ease='out', **hold(far, first))
        c.key(peak + 2, ease='out', **{k: v for k, v in far.items() if k not in first})  # (the head, the hands and the tail come after)
        c.key(18, ease='smooth', **back)
        c.key(n, ease='smooth', **r)
        c.layer(Trail(mod, sk, c, home=10))
        out.append(c)
    return out


def clips(sk, mod):
    import tritons_blasts
    import tritons_blows
    import tritons_fall
    out = [idle(sk, mod), swims('walk', sk, mod, 96, 2.7, 27.0, 3.0, heave=0.022, seed=0.3),
           swims('run', sk, mod, 64, 3.84, 64.0, 5.2, heave=0.045, arch=1.35, scull=0.35, seed=1.1), about(sk, mod), *hurts(sk, mod)]
    return out + tritons_fall.clips(sk, mod) + tritons_blows.clips(sk, mod) + tritons_blasts.clips(sk, mod)


__all__ = ['clips', 'work', 'smooth', 'GAME', 'MOVES', 'ARMS', 'TRUNK']
