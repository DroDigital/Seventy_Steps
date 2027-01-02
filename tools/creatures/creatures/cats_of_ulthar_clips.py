"""
The old general's carried clips (docs/creature_models/cats_of_ulthar.md): a cat first and a general second. At rest he sits, his tail laid round his
feet, looks past you to one side and holds it, flicks an ear at something behind him, washes a paw and then his cheek with it, and is still again. He
walks slowly and solemnly ("pacing very slowly and solemnly", The Cats of Ulthar) with his tail straight up and its tip bent, his shoulders rolling
over the planted paws; he runs in a cat's gallop, the back folding and throwing, his tail behind him. Struck, he goes off sideways with his back up
and his tail on end. His blows are cats_of_ulthar_blows.py, his stagger and his death cats_of_ulthar_fall.py. The staging is invented to fit.
"""

from __future__ import annotations

from math import cos, sin, tau

import numpy as np

from biped_blow import point
from keykit import Clip
from motion import wander

from cats_of_ulthar_pose import CONTACTS, ERECT, LASHED, LOW, ROUND, STREAMS, bite, ears, lag, paw, ramp, reachable, rest, step, tail, wave, whiskers


def sat(r, **more):
    """He sits: the rump down, the back up it in a curve, the forelegs straight before him, the hind paws under his flanks."""
    fore, hind = (0.052, 0.052, 0.128), (0.092, 0.036, -0.018)
    out = dict(r, hips=(0.0, -0.172, 0.030), hips_rot=(-54, 0, 0), loin=(18, 0, 0), spine=(16, 0, 0), chest=(8, 0, 0), neck=(-2, 0, 0), head=(12, 0, 0),
               handL=fore, handR=(-fore[0], *fore[1:]), footL=hind, footR=(-hind[0], *hind[1:]), metaL=(82,), metaR=(82,),
               kneeL=(0.55, 0.5, 1.0), kneeR=(-0.55, 0.5, 1.0), footL_rot=(0, 14, 0), footR_rot=(0, -14, 0), elbowL=(0.15, 0.1, -1.0), elbowR=(-0.15, 0.1, -1.0),
               **tail(ROUND))
    return dict(out, **more)


def turned(keys, neck, head, lean=0.0):
    """`keys` with his neck and his head turned further by these (pitch, yaw, roll), his chest leaning after them by `lean` of the yaw."""
    out = dict(keys)
    out['neck'] = np.asarray(keys['neck'], float) + neck
    out['head'] = np.asarray(keys['head'], float) + head
    out['chest'] = np.asarray(keys['chest'], float) + [0.0, lean * neck[1], -0.4 * lean * neck[1]]
    return out


