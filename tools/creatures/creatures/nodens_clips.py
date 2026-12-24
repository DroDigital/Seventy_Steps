"""
Nodens's clips (docs/creature_models/nodens.md, Phase 21a): how he stands in his shell, goes, comes about and is struck; his own hands and voice are
nodens_blows.py's, what he does by his dolphins nodens_surge.py's, his reeling and his going nodens_fall.py's.

He is old past counting and in no haste, but nothing under him is still: the dolphins work to hold him up, their backs out of step, and the
shell rocks on them; he gives at the hips and keeps his head level. Weed-heavy, his locks come after him. He goes by a surge and a glide and a
surge, leaning to it; a turn is the outer dolphin's work. Struck, the shell tips, and the dolphin it tips on levels it.
"""

from __future__ import annotations

import json
import os
from math import cos, sin, tau

import numpy as np

from keykit import Clip
from motion import wander
from nodens_poses import beats, bent, burning, counters, own, rocked, swimming, toward
from swim_poses import alive, body, bump, hold, points, reach, rest, smooth
from swim_rig import SIGN
from swim_trail import Trail

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['nodens']
MOVES = GAME['moves']
ARMS = tuple(k + s for k in ('hang', 'elbow', 'roll', 'wrist', 'curl', 'thumb', 'grip', 'spread', 'clav') for s in 'LR')
TRUNK = ('hips', 'hips_rot', 'spine', 'chest', 'neck', 'head', 'shell', 'shell_at')
LEAN = (0.40, 0.26, 0.34)  # how a lean is shared by the hips, the loins and the chest


def bow(r, at=(0.0, 0.0, 0.0), pitch=0.0, yaw=0.0, roll=0.0, gaze=0.0, nod=0.0, **more):
    """The carried pose with him leaning from the hips up (swim_poses.body)."""
    return body(r, at, pitch, yaw, roll, gaze, nod, share=LEAN, **more)


def carried(mod, sk):
    return rest(mod.base(sk))


def idle(sk, mod, n=480):
    b = mod.base(sk)
    r = rest(b)
    c = Clip('idle', n, loop=True, base=b)

    # he takes his beard in his right hand and draws the hand down it, thinking; then looks out over the left rim, and back, and past the right
    think = bow(r, (0.0, -0.005, 0.0), 5.0, 6.0, 0.0, -4.0, 13.0)
    beard = points(mod, sk, think, ['chin'])[0]
    near = dict(think, curlR=np.array([30.0]), thumbR=np.array([26.0]), elbowR=np.array([-1.0, -0.62, 0.10]))
    high = reach(mod, sk, near, 'R', 'palmR', beard + np.array([-0.045, -0.12, 0.085]), palm=(0.55, 0.1, -0.85), fingers=(0.80, 0.42, 0.10))
    low = reach(mod, sk, near, 'R', 'palmR', beard + np.array([-0.030, -0.52, 0.095]), palm=(0.55, 0.15, -0.85), fingers=(0.88, 0.05, 0.10))
    off = dict(low, hangR=low['hangR'] + [-0.10, -0.08, 0.12], curlR=np.array([14.0]), thumbR=np.array([8.0]))
    out = bow(r, (0.02, 0.0, 0.01), 3.0, 14.0, 3.0, 26.0, 4.0)
    past = bow(r, (-0.02, 0.0, 0.0), 1.0, -12.0, -2.0, -24.0, -1.0)
    for f, keys in ((0, r), (70, think), (150, dict(think, head=think['head'] + [3.0, 3.0, -2.0])), (206, out), (268, dict(out, head=out['head'] + [2.0, 6.0, 1.0])),
                    (344, past), (396, dict(past, head=past['head'] + [-2.0, -5.0, -1.0])), (n - 10, r)):
        c.key(f, ease='smooth', **hold(keys, TRUNK))
    for f, keys in ((0, r), (24, r), (74, high), (92, high), (150, low), (166, off), (214, r), (n - 1, r)):
        c.key(f, ease='smooth', **hold(keys, [k for k in ARMS if k.endswith('R')]))
    sweep = reach(mod, sk, dict(out, elbowL=np.array([0.9, -0.2, -0.4]), curlL=np.array([10.0])), 'L', 'palmL', points(mod, sk, out, ['shoulderL'])[0] + [0.42, -0.62, 0.30],
                  palm=(0.10, -0.95, 0.25), fingers=(0.75, -0.10, 0.65))
    for f, keys in ((0, r), (178, r), (226, sweep), (282, dict(sweep, hangL=sweep['hangL'] + [-0.03, 0.03, 0.06])), (336, r), (n - 1, r)):  # (the left hand over the water he looks at)
        c.key(f, ease='smooth', **hold(keys, [k for k in ARMS if k.endswith('L')]))

    def life(f, ch):
        u = f / n
        ch.add('morph_flames', (0.10 + 0.14 * wander(u, 4, 0.5),))
        ch.add('shell_at', (0.012 * wander(u, 3, 0.2), 0.010 * wander(u, 4, 1.4), 0.016 * wander(u, 2, 0.9)))
    c.layer(life)
    c.layer(swimming(n, loop=True, rate=(5, 6), size=1.0, heave=0.040))
    c.layer(rocked(n, loop=True, size=1.2, count=(5, 3), seed=0.3))
    c.layer(burning(n, loop=True, size=0.12, seed=0.2))
    c.layer(alive(n, loop=True, breaths=4, seed=0.4))
    c.layer(Trail(mod, sk, c))
    return c


