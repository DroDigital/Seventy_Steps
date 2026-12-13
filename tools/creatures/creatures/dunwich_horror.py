"""
The Dunwich Horror ("The Dunwich Horror", 1929): its skeleton and what the game reads of its body. The sheet is
docs/creature_models/dunwich_horror.md, its table docs/CREATURE_REVIEWS.md §28 (decided 2026-12-08, Phase 11). Curtis Whateley's
words through the telescope: "shaped like a hen's egg bigger'n anything, with dozens o' legs like hogsheads that haff shut up when they
step... nothin' solid abaout it - all like jelly, an' made o' sep'rit wrigglin' ropes pushed clost together... great bulgin' eyes all
over it... ten or twenty maouths or trunks a-stickin' aout all along the sides, big as stovepipes, an' all a-tossin' an' openin' an'
shuttin'... all grey, with kinder blue or purple rings... an' Gawd in heaven—that haff face on top!" Nothing of the tale's sneering at
country people goes into it.

Its egg was generated with Tripo AI from the sheet's prompt and brought unrigged (dunwich_horror_body.py: turned, closed on voxels, its
clawed stubs cut away, grown to 9 m); its two dozen legs and its twelve trunks are made in code on chains of their own
(dunwich_horror_limbs.py). The skeleton is ours: the egg's core from its base to its crown (hips, belly, waist, chest, crown), the half
face on the chest (the face, its brow, its jaw under the round mouth), four bones a leg (thigh, shin, foot, sole) and seven a trunk (six,
and the maw). What a turn of a bone cannot make is made by its own swell (SCALES: each sole's fan half shut, each foot drawn up into its
shin, each maw opened and shut) and by the soft body's morphs (dunwich_horror_morphs.py). Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import tripo
from rig import IDENT, Skeleton, euler, qmul, quat

import dunwich_horror_body as made_by
import dunwich_horror_limbs as limbs
from dunwich_horror_morphs import MORPHS as _MORPHS

ID = 'dunwich_horror'
PLAN = 'colossus'
HEIGHT, RADIUS = 9.0, 2.7  # data/bodies.ts: colossus at scale 9
TRIS = (14000, 6800, 3000)  # a horror's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 1024  # a horror's page
KIND = 'horror'
OWN_MATTER = True  # its page's own colour measured into the meta (build.py), as the other Tripo bodies'
SKINS = ['base']
VIEW = (12.0, (0.0, 4.5, 0.0))
DENSITY = {'face': 1.45, 'brow': 1.35, 'jaw': 1.35}  # (the half face: where the eye goes)

CORE_AT = {'hips': ((0.0, 2.35, 0.0), (0.0, 3.7, 0.0)), 'belly': ((0.0, 3.7, 0.0), (0.0, 5.0, 0.0)), 'waist': ((0.0, 5.0, 0.0), (0.0, 6.3, 0.0)),
           'chest': ((0.0, 6.3, 0.0), (0.0, 7.5, 0.0)), 'crown': ((0.0, 7.5, 0.0), (0.0, 9.0, 0.0))}
FACE_AT = {'face': ('chest', (0.0, 7.3, 0.6), (0.0, 7.8, 1.7)), 'brow': ('face', (0.0, 8.05, 1.2), (0.0, 8.3, 1.65)),
           'jaw': ('face', (0.0, 7.3, 1.2), (0.0, 7.05, 1.85))}
LEAN = {'hips': 0.2, 'belly': 0.25, 'waist': 0.25, 'chest': 0.15, 'crown': 0.15}  # each core bone's share of the egg's lean
SLUMP = {'belly': 20.0, 'waist': 30.0, 'chest': 34.0, 'crown': 12.0}  # degrees each bends forward as the jelly slumps whole (the stoop:
# its upper two thirds poured forward over its front, so the half face hangs low before it)


class _Whole:
    """The body build.py collapses, as the weights read it: the egg's points and then every limb's (made_by.body)."""

    def __init__(self):
        self.P = made_by.body()[0]
        self.egg = len(made_by.egg()[0])


_WHOLE = []


def whole():
    if not _WHOLE:
        _WHOLE.append(_Whole())
    return _WHOLE[0]


class Horror(tripo.Fitted):
    """Its own skeleton, its skin weighted here: the egg's points by height to its core and the face's to the face's bones
    (made_by.egg_weights), each limb's points to the bones its ring lies on (made_by.limb_weights)."""

    @property
    def body(self):
        return whole()

    def dense(self):
        if getattr(self, '_w', None) is None:
            from scipy.spatial import cKDTree
            w = whole()
            egg = made_by.egg_weights(w.P[:w.egg], self.names, self, made_by.Face())
            self._w = np.concatenate([egg, made_by.limb_weights(self.names)])
            self._near = cKDTree(w.P)
        return self._w


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0.0, 0.0, 0.0))
    parent = 'root'
    for name, (a, b) in CORE_AT.items():
        sk.bone(name, parent, a, b)
        parent = name
    for name, (up, a, b) in FACE_AT.items():
        sk.bone(name, up, a, b, kin=('waist', 'crown'))
    limbs.add(sk)
    sk.__class__ = Horror
    return sk


