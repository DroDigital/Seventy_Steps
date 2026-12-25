"""
The eldritch serpent man ("The Haunter of the Dark": "the serpent-men of Valusia"): its skeleton and what the game reads of its body. The sheet is
docs/creature_models/serpent_man.md ("Its eldritch form"). The author, 2026-12-24, of the hooded coil built in code that stood here: "the serpent man eldritch
looks crude/bad"; of its remaking: "only from the tale"; and they asked whether it would "still be looking like an ordinary cobra". It does not, and has no hood: the
tale's one word is taken whole, a man's scaled trunk and two long arms, a serpent's neck and head, and under the cloth at its waist no legs but one heavy
tail, which he goes on.

Its body and its texture are Tripo AI's (serpent_man_eldritch_body.py); serpent_man_eldritch_skin.py weights it onto this skeleton;
serpent_man_eldritch_lie.py lays the tail, on every frame, along the ground from wherever the hips are; serpent_man_eldritch_pieces.py has the cloth's hanging
end and the forked tongue. It shares the standing body's moves, each keyed anew on this one, and the names the game reads of both: `mouth`, `muzzle`, `brow`,
`throat`, `eyes`. No legs and no prints: he slides. His left is +x, he faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import jointed
import serpent_man_eldritch_body as made_by
import serpent_man_eldritch_lie as lie
import serpent_man_eldritch_pieces as pieces
import serpent_man_eldritch_poses as poses
import serpent_man_eldritch_skin as skin
import tripo
from hands_facing import Hands
from keykit import Channels
from rig import Skeleton, euler, qinv, qmul, qrot, quat
from serpent_man_eldritch_body import at

ID = 'serpent_man_eldritch'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.65, 0.55  # the eldritch form's (data/entities/lesser.ts: its variant's size)
OVER = 0.12  # its crown over that, upright and at rest (data: its variant's `model.over`)
EXTRA_TRIS = pieces.TRIS
TRIS = (9000 + EXTRA_TRIS, 4000 + EXTRA_TRIS, 1700 + EXTRA_TRIS)
PAGE = 512
OWN_MATTER = True  # its page's own colour measured into the meta (build.py)
SKINS = ['base']
DENSITY = {'head': 1.7, 'jaw': 1.7, 'handL': 1.1, 'handR': 1.1, 'neck': 1.15, 'nape': 1.15, 'chest': 1.1}
SPARE_FIRST = 2.2
FAINT = 0.05  # the mouth's reds keep entries of their own on the page, apart from the eyes' (paint.py `to_palette`)
DIGITS = ('f1', 'f2', 'f3', 'th')

READ_J = {  # its joints, read on the body as generated (its two sides are not alike), metres
    'hips': (-0.018, 1.27, 0.37), 'spine': (-0.018, 1.44, 0.40), 'chest': (-0.018, 1.62, 0.385), 'neck': (-0.018, 1.87, 0.37), 'nape': (-0.015, 2.02, 0.385),
    'head': (0.0, 2.165, 0.46), 'snout': (0.0, 2.10, 0.82), 'jaw': (0.0, 2.125, 0.60), 'chin': (0.0, 2.05, 0.79),
    'L': {'clav': (0.07, 1.86, 0.36), 'shoulder': (0.255, 1.815, 0.345), 'elbow': (0.575, 1.635, 0.355), 'wrist': (0.725, 1.42, 0.565), 'knuckle': (0.790, 1.325, 0.590),
          'f1': ((0.807, 1.325, 0.605), (0.786, 1.133, 0.577)), 'f2': ((0.785, 1.325, 0.635), (0.771, 1.199, 0.629)), 'f3': ((0.765, 1.325, 0.530), (0.723, 1.244, 0.517)),
          'th': ((0.715, 1.370, 0.640), (0.693, 1.285, 0.658)), 'palm': (-0.80, -0.58, -0.12)},
    'R': {'clav': (-0.11, 1.86, 0.36), 'shoulder': (-0.290, 1.815, 0.345), 'elbow': (-0.600, 1.650, 0.350), 'wrist': (-0.735, 1.44, 0.600), 'knuckle': (-0.785, 1.325, 0.700),
          'f1': ((-0.805, 1.320, 0.700), (-0.794, 1.135, 0.696)), 'f2': ((-0.775, 1.320, 0.745), (-0.741, 1.201, 0.693)), 'f3': ((-0.797, 1.320, 0.650), (-0.795, 1.238, 0.647)),
          'th': ((-0.700, 1.365, 0.755), (-0.692, 1.267, 0.735)), 'palm': (0.68, -0.61, -0.39)},
}


def _placed(v):
    if isinstance(v, dict):
        return {n: (np.asarray(p, float) if n == 'palm' else _placed(p)) for n, p in v.items()}
    return tuple(_placed(p) for p in v) if isinstance(v[0], tuple) else at(v)


J = {n: _placed(v) for n, v in READ_J.items()}
J.update({n: J['L'][n] for n in ('shoulder', 'elbow', 'wrist')})  # (biped_blow.arm reads an arm's length there)
TAIL = lie.NAMES


class Valusian(tripo.Fitted):
    """Its skeleton, weighted to the body by region (serpent_man_eldritch_skin.py)."""

    def dense(self):
        if getattr(self, '_w', None) is None:
            from scipy.spatial import cKDTree
            P, T, n = made_by.joined()
            self._w = skin.weights(self, P, T, n)
            self._near = cKDTree(P)
        return self._w

    def weights(self, points, clay=None, sigma=None, limit=4):
        """As tripo.Fitted's, but for the lips, which lie together: each point there is told by its side of their line."""
        order, top, _ = super().weights(points, limit=limit)
        full = np.zeros((len(points), len(self.names)))
        np.add.at(full, (np.repeat(np.arange(len(points)), order.shape[1]), order.reshape(-1)), top.reshape(-1))
        q, jaw = made_by.back(points), self.index('jaw')
        by_lips = (q[:, 2] > made_by.HINGE - 0.02) & (np.abs(q[:, 1] - made_by.lips(q[:, 2])) < 0.03) & (np.abs(q[:, 0]) < 0.2)
        share = skin.jaw_share(q)
        rest = full.copy()
        rest[:, jaw] = 0.0
        lone = rest.sum(1) < 1e-6
        rest[lone, self.index('head')] = 1.0
        rest *= ((1.0 - share) / rest.sum(1))[:, None]
        rest[:, jaw] = share
        full = np.where(by_lips[:, None], rest, full)
        order = np.argsort(-full, 1)[:, :limit]
        top = np.take_along_axis(full, order, 1)
        return order.astype(np.uint8), top / top.sum(1, keepdims=True), full.argmax(1)

    @property
    def body(self):
        return _Whole()

    def __reduce__(self):  # (the self-hit workers read a plain skeleton: hitpool.py)
        return (Skeleton, (), {k: v for k, v in self.__dict__.items() if k not in ('_w', '_near')})


