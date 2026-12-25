"""
How the eldritch serpent man's tail lies (docs/creature_models/serpent_man.md, "Its eldritch form"): on every frame of every clip it is laid afresh along one
line, from wherever the hips are, down to the ground and on along it, so that it bears him, stays on the ground whatever the trunk does, and slides along its
own way when he rears or sinks, as a snake's body feeds through its coil. What a clip keys:

    coil (how far wound: 1 about him in a ring, 0 let out behind; the ring's size, 1 as at rest; metres of it fed on along its way)
    wave (where in its period, 0..1; how far to either side, metres; from crest to crest, metres): the bends that carry him. Let out behind him, they run back
         along him as fast as he goes on, so each stays where it lies on the ground as he passes over it, as a snake's do
    trail (how far aside and ahead of where it lies at rest it is left, metres): a lunge goes out of the coil, and draws it after
    tip  (how far the tail's end is lifted off the ground, metres; how far it is swung to its left, metres)

Bound, it lies straight out behind him (serpent_man_eldritch_body.TAIL_LINE). His left is +x, he faces +z; metres.
"""

from __future__ import annotations

from math import tau

import numpy as np

import serpent_man_eldritch_body as made_by
import serpent_man_eldritch_tail as tails
from rig import qinv, qmul, qnorm, qrot

COUNT = 18
LIFT = 0.008  # and a hair more, for the plates that stand out from it
NAMES = tuple(f'tail{k}' for k in range(COUNT))
ROOT = 0.015  # the share of its line where its first joint is, inside the cloth
SQUASH = 1.05  # how high its middle lies on the ground, in its own half thickness
_LINE = made_by.line()
_LONG = tails.resampled(_LINE, 2)[1]


def _on(line, share):
    k = np.asarray(share, float) * (len(line) - 1)
    lo = np.clip(np.floor(k).astype(int), 0, len(line) - 2)
    t = (k - lo)[..., None]
    return line[lo] * (1 - t) + line[lo + 1] * t


SHARES = np.linspace(ROOT, 1.0, COUNT + 1)
JOINTS = _on(_LINE, SHARES)
RING = np.array([(0.00, -0.22), (0.06, -0.37), (0.24, -0.46), (0.44, -0.27), (0.49, 0.03), (0.37, 0.34), (0.05, 0.49), (-0.30, 0.41), (-0.50, 0.12), (-0.52, -0.22),
                 (-0.38, -0.56), (-0.10, -0.74), (0.22, -0.78)])  # wound: its way over the ground (x, z), about the place he rears from
BEHIND = -0.40  # let out: where it comes down behind him
FINE = 0.01  # the step its way is told at, metres


def _curve(points):
    """A smooth way through places on the ground, told every FINE metres."""
    from scipy.interpolate import CubicSpline
    at = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(points, axis=0), axis=1))])
    dense = CubicSpline(at, points)(np.linspace(0.0, at[-1], 1500))
    flat = np.stack([dense[:, 0], np.zeros(len(dense)), dense[:, 1]], 1)
    n = int(tails.resampled(flat, 2)[1] / FINE)
    return tails.resampled(flat, n)[0][:, [0, 2]]


def _ring():
    way = _curve(RING)
    more = int(_LONG / FINE) + 60 - len(way)  # (straight on past its end, so that there is always way enough)
    if more > 0:
        d = way[-1] - way[-2]
        way = np.concatenate([way, way[-1] + d * np.arange(1, more + 1)[:, None]])
    return way


WAY = _ring()


def rest():
    return {'coil': np.array([1.0, 1.0, 0.0]), 'wave': np.array([0.0, 0.0, 1.0]), 'trail': np.zeros(2), 'tip': np.array([0.0, 0.0])}


def bones(sk):
    for k, name in enumerate(NAMES):
        near = NAMES[max(0, k - 3):k] + NAMES[k + 1:k + 4]
        sk.bone(name, 'hips' if k == 0 else NAMES[k - 1], JOINTS[k], JOINTS[k + 1], kin=(*near, *(('spine',) if k < 2 else ())))


def _frame(d, up):
    d = d / np.linalg.norm(d)
    up = up - d * float(up @ d)
    up = up / np.linalg.norm(up)
    return np.stack([np.cross(up, d), up, d], 1)


def _bound():
    """Each bone's frame as it is bound: the way to its side, up its back, on along it."""
    _, _, ups = tails.frames(_LINE, (0.0, 0.0, -1.0))
    mids = np.clip(np.round(0.5 * (SHARES[1:] + SHARES[:-1]) * (len(_LINE) - 1)).astype(int), 0, len(_LINE) - 1)
    return [_frame(JOINTS[k + 1] - JOINTS[k], ups[mids[k]]) for k in range(COUNT)]


BOUND = _bound()
LENGTHS = np.linalg.norm(np.diff(JOINTS, axis=0), axis=1)
FIRST = (JOINTS[1] - JOINTS[0]) / LENGTHS[0]


def _smooth(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3 - 2 * t)


