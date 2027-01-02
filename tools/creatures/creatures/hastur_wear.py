"""
Hastur's originals where they lie on him (tools/creatures/wear.py): the mantle, the sleeve and the hand on either side; the torn strip, whose near face
every tatter of his hem and every curtain within the mantle was cut from; the pallid face, which came as blank as a shop's dummy, and the clasp, a plain
black stone (their sockets, cracks and Sign: mends/hastur.py). The dark in the hood and the light behind it all are the repository's own.
"""

from __future__ import annotations

import numpy as np

import hastur_rig as rig_
import hastur_robe as robe
import hastur_strips as strips
import hastur_whole as made
from wear_bodies import Body
from wear_laid import laid_by, original
from wear_set import all_over, as_told, bent


def _strip(P, tris, raw):
    x, y = np.asarray(raw, float)[:, :2].T
    return bent('hastur_strip', np.stack([x, y, strips.panel()['z'](x, y)], 1), P, tris, many=12000)


def laid(mod, sk):
    out = {'robe': laid_by(original('hastur_robe'), robe.place)}
    for s in 'RL':
        out['hand' + s] = laid_by(original('hastur_hand'), lambda q, s=s: rig_.hand_place(q, s))
        out['sleeve' + s] = laid_by(original('hastur_sleeve'), lambda q, s=s: made.sleeve_place(q, s))
    for kind, count in (('s', len(rig_.LONG)), ('t', len(rig_.SHORT))):
        for i in range(count):
            out[f'{kind}{i:02d}'] = _strip(*strips.laid(kind, i)[:3])
    for k in range(len(strips.CURTAINS)):
        for s in 'LR':
            out[f'in{k}{s}'] = _strip(*strips.curtain(k, s)[:3])
    out['face'], out['sign'] = laid_by(original('hastur_face'), made.face_place), laid_by(original('hastur_clasp'), made.sign_place)
    names = list(out)
    # (the tatters hang in tiers a hand's breadth apart, with their corners farther from one another than that: told by the corners alone, some wore the
    # middle of a longer one behind them, and had no end)
    parts = [(all_over({'points': P, 'tris': T}, many=4), names.index(name) if name in out else -2) for name, P, T, _ in made.meshes()]
    return as_told(Body(out.values(), mod.HEIGHT, apart=True), parts)
