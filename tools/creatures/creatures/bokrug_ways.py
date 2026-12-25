"""
How Bokrug's clips are keyed, and what never stops in him (docs/creature_models/bokrug.md). He is eleven metres long: a pose begins at his
hips and passes out both ways from them, along the neck to the jaws and down the tail to its tip, each part a little after the one that
carries it (LAG). As the idol he breathes slowly and little; woken, the throat works, the fin ripples and the tail sculls.

    told(...)               a clip begun in one of his two carriages
    strung(c, beats)        a clip's beats, each pose laid over how he is carried: [(frame, ease, how late, pose)]
    tail(side=, lift=)      the tail's turns from its root to its end; fins(up) the fin raised or laid by a share
    swum(ch, a, ...)        a wave run down the tail from the hips
    paced(u, duty, half)    where a foot is along its stride; lifted(ch, ...) how it is carried through the air
    treads(c, mod, falls)   where each foot falls, on the ground, while the game carries him over it
    spun(ch, mod, c, yaw)   the whole of him turned about the middle of the ground he stands on
    lived(c, mod)           the breath, the throat, the tail and the fin laid under a clip; blinks(c, ...) the eyes drawn in and out
    shaken(c, a, b)         a shudder of the whole of him, growing
    reachable(mod, sk)      no foot further from its shoulder or its hip than its leg is long
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np

from keykit import Channels, Clip
from motion import wander
from rig import euler, qrot

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['bokrug']
MOVES = GAME['moves']
CONTACTS = ('handL', 'handR', 'footL', 'footR')
TAIL = tuple(f'tail{k}' for k in range(1, 9))
FIN = tuple(f'fin{k}' for k in range(1, 11))
LAG = {'hips': 0, 'hips_rot': 0, 'spine': 1, 'chest': 2, 'neck': 3, 'nape': 4, 'head': 5, 'jaw': 5, 'clavL': 2, 'clavR': 3,
       **{n: 1 + 1.5 * k for k, n in enumerate(TAIL)}, **{n: 2 + 0.8 * k for k, n in enumerate(FIN)}}


def smooth(a, b, v):
    t = min(1.0, max(0.0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)


# ---- his poses

def told(name, sk, mod, frames, stage, **more):
    """A clip begun as he is carried in the phase `stage`; a clip both phases have is named for the second (`<name>@1`)."""
    c = Clip(name, frames, base=mod.base(sk, stage=stage), **more)
    c.stage = stage
    c.onward = np.array([0.0, 0.0, mod.ONWARD[stage]])
    return c


def tail(side=(0.0, 0.0), lift=(0.0, 0.0)):
    """The tail turned: how far each bone goes to his right (+) and up (+), from the first bone's to the last's, degrees."""
    share = np.linspace(0.0, 1.0, len(TAIL))
    return {n: np.array([lift[0] + (lift[1] - lift[0]) * s, side[0] + (side[1] - side[0]) * s, 0.0]) for n, s in zip(TAIL, share)}


_FOLD = {}


def fins(up, front=1.0, back=1.0):
    """The fin raised by a share of the way from laid flat to standing (less than nought: laid down), its fore end by `front` of it and its
    hind end by `back`."""
    if not _FOLD:
        import bokrug
        _FOLD.update(bokrug.folded(1.0))
    return {n: -up * (front + (back - front) * k / (len(FIN) - 1)) * _FOLD[n] for k, n in enumerate(FIN)}


def shapes(**by):
    return {'morph_' + n: np.array([float(v)]) for n, v in by.items()}


def home(c, name):
    return np.atleast_1d(np.asarray(c.base.get(name, np.zeros(1 if name.startswith('morph_') else 3)), float))


def strung(c, beats, start=None, end=None):
    """The clip's beats keyed, each value laid over how he is carried: from `start` (else as he is carried) through each pose to `end`."""
    used = sorted({k for *_, pose in beats for k in pose} | set(start or {}) | set(end or {}))
    c.key(0, **{k: home(c, k) + (start or {}).get(k, 0.0) for k in used})
    last = dict.fromkeys(used, 0)
    for frame, ease, late, pose in beats:
        for k, v in pose.items():
            at = min(max(frame + round(LAG.get(k, 0) * late), last[k] + 1), c.frames - 1)
            last[k] = at
            c.key(at, ease=ease, **{k: home(c, k) + np.atleast_1d(np.asarray(v, float))})
    c.key(c.frames, ease='smooth', **{k: home(c, k) + (end or {}).get(k, 0.0) for k in used})
    return c


