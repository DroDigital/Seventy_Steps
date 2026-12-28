"""
Yeb's originals where they lie on it (tools/creatures/wear.py): the pod where it floats, and the tendril, the trunk and the whip that its limbs, its trunk
and its skirt are dressed in (yeb_limbs.py). Its "great lidless eye" is the generator's own, pale and wet in its red ring, and is lit of itself; the wet red it
lies in, which both its volleys and its darkness come from, smoulders under it, so that a player finds by night where to watch.
"""

import numpy as np

import yeb_body as made_by
import yeb_limbs as limbs
from wear_bodies import Body
from wear_lit import eyeballs
from wear_set import bent
from wear_source import Source


def laid(mod, sk):
    b = made_by.made()
    out = [Source(b.creature, b.P + [0.0, made_by.LIFT, 0.0], b.T, b.UV)]
    for p in limbs.dressed().pieces(sk):
        tube = limbs.TUBES[p['kind']]
        out.append(bent(tube['creature'], p['src'], p['points'], p['tris'], tube['height']))
    return Body(out, mod.HEIGHT, apart=True)


EYE = (((0.0, 4.33, 0.38), 0.16),)
SMOULDER = 1.0  # how far the cleft's inside is lit of itself


def _cleft(rgb, pos, way):
    """The wet red between the two plates, their warm edges, and the eye in it."""
    red = np.clip((rgb[:, 0] - 1.5 * np.maximum(rgb[:, 1], rgb[:, 2])) / 0.12, 0.0, 1.0)
    along = np.clip((pos[:, 1] - 2.65) / 0.4, 0.0, 1.0) * np.clip((4.95 - pos[:, 1]) / 0.2, 0.0, 1.0)
    within = np.clip((0.27 - np.abs(pos[:, 0])) / 0.06, 0.0, 1.0) * (pos[:, 2] > 0.2)
    return np.maximum(SMOULDER * red * along * within, eyeballs(EYE, 1.0)(rgb, pos, way))


DROPPED = {'base': [*EYE]}
LIT = {'base': _cleft}
