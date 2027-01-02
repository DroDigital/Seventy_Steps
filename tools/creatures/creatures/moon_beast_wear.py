"""
The moon-beast's originals where they lie on it (tools/creatures/wear.py): the body, the feelers on its snout, and the man of Leng's spear, drawn out as its
pole and cut down as its javelin (moon_beast_parts.py). The flute is the repository's own.
"""

import numpy as np

import moon_beast_parts as parts
from wear_bodies import Body, whole
from wear_set import all_over, as_told, set_by

HANDMADE = ('flute',)
HUNG = {1: ['feelC', *(f'feel{k}' for k in range(parts.RING))]}  # (they droop at rest, and as they were generated they stand out)


def prop(kind, at, way):
    """The spear as `kind` is laid: its middle and its ends say where."""
    parts.spear()
    _, _, _, mid, R, length = parts._SPEAR[0]
    butt, point = parts.ends(kind, at, way)
    z = point - butt
    x = np.cross([0.0, 1.0, 0.0], z)
    x *= np.linalg.norm(z) / np.linalg.norm(x)
    turn = np.stack([x, np.cross(z, x) / np.linalg.norm(z), z])
    return set_by('man_of_leng_spear', lambda p: (p - mid) @ R.T / length @ turn + (butt + point) / 2)


def laid(mod, sk):
    feelers = set_by('moon_beast_feelers', lambda p: p @ parts._turn().T + np.asarray(parts.ROOT), parts.FEEL_H)
    body = Body([whole(mod.made_by.made()), feelers, *(prop(*mod.PROPS[k]) for k in ('pole', 'javelin'))], mod.HEIGHT, apart=True)
    # (a feeler that lies along the snout is as near to the hide as to its own original, and went grey half way out: a shell is told by the mesh it was cut from)
    points, tris = parts.feelers()
    told = [(np.asarray(s.rough.tree.data), k) for k, s in enumerate(body.laid.sources) if k != 1]
    return as_told(body, [*told, (all_over({'points': points, 'tris': tris}, many=4), 1)])
