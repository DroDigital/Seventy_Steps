"""
The Black Man ("The Dreams in the Witch House"): his skeleton and what the game reads of his body. The sheet is
docs/creature_models/black_man.md, his table docs/CREATURE_REVIEWS.md §6 (decided 2026-12-05). The tale's figure: "a tall, lean man of
dead black colouration ... wholly devoid of either hair or beard, and wearing as his only garment a shapeless robe of some heavy black
fabric. His feet were indistinguishable ... but he must have been shod, since there was a clicking whenever he changed position." "The
man did not speak, and bore no trace of expression on his small, regular features." So: a tall lean man, bare-headed and hairless, his
skin a flat, dead black; a small, regular face that never moves; one shapeless heavy robe from the shoulders to the ground, long in
the sleeve, the feet under it unseen; no hood, no light in his eyes, nothing in his hands.

Remade 2026-12-10: his body was generated with Tripo AI from the sheet's words (the sheet, "Remade with Tripo", has the prompt and the
task ids), rigged there as a biped and read by tripo.py, centred (Tripo's rig and body stood DX to his left) and grown to his crown;
`J` is the kit's frame read where Tripo's rig put its joints, the jaw by hand, and the robe's skirts (Tripo bound them to the legs) hung
as cloth on the garment's columns (`_skirts`), as Keziah Mason's gown; the robe Tripo made clinging let out at the trunk and the
sleeves (`_hang`, `_sleeves`). Tripo made him upright; he is carried as the clay body was. A plantigrade
biped (biped.py); his left is +x, he faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import biped_clay as anatomy
import drape
import tripo

ID = 'black_man'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.953, 0.39  # data/bodies.ts: humanoid, scale 2.17 (decided 2026-12-05: about 1.95 m)
GROWN = 1.93  # his crown: the clay body's height
DX = 0.012  # how far Tripo's rig and body stood to his left of the middle (the trunk's bones and the robe's mean), taken off
TRIS = (14000, 6800, 3000)  # a horror's budget, its headroom used (docs/CREATURE_MODELS.md, Triangles: about 14,000, 2026-12-05)
PAGE = 1024  # a horror's page (docs/CREATURE_MODELS.md, Textures: 1024 px from 2026-12-05)
OWN_MATTER = True  # its page's own colour is what the game tones it from (2026-12-24)
SKINS = ['base']
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 1.7, 'jaw': 1.4, 'handL': 1.3, 'handR': 1.3, 'f1L': 1.2, 'f1R': 1.2, 'f2L': 1.2, 'f2R': 1.2, 'thL': 1.2, 'thR': 1.2}

J = {  # the kit's joints (the left side's and the middle's), read from Tripo's rig on the body (tripo.Body.frame), centred, metres
    'hips': (0.0, 1.014, 0.021), 'spine': (0.0, 1.172, 0.019), 'chest': (0.0, 1.323, 0.041), 'neck': (0.0, 1.617, -0.019),
    'head': (0.0, 1.745, 0.034), 'crown': (0.0, 1.93, 0.063), 'clav': (0.072, 1.572, -0.026), 'shoulder': (0.173, 1.549, -0.041),
    'elbow': (0.475, 1.391, -0.034), 'wrist': (0.697, 1.333, 0.064), 'knuckle': (0.815, 1.289, 0.115),
    'f1': ((0.81, 1.297, 0.141), (0.885, 1.213, 0.192)), 'f2': ((0.821, 1.282, 0.089), (0.86, 1.197, 0.117)),
    'th': ((0.725, 1.311, 0.108), (0.781, 1.229, 0.202)), 'palm': (-0.418, -0.893, 0.168),
    'thigh': (0.083, 0.984, 0.019), 'knee': (0.102, 0.547, 0.034), 'ankle': (0.102, 0.109, -0.034), 'heel': -0.208,
    'ball': (0.109, 0.034, 0.109), 'toe': (0.109, 0.02, 0.181),
    # by hand (Tripo's rig has none): the hinge before the ears, and the small chin
    'jaw': (0.0, 1.745, 0.06), 'chin': (0.0, 1.672, 0.135),
}

# the robe's skirts, measured on the body: each row a height and its half breadths across and along, from the hips to the hem on the
# ground; hung on the drape's eight columns folding halfway (biped.long_skirts), as Keziah Mason's gown
ROWS = [(0.98, 0.165, 0.12), (0.6, 0.168, 0.122), (0.2, 0.18, 0.13), (0.04, 0.21, 0.16)]
ROBE_Z = 0.015  # the middle of the skirts, from before to behind
TOP, HEM = 0.98, 0.04  # where the skirts leave the hips, and the hem's foot
TAILS = drape.tails(ROWS, ROBE_Z, TOP, HEM)
PUSHES = drape.pushes()
_LEGS = ('hips', 'thighL', 'thighR', 'shinL', 'shinR')


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _skirts(names, body, w):
    """The robe's skirts off the legs Tripo bound them to and onto the garment's columns (drape.made's rule: each point the two columns
    either side of it by its angle, the upper bones above the fold and the lower below it), eased in from the hips; the shoes stay."""
    p = body.P
    a = np.degrees(np.arctan2(p[:, 0], p[:, 2] - ROBE_Z)) % 360.0
    r = np.hypot(p[:, 0], p[:, 2] - ROBE_Z)
    t = np.radians(a)
    ax = np.interp(np.clip(p[:, 1], ROWS[-1][0], ROWS[0][0]), [q[0] for q in ROWS][::-1], [q[1] for q in ROWS][::-1])
    az = np.interp(np.clip(p[:, 1], ROWS[-1][0], ROWS[0][0]), [q[0] for q in ROWS][::-1], [q[2] for q in ROWS][::-1])
    rr = np.hypot(ax * np.sin(t), az * np.cos(t))
    legs = w[:, [names.index(n) for n in _LEGS]].sum(1)
    cloth = (r > 0.45 * rr) & (r < 1.6 * rr) & (p[:, 1] < TOP) & (legs > 0.6)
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
    """The lower lip and the small chin (below the mouth at 1.705 m, down to the chin's foot) go to the jaw, eased at their edges."""
    p = body.P
    s = _smooth
    jaw = s(0.08, 0.11, p[:, 2]) * s(1.712, 1.7, p[:, 1]) * s(1.655, 1.668, p[:, 1]) * s(0.05, 0.035, np.abs(p[:, 0]))
    return [('head', 'jaw', jaw), ('neck', 'jaw', jaw)]


_BODY = []


EARS = 0.072, 0.3  # the skull's half breadth above the ears, and the share of what stands out past it the ears keep


def made():
    """The body as Tripo made it, grown to his crown and centred (read once); its ears pressed in to the skull (by the moon a tall
    crown over ears standing out at the eyes' band read as a hat and its brim)."""
    if not _BODY:
        b = tripo.Body(ID, GROWN)
        for a in (b.P, b.head, b.tail):
            a[:, 0] -= DX
        p = b.P
        ear = (np.abs(p[:, 0]) > EARS[0]) & (p[:, 1] > 1.755) & (p[:, 1] < 1.845) & (p[:, 2] > -0.05) & (p[:, 2] < 0.07)
        p[ear, 0] = np.sign(p[ear, 0]) * (EARS[0] + (np.abs(p[ear, 0]) - EARS[0]) * EARS[1])
        _hang(b)
        _sleeves(b)
        _BODY.append(b)
    return _BODY[0]


HUNG = 1.42, 1.0, 0.014  # the robe hung from under the arms to the hips, and how far it stands off the breast and the back between


def _hang(b):
    """The robe's body hung loose (Tripo made it cling, an hourglass at the waist): between the armpits and the hips each side of the
    trunk (by the share of it the arms and the head do not hold: Tripo gave some of the robe's sides there to the thighs) is let out to the straight line from the one to the other, and a little more off the breast and the back, eased at both ends."""
    p = b.P
    limbs = [n for n in b.names if n[2:].startswith(('Upperarm', 'Forearm', 'Elbow', 'Hand', 'Pinky', 'Ring', 'Mid', 'Index', 'Thumb'))]
    idx = np.array([b.names.index(n) for n in limbs + ['Head', 'FacialBone', 'NeckTwist01', 'NeckTwist02']])
    trunk = (p[:, 1] > HUNG[1] - 0.04) & (p[:, 1] < HUNG[0] + 0.12)
    held = 1.0 - (b.SW * np.isin(b.SI, idx)).sum(1)[trunk] / b.SW[trunk].sum(1)  # the share of each point the trunk holds
    q = p[trunk]
    mine = held > 0.5  # (the envelope read of what the trunk holds)
    a = np.arctan2(q[:, 0], q[:, 2] - ROBE_Z)
    r = np.hypot(q[:, 0], q[:, 2] - ROBE_Z)
    ys, ts = np.arange(HUNG[1], HUNG[0] + 0.001, 0.02), np.radians(np.arange(-180, 180, 15))
    yi = np.round((q[:, 1] - ys[0]) / 0.02).astype(int)  # (above and below the band, none: its rows read their own heights)
    ti = np.round((a - ts[0]) / np.radians(15)).astype(int) % len(ts)
    env = np.zeros((len(ys), len(ts)))
    for i in range(len(ys)):
        for j in range(len(ts)):
            s = mine & (yi == i) & (np.abs(((a - ts[j] + np.pi) % (2 * np.pi)) - np.pi) < np.radians(15))
            env[i, j] = np.percentile(r[s], 97) if s.sum() > 4 else np.nan
    env = np.where(np.isnan(env), np.nanmean(env, 1, keepdims=True), env)
    env = (np.roll(env, 1, 1) + 2 * env + np.roll(env, -1, 1)) / 4  # (smoothed round)
    line = env[0] + (env[-1] - env[0]) * ((ys - ys[0]) / (ys[-1] - ys[0]))[:, None]
    ease = _smooth(HUNG[1], HUNG[1] + 0.12, ys) * _smooth(HUNG[0] + 0.1, HUNG[0] - 0.08, ys)
    want = np.maximum(env, line) + HUNG[2] * ease[:, None]
    # each point out by its height's and angle's share, read between the rows and the columns, eased off above and below the band
    fy = np.clip((q[:, 1] - ys[0]) / 0.02, 0, len(ys) - 1.001)
    ft = ((a - ts[0]) / np.radians(15)) % len(ts)
    i0, j0 = fy.astype(int), ft.astype(int) % len(ts)
    u, v = fy - i0, ft - ft.astype(int)
    grow = want / env
    g = ((1 - u) * (1 - v) * grow[i0, j0] + (1 - u) * v * grow[i0, (j0 + 1) % len(ts)] + u * (1 - v) * grow[i0 + 1, j0]
         + u * v * grow[i0 + 1, (j0 + 1) % len(ts)])
    g = 1.0 + (g - 1.0) * _smooth(HUNG[1] - 0.04, HUNG[1], q[:, 1]) * _smooth(HUNG[0] + 0.12, HUNG[0] - 0.02, q[:, 1]) * held
    q[:, 0] *= g
    q[:, 2] = ROBE_Z + (q[:, 2] - ROBE_Z) * g
    p[trunk] = q


SLEEVE = 0.022, 0.03  # how far the sleeves stand off the arm at the elbow, and at the cuff


def _sleeves(b):
    """The sleeves let out (Tripo made them cling to a thin arm): each point of the arm out from the bones' line by more from the
    shoulder to the cuff, which stops at the wrist."""
    p = b.P
    for s, m in (('L', 1.0), ('R', -1.0)):
        sh, el, wr, kn = (np.array([m * J[k][0], J[k][1], J[k][2]]) for k in ('shoulder', 'elbow', 'wrist', 'knuckle'))
        arm = b.owned(*(f'{s}_{n}' for n in ('Upperarm', 'UpperarmTwist01', 'UpperarmTwist02', 'Forearm', 'ForearmTwist01',
                                             'ForearmTwist02', 'ElbowShareBone', 'Hand')))
        q = p[arm]
        hand = (kn - wr) / np.linalg.norm(kn - wr)
        cuff = _smooth(0.0, -0.025, (q - wr) @ hand)
        feet, ramps = [], []
        for a, c, d0, d1 in ((sh, el, SLEEVE[0] * 0.6, SLEEVE[0]), (el, wr, SLEEVE[0], SLEEVE[1])):
            d = c - a
            t = np.clip((q - a) @ d / (d @ d), 0.0, 1.0)
            feet.append(a + np.outer(t, d))
            ramps.append((d0 + (d1 - d0) * t) * (_smooth(0.0, 0.3, t) if a is sh else 1.0))
        bend = (el - sh) / np.linalg.norm(el - sh) + (wr - el) / np.linalg.norm(wr - el)
        w = _smooth(-0.04, 0.04, (q - el) @ (bend / np.linalg.norm(bend)))  # the forearm's share, eased across the elbow
        axis = feet[0] * (1 - w)[:, None] + feet[1] * w[:, None]
        out = ramps[0] * (1 - w) + ramps[1] * w
        away = (q - axis) / np.maximum(np.linalg.norm(q - axis, axis=1), 1e-6)[:, None]
        p[arm] = q + away * (out * cuff)[:, None]


class Messenger(tripo.Fitted):
    """His skeleton, its skin the body's own (tripo.Fitted), the jaw's share given by hand and the robe's skirts to its columns."""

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


def _cloth(sk):
    """The skirts, each kin to both thighs: where the legs stride inside the robe, it is pushed, not pierced."""
    biped.long_skirts(sk, TAILS)  # (each two bones, folding at the knee: docs/CREATURE_MODELS.md, Motion)


def skeleton():
    sk = biped.skeleton(J, extra=_cloth)
    sk.__class__ = Messenger
    return sk


def body():
    """The mesh build.py collapses: the download's, its texture seams welded (tripo.py)."""
    return made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as its parts' capsules); but the legs, whose body
    went to the robe's skirts, are a lean man's legs within it (what keeps the cloth out, modelDrape.ts), and the feet plain shoes
    (Tripo bound the robe's hem to them too, and a capsule about all they held was 12 cm about)."""
    sk = skeleton()
    c = tripo.clay(sk, made(), skip=drape.BONES + ('thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR', 'toeL', 'toeR'))
    for s, x in (('L', 1.0), ('R', -1.0)):
        hip, knee, ankle, ball, toe = (np.array([x * J[k][0], J[k][1], J[k][2]]) for k in ('thigh', 'knee', 'ankle', 'ball', 'toe'))
        c.cone('thigh' + s, hip, knee, 0.075, 0.055)
        c.cone('shin' + s, knee, ankle, 0.05, 0.04)
        c.cone('foot' + s, ankle, ball, 0.045, 0.04)
        c.cone('toe' + s, ball, toe, 0.035, 0.03)
    for p in c.prims:  # the trunk as it is seen and struck: the robe's breadth (the 70th part of a flat trunk's points fell well within it)
        if p.bone in TRUNK:
            low, p.ra = TRUNK[p.bone]
            p.rb = p.ra
            if low is not None:
                p.a = np.array([0.0, low, ROBE_Z])
    return c


TRUNK = {'hips': (0.86, 0.16), 'spine': (None, 0.15), 'chest': (None, 0.15)}  # each trunk bone's capsule: from how low, how broad (the
# robe's half breadth measured on the body, hung loose: 0.165 m at the hips, 0.15 to 0.16 at the waist and the chest); the hips' carried
# down over the robe at the thighs, as the clay body's was


def spare(sk, points, owner):
    """What the collapse keeps more of (mesh_ops.decimate): the small face, and the long fingers."""
    names = np.array(sk.names)[owner]
    face = np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.08) & (points[:, 1] < 1.84) & (np.abs(points[:, 0]) < 0.07)
    return 0.2 * (face | np.isin(names, ['f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR']))


def mx(p):
    return (-p[0], p[1], p[2])


_EYE = (0.03, 1.798, 0.109)  # Tripo's eye bones (their mean, centred)
_PALM = np.array(J['wrist']) + (np.array(J['knuckle']) - np.array(J['wrist'])) * 0.5 + np.array(anatomy.frame_of(J, 'L')[2]) * 0.02
_BACK = np.array(J['wrist']) + (np.array(J['knuckle']) - np.array(J['wrist'])) * 0.55 - np.array(anatomy.frame_of(J, 'L')[2]) * 0.02
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYE),
    'eyeR': ('head', mx(_EYE)),
    'muzzle': ('head', (0.0, 1.755, 0.16)),  # the face's foremost point, the nose's tip
    'mouth': ('jaw', (0.0, 1.705, 0.14)),
    'brow': ('head', (0.0, 1.81, 0.15)),
    'palmL': ('handL', tuple(_PALM)),
    'palmR': ('handR', mx(_PALM)),
    'backR': ('handR', mx(_BACK)),  # the back of the right hand: what his sweep strikes with
    'heelL': ('footL', (J['ankle'][0], 0.0, J['heel'])),
    'heelR': ('footR', mx((J['ankle'][0], 0.0, J['heel']))),
    'ballL': ('footL', (J['ball'][0], 0.0, J['ball'][2])),
    'ballR': ('footR', mx((J['ball'][0], 0.0, J['ball'][2]))),
    'footL': ('footL', (J['ankle'][0] + 0.004, 0.0, 0.03)),
    'footR': ('footR', mx((J['ankle'][0] + 0.004, 0.0, 0.03))),
}

