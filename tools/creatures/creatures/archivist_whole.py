"""
The archivist put together (docs/creature_models/yithian_archivist.md): the Yithian's own skin, globe, nippers, trumpets, flowers and feelers
(yithian_whole.py: one race, one body, read and never changed), without the army's weapon; and on it, each a shell of its own, his three satchels
with their flaps, the two straps they hang by, the book in its case, the machine of rods, wheels and a mirror, and the pen. What is laid more
than once has one place on the page (shelled.py).
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import archivist_pieces as pieces
import archivist_rig as rig
import yithian_whole as race
from laying import turned
from shelled import Shell

E_ = 1e-4


def _cloud(name, place, most=9000):
    Q, N, C = pieces.MADE.seen(name, most)
    return place(Q), turned(place, Q, N, 1e-3), C, Q


def _bags(out):
    laid = pieces.laid()
    p, n, c, flap = pieces.bag_cloud()
    for k in range(3):
        for name, own in (('bag', ~flap), ('flap', flap)):
            P, T = laid[name]

            def there(q, k=k):
                return rig.bag_place(k, q)
            cloud = (there(p[own]), turned(there, p[own], n[own], E_), c[own], p[own])
            bone = ('satchel' if name == 'bag' else 'flap') + str(k)
            out.append(Shell(f'{name}{k}', there(P), T, cloud, {bone: 1.0}, kin=name, far=(0.42, 0.20)))


def _straps(out, skin):
    """Two bands of Orne's strap laid round again and again, tight about the cone, going with the hide they lie on."""
    U, W, C = pieces.strap()
    n = 30
    wide, thick = rig.STRAP
    for k in range(2):
        at, way, across, off = rig.loop(k, skin.P, skin.T, n)
        round_ = np.array([(1.0, 1.0), (1.0, -1.0), (-1.0, -1.0), (-1.0, 1.0)])
        P = np.concatenate([at + across * wide * a + off * thick * b for a, b in round_])
        i = np.arange(n)
        j = (i + 1) % n
        T = []
        for a in range(4):
            b = (a + 1) % 4
            T += [np.stack([a * n + i, a * n + j, b * n + j], 1), np.stack([a * n + i, b * n + j, b * n + i], 1)]
        T = np.concatenate(T)
        mid = P[T].mean(1)
        face = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
        if (face * (mid - at[T[:, 0] % n])).sum() < 0:
            T = T[:, ::-1]
        # its own colours: the length of it that was made, laid eight times round
        s = (np.concatenate([(U + m) / 8.0 for m in range(8)]) * n) % n
        w, c = np.tile(W, 8), np.tile(C, (8, 1))
        i0, f = np.floor(s).astype(int) % n, (s % 1.0)[:, None]
        i1 = (i0 + 1) % n
        q = at[i0] * (1 - f) + at[i1] * f + (across[i0] * (1 - f) + across[i1] * f) * (w * wide)[:, None]
        o = off[i0] * (1 - f) + off[i1] * f
        pts = np.concatenate([q + o * thick, q - o * thick])
        cloud = (pts, np.concatenate([o, -o]), np.tile(c, (2, 1)), np.tile(np.stack([s, w, 0 * s], 1), (2, 1)))
        out.append(Shell(f'strap{k}', P, T, cloud, race._cone_shares(pts), far=(0.55, 0.30)))


def _things(out):
    laid = pieces.laid()
    P, T = laid['case']
    out.append(Shell('case', rig.case_place(P), T, _cloud('box', rig.case_place), {'case': 1.0}, far=(0.55, 0.35)))
    for k in rig.BOOKS:
        def there(q, k=k):
            return rig.book_place(k, q)
        out.append(Shell(f'book{k}', there(P), T, _cloud('box', there), {f'satchel{k}': 1.0}, kin='case', far=(0.55, 0.35)))
    for name in ('mirror', 'wheelL', 'wheelR'):
        P, T = laid['disc']

        def there(q, name=name):
            return rig.in_bag(0, rig.disc_place(name, q))
        out.append(Shell(name, there(P), T, _cloud('clasp', there), {name: 1.0}, kin='mirror' if name == 'mirror' else 'wheel', far=(0.40, 0.16)))
    P, T = laid['rod']
    for name in rig.RODS:
        def there(q, name=name):
            return rig.in_bag(0, rig.rod_place(name, q))
        out.append(Shell(name, there(P), T, _cloud('tube', there, 3000), {'mirror': 1.0}, kin='rod', far=(0.60, 0.40)))
    out.append(Shell('pen', rig.pen_place(P), T, _cloud('tube', rig.pen_place, 3000), {'pen': 1.0}, far=(0.60, 0.40)))


@lru_cache(maxsize=1)
def shells():
    out = [s for s in race.shells() if s.name != 'weapon']
    _straps(out, out[0])
    _bags(out)
    _things(out)
    return out
