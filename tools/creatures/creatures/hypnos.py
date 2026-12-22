"""
Hypnos ("Hypnos"): his skeleton and what the game reads of his body. The sheet is docs/creature_models/hypnos.md, his table
docs/CREATURE_REVIEWS.md §62 (decided 2026-12-22, Phase 16c: "Build Hypnos as the tale's friend"). The tale's man: "his slight black-clad
body a strange rigidity", a face "oval and actually beautiful", "touches of grey in the thick, waving hair and small full beard which
had once been of the deepest raven black", a brow "white as the marble of Pentelicus", "a faun's statue out of antique Hellas, dug from a
temple's ruins and brought somehow to life", "immense, sunken, and wildly luminous black eyes"; and at the end "a godlike head ... young
with the youth that is outside time ... curved, smiling lips, Olympian brow, and dense locks waving and poppy-crowned".

His body and his head were generated with Tripo AI apart, and one poppy; hypnos_body.py joins them, hypnos_hands.py, hypnos_mouth.py and
hypnos_crown.py draw the hands, the parted lips and the crown, hypnos_skin.py binds them to the bones, hypnos_face.py moves the face,
hypnos_paint.py lays his two pages. Two carriages: the sleeper, upright and still, and from half his life the hunted man, his head
thrust forward between raised shoulders. A plantigrade biped (biped.py); his left is +x, he faces +z; metres.
"""

from __future__ import annotations

from types import SimpleNamespace

import numpy as np

import biped
import drape
import hypnos_body
import hypnos_crown
import hypnos_fingers
import hypnos_room
import hypnos_hair
import hypnos_skin
import tripo
from hypnos_face import MORPHS, SHADES  # noqa: F401
from rig import Skeleton, euler, qinv, qmul, qrot, slerp

ID = 'hypnos'
PLAN = 'jointed'
HEIGHT, RADIUS = 2.07, 0.414  # data/bodies.ts
TRIS = (14000, 6800, 3000)
EXTRA_TRIS = 1024  # the eight poppies
PAGE = 1024
KIND = 'horror'
OWN_MATTER = True
SKINS = ['base', 'white']  # the second is his own after half his life, turned to by the shape `whiten` (TURN)
TURN = {'page': 'white', 'morph': 'whiten', 'from': (0.094, 1.918, 0.084), 'reach': 0.28}  # out from the temples
SEAMS = {  # where each part's skin is opened for the page
    'head': (0, 0, -1), 'body': (0, 0, -1), 'coat': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0),
    'foreR': (0.9, -0.42, 0), 'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0),
}

_F = hypnos_fingers.hypnos_hands
_two = lambda a, b: tuple(tuple(float(v) for v in (np.array(_F.line(a)[k]) + np.array(_F.line(b)[k])) / 2) for k in (0, 3))  # noqa: E731
J = {  # the kit's joints (the left side's and the middle's), metres: Tripo's rig's, the head's and the jaw's by the head set on it
    'hips': (0.0, 1.044, 0.018), 'spine': (0.0, 1.113, 0.020), 'chest': (0.0, 1.230, 0.012), 'neck': (0.0, 1.610, -0.002),
    'head': (0.0, 1.794, 0.002), 'crown': (0.0, 2.000, 0.0), 'jaw': (0.0, 1.820, 0.036), 'chin': (0.0, 1.722, 0.156),
    'clav': (0.054, 1.551, -0.028), 'shoulder': (0.164, 1.536, -0.028), 'elbow': (0.227, 1.214, -0.036), 'wrist': (0.227, 0.970, 0.017),
    'knuckle': (0.243, 0.864, 0.053), 'f1': _two('in', 'mi'), 'f2': _two('ri', 'pi'),
    'th': (_F.line('th')[0], tuple(float(v) for v in _F.line('th')[3])), 'palm': (-0.969, -0.190, -0.161),
    'thigh': (0.093, 0.957, 0.004), 'knee': (0.093, 0.528, 0.004), 'ankle': (0.090, 0.121, -0.043), 'heel': -0.109,
    'ball': (0.133, 0.043, 0.067), 'toe': (0.133, 0.026, 0.146),
}

