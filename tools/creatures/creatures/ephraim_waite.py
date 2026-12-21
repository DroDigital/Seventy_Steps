"""
Ephraim Waite ("The Thing on the Door-step"), fought in his daughter Asenath's body: her skeleton and what the game reads of it. The sheet
is docs/creature_models/ephraim_waite.md, the table docs/CREATURE_REVIEWS.md §13 (decided 2026-12-07, Phase 9). The tale's woman: "She
was dark, smallish, and very good-looking except for over-protuberant eyes"; "the premature crow's-feet which come from the exercise of
an intense will"; "She had aged tremendously since her marriage"; and what looks out of her: "old Ephraim's soul glaring out of that
she-devil's eyes", "the same blazing vision ... and the same firm mouth!". At the end "one of Edward's overcoats—its bottom almost
touching the ground, and its sleeves rolled back yet still covering the hands".

Her body was generated with Tripo AI from those words on the author's account (2026-12-07; the sheet has the prompt and the task ids)
and rigged there as a biped: tripo_body.py brings it to build/ephraim_waite/body.npz, and tripo.py reads it. The skeleton is fitted to
the body (the author's rule, docs/DECISIONS.md 2026-12-06): `J` is the biped kit's frame read where Tripo's rig put its joints
(tripo.Body.frame), the jaw added by hand. The long coat closes round her to the ankles as a robe does (drape.py): its skirts, Tripo's
own cloth, are taken off the thighs and shins Tripo bound them to and hung on the garment's eight columns, so the legs stride inside it
and the game's cloth hangs it (DRAPE). Her left is +x, she faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import drape
import tripo
from ephraim_waite_face import MORPHS  # noqa: F401  (old Ephraim's face, let in as he takes her: his change of phase)

ID = 'ephraim_waite'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.8, 0.36  # data/bodies.ts: humanoid, scale 2 (her body of 1.6 m stands in it as Keziah Mason's in hers)
GROWN = 1.6  # "smallish": the body's crown, standing as made (the download is grown to it)
TRIS = (14000, 6800, 3000)  # a horror's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 1024  # a horror's page (docs/CREATURE_MODELS.md, Textures)
OWN_MATTER = True  # its page's own colour measured into the meta (build.py), as the other Tripo bodies'
SKINS = ['base', 'eldritch']  # her eldritch skin is the same body as it truly is: "Asenath's rotting carcass" (ephraim_waite_paint.py)
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 1.4, 'jaw': 1.3, 'handL': 1.2, 'handR': 1.2, 'f1L': 1.1, 'f1R': 1.1, 'f2L': 1.1, 'f2R': 1.1, 'thL': 1.1, 'thR': 1.1}

J = {  # the kit's joints (the left side's and the middle's), read from Tripo's rig on the body (tripo.Body.frame), metres
    'hips': (0.0, 0.84, 0.008), 'spine': (0.0, 0.916, 0.022), 'chest': (0.0, 1.034, 0.028), 'neck': (0.0, 1.322, 0.009),
    'head': (0.0, 1.403, 0.034), 'crown': (0.0, 1.6, 0.046), 'clav': (0.047, 1.278, -0.003), 'shoulder': (0.147, 1.25, -0.009),
    'elbow': (0.316, 1.034, -0.003), 'wrist': (0.469, 0.892, 0.081), 'knuckle': (0.552, 0.848, 0.108),
    'f1': ((0.556, 0.856, 0.126), (0.593, 0.791, 0.15)), 'f2': ((0.548, 0.841, 0.09), (0.579, 0.78, 0.107)),
    'th': ((0.486, 0.873, 0.114), (0.52, 0.816, 0.181)), 'palm': (-0.532, -0.77, 0.353),
    'thigh': (0.081, 0.797, 0.003), 'knee': (0.069, 0.453, -0.009), 'ankle': (0.059, 0.078, -0.028), 'heel': -0.076,
    'ball': (0.059, 0.016, 0.091), 'toe': (0.059, 0.009, 0.136),
    # by hand (Tripo's rig has no jaw): the hinge before the ears, the chin under "the same firm mouth"
    'jaw': (0.0, 1.43, 0.05), 'chin': (0.0, 1.352, 0.122),
}

# the coat's skirts, measured on the body: each row a height and its half breadths across and along, from the hips to the hem (0.21)
ROWS = [(0.84, 0.225, 0.155), (0.62, 0.265, 0.172), (0.40, 0.293, 0.185), (0.22, 0.31, 0.195)]
ROBE_Z = 0.0  # the middle of the skirts, from before to behind
TOP, HEM = 0.86, 0.19  # where the skirts leave the hips, and below the hem
TAILS = drape.tails(ROWS, ROBE_Z, TOP, 0.18)
PUSHES = drape.pushes()
_LEGS = ('hips', 'thighL', 'thighR', 'shinL', 'shinR')


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _skirts(names, body, w):
    """The coat's skirts off the legs Tripo bound them to and onto the garment's columns (drape.made's rule: each point the two columns
    either side of it by its angle, the upper bones above the fold and the lower below it, eased across), eased in from the hips."""
    p = body.P
    a = np.degrees(np.arctan2(p[:, 0], p[:, 2] - ROBE_Z)) % 360.0
    r = np.hypot(p[:, 0], p[:, 2] - ROBE_Z)
    ys = np.clip(p[:, 1], ROWS[-1][0], ROWS[0][0])
    ax = np.interp(ys, [q[0] for q in ROWS][::-1], [q[1] for q in ROWS][::-1])
    az = np.interp(ys, [q[0] for q in ROWS][::-1], [q[2] for q in ROWS][::-1])
    t = np.radians(a)
    rr = np.hypot(ax * np.sin(t), az * np.cos(t))
    legs = w[:, [names.index(n) for n in _LEGS]].sum(1)
    cloth = (r > 0.5 * rr) & (r < 1.4 * rr) & (p[:, 1] > HEM) & (p[:, 1] < TOP) & (legs > 0.6)
    share = cloth * _smooth(TOP, TOP - 0.07, p[:, 1]) * _smooth(HEM, HEM + 0.02, p[:, 1])
    fold = TAILS[0][1][1] + (TAILS[0][2][1] - TAILS[0][1][1]) * biped.FOLD
    low = _smooth(fold + 0.04, fold - 0.04, p[:, 1])
    j, k = (a // 45.0).astype(int) % 8, (a % 45.0) / 45.0
    out = w * (1.0 - share)[:, None]
    for col, by in ((j, 1.0 - k), ((j + 1) % 8, k)):
        for tail, part in (('', 1.0 - low), ('2', low)):
            idx = np.array([names.index(f'tail{drape.NAMES[c]}{tail}') for c in range(8)])[col]
            np.add.at(out, (np.arange(len(p)), idx), share * by * part)
    return out / out.sum(1, keepdims=True)


def _jaw_share(body):
    """The lower lip and the chin under the mouth (y 1.387 down to 1.34, before the throat) go to the jaw, eased at their edges."""
    p = body.P
    s = _smooth
    share = s(0.06, 0.09, p[:, 2]) * s(1.392, 1.382, p[:, 1]) * s(1.325, 1.342, p[:, 1]) * s(0.06, 0.042, np.abs(p[:, 0]))
    return [('head', 'jaw', share), ('neck', 'jaw', share)]


_BODY = []


def made():
    """The body as Tripo made it, grown to her crown (built once)."""
    if not _BODY:
        _BODY.append(tripo.Body(ID, GROWN))
    return _BODY[0]


class Possessed(tripo.Fitted):
    """Her skeleton, its skin the body's own (tripo.Fitted), the jaw's share given by hand and the coat's skirts hung on its columns."""

    @property
    def body(self):
        return made()

    def shares(self, body):
        return _jaw_share(body)

    def dense(self):
        if getattr(self, '_w', None) is None:
            super().dense()
            self._w = _skirts(self.names, self.body, self._w)
        return self._w


