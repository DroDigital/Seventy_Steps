"""
How Hypnos's clips are keyed, and what never stops in him (docs/creature_models/hypnos.md). In his sleep the breath, the hands and the
fingers drift as if he hung in deep water, one finger after another, while the face is still; in his fear the breath is short and high, the
hands shake and the fingers start. Every pose passes through him: a beat is keyed whole, and each part comes to it a little after the one
that carries it (LAG).

    strung(c, beats)            a clip's beats, each part a little late on the last: [(frame, ease, how late, pose)]
    led(by, *beats)             the same beats, one arm there on its frame and the other `by` frames after it
    arms(L=, R=)                where each wrist is from its shoulder: (out from the side, up, ahead), metres
    face(lids=, wide=, ...)     the face's shapes
    elbows(L=, R=)              which way each elbow points: (out, up, ahead)
    palms(mod, sk, pose, ...)   the wrists that turn each palm the way it should face, within what a wrist can do
    laid(mod, sk, pose, ...)    a hand laid on a place of his own body
    footed(c, mod, s, steps)    a foot that steps: [(leaves, lands, where from where it stood, its turn, how high)]
    on_prints(c, mod)           the feet by the prints of their balls, the heels raised: down on his knees
    browed(mod, sk, pose, high) a pose lowered until his brow is on the line his light goes out along
    lived(c, mod)               the drift or the tremor laid under a clip; swayed(c), the sway of a man asleep on his feet
    staged(make, k)             a clip made for one of his two phases
"""

from __future__ import annotations

from math import atan2, cos, degrees, pi, sin, tau

import numpy as np

import drape
from keykit import Channels
from motion import wander
from rig import euler, qrot

LAG = {'hips': 0, 'hips_rot': 0, 'spine': 1, 'chest': 2, 'neck': 3, 'head': 4, 'jaw': 4, 'clavL': 1, 'clavR': 2, 'hangL': 2, 'hangR': 4, 'elbowL': 2,
       'elbowR': 4,
       'wristL': 5, 'wristR': 7, 'curlL': 6, 'curlR': 8, 'thumbL': 6, 'thumbR': 8, 'spreadL': 6, 'spreadR': 8, 'fingersL': 6, 'fingersR': 8}
ARM = ('hang', 'elbow', 'wrist', 'curl', 'thumb', 'spread', 'fingers')  # an arm's channels, each with its side after it
SKIRTS = tuple('tail' + n for n in drape.NAMES)  # the coat's columns, by their upper bones


