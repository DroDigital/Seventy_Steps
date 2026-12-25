"""
A limb whose two ends are both led somewhere, turned round itself as it was the frame before (2026-12-24, Phase 20c: the Daemon Pipers' arms, each
from a moving heap to a paw on a moving flute). A solver that poses one frame at a time can lay such a limb's joints where they belong, but which
side of it is up has no answer of its own where the limb is folded back on itself: there it flips from one frame to the next. A creature opts in by
naming its limbs: `STEADY = {(carrier, end): [bones from the root out]}`, `end` the last bone, which stays as it was solved. Every stretch of a limb is
then carried through the clip by the least turn that follows where it points, as its carrier has it, from the pose the clip begins in; what that
leaves it short of the pose the clip ends in is let in evenly over the whole of it. No joint moves from its place. keykit.py calls it when a clip
is solved.
"""

from __future__ import annotations

import numpy as np

from rig import between, qinv, qmul, qnorm, qrot, quat


def _round(q, axis):
    """How far a turn goes about an axis, in degrees (-180..180)."""
    a = np.degrees(2.0 * np.arctan2(float(q[:3] @ axis), float(q[3])))
    return (a + 180.0) % 360.0 - 180.0


def steady(mod, sk, rot, pos, loop=False):
    limbs = getattr(mod, 'STEADY', None)
    if not limbs:
        return rot, pos
    n = len(rot)
    world = [sk.world({b: rot[f, i] for i, b in enumerate(sk.names)}, {b: pos[f, i] for i, b in enumerate(sk.names)}) for f in range(n)]
    t = np.linspace(0.0, 1.0, n)
    s = t * t * (3.0 - 2.0 * t)
    for (carrier, end), bones in limbs.items():
        c, at = sk.index(carrier), [sk.index(b) for b in bones]
        far = [*at[1:], sk.index(end)]
        up = [w[0][c] for w in world]
        P = np.array([[qrot(qinv(up[f]), world[f][1][i] - world[f][1][c]) for i in [*at, far[-1]]] for f in range(n)])  # in the carrier's frame
        Q = np.array([[qmul(qinv(up[f]), world[f][0][i]) for i in at] for f in range(n)])
        way = np.diff(P, axis=1)
        way /= np.maximum(np.linalg.norm(way, axis=2, keepdims=True), 1e-9)
        T = Q.copy()
        for k in range(len(at)):
            for f in range(1, n):
                T[f, k] = qnorm(qmul(between(way[f - 1, k], way[f, k]), T[f - 1, k]))
            off = _round(qmul(Q[-1, k], qinv(T[-1, k])), way[-1, k])
            for f in range(n):
                q = qmul(quat(way[f, k], off * s[f]), T[f, k])
                # (what the solver has of the bend at a joint that is no turn about the stretch is kept)
                lean = qmul(Q[f, k], qinv(q))
                T[f, k] = qnorm(qmul(qmul(lean, quat(way[f, k], -_round(lean, way[f, k]))), q))
        # written back as each is carried by the one before it, every joint where it was
        for f in range(n):
            Up, Pp, head = up[f], world[f][1][c], sk.head[c]
            for k, i in enumerate([*at, far[-1]]):
                q = qmul(up[f], T[f, k]) if k < len(at) else world[f][0][i]
                rot[f, i] = qnorm(qmul(qinv(Up), q))
                pos[f, i] = qrot(qinv(Up), world[f][1][i] - Pp) - (sk.head[i] - head)
                Up, Pp, head = q, world[f][1][i], sk.head[i]
    for b in range(len(sk.names)):
        for f in range(1, n):
            if rot[f, b] @ rot[f - 1, b] < 0:
                rot[f, b] = -rot[f, b]
    return rot, pos