def idle(sk, mod):
    n = 480
    r = rest(mod, sk)
    s = sat(r)
    c = Clip('idle', n, loop=True, base=mod.base(sk))
    c.key(0, ease='smooth', **s, **{})
    past = dict(turned(s, (-4, 26, 0), (-2, 20, 4), 0.25), **ears(back=-4, turn=(-6, 14)))
    c.key(34, ease='smooth', **{**past, **whiskers(4)})  # past you, to his left, and held
    c.key(96, ease='smooth', **{**turned(past, (1, 3, 0), (2, 2, -2)), **ears(back=-2, turn=(-4, 10))})
    c.key(126, ease='smooth', **{**turned(s, (-6, -18, 0), (-2, -16, -3), 0.25), **ears(back=-6, turn=(26, -4))})  # and to his right
    c.key(168, ease='smooth', **{**turned(s, (-5, -20, 0), (-3, -17, -5), 0.25), **ears(back=-4, turn=(20, -4))})
    down = dict(turned(s, (12, -8, 0), (18, -6, -8), 0.2), hips=(0.012, s['hips'][1], s['hips'][2] - 0.002), hips_rot=(s['hips_rot'][0] + 1, -3, 3), **ears(back=10, turn=(6, 6)), **whiskers(-8))
    near = point(mod, sk, down, 'mouth')
    down['elbowR'] = (-0.12, -1.0, -0.12)
    lick = paw(mod, sk, down, 'R', near + [0.004, -0.030, 0.046], turn=(-34, 20, -10))
    c.key(196, ease='smooth', **dict(lick, jaw=(6, 0, 0), curlR=(14,)))  # the right paw comes up to be washed
    for k, f in enumerate((206, 218, 230)):  # three long licks up it, the head drawing back over the paw
        low = dict(turned(lick, (5, 0, 0), (9, 0, 0)), jaw=(13, 0, 0), curlR=(4,))
        c.key(f, ease='smooth', **low)
        c.key(f + 6, ease='smooth', **dict(turned(lick, (-3, 1, 0), (-8, 2, 1)), jaw=(5, 0, 0), curlR=(16,)))
    for k, f in enumerate((250, 278)):  # over the ear with it, and down the cheek, twice, his head pushed into it
        tip = dict(turned(down, (8, 4, 8), (12, 2, 22 + 4 * k)), jaw=(0, 0, 0), **ears(back=12, flat=4, turn=(4, 20)), **whiskers(-10))
        high = point(mod, sk, tip, 'crown') + [-0.058, -0.012, 0.052]
        over = dict(paw(mod, sk, dict(tip, elbowR=(-0.30, -1.0, -0.10)), 'R', high, turn=(-80, 6, 14)), curlR=(24,))
        c.key(f, ease='smooth', **over)
        drawn = dict(turned(down, (8, 4, 4), (12, 2, 8)), jaw=(0, 0, 0), **ears(back=16, flat=6, turn=(4, 30)), **whiskers(-12))
        cheek = point(mod, sk, drawn, 'eyeR') + [-0.034, -0.012, 0.050]
        c.key(f + 13, ease='smooth', **dict(paw(mod, sk, dict(drawn, elbowR=(-0.25, -1.0, -0.10)), 'R', cheek, turn=(-60, 14, 8)), curlR=(20,)))
        if k == 0:
            c.key(f + 20, ease='smooth', **dict(lick, jaw=(8, 0, 0), curlR=(10,)))  # a lick between
    c.key(312, ease='smooth', **dict(lick, jaw=(4, 0, 0), handR=np.asarray(lick['handR']) + [0.0, -0.05, 0.0], curlR=(6,)))
    c.key(330, ease='smooth', **{**turned(s, (-2, 0, 0), (-4, 0, 0)), **ears(back=-6, turn=(0, 0))})  # set down, and he looks at you at last
    c.key(384, ease='smooth', **{**turned(s, (0, 2, 0), (-2, 3, 2)), **ears(back=-4, turn=(2, -4))})
    c.key(430, ease='smooth', **{**turned(s, (-3, 8, 0), (-1, 6, 2)), **ears(back=-4, turn=(16, 2))})

    def life(f, ch):
        u = f / n
        breath = wander(u, 9, seed=0.4)
        ch.add('loin', (-0.5 * breath, 0.0, 0.0))
        ch.add('spine', (-1.0 * breath, 0.0, 0.0))
        ch.add('chest', (-0.8 * breath, 0.0, 0.5 * sin(tau * 2 * u)))
        ch.add('head', (1.6 * breath, 0.0, 0.0))
        ch.add('hips_rot', (0.0, 0.8 * sin(tau * u + 0.6), 0.7 * sin(tau * 2 * u)))
        for at, who, big in ((0.13, 'R', 1.0), (0.17, 'R', 0.7), (0.77, 'L', 1.0), (0.93, 'R', 0.8)):  # an ear flicked at something behind him
            t = (u - at) / 0.02
            if 0.0 < t < 1.0:
                m = 1.0 if who == 'L' else -1.0
                ch.add('ear' + who, (-10.0 * big * sin(tau * t / 2), 34.0 * m * big * sin(tau * t / 2), 0.0))
        lift = sum(max(0.0, sin(tau * (u - at) / 0.09 / 2)) if at < u < at + 0.09 else 0.0 for at in (0.06, 0.27, 0.72, 0.86))  # the tail's tip lifted and laid down
        n7 = np.arange(7) / 6.0
        ch.add('tailup', 34.0 * lift * n7 ** 3)
        ch.add('tailto', 5.0 * sin(tau * 2 * u) * n7 ** 2 + 16.0 * lift * n7 ** 3)
    c.layer(life)
    for limb in ('handL', 'footL', 'footR'):
        c.plant(limb, 0, n)
    c.plant('handR', 0, 170)
    c.plant('handR', 331, n)
    return c