def skeleton():
    sk = biped.skeleton(J, extra=lambda sk: biped.long_skirts(sk, TAILS))
    sk.__class__ = Possessed
    return sk


def body():
    """The mesh build.py collapses: the download's, its texture seams welded (tripo.py)."""
    return made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as her parts' capsules); but the legs, whose
    capsules took in the coat's skirts, are a woman's legs within it (what keeps the cloth out, modelDrape.ts)."""
    sk = skeleton()
    c = tripo.clay(sk, made(), skip=('thighL', 'thighR', 'shinL', 'shinR'))
    for s in ('L', 'R'):
        hip, knee, ankle = (np.array(sk.head[sk.index(b + s)], float) for b in ('thigh', 'shin', 'foot'))
        c.cone('thigh' + s, hip, knee, 0.08, 0.06)
        c.cone('shin' + s, knee, ankle, 0.055, 0.045)
    return c


def spare(sk, points, owner):
    """What the collapse keeps more of: the face (the eyes, the crow's-feet, the mouth), and the fingers."""
    names = np.array(sk.names)[owner]
    face = np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.07) & (points[:, 1] > 1.33) & (points[:, 1] < 1.53)
    return 0.2 * (face | np.isin(names, ['f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR']))


def mx(p):
    return (-p[0], p[1], p[2])


