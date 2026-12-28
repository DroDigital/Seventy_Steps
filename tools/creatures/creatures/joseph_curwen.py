"""
Joseph Curwen ("The Case of Charles Dexter Ward"): his skeleton and what the game reads of his body. The sheet is
docs/creature_models/joseph_curwen.md, the table docs/CREATURE_REVIEWS.md §22 (decided 2026-12-07, Phase 10). The portrait's man: "a
spare, well-shaped man with dark-blue coat, embroidered waistcoat, black satin small-clothes, and white silk stockings"; "a neat Albemarle
wig", "a thin, calm, undistinguished face", "that lean, pallid visage", "a slight scar or pit in the smooth brow above the right eye";
alive, "the slim, deceptively young-looking figure with its yellow hair and slight stoop". No tricorn (the frames').

His body was generated with Tripo AI from the sheet's words (2026-12-08; the sheet has the prompt and task ids), rigged there as a biped
and read by tripo.py; `J` is the kit's frame read where Tripo's rig put its joints, the jaw by hand. The coat's skirts, which Tripo bound
to the legs, hang as cloth on the garment's columns (drape.py, as Simon Orne's coat), the legs striding inside. Left +x, faces +z.
"""

from __future__ import annotations

import numpy as np

import biped
import drape
import tripo

ID = 'joseph_curwen'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.89, 0.378  # data/bodies.ts: humanoid, scale 2.1
GROWN = 1.8  # the wig's crown, standing as made: "He stands about 1.8 m, stooped a little" (the sheet)
TRIS = (14000, 6800, 3000)  # a horror's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 1024  # a horror's page
OWN_MATTER = True  # his page's own colour measured into the meta (build.py), as the other Tripo bodies'
SKINS = ['base']  # (no eldritch variant in his row)
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 1.6, 'jaw': 1.4, 'handL': 1.2, 'handR': 1.2, 'f1L': 1.15, 'f1R': 1.15, 'f2L': 1.1, 'f2R': 1.1, 'thL': 1.1, 'thR': 1.1}

J = {  # the kit's joints (the left side's and the middle's), read from Tripo's rig on the body (tripo.Body.frame), metres
    'hips': (0.0, 0.944, 0.015), 'spine': (0.0, 1.016, 0.011), 'chest': (0.0, 1.143, -0.011), 'neck': (0.0, 1.494, -0.032),
    'head': (0.0, 1.586, -0.004), 'crown': (0.0, 1.8, 0.002), 'clav': (0.049, 1.417, -0.06), 'shoulder': (0.176, 1.396, -0.067),
    'elbow': (0.443, 1.304, -0.046), 'wrist': (0.681, 1.307, 0.047), 'knuckle': (0.765, 1.316, 0.073),
    'f1': ((0.761, 1.323, 0.098), (0.834, 1.273, 0.123)), 'f2': ((0.769, 1.309, 0.048), (0.833, 1.262, 0.062)),
    'th': ((0.703, 1.3, 0.087), (0.757, 1.277, 0.187)), 'palm': (0.011, -0.966, 0.259),
    'thigh': (0.091, 0.875, 0.032), 'knee': (0.112, 0.51, -0.004), 'ankle': (0.151, 0.095, -0.046), 'heel': -0.109,
    'ball': (0.214, 0.025, 0.088), 'toe': (0.214, 0.015, 0.172),
    # by hand (Tripo's rig has no jaw): the hinge before the ears, the chin under the thin mouth
    'jaw': (0.0, 1.6, 0.03), 'chin': (0.0, 1.512, 0.1),
}

# the coat's skirts, measured on the body: each row a height and its half breadths across and along, from the hips to the hem (0.5)
ROWS = [(0.94, 0.21, 0.15), (0.8, 0.227, 0.15), (0.65, 0.248, 0.155), (0.52, 0.26, 0.157)]
ROBE_Z = -0.025  # the middle of the skirts, from before to behind
TOP, HEM = 0.95, 0.49  # where the skirts leave the hips, and below the hem
TAILS = drape.tails(ROWS, ROBE_Z, TOP, 0.52)
PUSHES = drape.pushes()
_LEGS = ('hips', 'thighL', 'thighR', 'shinL', 'shinR')


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0); return t * t * (3 - 2 * t)  # noqa: E702


def _skirts(names, body, w):
    """The coat's skirts off the legs Tripo bound them to and onto the garment's columns (drape.made's rule, as Orne's coat), eased in
    from the hips."""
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
    """The lower lip and the chin under the thin mouth (y 1.56 down to 1.5, before the cravat) go to the jaw, eased at their edges."""
    p = body.P
    s = _smooth
    share = s(0.06, 0.085, p[:, 2]) * s(1.565, 1.552, p[:, 1]) * s(1.495, 1.508, p[:, 1]) * s(0.055, 0.04, np.abs(p[:, 0]))
    return [('head', 'jaw', share), ('neck', 'jaw', share)]


_BODY = []


def made():
    """The body as Tripo made it, grown to his wig's crown (read once)."""
    if not _BODY:
        _BODY.append(tripo.Body(ID, GROWN))
    return _BODY[0]


class Portrait(tripo.Fitted):
    """His skeleton, its skin the body's own (tripo.Fitted), the jaw's share given by hand, the coat's skirts hung on its columns."""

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
    sk.__class__ = Portrait
    return sk


