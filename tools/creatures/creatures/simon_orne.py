"""
Simon Orne ("The Case of Charles Dexter Ward"): his skeleton and what the game reads of his body. The sheet is
docs/creature_models/simon_orne.md, the table docs/CREATURE_REVIEWS.md §17 (decided 2026-12-07, Phase 10). The tale gives nothing of his
body: "Simon Orne lived in Salem until 1720, when his failure to grow visibly old began to excite attention"; so all of it is invented,
fitting (the sheet): a lean man of middle years who does not age, pale, the head shaven under a low brim, in the plain black of New
England about 1720 (a long coat to the knees, waistcoat, breeches, dark stockings, plain shoes), a smallsword and a satchel of leaden jars.

His body was generated with Tripo AI from those words (2026-12-07; the sheet has the prompt and task ids), rigged there as a biped and
read by tripo.py; `J` is the kit's frame read where Tripo's rig put its joints, the jaw by hand. The coat's skirts hang as cloth
(drape.py), the satchel at his right hip rides its own bone, the smallsword is made by hand (simon_orne_sword.py). Left +x, faces +z.
"""

from __future__ import annotations

import numpy as np

import biped
import drape
import tripo

ID = 'simon_orne'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.89, 0.378  # data/bodies.ts: humanoid, scale 2.1
GROWN = 1.85  # the hat's crown, standing as made: "He stands about 1.85 m with the hat" (the sheet)
TRIS = (14000, 6800, 3000)  # a horror's budget (docs/CREATURE_MODELS.md, Triangles)
EXTRA_TRIS = 180  # the drawn smallsword (simon_orne_sword.py)
PAGE = 1024  # a horror's page
OWN_MATTER = True  # his page's own colour measured into the meta (build.py), as the other Tripo bodies'
SKINS = ['base']  # (no eldritch variant in his row)
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 1.5, 'jaw': 1.4, 'handL': 1.2, 'handR': 1.2, 'f1L': 1.1, 'f1R': 1.1, 'f2L': 1.1, 'f2R': 1.1, 'thL': 1.1, 'thR': 1.1, 'sword': 0.6}

J = {  # the kit's joints (the left side's and the middle's), read from Tripo's rig on the body (tripo.Body.frame), metres
    'hips': (0.0, 0.964, -0.011), 'spine': (0.0, 1.044, -0.004), 'chest': (0.0, 1.174, -0.004), 'neck': (0.0, 1.528, -0.018),
    'head': (0.0, 1.615, 0.018), 'crown': (0.0, 1.85, 0.034), 'clav': (0.047, 1.442, -0.04), 'shoulder': (0.199, 1.42, -0.054),
    'elbow': (0.434, 1.388, -0.04), 'wrist': (0.625, 1.385, 0.025), 'knuckle': (0.743, 1.406, 0.041),
    'f1': ((0.74, 1.414, 0.063), (0.835, 1.409, 0.079)), 'f2': ((0.746, 1.399, 0.019), (0.827, 1.396, 0.026)),
    'th': ((0.66, 1.381, 0.063), (0.744, 1.337, 0.138)), 'palm': (0.107, -0.936, 0.334),
    'thigh': (0.101, 0.943, -0.004), 'knee': (0.145, 0.524, 0.004), 'ankle': (0.181, 0.09, -0.047), 'heel': -0.118,
    'ball': (0.249, 0.033, 0.083), 'toe': (0.249, 0.02, 0.16),
    # by hand (Tripo's rig has no jaw): the hinge before the ears, the chin under the thin mouth
    'jaw': (0.0, 1.585, 0.05), 'chin': (0.0, 1.515, 0.11),
}

# the coat's skirts, measured on the body: each row a height and its half breadths across and along, from the hips to the hem (0.38)
ROWS = [(0.94, 0.225, 0.178), (0.75, 0.24, 0.165), (0.55, 0.262, 0.172), (0.40, 0.282, 0.178)]
ROBE_Z = -0.022  # the middle of the skirts, from before to behind
TOP, HEM = 0.96, 0.37  # where the skirts leave the hips, and below the hem
TAILS = drape.tails(ROWS, ROBE_Z, TOP, 0.4)
PUSHES = drape.pushes()
_LEGS = ('hips', 'thighL', 'thighR', 'shinL', 'shinR')
SATCHEL = ((-0.27, 0.98, 0.02), (-0.3, 0.62, 0.02))  # the satchel's bone, on the hips: from its flap down to its bottom (at his right hip)
MOUTH_OF_SCABBARD = np.array([0.165, 0.915, 0.085])  # where Tripo's hilt goes into the scabbard at his left hip

