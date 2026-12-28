"""
Nug's originals where they lie on it (tools/creatures/wear.py): the heaving mass, and the ringed tentacle and the eye stalk its twelve chains are dressed
in (nug_tentacles.py).
"""

import nug_body as made_by
import nug_tentacles as parts
from wear_bodies import Body, whole
from wear_set import bent


def laid(mod, sk):
    out = [whole(made_by.made())]
    for p in parts.dressed().pieces(sk):
        tube = parts.TUBES[p['kind']]
        out.append(bent(tube['creature'], p['src'], p['points'], p['tris'], tube['height']))
    return Body(out, mod.HEIGHT, apart=True)
