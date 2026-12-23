"""
A sudden turn of a chain's bone shared out over the frames about it (2026-12-23, Cthulhu's feelers: what hangs, lies along the ground and is
flung comes to places where one way to lie gives over to another, and a tip that was curled one way is curled the other on the next frame).
A creature opts in by naming the bones: `EASED = [...]`. Every frame's turn is brought under `MOST` by giving the frames before it and after
it a share, evenly to both sides, so that nothing comes later than it did; a clip's first and last frames stay as they are. keykit.py calls
it when a clip is solved. (chainapart.py's `settle` holds a turn back from the first frame on, which leaves the whole chain late.)
"""

from __future__ import annotations

import numpy as np

MOST = np.radians(38.0)  # a frame's turn at the most
ROUNDS = 400


def _toward(a, b, t):
    """Each of `a` turned the share `t` of the way to `b`."""
    d = np.einsum('fi,fi->f', a, b)
    b = np.where(d[:, None] < 0, -b, b)
    th = np.arccos(np.abs(d).clip(0.0, 1.0))
    s = np.maximum(np.sin(th), 1e-9)[:, None]
    out = (np.sin((1.0 - t) * th)[:, None] * a + np.sin(t * th)[:, None] * b) / s
    out = np.where(th[:, None] < 1e-5, a, out)
    return out / np.linalg.norm(out, axis=1, keepdims=True)


def _turns(q):
    return 2.0 * np.arccos(np.abs(np.einsum('fi,fi->f', q[1:], q[:-1])).clip(0.0, 1.0))


def eased(q, loop=False, most=MOST):
    """One bone's rotations (F+1, 4), no turn between two frames over `most`."""
    n = len(q)
    if n < 4 or _turns(q).max() <= most:
        return q
    q = q.copy()
    for _ in range(ROUNDS):
        turn = _turns(q)
        if turn.max() <= most * 1.001:
            break
        for odd in (0, 1):  # (every second pair, then the others: each frame moved once at a time)
            at = np.arange(odd, n - 1, 2)
            turn = _turns(q)[at]
            at, turn = at[turn > most], turn[turn > most]
            if not len(at):
                continue
            share = 0.5 * (1.0 - 0.9 * most / turn)
            a, b = _toward(q[at], q[at + 1], share), _toward(q[at + 1], q[at], share)
            keep_a, keep_b = (at == 0) & (not loop), (at + 1 == n - 1) & (not loop)
            q[at] = np.where(keep_a[:, None], q[at], a)
            q[at + 1] = np.where(keep_b[:, None], q[at + 1], b)
        if loop:
            q[0] = q[-1] = q[0] if turn_of(q[0], q[1]) > turn_of(q[-1], q[-2]) else q[-1]
    for f in range(1, n):
        if q[f] @ q[f - 1] < 0:
            q[f] = -q[f]
    return q


def turn_of(a, b):
    return 2.0 * np.arccos(min(1.0, abs(float(a @ b))))


def ease(mod, sk, rot, loop=False):
    """A clip's rotations (F+1, B, 4), those of the bones the module names eased."""
    for name in getattr(mod, 'EASED', ()):
        i = sk.index(name)
        rot[:, i] = eased(rot[:, i], loop)
    return rot
