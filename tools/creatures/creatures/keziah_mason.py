"""
Keziah Mason ("The Dreams in the Witch House"): her skeleton and what the game reads of her body. The sheet is
docs/creature_models/keziah_mason.md, her table docs/CREATURE_REVIEWS.md §5 (decided 2026-12-05). The tale's crone: "Her bent back,
long nose, and shrivelled chin were unmistakable, and her shapeless brown garments were like those he remembered"; "a little old woman
in rags"; "the crone's withered claws"; her bones "a rather undersized, bent female of advanced years". At the rite she has "a gleaming,
grotesque-hafted knife in her right hand" and "a queerly proportioned pale metal bowl covered with curiously chased designs, and having
delicate lateral handles in her left": she holds both the whole fight (keziah_mason_held.py makes them). Her faint violet light is the
game's (data/bossDeathsWaking.ts and her realm), not her skin's.

Remade 2026-12-10: her body was generated with Tripo AI from the sheet's words (the sheet, "Remade with Tripo", has the prompt and the
task ids), rigged there as a biped and read by tripo.py, centred (Tripo's rig and body stood DX to her left) and grown to her crown as
she stands bent; `J` is the kit's frame read where Tripo's rig put its joints, the jaw by hand, and the gown's skirts (Tripo bound them
to the legs) hung as cloth on the garment's columns (`_skirts`), as the Order's priest's robe. Tripo made her bent, so she is carried
as made (CARRY near nothing). A plantigrade biped (biped.py); her left is +x, she faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import biped_clay as anatomy
import drape
import tripo

ID = 'keziah_mason'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.44, 0.32  # data/bodies.ts: her capsule, undersized and bent (decided 2026-12-05)
OVER = 0.09  # her entity's `model.over` (the clay body stood 1.53 m straight); bent as Tripo made her, she stands 1.40 m and never uses it
GROWN = 1.40  # her crown as she stands bent, as made: the clay body's carried height (1.39 to 1.41 m)
DX = 0.028  # how far Tripo's rig and body stood to her left of the middle (the trunk's bones and the limbs' mean), taken off
TRIS = (14000, 6800, 3000)  # a horror's budget, its headroom used (docs/CREATURE_MODELS.md, Triangles: about 14,000, 2026-12-05)
EXTRA_TRIS = 280  # of the first level's: the knife and the bowl, made by hand (keziah_mason_held.py)
PAGE = 1024  # a horror's page (docs/CREATURE_MODELS.md, Textures: 1024 px from 2026-12-05)
OWN_MATTER = True  # its page's own colour is what the game tones it from (2026-12-24)
ACROSS_SEAMS = CLOSED = (2,)  # the far level collapsed as a bare mesh, its hair's strands and its rags' loops closed first (mesh_close.py):
#   alone it stalled at 4,292 of 3,000; 25 m away and more
SKINS = ['base']
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 1.7, 'jaw': 1.5, 'handL': 1.3, 'handR': 1.3, 'f1L': 1.2, 'f1R': 1.2, 'f2L': 1.2, 'f2R': 1.2, 'thL': 1.2, 'thR': 1.2}

J = {  # the kit's joints (the left side's and the middle's), read from Tripo's rig on the body (tripo.Body.frame), centred, metres
    'hips': (0.0, 0.829, -0.159), 'spine': (0.0, 0.894, -0.123), 'chest': (0.0, 0.96, -0.074), 'neck': (0.0, 1.096, 0.074),
    'head': (0.0, 1.14, 0.156), 'crown': (0.0, 1.4, 0.146), 'clav': (0.041, 1.042, 0.057), 'shoulder': (0.142, 1.042, 0.008),
    'elbow': (0.306, 0.848, -0.052), 'wrist': (0.427, 0.731, 0.084), 'knuckle': (0.536, 0.632, 0.161),
    'f1': ((0.531, 0.639, 0.184), (0.575, 0.539, 0.217)), 'f2': ((0.541, 0.625, 0.139), (0.551, 0.522, 0.149)),
    'th': ((0.439, 0.691, 0.131), (0.465, 0.583, 0.245)), 'palm': (-0.697, -0.714, 0.065),
    'thigh': (0.088, 0.757, -0.178), 'knee': (0.115, 0.407, -0.038), 'ankle': (0.123, 0.085, -0.197), 'heel': -0.254,
    'ball': (0.159, 0.016, -0.096), 'toe': (0.159, 0.01, -0.007),
    # by hand (Tripo's rig has none): the hinge before the ears, and the shrivelled chin under the long nose
    'jaw': (0.0, 1.15, 0.22), 'chin': (0.0, 1.05, 0.305),
}

# the gown's skirts, measured on the body: each row a height and its half breadths across and along, from the hips to the ragged hem
# above the shoes; hung on the drape's eight columns folding halfway (biped.long_skirts), as the priest's robe
ROWS = [(0.88, 0.15, 0.14), (0.7, 0.19, 0.17), (0.45, 0.205, 0.175), (0.16, 0.22, 0.17)]
ROBE_Z = -0.16  # the middle of the skirts, from before to behind
TOP, HEM = 0.86, 0.14  # where the skirts leave the hips, and the hem's foot (its rags hang a little lower)
TAILS = drape.tails(ROWS, ROBE_Z, TOP, HEM)
PUSHES = drape.pushes()
_LEGS = ('hips', 'thighL', 'thighR', 'shinL', 'shinR')


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _skirts(names, body, w):
    """The gown's skirts off the legs Tripo bound them to and onto the garment's columns (drape.made's rule: each point the two columns
    either side of it by its angle, the upper bones above the fold and the lower below it), eased in from the hips; the shoes stay."""
    p = body.P
    a = np.degrees(np.arctan2(p[:, 0], p[:, 2] - ROBE_Z)) % 360.0
    r = np.hypot(p[:, 0], p[:, 2] - ROBE_Z)
    t = np.radians(a)
    ax = np.interp(np.clip(p[:, 1], ROWS[-1][0], ROWS[0][0]), [q[0] for q in ROWS][::-1], [q[1] for q in ROWS][::-1])
    az = np.interp(np.clip(p[:, 1], ROWS[-1][0], ROWS[0][0]), [q[0] for q in ROWS][::-1], [q[2] for q in ROWS][::-1])
    rr = np.hypot(ax * np.sin(t), az * np.cos(t))
    legs = w[:, [names.index(n) for n in _LEGS]].sum(1)
    cloth = (r > 0.45 * rr) & (r < 1.5 * rr) & (p[:, 1] < TOP) & (legs > 0.6)
    share = cloth * _smooth(TOP, TOP - 0.07, p[:, 1])
    fold = TAILS[0][1][1] + (TAILS[0][2][1] - TAILS[0][1][1]) * biped.FOLD
    low = _smooth(fold + 0.05, fold - 0.05, p[:, 1])
    j, k = (a // 45.0).astype(int) % 8, (a % 45.0) / 45.0
    out = w * (1.0 - share)[:, None]
    for col, by in ((j, 1.0 - k), ((j + 1) % 8, k)):
        for tail, part in (('', 1.0 - low), ('2', low)):
            idx = np.array([names.index(f'tail{drape.NAMES[c]}{tail}') for c in range(8)])[col]
            np.add.at(out, (np.arange(len(p)), idx), share * by * part)
    return out / out.sum(1, keepdims=True)


def _shares(body):
    """The lower lip and the shrivelled chin (below the mouth at 1.125 m, down to the chin's foot) go to the jaw, eased at their edges."""
    p = body.P
    s = _smooth
    jaw = s(0.24, 0.28, p[:, 2]) * s(1.13, 1.118, p[:, 1]) * s(1.02, 1.035, p[:, 1]) * s(0.06, 0.045, np.abs(p[:, 0]))
    return [('head', 'jaw', jaw), ('neck', 'jaw', jaw)]


_BODY = []


def made():
    """The body as Tripo made it, grown to her crown and centred (read once)."""
    if not _BODY:
        b = tripo.Body(ID, GROWN)
        for a in (b.P, b.head, b.tail):
            a[:, 0] -= DX
        _BODY.append(b)
    return _BODY[0]


class Crone(tripo.Fitted):
    """Her skeleton, its skin the body's own (tripo.Fitted), the jaw's share given by hand and the gown's skirts to its columns."""

    @property
    def body(self):
        return made()

    def shares(self, body):
        return _shares(body)

    def dense(self):
        if getattr(self, '_w', None) is None:
            super().dense()
            self._w = _skirts(self.names, self.body, self._w)
        return self._w


def _grip(s):
    """Where a closed hand holds: in the fist, a little out from the palm."""
    along, across, palm = anatomy.frame_of(J, s)
    w, k = np.array(J['wrist']) * biped.SIDES[s], np.array(J['knuckle']) * biped.SIDES[s]
    return w + (k - w) * 0.62 + palm * 0.02, along, across, palm


def _held():
    """The knife's bone (its haft in the right fist, the blade out past the thumb) and the bowl's (its near handle in the left fingers,
    the bowl beside the hand, its mouth up as the arm hangs)."""
    g, along, across, palm = _grip('R')
    knife = (g, g + across * 0.3)
    g, along, across, palm = _grip('L')
    bowl = (g, g + along * 0.1 - palm * 0.08)
    return knife, bowl


KNIFE, BOWL = _held()


def _own(sk):
    """The skirts, each column kin to both thighs (where the legs stride inside it, the gown is pushed, not pierced); the knife and the
    bowl, each riding the hand that holds it."""
    biped.long_skirts(sk, TAILS)  # (each two bones, folding at the knee: docs/CREATURE_MODELS.md, Motion)
    sk.bone('knife', 'handR', *KNIFE)
    sk.bone('bowl', 'handL', *BOWL)


def skeleton():
    sk = biped.skeleton(J, extra=_own)
    sk.__class__ = Crone
    return sk


def body():
    """The mesh build.py collapses: the download's, its texture seams welded (tripo.py)."""
    return made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as its parts' capsules); but the legs, whose body
    went to the gown's skirts, are an old woman's thin legs within it (what keeps the cloth out, modelDrape.ts), and the forearms stop
    short of the wrists, which are the hands'."""
    sk = skeleton()
    c = tripo.clay(sk, made(), skip=drape.BONES + ('knife', 'bowl', 'thighL', 'thighR', 'shinL', 'shinR'))
    for s, x in (('L', 1.0), ('R', -1.0)):
        hip, knee, ankle = (np.array([x * J[k][0], J[k][1], J[k][2]]) for k in ('thigh', 'knee', 'ankle'))
        c.cone('thigh' + s, hip, knee, 0.07, 0.052)
        c.cone('shin' + s, knee, ankle, 0.05, 0.04)
    for p in c.prims:
        if p.bone in ('foreL', 'foreR'):
            p.b = p.b - (p.b - p.a) / np.linalg.norm(p.b - p.a) * 0.025
    return c


def extras(sk, body_p, body_t):
    """What is added by hand: the knife and the bowl (keziah_mason_held.py)."""
    import keziah_mason_held as held
    return held.made()


def spare(sk, points, owner):
    """What the collapse keeps more of (mesh_ops.decimate): the face (the long nose, the chin) before the hair, and the crooked fingers."""
    names = np.array(sk.names)[owner]
    face = np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.24) & (points[:, 1] < 1.26) & (np.abs(points[:, 0]) < 0.08)
    return 0.2 * (face | np.isin(names, ['f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR']))


