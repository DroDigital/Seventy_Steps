"""
The star-spawn's clips (docs/creature_models/star_spawn.md, Body and motion): how it is carried, how it goes and how it takes a blow. "The
two great arms plant in turn and haul, and the coil rolls after them": an arm that has done its haul is peeled off the ground from its
root, its end left trailing, is carried over with the end rolled up, and is laid down again unrolling, suckers first; its sides' arms do
the same behind it, a beat later each, and the two last are dragged, winding. At rest the mantle breathes, the siphon opens and shuts, the
feelers stir, the arms' ends feel about them and each eye turns by itself. Its blows are star_spawn_blows.py, its stagger and its death
star_spawn_fall.py.

Channels (star_spawn.solve): `body` and `body_rot` the knot its arms grow from; `head_rot`; `mantle<k>_rot` and `scale_mantle<k>`; `gaze`
where both eyes look (pitch, yaw), `gazeL` and `gazeR` each one's own; `lids` (degrees shut, left and right); `gape`; and for each arm the
nine of star_spawn_arms.base. An arm's point is where the model stands in the ground, so an arm that bears keeps its place whatever the
body does; a loop's ground goes by under it at its stride.
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np

import star_spawn_arms as arms
from keykit import Clip
from motion import wander

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['star_spawn']
UP = np.array([0.0, 1.0, 0.0])
FRONT, SIDE, HIND, TAIL = arms.FRONT, arms.SIDE, arms.HIND, arms.TAIL


def smooth(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def ramp(f, a, b):
    """0 before frame `a`, 1 after `b`, eased between (falling if `b` comes first)."""
    return smooth((f - a) / (b - a)) if b >= a else 1.0 - smooth((f - b) / (a - b))


def hermite(s, p0, p1, m0, m1):
    s2, s3 = s * s, s * s * s
    return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * m1


def heading(bearing, pitch=0.0):
    """The way that lies `bearing` degrees to its left of ahead, `pitch` degrees up."""
    a, p = np.radians(bearing), np.radians(pitch)
    return np.array([np.sin(a) * np.cos(p), np.sin(p), np.cos(a) * np.cos(p)])


def rolled(bearing):
    """The axis an end rolls up about, over its own back, when it goes toward `bearing`."""
    return np.cross(heading(bearing), UP)


def put(ch, name, **v):
    """An arm's channels set: `p`, `to`, `out`, `bow`, `at`, `curl`, `up`, `lie`, `roll`."""
    for k, x in v.items():
        ch[name if k == 'p' else f'{name}_{k}'] = np.atleast_1d(np.asarray(x, float))


def mixed(a, b, k):
    """One arm's settings between two, `k` of the way."""
    return {n: np.asarray(a[n], float) + (np.asarray(b[n], float) - np.asarray(a[n], float)) * k for n in a}


def lying(name, bearing, drop, at=None, curl=None, tail=None, root_z=None):
    """An arm bearing on the ground `drop` metres out from under its root toward `bearing` (degrees outward on its own side), its end lying
    on toward `tail` and curled."""
    k = arms.kind(name)
    s = arms.side(name)
    at = k['stand'][2] if at is None else at
    root = arms.root(name) * [1.0, 0.0, 1.0]
    p = root + arms.polar(s * bearing, drop, float(arms.girth(name, at)))
    c = arms.CURL[name[:-1]] if curl is None else curl
    return dict(p=p, to=heading(s * (bearing if tail is None else tail)), out=arms.out(name, 'leave'),
                bow=arms.unit(arms.polar(s * bearing, 1.0 - k['bow']) + k['bow'] * UP), at=at, curl=c, up=UP * s, lie=1.0, roll=0.0)


# --- what never rests ---