ROWS, ROBE_Z, TAILS = hypnos_skin.ROWS, hypnos_skin.ROBE_Z, hypnos_skin.TAILS
PUSHES = drape.pushes()
HEAD = ('neck', 'head', 'jaw', *hypnos_hair.BEARDS, *(n + k for n in hypnos_hair.LOCKS for k in ('', '2')))
_LOCKS = [n + k for n in hypnos_hair.LOCKS for k in ('', '2')]
DENSITY = {  # the page's texels go to the face, then the hands and the flowers; the black cloth asks for few
    'head': 2.3, 'jaw': 2.1, 'neck': 1.1, 'collar': 0.9, **{n: 1.5 for n in hypnos_hair.BEARDS}, **{n: 1.1 for n in _LOCKS},
    **{b: 1.5 for s in 'LR' for b in ('hand' + s, *hypnos_fingers.bones(s))}, **{b: 1.35 for b in hypnos_crown.BONES},
    **{b: 0.65 for b in ('hips', 'spine', 'chest', 'clavL', 'clavR')}, **{b: 0.55 for b in drape.BONES},
    **{b + s: 0.65 for b in ('arm', 'fore', 'foot', 'toe') for s in 'LR'}, **{b + s: 0.42 for b in ('thigh', 'shin') for s in 'LR'},
}


class Sleeper(Skeleton):
    """His skeleton; its skin the joined body's, bound shell by shell (hypnos_skin.py): the weights are asked for with the mesh's faces."""

    MESHED = True

    def dense(self):
        """The joined body's own weights (N, bones), for the capsules."""
        if getattr(self, '_w', None) is None:
            P, T, _ = hypnos_body.joined()
            self._w = hypnos_skin.weights(self.names, P, T)
        return self._w

    def weights(self, points, clay=None, sigma=None, limit=4, faces=None):
        w = hypnos_skin.weights(self.names, points, faces)
        order = np.argsort(-w, 1)[:, :limit]
        top = np.take_along_axis(w, order, 1)
        top[top < 0.02] = 0.0
        top /= top.sum(1, keepdims=True)
        return order.astype(np.uint8), top, w.argmax(1)

    def __reduce__(self):  # (the self-hit workers read a plain skeleton: hitpool.py)
        return (Skeleton, (), {k: v for k, v in self.__dict__.items() if k != '_w'})


def _own(sk):
    biped.long_skirts(sk, TAILS)
    sk.bone('collar', 'chest', J['neck'], (0.0, 1.70, 0.0), kin=('neck', 'clavL', 'clavR'))
    hypnos_fingers.add(sk)
    hypnos_hair.bones(sk)


def skeleton():
    sk = biped.skeleton(J, extra=_own)
    sk.__class__ = Sleeper
    return sk


def body():
    """The joined body, so moved that the builder's smoothing gives it back as it was drawn."""
    P, T, _ = hypnos_body.joined()
    return hypnos_body.sharpened(P, T), T


def extras(sk, body_p, body_t):
    """The poppies."""
    return hypnos_crown.extras(sk)


_BARE = (*drape.BONES, *hypnos_crown.BONES, *HEAD[3:], 'collar', *(d + s for d in biped.DIGITS for s in 'LR'),
         *(b + s for b in ('th3', 'in3', 'mi3', 'ri3', 'pi3') for s in 'LR'))


def clay():
    """No clay: a capsule about what each bone holds of the joined body (build.py reads them as his parts' capsules); the cloth, the locks
    and the poppies have none."""
    sk = skeleton()
    c = tripo.clay(sk, SimpleNamespace(P=hypnos_body.joined()[0]), skip=_BARE)
    for i, name in enumerate(hypnos_crown.BONES[:1]):  # (the crown's one: what the ring of his poppies is loosed from)
        at, axes, size = hypnos_crown.frame(i)
        c.cone(name, at, at + axes[2] * 0.03, 0.04, 0.04)
    return c


def mx(p):
    return (-p[0], p[1], p[2])


