"""
What the clips of 'Umr at-Tawil are keyed with (docs/creature_models/umr_at_tawil.md, Phase 19c): how he hangs in the air in each of his three phases,
and what never rests: a wave down the cloth, the folds breathing about what they hold, the sphere turned in them a little; and in the second a
sway to a chant that keeps no time. In the third nothing moves but what a man would see if he went on looking. Channels are umr_solve.py's.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import umr_rig as rig
from zann_kit import keyed, one, tossed, turns
from zkauba_kit import GAME, Sized, bump, held, path, rung, smooth

MOVES = GAME['umr_at_tawil']['moves']
LIT = ((0.0, 0.0, 0.0), (0.62, 1.0, 1.0), (0.80, 0.0, 1.25))  # by phase: how far the sphere is lit, how much of that beats, the nimbus (umr_rig's `light`)
FORWARD = np.array([0.0, 2.14, 0.98])  # where he has the sphere once he has begun: put forward, over a man's head
STILL = np.array([0.0, 1.98, 0.86])  # and where it stands when the folds have let it go


class Shrouded(Sized):
    groups = {}


def way(s, side, up, on):
    """The way a fold comes to the sphere: from its own side, from below, from behind."""
    return (-side * rig.SIDES[s], up, on)


def rest(stage=0):
    """Every channel the clips key, as he hangs: `stage` 0, the sphere at his breast; 1, put forward and lit; 2, let go, and lit for good."""
    zero = (0.0, 0.0, 0.0)
    out = {n: zero for n in ('root', 'root_rot', 'bend', 'head', 'sphere_rot', 'bellyL', 'bellyR')}
    out.update(girth=(1.0, 1.0, 1.0, 1.0), flare=(0.0,), sweep=(0.0, 0.0), twirl=(0.0,), wave=zero[:2], ruffle=zero[:2], lift=(0.0,) * rig.CHAINS, crown=(rig.CROWN,))
    out['sphere'] = (rig.SPHERE, FORWARD, STILL)[stage]
    for s, x in rig.SIDES.items():
        out['hold' + s] = (1.0, 1.0, 0.0)[stage:stage + 1]
        out['way' + s] = (way(s, 0.62, 0.55, 0.56), way(s, 0.58, 0.62, 0.52), way(s, 0.5, 0.5, 0.6))[stage]
        out['end' + s], out['endway' + s] = (0.46 * x, 0.72, 0.36), (0.06 * x, -1.0, 0.04)
        out['long' + s], out['roll' + s], out['cup' + s] = (1.0,), (0.0,), (1.0,)
        out['leave' + s] = ((0.62 * x, -0.66, 0.42), (0.66 * x, -0.42, 0.62), (0.40 * x, -0.88, 0.28))[stage]
    out['lit'] = LIT[stage]
    out['blaze'] = (0.0, 1.0, 1.0)[stage:stage + 1]  # how far the nimbus stands up
    out['still'] = (0.0, 0.0, 1.0)[stage:stage + 1]  # how far everything has stopped
    if stage == 2:  # (whatever he was that minute, he is it for good: umr_life.drift has these only where no clip does)
        out.update(sh0=(0.055,), sh2=(0.045,), sh5=(0.05,))
    return out


def shot(name, n, stage, only=False, **tracks):
    """A clip played once, from how he hangs in one of his phases and back to it: each track a list of (frame, value[, ease]). `only`: that phase alone
    has it, and it is named without its mark (the model's STAGES say whose it is)."""
    base = rest(stage)
    c = Shrouded(name + (f'@{stage}' if stage and not only else ''), n, base=base)
    for channel, keys in tracks.items():
        for f, v, *ease in [(0, base[channel]), *keys, (n, base[channel])]:
            c.key(f, *ease, **{channel: np.ravel(np.asarray(v, float))})
    return c


def looped(name, n, stage, stride=0.0):
    return Shrouded(name + (f'@{stage}' if stage else ''), n, loop=True, stride=stride, base=rest(stage))


def shift(ch, name, by):
    """A wave brought `by` of a turn on, its depth left."""
    ch[name] = np.array([ch[name][0], ch[name][1] + by])


def stirs(c, stage, much=1.0):
    """The cloth is never quite at rest: a wave goes down it, another round it, his folds rise and settle about the sphere, and the head a little after."""
    slow, late, round_, sway = turns(c, 230.0), turns(c, 170.0), turns(c, 300.0), turns(c, 120.0)
    chant = [turns(c, p) for p in (97.0, 61.0, 143.0)]

    def layer(f, ch):
        k = (much(f) if callable(much) else much) * (1.0 - 0.93 * one(ch, 'still'))
        if k <= 1e-4:
            return
        ch.add('wave', (1.7 * k, 0.0)).add('ruffle', (1.5 * k, 0.0))
        ch.add('root', (0.0, 0.016 * k * sin(slow(f) + 0.7), 0.0))
        ch.add('bend', (0.7 * k * sin(slow(f) + 0.2), 0.0, 0.8 * k * sin(round_(f))))
        ch.add('head', (1.1 * k * sin(slow(f) - 0.6), 1.6 * k * sin(round_(f) - 0.9), 0.9 * k * sin(late(f) - 0.4)))
        ch.add('sphere', (0.010 * k * sin(round_(f) + 1.0), 0.018 * k * sin(late(f) + 0.3), 0.012 * k * sin(slow(f))))
        ch.add('sphere_rot', (4.0 * k * sin(late(f)), 6.0 * k * sin(round_(f) + 0.5), 3.0 * k * sin(slow(f) + 2.0)))
        for s, x in rig.SIDES.items():
            ch.add('belly' + s, (0.020 * k * x * sin(late(f) - 0.5 + 0.8 * x), 0.030 * k * sin(slow(f) - 0.7 + 0.5 * x), 0.018 * k * sin(round_(f) - 0.6 * x)))
            ch.add('roll' + s, (5.0 * k * sin(slow(f) - 1.0 + 0.9 * x),))
        if stage == 1:  # (to the chanting: "seemed to be rhythmic even though" it "followed no rhythm of earth")
            a, b, d = (g(f) for g in chant)
            swing = k * (0.55 * sin(a) + 0.35 * sin(b + 0.8) + 0.45 * sin(d + 2.0))
            after = k * (0.55 * sin(a - 0.6) + 0.35 * sin(b + 0.1) + 0.45 * sin(d + 1.5))
            ch.add('bend', (0.0, 1.8 * after, 2.6 * swing)).add('head', (0.0, 0.0, -2.2 * after)).add('sweep', (-3.4 * after, 1.2 * swing))
            ch.add('twirl', (2.4 * after,)).add('sphere', (0.030 * swing, 0.014 * after, 0.0))
    c.layer(layer)
    return c


def hangs(c, stage, much=1.0):
    """All that a clip of one phase has beside what it keys."""
    slow, round_ = turns(c, 230.0), turns(c, 300.0)

    def runs(f, ch):
        shift(ch, 'wave', slow(f) / tau)
        shift(ch, 'ruffle', round_(f) / tau)
    c.layer(runs)
    return lights(stirs(c, stage, much))


FLICK = 0.12  # how much a tongue of the nimbus draws in and out


def lights(c):
    """The sphere's light and the nimbus, as the bones that tell of them: `lit` (how far, how much of it beats, the nimbus), `blaze` how far it stands up."""
    lick = [turns(c, p) for p in (41.0, 53.0, 37.0, 67.0)]

    def layer(f, ch):
        far, beats, halo = np.ravel(ch['lit'])
        up, still = one(ch, 'blaze'), one(ch, 'still')
        ch['scale_light'] = np.maximum([far, beats, halo], 0.0)
        ch['scale_aura'] = np.full(3, max(halo, 0.0))
        for k in range(rig.RAYS):
            own, move = tossed(k), 1.0 - still
            tall = max(0.0, up) * (0.90 + 0.16 * own + FLICK * move * sin(lick[k % 4](f) + 5.1 * k))
            shown = float(smooth(0.02, 0.10 + 0.25 * own, up))
            for e, by in (('a', 0.0), ('b', 0.5)):
                n = f'ray{k:02d}{e}'
                ch['scale_' + n] = np.full(3, max(tall * shown, 0.0))
                a = move * (3.0 if e == 'a' else 8.0)
                ch[n] = np.array([a * sin(lick[(k + 1) % 4](f) + 3.3 * k - by), 0.0, a * sin(lick[(k + 2) % 4](f) + 1.9 * k - by)])
    c.layer(layer)
    return c
