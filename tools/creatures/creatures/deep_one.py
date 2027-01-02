"""
The Deep One ("The Shadow over Innsmouth"): its skeleton and what the game reads of its body. The sheet is docs/creature_models/deep_one.md,
its table docs/CREATURE_REVIEWS.md (decided 2026-12-07, Phase 9). The tale's one full sight of them: "their predominant colour was a
greyish-green, though they had white bellies. They were mostly shiny and slippery, but the ridges of their backs were scaly. Their forms
vaguely suggested the anthropoid, while their heads were the heads of fish, with prodigious bulging eyes that never closed. At the sides
of their necks were palpitating gills, and their long paws were webbed. They hopped irregularly, sometimes on two legs and sometimes on
four." Mother Hydra's and Father Dagon's kind at a man's size: their hide, their palette, their gills (mother_hydra.py is its template).

Its body was generated with Tripo AI from the sheet's prompt (the sheet has it and the task ids): tripo_body.py brings the rigged
download to build/deep_one/body.npz, and tripo.py reads it. The skeleton is fitted to the body (docs/DECISIONS.md 2026-12-06): `J` is
Tripo's joints read into the biped kit's frame (tripo.Body.frame), the skin Tripo's weights; the jaw, the gills' frills and the throat,
which Tripo's rig has not, are added by hand. Its left is +x, it faces +z; metres (a man's size: the kits' own measure).
"""

from __future__ import annotations

import numpy as np

import biped
import tripo

ID = 'deep_one'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.955, 0.506  # data/bodies.ts: hunched, scale 2.3
TRIS = (5000, 2500, 1150)  # a jointed standard enemy's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 256
OWN_MATTER = True  # its page's own colour measured into the meta (build.py), as the pair's
SKINS = ['base']
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 1.7, 'jaw': 1.5, 'handL': 1.2, 'handR': 1.2}

J = {  # its joints at rest, the left side's: Tripo's rig read on the body (tripo.Body.frame), metres
    'hips': (0.0, 1.095, -0.255), 'spine': (0.0, 1.188, -0.225), 'chest': (0.0, 1.287, -0.195), 'neck': (0.0, 1.669, -0.042),
    'head': (0.0, 1.73, 0.103), 'crown': (0.0, 1.955, 0.146), 'clav': (0.069, 1.577, -0.103), 'shoulder': (0.248, 1.569, -0.126),
    'elbow': (0.477, 1.294, -0.202), 'wrist': (0.629, 1.054, -0.016), 'knuckle': (0.727, 0.873, 0.126),
    'f1': ((0.71, 0.878, 0.149), (0.7, 0.6, 0.205)), 'f2': ((0.743, 0.867, 0.102), (0.785, 0.575, 0.118)),
    'th': ((0.62, 0.98, 0.072), (0.563, 0.779, 0.248)), 'palm': (-0.674, -0.64, -0.369),
    'thigh': (0.115, 1.065, -0.248), 'knee': (0.206, 0.634, -0.015), 'ankle': (0.199, 0.21, -0.328), 'heel': -0.388,
    'ball': (0.252, 0.046, -0.149), 'toe': (0.252, 0.027, 0.056),
    # by hand (Tripo's rig has none): the jaw's hinge under the great eyes, its chin under the wide mouth's lip
    'jaw': (0.0, 1.665, 0.13), 'chin': (0.0, 1.6, 0.37),
}

GILLS = {'L': ((0.2, 1.67, 0.02), (0.25, 1.63, -0.05)), 'R': ((-0.2, 1.67, 0.02), (-0.25, 1.63, -0.05))}  # each frill's root and trailing end
THROAT = ((0.0, 1.6, 0.14), (0.0, 1.565, 0.27))  # under the jaw, behind the chin


def _own(sk):
    """Its own bones: the gills' frills at the sides of the neck, and the throat under the jaw (kin to the neck it lies on)."""
    for s, (a, b) in GILLS.items():
        sk.bone('gill' + s, 'neck', a, b, kin=('head', 'chest'))
    sk.bone('throat', 'jaw', *THROAT, kin=('neck', 'head'))


