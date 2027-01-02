"""
Nodens's originals where they lie on him (tools/creatures/wear.py): the man, the shell he stands in (its lower valve alone, laid again along its ribs:
nodens_shell.py), the one dolphin on both sides, and the one hank of hair along his twelve locks. The flames on those are the repository's own.
"""

import numpy as np

import nodens_locks as locks
import nodens_pieces as pieces
import nodens_plan as plan
from nodens_shell import TOP
from wear_bodies import Body, whole
from wear_set import Set, bent, but_for, on_mesh, some


def lock(name):
    b = pieces.made('lock')
    q = np.stack([b.P[:, 0], b.P[:, 2], 1.0 - b.P[:, 1] / b.P[:, 1].max()], 1)  # (as nodens_pieces.low tells its points)
    return bent('nodens_lock', b.P, locks.laid(name, q), b.T[:, ::-1] if name in locks.FLIP else b.T)


def flames():
    """Where the flames stand: whether each place is on one."""
    made = locks.flames()
    n = np.cumsum([0] + [len(f[1]) for f in made])
    return on_mesh(np.concatenate([f[1] for f in made]), np.concatenate([f[2] + k for f, k in zip(made, n)]))


def laid(mod, sk):
    man, dolphin = whole(pieces.made('god')), whole(pieces.made('dolphin'))
    valve = some(pieces.made('shell'), lambda p: p[:, 1] < TOP)
    out = [Set(man, plan.man), Set(valve, lambda p: p + [0.0, plan.SHELL_BOTTOM, 0.0]), *(Set(dolphin, lambda p, s=s: plan.dolphin(p, s)) for s in 'LR')]
    return but_for(Body(out + [lock(name) for name in plan.LOCKS], mod.HEIGHT, apart=True), flames())
