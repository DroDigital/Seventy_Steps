"""
Nodens's reeling and his going (docs/creature_models/nodens.md, Phase 21a). Reeling he is thrown back on his heels and the shell with him; an arm goes
out for the balance he has lost, and the two under him bring it level by turns. He does not die as things do: he bows his head, lifts one open
hand, and the dolphins go down with all of it as into deep water, first their heads, then the shell tipped after them, then he, his locks borne
up by what he sinks through, his hand the last of him. The ground closes: no body lies.
"""

from __future__ import annotations

import numpy as np

from keykit import Clip
from nodens_blows import bears, live
from nodens_clips import MOVES, bow
from nodens_poses import bent, burning, own, shoulder, swimming, toward
from swim_poses import rest, smooth
from swim_rig import SIGN
from swim_trail import Trail

DEEP = 3.7  # how far down he is gone, metres


def stagger(sk, mod):
    n = MOVES['stagger']['frames']
    b = mod.base(sk)
    r = rest(b)
    c = Clip('stagger', n, base=b)
    c.key(0, **r)
    flung = bow(r, (0.03, -0.05, -0.13), -27.0, 14.0, 8.0, -8.0, -12.0, shell=(-11.0, 3.0, 4.0), shell_at=(0.0, 0.0, -0.18), jaw=(9.0, 0.0, 0.0), clavL=(0.0, 0.0, 12.0), clavR=(0.0, 0.0, -10.0),
                **bears(r, (-0.10, -7.0), (0.02, -9.0), -0.08))
    flung = toward(mod, sk, dict(flung, elbowL=np.array([0.8, 0.2, -0.5]), curlL=np.array([6.0]), spreadL=np.array([12.0])), 'L', 'palmL', shoulder(mod, sk, flung, 'L') + [0.66, -0.10, 0.34], share=0.88,
                   palm=(0.10, -0.75, 0.65), fingers=(0.80, 0.25, 0.50))
    flung = dict(flung, hangR=np.array([-0.42, -0.36, 0.30]), curlR=np.array([20.0]))
    c.key(6, ease='out', **flung)
    c.key(15, ease='smooth', **bow(r, (-0.03, -0.07, 0.02), 19.0, -8.0, -6.0, 6.0, -8.0, shell=(6.0, -2.0, -4.5), shell_at=(0.0, 0.0, 0.05), hangL=r['hangL'] + [0.15, 0.13, 0.15], hangR=r['hangR'] + [-0.12, 0.16, 0.10],
                                   curlL=(10.0,), curlR=(10.0,), jaw=(3.0, 0.0, 0.0), **bears(r, (0.05, 3.0), (-0.09, 5.0), 0.02)))
    c.key(25, ease='smooth', **bow(r, (0.01, -0.01, -0.01), -4.0, 4.0, 2.0, -3.0, 2.0, shell=(-2.5, 1.0, 2.0), hangL=r['hangL'] + [0.05, 0.03, 0.05], hangR=r['hangR'] + [0.03, 0.02, 0.06],
                                   **bears(r, (-0.02, -1.0), (0.03, -1.5))))
    c.key(n, ease='smooth', **r)
    c.key(0, morph_flames=b['morph_flames']).key(6, ease='out', morph_flames=(0.9,)).key(n, ease='smooth', morph_flames=b['morph_flames'])
    return live(c, mod, sk, n, 0.8, free='', depth=0.4, home=10)