# ---- the wave in him, and the ground under him

def swum(ch, a, root, tip, lag=0.6, hips=0.0):
    """A wave run down the tail: each bone swung `root` to `tip` degrees either way of straight behind, `lag` of the wave's turn after the
    one before it; `hips` how far the hips themselves are turned now."""
    was = hips
    for k, name in enumerate(TAIL):
        way = (root + (tip - root) * k / (len(TAIL) - 1)) * sin(a - lag * (k + 1))
        ch.add(name, (0.0, way - was, 0.0))
        was = way


def mirrored(s):
    return np.array([1.0, -1.0, -1.0]) if s == 'R' else np.ones(3)


def rolled(mod, c, s, pitch):
    """The wrist's place from where it stands, and the paw's and the toes' turns, with the heel of the forefoot raised `pitch` degrees over
    the toes, which stay where they are on the ground."""
    wrist, toes = (np.asarray(p, float) * ([1.0, 1.0, 1.0] if s == 'L' else [-1.0, 1.0, 1.0]) for p in mod.J['fore'][2:4])
    was = np.asarray(c.base[f'hand{s}_rot'], float)
    arm = toes - wrist
    go = qrot(euler(*was), arm) - qrot(euler(was[0] + pitch, was[1], was[2]), arm)
    return go, np.array([pitch, 0.0, 0.0]), np.array([-pitch, 0.0, 0.0])


SOLE = {'hand': ((0.03, -0.42, -0.20), (0.07, -0.42, 0.44), (0.15, -0.42, 1.04)),  # the underside of a foot from its wrist or its ankle (his left's): the
        'foot': ((-0.10, -0.36, 0.0), (0.40, -0.36, -0.35), (0.50, -0.36, 0.25))}  # heel, the toes' root and the claws of a fore; the heel and the claws of a hind


def standing_height(limb, turn, toes=0.0):
    """How high the wrist or the ankle of a foot turned `turn` (pitch, yaw, roll) stands with the lowest of its sole on the ground, its toes
    turned `toes` more."""
    m = 1.0 if limb.endswith('L') else -1.0
    q = euler(*turn)
    at = [np.array(p) * [m, 1.0, 1.0] for p in SOLE[limb[:4]]]
    if limb.startswith('hand'):
        root = at[1] + [0.0, 0.15, 0.0]  # (the toes' joint, over their sole)
        at[2] = root + qrot(euler(toes, 0.0, 0.0), at[2] - root)
    return -min(float(qrot(q, p)[1]) for p in at)


def aloft(s, high, leaving=0.0):
    """A forefoot in the air at `s` of its step: (how high the lowest of it is off the ground, the paw's pitch, the toes'). It leaves with its
    heel raised `leaving` degrees over its toes, is carried hanging, and is opened before it lands flat."""
    up = high * sin(pi * s) ** 1.15
    hang = min(1.0, high / 0.3)
    paw = leaving * smooth(0.55, 0.0, s) + 20.0 * hang * sin(pi * min(1.0, s / 0.8)) - 8.0 * hang * sin(pi * max(0.0, (s - 0.72) / 0.28))
    toes = -leaving * smooth(0.25, 0.0, s) + 15.0 * hang * sin(pi * min(1.0, s / 0.75)) - 14.0 * hang * sin(pi * max(0.0, (s - 0.62) / 0.38))
    return up, paw, toes


