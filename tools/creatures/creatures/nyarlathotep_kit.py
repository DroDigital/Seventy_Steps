"""
What the Black Pharaoh's clips are keyed with (docs/creature_models/nyarlathotep.md, Phase 20e): how he stands in each half of what he has of the fight,
the few ways he holds his hands, and what never rests on him, which is not himself: "his stillness is complete". What moves while he stands is the
instrument (`drift`, on a clock of its own), the fingers of the hand he is not using, and a head that goes a little to one side at what amuses him.
"""

from __future__ import annotations

from math import tau

import numpy as np

from zkauba_kit import GAME, LEAST, Sized, bump, held, path, rung, smooth  # noqa: F401

ID = 'nyarlathotep'
MOVES = GAME[ID]['moves']


class Robed(Sized):
    """A clip of his: what it draws him small by (`size`) is each bone's own swell too (scales.py)."""

    groups = {}

    def at(self, f):
        ch = super().at(f)
        if 'size' in ch:
            import nyarlathotep as mod
            from nyarlathotep_pose import LIMBS
            wide, tall = np.maximum(np.ravel(ch['size']), LEAST)
            apart = {b for share, bones in (('let', ('instrument', 'works')), ('off', ('mask', 'pshent'))) if float(ch.v(share, (0.0,))[0]) > 0.5 for b in bones}
            for b in mod.SCALES:
                if b in apart:  # (let go of, or taken off, it is as large as it was)
                    continue
                ch['scale_' + b] = ch.v('scale_' + b, (1.0, 1.0, 1.0)) * ([wide] * 3 if b in LIMBS else [wide, tall, wide])
        return ch


def turns(c, per):
    """How far round a thing that takes about `per` frames has gone at a frame (radians): a whole number of times in a clip, so that it ends as it began."""
    per = c.frames / max(1, round(c.frames / per))
    return lambda f: tau * f / per


def way(wrist, elbow, point, palm, curl=18.0, thumb=6.0, fingers=(0.0, 0.0, 0.0, 0.0), spread=3.0):
    """An arm as it is held: its wrist from its shoulder, its elbow's way, its fingers' and its palm's; written for the left, `mirrored` for the right."""
    return dict(hang=wrist, elbow=elbow, point=point, palm=palm, curl=(curl,), thumb=(thumb,), fingers=fingers, spread=(spread,))


def put(s, w):
    """The channels of a way of holding an arm, for a side."""
    m = np.array([1.0 if s == 'L' else -1.0, 1.0, 1.0])
    return {k + s: tuple(np.asarray(v, float) * m) if k in ('hang', 'elbow', 'point', 'palm') else v for k, v in w.items()}


HOLDS = dict(curl=166.0, thumb=92.0, spread=-9.0)  # a hand closed on the instrument
OFFERED = way((0.12, -0.375, 0.300), (0.75, -0.45, -0.60), (0.22, 0.04, 0.95), (-0.25, 0.90, -0.02), 14.0, 4.0, (-6.0, 0.0, 6.0, 12.0), 5.0)  # palm up: here, look
AT_SIDE = way((0.170, -0.560, 0.075), (0.70, 0.10, -0.75), (0.10, -0.97, 0.24), (-0.97, -0.10, 0.10), 30.0, 10.0, (-8.0, 0.0, 6.0, 10.0))
SHOWS = way((0.090, -0.290, 0.360), (0.70, -0.65, -0.45), (-0.24, 0.10, 0.95), (-0.95, 0.10, -0.25), **HOLDS)  # the instrument held up before him
RAISED = way((0.170, 0.070, 0.420), (0.75, -0.60, -0.20), (0.10, 0.90, 0.40), (-0.12, -0.40, 0.90), 10.0, 6.0, (-8.0, -4.0, 8.0, 14.0), 6.0)  # a lecturer's hand
CARRY = ({'L': OFFERED, 'R': SHOWS}, {'L': RAISED, 'R': SHOWS})
GONE = 1e-3


def rest(stage=0):
    """Every channel the clips key, as he stands. `stage` 0, before the pictures; 1, after them."""
    zero = (0.0, 0.0, 0.0)
    out = {n: zero for n in ('hips', 'hips_rot', 'spine', 'chest', 'neck', 'head', 'clavL', 'clavR', 'rod', 'mask', 'mask_rot', 'works', 'pshent')}
    out.update(sweep=(0.0, 0.0), bell=(0.0,), twirl=(0.0,), open=(0.0, 0.0), flapL=(0.0, 0.0), flapR=(0.0, 0.0), rod=(0.0, 0.0, 0.0))
    out.update(footL=(0.098, 0.105, 0.010), footR=(-0.098, 0.105, -0.070), footL_rot=(0, 8, 0), footR_rot=(0, -8, 0), toeL=(0.0,), toeR=(0.0,))
    out['head'] = (1.0, 0.0, 3.0) if stage == 0 else (3.0, 0.0, -2.0)
    out['chest'] = (-3.0, 2.0, 0.0)
    for s in 'LR':
        out.update(put(s, CARRY[stage][s]))
    out.update(scale_screen=(GONE,) * 3, scale_nape=(1.0,) * 3, scale_mask=(1.0,) * 3, morph_smile=(0.25 + 0.1 * stage,), morph_brow=(0.0,), morph_say=(0.0,))
    return out


def shot(name, n, stage, only=False, **tracks):
    """A clip played once, from how he stands in a half of his fight and back to it: each track a list of (frame, value[, ease])."""
    base = rest(stage)
    c = Robed(name + (f'@{stage}' if stage and not only else ''), n, base=base)
    for channel, keys in tracks.items():
        for f, v, *ease in [(0, base[channel]), *keys, (n, base[channel])]:
            c.key(f, *ease, **{channel: np.ravel(np.asarray(v, float))})
    return c


def looped(name, n, stage, stride=0.0):
    return Robed(name + (f'@{stage}' if stage else ''), n, loop=True, stride=stride, base=rest(stage))


def arms(c, s, *keys, end=True):
    """An arm led through ways of holding it: (frame, way[, ease]), from how it is carried and back."""
    base = {k: c.base[k] for k in put(s, OFFERED)}
    for f, w, *ease in [(0, None), *keys, *([(c.frames, None)] if end else [])]:
        c.key(f, *(ease or ['smooth']), **{k: np.ravel(np.asarray(v, float)) for k, v in (base if w is None else put(s, w)).items()})
    return c