def alive(c, seed=0.0, breath=1.0, beats=2, stir=1.0, eyes=1.0, loop=None):
    """The small life laid over a clip: the mantle breathing (back to front, and the siphon after it), the feelers stirring and the eyes
    each on its own errand. `loop`: over how many frames its beats are whole (the clip's own). A clip that is no loop takes it up from
    how it is carried and gives it back."""
    n = float(loop or c.frames)
    whole = (lambda f: 1.0) if c.loop else lambda f: ramp(f, 0, 9) * (1.0 - ramp(f, c.frames - 9, c.frames))

    def layer(f, ch):
        u, much = f / n, whole(f)
        w = lambda b, s, **k: much * wander(u, b, seed + s, **k)  # noqa: E731
        for k in range(3):
            b = breath * w(beats, -0.5 * k, uneven=0.12)
            ch[f'scale_mantle{k}'] = np.asarray(ch.get(f'scale_mantle{k}', (1.0, 1.0, 1.0)), float) * [1 + 0.030 * b, 1 + 0.036 * b, 1 + 0.026 * b]
        for i, s in enumerate('LR'):
            b = breath * w(beats, -1.9 - 0.3 * i, uneven=0.12)
            ch[f'scale_siphon{s}'] = np.asarray(ch.get(f'scale_siphon{s}', (1.0, 1.0, 1.0)), float) * (1.0 + 0.22 * b)
        ch.add('body', (0.0, 0.018 * breath * w(beats, -0.9, uneven=0.12), 0.0))
        for i in range(10):
            ch.add(f'feel{i}', stir * (1.0 if c.loop else 0.6) * np.array([4.5 * w(beats + i % 3, 1.7 * i), 4.5 * w(beats + (i + 1) % 2, 2.3 * i + 1.0)]))
        for i, s in enumerate('LR'):
            ch.add('gaze' + s, eyes * np.array([2.0 * w(beats - 1 or 1, 3.0 + 2.1 * i), 4.5 * w(beats, 5.0 + 1.3 * i, uneven=0.5)]))
    return c.layer(layer)


# --- at rest ---

FEELS = {'sideL': (0.06, 0.36, 3.4), 'armR': (0.34, 0.68, 2.3), 'hindR': (0.60, 0.84, 3.2), 'armL': (0.72, 1.04, 2.0)}  # when in its idle each end is off the stones, and how far it rolls up (radians a metre)


def feeling(name, u, curl, to):
    """An arm's end at `u` of the idle: uncurled along the stones, lifted off them with its suckers to the air, laid again and curled again.
    None when it is not its turn."""
    a, b, high = FEELS[name]
    w = ((u - a) % 1.0) / (b - a)
    if w >= 1.0:
        return None
    if w < 0.22 or w > 0.80:
        k = 1.0 - smooth(w / 0.22) if w < 0.22 else smooth((w - 0.80) / 0.20)
        return dict(curl=(curl[0] * k, curl[1] * k))
    r = max(0.0, sin(pi * (w - 0.22) / 0.58)) ** 1.3
    return dict(curl=(0.25 * high * r, high * r * (1.0 + 0.16 * sin(tau * 2.0 * w))), up=np.cross(np.asarray(to, float), UP))


def idle(base):
    """It stands on its arms like a tent in a wind: the weight goes slowly from one great arm to the other, and the ends of the arms uncurl,
    feel about on the stones, lift to feel the air and curl again, one after another."""
    n = 260
    c = Clip('idle', n, loop=True, base=base)

    def layer(f, ch):
        u = f / n
        sway = wander(u, 1, 0.0, uneven=0.2)
        ch.add('body', (0.050 * sway, -0.012 * abs(sway), 0.020 * wander(u, 2, 1.1)))
        ch.add('body_rot', (0.9 * wander(u, 2, 0.4), 1.6 * wander(u, 1, 1.3), 1.5 * sway))
        ch.add('head_rot', (1.1 * wander(u, 2, 2.0), 2.6 * wander(u, 1, 2.2), -1.2 * sway))
        for k in range(3):
            ch.add(f'mantle{k}_rot', (1.0 * wander(u, 2, -0.5 * k), 0.7 * wander(u, 1, 1.0 - 0.6 * k), -0.8 * wander(u, 1, -0.5 * k)))
        for i, a in enumerate(arms.NAMES):  # each end's own errand, no two together
            k = 0.5 - 0.5 * cos(tau * ((u + 0.137 * i * (1 + i % 2)) % 1.0))
            k = k ** 2
            curl = np.asarray(ch[a + '_curl'], float)
            slack = (curl[0] * (1 - 0.35 * k), curl[1] * (1.0 - 0.62 * k + 0.10 * wander(u, 3, 1.9 * i)))
            put(ch, a, **((feeling(a, u, slack, ch[a + '_to']) if a in FEELS else None) or dict(curl=slack)))
    c.layer(layer)
    c.mark(snd_sigh=60)
    return alive(c, 0.0, beats=3)


# --- going ---

ORDER = {FRONT: 0.0, SIDE: 0.13, HIND: 0.27, TAIL: 0.40}  # of a stride: how long after the great arm of its side each comes


ROLL = 4.2  # radians a metre an end is rolled up at its tip while the arm is carried


def bearing_of(name, p):
    """The bearing (outward on its own side) of a point from the root of an arm."""
    r = arms.root(name)
    return float(np.degrees(np.arctan2((p[0] - r[0]) * arms.side(name), p[2] - r[2])))


