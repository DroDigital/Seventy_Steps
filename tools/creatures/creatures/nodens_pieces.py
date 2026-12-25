"""
The pieces Nodens is made of (docs/creature_models/nodens.md, Phase 21a), each generated with Tripo AI (the sheet has the tasks), brought unrigged by
tripo_body.py and here made ready and brought down to its share of the triangles, in its own frame as measured (nodens_plan.py):

  god       the man whole, a wrapped cloth about his hips and legs, his hair and beard short: the long locks are laid on him (nodens_locks.py)
  shell     a scallop's lower valve, laid again along its own ribs (nodens_shell.py)
  dolphin   one, laid twice
  lock      one tapered hank, as straight as it was made, laid a dozen times along his chains (nodens_locks.py)

What takes long is kept in build/nodens, under a name made of what it was made from.
"""

from __future__ import annotations

import hashlib
import os
from functools import lru_cache

import numpy as np

import region_skin as rs
import tripo
from nodens_plan import DOLPHIN, J, MEASURED

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(os.path.dirname(HERE), 'build', 'nodens')
TRIS = {'god': (6200, 3000, 1300), 'dolphin': (1900, 900, 380), 'lock': (300, 138, 56)}
SHELL_SIZE = np.array([2.29, 2.55, 2.20])  # how the shell as brought (a metre across) is stretched
LOCK_LONG, LOCK_WIDE = 0.72, 0.60  # how it is drawn out while it is brought down: about as it is worn
SHAPE = 'v1'


def kept(name, key, make):
    """What `make` gives (a dict of arrays), made once."""
    tag = hashlib.sha1(repr((name, SHAPE, key)).encode()).hexdigest()[:12]
    path = os.path.join(WORK, f'{name}_{tag}.npz')
    if not os.path.exists(path):
        np.savez(path, **make())
    d = np.load(path)
    return {k: d[k] for k in d.files}


# -- as generated ------------------------------------------------------------------------------------------------------------------------


@lru_cache(maxsize=None)
def made(name):
    """A piece as generated, brought to its measured size: its points, triangles and texture (tripo.Body)."""
    if name == 'god':
        return tripo.Body('nodens', MEASURED)
    if name == 'dolphin':
        b = tripo.Body('nodens_dolphin', 1.0)
        k = DOLPHIN / float(np.ptp(b.P[:, 2]))
        b.P, b.k = b.P * k, b.k * k
        return b
    if name == 'lock':
        return tripo.Body('nodens_lock', 1.0)
    b = tripo.Body('nodens_shell1', 1.0)
    b.P = b.P / b.k * SHELL_SIZE
    b.k = float(SHELL_SIZE.mean())
    return b


# -- brought down ------------------------------------------------------------------------------------------------------------------------


def _levels(name, P, T, centres=(), first=None):
    """The piece at each level of detail, each collapsed from the one before: {P0, T0, P1, ...}."""
    import gug_reduce
    out = {}
    for level, target in enumerate(TRIS[name]):
        own = [(np.asarray(at, float), more, share(P)) for at, more, share in centres]
        P, T = gug_reduce.collapsed(P, T, target, own)
        out[f'P{level}'], out[f'T{level}'] = P, T
    return out


def _god():
    import mesh_ops
    P, T = mesh_ops.decimate(*made('god').welded(), 70000)
    high = np.array(J['head'])

    def hand(s, m):
        at = np.array(J['wrist']) * [m, 1.0, 1.0]
        return at, 1.7, lambda p, m=m: rs.smooth(0.84, 0.90, p[:, 0] * m)
    face = (high + [0.0, 0.05, 0.10], 1.55, lambda p: rs.smooth(2.05, 2.12, p[:, 1]) * rs.smooth(-0.02, 0.08, p[:, 2]))
    legs = ((0.0, 0.62, 0.0), 0.55, lambda p: rs.smooth(1.05, 0.70, p[:, 1]))  # (behind the rim)
    return _levels('god', P, T, (face, hand('L', 1.0), hand('R', -1.0), legs))


def _dolphin():
    import mesh_ops
    P, T = mesh_ops.decimate(*made('dolphin').welded(), 40000)
    return _levels('dolphin', P, T, (((0.0, 0.2, 0.85), 1.35, lambda p: rs.smooth(0.55, 0.75, p[:, 2])),))


def _shell():
    import nodens_shell
    return nodens_shell.levels(made('shell').P)


def _lock():
    """The lock brought down as long and thin as it is worn, and told as places across it and along it from its root."""
    import mesh_ops
    P, T = mesh_ops.decimate(*made('lock').welded(), 9000)
    k = LOCK_LONG / P[:, 1].max()
    out = _levels('lock', P * [LOCK_WIDE, k, LOCK_WIDE], T)
    for level in range(len(TRIS['lock'])):
        q = out[f'P{level}']
        out[f'P{level}'] = np.stack([q[:, 0] / LOCK_WIDE, q[:, 2] / LOCK_WIDE, 1.0 - q[:, 1] / LOCK_LONG], 1)
    return out


def _way_of_shell():
    import nodens_shell as n
    return n.DEEPER, n.OUT, n.LIP, n.THICK, n.OPEN, tuple(n.HINGE), n.TOP, tuple(n.RINGS.items()), 'v5'


_MAKES = {'god': _god, 'dolphin': _dolphin, 'shell': _shell, 'lock': _lock}


@lru_cache(maxsize=None)
def low(name, level=0):
    """The piece at a level of detail, in its own frame: points, triangles. (A lock's points are (across it, across it, how far along it from its root: 0 to 1).)"""
    key = (TRIS.get(name), *{'shell': (tuple(SHELL_SIZE), _way_of_shell()), 'lock': (LOCK_LONG, LOCK_WIDE)}.get(name, ()))
    d = kept(name, key, _MAKES[name])
    return d[f'P{level}'], np.asarray(d[f'T{level}'], int)
