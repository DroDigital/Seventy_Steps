"""
Yig's carried clips and his acts (docs/creature_models/yig.md), and the tools his blows share. The sheet: keep him coiled, the upper
neck held upright as if listening; a slow swallow at rest, the tail settling late; in motion one loop bearing his weight while the
other feeds forward; no feet and no prints (he slides). So at rest he sways a little on the reared trunk over the still coil, the
head held level, swallows, now and then flicks the forked tongue, and the tail settles after; he goes by sliding, a wave run round the
coil and out along the tail, the trunk weaving over it; he turns head first. At half his health he recoils down into a low open coil,
the tail freed and buzzing; his arrival rears him up out of the grass on the hiss. His blows are yig_blows.py, his stagger and his fall
yig_fall.py. Invented to fit, and listed in the sheet.
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np
from scipy.optimize import minimize

import biped_gait as gaitkit
from biped_blow import pose_of
from keykit import Clip
from rig import between, qinv, qmat, qmul, qrot

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['yig']
MOVES = GAME['moves']
TRUNK = ('hips_rot', 'spine', 'chest', 'neck', 'nape', 'head')
ONE = np.ones(3)


def rest(mod):
    """Every channel his clips key, as he is carried: a clip's first key and its last."""
    out = {n: np.zeros(3) for n in (*TRUNK, 'root_rot', 'jaw', *mod.PIECES, *mod.LIMBS, *mod.CNAMES, *mod.TNAMES, 'rattle')}
    out['hips'] = np.zeros(3)
    out['scale_tongue2'] = ONE.copy()
    return out


def bump(u, at, width):
    """A smooth rise and fall about `at` (a share of a loop), `width` wide, 0 elsewhere."""
    d = ((u - at + 0.5) % 1.0) - 0.5
    return cos(pi * d / width) ** 2 if abs(d) < width / 2 else 0.0


def bend(r, a, b, c, yaw=0.0, aim=0.0, jaw=0.0, claw=0.0, roll=0.0):
    """The reared trunk bent forward `a` degrees at its foot (hips and spine), `b` over the chest and the neck, `c` at the nape, turned
    `yaw` to his left down its length; the head's own pitch the rest of `aim` (its snout's tilt down from level); the jaw open `jaw`,
    the arms flung forward and out with the claws spread, `claw` degrees."""
    out = dict(r)
    out['hips_rot'] = np.array([a * 0.4, yaw * 0.25, roll * 0.5])
    out['spine'] = np.array([a * 0.6, yaw * 0.25, roll * 0.3])
    out['chest'] = np.array([b * 0.5, yaw * 0.2, roll * 0.2])
    out['neck'] = np.array([b * 0.5, yaw * 0.15, 0.0])
    out['nape'] = np.array([c, yaw * 0.15, 0.0])
    out['head'] = np.array([aim - (a + b + c), 0.0, 0.0])
    out['jaw'] = np.array([jaw, 0.0, 0.0])
    for s, sx in (('L', 1.0), ('R', -1.0)):
        out['arm' + s] = np.array([-0.4 * claw, 0.0, 0.3 * claw * sx])
        out['fore' + s] = np.array([-0.35 * claw, 0.0, 0.0])
        out['hand' + s] = np.array([0.15 * claw, 0.0, 0.0])
    return out


def lowered():
    """The arms let down again to hang as they rest."""
    return {n + s: np.zeros(3) for s in 'LR' for n in ('arm', 'fore', 'hand')}


def drawn(share=1.0):
    """The arms drawn up and back out of what sweeps below: the elbows back and out, the forearms raised, the claws held high
    (`share` of the way from hanging)."""
    out = {}
    for s, sx in (('L', 1.0), ('R', -1.0)):
        out['arm' + s] = np.array([20.0, 0.0, 25.0 * sx]) * share
        out['fore' + s] = np.array([-70.0, 0.0, 0.0]) * share
        out['hand' + s] = np.array([-10.0, 0.0, 0.0]) * share
    return out


def at(mod, sk, keys, anchor):
    """Where `anchor` is in the pose `keys` make."""
    from rig import qrot
    wq, wp = pose_of(mod, sk, keys)
    bone, p = mod.ANCHORS[anchor]
    b = sk.index(bone)
    return wp[b] + qrot(wq[b], np.asarray(p, float) - sk.head[b])


