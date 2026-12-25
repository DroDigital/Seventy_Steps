"""
The shantak's blows from afar (src/data/foeMovesGreater.ts; docs/creature_models/shantak.md, "Proposed §10 attacks"): its scream, which is
the mind's to bear (`shantak_scream`: the game's window on it), and the rime and nitre of the nether pits, which its wings snap and shake
off in three shards (`shantak_nitre`). The shards leave from one place, so the tips of both wings are brought together at it on the
frame they are loosed, with a crack; build/game.json has the frame and data/foeMovesGreater.ts the place (`at`), which check.py holds to
the wings' tips. Every pose and timing invented, fitting: the sheet.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import shantak_kit as kit
from keykit import Clip
from shantak_blows import kept, lay
from shantak_kit import GAME, both, more, paced, pose, wings
from shantak_rig import NECK, SIDES, TAIL


def scream(sk, mod):
    """It draws itself in on its breath, the neck bent back and the chin on its breast, the wings closing about it; then the head is flung
    up and out at the neck's whole length, the jaws as wide as they go, and it screams, all of it shaking with the sound and turning it
    slowly from side to side, held up on short hard beats; the breath spent, it comes down tittering, its head on one side."""
    m = GAME['moves']['shantak_scream']
    n, (s0, s1) = m['frames'], m['sanity']['window'] if isinstance(m.get('sanity'), dict) and 'window' in m['sanity'] else (50, 90)
    c = Clip('shantak_scream', n, base=kit.aloft())
    drawn = pose(root=(0.0, -0.10, -0.16), hips_rot=(12.0, 0.0, 0.0), spine=(4.0, 0.0, 0.0), chest=(2.0, 0.0, 0.0), neck1=(-35.0, 0.0, 0.0), neck2=(-24.0, 0.0, 0.0),
                 neck3=(8.0, 0.0, 0.0), neck4=(24.0, 0.0, 0.0), head=(25.0, 0.0, 6.0), gape=(3.0,), **both('leer', 3.0), **both('ear', 24.0, 0.0, 0.0),
                 legL=(-52.0, 28.0, 0.0), legR=(-46.0, 24.0, 2.0), **both('toes', 52.0, -10.0), tail1=(-18.0, 0.0, 0.0), tail2=(-14.0, 0.0, 0.0), tail3=(-12.0, 0.0, 0.0),
                 **wings(arm=-10.0, fore=-14.0, hand=-22.0, sweep=8.0, twist=2.0, fold=0.55, cup=12.0, curl=16.0))
    loud = pose(root=(0.0, 0.12, 0.08), hips_rot=(14.0, 0.0, 0.0), spine=(-2.0, 0.0, 0.0), chest=(-8.0, 0.0, 0.0), neck1=(-3.0, 0.0, 0.0), neck2=(-3.0, 0.0, 0.0),
                neck3=(-6.0, 0.0, 0.0), neck4=(-10.0, 0.0, 0.0), head=(-20.0, 0.0, 0.0), gape=(54.0,), **both('leer', 24.0), **both('ear', 50.0, -10.0, 0.0),
                legL=(-14.0, -16.0, 16.0), legR=(-6.0, -20.0, 18.0), footL_rot=(30.0, 0.0, 0.0), footR_rot=(34.0, 0.0, 0.0), **both('toes', -14.0, 12.0),
                tail1=(-4.0, 0.0, 0.0), tail2=(4.0, 0.0, 0.0), tail3=(6.0, 0.0, 0.0), tail4=(7.0, 0.0, 0.0),
                **wings(arm=14.0, fore=6.0, hand=8.0, sweep=4.0, twist=-4.0, fold=0.0, cup=-4.0, curl=-6.0, fan=7.0))
    spent = pose(root=(0.0, -0.04, -0.06), hips_rot=(26.0, 0.0, 0.0), neck1=(-18.0, 2.0, 0.0), neck2=(-12.0, 3.0, 0.0), neck3=(0.0, 3.0, 0.0), neck4=(12.0, 2.0, 0.0),
                 head=(16.0, 2.0, 17.0), gape=(15.0,), **both('leer', 18.0))
    lay(c, [(0, 'cr', kit.rest_of()), (18, 'smooth', more(drawn, root=(0.0, 0.03, 0.04), neck1=(6.0, 0.0, 0.0), neck2=(5.0, 0.0, 0.0), head=(-6.0, 0.0, 0.0))),
            (36, 'smooth', drawn), (s0 - 3, 'in', loud), (s0 + 1, 'out', more(loud, neck1=(4.0, 0.0, 0.0), neck2=(3.0, 0.0, 0.0), head=(-7.0, 0.0, 0.0), gape=(4.0,))),
            (s0 + 20, 'smooth', more(loud, hips_rot=(3.0, 0.0, 0.0))), (s1, 'smooth', more(loud, hips_rot=(5.0, 0.0, 0.0), neck1=(3.0, 0.0, 0.0), head=(6.0, 0.0, 0.0), gape=(-7.0,))),
            (s1 + 14, 'smooth', spent), (n, 'smooth', kit.rest_of())])

    def shake(f, ch):  # the whole of it shaken by the sound, each part in its own time; and the sound turned from side to side
        k = kit.window(f, s0 - 2, s1 - 2, 4, 10)
        way = sin(tau * (f - s0) / 46.0)
        for i, name in enumerate(NECK):
            ch.add(name, np.array([1.1 * sin(tau * f / 9.0 - 0.6 * i), 4.0 * way + 0.9 * sin(tau * f / 7.0 + 0.8 * i), 0.0]) * k)
        ch.add('head', np.array([1.6 * sin(tau * f / 7.5), 3.0 * way, 2.6 * sin(tau * f / 11.0)]) * k)
        ch.add('gape', (2.6 * sin(tau * f / 6.0) * k,))
        ch.add('chest', np.array([1.0 * sin(tau * f / 8.0), 0.0, 1.0 * sin(tau * f / 13.0)]) * k)
        ch.add('hips_rot', np.array([0.8 * sin(tau * f / 10.0), 1.5 * way, 0.0]) * k)
        for s, late in zip(SIDES, (0.0, 1.7)):
            ch.add('web' + s, np.array([2.4 * sin(tau * f / 6.0 + late), 6.0 * sin(tau * f / 6.0 + late - 1.0), 0.0]) * k)
            ch.add('leg' + s, np.array([1.4 * sin(tau * f / 8.0 + late), 2.0 * sin(tau * f / 7.0 + late), 0.0]) * k)
            ch.add('toes' + s, np.array([4.0 * sin(tau * f / 9.0 + late), 0.0]) * k)
        for i, name in enumerate(TAIL):
            ch.add(name, np.array([(0.5 + 0.35 * i) * sin(tau * f / 8.0 - 0.8 * i), 0.0, 0.0]) * k)
        t = kit.window(f, s1 + 8, s1 + 22, 5, 7)  # the titter
        ch.add('gape', (5.5 * t * sin(tau * f / 7.0),))
        ch.add('head', np.array([1.7 * sin(tau * f / 7.0 - 1.0), 0.0, 0.0]) * t)
    c.layer(shake)
    turn = paced((0, -0.24), (14, 0.05), (32, 0.5), (45, 1.0), (56, 1.55), (72, 2.45), (90, 3.4), (106, 4.0), (n, 4.65))
    c.layer(kit.alive(n, turn, wings_=lambda f: 1.0 - 0.45 * kit.window(f, s0, s1, 10, 10), body=lambda f: 1.0 - 0.3 * kit.window(f, s0, s1, 10, 10),
                      quiet=((20, 40, 0.75),), still=((22, 42, 0.5),), seed=0.2))
    return c


CLAP = {'flapL': ((1.0, 1.0, 1.0), 70.0), 'lieL': ((0.7, 0.4, 0.0), 40.0), 'webL': ((0.6, 0.6, 0.0), 44.0)}  # what brings a wing's tip to its fellow's


def nitre(sk, mod):
    """The wings drawn up and back until their tips stand over it, shivering, rime sifting off them; they are snapped down and together
    before it so that their tips crack one on the other, and what was on them flies; the jar of it runs back up both wings, and it
    shakes them out wide and beats itself steady."""
    m = GAME['moves']['shantak_nitre']
    n, loose = m['frames'], m['volley']['frame']
    c = Clip('shantak_nitre', n, base=kit.aloft())
    legs = dict(legL=(-46.0, 20.0, 6.0), legR=(-38.0, 16.0, 8.0))

    def keys():
        up = pose(root=(0.0, 0.02, -0.08), hips_rot=(10.0, 0.0, 0.0), chest=(-5.0, 0.0, 0.0), neck1=(-20.0, 0.0, 0.0), neck2=(-10.0, 0.0, 0.0), neck3=(4.0, 0.0, 0.0),
                  neck4=(16.0, 0.0, 0.0), head=(18.0, 0.0, 10.0), gape=(10.0,), **both('leer', 14.0), **both('ear', 24.0, 0.0, 0.0), **legs,
                  **wings(arm=34.0, fore=8.0, hand=10.0, sweep=0.0, twist=-4.0, fold=0.16, cup=-4.0, curl=-8.0))
        high = more(up, root=(0.0, 0.10, -0.06), hips_rot=(-3.0, 0.0, 0.0), **both('flap', 12.0, 4.0, 6.0), **both('fold', -0.14), **both('web', -4.0, -6.0, 6.0))
        body = dict(root=(0.0, 0.16, -0.12), hips_rot=(-4.0, 0.0, 0.0), chest=(3.0, 0.0, 0.0), neck1=(-24.0, 0.0, 0.0), neck2=(-14.0, 0.0, 0.0), neck3=(2.0, 0.0, 0.0),
                    neck4=(16.0, 0.0, 0.0), head=(14.0, 0.0, 0.0), gape=(30.0,), **both('leer', 20.0), **both('ear', 42.0, -8.0, 0.0))
        met = pose(**body, legL=(-30.0, 2.0, 10.0), legR=(-22.0, 0.0, 12.0), **both('toes', 50.0, -8.0),
                   **wings(arm=-46.0, fore=-40.0, hand=-50.0, sweep=20.0, twist=6.0, fold=0.20, cup=10.0, curl=-12.0))
        met = kit.reach(mod, sk, met, {'wingtipL': (0.03, 0.16, 2.42), 'fingerL': (0.20, -0.60, 2.35)}, CLAP, rounds=30)
        met = kit.reach(mod, sk, met, {'wingtipL': (0.03, 0.30, 2.44)}, {'flapL': ((0.4, 1.0, 1.0), 14.0), 'lieL': ((0.6, 0.3, 0.0), 8.0)})
        near = more(met, flapL=(16.0, 20.0, 26.0), lieL=(-6.0, 6.0, 6.0), webL=(-8.0, -14.0, 0.0), gape=(-6.0,), root=(0.0, -0.05, 0.03))
        after = more(met, root=(0.0, 0.06, -0.06), hips_rot=(4.0, 0.0, 0.0), flapL=(13.0, 15.0, 26.0), webL=(-10.0, -18.0, 5.0), gape=(-8.0,), head=(4.0, 0.0, -5.0))
        wide = pose(root=(0.0, 0.10, -0.10), hips_rot=(20.0, 0.0, 0.0), neck1=(-18.0, 0.0, 0.0), neck2=(-10.0, 0.0, 0.0), head=(8.0, 0.0, -9.0), gape=(16.0,), **both('leer', 16.0),
                    **wings(arm=8.0, fore=6.0, hand=12.0, sweep=8.0, twist=-10.0, turn=-4.0, fold=0.0, cup=-8.0, curl=-12.0, fan=6.0))
        out = [(0, 'cr', kit.rest_of()), (16, 'smooth', up), (30, 'smooth', high), (39, 'smooth', more(high, root=(0.0, 0.04, -0.03), **both('flap', 4.0, 2.0, 4.0)))]
        out += [(45, 'in', near), (loose, 'linear', met), (loose + 4, 'out', after), (60, 'smooth', wide), (72, 'smooth', pose(root=(0.0, 0.05, -0.04), gape=(12.0,))), (n, 'smooth', kit.rest_of())]
        for _, _, p in out:  # (the right wing as the left)
            for k in ('flap', 'lie', 'fold', 'web'):
                p[k + 'R'] = np.array(p[k + 'L'])
        return out
    lay(c, kept('nitre', keys))

    def shiver(f, ch):  # the rime shaken loose while they are held high; and after the crack, the jar of it running back up them
        k = kit.window(f, 16, 40, 8, 2)
        j = max(0.0, 1.0 - (f - loose) / 22.0) ** 1.6 if f > loose else 0.0
        for s, late in zip(SIDES, (0.0, 1.1)):
            ch.add('flap' + s, np.array([1.6 * sin(tau * f / 7.0 + late), 2.2 * sin(tau * f / 7.0 + late - 0.5), 3.4 * sin(tau * f / 7.0 + late - 1.0)]) * k)
            ch.add('web' + s, np.array([2.6 * sin(tau * f / 7.0 + late - 0.8), 6.5 * sin(tau * f / 7.0 + late - 1.6), 0.0]) * k)
            g = tau * (f - loose) / 5.5
            ch.add('flap' + s, np.array([1.2 * sin(g - 1.6), 2.4 * sin(g - 0.8), 4.0 * sin(g)]) * j)
            ch.add('web' + s, np.array([4.0 * sin(g - 0.4), 9.0 * sin(g - 1.0), 0.0]) * j)
            ch.add('ear' + s, np.array([8.0 * sin(g), 0.0, 0.0]) * j)
        for i, name in enumerate(NECK):
            ch.add(name, np.array([1.4 * sin(tau * (f - loose) / 8.0 - 0.5 * i), 0.0, 0.0]) * j)
        ch.add('hips_rot', np.array([0.7 * sin(tau * f / 7.0), 0.0, 0.8 * sin(tau * f / 14.0)]) * k)
    c.layer(shiver)
    c.layer(kit.alive(n, paced((0, -0.24), (14, 0.02), (36, 0.1), (48, 0.5), (62, 1.0), (n, 2.0)), body=0.7, quiet=((8, 58, 1.0),), still=((20, 50, 0.7),), seed=1.5))
    return c.mark(loose=loose)


def clips():
    return [scream, nitre]
