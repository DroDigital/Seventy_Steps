"""
The old general of Ulthar's cats (The Dream-Quest of Unknown Kadath: Carter's "venerable friend", the "old field-marshal", with "a collar of rank
around his sleek neck, and whiskers bristling at a martial angle"; The Cats of Ulthar: "no man may kill a cat"): his skeleton and what the game reads
of his body. Sheet: docs/creature_models/cats_of_ulthar.md (Phase 21 decisions; one cat stands for the clan, which comes when he calls).

His body was generated with Tripo AI (the sheet has the task) and brought unrigged (tripo_body.py --ahead x); cats_of_ulthar_body.py stands him
square, looks him ahead and weights him by region onto this module's own skeleton: a cat's four legs, each with its toes, four bones of the back so
that he can arch it, the neck his collar rides on, the skull and its jaw, two bones in each ear, seven in the tail, and his whiskers one bone a side.

The tail is keyed as he carries it: `tailup` (how far each of its seven bones points above the ground, degrees) and `tailto` (how far to his left of
straight behind him), in the world and not on the rump, so that it stands up as he sits and lies along the ground as he curls. His left is +x, he
faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import cats_of_ulthar_body as made_by
import jointed
import region_skin as rs
import tripo
from rig import Skeleton, euler, qinv, qmat, qmul, qrot

ID = 'cats_of_ulthar'
PLAN = 'jointed'
HEIGHT, RADIUS = 0.55, 0.30  # data/bodies.ts (the sheet's H / R)
TRIS = (5000, 2500, 1150)
EXTRA_TRIS = 130  # his whiskers
PAGE = 256
OWN_MATTER = True  # its page's own colour measured into the meta (build.py)
SKINS = ['base']
VIEW = (1.1, (0.0, 0.29, -0.04))
DENSITY = {'head': 2.2, 'jaw': 2.0, 'neck': 1.15, 'earL': 1.4, 'earR': 1.4, 'earbL': 1.4, 'earbR': 1.4, 'whiskL': 0.6, 'whiskR': 0.6}

J = {  # joints at rest on the body as built (standing square), metres; the limbs' the left's, the right the left mirrored
    'hips': (0.0, 0.335, -0.185), 'loin': (0.0, 0.345, -0.095), 'spine': (0.0, 0.35, -0.01), 'chest': (0.0, 0.35, 0.075), 'neck': (0.0, 0.385, 0.165),
    'head': (0.0, 0.425, 0.235), 'snout': (0.0, 0.41, 0.355), 'jaw': (0.0, 0.392, 0.272), 'chin': (0.0, 0.372, 0.342),
    'ear': (0.054, 0.492, 0.262), 'earb': (0.069, 0.522, 0.284), 'ear_tip': (0.086, 0.549, 0.31),
    'whisk': (0.042, 0.376, 0.328), 'whisk_tip': (0.095, 0.355, 0.292),
    'scap': (0.048, 0.405, 0.095), 'shoulder': (0.062, 0.300, 0.192), 'elbow': (0.060, 0.182, 0.132), 'wrist': (0.0565, 0.052, 0.181),
    'fball': (0.068, 0.02, 0.212), 'ftoe': (0.073, 0.008, 0.238),
    'thigh': (0.052, 0.305, -0.165), 'knee': (0.064, 0.185, -0.095), 'hock': (0.064, 0.098, -0.247), 'fetlock': (0.072, 0.036, -0.212),
    'hball': (0.080, 0.014, -0.182), 'htoe': (0.083, 0.007, -0.158),
    'tail': [(0.004, 0.345, -0.262), (0.020, 0.318, -0.31), (0.034, 0.289, -0.36), (0.044, 0.259, -0.405), (0.057, 0.242, -0.455), (0.076, 0.254, -0.507),
             (0.102, 0.318, -0.545), (0.113, 0.405, -0.565)],
}
TAIL = made_by.TAIL_BONES
mx = lambda p: (-p[0], p[1], p[2])  # noqa: E731


def side(s):
    """A point of the left side's, carried to side `s`."""
    return (lambda p: tuple(p)) if s == 'L' else mx


