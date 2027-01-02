"""
What the smallest bodies share (docs/FAUNA_MODELS.md): the birds, the bat, the moth and the rat are rigged by plain rules, not by the great creatures'
keyed kit. A body is its sculpt turned to the game's axes (+z ahead, +y up, its left +x) and brought to size; its joints are given in metres; the
weights are ramps along its length and along each limb, mixed a little along the skin. A clip is a function of the frame that says each bone's turn.
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
for _p in (HERE.parent / 'mounts', HERE.parent / 'creatures'):
    sys.path.insert(0, str(_p))
import soft_skin  # noqa: E402
from rig import IDENT, Skeleton, between, euler, qinv, qmul, qrot, slerp, two_bone  # noqa: E402, F401

TAU = 2 * np.pi


def ramp(a, b, x):
    """0 at `a`, 1 at `b`, eased, whichever is the greater."""
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def swing(x, at=0.0):
    """A smooth hump over 0..1, highest at the middle, 0 beyond: a move made and taken back."""
    t = np.clip(x - at, 0.0, 1.0)
    return np.sin(np.pi * t) ** 2


def tilted(p, degrees, about=(0.0, 0.0), share=1.0):
    """Points pitched about the axis across them at `about` (y, z): above zero, what is ahead goes up."""
    a = np.radians(degrees) * share
    y, z = p[:, 1] - about[0], p[:, 2] - about[1]
    out = p.copy()
    out[:, 1] = about[0] + y * np.cos(a) + z * np.sin(a)
    out[:, 2] = about[1] - y * np.sin(a) + z * np.cos(a)
    return out


def turned(p, degrees, about=(0.0, 0.0), share=1.0):
    """Points turned about an upright axis at `about` (x, z): above zero, what is ahead goes to its left."""
    a = np.radians(degrees) * share
    x, z = p[:, 0] - about[0], p[:, 2] - about[1]
    out = p.copy()
    out[:, 0] = about[0] + x * np.cos(a) + z * np.sin(a)
    out[:, 2] = about[1] - x * np.sin(a) + z * np.cos(a)
    return out


def skeleton(joints):
    """`joints` [(name, parent, (x, y, z))]; a name that ends in L is made again on the right."""
    sk = Skeleton()
    for name, parent, at in joints:
        for side in ('LR' if name.endswith('L') else ' '):
            own = name[:-1] + side if side != ' ' else name
            above = parent[:-1] + side if parent and side != ' ' and parent.endswith('L') else parent
            sk.bone(own, above, np.array(at, float) * (-1.0 if side == 'R' else 1.0, 1.0, 1.0))
    return sk


class Shares:
    """The weights as they are laid on, from the root out: each `take` gives a bone its share of what the bones before it hold there."""

    def __init__(self, sk, count):
        self.sk = sk
        self.w = np.zeros((count, len(sk.names)))
        self.w[:, 0] = 1.0

    def take(self, name, share):
        share = np.clip(share, 0.0, 1.0)
        self.w *= (1.0 - share)[:, None]
        self.w[:, self.sk.index(name)] += share
        return self

    def mixed(self, tris, rounds, free=1.0):
        return soft_skin.softened(self.w, tris, rounds, np.broadcast_to(free, len(self.w)).astype(float)) if rounds else self.w


def wander(u, seed, waves=((1, 1.0), (2, 0.6), (3, 0.35))):
    """A slow, uneven to and fro over a loop (`u` 0..1), about -1..1: whole waves only, so that it closes."""
    return sum(k * np.sin(TAU * (n * u + seed * (0.37 + 0.21 * n))) for n, k in waves) / sum(k for _, k in waves)


def looks(f, n, beats, turn=5.0):
    """A bird's quick looks about: `beats` [(frame, (yaw, pitch, tilt))], held, each reached in `turn` frames; closed over a loop of `n`."""
    held = np.array(beats[-1][1], float)
    for i, (at, to) in enumerate(beats):
        k = ramp(at, at + turn, f)
        held = held * (1 - k) + np.array(to, float) * k
    return held


