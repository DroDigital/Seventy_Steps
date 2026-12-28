"""
Dr Muñoz ("Cool Air"): his skeleton and what the game reads of his body. The sheet is docs/creature_models/dr_munoz.md, his table
docs/CREATURE_REVIEWS.md (decided 2026-12-02). The tale's man: "short but exquisitely proportioned, and clad in somewhat formal dress of
perfect cut and fit", a "short iron-grey full beard", "an old-fashioned pince-nez", the "lividly inclined complexion"; the painted
frames' grey three-piece suit and wild grey hair. Nothing else is on him: the tale gives him no device and no instrument (2026-12-04).

Remade 2026-12-09: his body was generated with Tripo AI from the sheet's words (the sheet, "Remade with Tripo", has the prompt and the
task ids), rigged there as a biped and read by tripo.py; `J` is the kit's frame read where Tripo's rig put its joints, the jaw by hand,
and the coat's skirts (Tripo bound them to the thighs) hung as cloth on the drape's columns, as Simon Orne's coat (`_skirts`). His clips are the
clay body's (dr_munoz_clips.py and the rest). A plantigrade biped (biped.py) carried upright; his left is +x, he faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import drape
import tripo
from dr_munoz_decay import MORPHS, SHADES  # noqa: F401  (his flesh giving way as the pump fails: his change of phase)

ID = 'dr_munoz'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.8, 0.36  # data/bodies.ts: humanoid, scale 2
GROWN = 1.74  # the top of his wild hair, standing as made: the clay body's (1.69 m to the crown, its hair above), so its clips still fit
TRIS = (14000, 6800, 3000)  # a horror's budget, its headroom used (docs/CREATURE_MODELS.md, Triangles: about 14,000, 2026-12-05)
PAGE = 1024  # a horror's page (docs/CREATURE_MODELS.md, Textures: 1024 px from 2026-12-05)
SKINS = ['base']
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 1.6, 'jaw': 1.5, 'handL': 1.3, 'handR': 1.3, 'f1L': 1.2, 'f1R': 1.2, 'f2L': 1.2, 'f2R': 1.2, 'thL': 1.2, 'thR': 1.2}

J = {  # the kit's joints (the left side's and the middle's), read from Tripo's rig on the body (tripo.Body.frame), metres
    'hips': (0.0, 0.875, 0.04), 'spine': (0.0, 0.941, 0.037), 'chest': (0.0, 1.037, 0.037), 'neck': (0.0, 1.397, -0.003),
    'head': (0.0, 1.485, 0.024), 'crown': (0.0, 1.74, 0.018), 'clav': (0.048, 1.315, -0.051), 'shoulder': (0.17, 1.302, -0.071),
    'elbow': (0.36, 1.091, -0.085), 'wrist': (0.529, 0.904, -0.022), 'knuckle': (0.591, 0.819, -0.005),
    'f1': ((0.602, 0.825, 0.017), (0.607, 0.739, 0.061)), 'f2': ((0.581, 0.812, -0.027), (0.576, 0.755, -0.012)),
    'th': ((0.531, 0.881, 0.016), (0.537, 0.81, 0.092)), 'palm': (-0.767, -0.459, 0.448),
    'thigh': (0.088, 0.799, -0.01), 'knee': (0.109, 0.452, -0.01), 'ankle': (0.122, 0.099, -0.031), 'heel': -0.102,
    'ball': (0.15, 0.031, 0.078), 'toe': (0.15, 0.018, 0.161),
    # by hand (Tripo's rig has no jaw): the hinge before the ears, the chin at the foot of the beard
    'jaw': (0.0, 1.49, 0.04), 'chin': (0.0, 1.405, 0.12),
}

# the coat's skirts, measured on the body (Tripo cut them away in front): each row a height and its half breadths across and along, from
# the waist to the hem (0.5 m, above the knee); hung on the drape's eight columns folding halfway (biped.long_skirts), as Orne's coat
ROWS = [(0.86, 0.19, 0.145), (0.7, 0.195, 0.14), (0.6, 0.203, 0.14), (0.5, 0.21, 0.145)]
ROBE_Z = -0.02  # the middle of the skirts, from before to behind
TOP, DOWN, HEM = 0.84, 0.77, 0.49  # the columns take the coat from nothing at TOP to all of it at DOWN, and below the hem
TAILS = drape.tails(ROWS, ROBE_Z, 0.86, 0.52)
PUSHES = drape.pushes()
OFF = 0.014  # the coat is what stands this far beyond the trousers, the innermost shell about each leg in its sector


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _coat(p):
    """How much each point is the coat's skirts: about the nearer leg's axis, in sectors of 15 degrees and bands of 2 cm, what lies OFF
    beyond the innermost point of its sector and band (the trousers), between the hem and TOP, eased in from TOP to DOWN."""
    t = (J['thigh'][1] - p[:, 1]) / (J['thigh'][1] - J['knee'][1])
    ax = np.array(J['thigh'])[None] + (np.array(J['knee']) - np.array(J['thigh']))[None] * t[:, None]
    side = np.where(p[:, 0] >= 0, 1.0, -1.0)
    dx, dz = p[:, 0] - ax[:, 0] * side, p[:, 2] - ax[:, 2]
    r = np.hypot(dx, dz)
    band = (p[:, 1] > HEM) & (p[:, 1] < TOP + 0.02) & (np.abs(p[:, 0]) < 0.3)  # (not the hands, which hang at its height)
    key = (np.floor(p[:, 1] / 0.02).astype(int) * 1000 + (np.degrees(np.arctan2(dx * side, dz)) // 15).astype(int) * 2 + (side > 0)).astype(np.int64)
    inner = np.full(len(p), np.inf)
    ks, inv = np.unique(key[band], return_inverse=True)
    least = np.full(len(ks), np.inf)
    np.minimum.at(least, inv, r[band])
    inner[band] = least[inv]
    return band * _smooth(OFF * 0.5, OFF * 1.5, r - inner) * _smooth(TOP, DOWN, p[:, 1])


def _skirts(names, p, w):
    """The coat's skirts off the thighs Tripo bound them to and onto the garment's columns (drape.made's rule, as Orne's coat): each
    point on the two columns either side of it by its angle about the middle, the upper bone above the fold and the lower below."""
    coat = _coat(p) * np.clip(w[:, [names.index(n) for n in ('hips', 'thighL', 'thighR')]].sum(1), 0.0, 1.0)
    a = np.degrees(np.arctan2(p[:, 0], p[:, 2] - ROBE_Z)) % 360.0
    fold = TAILS[0][1][1] + (TAILS[0][2][1] - TAILS[0][1][1]) * biped.FOLD
    low = _smooth(fold + 0.04, fold - 0.04, p[:, 1])
    j, k = (a // 45.0).astype(int) % 8, (a % 45.0) / 45.0
    out = w * (1.0 - coat)[:, None]
    for col, by in ((j, 1.0 - k), ((j + 1) % 8, k)):
        for tail, part in (('', 1.0 - low), ('2', low)):
            idx = np.array([names.index(f'tail{drape.NAMES[c]}{tail}') for c in range(8)])[col]
            np.add.at(out, (np.arange(len(p)), idx), coat * by * part)
    return out / out.sum(1, keepdims=True)


def _shares(body):
    """The lower lip and the beard on the chin (y 1.452 down to 1.39, before the throat) go to the jaw, eased at their edges."""
    p = body.P
    s = _smooth
    jaw = s(0.07, 0.095, p[:, 2]) * s(1.455, 1.445, p[:, 1]) * s(1.38, 1.395, p[:, 1]) * s(0.065, 0.05, np.abs(p[:, 0]))
    return [('head', 'jaw', jaw), ('neck', 'jaw', jaw)]


_BODY = []


def made():
    """The body as Tripo made it, grown to the top of his hair (read once)."""
    if not _BODY:
        _BODY.append(tripo.Body(ID, GROWN))
    return _BODY[0]


class Munoz(tripo.Fitted):
    """His skeleton, its skin the body's own (tripo.Fitted), the jaw's share given by hand and the coat's skirts to its columns."""

    @property
    def body(self):
        return made()

    def shares(self, body):
        return _shares(body)

    def dense(self):
        if getattr(self, '_w', None) is None:
            super().dense()
            self._w = _skirts(self.names, self.body.P, self._w)
        return self._w


