"""
What every clip of the being of Ib is keyed with (docs/creature_models/being_of_ib.md): the channels it carries, poses put down with the
trunk's joints coming late one after another, the platter put away into the belly and brought out of it, the flames' lick and lean, the
small life under every blow (the lips working without a sound, the eyes going each its own way, the ears folding), the foot rolled over its
ball, and the feet left where they stood while the simulation carries the body. Its clips are being_of_ib_clips.py, _blows.py, _dance.py
and _fall.py; the channels are being_of_ib_hold.py's and jointed.py's.
"""

from __future__ import annotations

import json
import os
from math import cos, pi, radians, sin, tau

import numpy as np

from biped_blow import point
from keykit import _sample

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['being_of_ib']
MOVES = GAME['moves']
TRUNK = ('hips', 'hips_rot', 'spine', 'chest', 'neck', 'head')
SMALL = ('neck_at', 'head_at', 'jaw', 'lipU', 'lipD', 'lipU_at', 'lipD_at', 'eyeL', 'eyeR', 'earL', 'earR', 'ear2L', 'ear2R', 'scapL', 'scapR', 'toeL',
         'toeR', 'plate_rot', 'flame0', 'flame1', 'flame2')
FACE4 = ('faceL', 'faceR', 'aimL', 'aimR')
ONES = ('curlL', 'curlR', 'spreadL', 'spreadR', 'thumbL', 'thumbR', 'pressL', 'pressR')
CARRIED = ('hips', 'plate', 'rideP', 'gripL', 'gripR', 'rideL', 'rideR', 'handL', 'handR', 'elbowL', 'elbowR', 'wristL', 'wristR', 'curlL', 'curlR',
           'footL', 'footR', 'kneeL', 'kneeR')
FELT = ('full', 'empty', 'pout', 'bulge', 'slump', 'stowed', 'flameout', 'flare')
LATE = {'spine': 1, 'chest': 2, 'neck': 3, 'head': 4, 'neck_at': 2, 'head_at': 3, 'scapL': 1, 'scapR': 1, 'earL': 5, 'earR': 6, 'ear2L': 8, 'ear2R': 9,
        'jaw': 3, 'lipU': 4, 'lipD': 5, 'curlL': 3, 'curlR': 3, 'wristL': 2, 'wristR': 2}  # how many frames behind the hips each comes
IN_BELLY = np.array([0.0, 1.05, -0.03])  # where the platter's speck lies, put away