def _on(a, b, t):
    a, b = np.asarray(a, float), np.asarray(b, float)
    return a + (b - a) * t


_EYE = (0.033, 1.465, 0.134)  # the pupils (her left's dark as Tripo painted it; her right's painted to match: ephraim_waite_paint.py)
_PALM = tuple(_on(J['wrist'], J['knuckle'], 0.5) + np.array(J['palm']) * 0.02)
_KNUCKLE = tuple(np.array(J['knuckle']) - np.array(J['palm']) * 0.012 + (np.array(J['knuckle']) - np.array(J['wrist'])) * 0.15)  # the fist's face
_NAILS = tuple(J['f1'][1])  # the long fingers' tips
_HEEL, _BALL = (J['ankle'][0], 0.0, J['heel']), (J['ball'][0], 0.0, J['ball'][2])
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYE), 'eyeR': ('head', mx(_EYE)),
    'muzzle': ('head', (0.0, 1.425, 0.163)),  # the nose's tip
    'mouth': ('jaw', (0.0, 1.389, 0.142)),
    'brow': ('head', (0.0, 1.5, 0.14)),
    'crown': ('head', J['crown']),
    'chest': ('chest', (0.0, 1.12, 0.13)),
    'palmL': ('handL', _PALM), 'palmR': ('handR', mx(_PALM)),
    'knuckleL': ('handL', _KNUCKLE), 'knuckleR': ('handR', mx(_KNUCKLE)),
    'nailsL': ('f1L', _NAILS), 'nailsR': ('f1R', mx(_NAILS)),
    'heelL': ('footL', _HEEL), 'heelR': ('footR', mx(_HEEL)),
    'ballL': ('footL', _BALL), 'ballR': ('footR', mx(_BALL)),
    'footL': ('footL', (J['ankle'][0], 0.0, 0.03)), 'footR': ('footR', mx((J['ankle'][0], 0.0, 0.03))),
}

KIND = 'horror'
STRIKES = {  # what delivers each blow (check.py): the right hand on the shoulder; three blows of the knuckles, two rakes of the nails
    'ephraim_hold': ('palmR', 'knuckleR'),
    'ephraim_knock': ('knuckleR',), 'ephraim_knock_2': ('knuckleL',), 'ephraim_knock_3': ('knuckleR',),
    'ephraim_knock_4': ('nailsL', 'palmL'), 'ephraim_knock_5': ('nailsR', 'palmR'),
    'ephraim_drawn_out': ('chest', 'palmL', 'palmR'),  # (the shudder's burst is all round her)
}
LOOSES = {}  # the storm's marks are the simulation's (data/bossMovesFirst.ts `thunderfall`), called down by her raised hand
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
CLOTH = ('coat',)  # what a limb may press up to CLOTH_DEPTH (selfhit.py): the coat's skirts, pushed by the striding legs

SEVER = {}  # (her fall is the tale's "liquescent horror": no blade parts her)

CHAINS = []  # (what never rests is the coat, hung as cloth: DRAPE)
DRAPE = drape.record(ROWS, ROBE_Z, stiff=40.0, weight=1.0, sway=(1.0, 0.2))  # a heavy man's overcoat, "its bottom almost touching the ground"
FOLLOW = [  # follow-through (motion.py): the neck a little behind the chest's turn, the head behind the neck
    (('chest', 'neck', 'head'), 3, 0.5),
]