def mx(p):
    return (-p[0], p[1], p[2])


_EYE = (0.055, 1.222, 0.279)  # Tripo's eye bones (their mean, centred)
_PALM = np.array(J['wrist']) + (np.array(J['knuckle']) - np.array(J['wrist'])) * 0.5 + np.array(anatomy.frame_of(J, 'L')[2]) * 0.02
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYE),
    'eyeR': ('head', mx(_EYE)),
    'muzzle': ('head', (0.0, 1.165, 0.345)),  # the face's foremost point, the long nose's tip
    'mouth': ('jaw', (0.0, 1.12, 0.33)),
    'brow': ('head', (0.0, 1.255, 0.31)),
    'palmL': ('handL', tuple(_PALM)),
    'palmR': ('handR', mx(_PALM)),
    'knife': ('knife', tuple(KNIFE[1])),  # the blade's point
    'heelL': ('footL', (J['ankle'][0], 0.0, J['heel'])),
    'heelR': ('footR', mx((J['ankle'][0], 0.0, J['heel']))),
    'ballL': ('footL', (J['ball'][0], 0.0, J['ball'][2])),
    'ballR': ('footR', mx((J['ball'][0], 0.0, J['ball'][2]))),
    'footL': ('footL', (J['ankle'][0] + 0.004, 0.0, -0.13)),
    'footR': ('footR', mx((J['ankle'][0] + 0.004, 0.0, -0.13))),
}

