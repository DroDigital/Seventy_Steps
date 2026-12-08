"""
A priest of the Esoteric Order of Dagon ("The Shadow over Innsmouth"): its skeleton and what the game reads of its body. The sheet is
docs/creature_models/dagon_priest.md, its table docs/CREATURE_REVIEWS.md (decided 2026-12-07, Phase 9). The tale sees one once, in the
crypt door of the old church: "the priest ... clad in some peculiar vestments ... the tall tiara he wore ... the hunched shape ... a
humped figure ... almost hopping", its face "indeterminate"; and the Order's rites only by their sound ("the haowlin' night arter night")
and their charm ("a funny kind o' thingumajig made aout o' lead ... drop it daown with the right kind o' prayers").

Its body was generated with Tripo AI from the sheet's prompt (the sheet has it and the task ids): tripo_body.py brings the rigged
download to build/dagon_priest/body.npz, and tripo.py reads it. The skeleton is fitted to the body (docs/DECISIONS.md 2026-12-06): `J`
is Tripo's joints read into the biped kit's frame, the skin is Tripo's weights; the jaw and the tiara are added by hand, and the robe's
skirts, which Tripo bound to the legs, are hung on the garment's columns as a robe is (drape.py), so it never parts between the legs.
The lead charm on its cord in the right paw is made by hand (dagon_priest_charm.py). Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import drape
import tripo

ID = 'dagon_priest'
PLAN = 'jointed'
HEIGHT, RADIUS = 2.07, 0.46  # data/bodies.ts: robed, scale 2.3; the tiara's peak at the top
TRIS = (5000, 2500, 1150)  # a jointed standard enemy's budget (docs/CREATURE_MODELS.md, Triangles)
EXTRA_TRIS = 120  # the lead charm and its cord (dagon_priest_charm.py)
PAGE = 256
OWN_MATTER = True  # its page's own colour measured into the meta (build.py), as the other Tripo bodies'
SKINS = ['base']  # (no eldritch variant in its row)
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 1.7, 'jaw': 1.5, 'tiara': 1.2, 'handL': 1.25, 'handR': 1.25}

J = {  # the kit's joints (the left side's and the middle's), read from Tripo's rig on the body (tripo.Body.frame), metres
    'hips': (0.0, 0.921, 0.042), 'spine': (0.0, 1.055, 0.069), 'chest': (0.0, 1.152, 0.069), 'neck': (0.0, 1.427, 0.053),
    'head': (0.0, 1.508, 0.133), 'crown': (0.0, 1.62, 0.12), 'clav': (0.065, 1.33, 0.02), 'shoulder': (0.194, 1.33, 0.004),
    'elbow': (0.42, 1.298, 0.02), 'wrist': (0.614, 1.339, 0.147), 'knuckle': (0.729, 1.341, 0.194),
    'f1': ((0.722, 1.345, 0.224), (0.811, 1.275, 0.254)), 'f2': ((0.736, 1.338, 0.163), (0.825, 1.291, 0.178)),
    'th': ((0.637, 1.328, 0.198), (0.708, 1.27, 0.29)), 'palm': (-0.066, -0.993, 0.097),
    'thigh': (0.105, 0.885, 0.044), 'knee': (0.105, 0.489, 0.02), 'ankle': (0.105, 0.117, -0.036), 'heel': -0.12,
    'ball': (0.105, 0.036, 0.109), 'toe': (0.105, 0.022, 0.257),
    # by hand (Tripo's rig has none): the hinge of the wide mouth behind its corner, the chin under the snout
    'jaw': (0.0, 1.47, 0.2), 'chin': (0.0, 1.43, 0.37),
}
TIARA = ((0.0, 1.625, 0.07), (0.0, 2.07, 0.057))  # the tall tiara, rigid on the head: its band and its peak

# the robe's skirts, measured on the body: each row a height and its half breadths across and along, from the hips to the hem
ROWS = [(0.9, 0.222, 0.194), (0.62, 0.25, 0.21), (0.36, 0.28, 0.225), (0.15, 0.33, 0.26), (0.03, 0.4, 0.34)]
ROBE_Z = 0.01
TOP, HEM = 0.95, -0.01  # where the skirts leave the hips, and the hem: on the ground
TAILS = drape.tails(ROWS, ROBE_Z, TOP, 0.03)
PUSHES = drape.pushes()
_LEGS = ('hips', 'thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR', 'toeL', 'toeR')


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _skirts(names, body, w):
    """The robe's skirts off the legs Tripo bound them to and onto the garment's columns (drape.made's rule: each point the two columns
    either side of it by its angle, the upper bones above the fold and the lower below it), eased in from the hips."""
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
    """The lower lip and the chin under the wide mouth go to the jaw; all above the head's crown is the tiara's."""
    p = body.P
    s = _smooth
    jaw = s(0.17, 0.22, p[:, 2]) * s(1.47, 1.452, p[:, 1]) * s(1.37, 1.39, p[:, 1]) * s(0.135, 0.105, np.abs(p[:, 0]))
    tiara = s(1.612, 1.632, p[:, 1])
    return [('head', 'jaw', jaw), ('neck', 'jaw', jaw), ('head', 'tiara', tiara)]


_BODY = []


def made():
    """The body as Tripo made it, at its height (read once)."""
    if not _BODY:
        _BODY.append(tripo.Body(ID, HEIGHT))
    return _BODY[0]


class Robed(tripo.Fitted):
    """Its skeleton, its skin the body's own (tripo.Fitted), the jaw's and the tiara's shares given by hand, the skirts on the columns."""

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


