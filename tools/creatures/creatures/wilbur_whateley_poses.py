"""
Wilbur Whateley's poses and what his clips key his feelers with (docs/creature_models/wilbur_whateley.md): every channel a clip may
move, named as he is carried (`rest`); a feeler sent to a point (`sent`); a point about him by the game's bearing; his feelers' and
trunk's stir, the life they keep between his blows (`stir`); and `staged`, which makes a clip for his second phase (`<clip>@1`, the coat
flung wide and the feelers out: src/data/modelStages.ts). His left is +x, he faces +z.
"""

from __future__ import annotations

from math import cos, pi, radians, sin

import numpy as np

from biped_blow import held, pose_of
from motion import wander

import wilbur_whateley_feelers as feelers


def rest(b):
    """Every channel his clips key, as he is carried in the phase `b` (his carried pose) is of: a clip's first key and its last."""
    out = dict(held(b, 'footL', 'footR', 'footL_rot', 'footR_rot', 'kneeL', 'kneeR'), root_rot=(0, 0, 0), toeL=(0.0,), toeR=(0.0,))
    for k in ('morph_stowed', 'morph_legs', 'morph_eyes', 'morph_burst', 'morph_bare', 'coat', 'book', 'feel', 'tail'):
        out[k] = b[k]
    for n in feelers.NAMES:
        for k in ('rope_', 'reach_', 'wave_'):
            out[k + n] = b[k + n]
    return {k: np.asarray(v, float) for k, v in out.items()}


def sent(name, to, bow=(0.0, 0.0, 0.0), w=1.0):
    """The channel that lays chain `name` from its root to `to` (his frame), bowed by `bow` at its middle, `w` of the way from its hang."""
    return {'reach_' + name: np.array([*to, *bow, w], float)}


def aimed(keys):
    """The chains `keys` sends, aimed where they go but still hanging (no weight yet): keyed just after a clip's first frame, a chain
    then swings from its hang toward its point as its weight grows, never drawn through its own root from the point it rests at."""
    return {k: np.array([*np.asarray(v, float)[:6], 0.0]) for k, v in keys.items() if k.startswith('reach_')}


def root(mod, sk, keys, name):
    """Where chain `name`'s root is in the pose `keys` make."""
    from rig import qrot
    wq, wp = pose_of(mod, sk, keys)
    h = sk.index('hips')
    return wp[h] + qrot(wq[h], feelers.joints(name)[0] - sk.head[h])


def bearing(deg, reach, height):
    """A point about him: `deg` degrees to his right of straight ahead (the game's arc), `reach` out, `height` up."""
    a = radians(deg)
    return np.array([-sin(a) * reach, height, cos(a) * reach])


def stir(n, amount=1.0, loop=True, f0=0, f1=None, phase=0.0):
    """A layer: each feeler and the trunk stirring of itself, its end drifting on its own uneven beat (they "protruded limply", alive:
    never still). In a loop of `n` frames it closes; in a clip that ends it rises and dies away between `f0` and `f1`, so the clip begins
    and ends as he is carried. In his first phase (the coat buttoned) it moves nothing: the feelers are put away."""
    def layer(f, ch):
        if float(np.asarray(ch.v('morph_stowed', (0.0,))).ravel()[0]) > 0.0:
            return
        if loop:
            u, env = (f % n) / n, 1.0
        else:
            end = n if f1 is None else f1
            if not f0 < f < end:
                return
            u = (f - f0) / max(1.0, end - f0)
            env = sin(pi * u) ** 2
            u *= 0.4
        for k, name in enumerate(feelers.NAMES):
            big = 0.7 if name == feelers.TRUNK else 1.0
            x = 0.07 * wander(u, 2 + k % 3, seed=1.7 * k + 0.3 + phase)
            y = 0.05 * wander(u, 2 + (k + 1) % 2, seed=0.9 * k + 2.2 + phase)
            z = 0.06 * wander(u, 3, seed=2.3 * k + 1.1 + phase)
            ch.add('rope_' + name, (amount * env * big * x, amount * env * big * (0.5 * y + 0.04 * cos(2 * pi * u * 2 + k)), amount * env * big * z))
    return layer


def staged(make, k=1):
    """A clip maker for his phase `k`: the same clip made from that phase's carried pose (his module's STAGE), named `<clip>@k`."""
    def made(sk, mod):
        was = mod.STAGE[0]
        mod.STAGE[0] = k
        try:
            c = make(sk, mod)
        finally:
            mod.STAGE[0] = was
        c.name = f'{c.name}@{k}'
        return c
    made.__name__ = getattr(make, '__name__', 'clip') + f'@{k}'
    return made