def goes(name, sk, mod, n, stride, strokes, lean, size, surge, seed=0.0, leading=False):
    """The two dolphins drive together for a part of the way and glide the rest, never quite together; he leans to the pull. `leading`: at
    a run his left hand goes out low over the rim to steady him, and the right one trails."""
    b = mod.base(sk)
    r = rest(b)
    c = Clip(name, n, loop=True, stride=stride, base=b)
    ahead = bow(r, (0.0, -0.02 - 0.05 * leading, -0.02 - 0.05 * leading), lean, 0.0, 0.0, 0.0, -0.62 * lean, shell=(0.10 * lean, 0.0, 0.0))
    if leading:
        near = lambda q: points(mod, sk, ahead, [q])[0]  # noqa: E731
        ahead = toward(mod, sk, dict(ahead, elbowL=np.array([0.9, 0.1, -0.5]), curlL=np.array([16.0])), 'L', 'palmL', near('shoulderL') + [0.10, -0.66, 0.62],
                       share=0.92, palm=(0.05, -0.95, 0.30), fingers=(0.30, -0.35, 0.88))
        ahead = counters(mod, sk, ahead, 'R', (-0.34, -0.60, -0.16), 18.0)
    else:
        ahead['hangL'] = ahead['hangL'] + [0.05, 0.03, 0.09]  # (off the cloth, which leans with him)
    for k, v in ahead.items():
        c.key(0, **{k: v})

    def pull(u):
        """How hard they drive, 0..1: in from the glide quickly, out of it slowly."""
        t = (u * strokes) % 1.0
        return smooth(t / 0.22) * smooth((1.0 - t) / 0.55)

    def go(f, ch):
        u = f / n
        now, was = pull(u), pull(u - 0.05)
        ch.add('shell', (-(3.0 + 0.10 * lean) * now + 2.0 * was, 1.2 * sin(tau * u + seed), 1.6 * sin(tau * u + seed + 0.5)))
        ch.add('shell_at', (0.0, 0.018 * now, surge * (was - 0.5)))
        for s, late in (('L', 0.0), ('R', 0.03)):
            d = pull(u - late)
            ch.add('dol' + s + '_at', (0.0, -0.012 * d, surge * (d - 0.5)))
            ch.add('dol' + s, own(s, 3.0 * (d - 0.5), 0.0, 0.0))
            ch.add('dhead' + s, own(s, -3.0 * (d - 0.4), 0.0, 0.0))
            ch.add('dfa' + s, own(s, 0.0, 0.0, SIGN[s] * (-14.0 * d + 5.0)))  # (the fins laid in as it drives, out as it glides)
        ch.add('hips', (0.012 * sin(tau * u + seed), -0.012 * now, -0.030 * (now - 0.5)))
        ch.add('hips_rot', (-3.5 * (now - was) - 1.2 * now, 0.0, 0.0))
        ch.add('spine', (3.0 * was, 1.6 * sin(tau * u + seed), 0.8 * sin(tau * u + seed)))
        ch.add('chest', (2.0 * pull(u - 0.08), 2.0 * sin(tau * u + seed - 0.3), 1.0 * sin(tau * u + seed - 0.2)))
        ch.add('head', (-3.0 * pull(u - 0.10), -2.4 * sin(tau * u + seed - 0.3), -1.0 * sin(tau * u + seed)))
        for i, s in enumerate('LR'):
            k = 0.6 if leading and s == 'L' else 1.0
            ch.add('hang' + s, k * np.array([0.010 * SIGN[s], 0.012, -0.030]) * (pull(u - 0.07 - 0.03 * i) - 0.4))
            ch.add('wrist' + s, (5.0 * k * (pull(u - 0.12) - 0.4), 0.0, 0.0))
        ch.add('morph_flames', (0.10 + 0.20 * now,))
        ch.add('morph_breath', (0.4 * was,))
    c.layer(go)
    c.layer(swimming(n, loop=True, rate=(2 * strokes, 2 * strokes), size=1.0, heave=0.032, surge=lambda u: size * (0.35 + 0.90 * pull(u + 0.03)), seed=seed))
    c.layer(rocked(n, loop=True, size=0.7, count=(2, 1), seed=seed + 0.8))
    c.layer(burning(n, loop=True, size=0.12, seed=seed))
    c.layer(alive(n, loop=True, depth=0.45, breaths=1, seed=1.2 + seed, free='LR'))
    c.layer(Trail(mod, sk, c))
    return c