def reach(mod, sk, r, anchor, target, aim=0.0, jaw=0.0, claw=0.0, x0=None, clear=1.0, roll=0.0, extra=None):
    """The bend (`bend`) that brings `anchor` to `target`, the trunk kept over the front of the coil (`clear` metres up where it
    passes over it) and the bend no greater than it needs: (keys, the bend's numbers to start the next frame's from)."""
    target = np.asarray(target, float)
    over = [sk.index(n) for n in ('spine', 'chest', 'neck', 'nape')]

    def keys_of(x):
        k = bend(r, x[0], x[1], x[2], x[3], aim, jaw, claw, roll)
        return dict(k, **(extra or {}))

    def cost(x):
        k = keys_of(x)
        wq, wp = pose_of(mod, sk, k)
        from rig import qrot
        bone, p = mod.ANCHORS[anchor]
        b = sk.index(bone)
        miss = float(np.linalg.norm(wp[b] + qrot(wq[b], np.asarray(p, float) - sk.head[b]) - target))
        low = sum(max(0.0, clear - wp[i][1]) for i in over if -0.3 < wp[i][2] < 1.0 and abs(wp[i][0]) < 1.2)
        return miss ** 2 + 4.0 * low ** 2 + 1e-6 * float(np.dot(x, x))

    if x0 is None:  # (from a few starts: the bend has more than one way to a point)
        yaw = float(np.degrees(np.arctan2(target[0], max(target[2], 0.1))))
        starts = [np.array([a_, b_, c_, yaw]) for a_ in (-10.0, 10.0, 30.0) for b_ in (20.0, 60.0) for c_ in (0.0, 30.0)]
    else:
        starts = [np.asarray(x0, float)]
    best = None
    for s0 in starts:
        res = minimize(cost, s0, method='Nelder-Mead', options={'xatol': 0.05, 'fatol': 1e-7, 'maxiter': 1500})
        if best is None or res.fun < best.fun:
            best = res
    return keys_of(best.x), best.x


def yxz(q):
    """A turn as the game's euler degrees (rig.euler's order)."""
    m = qmat(q)
    return np.array([np.degrees(np.arcsin(np.clip(-m[1, 2], -1, 1))), np.degrees(np.arctan2(m[0, 2], m[2, 2])),
                     np.degrees(np.arctan2(m[1, 0], m[1, 1]))])


def lay(mod, sk, keys, bones, points):
    """The turns that lay the chain `bones` (each the next's parent) toward `points`, one past each bone's tail: each bone pointed at
    its point from where its head has come to (its length kept). Returns the keys with those bones' channels set."""
    keys = dict(keys)
    wq, wp = pose_of(mod, sk, keys)
    first = sk.index(bones[0])
    parent_q = wq[sk.parent[first]]
    head = wp[first]
    for name, p in zip(bones, points):
        i = sk.index(name)
        d0 = sk.tail[name] - sk.head[i]
        want = qmul(between(qrot(parent_q, d0), np.asarray(p, float) - head), parent_q)  # (turned from where its parent carries it: no twist)
        keys[name] = yxz(qmul(qinv(parent_q), want))
        parent_q = want
        head = head + qrot(want, d0)
    return keys


def tail_of(mod, name):
    """Where a coil, tail or rattle bone's tail lies at rest."""
    if name == 'rattle':
        return mod.RATTLE[1]
    if name in mod.TNAMES:
        return mod.TAILS[mod.TNAMES.index(name) + 1]
    return mod.COIL[mod.CNAMES.index(name) + 1]


def bulge(mod, sk, keys, first, points):
    """The coil's bones from `first` laid toward `points` (one past each), and every bone after them laid back where it rests: the
    rest of the turn and the tail not carried off with them."""
    chain = [*mod.CNAMES, *mod.TNAMES, 'rattle']
    i = chain.index(first)
    after = chain[i + len(points):]
    return lay(mod, sk, keys, chain[i:], [*points, *[tail_of(mod, n) for n in after]])