def death(sk, mod):
    n = MOVES['death']['frames']
    b = mod.base(sk)
    r = rest(b)
    c = Clip('death', n, base=b)
    c.key(0, **r)
    c.key(9, ease='out', **bow(r, (0.0, -0.05, -0.08), -14.0, 6.0, 3.0, -4.0, -8.0, shell=(-6.0, 1.0, 3.0), hangL=r['hangL'] + [0.08, 0.08, 0.10], hangR=r['hangR'] + [-0.08, 0.10, 0.10], curlL=(12.0,)))
    bowed = bow(r, (0.0, -0.03, 0.0), 10.0, 4.0, 0.0, -2.0, 24.0, shell=(4.0, 0.0, -1.0), clavR=(0.0, 0.0, -10.0))
    bowed = toward(mod, sk, dict(bowed, elbowR=np.array([-0.9, -0.3, 0.2]), curlR=np.array([10.0]), spreadR=np.array([8.0])), 'R', 'palmR', shoulder(mod, sk, bowed, 'R') + [-0.22, 0.42, 0.52], share=0.86,
                   palm=(0.10, 0.10, 1.0), fingers=(-0.05, 1.0, 0.05))
    c.key(26, ease='smooth', **bowed)
    lifted = dict(bowed, clavR=np.array([0.0, 0.0, -17.0]))
    lifted = toward(mod, sk, dict(lifted, curlR=np.array([5.0]), spreadR=np.array([12.0])), 'R', 'palmR', shoulder(mod, sk, lifted, 'R') + [-0.16, 0.90, 0.12], share=0.93, palm=(0.05, 0.0, 1.0), fingers=(-0.08, 1.0, 0.0))
    c.key(50, ease='smooth', **dict(lifted, head=lifted['head'] + [4.0, 0.0, 0.0], hangL=r['hangL'] + [0.14, 0.22, 0.06], curlL=(18.0,)))
    c.key(n, ease='smooth', **dict(lifted, head=lifted['head'] + [2.0, 3.0, 2.0], hangL=r['hangL'] + [0.20, 0.42, 0.04], curlR=(22.0,), wristR=lifted['wristR'] + [14.0, 0.0, 0.0]))

    def sinks(f, ch):
        """Down: the two noses first and a little apart, the shell after them."""
        for s, late in (('R', 0.0), ('L', 4.0)):
            t = (f - 14.0 - late) / (n - 14.0 - late)
            k = max(0.0, t) ** 1.55
            nose = 26.0 * smooth(t / 0.30) - 8.0 * smooth((t - 0.5) / 0.5)
            ch.add('dol' + s + '_at', (0.0, -DEEP * k, 0.0)).add('dol' + s, own(s, nose, -4.0 * SIGN[s] * smooth(t / 0.4), 0.0))
            ch.add('dhead' + s, own(s, 5.0 * smooth(t / 0.3), 0.0, 0.0)).add('dtail' + s, bent(s, *[-9.0 * smooth(t / 0.35) * q for q in (0.4, 0.7, 1.0, 1.2, 1.6)]))
        t = max(0.0, (f - 16.0) / (n - 16.0))
        ch['ride'] = np.array([1.0 / 0.92])
        ch['poise'] = np.array([0.80])
        ch.add('shell', (-9.0 * smooth(t / 0.4) + 3.0 * smooth((t - 0.5) / 0.5), 0.0, 1.5 * np.sin(5.0 * t)))
        for i, name in enumerate(n_ for n_ in mod.CHAINED if n_ in mod.HAIR):  # (the locks go up as he goes down, each in its own time, and waver)
            side = {'L': -1.0, 'R': 1.0}.get(name[-1], 0.0)
            back = name[:3] in ('bak', 'sid')
            k = smooth((t - 0.10 - 0.035 * (i % 5)) / 0.55)
            waves = [(np.sin(4.6 * t * np.pi - 0.9 * j + 1.7 * i), np.sin(3.8 * t * np.pi - 0.8 * j + 2.3 * i)) for j in range(len(ch.v(name)) // 3)]
            ch.add(name, np.ravel([((19.0 if back else -9.0) * k + 7.0 * k * a, 0.0, -side * (3.0 if back else 5.0) * k + 6.0 * k * b_) for a, b_ in waves]))
        ch['morph_flames'] = ch['morph_flames'] * (1.0 - 0.9 * smooth((f - 34) / 30.0))
    c.key(0, morph_flames=b['morph_flames']).key(26, ease='smooth', morph_flames=(0.9,)).key(n, ease='smooth', morph_flames=(0.3,))
    c.layer(sinks)
    c.layer(swimming(n, rate=(2, 3), size=1.3, heave=0.02, end=1, seed=0.7))
    c.layer(burning(n, seed=0.4))
    c.layer(Trail(mod, sk, c, home=2))
    return c


def clips(sk, mod):
    return [stagger(sk, mod), death(sk, mod)]