class _Whole:
    """The body built on, as tripo.clay reads one: its points."""

    @property
    def P(self):
        return made_by.joined()[0]


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    trunk = ('hips', 'spine', 'chest', 'neck', 'nape', 'head', 'snout')
    for up, name, on in zip(('root', *trunk), trunk, trunk[1:]):
        sk.bone(name, up, J[name], J[on])
    sk.bone('jaw', 'head', J['jaw'], J['chin'], kin=('nape', 'neck'))
    sk.bone('tongue', 'jaw', *pieces.TONGUE_BONE, kin=('head',))
    for s in 'LR':
        j = J[s]
        sk.bone('clav' + s, 'chest', j['clav'], j['shoulder'], kin=('neck', 'spine'))
        sk.bone('arm' + s, 'clav' + s, j['shoulder'], j['elbow'], kin=('chest',))
        sk.bone('fore' + s, 'arm' + s, j['elbow'], j['wrist'])
        sk.bone('hand' + s, 'fore' + s, j['wrist'], j['knuckle'])
        for d in DIGITS:
            sk.bone(d + s, 'hand' + s, *j[d], kin=tuple(o + s for o in DIGITS if o != d))
    for up, name, (a, b) in zip(('hips', *pieces.CLOTH), pieces.CLOTH, pieces.CLOTH_BONES):
        sk.bone(name, up, a, b, kin=('hips', *TAIL[:5]))
    lie.bones(sk)
    sk.__class__ = Valusian
    return sk


def body():
    P, T, _ = made_by.joined()
    return P, T