def leant(name, p, k=0.55):
    """The ways an arm leaves the body and bows for the point it bears on: leant toward it, its slack thrown up and out."""
    kind = arms.kind(name)
    b = arms.side(name) * bearing_of(name, p)
    leave = arms.out(name, 'leave')
    ahead = arms.polar(b, float(np.hypot(leave[0], leave[2])))
    return dict(out=arms.unit((1.0 - k) * leave + k * np.array([ahead[0], leave[1], ahead[2]])), bow=arms.unit(arms.polar(b, 1.0 - kind['bow']) + kind['bow'] * UP))


def laid(name, v, pose, rolls=1.0):
    """An arm just set down, `v` of the way (0..1) to lying as `pose` has it: its end (rolled up by `rolls`) unrolls along the ground, then
    takes hold."""
    s = arms.side(name)
    unrolling = 1.0 - min(1.0, v / 0.35)
    if unrolling > 0.0:
        t = np.asarray(pose['to'], float)
        return dict(pose, curl=(0.15, 0.15 + ROLL * rolls * unrolling ** 1.5), up=np.cross(t, UP))
    k = smooth((v - 0.35) / 0.65)
    c = np.asarray(pose['curl'], float)
    return dict(pose, curl=(c[0] * k, c[1] * k), up=UP * s)


def carry(name, v, a, b, lift, swing=0.0, m0=(0.0, 0.0, 0.0), m1=(0.0, 0.0, 0.0), drag=34.0, rolls=1.0):
    """An arm on its way from where it lay (`a`) to where it will lie (`b`), `v` of the way: peeled up from its root with its end left
    trailing on the stones, rolled up as it comes over (`lift` metres high, `swing` out to its side) and unrolling again as it comes down.
    `m0`, `m1`: how it was going when it left and goes when it lands, a whole way's worth; `rolls`: how much of its roll it takes up."""
    s, k = arms.side(name), arms.kind(name)
    pa, pb = np.asarray(a['p'], float), np.asarray(b['p'], float)
    p = np.array([hermite(v, pa[i], pb[i], m0[i], m1[i]) for i in range(3)])
    p = p + [s * swing * sin(pi * v), lift * sin(pi * v ** 0.82) ** 1.15, 0.0]
    at = float(np.ravel(a['at'])[0] + (np.ravel(b['at'])[0] - np.ravel(a['at'])[0]) * smooth(v))
    ta, tb = (np.degrees(np.arctan2(t[0] * s, t[2])) for t in (np.asarray(a['to'], float), np.asarray(b['to'], float)))
    turn = ta + (tb - ta) * smooth(v) + drag * sin(pi * min(1.0, v / 0.75)) ** 2  # (what is not held trails)
    droop = np.degrees(np.arcsin(np.clip((p[1] - 0.09) / max((1.0 - at) * k['length'], 0.2), 0.0, 0.9)))  # (its end still on the stones)
    pitch = -droop * sin(pi * min(1.0, v / 0.70)) + 10.0 * sin(pi * max(0.0, (v - 0.62) / 0.38))
    off, r = 1.0 - smooth(v / 0.24), smooth((v - 0.28) / 0.45)
    if off > 0.0:
        c = np.asarray(a['curl'], float)
        curl, up = (c[0] * off, c[1] * off), a['up']
    else:
        curl, up = (0.15 + 0.6 * r * (1.0 - smooth((v - 0.8) / 0.2)), 0.15 + ROLL * rolls * r), rolled(s * turn)
    way = leant(name, p)
    for pose, k in ((a, 1.0 - smooth(v / 0.3)), (b, smooth((v - 0.7) / 0.3))):  # (it leaves the body as it did lying, and as it will)
        way = {n: arms.unit((1.0 - k) * w + k * np.asarray(pose.get(n, w), float)) for n, w in way.items()}
    return dict(p=p, to=heading(s * turn, pitch), at=at, curl=curl, up=up, lie=max(1.0 - v / 0.25, smooth((v - 0.72) / 0.28), 0.0), roll=0.0, **way)


def tread(name, u, bears, far, back, wide, lift, tail, at, speed, swing):
    """An arm at `u` of its own step (0 when it comes down): it bears for `bears` of it, its point going back from `far` to `back` (z, under
    the body) at `wide` out from the middle, and is then carried forward again. `tail`: the bearing its end lies on; `speed`: metres of
    ground a step."""
    s, g, c = arms.side(name), float(arms.girth(name, at)), arms.CURL[name[:-1]]
    there = lambda z: dict(p=np.array([s * wide, g, z]), to=heading(s * tail), at=at, curl=(0.5 * c[0], 0.55 * c[1]), up=UP * s, lie=1.0, roll=0.0,  # noqa: E731
                           **leant(name, np.array([s * wide, g, z])))
    if u < bears:
        v = u / bears
        return laid(name, v / 0.5, there(far + (back - far) * v))
    v = (u - bears) / (1.0 - bears)
    m = -speed * (1.0 - bears)
    return carry(name, v, there(back), there(far), lift, swing, (0.0, 0.0, 0.6 * m), (0.0, 0.0, 0.55 * m), 34.0 if name[:-1] == FRONT else 17.0)


