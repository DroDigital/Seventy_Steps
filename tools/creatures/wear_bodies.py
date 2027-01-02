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
    """`laid`: the originals where they lie. `sides`: the texels to a side an original is given, where its share of the body does not say it well. `anew`: the
    originals too finely cut to be worn as they were unwrapped, which a picture of their own is laid out from (wear_anew.py)."""

    def __init__(self, sources, height, reach=REACH, sides=None, apart=False):
        self.laid = Laid(sources, height, reach, apart)
        self.sides, self.anew = sides or {}, ()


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
    'daemon_pipers': _laid('daemon_pipers_rig'),
    'nyarlathotep': _laid('nyarlathotep_rig'),
    'nyarlathotep_eldritch': _laid('nyarlathotep_eldritch_rig'),
    'dunwich_horror': _whole('dunwich_body', 'dunwich_face', 'dunwich_leg', 'dunwich_rope', 'dunwich_trunk2'),
    'umr_at_tawil': _whole('umr_body_a4', 'umr_face_p1', 'umr_fold_p1', 'umr_sphere_p1'),
    'zann_window_thing': _whole(*('zann_' + p for p in ('boards', 'bow', 'casement', 'curtain', 'frame', 'man', 'sheet', 'shutter', 'viol'))),
}


# The pieces too finely cut to be worn as they were unwrapped (docs/CREATURE_MODELS.md §6): each lies on its creature many times over, or is all small islands,
# and would have been cut into six to thirty times its triangles, fifteen thousand of them and more
ANEW = {
    'azathoth': ('azathoth_dome', 'azathoth_mouth', 'azathoth_rope'),
    'bokrug': ('bokrug_fin', 'bokrug_weed'),
    'colossus_pyramids': ('colossus_feeder', 'colossus_source2'),
    'dunwich_horror': ('dunwich_face', 'dunwich_leg', 'dunwich_rope', 'dunwich_trunk2'),
    'ghatanothoa': ('ghatanothoa_root', 'ghatanothoa_trunk'),
    'gug': ('gug_arm', 'gug_head'),
    'hastur': ('hastur_strip',),
    'mother_hydra': ('mother_hydra_tendril',),
    'nodens': ('nodens_lock',),
    'nug': ('nug_eyestalk', 'nug_tentacle'),
    'nyarlathotep_eldritch': ('nyarlathotep_arm_brown', 'nyarlathotep_arm_dark', 'nyarlathotep_arm_old', 'nyarlathotep_arm_young'),  # (the ten hands' four shades)
    'other_gods': ('other_gods_arm', 'other_gods_paw'),
    'rhan_tegoth': ('rhan_claw', 'rhan_limb', 'rhan_lock', 'rhan_tuft'),
    'shoggoth_boss': ('shoggoth_boss_tentacle',),
    'shub_niggurath': ('shub_niggurath_horn', 'shub_niggurath_leg', 'shub_niggurath_mouth', 'shub_niggurath_rope'),
    'star_spawn': ('star_spawn_arm',),
    'wilbur_whateley': ('wilbur_whateley_feeler', 'wilbur_whateley_leg'),
    'yeb': ('yeb_skirt', 'yeb_tendril'),
    'yithian': ('yithian_claw', 'yithian_feeler', 'yithian_flower', 'yithian_limb3', 'yithian_trumpet', 'yithian_weapon'),
    'yithian_archivist': ('yithian_claw', 'yithian_feeler', 'yithian_flower', 'yithian_limb3', 'yithian_trumpet'),
    'zann_window_thing': ('zann_bow', 'zann_casement', 'zann_sheet', 'zann_shutter', 'zann_viol'),
    'zkauba': ('zkauba_arm', 'zkauba_claw', 'zkauba_hand', 'zkauba_key', 'zkauba_mitten'),
    'zkauba_eldritch': ('zkauba_arm', 'zkauba_claw', 'zkauba_hand', 'zkauba_key'),
}


def of(name, mod, sk):
    """The creature's originals where they lie. One whose `<id>_wear.py` names bones in `HANDMADE` has nothing of the generator's on them: a jar, a stone or a
    sword the repository's code made, which a fist is closed about (its skin, and so its picture, would be the nearest). And `HUNG` names the bones that carry
    one of the originals, by its number: a feeler that droops at rest lies far from where its own was generated, and near the hide."""
    own = importlib.import_module(f'{name}_wear') if importlib.util.find_spec(f'{name}_wear') else None
    body = _of(name, mod, sk, own)
    body.anew = ANEW.get(name, body.anew)
    body.laid.handmade = [sk.index(bone) for bone in getattr(own, 'HANDMADE', ())]
    body.laid.hung = [(k, [sk.index(bone) for bone in bones]) for k, bones in getattr(own, 'HUNG', {}).items()]
    return body


def _of(name, mod, sk, own):
    if hasattr(own, 'laid'):
        return own.laid(mod, sk)
    if name in TABLE:
        return TABLE[name](mod, sk)
    return Body([whole(_one(name, mod))], mod.HEIGHT)