def about(sk, mod, n=80):
    """Round to his left: the right-hand dolphin drives and the other all but stands, its nose turned in; the shell banks, and he looks where he goes."""
    b = mod.base(sk)
    r = rest(b)
    c = Clip('turn', n, loop=True, stride=1.15, base=b)
    keys = bow(r, (0.02, -0.01, 0.0), 3.0, 13.0, 4.0, 24.0, 1.0, shell=(0.0, 3.0, -5.0), hangL=r['hangL'] + [0.10, 0.04, 0.05], curlL=(16.0,),
               hangR=r['hangR'] + [-0.03, 0.05, 0.02])
    for k, v in keys.items():
        c.key(0, **{k: v})

    def go(f, ch):
        u = f / n
        a, again = sin(tau * u), cos(tau * u - 0.6)
        ch.add('dolR_at', (0.03, 0.05 + 0.02 * a, 0.17 + 0.05 * again)).add('dolR', own('R', -2.0, 13.0 + 3.0 * again, 10.0)).add('dheadR', own('R', 0.0, 9.0 + 3.0 * a, 0.0))
        ch.add('dolL_at', (0.05, -0.05 - 0.02 * a, -0.14 - 0.03 * again)).add('dolL', own('L', 3.0, 16.0 + 2.0 * a, 12.0)).add('dheadL', own('L', 0.0, 12.0 + 3.0 * again, 0.0))
        ch.add('dtailR', bent('R', *[(0.0, -3.0 * k) for k in (1, 2, 3, 3, 2)])).add('dtailL', bent('L', *[(0.0, -5.0 * k) for k in (1, 2, 3, 3, 2)]))
        ch.add('dfaL', own('L', 0.0, 0.0, 16.0 + 4.0 * a))  # (its fin out against the water)
        ch.add('shell', (0.0, 1.5 * a, -1.5 * again)).add('spine', (0.0, 2.0 * sin(tau * u - 0.4), 1.0 * again))
        ch.add('chest', (0.8 * a, 2.0 * sin(tau * u - 0.7), 0.0)).add('head', (0.0, 2.6 * again, 1.0 * a))
        ch.add('hangR', (0.0, 0.012 * a, 0.016 * again)).add('hangL', (0.012 * again, 0.014 * a, 0.0))
        ch.add('wristL', (5.0 * a, 0.0, 0.0)).add('wristR', (5.0 * again, 0.0, 0.0))
        ch.add('morph_flames', (0.12,))
    c.layer(go)
    c.layer(swimming(n, loop=True, rate=(3, 1), size=1.0, heave=0.025, surge=lambda u: 1.25, seed=0.4))
    c.layer(burning(n, loop=True, size=0.12, seed=0.9))
    c.layer(alive(n, loop=True, depth=0.45, breaths=1, seed=0.9))
    c.layer(Trail(mod, sk, c))
    return c


HURT = {  # from where the blow comes: how he goes, how the shell tips, and which dolphin (or both) it bears down on
    'front': dict(at=(0.0, -0.02, -0.07), pitch=-17.0, yaw=8.0, roll=2.0, gaze=-6.0, nod=-9.0, shell=(-6.0, 2.0, 1.0), slid=(0.0, 0.0, -0.10), down=(0.5, 0.35), nose=-7.0,
                  L=(-0.05, 0.12, 0.16), R=(-0.06, 0.16, 0.10)),
    'back': dict(at=(0.0, -0.03, 0.06), pitch=20.0, yaw=-7.0, roll=-2.0, gaze=6.0, nod=-12.0, shell=(6.5, -2.0, -1.0), slid=(0.0, 0.0, 0.10), down=(0.35, 0.5), nose=7.0,
                 L=(0.13, 0.12, 0.00), R=(-0.08, 0.10, -0.20)),
    'left': dict(at=(-0.06, -0.02, -0.01), pitch=5.0, yaw=-9.0, roll=15.0, gaze=22.0, nod=2.0, shell=(1.0, -3.0, 5.0), slid=(-0.08, 0.0, 0.0), down=(0.0, 1.0), nose=1.0,
                 L=(-0.06, 0.12, 0.06), R=(-0.14, 0.12, 0.02)),
    'right': dict(at=(0.06, -0.02, -0.01), pitch=5.0, yaw=9.0, roll=-15.0, gaze=-22.0, nod=2.0, shell=(1.0, 3.0, -5.0), slid=(0.08, 0.0, 0.0), down=(1.0, 0.0), nose=1.0,
                  L=(0.12, 0.12, 0.04), R=(0.05, 0.12, 0.08)),
}


