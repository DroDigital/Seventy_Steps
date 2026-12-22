"""
The shantak's carried clips of the air (docs/creature_models/shantak.md): `fly`, which the game plays in place of standing, going, running
and turning wherever it holds the body aloft (render/models/modelPlayer.ts), and the flinches of a wounded body. It hangs on heavy whirring
beats, more than one a second and a half, that throw the whole of it up and let it drop: the neck gives the other way to keep the head
where it looks, the legs swing late and the tail trails; no beat is as deep as the last, and it rolls a little from wing to wing. All the
while the long head goes from one side to the other, is cocked, leers, and once in a round titters. Its clips of the ground are
shantak_ground.py's, its blows shantak_blows.py's and shantak_far.py's, its stagger and its fall shantak_fall.py's. Every pose and timing
invented, fitting: the sheet.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import shantak_kit as kit
from keykit import Clip
from motion import wander
from shantak_rig import NECK, SIDES, TAIL


def fly(sk, mod):
    n, beats = 160, 4
    c = Clip('fly', n, loop=True, base=kit.aloft())

    def life(f, ch):
        u = f / n
        a = tau * beats * u + 0.24 * sin(tau * u + 0.7) + 0.16 * sin(2 * tau * u + 2.1)
        size = 1.0 + 0.10 * sin(2 * tau * u + 1.2) + 0.06 * sin(tau * u + 0.4)
        roll = wander(u, 1, seed=2.4)
        kit.add(ch, kit.beat(a, 0.96 * size, 1.0, (0.05 * roll, -0.05 * roll)))
        kit.add(ch, kit.heave(a, size))
        ch.add('root', (0.05 * wander(u, 1, seed=0.9), 0.03 * wander(u, 1, seed=3.3), 0.05 * wander(u, 1, seed=5.1)))
        ch.add('hips_rot', (1.5 * wander(u, 1, seed=1.8), 2.4 * wander(u, 1, seed=1.2), 3.6 * roll))
        ch.add('chest', (0.0, 1.2 * wander(u, 1, seed=0.8), -1.4 * roll))
        side = 1.5 * sin(tau * u + 0.5) - 0.5 * sin(tau * u + 0.5) ** 3  # (it looks to one side a while, and then to the other)
        for k, name in enumerate(NECK):
            ch.add(name, (1.5 * wander(u, 2, seed=0.5 + 0.4 * k), (3.0, 4.5, 5.0, 4.0)[k] * side, -0.8 * roll))
        cock = wander(u, 2, seed=3.6)
        ch.add('head', (3.0 * wander(u, 2, seed=1.5) - 1.0, 6.0 * side, 12.0 * cock - 1.2 * roll))
        titter = kit.window(u, 0.58, 0.70, 0.06, 0.06)
        ch.add('gape', (3.0 + 3.0 * sin(a - 0.8) + titter * (7.0 + 6.0 * sin(tau * 21 * u)),))
        ch.add('head', (titter * 1.6 * sin(tau * 21 * u - 1.0), 0.0, 0.0))
        for s, m in zip(SIDES, (1.0, -1.0)):
            ch.add('leer' + s, (9.0 * max(0.0, m * side) + 6.0 * titter,))
            ch.add('leg' + s, (3.0 * wander(u, 1, seed=0.3 + m), 4.0 * wander(u, 2, seed=1.0 + m), 0.0))
            ch.add('hip' + s, (0.0, 1.5 * wander(u, 1, seed=2.0 - m)))
            ch.add('toes' + s, (9.0 * wander(u, 3, seed=1.0 + 1.4 * m), 3.0 * wander(u, 2, seed=m)))
        for k, name in enumerate(TAIL):
            ch.add(name, (0.0, (1.6 + 1.1 * k) * wander(u, 1, seed=0.8 - 0.3 * k), 0.0))
        kit.flick(ch, u, 1.0, 0.4)
    c.layer(life)
    return c


def _flinch(name, push, trunk, neck, left, right):
    """A wound's flinch in the air: knocked from one side, the neck whipped the other way and the head after it, the beat lost for a
    moment, one wing thrown up and the other dropped, the legs kicked; and it catches itself on a hard beat."""
    def make(sk, mod):
        n, peak = 20, 4
        b = kit.rest_of()
        c = Clip(name, n, base=b)
        hit = dict(root=push, hips_rot=b['hips_rot'] + trunk, chest=b['chest'] + 0.5 * np.array(trunk), gape=(27.0,))
        for k, bone in enumerate(NECK):
            hit[bone] = b[bone] + (0.9, 1.0, 0.7, -0.4)[k] * np.array(neck)
        hit['head'] = b['head'] - 0.8 * np.array(neck)
        hit.update({k: v for k, v in (kit.wings(**left, sides='L') | kit.wings(**right, sides='R')).items()})
        for s, d in zip(SIDES, (1.0, 0.6)):
            hit['leg' + s] = b['leg' + s] + d * np.array([-16.0, 18.0, 10.0])
            hit['toes' + s] = np.array([4.0, 6.0])
            hit['leer' + s], hit['ear' + s] = np.array([15.0]), np.array([34.0, -6.0, 0.0])
        for k, bone in enumerate(TAIL):
            hit[bone] = b[bone] + np.array([-3.0 - 1.4 * k, -0.35 * trunk[1] - 0.2 * trunk[2], 0.0])
        c.key(0, **{k: b[k] for k in hit})
        c.key(peak, ease='out', **hit)
        back = {k: b[k] - 0.22 * (np.asarray(v, float) - b[k]) for k, v in hit.items()}
        back.update({k: b[k] for k in ('gape', 'leerL', 'leerR', 'toesL', 'toesR', 'foldL', 'foldR')})
        c.key(12, ease='smooth', **back)
        c.key(n, ease='smooth', **{k: b[k] for k in hit})
        return c
    return make


UP = dict(arm=26.0, fore=8.0, hand=12.0, sweep=-10.0, twist=-6.0, fold=0.12, cup=-6.0, curl=-10.0)
OUT = dict(arm=-14.0, fore=-8.0, hand=-9.0, sweep=8.0, twist=8.0, fold=0.36, cup=8.0, curl=10.0)
hurt_front = _flinch('hurt_front', (0.0, 0.05, -0.16), (-12.0, 0.0, 0.0), (9.0, 0.0, 0.0), UP, UP)
hurt_back = _flinch('hurt_back', (0.0, 0.0, 0.15), (11.0, 0.0, 0.0), (-9.0, 0.0, 0.0), OUT, OUT)
hurt_left = _flinch('hurt_left', (-0.13, 0.02, 0.0), (0.0, -7.0, 11.0), (0.0, 9.0, -3.0), UP, OUT)
hurt_right = _flinch('hurt_right', (0.13, 0.02, 0.0), (0.0, 7.0, -11.0), (0.0, -9.0, 3.0), OUT, UP)


def clips(sk, mod):
    import shantak_blows as blows
    import shantak_fall as fall
    import shantak_far as far
    import shantak_ground as ground
    makes = [*ground.clips(), hurt_front, hurt_back, hurt_left, hurt_right, fly, fall.stagger, fall.death, *blows.clips(), *far.clips()]
    return [make(sk, mod) for make in makes]