def _own(sk):
    biped.long_skirts(sk, TAILS)
    sk.bone('tiara', 'head', *TIARA)
    import dagon_priest_charm as charm
    sk.bone('charm', 'handR', *charm.BONE)


def skeleton():
    sk = biped.skeleton(J, extra=_own)
    sk.__class__ = Robed
    return sk


def body():
    """The mesh build.py collapses: the download's, its texture seams welded (tripo.py)."""
    return made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as its parts' capsules); but the legs, whose
    body went to the robe's skirts, are a man's legs within it (what keeps the cloth out, modelDrape.ts), and each forearm is the
    arm within its loose sleeve, ending short of the wrist so a blade at the wrist takes the paw (modelGore.ts)."""
    sk = skeleton()
    c = tripo.clay(sk, made(), skip=('charm', 'thighL', 'thighR', 'shinL', 'shinR'))
    for s, x in (('L', 1.0), ('R', -1.0)):
        hip, knee, ankle = (np.array([x * J[k][0], J[k][1], J[k][2]]) for k in ('thigh', 'knee', 'ankle'))
        c.cone('thigh' + s, hip, knee, 0.085, 0.07)
        c.cone('shin' + s, knee, ankle, 0.065, 0.05)
    for p in c.prims:
        if p.bone in ('foreL', 'foreR'):
            d = p.b - p.a
            p.b, p.ra, p.rb = p.a + d * (1.0 - 0.1 / np.linalg.norm(d)), 0.13, 0.13
    return c


def extras(sk, body_p, body_t):
    import dagon_priest_charm as charm
    return charm.made()


def spare(sk, points, owner):
    """What the collapse keeps more of: the face under the tiara, and the paws."""
    names = np.array(sk.names)[owner]
    face = np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.15) & (points[:, 1] < 1.62)
    return 0.2 * (face | np.isin(names, ['f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR']))


def mx(p):
    return (-p[0], p[1], p[2])


def _on(a, b, t):
    a, b = np.asarray(a, float), np.asarray(b, float)
    return a + (b - a) * t


_EYE = (0.075, 1.565, 0.29)  # the bulging eyes on the snout's top (painted filmed: dagon_priest_paint.py)
_PALM = tuple(_on(J['wrist'], J['knuckle'], 0.5) + np.array(J['palm']) * 0.03)
_CLAW = tuple(J['f1'][1])
_HEEL, _BALL = (J['ankle'][0], 0.0, J['heel']), (J['ball'][0], 0.0, J['ball'][2])
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYE), 'eyeR': ('head', mx(_EYE)),
    'muzzle': ('head', (0.0, 1.49, 0.4)),  # the snout's front
    'mouth': ('jaw', (0.0, 1.45, 0.37)),  # where the chant and the prayers leave
    'brow': ('head', (0.0, 1.58, 0.3)),
    'crown': ('tiara', TIARA[1]),
    'tiaraTip': ('tiara', (0.0, 2.03, 0.08)),  # the peak the bow drives in
    'belly': ('spine', (0.0, 1.0, 0.24)),
    'palmL': ('handL', _PALM), 'palmR': ('handR', mx(_PALM)),
    'clawL': ('f1L', _CLAW), 'clawR': ('f1R', mx(_CLAW)),
    'charm': ('charm', (-0.6695, 1.06, 0.19)),
    'heelL': ('footL', _HEEL), 'heelR': ('footR', mx(_HEEL)),
    'ballL': ('footL', _BALL), 'ballR': ('footR', mx(_BALL)),
    'footL': ('footL', (J['ankle'][0], 0.0, 0.04)), 'footR': ('footR', mx((J['ankle'][0], 0.0, 0.04))),
    'hemF': ('tailF2', (0.0, 0.03, ROBE_Z + 0.34)),
}

STRIKES = {  # what delivers each blow (check.py)
    'order_paw': ('clawR', 'palmR'),
    'order_hop': ('palmL', 'palmR', 'hemF', 'belly'),
    'order_sleeves': ('palmL', 'palmR', 'clawL', 'clawR'),
    'order_bow': ('tiaraTip', 'crown'),
}
LOOSES = {}  # (its rite marks the ground: no bolt leaves it)
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger', 'evade': 'run'}

PARTS = {
    'hips': ['hips'],
    'robe': list(drape.BONES),
    'chest': ['spine', 'chest', 'clavL', 'clavR'],
    'head': ['neck', 'head'],
    'jaw': ['jaw'],
    'tiara': ['tiara'],
    'charm': ['charm'],
    'armL': ['armL'], 'armR': ['armR'],
    'foreL': ['foreL'], 'foreR': ['foreR'],
    'handL': ['handL', 'thL', 'f1L', 'f2L'], 'handR': ['handR', 'thR', 'f1R', 'f2R'],
    'thighL': ['thighL'], 'thighR': ['thighR'],
    'shinL': ['shinL'], 'shinR': ['shinR'],
    'footL': ['footL', 'toeL'], 'footR': ['footR', 'toeR'],
}
CLOTH = ('robe', 'charm')  # what a limb may press up to CLOTH_DEPTH (selfhit.py): the robe's skirts, and the charm's cord against the sleeve

SEVER = {'head': 'kill', 'armL': 'kill', 'armR': 'kill', 'foreL': 'kill', 'foreR': 'kill', 'handL': 'kill', 'handR': 'kill'}  # (the robe keeps the legs)

CHAINS = [  # what never rests: the charm swinging on its cord
    {'bones': ['charm'], 'stiff': 26.0, 'damp': 3.5, 'weight': 0.6, 'sway': [1.4, 0.6]},
]
DRAPE = drape.record(ROWS, ROBE_Z, stiff=40.0, weight=1.0, sway=(1.0, 0.2))  # "some peculiar vestments", to the ground
FOLLOW = [(('chest', 'neck', 'head'), 3, 0.5)]  # the head and the tall tiara a little behind the trunk's turn

CARRY = {'hips': (0.0, -0.03, 0.0), 'hips_rot': (6.0, 0.0, 0.0), 'spine': (6.0, 0.0, 0.0), 'chest': (10.0, 0.0, 0.0), 'neck': (-8.0, 0.0, 0.0),
         'head': (-6.0, 0.0, 0.0)}  # "the hunched shape", "a humped figure": bowed at the back, the snout held up under the tiara

_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J, PUSHES, free=('charm',))
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


HANG = {'L': (0.2, -0.16, 0.34), 'R': (-0.2, -0.2, 0.32)}  # each wrist from its shoulder: the paws held out before it, the sleeves hanging


def base(sk, mod=None, hang=True):
    """The carried pose: hunched, the robed arms held out before it with the webbed paws a little apart and down (the wide sleeves
    hanging from the forearms as they hung when it was made), the charm hanging from the right paw; the feet together under the hem."""
    from keykit import Channels
    b = rig(sk).rest()
    b['elbowL'], b['elbowR'] = (0.9, -0.2, -0.3), (-0.9, -0.2, -0.3)
    b['wristL'], b['wristR'] = (-10.0, 0.0, 0.0), (-10.0, 0.0, 0.0)
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (22.0,), (40.0,), (8.0,), (20.0,)
    b['footL'], b['footR'] = np.array([0.1, J['ankle'][1], -0.036]), np.array([-0.1, J['ankle'][1], -0.036])
    b['kneeL'], b['kneeR'] = (0.1, 0.0, 1.0), (-0.1, 0.0, 1.0)
    b['footL_rot'], b['footR_rot'] = (0.0, -6.0, 0.0), (0.0, 6.0, 0.0)
    carried = Channels(b)
    for name, v in CARRY.items():
        carried.add(name, v)
    for s in 'LR':
        b['hand' + s] = rig(sk).shoulder(sk, carried, s) + HANG[s]
        if hang:
            b['hang' + s] = np.array(HANG[s])
    return b


def solve(sk, ch):
    import dagon_priest_charm as charm
    rot, pos, said = rig(sk).solve(sk, ch, CARRY)
    charm.free(sk, rot, pos, ch)  # (the charm let go by the call)
    return rot, pos, said


def poses(sk):
    import sys
    return biped.extremes(sys.modules[__name__], sk)


def clips(sk):
    import sys
    import dagon_priest_clips
    return dagon_priest_clips.clips(sk, sys.modules[__name__])