KIND = 'horror'
STRIKES = {'blackman_choke': ('palmL', 'palmR'), 'blackman_seize': ('palmL', 'palmR'), 'blackman_strike': ('backR', 'palmR'),
           'blackman_stride': ('palmL', 'palmR')}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger', 'evade': 'run'}

PARTS = {
    'hips': ['hips'],
    'robe': list(drape.BONES),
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
CLOTH = ('robe',)  # what a limb may press up to CLOTH_DEPTH (selfhit.py): the robe's skirts, pushed by the striding legs

SEVER = {}  # (he is never wounded: his death takes him into the dark, data/bossDeathsWaking.ts)

CHAINS = []  # (what never rests is his robe, hung as cloth: DRAPE)
DRAPE = drape.record(ROWS, ROBE_Z, stiff=46.0, weight=1.2, sway=(0.6, 0.16))  # the heavy skirts of the robe, slow
FOLLOW = [  # follow-through (motion.py): the neck a little behind the chest's turn, the head behind the neck
    (('chest', 'neck', 'head'), 3, 0.5),
]

CARRY = {'hips': (0.0, 0.0, 0.0), 'hips_rot': (0.0, 0.0, 0.0), 'spine': (0.0, 0.0, 0.0), 'chest': (1.0, 0.0, 0.0), 'neck': (2.0, 0.0, 0.0),
         'head': (-3.0, 0.0, 0.0), 'jaw': (0.0, 0.0, 0.0), 'clavL': (0.0, 0.0, -2.0), 'clavR': (0.0, 0.0, 2.0)}  # upright and still: the
# clay body's carriage (the chest a degree forward, the neck on, the regard level), the shoulders let down a little

_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J, PUSHES)
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