def buzz(ch, f, amount):
    """The rattle shaken: the tail's tip and the rattle quivering fast side to side."""
    if amount <= 0:
        return
    ch.add('rattle', (0.0, 0.0, amount * 9.0 * sin(f * 2.4)))
    ch.add('tail3', (0.0, 0.0, amount * 4.0 * sin(f * 2.4 + 1.0)))


def wave(ch, names, u, amount, lag=0.8):
    """A wave run along `names`, each turned a little after the one before it (yaw degrees)."""
    for i, name in enumerate(names):
        ch.add(name, (0.0, amount * sin(tau * u - lag * i), 0.0))


def idle(sk, mod):
    n = 240
    c = Clip('idle', n, loop=True, base=mod.base(sk))

    def layer(f, ch):
        u = f / n
        a = tau * u
        ch.add('hips_rot', (0.0, 2.0 * sin(a), 1.5 * sin(a)))
        ch.add('spine', (1.0 * sin(2 * a), -1.0 * sin(a), -1.0 * sin(a)))
        ch.add('chest', (0.0, -0.6 * sin(a), -0.5 * sin(a)))
        ch.add('neck', (-1.0 * sin(2 * a), -0.4 * sin(a), 0.0))
        ch.add('head', (0.0, 0.0, 0.0))  # (the head held level: listening)
        swallow = bump(u, 0.35, 0.14)
        ch.add('jaw', (2.5 * swallow, 0.0, 0.0))
        ch.add('nape', (-2.0 * swallow, 0.0, 0.0))
        flick = bump(u, 0.72, 0.06)
        ch.add('jaw', (4.0 * flick, 0.0, 0.0))
        ch['scale_tongue2'] = ONE + np.array([0.0, 0.0, 1.6 * flick])
        ch.add('tongue1', (-3.0 * flick, 0.0, 0.0))
        wave(ch, mod.TNAMES, u - 0.1, 3.0)  # the tail settling after the trunk's sway
        ch.add('rattle', (0.0, 0.0, 3.0 * sin(a - 1.6)))
    c.layer(layer)
    return c


SLITHER = {'rise': 1.0, 'lift': 0.05, 'rattle': 0.25}  # the wave grown to full over the first metre from the trunk's foot; the crests
# lifted off the ground; the rattle held clear of it


def _chain(mod):
    return [*mod.CNAMES, *mod.TNAMES, 'rattle']


def _path(mod):
    """The coil's and the tail's resting line: each chain bone's tail, and how far along it each lies from the trunk's foot (metres)."""
    pts = np.array([tail_of(mod, n) for n in _chain(mod)], float)
    steps = np.linalg.norm(np.diff(np.vstack([np.asarray(mod.COIL[0], float), pts]), axis=0), axis=1)
    return pts, np.cumsum(steps)


def _share(s):
    t = np.clip(s / SLITHER['rise'], 0.0, 1.0)
    return t * t * (3 - 2 * t)


def trail(mod, sk, keys, u, length, amount):
    """Unwound and going: the coil let out of its turn and laid out behind him along the ground, the tail last, bent side to side by a
    wave `length` metres long and `amount` metres across, `u` of the way through its period. The wave runs back along the body as fast
    as he goes forward (`length` is his stride), so each bend stays where it lies on the ground as he passes over it, as a snake's do;
    the crests are lifted a little and the rattle is held clear of the ground. (keys with the chain laid)"""
    names = _chain(mod)
    _, s = _path(mod)
    foot = np.asarray(tail_of(mod, names[0]), float)
    ground = mod.RING['y']
    behind = s - s[0]
    phase = tau * (s / length - u)
    share = _share(behind)
    x = amount * share * np.sin(phase)
    y = ground + SLITHER['lift'] * share * np.maximum(0.0, np.cos(phase)) ** 2
    y = y + np.where(np.array(names) == 'rattle', SLITHER['rattle'], 0.0)
    z = foot[2] - behind
    laid = lay(mod, sk, keys, names, np.stack([foot[0] + x, y, z], 1))
    return {k: laid[k] for k in names}