def lifted(ch, limb, s, high, leaving=0.0):
    """A foot at `s` of its step through the air: its own turns laid on its channels; how much higher than it stands its wrist or ankle is."""
    m = 1.0 if limb.endswith('L') else -1.0
    was = standing_height(limb, ch.v(limb + '_rot'), float(ch.v('toes' + limb[-1])[0]))
    up, paw, toes = aloft(s, high, leaving)
    if limb.startswith('hand'):
        ch.add(limb + '_rot', (paw, 0.0, 0.0))
        ch.add('toes' + limb[-1], (toes, 0.0, 0.0))
    else:  # (its toes point out from him: they hang by a roll)
        ch.add(limb + '_rot', (0.35 * paw, 0.0, -0.8 * m * paw))
    return up + standing_height(limb, ch.v(limb + '_rot'), float(ch.v('toes' + limb[-1])[0])) - was


def paced(u, duty, half):
    """A foot at `u` of its stride: (along, how far through its swing, else None). On the ground it goes back with it, evenly; in the air it is
    carried forward, slow to leave and quick through the middle."""
    u %= 1.0
    if u < duty:
        return half - 2 * half * u / duty, None
    s = (u - duty) / (1 - duty)
    speed = -2 * half / duty * (1 - duty)
    s2, s3 = s * s, s * s * s
    return (2 * s3 - 3 * s2 + 1) * -half + (s3 - 2 * s2 + s) * speed + (-2 * s3 + 3 * s2) * half + (s3 - s2) * speed, s


def carried_by(name):
    """How far the game has carried him over the ground by frame f of a blow, metres (combat.ts moves him evenly over the window)."""
    motion = MOVES[name].get('motion')
    if not motion:
        return lambda f: 0.0
    (a, b), far = motion['window'], motion['distance']
    return lambda f: far * min(1.0, max(0.0, (f - a) / (b - a)))


def treads(c, mod, falls=None, gone=None):
    """The feet where they fall. `falls`: {foot: [(leaves, lands, (out, ahead), turn, high)]}, each step's place on the ground in metres from
    where that foot stood when the clip began, the foot's own turn there (+ outward) and how high it is lifted on the way; `gone(f)` how far
    he has been carried by then. A foot that is down stays on its own ground, and is held to it while the game does not carry him."""
    gone = gone or (lambda f: 0.0)
    falls = falls or {}

    def layer(f, ch):
        for limb in CONTACTS:
            m = 1.0 if limb.endswith('L') else -1.0
            at, yaw = np.zeros(3), 0.0
            for leaves, lands, (out, ahead), turn, high in falls.get(limb, ()):
                goal = np.array([m * out, 0.0, ahead])
                if f >= lands:
                    at, yaw = goal, turn
                    continue
                if f > leaves:
                    u = (f - leaves) / (lands - leaves)
                    k = smooth(0.0, 1.0, u)
                    up = lifted(ch, limb, u, high)
                    at = at + (goal - at) * k + [m * 0.5 * high * sin(pi * u), up, 0.0]
                    yaw += (turn - yaw) * k
                break
            ch.add(limb, at - [0.0, 0.0, gone(f)])
            ch.add(limb + '_rot', (0.0, m * yaw, 0.0))
    c.layer(layer)
    for limb in CONTACTS:
        down = 0
        for leaves, lands, *_ in [*falls.get(limb, ()), (c.frames, c.frames, None)]:
            _held(c, limb, down, leaves, gone)
            down = lands
    return c


def _held(c, limb, down, leaves, gone):
    """The frames a foot is down and he is not carried over it: it is held to where it is (keykit.qa)."""
    still = [f for f in range(down, leaves + 1) if gone(f) == gone(down)]
    if len(still) > 2:
        c.plant(limb, still[0] + (1 if down else 0), still[-1])
    after = [f for f in range(down, leaves + 1) if gone(f) == gone(leaves)]
    if after and after[0] > still[-1] and len(after) > 2:
        c.plant(limb, after[0] + 1, after[-1])


def about(yaw, v):
    a = np.radians(yaw)
    return np.array([v[0] * cos(a) + v[2] * sin(a), v[1], -v[0] * sin(a) + v[2] * cos(a)])


