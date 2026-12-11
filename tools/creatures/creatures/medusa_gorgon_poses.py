"""
The Gorgon's poses and what her blows key her ropes with (docs/creature_models/medusa_gorgon.md): the carried pose with every channel a
clip may move named in it, her body turned about where she stands (a dance's turn), and a rope sent to a point (`sent`), its knot or
its end laid where a blow wounds. Her left is +x, she faces +z.
"""

from __future__ import annotations

from math import cos, radians, sin

import numpy as np

from biped_blow import held, pose_of
from rig import qrot

import medusa_gorgon_hair as hair

ROPE_ZERO = {**{'rope_' + n: (0.0, 0.0, 0.0) for n in hair.NAMES}, **{'reach_' + n: (*hair.joints(n)[-1], 0.0, 0.0, 0.0, 0.0) for n in hair.NAMES},
             **{'wave_' + n: (0.0, 0.0, 0.0) for n in hair.NAMES}}


def rest(b):
    """Every channel her clips key, as she is carried: a clip's first key and its last (a rope's reach at rest is its own end, where
    it hangs: sent from there it swings out, not up from the ground)."""
    out = dict(held(b, 'footL', 'footR', 'footL_rot', 'footR_rot', 'kneeL', 'kneeR'), root_rot=(0, 0, 0), toeL=(0.0,), toeR=(0.0,),
               hair=(0.0, 0.0, 0.0), free=(0.0, 0.0, 0.0, 0.0), **ROPE_ZERO)
    return {k: np.asarray(v, float) for k, v in out.items()}


def sent(name, to, bow=(0.0, 0.0, 0.0), w=1.0):
    """The channel that lays rope `name` from its root to `to` (her frame), bowed by `bow` at its middle, `w` of the way from its hang."""
    return {'reach_' + name: np.array([*to, *bow, w], float)}


def root(mod, sk, keys, name):
    """Where rope `name`'s root is in the pose `keys` make."""
    wq, wp = pose_of(mod, sk, keys)
    h = sk.index('head')
    return wp[h] + qrot(wq[h], hair.joints(name)[0] - sk.head[h])


def head(mod, sk, keys):
    wq, wp = pose_of(mod, sk, keys)
    return wp[sk.index('head')], wq[sk.index('head')]


def spun(v, yaw):
    """A point turned `yaw` degrees to her left about the vertical through her middle."""
    a = radians(yaw)
    v = np.asarray(v, float)
    return np.array([v[0] * cos(a) + v[2] * sin(a), v[1], -v[0] * sin(a) + v[2] * cos(a)])


def bearing(deg, reach, height):
    """A point about her: `deg` degrees to her right of straight ahead (the game's arc), `reach` out, `height` up."""
    a = radians(deg)
    return np.array([-sin(a) * reach, height, cos(a) * reach])


def turned(keys, yaw):
    """`keys` with her whole body turned `yaw` degrees to her left about where she stands: her feet, knees, hands and elbows with it."""
    out = dict(keys)
    for n in ('footL', 'footR', 'kneeL', 'kneeR', 'handL', 'handR', 'elbowL', 'elbowR'):
        if n in keys:
            out[n] = spun(keys[n], yaw)
    for n in ('footL_rot', 'footR_rot'):
        out[n] = np.asarray(keys[n], float) + [0.0, yaw, 0.0]
    out['root_rot'] = np.asarray(keys.get('root_rot', (0.0, 0.0, 0.0)), float) + [0.0, yaw, 0.0]
    out['hips'] = spun(keys.get('hips', (0.0, 0.0, 0.0)), yaw)
    return out


def knot(mod, sk, keys, name):
    """Where rope `name`'s knotted end is in the pose `keys` make."""
    from biped_blow import point
    anchor = {'braidL': 'knotL', 'braidR': 'knotR'}.get(name, 'tip' + name[-1])
    return point(mod, sk, keys, anchor)
