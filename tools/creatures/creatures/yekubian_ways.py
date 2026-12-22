"""
The ways the Yekubian's blows are keyed by (yekubian_blows.py, yekubian_whirl.py, yekubian_far.py, yekubian_fall.py): a value led from frame to
frame; a bend sent along the trunk joint after joint, so that no two of them ever turn as one; a hand led through the model's own space whatever
the trunk under it does, its palm turned to face where it should by the forearm (yekubian_solve.py); and its legs stepping under it while the
game carries it.
"""

from __future__ import annotations

import numpy as np

import yekubian_gait as gait
from keykit import Clip
from yekubian_life import held
from yekubian_solve import BOW, TRAIL, TWIST
from yekubian_rig import HIND, UP


def path(*keys):
    """A value led through `keys`, each (frame, value[, ease]): what it is at a frame, before the first and after the last held."""
    c = Clip('path', 1)
    for f, v, *ease in keys:
        c.key(f, ease=ease[0] if ease else 'smooth', v=np.atleast_1d(np.asarray(v, float)))
    return lambda f: c.at(f)['v']


def bent(ch, f, way, lag=1.0, names=UP, shares=BOW):
    """The bend `way` (pitch, yaw, roll) shared along the joints `names`: each `lag` frames behind the last (the first before all: less than
    nought, the last joint leads and the rest come after it)."""
    for i, n in enumerate(names):
        behind = lag * i if lag >= 0 else -lag * (len(names) - 1 - i)
        ch.add(n, shares[i] * way(f - behind))


def trailed(ch, f, way, lag=1.4):
    """The same along the hind part, from the bend back."""
    bent(ch, f, way, lag, HIND, TRAIL)


def posed(ch, f, names, ways, lag=0.0):
    """Each of the joints `names` along its own way."""
    for i, (n, way) in enumerate(zip(names, ways)):
        ch.add(n, way(f - lag * i))


def poses(names, *keys):
    """A way for each of `names` out of whole poses: each key (frame, a turn for every joint[, ease])."""
    return [path(*[(f, np.asarray(turns, float)[i], *ease) for f, turns, *ease in keys]) for i in range(len(names))]


def aimed(ch, f, poser, s, place, share, palm=None):
    """The wrist `s` led along `place` through the model, by `share` of it (what is left is its own carried place); its palm toward `palm`."""
    e = float(share(f)[0])
    if e <= 0.0:
        return
    world = poser.trunk(ch)[2]
    up = poser.arm[s]['parent']
    own = ch.v('wrist' + s)
    ch['wrist' + s] = own + (poser.uncarried(world, up, place(f)) - own) * e
    if palm is not None:
        _, fore, way, _ = poser.fore(s, ch, world)
        turn = min(TWIST, max(-TWIST, poser.facing(s, fore, way, palm(f))))
        own = ch.v('turn' + s, (0.0,))
        ch['turn' + s] = own + (turn - own) * e


def closed(ch, s, dig, thumb=None):
    """The hand's three claws closed by `dig` degrees, and the thumb by its own."""
    ch.add('dig' + s, (dig,))
    ch.add('thumb' + s, (0.75 * dig if thumb is None else thumb,))


def stepped(ch, f, start, end, far, lift=0.085, at=0.0):
    """Its legs run on while the game carries it `far` metres from frame `start` to `end`; every claw is where it was after it."""
    e = held(f, start - 3, start + 1, end - 1, end + 6)
    if e <= 0.0:
        return
    u = at + far / 0.96 * min(1.3, max(-0.2, (f - start) / (end - start)))
    was = {k: np.array(ch[k], float) for k in ch if k[:4] in ('foot', 'knee')}
    gait.strode(ch, u, 0.47, 0.96 * 0.47 / 2, lift)
    for k, v in was.items():
        ch[k] = v + (ch[k] - v) * e