def body():
    """The mesh build.py collapses: the download's, its texture seams welded (tripo.py)."""
    return made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as his parts' capsules); but the legs, whose
    capsules took in the coat's skirts, are a slim man's legs within it (what keeps the cloth out, modelDrape.ts)."""
    sk = skeleton()
    c = tripo.clay(sk, made(), skip=('thighL', 'thighR', 'shinL', 'shinR'))
    for s in ('L', 'R'):
        hip, knee, ankle = (np.array(sk.head[sk.index(b + s)], float) for b in ('thigh', 'shin', 'foot'))
        c.cone('thigh' + s, hip, knee, 0.08, 0.062)
        c.cone('shin' + s, knee, ankle, 0.058, 0.044)
    return c


def spare(sk, points, owner):
    """What the collapse keeps more of: the face under the wig (the scar above the right eye), and the forefingers."""
    names = np.array(sk.names)[owner]
    face = np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.05) & (points[:, 1] > 1.5) & (points[:, 1] < 1.72)
    return 0.2 * (face | np.isin(names, ['f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR']))


def mx(p):
    return (-p[0], p[1], p[2])


def _on(a, b, t):
    return np.asarray(a, float) + (np.asarray(b, float) - np.asarray(a, float)) * t


_EYE = (0.036, 1.64, 0.097)  # the front of the eyes the generator made (left as they are: the tale gives them no light; the game's glint is theirs)
_SCAR = (-0.045, 1.69, 0.11)  # "a slight scar or pit in the smooth brow above the right eye" (his right: -x; Tripo's on the left, moved: _paint.py)
_PALM = tuple(_on(J['wrist'], J['knuckle'], 0.5) + np.array(J['palm']) * 0.025)
_FINGER = tuple(J['f1'][1])  # the forefinger's tip (the kit's first finger holds the fore and the middle)
_HEEL, _BALL = (J['ankle'][0], 0.0, J['heel']), (J['ball'][0], 0.0, J['ball'][2])
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYE), 'eyeR': ('head', mx(_EYE)),
    'scar': ('head', _SCAR),
    'muzzle': ('head', (0.0, 1.595, 0.138)),  # the nose's tip
    'mouth': ('jaw', (0.0, 1.548, 0.112)),
    'brow': ('head', (0.0, 1.69, 0.112)),
    'crown': ('head', J['crown']),
    'chest': ('chest', (0.0, 1.25, 0.15)),
    'palmL': ('handL', _PALM), 'palmR': ('handR', mx(_PALM)),
    'fingerL': ('f1L', _FINGER), 'fingerR': ('f1R', mx(_FINGER)),
    'heelL': ('footL', _HEEL), 'heelR': ('footR', mx(_HEEL)),
    'ballL': ('footL', _BALL), 'ballR': ('footR', mx(_BALL)),
    'footL': ('footL', (J['ankle'][0], 0.0, 0.03)), 'footR': ('footR', mx((J['ankle'][0], 0.0, 0.03))),
}

KIND = 'horror'
STRIKES = {'curwen_dust': ('footL', 'footR', 'palmL', 'palmR')}  # (his salts blast out about him as he stands: the ring is all about his feet)
LOOSES = {'curwen_formula': 'fingerR', 'curwen_fan': 'fingerR', 'curwen_fan_2': 'fingerL', 'curwen_echo': 'fingerR', 'curwen_salts': 'palmR'}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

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
CLOTH = ('coat',)  # what a limb may press up to CLOTH_DEPTH (selfhit.py): the coat's skirts

SEVER = {}  # (his end is the dust he falls to: no blade parts him)

CHAINS = []  # (what never rests is the coat, hung as cloth: DRAPE)
DRAPE = drape.record(ROWS, ROBE_Z, stiff=46.0, weight=1.0, sway=(1.0, 0.2))  # a long coat of good blue wool, to the knee
FOLLOW = [(('chest', 'neck', 'head'), 3, 0.5)]  # the head a little behind the chest's turn

CARRY = {'hips': (0.0, -0.012, 0.0), 'chest': (5.0, 0.0, 0.0), 'neck': (3.0, 0.0, 0.0), 'head': (-1.0, 0.0, 0.0)}  # "slight stoop": the shoulders forward, the face level

_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J, PUSHES)
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


HANG = {'L': (0.09, -0.42, 0.1), 'R': (-0.09, -0.42, 0.1)}  # each wrist from its shoulder: the slender hands at his sides, a little before him


def base(sk, mod=None, hang=True):
    """The carried pose: spare and still, a slight stoop, the feet a little apart; the slender hands at his sides, a little before the
    coat, the fingers loosely closed and the forefingers left straight (what every working of his begins from)."""
    from keykit import Channels
    b = rig(sk).rest()
    b['elbowL'], b['elbowR'] = (0.75, -0.1, -0.6), (-0.75, -0.1, -0.6)
    b['wristL'], b['wristR'] = (0.0, 0.0, 8.0), (0.0, 0.0, -8.0)
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (40.0,), (40.0,), (16.0,), (16.0,)
    b['f1L'], b['f1R'] = (-24.0, 0.0, 0.0), (-24.0, 0.0, 0.0)  # the forefingers a little straighter than the rest
    b['footL'], b['footR'] = np.array([0.12, J['ankle'][1], -0.046]), np.array([-0.12, J['ankle'][1], -0.046])
    b['kneeL'], b['kneeR'] = (0.12, 0.0, 1.0), (-0.12, 0.0, 1.0)
    b['footL_rot'], b['footR_rot'] = (0.0, -7.0, 0.0), (0.0, 7.0, 0.0)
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
    import sys; return biped.extremes(sys.modules[__name__], sk)  # noqa: E401,E702


def clips(sk):
    import sys
    import joseph_curwen_clips
    return joseph_curwen_clips.clips(sk, sys.modules[__name__])
