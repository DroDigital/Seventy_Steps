"""
The Dunwich Horror ("The Dunwich Horror", 1929): what the build and the game read of its body. The sheet is docs/creature_models/dunwich_horror.md
(the remodel of 2026-12-24, asked for by the author), its table docs/CREATURE_REVIEWS.md §28. Curtis Whateley's words through the telescope: "shaped
like a hen's egg bigger'n anything, with dozens o' legs like hogsheads that haff shut up when they step... nothin' solid abaout it - all like jelly, an'
made o' sep'rit wrigglin' ropes pushed clost together... great bulgin' eyes all over it... ten or twenty maouths or trunks a-stickin' aout all along the
sides, big as stovepipes, an' all a-tossin' an' openin' an' shuttin'... all grey, with kinder blue or purple rings... an' Gawd in heaven—that haff face
on top!" Nothing of the tale's sneering at country people goes into it.

Every part of it is a piece Tripo AI made, wearing its own texture (dunwich_horror_whole.py lays them, dunwich_horror_paint.py bakes them); the bones are
dunwich_horror_rig.py's, posed by dunwich_horror_limbs.py. What a turn of a bone cannot make is made by its own swell (SCALES: each sole's fan half shut,
each foot drawn up into its shin, each maw opened and shut) and by the soft body's morphs (dunwich_horror_morphs.py). Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import tripo
from rig import IDENT, euler, qmul, quat
from shelled import Skin, Whole

import dunwich_horror_clear as clearing
import dunwich_horror_limbs as limbs
import dunwich_horror_morphs as soft
import dunwich_horror_rig as rig_
from dunwich_horror_morphs import MORPHS  # noqa: F401 (build.py reads it here)

ID = 'dunwich_horror'
PLAN = 'colossus'
HEIGHT, RADIUS = 9.0, 2.7  # data/bodies.ts: colossus at scale 9
TRIS = (27000, 12000, 5200)  # forty-six shells, nine metres: past a horror's fourteen thousand, which are a floor (docs/CREATURE_MODELS.md)
PAGE = 1024  # a horror's page
KIND = 'horror'
MESHED = True
OWN_MATTER = True  # its page's own colour measured into the meta (build.py), as the other Tripo bodies'
SKINS = ['base']
VIEW = (12.0, (0.0, 4.5, 0.0))
LEAN = {'hips': 0.2, 'belly': 0.25, 'waist': 0.25, 'chest': 0.15, 'crown': 0.15}  # each core bone's share of the egg's lean
SLUMP = {'belly': 14.0, 'waist': 32.0, 'chest': -4.0, 'crown': -16.0}  # degrees each bends forward as the jelly slumps whole (the stoop: its
# belly and waist pour forward over its front, and the half face hangs low before it, still looking at whoever stands there)


@lru_cache(maxsize=1)
def whole():
    import dunwich_horror_whole
    return Whole(dunwich_horror_whole.shells())


def skeleton() -> Skin:
    sk = rig_.bones(Skin())
    sk.whole = whole
    return sk


def body():
    return whole().body()


def few(n):
    """The mesh as it was brought down piece by piece (dunwich_horror_whole.py `TRIS`)."""
    return whole().P, whole().T


def twins(points, tris):
    return whole().twins(points, tris)


def lighter(level, points, tris, corner_uv, target):
    return whole().lighter(level, points, tris, corner_uv, target)


def clay():
    """A capsule about what each bone holds (build.py reads them as its parts' capsules)."""
    sk = skeleton()
    return tripo.clay(sk, sk.body, skip=('root',))


# --- what the game reads ---


def _at(p):
    return tuple(float(round(v, 4)) for v in p)


ANCHORS = {
    **{f'sole{i}': (f'sole{i}', _at(leg['ground'])) for i, leg in enumerate(limbs.LEGS)},  # each fan pad's middle, on the ground
    **{limbs.MAWS[j]: (limbs.MAWS[j], _at(limbs.trunk_joints(j)[-1])) for j in range(limbs.NTRUNKS)},  # each round sucking mouth
    'mouth': ('jaw', rig_.MOUTH),  # the half face's (the cry)
    'eyeL': ('face', rig_.EYE_L), 'eyeR': ('face', rig_.EYE_R),  # its red eyes
    'front': ('belly', (0.0, 4.4, 2.70)),  # the egg's front at its widest (the crash)
    'crown': ('crown', (0.0, 9.0, 0.0)),
}
_MAWS = tuple(limbs.MAWS)
_FORE = tuple(f'sole{i}' for i in limbs.FORE)
STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'dunwich_ropes': _MAWS,
    'dunwich_tread': _FORE,
    'dunwich_tread_2': _FORE,
    'dunwich_crash': ('front',),
    'dunwich_rush': _MAWS + ('front',),
    'dunwich_suck': _MAWS,
}
LOOSES = {}  # it throws nothing
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'body': ['belly', 'root', 'hips', 'waist', 'chest', 'crown'],
    'face': list(rig_.FACE_AT),
    **{limbs.leg_part(i): limbs.leg_bones(i) for i in range(limbs.NLEGS)},
    **{limbs.TRUNKS[j]['name']: limbs.trunk_bones(j) for j in range(limbs.NTRUNKS)},
    'ropes': list(limbs.ALL_ROPES),
}
SOFT_PARTS = ('body', 'ropes')
LOOSE_PARTS = ('ropes',)  # thin ropes worked loose of the egg's, that brush what they hang from
SEVER = {}  # (a jelly: a blade's killing cut takes nothing away; its death splits it whole)
DENSITY = {'face': 1.9, 'brow': 1.9, 'jaw': 1.9, **{b: 1.1 for b in limbs.MAWS}, **{b: 0.8 for b in ('hips', 'crown')}}  # (the half face: where the eye goes)
CHAINS = [  # the trunks never rest: their ends late behind every move, each its own (the game's, so no change of clip breaks it)
    *({'bones': limbs.trunk_bones(j)[3:], 'stiff': 46.0 + 3.0 * (j % 4), 'damp': 6.0, 'weight': 0.0, 'sway': [1.3 + 0.17 * (j % 5), 0.05]} for j in range(limbs.NTRUNKS)),
    *({'bones': rope['bones'], 'stiff': 38.0 + 5.0 * (k % 3), 'damp': 4.6, 'weight': 0.10, 'sway': [1.9 + 0.23 * (k % 4), 0.09]} for k, rope in enumerate(limbs.ROPES)),
]
SCALES = limbs.SOLES + limbs.FEET + list(_MAWS)  # the fans that half shut, the feet drawn up, the maws that open and shut
RUN = (2.6, 3.4)  # (its walk becomes its run between these speeds: it creeps)
TURN_STEPS = tuple(limbs.ALL_LEGS)  # its legs shuffle round as its turn loop's while a blow turns it (render/models/modelPlayer.ts)


