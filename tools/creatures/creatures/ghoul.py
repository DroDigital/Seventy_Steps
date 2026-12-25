"""
The ghoul (Pickman's Model): its skeleton and what the game reads of it. The sheet is in docs/CREATURE_MODELS.md ("The ghoul", and
"The ghoul remade with Tripo"). The tale's words: "roughly bipedal, had a forward slumping, and a vaguely canine cast", "a kind of unpleasant
rubberiness", "glaring red eyes", "bony claws", "the dog face with its pointed ears, bloodshot eyes, flat nose, and drooling lips", "the
scaly claws nor the mould-caked body nor the half-hooved feet".

Its body is Tripo AI's, its head turned square by hand and weighted here (ghoul_body.py); the skeleton is the ghoul's own, fitted to it:
the trunk slumped forward under a spined hump, the head thrust out low on a short neck, its jaw hinged (the maw stands open as made),
the two pointed ears; each long arm hanging to the claws, the hand's palm turned in to the thigh; each leg bent as a dog's hind leg, the
thigh to the knee before it, the shin back to the raised hock, the cannon down to the foot on its toes. Tripo stood it mid-stride, the
right leg trailing: each side's joints are read where its own limb lies (`J`). Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import jointed
import tripo
from rig import Skeleton, between, euler, qmul, qrot

import ghoul_body as made_by

ID = 'ghoul'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.87, 0.484  # data/bodies.ts: hunched, scale 2.2
TRIS = (5000, 2500, 1150)  # a jointed standard enemy's budget, its headroom used (docs/CREATURE_MODELS.md, Triangles, 2026-12-05)
PAGE = 256
OWN_MATTER = True  # its page's own colour is what the game tones it from (2026-12-24)
SKINS = ['base', 'eldritch']
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}  # its tubes opened down the back and the inner limbs (uv_seams.py)
DENSITY = {'head': 1.5, 'jaw': 1.4, 'earL': 1.3, 'earR': 1.3, 'handL': 1.2, 'handR': 1.2}  # texels to the metre, x the body's: where it is looked at

J = {  # its joints at rest, read on the body as made and squared (ghoul_body), metres
    'hips': (0.0, 0.90, -0.32), 'spine': (0.0, 1.10, -0.18), 'chest': (0.0, 1.30, -0.02), 'neck': (0.0, 1.42, 0.30), 'head': (0.0, 1.34, 0.56),
    'muzzle': (-0.01, 1.06, 0.93), 'jaw': (0.0, 1.15, 0.66), 'chin': (0.0, 0.93, 0.79),
    'gape': ((0.725, 1.125), (0.815, 0.955)),  # (z, y) twice: the line of the open mouth's corner to the lower teeth's front
    'ear_root': 1.40,
    'L': {'ear': (0.12, 1.40, 0.65), 'ear_tip': (0.214, 1.571, 0.695),
          'clav': (0.14, 1.45, 0.12), 'shoulder': (0.46, 1.38, 0.06), 'elbow': (0.69, 1.08, -0.10), 'wrist': (0.77, 0.60, 0.10), 'knuckle': (0.78, 0.36, 0.12),
          'thigh': (0.17, 0.88, -0.22), 'knee': (0.22, 0.70, 0.13), 'hock': (0.20, 0.29, -0.15), 'fetlock': (0.24, 0.08, 0.08), 'toe': (0.26, 0.0, 0.30)},
    'R': {'ear': (-0.12, 1.40, 0.68), 'ear_tip': (-0.223, 1.567, 0.725),
          'thigh': (-0.17, 0.88, -0.30), 'knee': (-0.22, 0.47, -0.38), 'hock': (-0.12, 0.30, -0.90), 'fetlock': (-0.20, 0.08, -0.68), 'toe': (-0.21, 0.0, -0.53)},
}
for _k in ('clav', 'shoulder', 'elbow', 'wrist', 'knuckle'):  # the arms hang alike: the right is the left mirrored
    J['R'][_k] = (-J['L'][_k][0], J['L'][_k][1], J['L'][_k][2])

# a finger: its knuckle and its claw's tip (the left hand; it hangs with its palm to the thigh, the claws curled in, the thumb set high)
FINGERS = {'f1': ((0.80, 0.36, 0.17), (0.70, 0.16, 0.16)), 'f2': ((0.80, 0.36, 0.11), (0.68, 0.15, 0.10)), 'f3': ((0.79, 0.37, 0.05), (0.68, 0.17, 0.04)),
           'th': ((0.70, 0.50, 0.11), (0.66, 0.30, 0.13))}
FLAT = np.array([0.015, -0.14, 0.15])  # the hand's way in the first ghoul's rest (wrist to knuckle, flat on the ground before it), which its clips' hand turns are keyed from


def mx(p):
    return (-p[0], p[1], p[2])


class Ghoul(tripo.Fitted):
    """Its own skeleton, its skin the body's as weighted here (ghoul_body.weights)."""

    def dense(self):
        if getattr(self, '_w', None) is None:
            from scipy.spatial import cKDTree
            self._w = made_by.weights(self.names, self, J)
            self._near = cKDTree(made_by.made().P)
        return self._w

    @property
    def body(self):
        return made_by.made()


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    sk.bone('hips', 'root', J['hips'], J['spine'])
    sk.bone('spine', 'hips', J['spine'], J['chest'])
    sk.bone('chest', 'spine', J['chest'], J['neck'])
    sk.bone('neck', 'chest', J['neck'], J['head'])
    sk.bone('head', 'neck', J['head'], J['muzzle'])
    sk.bone('jaw', 'head', J['jaw'], J['chin'])
    for side, f in (('L', lambda p: p), ('R', mx)):
        j = J[side]
        sk.bone('ear' + side, 'head', j['ear'], j['ear_tip'])
        sk.bone('clav' + side, 'chest', j['clav'], j['shoulder'], kin=('neck',))
        sk.bone('arm' + side, 'clav' + side, j['shoulder'], j['elbow'], kin=('chest',))
        sk.bone('fore' + side, 'arm' + side, j['elbow'], j['wrist'])
        sk.bone('hand' + side, 'fore' + side, j['wrist'], j['knuckle'])
        for name, (a, c) in FINGERS.items():
            sk.bone(name + side, 'hand' + side, f(a), f(c))
        sk.bone('thigh' + side, 'hips', j['thigh'], j['knee'], kin=('spine',))
        sk.bone('shin' + side, 'thigh' + side, j['knee'], j['hock'])
        sk.bone('hock' + side, 'shin' + side, j['hock'], j['fetlock'])
        sk.bone('hoof' + side, 'hock' + side, j['fetlock'], j['toe'])
    sk.__class__ = Ghoul
    return sk