def skeleton():
    sk = biped.skeleton(J, extra=lambda sk: biped.long_skirts(sk, TAILS))
    sk.__class__ = Munoz
    return sk


def body():
    """The mesh build.py collapses: the download's, its texture seams welded (tripo.py)."""
    return made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as its parts' capsules); the coat's skirts have none
    (they are never struck apart), and the forearms stop short of the wrists, which are the hands'."""
    c = tripo.clay(skeleton(), made(), skip=drape.BONES)
    for p in c.prims:
        if p.bone in ('foreL', 'foreR'):
            p.b = p.b - (p.b - p.a) / np.linalg.norm(p.b - p.a) * 0.025
    return c


def spare(sk, points, owner):
    """What the collapse keeps more of (mesh_ops.decimate): the face behind the pince-nez and the beard, and the thin fingers."""
    names = np.array(sk.names)[owner]
    face = np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.07) & (points[:, 1] > 1.39) & (points[:, 1] < 1.6) & (np.abs(points[:, 0]) < 0.08)
    return 0.2 * (face | np.isin(names, ['f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR']))


def mx(p):
    return (-p[0], p[1], p[2])


_EYES = (0.0355, 1.514, 0.121), (-0.047, 1.514, 0.121)  # the middle of the two dark glasses the generator made, his head a little turned
_PALMPT = tuple((np.array(J['wrist']) + np.array(J['knuckle'])) / 2 + np.array(J['palm']) * 0.02)  # the palm's middle (left)
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYES[0]),
    'eyeR': ('head', _EYES[1]),
    'muzzle': ('head', (0.0, 1.49, 0.158)),  # the face's foremost point, the nose (the name the game's halo and turn read)
    'mouth': ('jaw', (0.0, 1.445, 0.14)),
    'brow': ('head', (0.0, 1.575, 0.13)),
    'palmL': ('handL', _PALMPT),
    'palmR': ('handR', mx(_PALMPT)),
    'heelL': ('footL', (J['ankle'][0], 0.0, J['heel'])),
    'heelR': ('footR', mx((J['ankle'][0], 0.0, J['heel']))),
    'ballL': ('footL', (J['ball'][0], 0.0, J['ball'][2])),
    'ballR': ('footR', mx((J['ball'][0], 0.0, J['ball'][2]))),
    'footL': ('footL', (J['ankle'][0], 0.0, 0.02)),
    'footR': ('footR', mx((J['ankle'][0], 0.0, 0.02))),
}