def solved(sk, name, frames, pose, loop=False, stride=0.0, markers=None):
    """A clip as keykit.clip_block takes it: `pose(f)` -> {bone: (pitch, yaw, roll) degrees} and, under `at`, {bone: offset in metres}."""
    rot = np.tile(IDENT, (frames + 1, len(sk.names), 1)).astype(float)
    pos = np.zeros((frames + 1, len(sk.names), 3))
    for f in range(frames + 1):
        said = pose(f % frames if loop else f)
        for bone, turn in said.items():
            if bone != 'at':
                q = np.asarray(turn, float)
                rot[f, sk.index(bone)] = q if len(q) == 4 else euler(*q)
        for bone, off in said.get('at', {}).items():
            pos[f, sk.index(bone)] = off
    for b in range(len(sk.names)):  # (each turn on the same side as the one before: the game goes between them the short way)
        for f in range(1, frames + 1):
            if rot[f, b] @ rot[f - 1, b] < 0:
                rot[f, b] *= -1
    return {'name': name, 'frames': frames, 'loop': loop, 'stride': stride, 'markers': markers or {}, 'rot': rot, 'pos': pos}


def unturned(turn, by):
    """A turn that takes back a share of another: a head held level over a body that pitches."""
    return qmul(qinv(euler(*(np.asarray(by, float)))), euler(*turn))


def reached(sk, bones, held, root, target, pole):
    """
    A limb of two bones bent so that its end comes to `target`: `bones` its upper, its lower and what hangs at its end; `held` the turn its upper bone is
    carried by and `root` where its first joint is, in the world; `pole` the side its middle joint goes to. The two bones' own turns, the lower's in the
    world, and where its end is (short of the target, if that is out of reach).
    """
    upper, lower, end = (sk.head[sk.index(b)] for b in bones)
    mid, tip = two_bone(np.asarray(root, float), np.linalg.norm(lower - upper), np.linalg.norm(end - lower), np.asarray(target, float), np.asarray(pole, float))
    first = between(lower - upper, mid - root)
    second = between(end - lower, tip - mid)
    return qmul(qinv(held), first), qmul(qinv(first), second), second, tip


def within(outline, p):
    """How far inside a closed outline each flat point (N, 2) lies: below zero outside it."""
    a = np.asarray(outline, float)
    b = np.roll(a, -1, axis=0)
    far = np.full(len(p), np.inf)
    inside = np.zeros(len(p), bool)
    for (ax, ay), (bx, by) in zip(a, b):
        d = np.array([bx - ax, by - ay])
        t = np.clip(((p - (ax, ay)) @ d) / (d @ d), 0.0, 1.0)
        far = np.minimum(far, np.hypot(p[:, 0] - ax - t * d[0], p[:, 1] - ay - t * d[1]))
        if ay != by:
            inside ^= ((ay > p[:, 1]) != (by > p[:, 1])) & (p[:, 0] < ax + (p[:, 1] - ay) * (bx - ax) / (by - ay))
    return np.where(inside, far, -far)


class Stance(dict):
    """What a small body does at one moment, by part: three numbers each, (pitch, yaw, roll) in degrees or a way (x, y, z); what is not named rests."""

    def __missing__(self, part):
        return np.zeros(3)

    def add(self, part, value, share=1.0):
        self[part] = self[part] + np.asarray(value, float) * share
        return self

    def to(self, part, value, share):
        """A part brought from what it does to something else."""
        self[part] = self[part] * (1 - share) + np.asarray(value, float) * share
        return self


def beat(f, at, frames):
    """A move made and taken back, 0..1..0, over `frames` from `at`: quick to come, slower to go."""
    t = (f - at) / frames
    return float(ramp(0, 0.32, t) * ramp(1, 0.42, t))


def rung(f, at, period, fade):
    """A shake set going at `at`, that dies away: -1..1."""
    t = f - at
    return 0.0 if t <= 0 else float(np.exp(-t / fade) * np.sin(TAU * t / period) * ramp(0, 2, t))


def held(f, a, b, come, go):
    """1 from `a` to `b`, reached in `come` frames and left in `go`."""
    return float(ramp(a, a + come, f) * ramp(b + go, b, f))