def ground(ch):
    """Its way over the ground from where it comes down, told every FINE metres: (n, 2), x and z."""
    wound, size, fed = ch.v('coil', (1.0, 1.0, 0.0))
    u, wide, long = ch.v('wave', (0.0, 0.0, 1.0))
    n = len(WAY)
    s = np.arange(n) * FINE
    ring = WAY * size
    out = np.stack([np.zeros(n), BEHIND - s], 1)
    way = ring * wound + out * (1.0 - wound)
    if fed:
        before = (way[1] - way[0]) / FINE
        way = _on(way, np.clip((s + fed) / s[-1], 0.0, 1.0)) + before * np.minimum(s + fed, 0.0)[:, None]  # (let back past its start, it goes on as it began)
    if wide:
        d = np.gradient(way, axis=0)
        d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9)
        side = np.stack([-d[:, 1], d[:, 0]], 1)
        grown = _smooth(s / 0.7) * (1.0 + 0.25 * _smooth((s - 1.0) / 1.5))
        way = way + side * (wide * grown * np.sin(tau * (u - s / long)))[:, None]
    return way + ch.v('trail', (0.0, 0.0))[:2]


def line(ch, hip, down, back):
    """The whole line it is laid along: from `hip`, going `down` there, to the ground and on. Every FINE metres or so."""
    way = ground(ch)
    r = made_by.girth
    foot = np.array([way[0, 0], 0.0, way[0, 1]])
    on = np.array([way[6, 0] - way[0, 0], 0.0, way[6, 1] - way[0, 1]])
    on /= np.linalg.norm(on)
    drop = max(0.12, hip[1])
    foot[1] = float(r(0.30)) * SQUASH
    a, b = hip + down * 0.52 * drop, foot - on * 0.46 * drop
    t = np.linspace(0.0, 1.0, 90)[:, None]
    fall = hip * (1 - t) ** 3 + 3 * a * t * (1 - t) ** 2 + 3 * b * t ** 2 * (1 - t) + foot * t ** 3
    whole = np.concatenate([fall[:-1], np.stack([way[:, 0], np.zeros(len(way)), way[:, 1]], 1)])
    step = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(whole, axis=0), axis=1))])
    share = ROOT + step / _LONG
    rests = r(np.clip(share, 0.0, 1.0)) * SQUASH + LIFT
    n = len(fall) - 1
    whole[n:, 1] = rests[n:]
    whole[:n, 1] = np.maximum(whole[:n, 1], rests[:n] * _smooth((step[:n] / max(step[n], 1e-6) - 0.35) / 0.4))
    lift, swing = ch.v('tip', (0.0, 0.0))
    if lift or swing:
        end = _smooth((share - 0.74) / 0.26)
        whole[:, 1] += lift * end
        d = np.gradient(whole, axis=0)
        side = np.stack([d[:, 2], np.zeros(len(d)), -d[:, 0]], 1)
        whole += side / np.maximum(np.linalg.norm(side, axis=1, keepdims=True), 1e-9) * (swing * end)[:, None]
    return whole, step, n


def _quat(m):
    from hands_facing import _turn_of
    return _turn_of(m)


def laid(sk, rot, pos, ch):
    """The tail's bones turned in `rot` so that it lies along its line, from where `rot` and `pos` bring the hips. Gives the line, and how far along the
    tail each place on it is."""
    chain, i = [], sk.index('hips')
    while i >= 0:
        chain.append(i)
        i = sk.parent[i]
    q, p = np.array([0.0, 0.0, 0.0, 1.0]), np.zeros(3)
    for i in reversed(chain):
        name = sk.names[i]
        p = p + qrot(q, sk.offset(i) + pos.get(name, 0.0))
        q = qmul(q, rot.get(name, np.array([0.0, 0.0, 0.0, 1.0])))
    head = p + qrot(q, sk.offset(sk.index(NAMES[0])))
    whole, step, n = line(ch, head, qrot(q, FIRST), qrot(q, BOUND[0][:, 1]))
    up = qrot(q, BOUND[0][:, 1])
    parent, k = q, 0
    for j, name in enumerate(NAMES):
        while k < len(whole) - 2 and np.linalg.norm(whole[k + 1] - head) < LENGTHS[j]:
            k += 1
        near, far = np.linalg.norm(whole[k] - head), np.linalg.norm(whole[k + 1] - head)
        t = np.clip((LENGTHS[j] - near) / max(far - near, 1e-6), 0.0, 1.0)
        d = whole[k] + (whole[k + 1] - whole[k]) * t - head
        d = d / np.linalg.norm(d)
        flat = float(_smooth((step[k] - step[n] * 0.45) / (step[n] * 0.55 + 0.25)))  # (its belly to the ground once it is down)
        up = up - d * float(up @ d)
        up = up / np.linalg.norm(up)
        level = np.array([0.0, 1.0, 0.0]) - d * d[1]
        up = up * (1.0 - flat) + level * flat
        frame = _frame(d, up)
        want = qnorm(_quat(frame @ BOUND[j].T))
        rot[name] = qmul(qinv(parent), want)
        parent, up = want, frame[:, 1]
        head = head + qrot(want, sk.tail[name] - sk.head[sk.index(name)])
    return whole, ROOT + step / _LONG
