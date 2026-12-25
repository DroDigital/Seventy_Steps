"""
A biped's whole body carried by a clip: turned about its own middle and moved, whatever pose it is in (a woman stepping out of an angle
that is not in the room, a man turned from his table). A clip keys its poses facing ahead, and lays this over them as its last layer.
"""

from __future__ import annotations

import numpy as np

from rig import euler, qrot


def carried(mod, sk, yaw, by):
    """A clip's layer: the body in its pose turned `yaw(f)` degrees (to its left) about where it stands and moved `by(f)` metres. Its hands,
    feet, elbows and knees go with it; the bends of its trunk, its wrists and its fingers are its own already."""
    hips = np.asarray(sk.head[sk.index('hips')], float) + np.asarray(mod.CARRY.get('hips', (0.0, 0.0, 0.0)), float)

    def layer(f, ch):
        turn, go = float(yaw(f)), np.asarray(by(f), float)
        q = euler(0.0, turn, 0.0)
        ch['hips'] = qrot(q, hips + ch.v('hips')) + go - hips
        ch.add('hips_rot', (0.0, turn, 0.0))
        for s in 'LR':
            for limb in ('hand', 'foot'):
                ch[limb + s] = qrot(q, ch.v(limb + s)) + go
            for pole in ('elbow', 'knee'):
                ch[pole + s] = qrot(q, ch.v(pole + s))
            ch.add(f'foot{s}_rot', (0.0, turn, 0.0))
    return layer


def along(*keys):
    """A value over a clip's frames through (frame, value) keys, eased from each to the next: a number or a tuple."""
    at = [k[0] for k in keys]
    values = np.array([np.asarray(k[1], float) for k in keys])

    def value(f):
        i = int(np.clip(np.searchsorted(at, f, side='right') - 1, 0, len(at) - 2))
        t = float(np.clip((f - at[i]) / (at[i + 1] - at[i]), 0.0, 1.0))
        return values[i] + (values[i + 1] - values[i]) * (t * t * (3 - 2 * t))
    return value