_PALM = tuple(float(v) for v in (np.array(J['wrist']) + np.array(J['knuckle'])) / 2 + np.array(J['palm']) * 0.018)
_EYE = (0.0514, 1.880, 0.139)
_HEEL, _BALL, _FOOT = (J['ankle'][0], 0.0, J['heel']), (J['ball'][0], 0.0, J['ball'][2]), (J['ankle'][0] + 0.01, 0.0, 0.02)
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyes': ('head', (0.0, 1.880, 0.150)),
    'eyeL': ('head', _EYE), 'eyeR': ('head', mx(_EYE)),
    'brow': ('head', (0.0, 1.9325, 0.152)),
    'crown': ('head', (0.0, 2.030, 0.010)),
    'mouth': ('head', (0.0, 1.779, 0.176)),
    'muzzle': ('head', (0.0, 1.8275, 0.201)),  # the face's foremost point, the nose (the name the game's halo and turn read)
    'palmL': ('handL', _PALM), 'palmR': ('handR', mx(_PALM)),
    'tipL': ('in3L', tuple(float(v) for v in _F.line('in')[3])), 'tipR': ('in3R', mx(tuple(float(v) for v in _F.line('in')[3]))),
    'neck': ('neck', (0.0, hypnos_body.FOOT, 0.0)),  # the neck's foot: what the head stands on when it is all that is left
    'heelL': ('footL', _HEEL), 'heelR': ('footR', mx(_HEEL)),
    'ballL': ('footL', _BALL), 'ballR': ('footR', mx(_BALL)),
    'footL': ('footL', _FOOT), 'footR': ('footR', mx(_FOOT)),
    **hypnos_hair.tips(),
}

PARTS = {
    'head': list(HEAD),  # kept with the crown when the rest of him falls away (data/bossDeaths.ts)
    'crown': list(hypnos_crown.BONES),
    'body': ['hips', 'spine', 'chest', 'collar', 'clavL', 'clavR'],
    'coat': list(drape.BONES),
    'armL': ['armL'], 'armR': ['armR'],
    'foreL': ['foreL'], 'foreR': ['foreR'],
    'handL': ['handL', *(d + 'L' for d in biped.DIGITS), *hypnos_fingers.bones('L')],
    'handR': ['handR', *(d + 'R' for d in biped.DIGITS), *hypnos_fingers.bones('R')],
    'thighL': ['thighL'], 'thighR': ['thighR'],
    'shinL': ['shinL'], 'shinR': ['shinR'],
    'footL': ['footL', 'toeL'], 'footR': ['footR', 'toeR'],
}
SEVER = {}
CLOTH = ('coat',)  # what a limb may press (selfhit.py): the coat's skirts
LOOSE_PARTS = ('crown',)  # the poppies lie in the hair and nod against it
STRIKES = {'hypnos_poppy': ('crown',), 'hypnos_abyss_burst': ('eyes',)}  # no limb of his strikes: these two go out in a ring about him (check.py)
LOOSES = {}  # nor any bolt: his shafts of light run from him in the game's own line, which his brow is brought down to
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}
CHAINS = hypnos_hair.CHAINS
DRAPE = drape.record(ROWS, ROBE_Z, stiff=34.0, weight=0.8, sway=(1.4, 0.16), stretch=0.4)  # (at 0.25 the ring, short and narrow, drew its
# columns over one another as he ran: a knee lifted one, and it dragged the next two across under him)
FOLLOW = [  # follow-through (motion.py): the neck a little behind the chest's turn, the head behind the neck
    (('chest', 'neck', 'head'), 4, 0.5),
]
STAGES = {'phase': (0, 1), 'arrive': (0, 0), 'hypnos_slumber': (0, 0), 'hypnos_crown': (0, 0), 'hypnos_hours': (0, 0),
          'hypnos_ray': (1, 1), 'hypnos_ray_2': (1, 1), 'hypnos_circle': (1, 1), 'hypnos_abyss': (1, 1), 'hypnos_abyss_burst': (1, 1)}
STAGE = [0]  # the phase whose carriage `base` and `solve` read (dr_munoz_clips.staged)

