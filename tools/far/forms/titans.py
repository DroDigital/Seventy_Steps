"""What goes along the sea's edge while the lightning lasts. (The other great ones are sculpts: sculpts.py. None of them is any horror that is fought: each is the idea of one, seen where no one goes.)"""

from __future__ import annotations

import numpy as np

from flesh import Body, skin
from mesh import Mesh, join
from registry import form
from stone import lathe


def bones(*names):
    """(name, its parent's name or None, where it turns) as the game reads them."""
    ids = {n: i for i, (n, _, _) in enumerate(names)}
    return [{'name': n, 'parent': ids[p] if p else -1, 'at': [float(v) for v in at]} for n, p, at in names], ids


def both(f):
    """The same on either side."""
    for s in (-1, 1):
        f(s)


def eyes(places_, size, bone, n=8) -> Mesh:
    parts = []
    for at in places_:
        t = np.linspace(-np.pi / 2, np.pi / 2, 6)
        m = lathe(np.stack([np.cos(t) * size + 1e-3, np.sin(t) * size], 1), n, mat='glow').moved(at)
        m.bone = np.tile([bone, bone, 255, 0], (len(m.pos), 1))
        parts.append(m)
    return join(parts)


@form('strider', sides=(0, -60))
def strider():
    """What walks upon the sea on nights of storm, and is seen only while the lightning lasts: legs, and very little that they carry."""
    names = [('root', None, (0, 0, 0)), ('trunk0', 'root', (-70, 410, 0)), ('trunk1', 'trunk0', (-96, 300, 0)), ('trunk2', 'trunk1', (-110, 190, 0))]
    legs = [(-78, 62, -150), (96, 66, 120), (-66, -62, 40), (104, -58, 200)]
    for k, (x, z, _) in enumerate(legs):
        names += [(f'hip{k}', 'root', (x * 0.7, 408, z * 0.7)), (f'knee{k}', f'hip{k}', (x * 1.5, 250, z * 1.5))]
    B, i = bones(*names)
    b = Body().using('hide', 0, 26).orb((10, 420, 0), (110, 46, 62)).orb((-60, 428, 0), (58, 42, 48)).orb((90, 408, 0), (52, 40, 50))
    for q in range(7):
        b.limb((70 - q * 26, 452, 0), (78 - q * 26, 486 - abs(q - 3) * 5, 0), 9, 2, k=8)
    pts = [(-86, 412, 0), (-104, 300, 6), (-112, 190, -4), (-96, 90, 8)]
    for q in range(3):
        b.using(bone=i[f'trunk{q}'], k=12).limb(pts[q], pts[q + 1], 22 - q * 7, 15 - q * 6)
    for q in range(5):
        b.using(bone=i['trunk0'], k=8).chain([(-108 + q * 5, 404 - q * 6, -30 + q * 15), (-128 + q * 9, 330, -40 + q * 20), (-120 + q * 8, 264, -34 + q * 18)], [7, 5, 1.5], 5)
    for k, (x, z, _) in enumerate(legs):
        hip, knee, foot = (x * 0.7, 408, z * 0.7), (x * 1.5, 250, z * 1.5), (x * 1.32, -20, z * 1.4)
        b.using(bone=i[f'hip{k}'], k=12).limb(hip, knee, 25, 12).orb(knee, (15, 17, 15))
        b.using(bone=i[f'knee{k}'], k=8).limb(knee, foot, 12, 6)
    m = skin(b, 3.6, rough=3, grain=24, folds=3, seed=6, reach=50, most=44000, floor=-14, bones=len(B), blend=8, tint=0.4)
    return m, {'bones': B}