KIND = 'horror'
STRIKES = {'keziah_knife': ('knife',), 'keziah_rite': ('knife',), 'keziah_throttle': ('palmL', 'palmR'), 'keziah_yank': ('palmL', 'palmR')}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'hips': ['hips'],
    'robe': list(drape.BONES),
    'chest': ['spine', 'chest', 'clavL', 'clavR'],
    'head': ['neck', 'head'],
    'jaw': ['jaw'],
    'armL': ['armL'], 'armR': ['armR'],
    'foreL': ['foreL'], 'foreR': ['foreR'],
    'handL': ['handL', 'thL', 'f1L', 'f2L'], 'handR': ['handR', 'thR', 'f1R', 'f2R'],
    'knife': ['knife'], 'bowl': ['bowl'],
    'thighL': ['thighL'], 'thighR': ['thighR'],
    'shinL': ['shinL'], 'shinR': ['shinR'],
    'footL': ['footL', 'toeL'], 'footR': ['footR', 'toeR'],
}
CLOTH = ('robe',)  # what a limb may press up to CLOTH_DEPTH (selfhit.py): the robe's skirts, pushed by the striding legs

SEVER = {}  # (her death is the chain at her throat: no blade parts her)

CHAINS = []  # (what never rests is her robe, hung as cloth: DRAPE)
DRAPE = drape.record(ROWS, ROBE_Z, stiff=40.0, weight=1.0, sway=(1.0, 0.2))  # the long heavy skirts of her garments
FOLLOW = [  # follow-through (motion.py): the neck a little behind the chest's turn, the head behind the neck
    (('chest', 'neck', 'head'), 3, 0.5),
]