CARRIED = (  # how each phase carries him (degrees; the hips in metres)
    # the sleeper: a statue's ease, the weight a little on his right leg, the head set level on a long neck and inclined a hair
    {'hips': (-0.008, -0.008, 0.0), 'hips_rot': (0.0, 0.0, 1.6), 'spine': (-1.0, 0.0, -1.0), 'chest': (-1.0, 0.0, -1.4), 'neck': (3.0, 0.0, 0.6),
     'head': (0.0, 0.0, 1.8), 'jaw': (0.0, 0.0, 0.0), 'clavL': (0.0, 0.0, 0.0), 'clavR': (0.0, 0.0, 0.0)},
    # the hunted man: the knees given, the trunk bowed over them, the shoulders drawn up about the ears, the head thrust forward and low
    {'hips': (0.0, -0.045, -0.03), 'hips_rot': (7.0, 0.0, 0.0), 'spine': (8.0, 2.0, 0.0), 'chest': (9.0, 3.0, 0.0), 'neck': (13.0, -2.0, 0.0),
     'head': (-24.0, -3.0, 0.0), 'jaw': (3.0, 0.0, 0.0), 'clavL': (0.0, 0.0, 9.0), 'clavR': (0.0, 0.0, -7.0)},
)
FACED = (  # and the face he wears in it: the shapes' weights
    {'lids': 0.45, 'wide': 0.0, 'hollow': 0.0, 'whiten': 0.0, 'fear': 0.0, 'round': 0.0, 'brow': 0.0, 'furl': 0.0, 'breath': 0.0},
    {'lids': 0.0, 'wide': 0.75, 'hollow': 1.0, 'whiten': 1.0, 'fear': 0.55, 'round': 0.0, 'brow': 0.6, 'furl': 0.0, 'breath': 0.0},
)
HUNG = (  # each wrist from its shoulder
    {'L': (0.092, -0.545, 0.070), 'R': (-0.090, -0.548, 0.060)},  # hanging, a little off the coat
    {'L': (0.020, -0.300, 0.320), 'R': (-0.035, -0.355, 0.285)},  # half up before him, the left the higher
)
HANDS = ((-4.0, 2.0, 4.0, 2.0), (-14.0, -8.0, -4.0, 9.0))  # each phase's fingers (the left's closing, the right's), thumbs and spread


class Carriage(dict):
    """His carriage (the kit's `CARRY`) as the phase in hand has it (`STAGE`); between the two, his change of phase, a share of each."""

    def items(self):
        k = min(1.0, max(0.0, float(STAGE[0])))
        return {n: np.asarray(v, float) + (np.asarray(CARRIED[1][n], float) - np.asarray(v, float)) * k for n, v in CARRIED[0].items()}.items()


class Hang(dict):
    """Where each wrist hangs from its shoulder (the kit's `HANG`), as the phase in hand has it."""

    def __getitem__(self, s):
        return HUNG[int(round(STAGE[0]))][s]


CARRY, HANG = Carriage(CARRIED[0]), Hang(HUNG[0])
_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J, PUSHES)
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


def base(sk, mod=None, hang=True, stage=None):
    """The carried pose of a phase (`stage`, else the one being made: `STAGE`)."""
    from keykit import Channels
    k = int(STAGE[0]) if stage is None else int(stage)
    was, STAGE[0] = STAGE[0], k
    try:
        b = rig(sk).rest()
        left, right, thumb, fan = HANDS[k]
        b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (left,), (right,), (thumb,), (thumb,)
        for s, m in (('L', 1.0), ('R', -1.0)):
            b['fingers' + s], b['spread' + s] = np.zeros(4), np.array([fan])
            b['elbow' + s] = (0.55 * m, 0.0, -0.8) if k == 0 else (0.85 * m, -0.55, -0.45)
            b['wrist' + s] = (0.0, 0.0, 0.0) if k == 0 else (-22.0, 0.0, -12.0 * m)
            b['knee' + s] = (0.14 * m, 0.0, 1.0)
        b['footL'], b['footR'] = np.array([0.098, J['ankle'][1], -0.012]), np.array([-0.092, J['ankle'][1], -0.052])
        b['footL_rot'], b['footR_rot'] = (0.0, 9.0, 0.0), (0.0, -6.0, 0.0)
        if k:
            b['footL'], b['footR'] = np.array([0.112, J['ankle'][1], 0.030]), np.array([-0.118, J['ankle'][1], -0.125])
            b['footL_rot'], b['footR_rot'] = (0.0, 5.0, 0.0), (0.0, -16.0, 0.0)
        for name, v in FACED[k].items():
            b['morph_' + name] = np.array([float(v)])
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
    """A clip's first layer (dr_munoz_clips.staged): the phase its frame is in, for whatever reads his carriage after it."""
    STAGE[0] = float(ch.v('stage', (STAGE[0],))[0])