def gait(name, frames, stride, duty, phases, lifts, life, fold=(55.0, 45.0), wide=0.0, blades=16.0, splay=0.35, meta=0.0):
    """Four paws through a cycle: `phases` when each lands, `lifts` how high the fore and the hind swing; `life` the trunk's and the tail's. The
    shoulder blade swings with its paw, the paw folds under as it is carried, its toes spread as it takes his weight."""
    def make(sk, mod):
        b, r = mod.base(sk), rest(mod, sk)
        c = Clip(name, frames, loop=True, stride=stride, base=dict(b, **{k: r[k] for k in ('tailup', 'tailto')}))
        halves = [stride * d / 2 for d in duty]

        def legs(f, ch):
            u = (f / frames) % 1.0
            for s, m in (('L', 1.0), ('R', -1.0)):
                dz, dy, sw = step(u - phases['hand' + s], duty[0], halves[0], lifts[0])
                carried = sin(np.pi * sw) ** 1.3
                ch['hand' + s] = np.asarray(b['hand' + s], float) + [-0.010 * m * carried, dy, dz]
                ch['hand' + s + '_rot'] = (fold[0] * carried, 0.0, 0.0)
                ch['curl' + s] = (26.0 * carried,)
                ch['clav' + s] = (-blades * dz / halves[0], 0.0, 3.0 * m * cos(np.pi * dz / halves[0] / 2))
                dz, dy, sw = step(u - phases['foot' + s], duty[1], halves[1], lifts[1])
                carried = sin(np.pi * sw) ** 1.3
                ch['foot' + s] = np.asarray(b['foot' + s], float) + [wide * m, dy, dz]
                ch['foot' + s + '_rot'] = (fold[1] * carried, 0.0, 0.0)
                ch['htoe' + s] = (24.0 * carried, 0.0, 0.0)
                ch['meta' + s] = np.asarray(b['meta' + s], float) + meta * carried
                ch['knee' + s] = np.asarray(b['knee' + s], float) + [splay * m, 0.0, 0.0]
            life(u, ch)
        c.layer(legs)
        c.layer(reachable(mod, sk))
        marks = {}
        for limb in CONTACTS:
            start = phases[limb] * frames
            a, e = int(np.ceil(start)) + 1, int(np.floor(start + duty[limb.startswith('foot')] * frames)) - 1
            if e > a:
                c.plant(limb, a, e)
            marks[limb] = int(round(start)) % frames
        c.mark(**marks)
        return c
    return make


def _walk_life(u, ch):
    """Slow and solemn: his haunches and his shoulders swing against each other, his head level and a little high, nodding with each forepaw; the
    tail straight up, a slow sway climbing it and its bent tip swinging late."""
    a = tau * u
    ch.add('hips', (0.007 * sin(a), -0.010 + 0.004 * cos(2 * a + 0.5), 0.0))
    ch.add('hips_rot', (0.0, 3.4 * sin(a), 3.0 * sin(a + 0.4)))
    ch.add('loin', (0.0, -1.8 * sin(a), -1.2 * sin(a + 0.4)))
    ch.add('spine', (0.0, -2.0 * sin(a), -1.0 * sin(a + 0.6)))
    ch.add('chest', (0.8 * cos(2 * a), -2.8 * sin(a + 0.3), -2.6 * sin(a + 0.8)))
    ch.add('neck', (-6.0 - 1.4 * cos(2 * a + 0.6), 2.2 * sin(a + 0.6), 1.4 * sin(a + 0.8)))
    ch.add('head', (4.0 + 1.5 * cos(2 * a + 1.0), 1.4 * sin(a + 0.9), 1.0 * sin(a + 1.1)))
    for k, v in ears(back=-4.0 + 2.0 * sin(a), turn=(6.0 * sin(a + 1.0), 6.0 * sin(a + 2.4))).items():
        ch.add(k, v)
    n = np.arange(7) / 6.0
    ch.add('tailup', -7.0 * n * abs(sin(a - 1.6)))
    ch['tailto'] = np.asarray(ERECT[1], float) + 14.0 * n ** 2 * np.sin(a - 2.2 * n)
    ch.add('hips', (0.0, 0.0, 0.0))
    for i in range(1, 8):  # (upright, a sway is a roll of each bone, not a swing about the upright)
        ch.add(f'tail{i}', (0.0, 0.0, 2.6 * sin(a - 0.5 * i)))