CARRY = {'hips': (0.0, 0.0, 0.0), 'hips_rot': (0.0, 0.0, 0.0), 'spine': (0.0, 0.0, 0.0), 'chest': (0.0, 0.0, 0.0), 'neck': (0.0, 0.0, 0.0),
         'head': (0.0, 0.0, 0.0), 'jaw': (0.0, 0.0, 0.0), 'clavL': (0.0, 0.0, 4.0), 'clavR': (0.0, 0.0, 4.0)}  # "her bent back": Tripo made her bowed,
# the knees given and the head thrust forward to look out at what is before her, so she is carried as made

_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J, PUSHES)
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


HANG = {'L': (0.12, -0.42, 0.16), 'R': (-0.11, -0.42, 0.14)}  # each wrist from its shoulder: the arms a little before her, the bowl clear of her skirts


def base(sk, mod=None, hang=True):
    """The carried pose: bent deep, the feet a little apart, the knife in her right fist, the bowl's handle in her left fingers."""
    from keykit import Channels
    b = rig(sk).rest()
    b['elbowL'], b['elbowR'] = (0.8, 0.0, -0.6), (-0.8, 0.0, -0.6)
    b['wristL'], b['wristR'] = (8.0, 0.0, 0.0), (8.0, 0.0, 0.0)
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (52.0,), (72.0,), (34.0,), (44.0,)
    b['footL'], b['footR'] = np.array([0.12, J['ankle'][1], J['ankle'][2]]), np.array([-0.12, J['ankle'][1], J['ankle'][2] - 0.01])
    b['kneeL'], b['kneeR'] = (0.15, 0.0, 1.0), (-0.15, 0.0, 1.0)
    b['footL_rot'], b['footR_rot'] = (0.0, -6.0, 0.0), (0.0, 7.0, 0.0)
    carried = Channels(b)
    for name, v in CARRY.items():
        carried.add(name, v)
    for s in 'LR':
        b['hand' + s] = rig(sk).shoulder(sk, carried, s) + HANG[s]
        if hang:
            b['hang' + s] = np.array(HANG[s])
    return b


def solve(sk, ch):
    return rig(sk).solve(sk, ch, CARRY)


def poses(sk):
    import sys
    return biped.extremes(sys.modules[__name__], sk)


def clips(sk):
    import sys
    import keziah_mason_clips
    return keziah_mason_clips.clips(sk, sys.modules[__name__])
