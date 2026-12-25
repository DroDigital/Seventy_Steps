"""
Dr Muñoz's hands laid on his own body: a point of his chest as made carried where the pose puts it, and a palm laid on it facing the
way asked, within what a wrist can do (his change of phase, dr_munoz_pump.py); and how far a point of his chest is carried by his
second phase's bowed carriage beyond his first's (`shift`), so that what his hands do at his chest in his first phase they do at it in
his second (dr_munoz_clips.py, _fall.py, _cold.py).
"""

from __future__ import annotations

import numpy as np

from biped_blow import place, pose_of
from rig import qrot


def on_chest(mod, sk, keys, at):
    """Where the point `at` of his chest as made is in the pose `keys` make."""
    wq, wp = pose_of(mod, sk, keys)
    b = sk.index('chest')
    return wp[b] + qrot(wq[b], np.asarray(at, float) - sk.head[b])


def palm(mod, sk, keys, s):
    """The way the `s` palm faces in the pose `keys` make."""
    wq, _ = pose_of(mod, sk, keys)
    rest = np.asarray(mod.J['palm'], float) * ([1.0, 1.0, 1.0] if s == 'L' else [-1.0, 1.0, 1.0])
    return qrot(wq[sk.index('hand' + s)], rest)


def clasped(mod, sk, keys, s, at, facing, most=50.0):
    """`keys` with the `s` hand's palm laid on the point `at` of his chest as made (carried with the chest), facing as near `facing` (a
    way of his chest as made) as a wrist allows: each of its turns within `most` degrees."""
    out = dict(keys)
    w = 'wrist' + s
    for _ in range(2):
        out = place(mod, sk, out, s, 'palm' + s, on_chest(mod, sk, out, at))
        wq, _ = pose_of(mod, sk, out)
        want = qrot(wq[sk.index('chest')], np.asarray(facing, float) / np.linalg.norm(facing))
        wr = np.asarray(out[w], float)
        for step in (16.0, 8.0, 4.0, 2.0):
            best = (-(palm(mod, sk, {**out, w: wr}, s) @ want), wr)
            for i in range(3):
                for d in (-step, step):
                    trial = wr.copy()
                    trial[i] = np.clip(trial[i] + d, -most, most)
                    score = -(palm(mod, sk, {**out, w: trial}, s) @ want)
                    if score < best[0]:
                        best = (score, trial)
            wr = best[1]
        out[w] = wr
    return place(mod, sk, out, s, 'palm' + s, on_chest(mod, sk, out, at))


def shift(mod, sk, at):
    """How far the point `at` of his chest as made stands, carried as the phase being made carries him (his module's STAGE), from where
    his first phase's carriage puts it: nothing in his first."""
    was = mod.STAGE[0]
    try:
        now = on_chest(mod, sk, {}, at)
        mod.STAGE[0] = 0
        first = on_chest(mod, sk, {}, at)
    finally:
        mod.STAGE[0] = was
    return now - first
