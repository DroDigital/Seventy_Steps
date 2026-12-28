"""
The Nameless City reptile's original where it lies on it (tools/creatures/wear.py): the one body. The strips of its robes and their clasps, the horns set on
its brow and the stone it throws are the repository's own.
"""

from __future__ import annotations

import nameless_city_reptile_body as body
from wear_bodies import Body, whole

HANDMADE = ('shard',)


def laid(mod, sk):
    mod.MATCHED = True  # (nothing that is painted of it is its flesh: gold thread and wine-dark cloth keep their own colours beside its hide)
    return Body([whole(body.made())], mod.HEIGHT)