def spun(ch, mod, yaw):
    """All of him turned `yaw` degrees to his left about the middle of the ground he stands on, his feet with him."""
    hips = np.asarray(mod.J['hips'], float)
    at = hips + ch.v('hips')
    ch['hips'] = about(yaw, at) - hips
    ch.add('hips_rot', (0.0, yaw, 0.0))
    for limb in CONTACTS:
        ch[limb] = about(yaw, ch.v(limb))
        ch.add(limb + '_rot', (0.0, yaw, 0.0))
    for pole in ('elbowL', 'elbowR', 'kneeL', 'kneeR'):
        ch[pole] = about(yaw, ch.v(pole))


LEGS = [(way + s, upper + s, lower + s) for s in 'LR' for way, upper, lower in (('hand', 'arm', 'fore'), ('foot', 'thigh', 'shin'))]


def reachable(mod, sk, c=None):
    """The clip's last layer: each foot within its leg's length of the shoulder or the hip that carries it, on every frame. Where a foot of the
    clip `c` is down, he gives to it: the whole of him is let down toward it by what it wants. One in the air comes nearer him instead."""
    lim = mod.limbs(sk)

    def wanting(ch):
        """Each foot out of reach: the way from it back to its shoulder or hip, metres."""
        rot, pos, _ = mod.solve(sk, Channels({k: np.asarray(v, float) for k, v in ch.items()}))
        _, wp = sk.world(rot, pos)
        out = {}
        for target, upper, lower in LEGS:
            away = np.asarray(ch.v(target), float) - wp[sk.index(upper)]
            far, most = float(np.linalg.norm(away)), 0.985 * (lim.length[upper] + lim.length[lower])
            if far > most:
                out[target] = away * (1.0 - most / far)
        return out

    def held(limb, f):
        """How much a foot is down: all of it while it stands, let go over the frames before it leaves and taken up as it lands."""
        return max([0.0, *(min(1.0, (f - a + 3) / 3 if a > 0 else 1.0, (b + 3 - f) / 3 if b < c.frames else 1.0) for on, a, b in c.contacts if on == limb)])

    def layer(f, ch):
        if c is not None:
            for _ in range(4):
                gives = [held(limb, f) * v for limb, v in wanting(ch).items()]
                if not gives or max(np.linalg.norm(g) for g in gives) < 1e-3:
                    break
                ch.add('hips', max(gives, key=np.linalg.norm))
        for limb, v in wanting(ch).items():
            ch[limb] = np.asarray(ch.v(limb), float) - v
    return layer


# ---- what never stops in him

def beat(c, f, period, seed, **more):
    """A slow uneven beat about `period` frames long: whole beats in a loop."""
    if c.loop:
        return wander((f % c.frames) / c.frames, max(1, round(c.frames / period)), seed, **more)
    return sin(tau * f / period + seed) * (0.86 + 0.14 * sin(tau * f / (period * 2.7) + 1.7 * seed))


def lived(c, share=None):
    """The breath in his flanks and his belly, the throat that pumps as a lizard's does between breaths, the tail's slow wave and, woken, the
    fin's ripple, laid under the clip `c`; `share(f)` lets it go or brings it up. A clip played once comes in as he is carried and ends so."""
    woken = bool(c.stage)
    slow, deep = (96, 1.0) if woken else (150, 0.7)

    def layer(f, ch):
        e = 1.0 if c.loop else smooth(0, 10, f) * smooth(c.frames, c.frames - 12, f)
        e *= share(f) if share else 1.0
        if e <= 0.0:
            return
        b = beat(c, f, slow, 0.4)
        late = beat(c, f - 9, slow, 0.4)
        ch['morph_breath'] = ch.v('morph_breath', (0.0,)) + e * deep * (0.5 + 0.5 * b)
        pump = max(0.0, beat(c, f, 31, 0.0)) ** 2 * (0.5 - 0.5 * b)  # (the throat goes while the flanks are still)
        ch['morph_pouch'] = ch.v('morph_pouch', (0.0,)) + e * (0.16 if woken else 0.10) * pump
        ch.add('hips', (0.010 * e * beat(c, f, 230, 1.3), 0.010 * e * deep * b, 0.0))
        ch.add('chest', (-0.7 * e * deep * b, 0.0, 0.5 * e * beat(c, f, 230, 1.3)))
        ch.add('neck', (0.5 * e * deep * late, 0.7 * e * beat(c, f, 230, 0.2), 0.0))
        ch.add('head', (0.6 * e * deep * late, 0.8 * e * beat(c, f - 12, 230, 0.2), 0.0))
        ch.add('jaw', (0.8 * e * (0.5 + 0.5 * late), 0.0, 0.0))
        for k, name in enumerate(TAIL):
            wave = beat(c, f - 11 * k, 190 if woken else 240, 2.2)
            ch.add(name, (0.0, (0.5 + 0.22 * k) * (1.0 if woken else 0.6) * e * wave, 0.0))
        for k, name in enumerate(FIN):
            ch.add(name, ((1.3 if woken else 0.5) * e * beat(c, f - 5 * k, 80, 0.7), 0.0, (1.7 if woken else 0.4) * e * beat(c, f - 6 * k, 96, 2.0)))
    c.layer(layer)
    return c