class _Shaped:
    """The body built on (cats_of_ulthar_body.shaped), as tripo.clay reads one: its points."""

    @property
    def P(self):
        return made_by.shaped()[0]


SHAPED = _Shaped()


class Cat(tripo.Fitted):
    """Its skeleton weighted to the body by region (cats_of_ulthar_body.weights)."""

    def dense(self):
        if getattr(self, '_w', None) is None:
            from scipy.spatial import cKDTree
            self._w = made_by.weights(self.names, self, SHAPED.P)
            self._near = cKDTree(SHAPED.P)
        return self._w

    @property
    def body(self):
        return SHAPED


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    sk.bone('hips', 'root', J['hips'], J['loin'])
    sk.bone('loin', 'hips', J['loin'], J['spine'])
    sk.bone('spine', 'loin', J['spine'], J['chest'], kin=('hips',))
    sk.bone('chest', 'spine', J['chest'], J['neck'], kin=('loin',))
    sk.bone('neck', 'chest', J['neck'], J['head'])
    sk.bone('head', 'neck', J['head'], J['snout'], kin=('chest',))
    sk.bone('jaw', 'head', J['jaw'], J['chin'], kin=('neck',))
    for s in 'LR':
        f = side(s)
        sk.bone('ear' + s, 'head', f(J['ear']), f(J['earb']))
        sk.bone('earb' + s, 'ear' + s, f(J['earb']), f(J['ear_tip']), kin=('head',))
        sk.bone('whisk' + s, 'head', f(J['whisk']), f(J['whisk_tip']), kin=('neck', 'jaw'))
        sk.bone('scap' + s, 'chest', f(J['scap']), f(J['shoulder']), kin=('spine', 'neck'))
        sk.bone('arm' + s, 'scap' + s, f(J['shoulder']), f(J['elbow']), kin=('chest', 'spine'))  # (a cat's upper arm lies in the skin of his chest)
        sk.bone('fore' + s, 'arm' + s, f(J['elbow']), f(J['wrist']), kin=('chest',))
        sk.bone('paw' + s, 'fore' + s, f(J['wrist']), f(J['fball']))
        sk.bone('toe' + s, 'paw' + s, f(J['fball']), f(J['ftoe']), kin=('fore' + s,))
        sk.bone('thigh' + s, 'hips', f(J['thigh']), f(J['knee']), kin=('loin', 'spine'))
        sk.bone('shin' + s, 'thigh' + s, f(J['knee']), f(J['hock']), kin=('hips', 'loin'))
        sk.bone('meta' + s, 'shin' + s, f(J['hock']), f(J['fetlock']), kin=('thigh' + s, 'hips'))  # (as he sits the cannon lies under the thigh)
        sk.bone('foot' + s, 'meta' + s, f(J['fetlock']), f(J['hball']), kin=('shin' + s,))
        sk.bone('htoe' + s, 'foot' + s, f(J['hball']), f(J['htoe']), kin=('meta' + s,))
    tail = J['tail']
    for i, name in enumerate(TAIL):
        sk.bone(name, 'hips' if i == 0 else TAIL[i - 1], tail[i], tail[i + 1], kin=('loin',) if i == 0 else ())
    sk.__class__ = Cat
    return sk


def body():
    return made_by.shaped()


def clay():
    """A capsule about what each bone holds of the body (build.py reads them as its parts' capsules)."""
    return tripo.clay(skeleton(), SHAPED, skip=('whiskL', 'whiskR'))


def extras(sk, body_p, body_t):
    """His whiskers, each side's rigid on its bone."""
    import cats_of_ulthar_whiskers as whiskers
    p, t, bones = whiskers.laid()
    return [{'points': p, 'tris': t, 'bones': bones}]


def spare(sk, points, owner):
    """What the collapse keeps more of: the face most, the ears, the paws, the collar's edges."""
    names = np.array(sk.names)[owner]
    keep = 0.12 * np.isin(names, TAIL) + 0.35 * np.isin(names, ['pawL', 'pawR', 'toeL', 'toeR', 'footL', 'footR', 'htoeL', 'htoeR'])
    keep += 0.3 * np.isin(names, ['head', 'neck', 'earL', 'earR', 'earbL', 'earbR'])
    keep[np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.27)] = 0.85
    return keep