def smooth(a, b, v):
    t = min(1.0, max(0.0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)


def face(**shapes):
    return {('morph_' + ('round' if n == 'round_' else n)): np.array([float(v)]) for n, v in shapes.items()}


def arms(L=None, R=None):
    out = {}
    if L is not None:
        out['hangL'] = np.array(L, float)
    if R is not None:
        out['hangR'] = np.array([-R[0], R[1], R[2]], float)
    return out


def elbows(L=None, R=None):
    out = {}
    if L is not None:
        out['elbowL'] = np.array(L, float)
    if R is not None:
        out['elbowR'] = np.array([-R[0], R[1], R[2]], float)
    return out


def hand(s, curl=None, thumb=None, spread=None, fingers=None):
    out = {}
    for name, v in (('curl', curl), ('thumb', thumb), ('spread', spread)):
        if v is not None:
            out[name + s] = np.array([float(v)])
    if fingers is not None:
        out['fingers' + s] = np.array(fingers, float)
    return out


def hands(**k):
    return {**hand('L', **k), **hand('R', **k)}


def _home(c, name):
    if name in c.base:
        return np.atleast_1d(np.asarray(c.base[name], float))
    return np.zeros(3)


def strung(c, beats, start=None, end=None):
    """The clip's beats keyed: from `start` (else as he is carried) through each pose to `end` (else as he is carried)."""
    used = sorted({k for _, _, _, pose in beats for k in pose} | set(start or {}) | set(end or {}))
    c.key(0, **{k: (start or {}).get(k, _home(c, k)) for k in used})
    for frame, ease, late, pose in beats:
        for k, v in pose.items():
            at = min(frame + round(LAG.get(k, 0) * late), c.frames - 1)
            c.key(at, ease=ease, **{k: np.atleast_1d(np.asarray(v, float))})
    c.key(c.frames, ease='smooth', **{k: (end or {}).get(k, _home(c, k)) for k in used})
    return c


def led(by, *beats, side='L'):
    """`beats` with the arm of `side` there on their frames and the other `by` frames after: his two hands never arrive together."""
    late = {name + ('R' if side == 'L' else 'L') for name in ARM}
    out = []
    for frame, ease, lag, pose in beats:
        out.append((frame, ease, lag, {k: v for k, v in pose.items() if k not in late}))
        out.append((frame + by, ease, lag, {k: v for k, v in pose.items() if k in late}))
    return out


_TURNS = None


def _turns():
    """The wrist's turns searched: bend, sway and twist, degrees, and each as a quaternion."""
    global _TURNS
    if _TURNS is None:
        grid = np.array([(p, y, r) for p in range(-56, 57, 8) for y in range(-20, 21, 5) for r in range(-64, 65, 8)], float)
        _TURNS = grid, np.array([euler(*g) for g in grid])
    return _TURNS


def _carry(q, v):
    """`v` turned by each of the quaternions `q` (N, 4)."""
    u, w = q[:, :3], q[:, 3:4]
    t = 2.0 * np.cross(u, v)
    return v + w * t + np.cross(u, t)


def palm(mod, sk, pose, s, faces, fingers=None, base=None):
    """{wrist<s>: ...}: the wrist that turns the `s` hand, in `pose`, palm to `faces` and its fingers along `fingers`, as near as it can."""
    ch = Channels({**(base or mod.base(sk)), **{k: np.asarray(v, float) for k, v in pose.items()}})
    rot, pos, _ = mod.posed(sk, ch)
    wq, _ = sk.world(rot, pos)
    m = np.array([1.0 if s == 'L' else -1.0, 1.0, 1.0])
    J = mod.J
    rest = np.asarray(J['palm'], float) * m
    along = (np.asarray(J['knuckle'], float) - np.asarray(J['wrist'], float)) * m
    along /= np.linalg.norm(along)
    fore = wq[sk.index('fore' + s)]
    want = lambda v: qrot(np.array([-fore[0], -fore[1], -fore[2], fore[3]]), np.asarray(v, float) / np.linalg.norm(v))  # noqa: E731  (in the forearm's own turn)
    grid, quats = _turns()
    score = _carry(quats, rest) @ want(faces) - 0.16 * ((grid / np.array([56.0, 20.0, 64.0])) ** 2).sum(1)
    if fingers is not None:
        score += 0.7 * (_carry(quats, along) @ want(fingers))
    return {'wrist' + s: grid[int(score.argmax())]}


def palms(mod, sk, pose, L=None, R=None):
    """`pose` with its wrists: each hand's (palm's way, fingers' way)."""
    out = dict(pose)
    for s, way in (('L', L), ('R', R)):
        if way is not None:
            faces, fingers = way if isinstance(way[0], (tuple, list)) else (way, None)
            out.update(palm(mod, sk, pose, s, faces, fingers))
    return out


def laid(mod, sk, pose, s, point, bone='head', anchor='palm'):
    """`pose` with the `s` hand's `anchor` on `point` (as made, metres) of `bone`, wherever the pose carries it."""
    out = dict(pose)
    b, (holds, own) = sk.index(bone), mod.ANCHORS[anchor + s]
    h = sk.index(holds)
    for _ in range(5):
        rot, pos, _ = mod.posed(sk, Channels({**mod.base(sk), **{k: np.asarray(v, float) for k, v in out.items()}}))
        wq, wp = sk.world(rot, pos)
        want = wp[b] + qrot(wq[b], np.asarray(point, float) - sk.head[b])
        have = wp[h] + qrot(wq[h], np.asarray(own, float) - sk.head[h])
        out['hang' + s] = np.asarray(out.get('hang' + s, mod.HANG[s]), float) + (want - have)
    return out


def footed(c, mod, s, steps):
    """The `s` foot stepping: each step leaves the ground on one frame and lands on another, `where` metres from where it stands as he
    is carried, turned `turn` degrees more, `high` metres up at the middle of it; its sole tips toe-down as it leaves and heel-first as it
    lands. Between its steps it is held planted."""
    foot, down = 'foot' + s, 0

    def layer(f, ch):
        at, yaw = np.zeros(3), 0.0
        for leaves, lands, where, turn, high in steps:
            if f >= lands:
                at, yaw = np.array(where, float), float(turn)
            elif f > leaves:
                u = (f - leaves) / (lands - leaves)
                k = u * u * (3 - 2 * u)
                at, yaw = at + (np.array(where, float) - at) * k + [0.0, high * sin(pi * u), 0.0], yaw + (turn - yaw) * k
                ch.add(foot + '_rot', (110.0 * high * sin(tau * min(u, 0.94)), 0.0, 0.0))
                break
            else:
                break
        ch.add(foot, at)
        ch.add(foot + '_rot', (0.0, yaw, 0.0))
    c.layer(layer)
    for leaves, lands, *_ in [*steps, (c.frames, c.frames)]:
        if leaves > down + 1:
            c.plant('heel' + s, down + (1 if down else 0), leaves)
            c.plant('ball' + s, down + (1 if down else 0), leaves)
        down = lands
    return c


def on_prints(c, mod):
    """The feet by their balls' prints: `print<s>` metres from where each stands, and `tip<s>`, how far its heel is raised over the ball,
    degrees (the toes bent flat): how a man goes down on his knees."""
    ankle, ball = np.asarray(mod.J['ankle'], float), np.asarray(mod.J['ball'], float)
    kept = {}
    for s, m in (('L', 1.0), ('R', -1.0)):
        yaw = float(np.asarray(c.base['foot' + s + '_rot'], float)[1])
        arm = np.array([m * (ankle[0] - ball[0]), ankle[1], ankle[2] - ball[2]])
        kept[s] = yaw, arm, np.asarray(c.base['foot' + s], float) - qrot(euler(0.0, yaw, 0.0), arm)

    def layer(f, ch):
        for s, (yaw, arm, stood) in kept.items():
            up = float(ch.v('tip' + s, (0.0,))[0])
            ch['foot' + s] = stood + ch.v('print' + s) + qrot(euler(up, yaw, 0.0), arm)
            ch['foot' + s + '_rot'] = (up, yaw, 0.0)
            ch['toe' + s] = (up,)
    c.layer(layer)
    return c


def browed(mod, sk, pose, high):
    """`pose` so lowered and so turned that his brow is on the line his light goes out along: `high` metres over the ground, straight
    ahead of him."""
    out = {**pose, 'hips': np.array(pose['hips'], float), 'hips_rot': np.array(pose['hips_rot'], float)}
    bone, at = mod.ANCHORS['brow']
    b, h = sk.index(bone), sk.index('hips')
    for _ in range(5):
        rot, pos, _ = mod.posed(sk, Channels({**mod.base(sk), **{k: np.asarray(v, float) for k, v in out.items()}}))
        wq, wp = sk.world(rot, pos)
        x, y, z = wp[b] + qrot(wq[b], np.asarray(at, float) - sk.head[b])
        out['hips'] = out['hips'] + [0.0, high - y, 0.0]
        out['hips_rot'] = out['hips_rot'] - [0.0, degrees(atan2(x, z - wp[h][2])), 0.0]
    return out


def swept(ch, upper, lower):
    """The coat's skirts swung round him, + to his left: each column `upper` degrees off plumb along its way round, its lower half `lower`."""
    for k, name in enumerate(drape.NAMES):  # (45 degrees from one to the next)
        x, z = sin(k * pi / 4), cos(k * pi / 4)
        ch.add('tail' + name, (upper * x, 0.0, upper * z))
        ch.add('tail' + name + '2', (lower * x, 0.0, lower * z))


def _beat(c, f, period, seed, **more):
    """A slow uneven beat about `period` frames long: whole beats in a loop."""
    if c.loop:
        return wander(f / c.frames, max(1, round(c.frames / period)), seed, **more)
    return sin(tau * f / period + seed) * (0.86 + 0.14 * sin(tau * f / (period * 2.7) + 1.7 * seed))


def _adrift(c, f, ch, e):
    """The sleeper: breath and hands as in deep water; one finger after another."""
    b = _beat(c, f, 205, 0.4)
    ch['morph_breath'] = ch.v('morph_breath', (0.0,)) + e * (0.5 + 0.5 * b)
    ch.add('spine', (-0.5 * e * b, 0.0, 0.4 * e * _beat(c, f, 330, 2.0)))
    ch.add('chest', (-0.9 * e * b, 0.0, 0.5 * e * _beat(c, f - 14, 330, 2.0)))
    ch.add('clavL', (0.0, 0.0, 1.4 * e * _beat(c, f - 8, 205, 0.4)))
    ch.add('clavR', (0.0, 0.0, -1.4 * e * _beat(c, f - 16, 205, 0.4)))
    ch.add('head', (0.7 * e * _beat(c, f - 20, 205, 0.4), 0.0, 0.7 * e * _beat(c, f, 260, 3.1)))
    for s, m, seed in (('L', 1.0, 0.0), ('R', -1.0, 2.2)):
        lift = np.array([0.006 * m * _beat(c, f, 270, seed + 1.0), 0.008 * _beat(c, f, 205, seed), 0.010 * _beat(c, f, 330, seed + 0.6)])
        ch.add('hang' + s, e * lift)
        ch.add('wrist' + s, e * np.array([4.0 * _beat(c, f - 12, 205, seed), 2.0 * _beat(c, f, 330, seed + 2.0), 3.0 * m * _beat(c, f, 270, seed + 1.4)]))
        own = np.array([8.0 * _beat(c, f - 13 * i, 190, seed) for i in range(4)])
        ch['fingers' + s] = ch.v('fingers' + s, np.zeros(4)) + e * own
        ch['thumb' + s] = ch.v('thumb' + s, (0.0,)) + e * 5.0 * _beat(c, f + 20, 190, seed)


def swayed(c):
    """Asleep on his feet in deep water: the hips drift from side to side and a little round, the trunk after them bone by bone, the head
    last and the other way, and the coat's skirts later than all of it."""
    def layer(f, ch):
        def s(late, seed=0.9, beats=2):
            return wander((f - late) / c.frames, beats, seed, uneven=0.25, swells=1, depth=0.2)
        ch.add('hips', (0.027 * s(0), -0.005 - 0.004 * s(20, 0.2, 3), 0.014 * s(52, 2.1)))
        ch.add('hips_rot', (1.0 * s(62, 2.1), 1.6 * s(34), -1.5 * s(8)))
        ch.add('spine', (1.1 * s(74, 2.1), 1.8 * s(46), -2.3 * s(20)))
        ch.add('chest', (1.4 * s(88, 2.1), 2.4 * s(58), -2.8 * s(34)))
        ch.add('neck', (0.0, -1.4 * s(70), 1.6 * s(56)))
        ch.add('head', (0.0, -2.6 * s(84), 3.0 * s(72)))
        for side in 'LR':  # the arms hang plumb from shoulders that do not
            ch.add('hang' + side, (0.018 * (s(48) - s(10)), 0.0, 0.016 * (s(104, 2.1) - s(66, 2.1))))
        for name in SKIRTS:
            ch.add(name, (-4.0 * (s(96, 2.1) - s(52, 2.1)), 0.0, 4.0 * (s(44) - s(0))))
    c.layer(layer)
    return c


def _start(f, at, rise=3, fall=9):
    """A finger's start: up in a moment at `at` and let go."""
    if f < at or f > at + rise + fall:
        return 0.0
    return (f - at) / rise if f < at + rise else 1.0 - (f - at - rise) / fall


def _hunted(c, f, ch, e):
    """The hunted man: a short high breath, hands that shake, fingers that start one by one."""
    b = _beat(c, f, 46, 0.3, **({'uneven': 0.2, 'swells': 1} if c.loop else {}))
    ch['morph_breath'] = ch.v('morph_breath', (0.0,)) + e * (0.35 + 0.35 * b)
    ch.add('chest', (-1.1 * e * b, 0.0, 0.0))
    ch.add('clavL', (0.0, 0.0, 1.8 * e * b))
    ch.add('clavR', (0.0, 0.0, -1.8 * e * _beat(c, f - 4, 46, 0.3, **({'uneven': 0.2, 'swells': 1} if c.loop else {}))))
    ch.add('head', (0.6 * e * _beat(c, f, 11, 0.0), 0.5 * e * _beat(c, f, 13, 1.1), 0.0))
    for s, m, seed in (('L', 1.0, 0.0), ('R', -1.0, 1.9)):
        shake = np.array([1.5 * _beat(c, f, 7.5, seed), 0.8 * _beat(c, f, 9.4, seed + 0.8), 1.3 * m * _beat(c, f, 8.6, seed + 2.0)])
        ch.add('wrist' + s, e * shake)
        ch.add('hang' + s, e * np.array([0.0, 0.003 * _beat(c, f, 9.4, seed), 0.002 * _beat(c, f, 7.5, seed + 1.0)]))
        starts = [(17 + 53 * i + (29 if s == 'R' else 0)) % max(c.frames - 14, 30) for i in range(4)]
        own = np.array([3.0 * _beat(c, f - 3 * i, 23, seed) + 13.0 * _start(f, starts[i]) for i in range(4)])
        ch['fingers' + s] = ch.v('fingers' + s, np.zeros(4)) + e * own


def lived(c, mod, share=None):
    """What never stops in him laid under the clip `c`, by the phase it is made for; `share(f)` lets it go or brings it up. A clip played
    once begins and ends as he is carried: it comes in after its first frames and is gone by its last."""
    way = _hunted if int(round(mod.STAGE[0])) else _adrift

    def layer(f, ch):
        e = 1.0 if c.loop else smooth(0, 12, f) * smooth(c.frames, c.frames - 14, f)
        way(c, f, ch, e * (share(f) if share else 1.0))
    c.layer(layer)
    return c


def shaken(c, a, b, much=1.0):
    """A fine shudder of the whole of him from frame `a` to `b`, growing: what has hold of him."""
    def layer(f, ch):
        e = much * smooth(a, b, f) * smooth(b + 4, b, f)
        if e <= 0.0:
            return
        q, r = sin(tau * f / 5.0), sin(tau * f / 6.3 + 0.9)
        ch.add('chest', (0.7 * e * q, 0.9 * e * r, 0.0))
        ch.add('head', (1.2 * e * r, 1.0 * e * q, 0.0))
        ch.add('hangL', (0.004 * e * q, 0.007 * e * r, 0.0))
        ch.add('hangR', (0.004 * e * r, -0.007 * e * q, 0.0))
        ch.add('wristL', (3.0 * e * r, 0.0, 2.0 * e * q))
        ch.add('wristR', (3.0 * e * q, 0.0, 2.0 * e * r))
    c.layer(layer)
    return c


def standing(c, mod):
    """Both feet kept where they stand through the clip."""
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, c.frames)
    return c


def staged(make, k, named=False):
    """A clip maker for his phase `k` (his module's `STAGE`), the clip told its phase on every frame as it is solved (`staging`, its first
    layer); `named`, it is that phase's own of a clip both phases have (`<clip>@k`: src/data/modelStages.ts)."""
    def made(sk, mod):
        was, mod.STAGE[0] = mod.STAGE[0], k
        try:
            c = make(sk, mod)
        finally:
            mod.STAGE[0] = was
        c.layers.insert(0, mod.staging)
        if named:
            c.name = f'{c.name}@{k}'
        return c
    return made