def _ramp(lo, hi, v):
    return np.clip((v - lo) / (hi - lo), 0.0, 1.0)


def _shares(body):
    """What Tripo's rig gave the head and the neck and is the jaw's, the frills' and the throat's."""
    p = body.P
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    jaw = _ramp(0.12, 0.18, z) * _ramp(1.645, 1.628, y) * _ramp(1.55, 1.575, y) * _ramp(0.21, 0.17, np.abs(x))
    out = [('head', 'jaw', jaw), ('neck', 'jaw', jaw)]
    for s, sign in (('L', 1.0), ('R', -1.0)):
        root = np.array(GILLS[s][0])
        near = _ramp(0.11, 0.06, np.linalg.norm(p - root - [0.03 * sign, -0.02, -0.03], axis=1)) * _ramp(0.15, 0.19, x * sign)
        out += [('head', 'gill' + s, near), ('neck', 'gill' + s, near), ('chest', 'gill' + s, near)]
    a, b = np.array(THROAT[0]), np.array(THROAT[1])
    t = np.clip((p - a) @ (b - a) / ((b - a) @ (b - a)), 0.0, 1.0)
    throat = _ramp(0.08, 0.04, np.linalg.norm(p - (a + t[:, None] * (b - a)), axis=1)) * (1.0 - jaw)
    return out + [('neck', 'throat', throat), ('head', 'throat', throat * 0.7)]


_BODY = []


def made():
    """The body as Tripo made it, at its height (read once)."""
    if not _BODY:
        _BODY.append(tripo.Body(ID, HEIGHT))
    return _BODY[0]


class Swimmer(tripo.Fitted):
    """Its skeleton, its skin the body's own (tripo.Fitted), the jaw's, frills' and throat's shares given by hand."""

    @property
    def body(self):
        return made()

    def shares(self, body):
        return _shares(body)


def skeleton():
    sk = biped.skeleton(J, extra=_own)
    sk.__class__ = Swimmer
    return sk