def _run_life(u, ch):
    """The gallop: the back folds as the hind paws come up past the fore, then throws him out long; his neck takes up the pitch of it so that his
    head goes level; ears half back, the tail out behind him, rising and falling late."""
    a = tau * u
    fold = cos(a - tau * 0.95)  # (+1 gathered, the hind paws reaching under his chest; -1 stretched, the forepaws reaching to land)
    ch.add('hips', (0.0, -0.030 + 0.016 * sin(a + 0.9), 0.0))
    ch.add('hips_rot', (-9.0 * fold, 0.0, 1.5 * sin(a)))
    ch.add('loin', (9.0 * fold, 0.0, 0.0))
    ch.add('spine', (7.0 * fold, 0.0, 0.0))
    ch.add('chest', (4.0 * fold, 0.0, -1.5 * sin(a)))
    ch.add('neck', (-8.0 * fold + 4.0, 0.0, 0.0))
    ch.add('head', (-2.0 * fold - 4.0, 0.0, 0.0))
    ch.add('jaw', (4.0, 0.0, 0.0))
    for k, v in {**ears(back=24.0 + 4.0 * fold, flat=10.0), **whiskers(-10)}.items():
        ch.add(k, v)
    n = np.arange(7)
    ch['tailup'] = np.asarray(STREAMS[0], float) + 14.0 + 16.0 * np.sin(a + 0.6 - 0.55 * n) * (0.4 + 0.1 * n)
    ch['tailto'] = np.asarray(STREAMS[1], float) + 5.0 * np.sin(a - 0.6 * n) * (0.3 + 0.15 * n)


walk = gait('walk', 44, 0.44, (0.62, 0.62), {'footL': 0.0, 'handL': 0.22, 'footR': 0.5, 'handR': 0.72}, (0.045, 0.045), _walk_life, wide=0.0, splay=0.2)
run = gait('run', 17, 1.25, (0.26, 0.24), {'footL': 0.0, 'footR': 0.08, 'handL': 0.42, 'handR': 0.50}, (0.085, 0.080), _run_life,
           fold=(75.0, 60.0), wide=0.022, blades=22.0, splay=0.7, meta=14.0)


def turn(sk, mod):
    """Round on the spot to his left, the diagonal pairs stepping in turn, his head already looking where he goes and his tail swung wide behind: a
    cycle turns him 0.7 rad; the game runs it backward for a turn to the right."""
    frames, stride, duty = 38, 0.7, 0.62
    b, r = mod.base(sk), rest(mod, sk)
    c = Clip('turn', frames, loop=True, stride=stride, base=dict(b, **{k: r[k] for k in ('tailup', 'tailto')}))
    half = stride * duty / 2
    phases = {'handL': 0.0, 'footR': 0.06, 'handR': 0.5, 'footL': 0.56}

    def legs(f, ch):
        u = f / frames
        for s, m in (('L', 1.0), ('R', -1.0)):
            for limb, lift in (('hand', 0.04), ('foot', 0.04)):
                ang, dy, sw = step(u - phases[limb + s], duty, half, lift)
                p = np.asarray(b[limb + s], float) * [1.35 if limb == 'hand' else 1.15, 1.0, 0.92]
                ch[limb + s] = np.array([p[0] * np.cos(ang) + p[2] * np.sin(ang), p[1] + dy, -p[0] * np.sin(ang) + p[2] * np.cos(ang)])
                ch[limb + s + '_rot'] = (34.0 * sin(np.pi * sw), np.degrees(ang), 0.0)
            ch['knee' + s] = np.asarray(b['knee' + s], float) + [0.3 * m, 0.0, 0.0]
        a = tau * u
        ch.add('hips', (0.0, -0.012 + 0.003 * sin(2 * a), 0.0))
        ch.add('loin', (0.0, 3.0 + 1.5 * sin(a), 0.0))
        ch.add('chest', (0.0, 4.0 + 2.0 * sin(a), 2.0 * sin(a)))
        ch.add('neck', (-3.0, 13.0 + 2.0 * sin(a), 0.0))
        ch.add('head', (2.0, 10.0, 3.0 + 2.0 * sin(a)))
        ch.add('tailup', -10.0 * np.arange(7) / 6.0)
        for i in range(1, 8):
            ch.add(f'tail{i}', (0.0, 0.0, -4.0 + 3.0 * sin(a - 0.5 * i)))  # left behind by the turn
    c.layer(legs)
    c.layer(reachable(mod, sk))
    c.mark(**{limb: int(round(phases[limb] * frames)) % frames for limb in CONTACTS})
    return c