def blinks(c, *at, long=11):
    """The eyes drawn down into the head and out again, as a frog's are, about each of the frames `at`."""
    def layer(f, ch):
        shut = sum(sin(pi * (f - a) / long) ** 0.8 for a in at if a < f < a + long)
        ch['morph_eyes'] = ch.v('morph_eyes', (0.0,)) + shut
    c.layer(layer)
    return c


def shaken(c, a, b, much=1.0, period=5.0):
    """A shudder of the whole of him from frame `a` to `b`, growing: from the hips out to the jaws, the fin and the tail's end."""
    def layer(f, ch):
        e = much * smooth(a, b, f) * smooth(b + 5, b, f)
        if e <= 0.0:
            return
        def q(late, seed=0.0):
            return sin(tau * (f - late) / period + seed) + 0.5 * sin(tau * (f - late) / (period * 1.37) + 1.0 + seed)
        ch.add('hips', (0.012 * e * q(0), 0.006 * e * q(0, 1.0), 0.0))
        ch.add('chest', (0.4 * e * q(1), 0.8 * e * q(1, 0.6), 0.7 * e * q(1, 2.0)))
        ch.add('neck', (0.5 * e * q(2), 0.7 * e * q(2, 0.6), 0.0))
        ch.add('head', (0.8 * e * q(4), 0.9 * e * q(4, 1.3), 1.0 * e * q(4, 2.2)))
        for k, name in enumerate(FIN):
            ch.add(name, (0.8 * e * q(k), 0.0, 1.6 * e * q(k, 0.8)))
        for k, name in enumerate(TAIL):
            ch.add(name, (0.0, (0.4 + 0.2 * k) * e * q(1 + k), 0.0))
    c.layer(layer)
    return c


def rung(c, at, much=1.0, long=26, pitch=1.0):
    """A blow taken into the whole of him on frame `at` (a foot slapped down, his own weight): it goes out along him both ways and dies."""
    def layer(f, ch):
        def q(late):
            t = f - at - late
            return 0.0 if t <= 0 or t >= long else much * sin(tau * t / 11.0) * (1.0 - t / long) ** 2
        ch.add('hips', (0.0, -0.05 * q(0), 0.0))
        for name, late, by in (('spine', 1, 1.0), ('chest', 2, 1.2), ('neck', 3, 2.2), ('nape', 4, 2.0), ('head', 6, 3.4), ('jaw', 7, 3.0)):
            ch.add(name, (by * pitch * q(late), 0.0, 0.0))
        for k, name in enumerate(TAIL):
            ch.add(name, (-(1.0 + 0.45 * k) * q(2 + 1.6 * k), 0.0, 0.0))
        for k, name in enumerate(FIN):
            ch.add(name, (3.2 * q(2 + k), 0.0, 1.4 * q(3 + k)))
    c.layer(layer)
    return c


def named(make, stage):
    """A clip maker for one of his phases: made for the second, a clip both have is that phase's own (src/data/modelStages.ts)."""
    def made(sk, mod):
        c = make(sk, mod, stage)
        if stage:
            c.name = f'{c.name}@{stage}'
        return c
    return made
