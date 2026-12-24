"""
How 'Umr at-Tawil ends, if you strike him down after he has yielded (docs/creature_models/umr_at_tawil.md, Phase 19c): the light goes in, and there is no sphere; the
nimbus goes out from the root of it; and the cloth comes down over nothing. The air goes out of it, and it is some cloth on the floor.
"""

from __future__ import annotations

import numpy as np

import umr_kit as kit
import umr_rig as rig
from umr_kit import MOVES, bump, hangs, path, rest, rung, shot, smooth

OUT, DROPS, DOWN = 9, 10, 47  # the light is in; it is let go; the top of it is on the floor

LIES = {'L': ((-0.55, -0.05, 0.9), (0.72, 0.10, 0.98), (1.0, 0.0, -0.25)), 'R': ((-0.35, -0.05, -0.95), (-1.02, 0.10, 0.30), (-0.30, 0.0, 1.0))}  # how each fold lies in the end, in a curve of its own: the way its end goes, what that is let down toward, the way it leaves the heap


def death():
    n = MOVES['death']['frames']
    c = shot('death', n, 2, only=True)
    base = rest(2)

    def to(name, *keys):
        c.keys[name] = [(float(f), np.ravel(np.asarray(v, float)), e) for f, v, e in ((0, base[name], 'cr'), *keys)]
    to('lit', (3, (2.0, 0, 1.9), 'snap'), (OUT, (0, 0, 0.5), 'in'), (OUT + 8, (0, 0, 0), 'cr'), (n, (0, 0, 0), 'cr'))
    to('blaze', (3, (1.25,), 'snap'), (OUT + 9, (0.0,), 'in'), (n, (0.0,), 'cr'))
    to('crown', (DROPS, (rig.CROWN,), 'cr'), (DROPS + 9, (2.66,), 'in'), (DROPS + 23, (1.36,), 'linear'), (DOWN - 5, (0.42,), 'linear'), (DOWN + 3, (0.22,), 'out'), (n, (0.20,), 'cr'))
    to('girth', (4, (1.0, 0.97, 0.96, 1.0), 'cr'), (DROPS + 12, (0.95, 0.80, 0.84, 1.06), 'smooth'), (DOWN, (1.0, 1.0, 1.0, 1.0), 'smooth'), (n, (1.0, 1.0, 1.0, 1.0), 'cr'))
    to('flare', (DROPS + 4, (-2.0,), 'cr'), (DROPS + 13, (11.0,), 'out'), (DROPS + 26, (4.0,), 'smooth'), (n, (0.0,), 'smooth'))
    to('head', (6, (-8, 0, 0), 'out'), (DROPS + 12, (12, 0, 6), 'smooth'), (DOWN, (38, 0, 14), 'smooth'), (n, (41, 0, 15), 'smooth'))
    to('bend', (6, (-5, 0, 0), 'out'), (DROPS + 16, (7, 6, 3), 'smooth'), (DOWN, (0, 10, 0), 'smooth'), (n, (0, 10, 0), 'cr'))
    c.keys['air'] = [(0.0, np.array([1.0]), 'cr'), (float(DOWN - 4), np.array([1.0]), 'cr'), (float(DOWN + 13), np.array([0.35]), 'out'), (float(n - 4), np.array([0.0]), 'smooth'), (float(n), np.array([0.0]), 'cr')]
    for i, name in enumerate(('sh0', 'sh2', 'sh5')):
        to(name, (DROPS + 5 * i, base[name], 'cr'), (DROPS + 12 + 5 * i, (0.0,), 'smooth'), (n, (0.0,), 'cr'))
    for i, (s, x) in enumerate(rig.SIDES.items()):
        lag = 4 * i
        to('end' + s, (DROPS + 3 + lag, base['end' + s], 'cr'), (DROPS + 18 + lag, (0.62 * x, 0.98, 0.62), 'smooth'), (DOWN + 2 + lag, np.add(LIES[s][1], (0, 0.2, 0)), 'smooth'), (n, LIES[s][1], 'smooth'))
        to('endway' + s, (DROPS + 12 + lag, (0.3 * x, -0.9, 0.3), 'smooth'), (DOWN + lag, LIES[s][0], 'smooth'), (n, LIES[s][0], 'cr'))
        to('leave' + s, (DROPS + 16, (0.6 * x, -0.5, 0.5), 'smooth'), (DOWN, LIES[s][2], 'smooth'), (n, LIES[s][2], 'cr'))
    gone = path((2, 1.0), (4, 1.06), (OUT, 0.0, 'in'))

    def layer(f, ch):
        ch['scale_sphere'] = np.full(3, max(1e-3, float(np.ravel(gone(f))[0])))
        falls = bump(f, DROPS, DOWN + 6)
        ch['still'] = np.array([1.0 - 0.8 * falls])
        ch.add('ruffle', (9.0 * falls, 0.0)).add('wave', (6.0 * falls, 0.0))
        kit.shift(ch, 'ruffle', 0.022 * f * (1 - smooth(DOWN, n, f)))
        r = rung(f - DROPS - 8, 24, 10) * (1 - smooth(DOWN, n, f))
        for s, x in rig.SIDES.items():
            ch.add('belly' + s, (0.05 * x * r, 0.14 * bump(f, DROPS + 4, DOWN + 8), 0.05 * r)).add('roll' + s, (34.0 * smooth(DROPS, DOWN + 10, f) * x,))
    c.layer(layer).mark(snd_wake=1, snd_swing=DROPS + 2)
    return hangs(c, 2, lambda f: 1.0 - smooth(DOWN, n - 8, f))


def clips(sk, mod):
    return [death()]