KIND = 'horror'  # (check.py's budget: a horror's, 8,000 to 20,000 triangles)
STRIKES = {'munoz_touch': ('palmR',), 'munoz_chest': ('palmL',), 'munoz_clasp': ('palmL',)}  # what delivers each blow: his hands (check.py)
LOOSES = {}  # he throws nothing
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger', 'evade': 'run'}  # (a step aside plays the gaits, modelPlayer.ts)

PARTS = {
    'hips': ['hips'],
    'coat': list(drape.BONES),
    'chest': ['spine', 'chest', 'clavL', 'clavR'],
    'head': ['neck', 'head'],
    'jaw': ['jaw'],
    'armL': ['armL'], 'armR': ['armR'],
    'foreL': ['foreL'], 'foreR': ['foreR'],
    'handL': ['handL', 'thL', 'f1L', 'f2L'], 'handR': ['handR', 'thR', 'f1R', 'f2R'],
    'thighL': ['thighL'], 'thighR': ['thighR'],
    'shinL': ['shinL'], 'shinR': ['shinR'],
    'footL': ['footL', 'toeL'], 'footR': ['footR', 'toeR'],
}

SEVER = {}  # (a horror with no `gore` in its death, data/bossDeathsWaking.ts: no blade parts him)

CLOTH = ('coat',)  # what a limb may press up to CLOTH_DEPTH (selfhit.py): the coat's skirts
CHAINS = []  # (what never rests is the coat, hung as cloth: DRAPE)
DRAPE = drape.record(ROWS, ROBE_Z, stiff=70.0, weight=0.9, sway=(0.7, 0.2))  # a short coat of good worsted, to above the knee: stiffer
# than Orne's long one (at 48 the back swung into a shin as his knees gave in his death)
FOLLOW = [  # follow-through (motion.py): the neck a little behind the chest's turn, the head behind the neck
    (('chest', 'neck', 'head'), 3, 0.5),
]