def clay():
    """A capsule about what each bone holds of the body."""
    return tripo.clay(skeleton(), _Whole(), skip=('tongue', *pieces.CLOTH))


def extras(sk, body_p, body_t):
    return pieces.made()


def spare(sk, points, owner):
    """What the collapse keeps more of: the face, the lips, the claws."""
    names = np.array(sk.names)[owner]
    face = np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.16)
    return 0.45 * face + 0.35 * np.isin(names, [d + s for d in DIGITS for s in 'LR'])


def _eye(x):
    return tuple(at((0.112, 2.188, 0.675) if x > 0 else (-0.090, 2.178, 0.700)))


ANCHORS = {  # a named point on a bone, in the rest pose: the names the standing body's moves read (serpent_man.py), and its own
    'eyeL': ('head', _eye(1)), 'eyeR': ('head', _eye(-1)), 'eyes': ('head', tuple(at((0.0, 2.19, 0.72)))), 'brow': ('head', tuple(at((0.0, 2.27, 0.60)))),
    'muzzle': ('head', tuple(at((0.0, 2.09, 0.82)))), 'mouth': ('jaw', tuple(at((0.0, 2.06, 0.80)))), 'throat': ('neck', tuple(at((-0.015, 1.96, 0.47)))),
    'palmL': ('handL', tuple(0.4 * J['L']['wrist'] + 0.6 * J['L']['knuckle'] + 0.02 * J['L']['palm'])),
    'palmR': ('handR', tuple(0.4 * J['R']['wrist'] + 0.6 * J['R']['knuckle'] + 0.02 * J['R']['palm'])),
    'clawL': ('f1L', tuple(J['L']['f1'][1])), 'clawR': ('f1R', tuple(J['R']['f1'][1])),
    'belly': ('spine', tuple(at((-0.018, 1.48, 0.54)))), 'tailTip': (TAIL[-1], tuple(lie.JOINTS[-1])),
}
STRIKES = {'valusia_nip': ('mouth', 'muzzle'), 'valusia_butt': ('brow', 'muzzle'), 'valusia_weave': ('throat', 'mouth', 'muzzle'),
           'valusia_weave_2': ('mouth', 'muzzle')}
LOOSES = {}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger', 'evade': 'run'}

PARTS = {
    'body': ['root', 'hips', 'spine', 'chest', *pieces.CLOTH],
    'neck': ['neck', 'nape'], 'head': ['head'], 'jaw': ['jaw', 'tongue'],
    'armL': ['clavL', 'armL', 'foreL'], 'armR': ['clavR', 'armR', 'foreR'],
    'handL': ['handL', *[d + 'L' for d in DIGITS]], 'handR': ['handR', *[d + 'R' for d in DIGITS]],
    'coil': list(TAIL[:-6]), 'tail': list(TAIL[-6:]),
}
SEVER = {'neck': 'kill', 'tail': 'kill', 'armL': 'kill', 'armR': 'kill', 'handL': 'kill', 'handR': 'kill'}  # the serpent's head or its tail, an arm or its hand (not the jaw: a blade there meets the head)
LOOSE_PARTS = ()
CLOTH = ('body',)
CHAINS = [{'bones': list(pieces.CLOTH), 'stiff': 42.0, 'damp': 7.0, 'weight': 0.8, 'sway': [2.0, 0.23]}]  # the cloth's hanging end
EASED = list(pieces.CLOTH)  # (easeturns.py: where it slides off the coil it lay on)
FOLLOW = [(('chest', 'neck', 'nape', 'head'), 3, 0.5)]  # the head behind the trunk's turn, as a snake's
_RIGS = {}