CARRIED = (  # how each phase carries her trunk over the body as made (degrees; the hips in metres)
    # his first: Asenath's own carriage, upright, the chin a little raised: "an intense will"
    {'hips': (0.0, -0.01, 0.0), 'spine': (0.0, 0.0, 0.0), 'chest': (-2.0, 0.0, 0.0), 'neck': (0.0, 0.0, 0.0), 'head': (-3.0, 0.0, 0.0)},
    # his second (2026-12-21): old Ephraim's in her, an old man's stoop, the knees a little bent, the head thrust up out of it to glare
    {'hips': (0.0, -0.035, -0.012), 'spine': (6.0, 0.0, 0.0), 'chest': (10.0, 0.0, 0.0), 'neck': (5.0, 0.0, 0.0), 'head': (-13.0, 0.0, 0.0)},
)
STAGES = {'phase': (0, 1), 'arrive': (0, 0), 'death': (1, 1), 'ephraim_drawn': (1, 1), 'ephraim_drawn_out': (1, 1)}
# his change, begun as hers and ended as his; his coming, in his first; and what only his second plays (data/entities/named.ts: the drawing
# comes at half; he goes in it): src/data/modelStages.ts. What both phases play is made twice (`<clip>@1`).
STAGE = [0]  # the phase whose carriage `base` and `solve` read: 1 while his second phase's clips are made (ephraim_waite_clips.staged)
FACE = tuple(MORPHS)  # his face's morphs: none of it in his first phase, all of it in his second


class Carriage(dict):
    """Her carriage (the kit's `CARRY`: laid on every pose as it is solved) as the phase in hand has it (`STAGE`)."""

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


HUNG = ({'L': (0.2, -0.44, 0.07), 'R': (-0.2, -0.44, 0.07)},  # each wrist from its shoulder: the arms down at her sides, clear of the coat;
        {'L': (0.18, -0.41, 0.11), 'R': (-0.18, -0.41, 0.11)})  # in his second phase a little bent and before the thighs, as an old man's hang
HANDS = (((0.0, 0.0, 6.0), 34.0, 16.0), ((-10.0, 0.0, 10.0), 62.0, 34.0))  # each phase's wrist (the left's), fingers and thumb: half closed;
# then his: the wrists turned in and the fingers hooked into an old man's grip, the thumbs over them


class Hang(dict):
    """Where each wrist hangs from its shoulder (the kit's `HANG`), as the phase in hand has it (`STAGE`)."""

    def __getitem__(self, s):
        return HUNG[int(STAGE[0])][s]


HANG = Hang(HUNG[0])


def base(sk, mod=None, hang=True, stage=None):
    """The carried pose of a phase (`stage`, else the one being made: `STAGE`): in his first Asenath's, upright and still, the feet a
    little apart under the coat, the hands half closed at her sides; in his second his, stooped, the hands hooked, his face come up in
    hers (`FACE`)."""
    from keykit import Channels
    k = int(STAGE[0]) if stage is None else int(stage)
    was, STAGE[0] = STAGE[0], k
    try:
        b = rig(sk).rest()
        wrist, curl, thumb = HANDS[k]
        b['elbowL'], b['elbowR'] = (0.7, 0.0, -0.7), (-0.7, 0.0, -0.7)
        b['wristL'], b['wristR'] = wrist, (wrist[0], -wrist[1], -wrist[2])
        b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (curl,), (curl,), (thumb,), (thumb,)
        b['footL'], b['footR'] = np.array([0.075, J['ankle'][1], -0.028]), np.array([-0.075, J['ankle'][1], -0.028])
        b['kneeL'], b['kneeR'] = (0.15, 0.0, 1.0), (-0.15, 0.0, 1.0)
        b['footL_rot'], b['footR_rot'] = (0.0, -5.0, 0.0), (0.0, 5.0, 0.0)
        for name in FACE:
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
    """A clip's first layer (ephraim_waite_clips.staged): the phase its frame is in, for whatever reads her carriage after it (his change
    of phase keeps nought throughout and keys the second carriage's difference on each bone, each on its own beat)."""
    STAGE[0] = int(round(float(ch.v('stage', (STAGE[0],))[0])))


def solve(sk, ch):
    return rig(sk).solve(sk, ch, CARRY)


def poses(sk):
    import sys
    return biped.extremes(sys.modules[__name__], sk)


def clips(sk):
    import sys
    import ephraim_waite_clips
    return ephraim_waite_clips.clips(sk, sys.modules[__name__])