def _bristle(p, n, bones, w):
    """The tail's fur on end: a bottle brush, thickest at its middle, and a ridge of it up along the loins."""
    k = np.zeros(len(p))
    for i, name in enumerate(TAIL):
        k += (w * (bones == name)).sum(1) * (0.45 if i == 0 else 1.0 if i < 5 else 0.75)
    back = (w * np.isin(bones, ['hips', 'loin', 'spine'])).sum(1) * rs.smooth(0.40, 0.45, p[:, 1]) * rs.smooth(0.07, 0.0, np.abs(p[:, 0]))
    return n * (0.0185 * k + 0.012 * back)[:, None]


MORPHS = {'bristle': _bristle}

_EYE = (0.0385, 0.436, 0.318)
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYE), 'eyeR': ('head', mx(_EYE)), 'nose': ('head', (0.0, 0.405, 0.356)), 'mouth': ('head', (0.0, 0.374, 0.345)),
    'fangs': ('jaw', (0.0, 0.372, 0.342)), 'crown': ('head', (0.0, 0.505, 0.27)), 'chest': ('chest', (0.0, 0.30, 0.255)), 'belly': ('spine', (0.0, 0.215, 0.0)),
    'back': ('spine', (0.0, 0.455, 0.0)), 'rump': ('hips', (0.0, 0.33, -0.285)), 'tailTip': (TAIL[-1], J['tail'][7]),
}
for _s in 'LR':
    _f = side(_s)
    ANCHORS.update({
        'hand' + _s: ('paw' + _s, _f((0.071, 0.0, 0.205))), 'foot' + _s: ('foot' + _s, _f((0.081, 0.0, -0.194))),  # what he stands on (modelSteps.ts)
        'claw' + _s: ('toe' + _s, _f((0.073, 0.008, 0.238))), 'hclaw' + _s: ('htoe' + _s, _f((0.083, 0.007, -0.158))),
        'elbow' + _s: ('fore' + _s, _f(J['elbow'])),
    })

STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'ulthar_bite': ('mouth', 'fangs'), 'ulthar_throat': ('clawL', 'clawR'), 'ulthar_cuff': ('clawL',), 'ulthar_cuff_2': ('clawR',),
    'ulthar_cuff_3': ('clawL', 'clawR', 'hclawL', 'hclawR', 'mouth'),  # all of him at once
    'ulthar_spring': ('clawL', 'clawR'), 'ulthar_leap': ('clawL', 'clawR'),
}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {  # (named as the moves' `by` names them)
    'body': ['hips', 'loin', 'tail1'],
    'chest': ['spine', 'chest', 'scapL', 'scapR'],
    'neck': ['neck'],
    'head': ['head', 'earL', 'earR', 'earbL', 'earbR', 'whiskL', 'whiskR'],
    'jaws': ['jaw'],
    'forepawL': ['armL', 'foreL', 'pawL', 'toeL'], 'forepawR': ['armR', 'foreR', 'pawR', 'toeR'],
    'hindpawL': ['thighL', 'shinL', 'metaL', 'footL', 'htoeL'], 'hindpawR': ['thighR', 'shinR', 'metaR', 'footR', 'htoeR'],
    'tail': TAIL[1:],
}
SEVER = {'head': 'kill', 'neck': 'kill'}

CHAINS = [  # what never rests: the tail, late behind every turn; the ears a little, and his whiskers
    {'bones': ['tail4', 'tail5', 'tail6', 'tail7'], 'stiff': 90.0, 'damp': 8.0, 'weight': 0.05, 'sway': [3.0, 0.6]},
    {'bones': ['earL', 'earbL'], 'stiff': 320.0, 'damp': 16.0, 'weight': 0.0, 'sway': [1.2, 1.3]},
    {'bones': ['earR', 'earbR'], 'stiff': 300.0, 'damp': 15.0, 'weight': 0.0, 'sway': [1.2, 1.1]},
]
FOLLOW = [(('chest', 'neck', 'head'), 2, 0.3)]
FOLLOW_SKIP = tuple(STRIKES)
_LIMBS = {}