def body():
    """The mesh build.py collapses: the download's, its texture seams welded (tripo.py)."""
    return made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as its parts' capsules); each forearm's ending
    3 cm short of the wrist, so that a blade at the wrist takes the paw, not the arm (modelGore.ts)."""
    c = tripo.clay(skeleton(), made())
    for p in c.prims:
        if p.bone in ('foreL', 'foreR'):
            d = p.b - p.a
            p.b = p.b - d * (0.03 / np.linalg.norm(d))
    return c


def spare(sk, points, owner):
    """What the collapse keeps more of: the face and its great eyes, the gills."""
    names = np.array(sk.names)[owner]
    return 0.2 * ((np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.1)) | np.isin(names, ['gillL', 'gillR']))


def mx(p):
    return (-p[0], p[1], p[2])


_EYE_L, _EYE_R = (0.172, 1.830, 0.292), (-0.156, 1.840, 0.294)  # "prodigious bulging eyes that never closed": the fronts of the generator's own balls
_PALM = np.array(J['wrist']) + (np.array(J['knuckle']) - np.array(J['wrist'])) * 0.6 + np.array(J['palm']) * 0.03
_TIP = np.array(J['f1'][1])  # the first fingers' tips: the web's edge
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYE_L), 'eyeR': ('head', _EYE_R),
    'muzzle': ('head', (0.0, 1.66, 0.4)), 'mouth': ('jaw', (0.0, 1.625, 0.33)), 'brow': ('head', (0.0, 1.8, 0.33)),
    'gillL': ('gillL', (0.23, 1.65, -0.02)), 'gillR': ('gillR', (-0.23, 1.65, -0.02)),
    'palmL': ('handL', tuple(_PALM)), 'palmR': ('handR', mx(_PALM)),
    'clawL': ('f1L', tuple(_TIP)), 'clawR': ('f1R', mx(_TIP)),
    'heelL': ('footL', (J['ankle'][0], 0.0, J['heel'])), 'heelR': ('footR', mx((J['ankle'][0], 0.0, J['heel']))),
    'ballL': ('footL', (J['ball'][0], 0.0, J['ball'][2])), 'ballR': ('footR', mx((J['ball'][0], 0.0, J['ball'][2]))),
    'footL': ('footL', (J['ball'][0], 0.0, -0.05)), 'footR': ('footR', mx((J['ball'][0], 0.0, -0.05))),
    'belly': ('spine', (0.0, 1.15, 0.02)),
}

STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'deep_rake': ('clawR', 'palmR'), 'deep_drag': ('palmL', 'palmR'), 'deep_flail': ('clawL', 'clawR', 'palmL', 'palmR'),
    'deep_flail_2': ('palmL', 'palmR', 'footL', 'footR', 'belly'), 'deep_hop': ('palmL', 'palmR', 'clawL', 'clawR', 'belly'),
}
LOOSES = {'deep_gout': 'mouth'}  # the gout of sea-water leaves its mouth
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'hips': ['hips'],
    'chest': ['spine', 'chest', 'clavL', 'clavR'],
    'head': ['neck', 'head', 'gillL', 'gillR'],
    'jaw': ['jaw', 'throat'],
    'armL': ['armL'], 'armR': ['armR'],
    'foreL': ['foreL'], 'foreR': ['foreR'],
    'handL': ['handL', 'thL', 'f1L', 'f2L'], 'handR': ['handR', 'thR', 'f1R', 'f2R'],
    'thighL': ['thighL'], 'thighR': ['thighR'],
    'shinL': ['shinL'], 'shinR': ['shinR'],
    'footL': ['footL', 'toeL'], 'footR': ['footR', 'toeR'],
}
SEVER = {'head': 'kill', 'armL': 'kill', 'armR': 'kill', 'foreL': 'kill', 'foreR': 'kill', 'handL': 'kill', 'handR': 'kill',
         'thighL': 'kill', 'thighR': 'kill', 'shinL': 'kill', 'shinR': 'kill'}

CHAINS = [  # what never rests: "palpitating gills", and the throat
    {'bones': ['gillL'], 'stiff': 40.0, 'damp': 4.0, 'weight': 0.4, 'sway': [2.0, 1.0]},
    {'bones': ['gillR'], 'stiff': 40.0, 'damp': 4.0, 'weight': 0.4, 'sway': [2.0, 1.13]},
    {'bones': ['throat'], 'stiff': 44.0, 'damp': 5.0, 'weight': 0.4, 'sway': [1.5, 0.47]},
]
FOLLOW = [(('chest', 'neck', 'head'), 3, 0.5)]
FOLLOW_SKIP = ('deep_gout',)  # (its mouth is where the game looses the water, on that frame: check.py)

CARRY = {'hips': (0.0, -0.06, 0.02), 'hips_rot': (6.0, 0.0, 0.0)}  # crouched, the trunk a little forward over the bent knees
HANG = {'L': (0.18, -0.6, 0.18), 'R': (-0.18, -0.6, 0.18)}  # each wrist from its shoulder: the long arms hanging before the thighs, the paws at the knee
_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J, free=('gillL', 'gillR', 'throat'))
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


def base(sk, mod=None, hang=True):
    """The carried pose: crouched on two legs, the knees bent and out, the head low between the shoulders, the long webbed paws hanging
    before the knees."""
    b = rig(sk).rest()
    b['elbowL'], b['elbowR'] = (0.9, 0.0, -0.5), (-0.9, 0.0, -0.5)
    b['wristL'], b['wristR'] = (4.0, 0.0, 0.0), (4.0, 0.0, 0.0)
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (14.0,), (18.0,), (6.0,), (6.0,)
    b['footL'], b['footR'] = np.array([0.2, J['ankle'][1], -0.33]), np.array([-0.2, J['ankle'][1], -0.33])
    b['kneeL'], b['kneeR'] = (0.5, 0.0, 1.0), (-0.5, 0.0, 1.0)
    b['footL_rot'], b['footR_rot'] = (0.0, -8.0, 0.0), (0.0, 8.0, 0.0)
    from keykit import Channels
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
    import deep_one_clips
    return deep_one_clips.clips(sk, sys.modules[__name__])