def slither(mod, sk, keys, u, length, amount):
    """Wound and turning on the spot: the coil and the tail laid through their resting line bent by a wave run back along it, side to
    side across the line, `amount` metres at the full, `length` metres long, `u` of the way through its period. (keys with the chain
    laid)"""
    pts, s = _path(mod)
    names = _chain(mod)
    tangent = np.gradient(pts, axis=0)
    across = np.stack([tangent[:, 2], np.zeros(len(pts)), -tangent[:, 0]], 1)
    flat = np.linalg.norm(across, axis=1, keepdims=True)
    across = np.where(flat > 0.05, across / np.maximum(flat, 1e-6), np.array([1.0, 0.0, 0.0]))
    share = _share(s)
    side = (amount * share * np.sin(tau * (s / length - u)))[:, None] * across
    laid = lay(mod, sk, keys, names, pts + side)
    return {k: laid[k] for k in names}


def _slide(name, frames, stride, lean, sway, coil):
    def make(sk, mod):
        c = Clip(name, frames, loop=True, stride=stride, base=mod.base(sk))
        r = rest(mod)
        for f in range(0, frames, 2):  # unwound behind him and slithering: keyed through its wave (sampled, then laid)
            c.key(f, ease='linear', **trail(mod, sk, r, f / frames, stride, coil))

        def layer(f, ch):
            a = tau * f / frames
            ch.add('hips_rot', (lean * 0.5, 5.0 * sway * sin(a), 3.0 * sway * sin(a)))  # the trunk swaying with the wave at its foot
            ch.add('spine', (lean * 0.5, -4.0 * sway * sin(a - 0.5), -2.0 * sway * sin(a - 0.5)))
            ch.add('chest', (0.0, -2.0 * sway * sin(a - 1.0), 0.0))
            ch.add('neck', (-lean * 0.5, 1.0 * sway * sin(a - 1.5), 0.0))
            ch.add('head', (-lean * 0.5, 1.0 * sway * sin(a - 1.5), 0.0))  # the head held level over the weave
        c.layer(layer)
        return c
    return make


walk = _slide('walk', 72, 2.4, 3.0, 1.0, 0.3)  # (one wave a stride: the stride as long as the wave)
run = _slide('run', 44, 3.4, 8.0, 1.3, 0.36)


def turn(sk, mod):
    frames = 60
    c = Clip('turn', frames, loop=True, stride=0.8, base=mod.base(sk))
    r = rest(mod)
    for f in range(0, frames, 2):  # turning on the spot, still wound, the coil slithering round under him
        c.key(f, ease='linear', **slither(mod, sk, r, f / frames, 1.6, 0.06))

    def layer(f, ch):
        ch.add('chest', (0.0, 3.0, 0.0))
        ch.add('neck', (0.0, 4.0, 0.0))
        ch.add('nape', (0.0, 4.0, 0.0))
        ch.add('head', (0.0, 5.0, 0.0))  # the head round first
    c.layer(layer)
    return c


hurt_front = gaitkit.flinch('hurt_front', 26, 6, hips_rot=(-3, 0, 0), spine=(-3, 0, 0), chest=(-4, 0, 0), neck=(-5, 0, 0), nape=(-6, 0, 0),
                            head=(-6, 0, 0), jaw=(14, 0, 0))
hurt_back = gaitkit.flinch('hurt_back', 26, 6, hips_rot=(3, 0, 0), spine=(3, 0, 0), chest=(3, 0, 0), neck=(3, 0, 0), head=(4, 0, 0),
                           jaw=(8, 0, 0))
hurt_left = gaitkit.flinch('hurt_left', 26, 6, hips_rot=(0, -2, 3), spine=(0, -3, 3), chest=(0, -3, 3), neck=(0, -4, 2), head=(0, -6, 3),
                           jaw=(10, 0, 0))
hurt_right = gaitkit.flinch('hurt_right', 26, 6, hips_rot=(0, 2, -3), spine=(0, 3, -3), chest=(0, 3, -3), neck=(0, 4, -2), head=(0, 6, -3),
                            jaw=(10, 0, 0))


def act(name, frames, poses, sk, mod):
    """An act of his own, out of the carried pose and back: `poses` [(frame, ease, {channel: value})], each over the carried pose."""
    r = rest(mod)
    c = Clip(name, frames, base=mod.base(sk))
    c.key(0, **r)
    for f, ease, keys in poses:
        c.key(f, ease=ease, **dict(r, **keys))
    c.key(frames, ease='smooth', **r)
    return c


