"""
Where each creature's originals lie on it (tools/creatures/wear.py): the generator's dense bodies and pieces, laid as the creature's own module laid them when
it was built. A body of one piece needs nothing said: its module's `made()` gives it. One laid with a kit (shells.py, shelled.py) is in the table here; and
what was put together in a way of its own has a module beside its others, `creatures/<id>_wear.py`, whose `laid(mod, sk)` lays its pieces again.
"""

from __future__ import annotations

import importlib
import importlib.util

import wear_laid
from wear_source import Laid, Source

REACH = 0.018  # of a creature's height: a shell of its mesh whose middle place is farther than this from every original is none of the generator's


class Body:
    """`laid`: the originals where they lie. `sides`: the texels to a side an original is given, where its share of the body does not say it well."""

    def __init__(self, sources, height, reach=REACH, sides=None, apart=False):
        self.laid = Laid(sources, height, reach, apart)
        self.sides = sides or {}


def whole(body, sheet=None):
    """A generated body laid by its module (tripo.Body), as a source; its texture that of the folder it was read from."""
    return Source(sheet or body.creature, body.P, body.T, body.UV)


def _one(name, mod):
    """The body of a creature made of one piece: its module's, or its `_body` module's, `made()`."""
    for where in (name, f'{name}_body'):
        try:
            made = getattr(importlib.import_module(where), 'made', None)
        except ModuleNotFoundError:
            continue
        if made:
            return made()
    raise SystemExit(f'{name}: no module of it has made(): lay its pieces in wear_bodies.py')


def _laid(rig):
    """A creature laid with shells.py: `rig` its module with LAID."""
    return lambda mod, sk: Body(wear_laid.of_laid(importlib.import_module(rig).LAID), mod.HEIGHT, apart=True)


def _whole(*pieces):
    """A creature laid with shelled.py, from the originals in the folders `pieces`."""
    return lambda mod, sk: Body(wear_laid.of_whole(sk.whole(), pieces), mod.HEIGHT, apart=True)


ZKAUBA = tuple('zkauba_' + p for p in ('arm', 'claw', 'clock', 'clothes', 'hand', 'hat', 'head', 'key', 'mask', 'mitten', 'muffler', 'snout', 'trunk'))

TABLE = {
    'ancient_ones': _laid('ancient_ones_rig'),
    'daemon_pipers': _laid('daemon_pipers_rig'),
    'nyarlathotep': _laid('nyarlathotep_rig'),
    'nyarlathotep_eldritch': _laid('nyarlathotep_eldritch_rig'),
    'dunwich_horror': _whole('dunwich_body', 'dunwich_face', 'dunwich_leg', 'dunwich_rope', 'dunwich_trunk2'),
    'umr_at_tawil': _whole('umr_body_a4', 'umr_face_p1', 'umr_fold_p1', 'umr_sphere_p1'),
    'zann_window_thing': _whole(*('zann_' + p for p in ('boards', 'bow', 'casement', 'curtain', 'frame', 'man', 'sheet', 'shutter', 'viol'))),
    'zkauba': _whole(*ZKAUBA),
    'zkauba_eldritch': _whole(*ZKAUBA),
}


def of(name, mod, sk):
    """The creature's originals where they lie."""
    if name in TABLE:
        return TABLE[name](mod, sk)
    if importlib.util.find_spec(f'{name}_wear'):
        return importlib.import_module(f'{name}_wear').laid(mod, sk)
    return Body([whole(_one(name, mod))], mod.HEIGHT)
