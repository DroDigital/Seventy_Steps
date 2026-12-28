"""
Edward Hutchinson ("The Case of Charles Dexter Ward"): his skeleton and what the game reads of his body. The sheet is
docs/creature_models/edward_hutchinson.md, the table docs/CREATURE_REVIEWS.md §18 (decided 2026-12-07, Phase 10). The tale gives nothing
of his body ("a career already so long as to antedate all common memory"); so all of it is invented, fitting (the sheet): a tall, gaunt
man of no age in the frames' long black hooded cloak to the ground, the hood up, the long pale face in its shadow, deep-set eyes, a grey
beard, a heavy ring on one long pale hand.

His body was generated with Tripo AI from the sheet's words (2026-12-07; the sheet has the prompt and task ids), rigged there as a biped
and read by tripo.py; `J` is the kit's frame read where Tripo's rig put its joints, the jaw by hand. The cloak's skirts, which Tripo bound
to the legs, hang as cloth on the garment's columns (drape.py), the legs walking inside; the wide sleeves that hang from his forearms ride
bones of their own (`sleeveL`/`sleeveR`, soft cloth to the self-hit gate); the hood rides its own bone on the head. Left +x, faces +z.
"""

from __future__ import annotations

import numpy as np

import biped
import drape
import tripo

ID = 'edward_hutchinson'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.98, 0.44  # data/bodies.ts: robed, scale 2.2
GROWN = 1.95  # the hood's peak, standing as made: "He stands about 1.95 m in the hood" (the sheet)
TRIS = (14000, 6800, 3000)  # a horror's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 1024  # a horror's page
OWN_MATTER = True  # his page's own colour measured into the meta (build.py), as the other Tripo bodies'
SKINS = ['base']  # (no eldritch variant in his row)
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 1.6, 'jaw': 1.4, 'handL': 1.25, 'handR': 1.25, 'f1L': 1.1, 'f1R': 1.1, 'f2L': 1.1, 'f2R': 1.1, 'thL': 1.1, 'thR': 1.1}

J = {  # the kit's joints (the left side's and the middle's), read from Tripo's rig on the body (tripo.Body.frame), metres
    'hips': (0.0, 1.002, 0.005), 'spine': (0.0, 1.078, 0.019), 'chest': (0.0, 1.215, 0.019), 'neck': (0.0, 1.573, -0.019),
    'head': (0.0, 1.687, -0.004), 'crown': (0.0, 1.95, 0.053), 'clav': (0.046, 1.52, -0.027), 'shoulder': (0.206, 1.504, -0.057),
    'elbow': (0.442, 1.459, -0.027), 'wrist': (0.734, 1.493, 0.069), 'knuckle': (0.805, 1.486, 0.098),
    'f1': ((0.804, 1.493, 0.122), (0.88, 1.434, 0.157)), 'f2': ((0.807, 1.479, 0.075), (0.876, 1.403, 0.096)),
    'th': ((0.756, 1.472, 0.116), (0.796, 1.425, 0.194)), 'palm': (-0.231, -0.95, 0.21),
    'thigh': (0.114, 0.941, 0.019), 'knee': (0.122, 0.56, 0.004), 'ankle': (0.122, 0.11, -0.034), 'heel': -0.097,
    'ball': (0.152, 0.034, 0.05), 'toe': (0.152, 0.021, 0.16),
    # by hand (Tripo's rig has none): the hinge before the ears, the chin in the beard under the mouth
    'jaw': (0.0, 1.72, 0.04), 'chin': (0.0, 1.62, 0.12),
}
HOOD = ((0.0, 1.8, -0.04), (0.0, 1.95, 0.05))  # the hood, rigid on the head: from behind the skull to its peak

# the cloak's skirts, measured on the body: each row a height and its half breadths across and along, from the hips to the hem (0.06)
ROWS = [(0.95, 0.222, 0.17), (0.7, 0.236, 0.175), (0.45, 0.256, 0.181), (0.2, 0.279, 0.184), (0.1, 0.297, 0.194)]
ROBE_Z = 0.0
SLEEVE_TOP = 1.4  # the forearm's underside in the T he was made in: the sleeves hang from it
HEM_TOP = 0.5  # the cloak's skirts below this flare out to the hem (`_gathered`)
TOP, HEM = 0.98, 0.06  # where the skirts leave the hips, and the hem, the shoes below it
TAILS = drape.tails(ROWS, ROBE_Z, TOP, 0.08)
PUSHES = drape.pushes()
_LEGS = ('hips', 'thighL', 'thighR', 'shinL', 'shinR')
_ARM = ('armL', 'foreL', 'handL')