# --- the solver ---

def _v(ch, name, n=3):
    v = ch.get(name)
    return np.zeros(n) if v is None else np.asarray(v, float).ravel()


def _turn(v):
    """(pitch, yaw, roll) in degrees: a turn about the rest axes."""
    return euler(*v)


def solve(sk, ch, clear=True):
    """The egg leant (`lean`: pitch forward, yaw left, roll; shared along its core) and slumped (`slump`, 0..1), lifted from where it
    stands (`lift`, metres); the face looking (`look`), its brow (`brow`) and its jaw (`gape`, degrees open); every leg to its sole's place
    (`sole<i>`, on the ground ahead of it: its rest if not keyed) half shut by `shut<i>`; every trunk as limbs.pose_trunks has it, and then laid `clear` of the others and of the body."""
    rot, pos = {}, {}
    pos['root'] = _v(ch, 'lift')
    lean = _v(ch, 'lean')
    slump = float(_v(ch, 'slump', 1)[0])
    for name, share in LEAN.items():
        rot[name] = qmul(_turn(lean * share), quat((1.0, 0.0, 0.0), SLUMP.get(name, 0.0) * slump))
    rot['face'] = _turn(_v(ch, 'look'))
    rot['brow'] = quat((1.0, 0.0, 0.0), float(_v(ch, 'brow', 1)[0]))
    rot['jaw'] = quat((1.0, 0.0, 0.0), float(_v(ch, 'gape', 1)[0]))
    wq, wp = sk.world(rot, pos)
    soles = [_v(ch, f'sole{i}') if f'sole{i}' in ch else leg['ground'] for i, leg in enumerate(limbs.LEGS)]
    said = limbs.pose_legs(sk, ch, rot, pos, wq, wp, soles)
    limbs.pose_trunks(sk, ch, rot, pos)
    limbs.pose_ropes(ch, rot, pos)
    if clear:
        leads = [float(_v(ch, f'lead{j}', 1)[0]) for j in range(limbs.NTRUNKS)]
        clearing.clear(sk, rot, pos, *sk.world(rot, pos), soft.bulk(ch), leads)
    rot.setdefault('root', IDENT)
    return rot, pos, said


def base(sk=None, mod=None, hang=True):
    """The carried pose: the egg standing on its legs, every fan open on the ground, the trunks as they are carried, each mouth half open."""
    import dunwich_horror_life as life
    return life.carried()


def paint(*a):
    import dunwich_horror_paint
    return dunwich_horror_paint.paint(*a)


def clips(sk):
    import sys
    import dunwich_horror_clips
    return dunwich_horror_clips.clips(sk, sys.modules[__name__])