def body():
    return made_by.made().welded()


JAW_FROM = 0.25  # the jaw's capsule begins this share of the way from its hinge to the chin: at the hinge it lay deeper in the head's


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as its parts' capsules). The jaw's starts below
    its hinge, which sits inside the skull: there a cut would have met the head's capsule before its own (the gore's part)."""
    c = tripo.clay(skeleton(), made_by.made())
    for p in c.prims:
        if p.bone == 'jaw':
            p.a = p.a + (p.b - p.a) * JAW_FROM
    return c


def spare(sk, points, owner):
    """What the collapse keeps more of: the dog's face (its red eyes, the teeth of its open maw) and the claws."""
    names = np.array(sk.names)[owner]
    face = np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.7)
    return 0.2 * (face | np.isin(names, [n + s for n in FINGERS for s in 'LR']))


ANCHORS = {  # a named point on a bone, in the rest pose (its eyes each where Tripo put them)
    'eyeL': ('head', (0.094, 1.243, 0.807)),
    'eyeR': ('head', (-0.112, 1.23, 0.81)),
    'muzzle': ('head', (-0.01, 1.06, 0.93)),
    'mouth': ('jaw', (-0.01, 1.0, 0.8)),
    'palmL': ('handL', (0.75, 0.3, 0.12)),  # the palm, over the curled claws (as far from the wrist as the first ghoul's)
    'palmR': ('handR', (-0.75, 0.3, 0.12)),
    'hoofL': ('hoofL', (0.25, 0.0, 0.18)),
    'hoofR': ('hoofR', (-0.205, 0.0, -0.61)),
    'brow': ('head', (-0.01, 1.31, 0.8)),  # where the third eye opens (the eldritch skin)
}

STRIKES = {'ghoul_snap': ('muzzle',), 'ghoul_rake': ('palmR', 'palmL'), 'ghoul_worry': ('palmR',), 'ghoul_worry_2': ('palmR',), 'ghoul_worry_3': ('muzzle',),
           'ghoul_bound': ('muzzle',)}  # what delivers each blow: one of them inside the game's hit sphere on every active frame, as the sphere goes round its arc (check.py)
LOOSES = {'ghoul_bone': 'palmR'}  # what a thing thrown leaves: that anchor is where the simulation looses its bolt, on the frame it does (check.py)

# The moves of the simulation it has no clip of its own for, and whose clip each plays: none is borrowed in silence.
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {  # what the game reads: a part's bones (a capsule is made about each from the body it holds). A part hangs from its parent by the joint at its first bone's
    # head: that joint is where it is severed, so each limb is parted where a blade would part it
    'hips': ['hips'],
    'chest': ['spine', 'chest', 'clavL', 'clavR'],
    'head': ['neck', 'head'],
    'jaw': ['jaw'],
    'earL': ['earL'], 'earR': ['earR'],
    'armL': ['armL'], 'armR': ['armR'],
    'foreL': ['foreL'], 'foreR': ['foreR'],
    'handL': ['handL', 'f1L', 'f2L', 'f3L', 'thL'], 'handR': ['handR', 'f1R', 'f2R', 'f3R', 'thR'],
    'thighL': ['thighL'], 'thighR': ['thighR'],
    'shinL': ['shinL', 'hockL', 'hoofL'], 'shinR': ['shinR', 'hockR', 'hoofR'],
}