def gait(name, base, n, stride, bears, amp, steps, trail):
    """A going loop: `n` frames, `stride` metres a cycle. `steps` {kind: (far, wide, lift, tail, at, swing)}; `trail`: how the two last wind."""
    c = Clip(name, n, loop=True, stride=stride, base=base)

    def place(a, f):
        kind = a[:-1]
        far, wide, lift, tail, at, swing = steps[kind]
        u = (f / n - ORDER[kind] - (0.0 if a[-1] == 'L' else 0.5)) % 1.0
        return tread(a, u, bears[kind], far, far - stride * bears[kind], wide, lift, tail, at, stride, swing)

    def layer(f, ch):
        u = f / n
        two = lambda d: cos(tau * (2 * u - d))  # noqa: E731
        one = lambda d: cos(tau * (u - d))  # noqa: E731
        ch.add('body', amp * np.array([0.085 * one(0.30), 0.055 * two(0.62), 0.060 * two(0.95)]))
        ch.add('body_rot', amp * np.array([2.6 * two(0.10), -6.0 * one(0.98), 4.2 * one(0.32)]))
        ch.add('head_rot', amp * np.array([-2.4 * two(0.16), 4.6 * one(1.02), -3.4 * one(0.36)]))
        for k in range(3):
            late = 0.07 * (k + 1)
            ch.add(f'mantle{k}_rot', amp * np.array([2.4 * two(0.10 + 2 * late), 2.6 * one(0.98 + late), -2.0 * one(0.32 + late)]))
            b = two(0.52 + late)
            ch[f'scale_mantle{k}'] = np.array([1 + 0.030 * amp * b, 1 - 0.034 * amp * b, 1 + 0.020 * amp * b])
        for a in arms.NAMES:
            if a[:-1] in steps:
                put(ch, a, **place(a, f))
        for a in (TAIL + 'L', TAIL + 'R'):  # dragged: their ends winding behind like a wake
            s = arms.side(a)
            w = tau * (u - (0.0 if s > 0 else 0.46))
            bearing, drop, at = trail
            pose = lying(a, bearing + 5.0 * sin(w), drop + 0.05 * two(0.2), at, (0.75 * sin(w - 0.6), 3.4 * sin(w - 2.0)), bearing + 13.0 * sin(w - 0.5))
            pose['bow'] = base[a + '_bow']
            put(ch, a, **pose)
    c.layer(layer)
    for a in arms.NAMES:  # where each comes down, and how long it bears
        kind = a[:-1]
        if kind not in steps:
            continue
        down = (ORDER[kind] + (0.0 if a[-1] == 'L' else 0.5)) % 1.0
        first, last = down * n, (down + bears[kind]) * n
        word = {FRONT: 'fore', SIDE: 'flank', HIND: 'rear'}[kind] + a[-1]
        for lo, hi in ((first, last),) if last <= n else ((first, n), (0.0, last - n)):  # (from when its thick sole has rolled flat)
            if hi - lo > 4:
                c.plant(word, int(np.ceil(lo + (3.0 if lo == first else 0))), int(np.floor(hi - (1.5 if hi == last or hi == last - n else 0))))
        c.mark(**{word: int(round(first)) % n})
    return c


def run(base):
    """At its three metres a second: 3.2 metres to a stride of 64 frames."""
    b = dict(base)
    b['body'] = np.asarray(b['body'], float) + [0.0, 0.05, 0.0]
    c = gait('run', b, 64, 3.2, {FRONT: 0.57, SIDE: 0.52, HIND: 0.32}, 1.3, {
        FRONT: (2.10, 1.18, 0.62, 24.0, 0.60, 0.26), SIDE: (0.60, 1.52, 0.42, 88.0, 0.625, 0.06), HIND: (-0.70, 1.12, 0.36, 146.0, 5 / 7, 0.06)}, (172.0, 1.06, 4 / 7))
    return alive(c, 0.7, 0.5, beats=2, stir=1.4, eyes=0.5)