def _struck(name, frames, away, **at_peak):
    """Struck, he goes off sideways with his back up: thrown `away` (which side: +1 his left) onto stiff legs with his back arched, his tail on end
    and his fur up, the ears flat; two short hops of it, and let down. The paws step out and home again."""
    def make(sk, mod):
        r = rest(mod, sk)
        c = Clip(name, frames, base=dict(mod.base(sk), **{k: r[k] for k in ('tailup', 'tailto')}))
        c.key(0, **r)
        up = dict(r, hips=(0.030 * away, 0.018, 0.010), hips_rot=(-13, 7 * away, 0), loin=(12, -3 * away, 0), spine=(14, -5 * away, 0), chest=(8, -6 * away, 0),
                  neck=(-4, -10 * away, 0), head=(-8, -8 * away, -5 * away), jaw=(20, 0, 0), morph_bristle=(0.9,), **tail(ERECT, up=2, curl=-20 * away),
                  **ears(back=36, flat=32), **whiskers(-12))
        for k, v in at_peak.items():
            up[k] = np.asarray(up.get(k, (0, 0, 0)), float) + v
        for limb in CONTACTS:
            up[limb] = r[limb] + [0.030 * away, 0.0, 0.03 if limb.startswith('foot') else -0.02]
        lead = [limb for limb in CONTACTS if limb.endswith('L' if away > 0 else 'R')]
        c.key(4, ease='out', **{k: v for k, v in up.items() if k not in CONTACTS})
        for limb in CONTACTS:
            at = 0 if limb in lead else 2
            c.key(at + 1, ease='smooth', **{limb: r[limb] + [0.012 * away, 0.018, 0.0], limb + '_rot': (18, 0, 0)})
            c.key(at + 4, ease='smooth', **{limb: up[limb], limb + '_rot': (0, 0, 0)})
            c.plant(limb, at + 5, frames - 11 + at)
            c.key(frames - 10 + at, ease='smooth', **{limb: up[limb], limb + '_rot': (0, 0, 0)})
            c.key(frames - 7 + at, ease='smooth', **{limb: (np.asarray(up[limb]) + r[limb]) / 2 + [0, 0.014, 0], limb + '_rot': (14, 0, 0)})
            c.key(frames - 4 + at, ease='smooth', **{limb: r[limb], limb + '_rot': (0, 0, 0)})
        still = {k: v for k, v in up.items() if k not in CONTACTS and not k.endswith('_rot') or k == 'hips_rot'}
        c.key(9, ease='smooth', **dict(still, hips=np.asarray(up['hips']) + [0.004 * away, 0.008, 0.0], jaw=(12, 0, 0)))
        half = {k: r[k] + (np.asarray(v, float) - r[k]) * 0.45 for k, v in still.items()}
        c.key(int(frames * 0.66), ease='smooth', **half)
        c.key(frames, ease='smooth', **{k: r[k] for k in still}, **{limb: r[limb] for limb in CONTACTS})
        lag(c, 0.7)
        return c.layer(reachable(mod, sk))
    return make


hurt_front = _struck('hurt_front', 26, 1.0, hips=(0.0, 0.0, -0.030), neck=(-12, 0, 0), head=(-6, 0, 0))
hurt_back = _struck('hurt_back', 26, -1.0, hips=(0.0, 0.0, 0.020), neck=(-8, 34, 0), head=(0, 26, 0))  # (his head whipped round to see what it was)
hurt_left = _struck('hurt_left', 26, -1.0, neck=(0, -4, 0), head=(-4, 10, 0))
hurt_right = _struck('hurt_right', 26, 1.0, neck=(0, 4, 0), head=(-4, -10, 0))
MAKES = {'idle': idle, 'walk': walk, 'run': run, 'turn': turn, 'hurt_front': hurt_front, 'hurt_back': hurt_back, 'hurt_left': hurt_left, 'hurt_right': hurt_right}


def _rest_of(sk, mod):
    import cats_of_ulthar_blows as blows
    import cats_of_ulthar_fall as fall
    return {**fall.MAKES, **blows.MAKES}


def one(name, sk, mod):
    """One of his clips, made (to look at while it is keyed)."""
    if name in MAKES:
        return MAKES[name](sk, mod)
    return _rest_of(sk, mod)[name](sk, mod).layer(reachable(mod, sk))


def clips(sk, mod):
    return [one(name, sk, mod) for name in (*MAKES, *_rest_of(sk, mod))]
