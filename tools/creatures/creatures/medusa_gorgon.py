"""
The Gorgon of Medusa's Coil (Marceline, "Medusa's Coil"): her skeleton and what the game reads of her body. The sheet is
docs/creature_models/medusa_gorgon.md, its table docs/CREATURE_REVIEWS.md §26 (decided 2026-12-08, Phase 11). The tale's: "not much
over twenty; of medium size, fairly slim, and as graceful as a tigress in posture and motions. Her complexion was a deep olive—like old
ivory—and her eyes were large and very dark"; her hair "came well below her knees and shone in the light as if it had possessed some
separate, unholy vitality of its own". Nothing of the tale's racial caricature or its twist is carried into her.

Her body was generated with Tripo AI from the sheet's prompt (the sheet has it and the task ids), the hair drawn tight to the skull, and
rigged by Tripo on its biped rig (the author's rule for bipeds): tripo_body.py brings the rigged download to
build/medusa_gorgon/body.npz, and tripo.py reads it. `J` is Tripo's joints read into the biped kit's frame (tripo.Body.frame), the skin
Tripo's weights; the jaw, which Tripo's rig has not, is added by hand. Her long gown's skirts (Tripo bound them to her legs) are hung as
cloth on the garment's columns (`_skirts`, drape.py), as Keziah Mason's gown: they swing and drape (2026-12-11, the author). Her ten ropes of living hair are made by hand and hung on chains of their own
(medusa_gorgon_hair). Her left is +x, she faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import drape
import tripo

import medusa_gorgon_hair as hair

ID = 'medusa_gorgon'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.89, 0.378  # data/bodies.ts: humanoid, scale 2.1
GROWN = 1.76  # her crown as made: "She stands about 1.76 m" (the sheet)
TRIS = (14000, 6800, 3000)  # a horror's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 1024  # a horror's page
OWN_MATTER = True  # her page's own colour measured into the meta (build.py), as the other Tripo bodies'
SKINS = ['base']  # (no eldritch variant in her row)
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 1.8, 'jaw': 1.6, 'handL': 1.25, 'handR': 1.25, 'f1L': 1.2, 'f1R': 1.2, 'f2L': 1.2, 'f2R': 1.2, 'thL': 1.15, 'thR': 1.15}
VIEW = (2.6, (0.0, 0.9, -0.05))

J = {  # the kit's joints (the left side's and the middle's), read from Tripo's rig on the body (tripo.Body.frame), metres
    'hips': (0.0, 1.023, -0.014), 'spine': (0.0, 1.035, -0.01), 'chest': (0.0, 1.117, -0.003), 'neck': (0.0, 1.482, -0.024),
    'head': (0.0, 1.578, 0.003), 'crown': (0.0, 1.76, 0.0), 'clav': (0.038, 1.427, -0.017), 'shoulder': (0.141, 1.413, -0.038),
    'elbow': (0.354, 1.262, -0.052), 'wrist': (0.547, 1.139, 0.011), 'knuckle': (0.616, 1.072, 0.023),
    'f1': ((0.615, 1.075, 0.041), (0.652, 1.001, 0.044)), 'f2': ((0.616, 1.07, 0.006), (0.637, 1.006, 0.012)),
    'th': ((0.555, 1.112, 0.033), (0.569, 1.034, 0.076)), 'palm': (-0.691, -0.722, 0.03),
    'thigh': (0.083, 0.945, -0.003), 'knee': (0.069, 0.54, 0.017), 'ankle': (0.048, 0.131, -0.031), 'heel': -0.09,
    'ball': (0.072, 0.031, 0.072), 'toe': (0.072, 0.019, 0.113),
    # by hand (Tripo's rig has no jaw): the hinge under the ears, the chin under her small dark mouth
    'jaw': (0.0, 1.585, 0.03), 'chin': (0.0, 1.512, 0.092),
}


# the gown's skirts, measured on the body: each row a height and its half breadths across and along, from the hips to the hem at
# mid-calf (its flare a little wider); hung on the drape's eight columns folding halfway (biped.long_skirts)
ROWS = [(0.94, 0.17, 0.106), (0.75, 0.163, 0.097), (0.5, 0.143, 0.1), (0.32, 0.156, 0.112)]
ROBE_Z = -0.02  # the middle of the skirts, from before to behind
TOP, HEM = 0.92, 0.32  # where the skirts leave the hips, and the hem
TAILS = drape.tails(ROWS, ROBE_Z, TOP, HEM)
PUSHES = drape.pushes()
_LEGS = ('hips', 'thighL', 'thighR', 'shinL', 'shinR')


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _jaw_share(body):
    """The lower lip and the small chin (below the line of the mouth, y 1.553, down to the chin's underside) go to the jaw, eased."""
    p = body.P
    s = _smooth
    share = s(0.045, 0.07, p[:, 2]) * s(1.556, 1.546, p[:, 1]) * s(1.495, 1.508, p[:, 1]) * s(0.05, 0.035, np.abs(p[:, 0]))
    return [('head', 'jaw', share), ('neck', 'jaw', share)]


def _skirts(names, body, w):
    """The gown's skirts off the legs Tripo bound them to and onto the garment's columns (drape.made's rule: each point the two columns
    either side of it by its angle, the upper bones above the fold and the lower below it), eased in from the hips; the boots stay."""
    p = body.P
    a = np.degrees(np.arctan2(p[:, 0], p[:, 2] - ROBE_Z)) % 360.0
    r = np.hypot(p[:, 0], p[:, 2] - ROBE_Z)
    t = np.radians(a)
    ys = [q[0] for q in ROWS][::-1]
    ax = np.interp(np.clip(p[:, 1], ROWS[-1][0], ROWS[0][0]), ys, [q[1] for q in ROWS][::-1])
    az = np.interp(np.clip(p[:, 1], ROWS[-1][0], ROWS[0][0]), ys, [q[2] for q in ROWS][::-1])
    rr = np.hypot(ax * np.sin(t), az * np.cos(t))
    legs = w[:, [names.index(n) for n in _LEGS]].sum(1)
    cloth = (r > 0.45 * rr) & (r < 1.5 * rr) & (p[:, 1] < TOP) & (p[:, 1] > HEM - 0.04) & (legs > 0.6)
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


_BODY = []


def made():
    """The body as Tripo made it, grown to her crown (read once)."""
    if not _BODY:
        _BODY.append(tripo.Body(ID, GROWN))
    return _BODY[0]


class Gorgon(tripo.Fitted):
    """Her skeleton, its skin the body's own (tripo.Fitted), the jaw's share given by hand, the gown's skirts to its columns (the ropes
    are pieces on bones of their own)."""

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
    """The skirts, each column kin to both thighs (where the legs stride inside it, the gown is pushed, not pierced), two bones folding
    at the knee (docs/CREATURE_MODELS.md, Motion); and the ten ropes."""
    biped.long_skirts(sk, TAILS)
    hair.add(sk)


def skeleton():
    sk = biped.skeleton(J, extra=_own)
    sk.__class__ = Gorgon
    return sk


def body():
    """The mesh build.py collapses: the download's, its texture seams welded (tripo.py)."""
    return made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as her parts' capsules), each forearm's ending
    6 cm short of the wrist (its round end still reaches it), so that a blade at the wrist takes the hand, not the arm (modelGore.ts);
    and about each rope's bones, its girth there, so the ropes are struck where they lie and where they strike. The legs, whose body went
    to the gown's skirts, are a slim woman's legs within it (what keeps the cloth out, modelDrape.ts)."""
    c = tripo.clay(skeleton(), made(), skip=drape.BONES + ('thighL', 'thighR', 'shinL', 'shinR'))
    for s, x in (('L', 1.0), ('R', -1.0)):
        hip, knee, ankle = (np.array([x * J[k][0], J[k][1], J[k][2]]) for k in ('thigh', 'knee', 'ankle'))
        c.cone('thigh' + s, hip, knee, 0.075, 0.055)
        c.cone('shin' + s, knee, ankle, 0.05, 0.038)
    for p in c.prims:
        if p.bone in ('foreL', 'foreR'):
            d = p.b - p.a
            p.b = p.b - d * (0.06 / np.linalg.norm(d))
    for bone, a, b, r in hair.capsules(skeleton()):
        c.cone(bone, np.asarray(a, float), np.asarray(b, float), r, r)
    return c


EXTRA_TRIS = hair.TRIS  # of every level's: the ten ropes (medusa_gorgon_hair)


def extras(sk, body_p, body_t):
    return hair.pieces()


def spare(sk, points, owner):
    """What the collapse keeps more of: her face (the large dark eyes, the dark lips), and the long slim fingers."""
    names = np.array(sk.names)[owner]
    face = np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.04) & (points[:, 1] > 1.5) & (points[:, 1] < 1.7)
    return 0.22 * (face | np.isin(names, ['f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR']))


def mx(p):
    return (-p[0], p[1], p[2])


def _on(a, b, t):
    return np.asarray(a, float) + (np.asarray(b, float) - np.asarray(a, float)) * t


_EYES = (0.030, 1.619, 0.087), (-0.0425, 1.6205, 0.090)  # the front of the eyes the generator made, her head a little turned: "large and very dark", no light of their own
_PALM = tuple(_on(J['wrist'], J['knuckle'], 0.5) + np.array(J['palm']) * 0.025)
_CLAW = tuple(J['f1'][1])  # the dark curved nails at the long fingers' tips: "claws out like a leopard's"
_HEEL, _BALL = (J['ankle'][0], 0.0, J['heel']), (J['ball'][0], 0.0, J['ball'][2])


def _end(name):
    """A rope's knotted end: the last bone's tail, a little past it into the knot."""
    j = hair.joints(name)
    return tuple(j[-1] + (j[-1] - j[-2]) / np.linalg.norm(j[-1] - j[-2]) * 0.01)


ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYES[0]), 'eyeR': ('head', _EYES[1]),
    'muzzle': ('head', (0.0, 1.58, 0.12)),  # the nose's tip
    'mouth': ('jaw', (0.0, 1.548, 0.104)),
    'crown': ('head', J['crown']),
    'chest': ('chest', (0.0, 1.3, 0.11)),
    'palmL': ('handL', _PALM), 'palmR': ('handR', mx(_PALM)),
    'clawL': ('f1L', _CLAW), 'clawR': ('f1R', mx(_CLAW)),
    'heelL': ('footL', _HEEL), 'heelR': ('footR', mx(_HEEL)),
    'ballL': ('footL', _BALL), 'ballR': ('footR', mx(_BALL)),
    'footL': ('footL', (J['ankle'][0], 0.0, 0.0)), 'footR': ('footR', mx((J['ankle'][0], 0.0, 0.0))),
    'knotL': (hair.bones('braidL')[-1], _end('braidL')), 'knotR': (hair.bones('braidR')[-1], _end('braidR')),  # the braids' knotted ends: "like a sort of grotesque head"
    **{f'tip{k}': (hair.bones(f'tress{k}')[-1], _end(f'tress{k}')) for k in range(8)},  # the ropes' out-turned knotted ends
}

KIND = 'horror'
STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'gorgon_coil': ('knotL', 'knotR'),
    'gorgon_strike': ('knotL', 'knotR'),
    'gorgon_strike_2': ('clawR', 'clawL', 'knotL'),
    'gorgon_dance': tuple(f'tip{k}' for k in range(8)) + ('knotL', 'knotR'),
    'gorgon_dance_2': ('clawL', 'clawR'),
    'gorgon_tresses': tuple(f'tip{k}' for k in range(8)) + ('knotL', 'knotR'),
}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger', 'evade': 'run'}  # (a step aside plays the gaits, modelPlayer.ts)

PARTS = {
    'hips': ['hips'],
    'chest': ['spine', 'chest', 'clavL', 'clavR'],
    'head': ['neck', 'head'],
    'jaw': ['jaw'],
    'armL': ['armL'], 'armR': ['armR'],
    'foreL': ['foreL'], 'foreR': ['foreR'],
    'handL': ['handL', 'thL', 'f1L', 'f2L'], 'handR': ['handR', 'thR', 'f1R', 'f2R'],
    'thighL': ['thighL'], 'thighR': ['thighR'],
    'shinL': ['shinL'], 'shinR': ['shinR'],
    'footL': ['footL', 'toeL'], 'footR': ['footR', 'toeR'],
    'robe': list(drape.BONES),
    'braidL': hair.bones('braidL'), 'braidR': hair.bones('braidR'),
    'tresses': [b for r in hair.TRESSES for b in hair.bones(r)],
}
CLOTH = ('robe',)  # what a limb may press up to CLOTH_DEPTH (selfhit.py): the gown's skirts, pushed by the striding legs
SEVER = {'armL': 'kill', 'armR': 'kill', 'foreL': 'kill', 'foreR': 'kill', 'handL': 'kill', 'handR': 'kill'}
# (the machete's cut, data/bossDeathsWaking.ts: a blade's killing cut may take an arm; never the head, which the hair hangs from and goes
# on without: its death keeps the braid that crawls off alone)

CHAINS = [  # the living hair never rests: each rope its own, the braids heavier and slower. Afloat as if in water: weightless (it does
    # not sag), and a slow sway that runs down each rope, bone after bone, as the water's drift; the game's, so no change of clip breaks it
    *[{'bones': hair.bones(r), 'stiff': 60.0, 'damp': 9.0, 'weight': 0.0, 'sway': [4.0, 0.16 + 0.02 * k]} for k, r in enumerate(hair.BRAIDS)],
    *[{'bones': hair.bones(r), 'stiff': 66.0 + 3.0 * k, 'damp': 9.0, 'weight': 0.0, 'sway': [4.5, 0.19 + 0.017 * k]} for k, r in enumerate(hair.TRESSES)],
]
DRAPE = drape.record(ROWS, ROBE_Z, stiff=60.0, weight=1.0, sway=(1.0, 0.2), stretch=0.4)  # the long dark gown, hung as cloth in the game (narrower than Keziah's: stiffer, and it gives more round her stride)
FOLLOW = [(('chest', 'neck', 'head'), 3, 0.4)]

CARRY = {'chest': (-2.0, 0.0, 0.0), 'neck': (2.0, 0.0, 0.0), 'head': (-3.0, 0.0, 0.0)}  # upright and still, the chin a little raised
HANG = {'L': (0.115, -0.44, 0.07), 'R': (-0.115, -0.44, 0.07)}  # each wrist from its shoulder: the long slim arms by her sides, clear of the skirt
_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J, PUSHES)
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


def base(sk, mod=None, hang=True):
    """The carried pose: upright and composed, the feet close inside the narrow skirt, the arms by her sides, the long fingers a little
    curled, the nails out."""
    from keykit import Channels
    b = rig(sk).rest()
    b['elbowL'], b['elbowR'] = (0.6, -0.1, -0.7), (-0.6, -0.1, -0.7)
    b['wristL'], b['wristR'] = (4.0, 8.0, 10.0), (4.0, -8.0, -10.0)
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (18.0,), (18.0,), (8.0,), (8.0,)
    b['footL'], b['footR'] = np.array([0.075, J['ankle'][1], -0.03]), np.array([-0.075, J['ankle'][1], -0.03])
    b['kneeL'], b['kneeR'] = (0.15, 0.0, 1.0), (-0.15, 0.0, 1.0)
    b['footL_rot'], b['footR_rot'] = (0.0, -6.0, 0.0), (0.0, 6.0, 0.0)
    b['hair'] = np.zeros(3)
    b['float'] = np.array([1.0, 0.0, 0.0])  # the ropes afloat about her head (medusa_gorgon_hair.floated): as she is carried, wholly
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
    hair.pose(sk, ch, rot, pos)
    return rot, pos, said


def poses(sk):
    import sys
    return biped.extremes(sys.modules[__name__], sk)


def clips(sk):
    import sys
    import medusa_gorgon_clips
    return medusa_gorgon_clips.clips(sk, sys.modules[__name__])