def smooth(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def hermite(s, p0, p1, m0, m1):
    s2, s3 = s * s, s * s * s
    return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * m1


def bump(f, at, rise, fall):
    """A twitch: none before `at`, up in `rise` frames, gone in `fall` more."""
    if f <= at or f >= at + rise + fall:
        return 0.0
    return smooth((f - at) / rise) if f < at + rise else smooth(1.0 - (f - at - rise) / fall)


def envelope(f, n, edge=9):
    """A one-shot's small life faded in over its first frames and out over its last: none where it meets the carried pose."""
    return smooth(f / edge) * smooth((n - f) / edge)


def rest(b):
    """Every channel its clips key, as it is carried: a clip's first key and its last."""
    out = {k: np.zeros(3) for k in (*TRUNK, *SMALL, 'footL_rot', 'footR_rot')}
    out.update({k: np.zeros(4) for k in FACE4})
    out.update({k: np.zeros(1) for k in ONES})
    out.update({'morph_' + k: np.zeros(1) for k in FELT})
    out.update({k: np.asarray(b[k], float).copy() for k in CARRIED})
    out['morph_flare'] = np.asarray(b['morph_flare'], float).copy()
    return out


def put(c, f, ease='smooth', late=1.0, **keys):
    """A pose keyed at frame `f`, its trunk's joints and its small parts each a little behind (LATE, `late` of it): nothing arrives at once."""
    for k, v in keys.items():
        c.key(min(c.frames, f + int(round(late * LATE.get(k, 0)))), ease=ease, **{k: v})
    return c


def begin(c, r):
    c.key(0, **r)
    return c


def end(c, r):
    """The carried pose at the clip's last frame (and, so nothing late is cut short, every channel there together)."""
    c.key(c.frames, ease='smooth', **r)
    return c


# The platter put away, and brought out: drawn to the belly on its edge, pressed into the jelly, and the paws left lying on the place.
def _on_belly(s, out=0.0):
    m = 1.0 if s == 'L' else -1.0
    return {'hand' + s: np.array([0.235 * m, 1.055, 0.115 + out]), 'face' + s: np.array([-0.35 * m, 0.0, -1.0, 1.0]), 'elbow' + s: np.array([0.85 * m, -0.45, -0.35]),
            'curl' + s: (16.0,), 'wrist' + s: (30.0, 10.0, 0.0)}


LAID = {'L': ((0.105, 1.245, 0.150), (0.085, 1.165, 0.080)), 'R': ((-0.105, 1.205, 0.140), (-0.085, 1.150, 0.080))}  # each palm's place on its breast, and on its belly, as made
FACES = np.array([0.0, -0.50, 0.866])  # the way the skin faces there


def pressed(c, mod, sk, when, low=lambda f: 0.0):
    """A layer (the last to move the trunk): both palms laid flat on its own breast (`low` 1: on its belly), going with its lean and its
    swelling, by `when(f)` of the way."""
    from rig import qrot
    chest = sk.index('chest')

    def layer(f, ch):
        w = when(f)
        if w <= 0.0:
            return
        rot, pos, _ = mod.solve(sk, ch)
        wq, wp = sk.world(rot, pos)
        out = qrot(wq[chest], FACES)
        swell = 0.012 + 0.040 * min(1.0, float(ch.v('morph_full')[0])) - 0.024 * min(1.0, float(ch.v('morph_empty')[0]))
        for s in 'LR':
            breast, belly = (np.array(v) for v in LAID[s])
            at = wp[chest] + qrot(wq[chest], breast + (belly - breast) * low(f) - sk.head[chest]) + out * swell
            ch['aim' + s] = np.append(at, w)
            ch['face' + s] = np.append(-out, w)
    c.layer(layer)


def between(a, b, c, d):
    """0 before `a`, 1 from `b` to `c`, 0 after `d`."""
    return lambda f: smooth((f - a) / (b - a)) * smooth((d - f) / (d - c))


def stow(c, r, f0, f1):
    """The platter put away from frame `f0`: gone by `f1`, both paws pressing the place."""
    mid = f0 + int(round(0.5 * (f1 - f0)))
    c.key(f0, plate=r['plate'], plate_rot=r['plate_rot'], morph_stowed=(0.0,), morph_flare=r['morph_flare'], gripL=(1.0,), gripR=(1.0,))
    c.key(mid, ease='smooth', plate=(0.0, 1.0, 0.30), plate_rot=(-34.0, 0.0, 0.0), morph_stowed=(0.12,), morph_flare=(0.0,), gripL=(1.0,), gripR=(1.0,))
    c.key(f1, ease='in', plate=IN_BELLY, plate_rot=(-60.0, 0.0, 0.0), morph_stowed=(1.0,), morph_flare=(0.0,), gripL=(0.0,), gripR=(0.0,))
    for s in 'LR':
        for k, v in _on_belly(s, 0.05).items():
            c.key(mid, ease='smooth', **{k: v})
        for k, v in _on_belly(s).items():
            c.key(f1, ease='smooth', **{k: v})


def bring_out(c, r, f0, f1):
    """The platter brought out again from frame `f0`, level before the belly by `f1`; between, the paws come back to the place and part."""
    mid = f0 + int(round(0.5 * (f1 - f0)))
    c.key(f0, ease='smooth', plate=IN_BELLY, plate_rot=(-60.0, 0.0, 0.0), morph_stowed=(1.0,), morph_flare=(0.0,), gripL=(0.0,), gripR=(0.0,))
    c.key(mid, ease='out', plate=(0.0, 1.0, 0.30), plate_rot=(-30.0, 0.0, 0.0), morph_stowed=(0.12,), morph_flare=(0.0,), gripL=(1.0,), gripR=(1.0,))
    c.key(f1, ease='smooth', plate=r['plate'], plate_rot=(0.0, 0.0, 0.0), morph_stowed=(0.0,), morph_flare=(0.75,), gripL=(1.0,), gripR=(1.0,))
    for s in 'LR':
        for k, v in _on_belly(s).items():
            c.key(f0, ease='smooth', **{k: v})
        for k, v in _on_belly(s, 0.05).items():
            c.key(mid, ease='smooth', **{k: v})
        c.key(f1, ease='smooth', **{k + s: r[k + s] for k in ('hand', 'face', 'elbow', 'curl', 'wrist')})


# The flames.
def lick(f, n=0, amp=1.0):
    """The flames' play on frame `f`: each on beats of its own (whole numbers a loop of `n` frames, so it closes): (turns, flare)."""
    def beat(rate, k):
        w = round(rate * n) / n if n else rate
        return sin(tau * w * f + k)
    out = {}
    for k, name in enumerate(('flame0', 'flame1', 'flame2')):
        a = amp * (1.0 if k == 0 else 1.5)
        out[name] = a * np.array([4.2 * beat(0.061 + 0.013 * k, 1.7 * k) + 2.4 * beat(0.113 + 0.017 * k, 0.6 + k),
                                  7.0 * beat(0.047 + 0.011 * k, 2.2 * k),
                                  4.6 * beat(0.071 + 0.009 * k, 0.9 + 2.1 * k) + 2.2 * beat(0.127 + 0.012 * k, 1.3 * k)])
    return out, amp * (0.10 * beat(0.083, 0.4) + 0.07 * beat(0.139, 2.0))


def lean(ch, v, most=62.0, gain=640.0):
    """The flames drawn back from the way the dish goes (`v` metres a frame, the model's frame), and drawn long by it."""
    turn = np.clip(np.array([-v[2] * gain, 0.0, v[0] * gain]), -most, most)
    for k, name in enumerate(('flame0', 'flame1', 'flame2')):
        ch.add(name, turn * (1.0 - 0.08 * k))
    ch.add('morph_flare', (min(0.6, 5.0 * max(0.0, -v[1]) + 2.0 * float(np.hypot(v[0], v[2]))),))


def keyed(c, name, f):
    """A channel as the clip's keys have it on frame `f` (no layers)."""
    keys = c.keys.get(name)
    if not keys:
        return np.asarray(c.base.get(name, 0.0), float)
    return np.asarray(_sample(sorted(keys, key=lambda k: k[0]), min(max(f, 0.0), c.frames), 0), float)


CHEST_AT = np.array([0.0, 1.248, -0.15])  # the chest's joint as it is carried: what the platter rides


def turned(v, deg):
    """`v` turned about the upright by `deg` (to its left more than none)."""
    a = radians(deg)
    return np.array([v[0] * cos(a) + v[2] * sin(a), v[1], -v[0] * sin(a) + v[2] * cos(a)])


def borne(c, f):
    """Where the platter's middle is on frame `f` as the clip's keys have it, taken round by the trunk's turn."""
    p = keyed(c, 'plate', f)
    yaw = sum(float(keyed(c, k, f)[1]) for k in ('hips_rot', 'spine', 'chest'))
    round_ = CHEST_AT + turned(p - CHEST_AT, yaw) + keyed(c, 'hips', f)
    return p + float(np.ravel(keyed(c, 'rideP', f))[0]) * (round_ - p)


PLACES = ('hips', 'plate', 'hand', 'elbow', 'aim', 'face', 'knee', 'foot')  # the channels that are places or ways (the rest: turns)
SAME = ('wrist', 'curl', 'spread', 'thumb', 'press', 'grip', 'ride')  # (as they are, on either side)


def mirrored(keys):
    """A pose's keys for the other side: left for right, every place and turn mirrored."""
    out = {}
    for k, v in keys.items():
        side = k[-1] if k[-1] in 'LR' and k != 'morph_swayL' and k != 'morph_swayR' else ''
        name = k[:-1] + ('R' if side == 'L' else 'L') if side else k
        stem = k[:-1] if side else k
        v = np.array(v, float)
        if k.startswith('morph_') or stem in SAME or stem == 'rideP':
            pass
        elif stem in PLACES or stem.endswith('_at'):
            v[0] = -v[0]
        else:
            v[1:3] = -v[1:3]
        out[name] = v
    return out


def carried(window, distance):
    """How far the simulation has carried the body by frame f of a move (metres ahead)."""
    w0, w1 = window
    return lambda f: distance * min(1.0, max(0.0, (f - w0) / max(1, w1 - w0)))


def burning(c, move=None):
    """A one-shot's layer: the flames licking (faded at its ends), leaning from the dish's way and from the body's carry (`move`: the move's
    own {'window', 'distance'})."""
    n = c.frames
    go = carried(move['window'], move['distance']) if move else (lambda f: 0.0)

    def layer(f, ch):
        turns, up = lick(f + 40.0)
        e = envelope(f, n, 6)
        for k, v in turns.items():
            ch.add(k, e * v)
        ch.add('morph_flare', (e * up,))
        v = (borne(c, f) - borne(c, f - 3)) / 3.0
        v = v + [0.0, 0.0, (go(f) - go(f - 3)) / 3.0]
        lean(ch, e * v)
    return layer


# The small life under a blow.
def alive(n, amp=1.0, seed=0.0, lips=1.0):
    """A one-shot's layer: the lips work without a sound, each eye wanders its own way, the ears fold and stand, the trunk is never still."""
    def layer(f, ch):
        e = amp * envelope(f, n)
        s = f / 60.0
        ch.add('lipU', (e * lips * 6.0 * sin(tau * 1.9 * s + seed), 0.0, e * lips * 2.0 * sin(tau * 1.3 * s)))
        ch.add('lipD', (e * lips * 7.0 * sin(tau * 2.3 * s + 1.0 + seed), 0.0, 0.0))
        ch.add('jaw', (e * lips * (1.0 + 1.4 * sin(tau * 1.1 * s + seed)), 0.0, 0.0))
        ch.add('eyeL', (e * 5.0 * sin(tau * 0.8 * s + 0.4 + seed), e * 9.0 * sin(tau * 0.63 * s + seed), 0.0))
        ch.add('eyeR', (e * 5.0 * sin(tau * 0.7 * s + 2.0 + seed), e * 9.0 * sin(tau * 0.51 * s + 1.7 + seed), 0.0))
        for side, m, k in (('L', 1.0, 0.0), ('R', -1.0, 1.9)):
            fold = 7.0 * sin(tau * 0.9 * s + k + seed)
            ch.add('ear' + side, (0.0, e * m * fold, e * m * 3.0 * sin(tau * 0.7 * s + k)))
            ch.add('ear2' + side, (0.0, e * m * 9.0 * sin(tau * 0.9 * s + k - 0.7 + seed), 0.0))
        ch.add('spine', (e * 0.7 * sin(tau * 0.8 * s), 0.0, e * 0.9 * sin(tau * 0.6 * s + seed)))
        ch.add('neck', (e * 1.2 * sin(tau * 0.9 * s + 0.8), e * 1.0 * sin(tau * 0.7 * s), e * 1.2 * sin(tau * 0.6 * s + seed - 0.6)))
    return layer


def ears(fold, up=0.0, late=0.35):
    """The ears laid back along the head (`fold` degrees; less than none: spread to the front) and raised by `up`."""
    out = {}
    for s, m in (('L', 1.0), ('R', -1.0)):
        out['ear' + s] = np.array([0.0, m * fold, m * up])
        out['ear2' + s] = np.array([0.0, m * fold * (0.5 + late), m * up * 0.4])
    return out


# The feet.
def rolled(mod, s, pitch):
    """How far the ankle goes from its rest when the foot is pitched: about its ball with the heel lifted (more than none), about its heel
    with the toes lifted (less)."""
    j = mod.J[s]
    a = np.asarray(j['ankle'], float)
    pivot = np.array([a[0], 0.0, j['ball'][2] if pitch >= 0 else a[2] - 0.05])
    d = a - pivot
    t = radians(pitch)
    turned = np.array([d[0], d[1] * cos(t) - d[2] * sin(t), d[1] * sin(t) + d[2] * cos(t)])
    return turned - d


def travel(c, mod, window, distance, steps):
    """While the simulation carries the body `distance` metres ahead over `window`, each foot stays where it stood until its step in `steps`
    {'L': [(lift, land, height, where it lands: metres ahead of its home once the carry is done)]}, swung through the air heel first off, and
    is planted between. A foot comes home by its last step."""
    go = carried(window, distance)
    total = distance

    def where(s, f):
        """The foot's ground offset from its home in the model's frame, its lift, how far through a step it is."""
        stood, at = 0.0, None  # (in the world: metres ahead of its first home)
        for lift, land, height, ahead in steps.get(s, ()):
            to = total + ahead
            if f >= land:
                stood = to
            elif f > lift:
                t = (f - lift) / (land - lift)
                at = (stood + (to - stood) * smooth(t), height * sin(pi * t) ** 1.1, t)
                break
            else:
                break
        w, up, t = at if at else (stood, 0.0, 0.0)
        return w - go(f), up, t

    def layer(f, ch):
        for s in 'LR':
            off, up, t = where(s, f)
            pitch = 30.0 * sin(pi * min(1.0, t * 1.45)) if 0.0 < t < 0.69 else (-9.0 * sin(pi * (t - 0.69) / 0.31) if t >= 0.69 else 0.0)
            ch.add('foot' + s, rolled(mod, s, pitch) + [0.0, up, off])
            ch.add('foot' + s + '_rot', (pitch, 0.0, 0.0))
            ch.add('toe' + s, (-0.5 * pitch, 0.0, 0.0))
    c.layer(layer)
    w0, w1 = window
    for s in 'LR':
        still = 0
        for lift, land, *_ in [*steps.get(s, ()), (c.frames, c.frames, 0, 0)]:
            for a, b in ((still, min(lift, w0)), (max(still, w1 + 1), lift)):
                if b - a > 2 and not (a < w1 and b > w0):
                    c.plant('ball' + s, a, b)
            still = land + 1


def stand(c):
    """Both feet where they stand, the whole clip."""
    for s in 'LR':
        c.plant('ball' + s, 0, c.frames)


def bring(mod, sk, keys, anchor, target, most=0.2, rise=0.4, rounds=5, by='hips'):
    """`keys` with `by` (the hips) carried up to `most` metres from where the keys had it so that `anchor` comes to `target`: across the
    ground, and up or down `rise` of the way."""
    out = dict(keys)
    start = np.asarray(out.get(by, (0.0, 0.0, 0.0)), float)
    for _ in range(rounds):
        miss = (np.asarray(target, float) - point(mod, sk, out, anchor)) * [1.0, rise, 1.0]
        if np.linalg.norm(miss) < 0.006:
            break
        go = np.asarray(out[by], float) + miss - start
        d = float(np.linalg.norm(go))
        out[by] = start + go * min(1.0, most / max(d, 1e-6))
    return out


def in_reach(mod, sk):
    """Every clip's layer: each ankle kept within its leg's length of its hip, met as near as the leg can."""
    from rig import euler, qrot
    lim = mod.limbs(sk)
    hips = sk.index('hips')
    far = {s: 0.992 * (lim.length['thigh' + s] + lim.length['shin' + s]) for s in 'LR'}

    def layer(f, ch):
        at = sk.head[hips] + ch.v('hips')
        turn = euler(*ch.v('hips_rot'))
        for s in 'LR':
            hip = at + qrot(turn, sk.offset(sk.index('thigh' + s)))
            d = ch.v('foot' + s) - hip
            n = float(np.linalg.norm(d))
            if n > far[s]:
                ch['foot' + s] = hip + d * (far[s] / n)
    return layer