def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0); return t * t * (3 - 2 * t)  # noqa: E702

def _satchel(p):
    """How much a point is the satchel (its leather, its flap, its buckles): beyond the coat at his right hip, eased at its edges."""
    return _smooth(-0.235, -0.255, p[:, 0]) * _smooth(0.6, 0.625, p[:, 1]) * _smooth(1.02, 0.99, p[:, 1])

def _skirts(names, body, w):
    """The coat's skirts off the legs Tripo bound them to and onto the garment's columns (drape.made's rule, as Ephraim Waite's coat),
    eased in from the hips; the satchel at his right hip onto its own bone."""
    p = body.P
    a = np.degrees(np.arctan2(p[:, 0], p[:, 2] - ROBE_Z)) % 360.0
    r = np.hypot(p[:, 0], p[:, 2] - ROBE_Z)
    ys = np.clip(p[:, 1], ROWS[-1][0], ROWS[0][0])
    ax = np.interp(ys, [q[0] for q in ROWS][::-1], [q[1] for q in ROWS][::-1])
    az = np.interp(ys, [q[0] for q in ROWS][::-1], [q[2] for q in ROWS][::-1])
    t = np.radians(a)
    rr = np.hypot(ax * np.sin(t), az * np.cos(t))
    legs = w[:, [names.index(n) for n in _LEGS]].sum(1)
    bag = _satchel(p)
    cloth = (r > 0.5 * rr) & (r < 1.4 * rr) & (p[:, 1] > HEM) & (p[:, 1] < TOP) & (legs > 0.6)
    share = cloth * _smooth(TOP, TOP - 0.07, p[:, 1]) * _smooth(HEM, HEM + 0.02, p[:, 1]) * (1.0 - bag)
    fold = TAILS[0][1][1] + (TAILS[0][2][1] - TAILS[0][1][1]) * biped.FOLD
    low = _smooth(fold + 0.04, fold - 0.04, p[:, 1])
    j, k = (a // 45.0).astype(int) % 8, (a % 45.0) / 45.0
    out = w * (1.0 - share)[:, None]
    for col, by in ((j, 1.0 - k), ((j + 1) % 8, k)):
        for tail, part in (('', 1.0 - low), ('2', low)):
            idx = np.array([names.index(f'tail{drape.NAMES[c]}{tail}') for c in range(8)])[col]
            np.add.at(out, (np.arange(len(p)), idx), share * by * part)
    out *= (1.0 - bag)[:, None]
    out[:, names.index('satchel')] += bag
    return out / out.sum(1, keepdims=True)

def _jaw_share(body):
    """The lower lip and the chin under the thin mouth (y 1.56 down to 1.5, before the collar) go to the jaw, eased at their edges."""
    p = body.P
    s = _smooth
    share = s(0.06, 0.085, p[:, 2]) * s(1.565, 1.553, p[:, 1]) * s(1.497, 1.51, p[:, 1]) * s(0.055, 0.04, np.abs(p[:, 0]))
    return [('head', 'jaw', share), ('neck', 'jaw', share)]

_BODY = []

def made():
    """The body as Tripo made it, grown to his hat's crown (built once)."""
    if not _BODY:
        _BODY.append(tripo.Body(ID, GROWN))
    return _BODY[0]

class Salem(tripo.Fitted):
    """His skeleton, its skin the body's own (tripo.Fitted), the jaw's share given by hand, the coat's skirts hung on its columns and the
    satchel on its bone."""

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

def _own(sk):
    biped.long_skirts(sk, TAILS)
    sk.bone('satchel', 'hips', *SATCHEL)
    import simon_orne_sword as sword
    sk.bone('sword', 'handR', *sword.BONE)

def skeleton():
    sk = biped.skeleton(J, extra=_own)
    sk.__class__ = Salem
    return sk

def _sheathed(points):
    """Tripo put a hilt in the scabbard at his left hip; his sword is drawn (simon_orne_sword.py), so its steel is pressed back into the
    scabbard's mouth: the grey points of the hilt over the mouth drawn in to a quarter of their reach (the scabbard is left empty)."""
    p = np.array(points, float)
    c = made().colour(p)
    lum, sat = c.mean(1), c.max(1) - c.min(1)
    hilt = (p[:, 0] > 0.05) & (p[:, 0] < 0.27) & (p[:, 1] > 0.9) & (p[:, 1] < 1.09) & (p[:, 2] > 0.02) & (lum > 0.16) & (sat < 0.06)
    p[hilt] = MOUTH_OF_SCABBARD + (p[hilt] - MOUTH_OF_SCABBARD) * 0.25
    return p

def body():
    """The mesh build.py collapses: the download's, its texture seams welded (tripo.py), the hilt at his hip sheathed."""
    p, t = made().welded()
    return _sheathed(p), t

def extras(sk, body_p, body_t):
    import simon_orne_sword as sword
    return sword.made()

def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as his parts' capsules); but the legs, whose
    capsules took in the coat's skirts, are a lean man's legs within it (what keeps the cloth out, modelDrape.ts); the sword a thin
    capsule down its blade."""
    sk = skeleton()
    c = tripo.clay(sk, made(), skip=('thighL', 'thighR', 'shinL', 'shinR', 'sword'))
    for s in ('L', 'R'):
        hip, knee, ankle = (np.array(sk.head[sk.index(b + s)], float) for b in ('thigh', 'shin', 'foot'))
        c.cone('thigh' + s, hip, knee, 0.085, 0.065)
        c.cone('shin' + s, knee, ankle, 0.06, 0.045)
    import simon_orne_sword as sword
    c.cone('sword', sword.GRIP + sword.AHEAD * 0.06, sword.TIP, 0.02, 0.006)
    return c

def spare(sk, points, owner):
    """What the collapse keeps more of: the face under the brim, and the fingers."""
    names = np.array(sk.names)[owner]
    face = np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.06) & (points[:, 1] > 1.5) & (points[:, 1] < 1.68)
    return 0.2 * (face | np.isin(names, ['f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR']))

def mx(p):
    return (-p[0], p[1], p[2])

def _on(a, b, t):
    return np.asarray(a, float) + (np.asarray(b, float) - np.asarray(a, float)) * t

_EYE = (0.032, 1.638, 0.122)  # the eyes under the brim (simon_orne_paint.py gives them their cold light)
_PALM = tuple(_on(J['wrist'], J['knuckle'], 0.5) + np.array(J['palm']) * 0.02)
_HEEL, _BALL = (J['ankle'][0], 0.0, J['heel']), (J['ball'][0], 0.0, J['ball'][2])

import simon_orne_sword as _sword  # noqa: E402
_TIP, _MID, _SHELL = tuple(_sword.TIP), tuple(_sword.MID), tuple(_sword.GRIP + _sword.AHEAD * 0.06)
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYE), 'eyeR': ('head', mx(_EYE)),
    'muzzle': ('head', (0.0, 1.585, 0.158)),  # the nose's tip
    'mouth': ('jaw', (0.0, 1.553, 0.128)),
    'brow': ('head', (0.0, 1.66, 0.142)),
    'crown': ('head', J['crown']),
    'chest': ('chest', (0.0, 1.25, 0.15)),
    'palmL': ('handL', _PALM), 'palmR': ('handR', mx(_PALM)),
    'swordTip': ('sword', _TIP), 'swordMid': ('sword', _MID), 'shell': ('sword', _SHELL),
    'satchel': ('satchel', (-0.3, 0.86, 0.06)),  # the flap he takes the jars from
    'heelL': ('footL', _HEEL), 'heelR': ('footR', mx(_HEEL)),
    'ballL': ('footL', _BALL), 'ballR': ('footR', mx(_BALL)),
    'footL': ('footL', (J['ankle'][0], 0.0, 0.03)), 'footR': ('footR', mx((J['ankle'][0], 0.0, 0.03))),
}

KIND = 'horror'
STRIKES = {  # what delivers each blow (check.py): the smallsword's point, and the blade along its length for the riposte's cut
    'orne_thrust': ('swordTip',),
    'orne_riposte': ('swordTip', 'swordMid'), 'orne_riposte_2': ('swordTip',), 'orne_riposte_3': ('swordTip', 'swordMid'),
}
LOOSES = {'orne_salts': 'palmL', 'orne_fan': 'palmL', 'orne_flasks': 'palmL'}  # where the jars, the salts and the flasks leave his left hand
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger', 'evade': 'run'}  # (a step aside plays the gaits, modelPlayer.ts)

PARTS = {
    'hips': ['hips'],
    'coat': list(drape.BONES),
    'satchel': ['satchel'],
    'chest': ['spine', 'chest', 'clavL', 'clavR'],
    'head': ['neck', 'head'],
    'jaw': ['jaw'],
    'armL': ['armL'], 'armR': ['armR'],
    'foreL': ['foreL'], 'foreR': ['foreR'],
    'handL': ['handL', 'thL', 'f1L', 'f2L'], 'handR': ['handR', 'thR', 'f1R', 'f2R'],
    'sword': ['sword'],
    'thighL': ['thighL'], 'thighR': ['thighR'],
    'shinL': ['shinL'], 'shinR': ['shinR'],
    'footL': ['footL', 'toeL'], 'footR': ['footR', 'toeR'],
}
CLOTH = ('coat', 'satchel')  # what a limb may press up to CLOTH_DEPTH (selfhit.py): the coat's skirts, and the soft satchel against them

SEVER = {}  # (his fall is the names struck off him: no blade parts him)

CHAINS = []  # (what never rests is the coat, hung as cloth: DRAPE)
DRAPE = drape.record(ROWS, ROBE_Z, stiff=44.0, weight=1.0, sway=(1.0, 0.2))  # a long coat of heavy wool, to the knee
FOLLOW = [(('chest', 'neck', 'head'), 3, 0.5)]  # the head a little behind the chest's turn

CARRY = {'hips': (0.0, -0.01, 0.0), 'chest': (-2.0, 0.0, 0.0), 'head': (-2.0, 0.0, 0.0)}  # upright and spare: a duellist's carriage

_RIGS = {}

def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J, PUSHES)
    return _RIGS[id(sk)]

def limbs(sk):
    return rig(sk).limbs

HANG = {'L': (0.1, -0.4, 0.04), 'R': (-0.15, -0.31, 0.24)}  # each wrist from its shoulder: the left down at his side, the right forward with the sword
SWORD_WRIST = (0.0, -60.0, 0.0)  # the right wrist at rest: the blade carried low, its point toward the ground before him and out

def base(sk, mod=None, hang=True):
    """The carried pose: upright, the feet a little apart, the left hand at his side; the right before him holding the drawn smallsword
    low, its point down toward the ground ahead and out from his body (clear of the satchel at his right hip)."""
    from keykit import Channels
    b = rig(sk).rest()
    b['elbowL'], b['elbowR'] = (0.7, 0.0, -0.7), (-0.8, -0.3, -0.5)
    b['wristL'], b['wristR'] = (0.0, 0.0, 6.0), SWORD_WRIST
    b['sword'] = (0.0, 0.0, 0.0)
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (30.0,), (80.0,), (14.0,), (50.0,)
    b['footL'], b['footR'] = np.array([0.11, J['ankle'][1], -0.047]), np.array([-0.11, J['ankle'][1], -0.047])
    b['kneeL'], b['kneeR'] = (0.15, 0.0, 1.0), (-0.15, 0.0, 1.0)
    b['footL_rot'], b['footR_rot'] = (0.0, -8.0, 0.0), (0.0, 8.0, 0.0)
    carried = Channels(b)
    for name, v in CARRY.items():
        carried.add(name, v)
    for s in 'LR':
        b['hand' + s] = rig(sk).shoulder(sk, carried, s) + HANG[s]
        if hang:
            b['hang' + s] = np.array(HANG[s])
    return b

def solve(sk, ch):
    """The rig's solve, and the sword turned in the fist by its own channel (`sword`: degrees, YXZ, from as it was made)."""
    from rig import euler
    rot, pos, said = rig(sk).solve(sk, ch, CARRY)
    rot['sword'] = euler(*ch.v('sword'))
    return rot, pos, said

def poses(sk):
    import sys; return biped.extremes(sys.modules[__name__], sk)  # noqa: E401,E702

def clips(sk):
    import sys
    import simon_orne_clips
    return simon_orne_clips.clips(sk, sys.modules[__name__])
