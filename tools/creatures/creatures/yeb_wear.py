"""
Yeb's originals where they lie on it (tools/creatures/wear.py): the pod where it floats, and the tendril, the trunk and the whip that its limbs, its trunk
and its skirt are dressed in (yeb_limbs.py).
"""

import yeb_body as made_by
import yeb_limbs as limbs
from wear_bodies import Body
from wear_set import bent
from wear_source import Source


def laid(mod, sk):
    b = made_by.made()
    out = [Source(b.creature, b.P + [0.0, made_by.LIFT, 0.0], b.T, b.UV)]
    for p in limbs.dressed().pieces(sk):
        tube = limbs.TUBES[p['kind']]
        out.append(bent(tube['creature'], p['src'], p['points'], p['tris'], tube['height']))
    return Body(out, mod.HEIGHT, apart=True)