def _set_down(sk, ch, rot, pos):
    """The head let down from the body it stood on (his fall): by `down` (0..1) the neck's joint from where the trunk carries it to the
    place `down_at` in the world, turned to `down_rot`."""
    share = float(np.asarray(ch.v('down', (0.0,))).ravel()[0])
    if share <= 0.0:
        return
    wq, wp = sk.world(rot, pos)
    c, n = sk.index('chest'), sk.index('neck')
    at = wp[n] + (ch.v('down_at') - wp[n]) * share
    turned = slerp(wq[n], euler(*ch.v('down_rot')), min(1.0, share * 1.5))
    rot['neck'] = qmul(qinv(wq[c]), turned)
    pos['neck'] = qrot(qinv(wq[c]), at - wp[c]) - sk.offset(n)


FLOOR = 0.014  # how near the ground the coat's hem may come


def _between(a, b):
    """The least turn that takes the way `a` to the way `b`."""
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
    q = np.append(np.cross(a, b), 1.0 + a @ b)
    return q / np.linalg.norm(q)


def _reached(at, along, out):
    """Where a length of cloth from `at` ends that would end `along` it: above the ground, or lying on it, drawn `out` over it."""
    end = at + along
    if end[1] >= FLOOR:
        return end
    long_, drop = np.linalg.norm(along), max(at[1] - FLOOR, 0.0)
    return np.array([at[0], at[1] - min(drop, long_), at[2]]) + out * np.sqrt(max(long_ ** 2 - drop ** 2, 0.0))


def _pooled(sk, rot, pos):
    """The coat's skirts when he is down on his knees or crushed near to them: what would hang through the ground lies out on it round
    him, each of its columns from its fold or from its hem."""
    wq, wp = sk.world(rot, pos)
    h = sk.index('hips')
    if wp[h][1] > J['hips'][1] - 0.25:  # (standing: the hem is off the ground)
        return
    for (name, top, _), hem in zip(TAILS, DRAPE['hems']):
        a, b = sk.index(name), sk.index(name + '2')
        out = qrot(wq[h], np.array([top[0], 0.0, top[2] - J['hips'][2]]))
        out = np.array([out[0], 0.0, out[2]]) / np.hypot(out[0], out[2])
        fold = _reached(wp[a], qrot(wq[a], sk.head[b] - sk.head[a]), out)
        upper = qmul(_between(qrot(wq[a], sk.head[b] - sk.head[a]), fold - wp[a]), wq[a])
        along = qrot(wq[b], np.asarray(hem) - sk.head[b])
        lower = qmul(_between(along, _reached(fold, along, out) - fold), wq[b])
        rot[name], rot[name + '2'] = qmul(qinv(wq[h]), upper), qmul(qinv(upper), lower)


def posed(sk, ch):
    """The body by its rig and the fingers joint by joint, as they are keyed: what a pose is made with (hypnos_ways.py). A hand laid somewhere
    by a frame already cleared would be sent the deeper the further it was held off."""
    rot, pos, said = rig(sk).solve(sk, ch, CARRY)
    hypnos_fingers.solve(sk, ch, rot, J['palm'])
    return rot, pos, said


def solve(sk, ch):
    """A frame as it is drawn: posed, his arms kept off the rest of him (hypnos_room.py), the collar giving with half the neck's bend, the
    locks of the nape lying out over it."""
    rot, pos, said = posed(sk, hypnos_room.cleared(sk, ch, lambda c: posed(sk, c)))
    hypnos_hair.lifted(rot)
    if 'neck' in rot:
        rot['collar'] = slerp(np.array([0.0, 0.0, 0.0, 1.0]), rot['neck'], 0.58)
    _pooled(sk, rot, pos)
    _set_down(sk, ch, rot, pos)
    return rot, pos, said


def poses(sk):
    import sys
    return biped.extremes(sys.modules[__name__], sk)


def clips(sk):
    import sys
    import hypnos_clips
    return hypnos_clips.clips(sk, sys.modules[__name__])