CARRIED = (  # how each phase carries him (degrees; the hips in metres)
    # his first: upright and composed, the chest a little out, the chin drawn in
    {'hips': (0.0, -0.01, 0.0), 'hips_rot': (1.0, 0.0, 0.0), 'spine': (-1.0, 0.0, 0.0), 'chest': (-2.0, 0.0, 0.0), 'neck': (4.0, 0.0, 0.0),
     'head': (-2.0, 0.0, 0.0), 'jaw': (0.0, 0.0, 0.0), 'clavL': (0.0, 0.0, 0.0), 'clavR': (0.0, 0.0, 0.0)},
    # his second (2026-12-21): the pump failed, a dead man held up by will: the knees given a little, the trunk bowed and leaning to his
    # right over the shoulder that has dropped, the head hung forward and tipped, the jaw let fall a little
    {'hips': (0.0, -0.03, -0.008), 'hips_rot': (3.0, 0.0, -1.5), 'spine': (4.0, -2.0, 1.5), 'chest': (7.0, -3.0, 3.0), 'neck': (7.0, 0.0, 0.0),
     'head': (3.0, 5.0, -4.0), 'jaw': (3.0, 0.0, 0.0), 'clavL': (0.0, 0.0, 1.5), 'clavR': (0.0, 0.0, 4.0)},
)
STAGES = {'phase': (0, 1), 'death': (1, 1), 'munoz_thaw': (1, 1)}  # his change, begun in his first and ended in his second; and what
# only his second plays (data/entities/named.ts: the thaw comes at half; he goes in it): src/data/modelStages.ts. What both phases play
# is made twice (`<clip>@1`).
STAGE = [0]  # the phase whose carriage `base` and `solve` read: 1 while his second phase's clips are made (dr_munoz_clips.staged)
DECAY = tuple(MORPHS)  # his flesh's morphs: none of it in his first phase, all of it in his second


class Carriage(dict):
    """His carriage (the kit's `CARRY`: laid on every pose as it is solved) as the phase in hand has it (`STAGE`)."""

    def items(self):
        return CARRIED[int(STAGE[0])].items()


CARRY = Carriage(CARRIED[0])

_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J, PUSHES)
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


HUNG = ({'L': (0.125, -0.5, 0.05), 'R': (-0.125, -0.5, 0.05)},  # each wrist from its shoulder: the arms hang straight, clear of the coat;
        {'L': (0.13, -0.505, 0.065), 'R': (-0.135, -0.51, 0.06)})  # in his second hung heavy and straight, the bowed trunk carrying them before him
HANDS = ((22.0, 24.0, 10.0), (30.0, 28.0, 14.0))  # each phase's fingers (the left's, the right's) and thumbs: loosely curled; then stiffening


class Hang(dict):
    """Where each wrist hangs from its shoulder (the kit's `HANG`), as the phase in hand has it (`STAGE`)."""

    def __getitem__(self, s):
        return HUNG[int(STAGE[0])][s]


HANG = Hang(HUNG[0])


def base(sk, mod=None, hang=True, stage=None):
    """The carried pose of a phase (`stage`, else the one being made: `STAGE`): upright, the heels near together and the toes turned
    out, the arms at his sides, the fingers loosely curled; in his second bowed and heavy, his flesh given way (`DECAY`)."""
    from keykit import Channels
    k = int(STAGE[0]) if stage is None else int(stage)
    was, STAGE[0] = STAGE[0], k
    try:
        b = rig(sk).rest()
        curl_l, curl_r, thumb = HANDS[k]
        b['elbowL'], b['elbowR'] = (0.8, 0.0, -0.6), (-0.8, 0.0, -0.6)
        b['wristL'], b['wristR'] = (0.0, 0.0, 0.0), (0.0, 0.0, 0.0)
        b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (curl_l,), (curl_r,), (thumb,), (thumb,)
        b['footL'], b['footR'] = np.array([0.11, J['ankle'][1], -0.02]), np.array([-0.11, J['ankle'][1], -0.035])
        b['kneeL'], b['kneeR'] = (0.15, 0.0, 1.0), (-0.15, 0.0, 1.0)
        b['footL_rot'], b['footR_rot'] = (0.0, -8.0, 0.0), (0.0, 9.0, 0.0)
        for name in DECAY:
            b['morph_' + name] = np.array([float(k)])
        b['stage'] = np.array([float(k)])  # (read on each frame as it is solved: `staging`)
        carried = Channels(b)
        for name, v in CARRY.items():
            carried.add(name, v)
        for s in 'LR':
            b['hand' + s] = rig(sk).shoulder(sk, carried, s) + HUNG[k][s]
            if hang:
                b['hang' + s] = np.array(HUNG[k][s])
    finally:
        STAGE[0] = was
    return b


def staging(f, ch):
    """A clip's first layer (dr_munoz_clips.staged): the phase its frame is in, for whatever reads his carriage after it (his change of
    phase keeps nought throughout and keys the second carriage's difference on each bone, each on its own beat)."""
    STAGE[0] = int(round(float(ch.v('stage', (STAGE[0],))[0])))


def solve(sk, ch):
    """The body by its rig."""
    return rig(sk).solve(sk, ch, CARRY)


def poses(sk):
    import sys
    return biped.extremes(sys.modules[__name__], sk)


def clips(sk):
    import sys
    import dr_munoz_clips
    return dr_munoz_clips.clips(sk, sys.modules[__name__])