class Rig:
    """The trunk, the neck and the arms by jointed.py, each hand then turned to its facing (hands_facing.py), and the tail laid from the hips."""

    def __init__(self, sk):
        self.limbs = jointed.Limbed(sk, trunk=['hips', 'spine', 'chest', 'neck', 'nape', 'head'],
                                    arms={s: tuple(b + s for b in ('clav', 'arm', 'fore', 'hand')) for s in 'LR'}, legs={}, free=['jaw', 'tongue'])
        self.hands = Hands(sk, *(J['L'][n] for n in ('wrist', 'knuckle', 'palm')), right=tuple(J['R'][n] for n in ('wrist', 'knuckle', 'palm')))
        self.hinge = {s: self._hinge(s) for s in 'LR'}
        self.stood = None  # the chest as he is carried

    @staticmethod
    def _hinge(s):
        """The axis a hand's digits close about: across its palm."""
        j = J[s]
        axis = np.cross(j['knuckle'] - j['wrist'], j['palm'])
        return axis / np.linalg.norm(axis)

    def _chest(self, sk, ch):
        """Where the chest is and how it is turned in the pose `ch` makes."""
        q, p = np.array([0.0, 0.0, 0.0, 1.0]), np.zeros(3)
        for name in ('root', 'hips', 'spine', 'chest'):
            p = p + qrot(q, sk.offset(sk.index(name)) + (ch.v('hips') if name == 'hips' else 0.0))
            q = qmul(q, euler(*ch.v({'root': 'root_rot', 'hips': 'hips_rot'}.get(name, name))))
        return q, p

    def _carried(self, sk, ch):
        """`ch` with the hands gone with the chest, as far as `hold` says (1: where they are keyed is where they are when he stands as he is carried)."""
        hold = float(ch.v('hold', (1.0,))[0])
        if hold <= 0.0:
            return ch
        if self.stood is None:
            self.stood = self._chest(sk, Channels({k: np.asarray(v, float) for k, v in base(sk).items()}))
        (q0, p0), (q, p) = self.stood, self._chest(sk, ch)
        turn = qmul(q, qinv(q0))
        out = Channels(ch)
        for s in 'LR':
            at, face, pole = ch.v('hand' + s), ch.v('face' + s), ch.v('elbow' + s)
            out['hand' + s] = at + (p + qrot(turn, at - p0) - at) * hold
            out['face' + s] = np.concatenate([face[:3] + (qrot(turn, face[:3]) - face[:3]) * hold, face[3:] + (qrot(turn, face[3:]) - face[3:]) * hold])
            out['elbow' + s] = pole + (qrot(turn, pole) - pole) * hold
        return out

    def solve(self, sk, ch):
        put = self._carried(sk, ch)
        rot, pos, said = self.limbs.solve(sk, put)
        for s in 'LR':
            self.hands.set(s, put.v('face' + s), rot)
            curl, spread = float(ch.v('curl' + s, (0.0,))[0]), float(ch.v('spread' + s, (0.0,))[0])
            for d, share, fan in (('f1', 1.0, 0.0), ('f2', 0.95, 0.7), ('f3', 1.0, -0.9), ('th', 0.7, 1.2)):
                rot[d + s] = qmul(quat(J[s]['palm'], fan * spread * (1.0 if s == 'L' else -1.0)), quat(self.hinge[s], curl * share))
        pos['tongue'] = pieces.TONGUE_WAY * float(ch.v('flick')[0])
        whole, share = lie.laid(sk, rot, pos, ch)
        pieces.hung(sk, rot, pos, whole, share)
        return rot, pos, said


def rig(sk):
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = Rig(sk)
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


CARRY = {}


def base(sk, mod=None, hang=True):
    """The carried pose: reared up out of its coil, the long arms held before it with the claws hanging, the head level."""
    b = limbs(sk).rest()
    b.update(hips=(0.0, 0.0, 0.0), hips_rot=(0.0, 0.0, 0.0), spine=(-3.0, 0.0, 0.0), chest=(5.0, 0.0, 0.0), neck=(-4.0, 0.0, 0.0), nape=(2.0, 0.0, 0.0),
             head=(0.0, 0.0, 0.0), jaw=(0.0, 0.0, 0.0), tongue=(0.0, 0.0, 0.0))
    b.update(poses.arms('hang'))
    b['handL'], b['handR'] = b['handL'] + [0.0, 0.015, -0.015], b['handR'] + [0.0, -0.015, 0.02]  # (never the one the other's mirror)
    b['hold'], b['flick'] = np.array([1.0]), np.zeros(3)
    b.update(lie.rest())
    return b


def solve(sk, ch):
    return rig(sk).solve(sk, ch)


def clips(sk):
    import sys
    import serpent_man_eldritch_clips
    return serpent_man_eldritch_clips.clips(sk, sys.modules[__name__])