HANG = {'L': (0.08, -0.575, 0.05), 'R': (-0.08, -0.575, 0.05)}  # each wrist from its shoulder: the arms hanging straight at his sides, the
# loose sleeves at rest on the robe's sides, the hands a little before the hips (bent at the elbow, they bowed out and the hands hooked in)


def base(sk, mod=None, hang=True):
    """The carried pose: upright, the feet a little apart, the arms down at his sides, the long hands open and still."""
    from keykit import Channels
    b = rig(sk).rest()
    b['elbowL'], b['elbowR'] = (0.8, 0.0, -0.6), (-0.8, 0.0, -0.6)
    b['wristL'], b['wristR'] = (4.0, 0.0, 0.0), (4.0, 0.0, 0.0)
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (10.0,), (10.0,), (6.0,), (6.0,)
    b['footL'], b['footR'] = np.array([0.11, J['ankle'][1], J['ankle'][2]]), np.array([-0.11, J['ankle'][1], J['ankle'][2]])
    b['kneeL'], b['kneeR'] = (0.15, 0.0, 1.0), (-0.15, 0.0, 1.0)
    b['footL_rot'], b['footR_rot'] = (0.0, -5.0, 0.0), (0.0, 5.0, 0.0)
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
    import black_man_clips
    return black_man_clips.clips(sk, sys.modules[__name__])