# Where it comes apart (docs/CREATURE_MODELS.md §11): 'kill' a part a killing cut may take with all that hangs from it; 'any' a part no blow of
# its own uses, which may come off in the fight (an ear). Its hips are what the rest is cut from.
SEVER = {'chest': 'kill', 'head': 'kill', 'jaw': 'kill', 'earL': 'any', 'earR': 'any', 'armL': 'kill', 'armR': 'kill', 'foreL': 'kill', 'foreR': 'kill',
         'handL': 'kill', 'handR': 'kill', 'thighL': 'kill', 'thighR': 'kill', 'shinL': 'kill', 'shinR': 'kill'}

CHAINS = [  # what never rests: each a run of bones, how stiffly it follows, how it is damped, how heavy it hangs, its idle sway (degrees, cycles a second)
    {'bones': ['earL'], 'stiff': 160.0, 'damp': 11.0, 'weight': 0.0, 'sway': [2.0, 0.9]},
    {'bones': ['earR'], 'stiff': 150.0, 'damp': 10.0, 'weight': 0.0, 'sway': [2.6, 0.71]},
    {'bones': ['jaw'], 'stiff': 90.0, 'damp': 7.0, 'weight': 0.35, 'sway': [1.6, 1.7]},
]
FOLLOW = [  # follow-through (motion.py): the neck a little behind the chest's turn, the head behind the neck
    (('chest', 'neck', 'head'), 3, 0.5),
]


_LIMBS = {}


def _hand_turn(sk, side):
    """The turn that lays this hanging hand as the first ghoul's lay at rest, so its clips' hand turns (`hand<side>_rot`) mean what they meant."""
    i = sk.index('hand' + side)
    d = sk.head[sk.index('f2' + side)] - sk.head[i]
    flat = FLAT * ([1.0, 1.0, 1.0] if side == 'L' else [-1.0, 1.0, 1.0])
    return between(d / np.linalg.norm(d), flat / np.linalg.norm(flat))


def limbs(sk) -> jointed.Limbed:
    if id(sk) not in _LIMBS:
        _LIMBS[id(sk)] = jointed.Limbed(
            sk, trunk=['hips', 'spine', 'chest', 'neck', 'head'],
            arms={s: ('clav' + s, 'arm' + s, 'fore' + s, 'hand' + s) for s in 'LR'},
            legs={s: ('thigh' + s, 'shin' + s, 'hock' + s, 'hoof' + s) for s in 'LR'},
            digits={s: [n + s for n in FINGERS] for s in 'LR'}, free=['jaw', 'earL', 'earR'],
            hand_turn={s: _hand_turn(sk, s) for s in 'LR'},
            digit_axes={'L': ((0.0, 0.0, -1.0), (1.0, 0.0, 0.0)), 'R': ((0.0, 0.0, 1.0), (-1.0, 0.0, 0.0))})  # (the claws close in toward the thigh; they spread about the palm's way)
    return _LIMBS[id(sk)]


CARRY = {'hips': (0.0, -0.045, 0.02), 'chest': (5.0, 0.0, 0.0), 'neck': (-4.0, 0.0, 0.0), 'jaw': (-6.0, 0.0, 0.0)}  # how it carries itself: a little deeper than it was made, its maw a little closed


def _shoulder(sk, ch, s):
    """Where a shoulder's joint is for these channels: the trunk placed as jointed.py places it, then the clavicle."""
    q, p = euler(*ch.v('root_rot')), sk.head[0].copy()
    for name in ('hips', 'spine', 'chest', 'clav' + s, 'arm' + s):
        i = sk.index(name)
        p = p + qrot(q, sk.offset(i) + (ch.v('hips') if name == 'hips' else 0.0))
        if name != 'arm' + s:
            q = qmul(q, euler(*ch.v('hips_rot' if name == 'hips' else name)))
    return p


def _within(sk, ch):
    """Each hand's place brought within its arm's reach of where its shoulder now is: its clips were keyed for the first ghoul's longer arm
    (1.04 m, the shoulder 11 cm lower), and where they ask past this one's (0.94 m) it reaches toward that place as far as it goes."""
    lim = limbs(sk)
    for s in 'LR':
        at = _shoulder(sk, ch, s)
        to = ch.v('hand' + s, sk.head[sk.index('hand' + s)]) - at
        most = lim.length['arm' + s] + lim.length['fore' + s] - 0.004
        d = float(np.linalg.norm(to))
        if d > most:
            ch['hand' + s] = at + to / d * most


def solve(sk, ch):
    for name, v in CARRY.items():
        ch.add(name, v)
    _within(sk, ch)
    return limbs(sk).solve(sk, ch)


def clips(sk):
    import ghoul_clips
    import sys
    return ghoul_clips.clips(sk, sys.modules[__name__])