def body():
    return made_by.body()


def clay():
    """No clay: a capsule about what each of the egg's bones holds of it (build.py reads them as its parts' capsules), and about each limb
    bone its girth there."""
    c = tripo.clay(skeleton(), whole(), skip=tuple(limbs.ALL_LEGS) + tuple(limbs.ALL_TRUNKS))
    for bone, a, b, r in limbs.capsules():
        c.cone(bone, np.asarray(a, float), np.asarray(b, float), r, r)
    return c


def spare(sk, points, owner):
    """The legs and the trunks are made at the count they are drawn at: kept whole; then the half face."""
    names = np.array(sk.names)[owner]
    limb = np.isin(names, limbs.ALL_LEGS + limbs.ALL_TRUNKS)
    return np.where(limb, 1.0, 0.3 * np.isin(names, list(made_by.FACE_BONES)))


# --- what the game reads ---

ANCHORS = {
    **{f'sole{i}': (f'sole{i}', tuple(leg['ground'])) for i, leg in enumerate(limbs.LEGS)},  # each fan pad's middle, on the ground
    **{limbs.MAWS[j]: (limbs.MAWS[j], tuple(limbs.trunk_joints(j)[-1])) for j in range(limbs.NTRUNKS)},  # each round sucking mouth
    'mouth': ('jaw', (0.0, 7.35, 1.92)),  # the round mouth under the half face (the cry)
    'eyeL': ('face', (0.5, 7.8, 1.56)), 'eyeR': ('face', (-0.5, 7.8, 1.53)),  # its red eyes
    'front': ('belly', (0.0, 4.4, 2.62)),  # the egg's front at its widest (the crash)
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
    'body': list(CORE_AT),
    'face': list(FACE_AT),
    **{limbs.leg_part(i): limbs.leg_bones(i) for i in range(limbs.NLEGS)},
    **{limbs.TRUNKS[j]['name']: limbs.trunk_bones(j) for j in range(limbs.NTRUNKS)},
}
SEVER = {}  # (a jelly: a blade's killing cut takes nothing away; its death splits it whole)
CHAINS = [  # the trunks never rest: their ends late behind every move, each its own (the game's, so no change of clip breaks it)
    {'bones': limbs.trunk_bones(j)[3:], 'stiff': 46.0 + 3.0 * (j % 4), 'damp': 6.0, 'weight': 0.0, 'sway': [1.3 + 0.17 * (j % 5), 0.05]}
    for j in range(limbs.NTRUNKS)
]
# the trunks pushed out of each other (chainapart.py; each maw, too short to turn clear, carried on its trunk); kept off the egg and the
# legs by the solver (limbs.clear_trunks)
CHAIN_APART = [limbs.trunk_bones(j)[:-1] for j in range(limbs.NTRUNKS)]
CHAIN_RADIUS = limbs.TRUNK_R[0]
SCALES = limbs.SOLES + limbs.FEET + list(_MAWS)  # the fans that half shut, the feet drawn up, the maws that open and shut
MORPHS = _MORPHS
RUN = (2.6, 3.4)  # (its walk becomes its run between these speeds: it creeps)
TURN_STEPS = tuple(limbs.ALL_LEGS)  # its legs shuffle round as its turn loop's while a blow turns it (render/models/modelPlayer.ts)


# --- the solver ---

def _v(ch, name, n=3):
    v = ch.get(name)
    return np.zeros(n) if v is None else np.asarray(v, float).ravel()


def _turn(v):
    """(pitch, yaw, roll) in degrees: a turn about the rest axes."""
    return euler(*v)


def solve(sk, ch):
    """The egg leant (`lean`: pitch forward, yaw left, roll; shared along its core) and slumped (`slump`, 0..1), lifted from where it
    stands (`lift`, metres); the face looking (`look`), its brow (`brow`) and its jaw (`gape`, degrees open); every leg to its sole's place
    (`sole<i>`, on the ground ahead of it: its rest if not keyed) half shut by `shut<i>`; every trunk as limbs.pose_trunks has it."""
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
    wq, wp = sk.world(rot, pos)
    limbs.clear_trunks(sk, rot, pos, wq, wp, max(0.0, float(_v(ch, 'morph_spread', 1)[0])))
    rot.setdefault('root', IDENT)
    return rot, pos, said


def base(sk, mod=None, hang=True):
    """The carried pose: the egg standing on its two dozen legs, every fan open on the ground, the trunks held out from its flanks and
    hung a little, each mouth half open."""
    import dunwich_horror_life as life
    return life.carried()


def clips(sk):
    import sys
    import dunwich_horror_clips
    return dunwich_horror_clips.clips(sk, sys.modules[__name__])
