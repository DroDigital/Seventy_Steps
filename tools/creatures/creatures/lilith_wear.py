"""
Lilith's originals where they lie on her (tools/creatures/wear.py): her body, and the wings and horns as lilith_parts.py set them.
"""

import lilith_parts as parts
from wear_bodies import Body, whole
from wear_set import set_by


def laid(mod, sk):
    out = [whole(mod.made())]
    for kind, height in (('wing', parts.WING_SOURCE), ('horn', parts.HORN_SOURCE)):
        out += [set_by(f'lilith_{kind}', lambda p, kind=kind, side=side: parts.place(p, kind, side), height) for side in (1.0, -1.0)]
    return Body(out, mod.HEIGHT, apart=True)