def walk(base):
    """Creeping: the same going, longer borne and lower."""
    c = gait('walk', base, 104, 2.3, {FRONT: 0.66, SIDE: 0.62, HIND: 0.44}, 0.75, {
        FRONT: (1.92, 1.18, 0.46, 26.0, 0.60, 0.20), SIDE: (0.56, 1.52, 0.32, 88.0, 0.625, 0.05), HIND: (-0.70, 1.12, 0.28, 146.0, 5 / 7, 0.05)}, (171.0, 1.04, 4 / 7))
    return alive(c, 0.2, 0.8, beats=2, stir=1.0, eyes=0.8)


def turned(pose, angle):
    """An arm's place with the ground turned `angle` radians under it."""
    c, n = cos(angle), sin(angle)
    way = lambda v: np.array([v[0] * c + v[2] * n, v[1], -v[0] * n + v[2] * c])  # noqa: E731
    return {**pose, 'p': way(np.asarray(pose['p'], float)), 'to': way(np.asarray(pose['to'], float))}


def turn(base):
    """Round on the spot to its left by three plants of the great arms (the left, the right, the left again), the arms of its sides
    stepping between them and the coil dragged round after; a cycle turns it 1.35 radians, and the game runs it backward to its right. (The
    game turns it up to 3 radians a second: its arms are carried low and hardly rolled, or they would be a blur.)"""
    n, angle, bears, rolls = 96, 1.35, 0.60, 0.30
    c = Clip('turn', n, loop=True, stride=angle, base=base)
    begins = {'armL': (0.0, 0.5), 'armR': (0.25, 0.75), 'sideL': (0.14, 0.64), 'sideR': (0.39, 0.89), 'hindL': (0.28, 0.78), 'hindR': (0.03, 0.53)}

    def place(a, u):
        home = {k: base[a if k == 'p' else f'{a}_{k}'] for k in ('p', 'to', 'at', 'curl', 'up', 'lie', 'roll')}
        home['curl'] = 0.4 * np.asarray(home['curl'], float)
        v = min((u - b) % 1.0 for b in begins[a]) * 2.0  # (two steps a cycle)
        half = 0.25 * angle * bears
        if v < bears:
            q = turned(home, half - 2 * half * v / bears)
            return {**laid(a, 1.6 * v / bears, q, rolls), **leant(a, q['p'])}
        return carry(a, (v - bears) / (1.0 - bears), turned(home, -half), turned(home, half), 0.34 if a[:-1] == FRONT else 0.22, 0.08, drag=8.0, rolls=rolls)

    def layer(f, ch):
        u = f / n
        a2 = tau * 2 * u
        for a in begins:
            put(ch, a, **place(a, u % 1.0))
        ch.add('body', (0.05 * cos(a2 - 1.2), 0.03 * cos(2 * a2 + 0.4), 0.0))
        ch.add('body_rot', (1.2 * sin(2 * a2), 3.0 + 4.0 * sin(a2 - 0.4), 3.0 * cos(a2 - 1.2)))
        ch.add('head_rot', (0.8 * sin(2 * a2 + 0.7), 9.0 - 2.5 * sin(a2 - 0.6), -2.2 * cos(a2 - 1.4)))  # (it looks where it turns)
        for k in range(3):
            ch.add(f'mantle{k}_rot', (0.0, -3.0 - 1.4 * sin(a2 - 1.1 - 0.5 * k), 1.3 * cos(a2 - 1.7 - 0.5 * k)))
        for a in (TAIL + 'L', TAIL + 'R'):
            home = {k: base[a if k == 'p' else f'{a}_{k}'] for k in ('p', 'to', 'at', 'curl', 'up', 'lie', 'roll')}
            late = turned(home, 0.16 + 0.07 * sin(a2 - 0.8 + (0.0 if a[-1] == 'L' else 1.0)))  # (always a little behind: toward where it was)
            put(ch, a, **{**late, 'curl': (-0.5 - 0.3 * sin(a2), -2.6 - 1.2 * sin(a2 - 1.0)), 'up': UP})
    c.layer(layer)
    for a, bs in begins.items():
        word = {FRONT: 'fore', SIDE: 'flank', HIND: 'rear'}[a[:-1]] + a[-1]
        c.mark(**{word: [int(round(b * n)) % n for b in bs]})
    return alive(c, 0.4, 0.7, beats=2, stir=1.2, eyes=0.6)


def ends(c, base, at=None):
    """A clip that starts and ends as it is carried: every channel keyed so, there."""
    for f in (0, c.frames) if at is None else at:
        c.key(f, **{k: v for k, v in base.items()})
    return c


def clips(sk, base):
    import star_spawn_blows
    import star_spawn_fall
    return [idle(base), walk(base), run(base), turn(base), *star_spawn_fall.clips(base), *star_spawn_blows.clips(base)]