def hurts(sk, mod, n=26, peak=5):
    out = []
    for name, h in HURT.items():
        b = mod.base(sk)
        r = rest(b)
        c = Clip('hurt_' + name, n, base=b)
        far = bow(r, h['at'], h['pitch'], h['yaw'], h['roll'], h['gaze'], h['nod'], shell=h['shell'], shell_at=h['slid'], hangL=r['hangL'] + h['L'], hangR=r['hangR'] + h['R'],
                  curlL=(10.0,), curlR=(30.0,), clavL=(0.0, 0.0, 9.0), clavR=(0.0, 0.0, -8.0), jaw=(7.0, 0.0, 0.0))
        back = dict(r, hips=r['hips'] - 0.20 * np.asarray(h['at']), chest=r['chest'] - 0.16 * (far['chest'] - r['chest']), head=r['head'] - 0.16 * (far['head'] - r['head']),
                    shell=-0.32 * np.asarray(h['shell']), shell_at=-0.2 * np.asarray(h['slid']), hangR=r['hangR'] + 0.2 * np.array([-0.05, 0.10, 0.02]))
        first = ('hips', 'hips_rot', 'spine', 'chest', 'shell', 'shell_at', 'hangL', 'hangR')
        c.key(0, **r)
        c.key(peak, ease='out', **hold(far, first))
        c.key(peak + 2, ease='out', **{k: v for k, v in far.items() if k not in first})  # (the head and the hands come after)
        c.key(18, ease='smooth', **back)
        c.key(n, ease='smooth', **r)
        for i, s in enumerate('LR'):  # (pressed down, it comes up under the load and lifts it past the level)
            k, m = h['down'][i], SIGN[s]
            rest_, nose = np.zeros(3), b['dol' + s]
            c.key(0, **{'dol' + s + '_at': rest_, 'dol' + s: nose, 'dtail' + s: b['dtail' + s]})
            c.key(peak + 1 + i, ease='out', **{'dol' + s + '_at': np.array([0.03 * m * k, -0.10 * k, 0.6 * h['slid'][2]]), 'dol' + s: nose + own(s, h['nose'], 0.0, 4.0 * m * k),
                                               'dtail' + s: b['dtail' + s] + bent(s, -3.0, -5.0, -6.0, -8.0, -12.0)})
            c.key(15 + i, ease='smooth', **{'dol' + s + '_at': np.array([0.0, 0.055 * k, -0.2 * h['slid'][2]]), 'dol' + s: nose - own(s, 0.5 * h['nose'] + 2.0 * k, 0.0, 0.0),
                                            'dtail' + s: b['dtail' + s] + bent(s, 3.0, 6.0, 8.0, 10.0, 14.0)})
            c.key(n, ease='smooth', **{'dol' + s + '_at': rest_, 'dol' + s: nose, 'dtail' + s: b['dtail' + s]})
        c.key(0, morph_flames=b['morph_flames']).key(peak, ease='out', morph_flames=(0.75,)).key(n, ease='smooth', morph_flames=b['morph_flames'])
        c.layer(burning(n, size=0.08, seed=0.7))
        c.layer(Trail(mod, sk, c, home=10))
        out.append(c)
    return out


def clips(sk, mod):
    import nodens_blows
    import nodens_fall
    import nodens_surge
    out = [idle(sk, mod), goes('walk', sk, mod, 108, 2.9, 1, 9.0, 1.6, 0.22, seed=0.3), goes('run', sk, mod, 84, 5.0, 2, 26.0, 2.0, 0.22, seed=1.1, leading=True),
           about(sk, mod), *hurts(sk, mod)]
    return out + nodens_blows.clips(sk, mod) + nodens_surge.clips(sk, mod) + nodens_fall.clips(sk, mod)


__all__ = ['clips', 'beats', 'bump', 'GAME', 'MOVES', 'ARMS', 'TRUNK', 'LEAN']