def low(r):
    """Drawn down into the coil: the trunk folded back on itself, the neck curled forward over it, the head low and level, watching."""
    return dict(bend(r, -18.0, 52.0, 30.0, aim=8.0), hips=np.array([0.0, -0.1, -0.08]))


def opened(mod, sk, keys):
    """The coil's front turn let out a little wider on the ground, and the tail lifted: free. (keys with them laid)"""
    c = np.array([mod.RING['centre'][0], 0.0, mod.RING['centre'][1]])
    front = mod.CNAMES[4:9]  # (then the rest of the turn where it lies, and the tail raised)
    wide = [c + (np.asarray(mod.COIL[5 + i], float) - c) * np.array([s, 1.0, s]) for i, s in enumerate((1.06, 1.1, 1.1, 1.06, 1.0))]
    return bulge(mod, sk, keys, front[0], [*wide, *[tail_of(mod, n) for n in mod.CNAMES[9:]], *RAISED])


RAISED = [(-0.75, 0.62, -1.36), (-0.85, 0.95, -1.46), (-0.88, 1.22, -1.5), (-0.88, 1.58, -1.48)]  # the tail lifted, its rattle up


def phase(sk, mod):
    """Half his health gone: he recoils down into a low open coil, the trunk folded, the head low, the turn let out and the tail freed
    and buzzing; he holds there, then rears up again."""
    r = rest(mod)
    down = dict(opened(mod, sk, low(r)), jaw=np.array([12.0, 0.0, 0.0]))
    c = act('phase', 120, [(26, 'smooth', down), (84, 'smooth', dict(down, jaw=np.array([6.0, 0.0, 0.0])))], sk, mod)

    def rattle(f, ch):
        buzz(ch, f, float(np.clip((f - 20) / 10, 0, 1) * np.clip((100 - f) / 12, 0, 1)))
    c.layer(rattle)
    c.mark(cry=22)
    return c


def arrive(sk, mod):
    """His coming (cutscenesBoss.ts `yig`, begun 0.4 s in): low in the grass, the head down on the coil, the rattle going (the grass is
    moving); on the hiss (1.4 s in) the head comes up and he rears to his height, the jaw wide, the tongue out; he settles to listen,
    and the rattle comes again (3.8 s) before he is still."""
    r = rest(mod)
    down = opened(mod, sk, low(r))
    deep = dict(down, hips=np.array([0.0, -0.16, -0.1]), head=down['head'] + [6.0, 0.0, 0.0])
    hiss = dict(bend(r, -6.0, 8.0, -12.0, aim=-14.0, jaw=48.0, claw=40.0), scale_tongue2=np.array([1.0, 1.0, 2.2]),
                tongue1=np.array([-6.0, 0.0, 0.0]))
    c = Clip('arrive', 240, base=mod.base(sk))
    c.key(0, **r)
    c.key(8, ease='smooth', **dict(r, **deep))
    c.key(50, ease='linear', **dict(r, **deep))
    c.key(72, ease='out', **dict(r, **hiss))
    c.key(96, ease='smooth', **dict(r, **hiss))
    c.key(130, ease='smooth', **dict(r, head=np.array([-4.0, 0.0, 0.0])))
    c.key(240, ease='smooth', **r)

    def rattle(f, ch):
        first = float(np.clip(f / 6, 0, 1) * np.clip((64 - f) / 10, 0, 1))
        again = float(np.clip((f - 200) / 6, 0, 1) * np.clip((236 - f) / 10, 0, 1))
        buzz(ch, f, max(first, again))
    c.layer(rattle)
    c.mark(cry=58)
    return c


def clips(sk, mod):
    import yig_blows as blows
    import yig_fall as fall
    import yig_wingbeat as wingbeat
    carried = [idle(sk, mod), walk(sk, mod), run(sk, mod), turn(sk, mod)]
    carried += [make(sk, mod) for make in (hurt_front, hurt_back, hurt_left, hurt_right)]
    acts = [phase(sk, mod), arrive(sk, mod)]
    return wingbeat.winged(carried + acts + [make(sk, mod) for make in (*fall.made(), *blows.made())])