def limbs(sk) -> jointed.Limbed:
    if id(sk) not in _LIMBS:
        _LIMBS[id(sk)] = jointed.Limbed(
            sk,
            trunk=['hips', 'loin', 'spine', 'chest', 'neck', 'head'],
            arms={s: ('scap' + s, 'arm' + s, 'fore' + s, 'paw' + s) for s in 'LR'},
            legs={s: ('thigh' + s, 'shin' + s, 'meta' + s, 'foot' + s) for s in 'LR'},
            digits={s: ['toe' + s] for s in 'LR'},
            free=['jaw', 'earL', 'earbL', 'earR', 'earbR', 'whiskL', 'whiskR', *TAIL],
        )
    return _LIMBS[id(sk)]


def _pole(a, b, c, back):
    """The way a limb's middle joint points at rest (off the line from its root to its end), and `back` of the way up that line: kept where it was
    made at rest, and turned out of the line, not through it, as the line swings."""
    a, b, c = (np.asarray(v, float) for v in (a, b, c))
    d = (c - a) / np.linalg.norm(c - a)
    off = (b - a) - ((b - a) @ d) * d
    return off / np.linalg.norm(off) - back * d


ELBOW = _pole(J['shoulder'], J['elbow'], J['wrist'], 0.2)  # back, behind the forearm
KNEE = _pole(J['thigh'], J['knee'], J['hock'], 0.2)  # forward, the stifle


def _lies(points):
    """How a line of joints lies: how far each piece of it points above the ground, and how far to his left of straight behind, degrees."""
    d = np.diff(np.asarray(points, float), axis=0)
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    return np.degrees(np.arcsin(d[:, 1])), np.degrees(np.arctan2(d[:, 0], -d[:, 2]))


TAIL_UP, TAIL_TO = _lies(J['tail'])


def mirror(v, s):
    return np.asarray(v, float) * ([1.0, 1.0, 1.0] if s == 'L' else [-1.0, 1.0, 1.0])


def base(sk, mod=None, hang=True):
    """The carried pose: standing square on his four paws, his mouth shut, the tail as he was made with it."""
    b = limbs(sk).rest()
    for s in 'LR':
        b['hand' + s] = mirror(J['wrist'], s)
        b['foot' + s] = mirror(J['fetlock'], s)
        b['elbow' + s] = mirror(ELBOW, s)
        b['knee' + s] = mirror(KNEE, s)
    b['tailup'], b['tailto'] = TAIL_UP.copy(), TAIL_TO.copy()
    return b


SHUT = -5.5  # degrees: the mouth was cut open a little (cats_of_ulthar_body.GAPE); the jaw is carried up on it


def yxz(q):
    """A turn as the solver's angles (rig.euler: yaw, then pitch, then roll), degrees."""
    m = qmat(q)
    return np.degrees([np.arcsin(-np.clip(m[1][2], -1.0, 1.0)), np.arctan2(m[0][2], m[2][2]), np.arctan2(m[1][0], m[1][1])])


def _tail(sk, ch):
    """The tail's seven bones turned so that each points where `tailup` and `tailto` say, with whatever turn is keyed on the bone by name."""
    up, to = np.radians(ch.v('tailup', TAIL_UP)), np.radians(ch.v('tailto', TAIL_TO))
    held = qmul(euler(*ch.v('root_rot')), euler(*ch.v('hips_rot')))
    for i, name in enumerate(TAIL):
        way = np.array([np.sin(to[i]) * np.cos(up[i]), np.sin(up[i]), -np.cos(to[i]) * np.cos(up[i])])
        turned = jointed.aim(held, limbs(sk).rest_dir[name], way)
        local = qmul(qmul(qinv(held), turned), euler(*ch.v(name)))
        ch[name] = yxz(local)
        held = qmul(held, local)


def solve(sk, ch):
    ch.add('jaw', (SHUT, 0.0, 0.0))
    _tail(sk, ch)
    return limbs(sk).solve(sk, ch)


def clips(sk):
    import sys
    import cats_of_ulthar_clips
    return cats_of_ulthar_clips.clips(sk, sys.modules[__name__])