def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0); return t * t * (3 - 2 * t)  # noqa: E702

def _skirts(names, body, w):
    """The cloak's skirts off the legs Tripo bound them to and onto the garment's columns (drape.made's rule, as the priest's robe),
    eased in from the hips; the wide sleeves hanging under each forearm onto their own bones."""
    p = body.P
    a = np.degrees(np.arctan2(p[:, 0], p[:, 2] - ROBE_Z)) % 360.0
    r = np.hypot(p[:, 0], p[:, 2] - ROBE_Z)
    ys = np.clip(p[:, 1], ROWS[-1][0], ROWS[0][0])
    ax = np.interp(ys, [q[0] for q in ROWS][::-1], [q[1] for q in ROWS][::-1])
    az = np.interp(ys, [q[0] for q in ROWS][::-1], [q[2] for q in ROWS][::-1])
    t = np.radians(a)
    rr = np.hypot(ax * np.sin(t), az * np.cos(t))
    legs = w[:, [names.index(n) for n in _LEGS]].sum(1)
    cloth = (r > 0.45 * rr) & (r < 1.5 * rr) & (p[:, 1] > HEM) & (p[:, 1] < TOP) & (legs > 0.6)
    share = cloth * _smooth(TOP, TOP - 0.07, p[:, 1]) * _smooth(HEM, HEM + 0.03, p[:, 1])
    fold = TAILS[0][1][1] + (TAILS[0][2][1] - TAILS[0][1][1]) * biped.FOLD
    low = _smooth(fold + 0.05, fold - 0.05, p[:, 1])
    j, k = (a // 45.0).astype(int) % 8, (a % 45.0) / 45.0
    out = w * (1.0 - share)[:, None]
    for col, by in ((j, 1.0 - k), ((j + 1) % 8, k)):
        for tail, part in (('', 1.0 - low), ('2', low)):
            idx = np.array([names.index(f'tail{drape.NAMES[c]}{tail}') for c in range(8)])[col]
            np.add.at(out, (np.arange(len(p)), idx), share * by * part)
    for s, x in (('L', 1.0), ('R', -1.0)):  # the sleeve hanging below the arm (in the T it was made in) goes to its own bone
        arm = out[:, [names.index(n[:-1] + s) for n in _ARM]].sum(1)
        hang = _smooth(0.36, 0.42, x * p[:, 0]) * _smooth(1.4, 1.34, p[:, 1]) * np.clip(arm, 0, 1)
        out *= (1.0 - hang)[:, None]
        out[:, names.index('sleeve' + s)] += hang
    return out / out.sum(1, keepdims=True)

def _shares(body):
    """The lower lip and the beard under the mouth go to the jaw; the dark cloth of the hood above the brow and behind the skull to the
    hood's bone (the face, pale, and the beard, grey, are not the hood's)."""
    p = body.P
    s = _smooth
    jaw = s(0.05, 0.08, p[:, 2]) * s(1.695, 1.68, p[:, 1]) * s(1.54, 1.56, p[:, 1]) * s(0.07, 0.05, np.abs(p[:, 0]))
    lum = body.colour(p).mean(1)
    hood = s(1.68, 1.72, p[:, 1]) * s(0.2, 0.12, lum) * (1.0 - jaw)
    return [('head', 'jaw', jaw), ('neck', 'jaw', jaw), ('head', 'hood', hood)]

_BODY = []

def made():
    """The body as Tripo made it, grown to his hood's peak (read once)."""
    if not _BODY:
        _BODY.append(tripo.Body(ID, GROWN))
    return _BODY[0]

class Cloaked(tripo.Fitted):
    """His skeleton, its skin the body's own (tripo.Fitted), the jaw's and the hood's shares given by hand, the cloak's skirts on the
    columns and the sleeves on their bones."""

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
    sk.bone('hood', 'head', *HOOD)
    for s, x in (('L', 1.0), ('R', -1.0)):  # each sleeve hangs from its forearm: from under the elbow down to its lowest (in the T)
        sk.bone('sleeve' + s, 'fore' + s, (x * 0.5, 1.38, 0.0), (x * 0.63, 1.02, 0.03))

def skeleton():
    sk = biped.skeleton(J, extra=_own)
    sk.kin['jaw'].add('chest')  # his long beard (on the jaw) lies on his breast, as Charles le Sorcier's (the self-hit gate's neighbours)
    sk.__class__ = Cloaked
    return sk

def _gathered(points):
    """Tripo's wide sleeves hang 0.38 m under the arms; carried before him they hung through his hips and thighs, so each is taken up
    to half its fall below the forearm and a quarter narrower (by how much a point is the sleeve's), still wide and hanging. And the
    cloak's hem, which fell straight to his toes, flares out over his feet as a cloak to the ground lies (by how much a point is the
    skirts'), so a stride stays within it."""
    sk = skeleton()
    p = np.array(points, float)
    w = sk.dense()[sk._near.query(p, k=3)[1]].mean(1)
    flare = np.clip(1.0 - p[:, 1] / HEM_TOP, 0.0, 1.0) * w[:, [sk.index(b) for b in drape.BONES]].sum(1)
    p[:, 0] *= 1.0 + 0.15 * flare
    p[:, 2] = J['hips'][2] + (p[:, 2] - J['hips'][2]) * (1.0 + 0.5 * flare)
    p[:, 1] += 0.03 * flare
    for s_ in 'LR':
        ws = w[:, sk.index('sleeve' + s_)] * (np.sign(p[:, 0]) == (1.0 if s_ == 'L' else -1.0))
        below = np.maximum(SLEEVE_TOP - p[:, 1], 0.0)
        p[:, 1] += below * 0.5 * ws
        p[:, 2] -= p[:, 2] * 0.25 * ws
    return p

def body():
    """The mesh build.py collapses: the download's, its texture seams welded (tripo.py), the sleeves taken up (`_gathered`)."""
    p, t = made().welded()
    return _gathered(p), t

def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as his parts' capsules); but the legs, whose
    body went to the cloak's skirts, are a lean man's legs within it (what keeps the cloth out, modelDrape.ts)."""
    sk = skeleton()
    c = tripo.clay(sk, made(), skip=('thighL', 'thighR', 'shinL', 'shinR'))
    for s, x in (('L', 1.0), ('R', -1.0)):
        hip, knee, ankle = (np.array([x * J[k][0], J[k][1], J[k][2]]) for k in ('thigh', 'knee', 'ankle'))
        c.cone('thigh' + s, hip, knee, 0.085, 0.065)
        c.cone('shin' + s, knee, ankle, 0.06, 0.045)
    return c

def spare(sk, points, owner):
    """What the collapse keeps more of: the face in the hood, and the long fingers."""
    names = np.array(sk.names)[owner]
    face = np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.05) & (points[:, 1] > 1.55) & (points[:, 1] < 1.82)
    return 0.2 * (face | np.isin(names, ['f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR']))

def mx(p):
    return (-p[0], p[1], p[2])

def _on(a, b, t):
    return np.asarray(a, float) + (np.asarray(b, float) - np.asarray(a, float)) * t

_EYE = (0.028, 1.783, 0.102)  # deep set, in the hood's shadow: the front of the eyes the generator made (edward_hutchinson_wear.py lights them a little)
_PALM = tuple(_on(J['wrist'], J['knuckle'], 0.5) + np.array(J['palm']) * 0.025)
_NAILS = tuple(J['f1'][1])
_HEEL, _BALL = (J['ankle'][0], 0.0, J['heel']), (J['ball'][0], 0.0, J['ball'][2])
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYE), 'eyeR': ('head', mx(_EYE)),
    'muzzle': ('head', (0.0, 1.725, 0.141)),  # the nose's tip
    'mouth': ('jaw', (0.0, 1.686, 0.115)),  # the words over the jar
    'brow': ('head', (0.0, 1.79, 0.11)),
    'crown': ('hood', J['crown']),
    'chest': ('chest', (0.0, 1.3, 0.17)),
    'palmL': ('handL', _PALM), 'palmR': ('handR', mx(_PALM)),
    'nailsL': ('f1L', _NAILS), 'nailsR': ('f1R', mx(_NAILS)),
    'heelL': ('footL', _HEEL), 'heelR': ('footR', mx(_HEEL)),
    'ballL': ('footL', _BALL), 'ballR': ('footR', mx(_BALL)),
    'footL': ('footL', (J['ankle'][0], 0.0, 0.03)), 'footR': ('footR', mx((J['ankle'][0], 0.0, 0.03))),
}

KIND = 'horror'
STRIKES = {'hutchinson_fangs': ('nailsR', 'palmR')}  # (re-staged: his long hand at the throat, no teeth)
LOOSES = {'hutchinson_bolt': 'palmR', 'hutchinson_bolt_2': 'palmL', 'hutchinson_fan': 'palmR'}  # his lights leave his hands
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger', 'evade': 'run'}  # (a step aside plays the gaits, modelPlayer.ts)

PARTS = {
    'hips': ['hips'],
    'cloak': list(drape.BONES),
    'chest': ['spine', 'chest', 'clavL', 'clavR'],
    'head': ['neck', 'head'],
    'hood': ['hood'],
    'jaw': ['jaw'],
    'armL': ['armL'], 'armR': ['armR'],
    'foreL': ['foreL'], 'foreR': ['foreR'],
    'sleeves': ['sleeveL', 'sleeveR'],
    'handL': ['handL', 'thL', 'f1L', 'f2L'], 'handR': ['handR', 'thR', 'f1R', 'f2R'],
    'thighL': ['thighL'], 'thighR': ['thighR'],
    'shinL': ['shinL'], 'shinR': ['shinR'],
    'footL': ['footL', 'toeL'], 'footR': ['footR', 'toeR'],
}
CLOTH = ('cloak', 'sleeves', 'hood')  # what a limb may press up to CLOTH_DEPTH (selfhit.py): the cloak's skirts, its wide sleeves, the hood

SEVER = {}  # (his end is the fire from the heart: no blade parts him)

CHAINS = []  # (what never rests is the cloak, hung as cloth: DRAPE)
DRAPE = drape.record(ROWS, ROBE_Z, stiff=40.0, weight=1.0, sway=(1.0, 0.2))  # a long black cloak to the ground
FOLLOW = [(('chest', 'neck', 'head'), 3, 0.5)]  # the hooded head a little behind the trunk's turn

CARRY = {'hips': (0.0, -0.01, 0.0), 'chest': (2.0, 0.0, 0.0), 'neck': (2.0, 0.0, 0.0), 'head': (4.0, 0.0, 0.0)}  # tall, still, the hooded head a little bowed

_RIGS = {}

def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J, PUSHES)
    return _RIGS[id(sk)]

def limbs(sk):
    return rig(sk).limbs

HANG = {'L': (0.12, -0.34, 0.3), 'R': (-0.12, -0.34, 0.3)}  # each wrist from its shoulder: the long hands held before him, the sleeves hanging

def base(sk, mod=None, hang=True):
    """The carried pose: tall and still, the feet together under the hem, the hooded head a little bowed; the arms before him with the
    long pale hands a little apart and down, the wide sleeves hanging from the forearms as they hung when he was made."""
    from keykit import Channels
    b = rig(sk).rest()
    b['elbowL'], b['elbowR'] = (0.9, -0.2, -0.3), (-0.9, -0.2, -0.3)
    b['wristL'], b['wristR'] = (-14.0, 0.0, 0.0), (-14.0, 0.0, 0.0)
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (26.0,), (26.0,), (10.0,), (10.0,)
    b['footL'], b['footR'] = np.array([0.11, J['ankle'][1], -0.034]), np.array([-0.11, J['ankle'][1], -0.034])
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
    rot, pos, said = rig(sk).solve(sk, ch, CARRY)
    return _hung(sk, rot, pos), pos, said

def _hung(sk, rot, pos):
    """Each wide sleeve hangs as cloth does, down from its forearm whichever way the arm is carried: turned about the upright only, to
    lie along the forearm as it did in the T he was made in (its own bone, `sleeveL`/`sleeveR`)."""
    from rig import qinv, qmul, quat
    wq, wp = sk.world(rot, pos)
    for s in 'LR':
        f, h = sk.index('fore' + s), sk.index('hand' + s)
        now, then = wp[h] - wp[f], sk.head[h] - sk.head[f]
        yaw = (np.degrees(np.arctan2(now[0], now[2]) - np.arctan2(then[0], then[2])) + 180.0) % 360.0 - 180.0
        rot['sleeve' + s] = qmul(qinv(wq[f]), quat((0.0, 1.0, 0.0), yaw))
    return rot

def poses(sk):
    import sys; return biped.extremes(sys.modules[__name__], sk)  # noqa: E401,E702

def clips(sk):
    import sys
    import edward_hutchinson_clips
    return edward_hutchinson_clips.clips(sk, sys.modules[__name__])
