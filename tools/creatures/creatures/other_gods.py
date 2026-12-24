"""
The Other Gods (`public/creatures/models/other_gods.s7m`; The Dream-Quest of Unknown Kadath: "the gigantic ultimate gods, the blind,
voiceless, tenebrous, mindless Other Gods whose soul and messenger is the crawling chaos Nyarlathotep", who "dance slowly, awkwardly, and
absurdly"): its skeleton and what the game reads of its body. How it is posed: other_gods_pose.py; how it moves: other_gods_clips.py, its
blows other_gods_blows.py, its coming, its change and its fall other_gods_fall.py. Sheet: docs/creature_models/other_gods.md (one of them,
come down on Hatheg-Kla: a sack of wet black hide on two stumps with feet far too large, four long arms that hang, a crown of feelers, and
nothing anywhere that it could see with).

Its body, the sleeve of its arms and its paw were generated with Tripo AI (the sheet has the tasks) and brought unrigged;
other_gods_flesh.py joins them and other_gods_body.py weights them. The skeleton is the module's own: a trunk of eight from the hips to
the snout's end, two legs of four, five masses of hide that hang on it, four arms of six with a paw of two, twelve feelers of three.
Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import other_gods_body as made_by
import other_gods_flesh as flesh
import other_gods_limbs as parts
import tripo
from rig import Skeleton

ID = 'other_gods'
PLAN = 'soft'
KIND = 'horror'
HEIGHT, RADIUS = 5.4, 1.32  # data/bodies.ts (the sheet's H / R)
OVER = 0.9  # its bow stands over its height, and the crown over that
TRIS = (17000, 8200, 3500)
PAGE = 1024
OWN_MATTER = True  # its page's own colour measured into the meta
SKINS = ['base']
VIEW = (7.4, (0.0, 2.8, 0.3))
WAYS = {'unwrap': 'own'}  # other_gods_uv.py

TRUNK = made_by.TRUNK
HANGS = tuple(made_by.HANGS)
ARM_BONES = [b for a in parts.ARMS for b in (*parts.bones(a), *parts.paw(a))]
FEEL_BONES = [b for i in range(parts.FEELERS) for b in parts.feeler_bones(i)]
DENSITY = {'snout': 1.2, 'tip': 1.25, 't5': 1.1, 'hips': 0.85, 't1': 0.9, 'back': 0.8, 'rump': 0.8,
           **{b + s: 1.25 for s in 'LR' for b in ('foot', 'toes')}, **{b: 1.35 for a in parts.ARMS for b in parts.paw(a)}, **{b: 0.6 for b in FEEL_BONES}}


class _Shaped:
    """The skin as tripo.clay reads one: its points."""

    @property
    def P(self):
        return flesh.shaped()[0]


SHAPED = _Shaped()


class Sack(tripo.Fitted):
    """Its skeleton, weighted by place (other_gods_body.weights)."""

    def dense(self):
        if getattr(self, '_w', None) is None:
            self._w = made_by.weights(self.names, SHAPED.P)
        return self._w

    def weights(self, points, clay=None, sigma=None, limit=4):
        w = made_by.weights(self.names, np.asarray(points, float).reshape(-1, 3))
        order = np.argsort(-w, 1)[:, :limit]
        top = np.take_along_axis(w, order, 1)
        top[top < 0.02] = 0.0
        top /= np.maximum(top.sum(1, keepdims=True), 1e-9)
        return order.astype(np.uint8), top, w.argmax(1)

    def __reduce__(self):  # (the self-hit workers read a plain skeleton: hitpool.py)
        return (Skeleton, (), {k: v for k, v in self.__dict__.items() if k != '_w'})


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    at = np.concatenate([made_by.SACK, parts.NECK])
    for i, b in enumerate(TRUNK):
        sk.bone(b, 'root' if i == 0 else TRUNK[i - 1], tuple(at[i]), tuple(at[i + 1]))
    for b, (c, _, on, _) in made_by.HANGS.items():
        c = np.array(c)
        top = c + [0.0, 0.55, -0.25 * np.sign(c[2]) if abs(c[2]) > 0.5 else 0.0]  # (each hangs from above its middle, and from nearer the body's)
        sk.bone(b, on, tuple(top), tuple(c))
    for s, m in (('L', 1.0), ('R', -1.0)):
        up = 'hips'
        chain = [np.array(made_by.LEG[b]) * [m, 1.0, 1.0] for b in made_by.LEG] + [np.array(made_by.TOE) * [m, 1.0, 1.0]]
        for i, b in enumerate(made_by.LEG):
            sk.bone(b + s, up, tuple(chain[i]), tuple(chain[i + 1]))
            up = b + s
    for a in parts.ARMS:
        j = parts.rest(a)
        for i, b in enumerate(parts.bones(a)):
            sk.bone(b, ('t2' if a in 'RL' else 't1') if i == 0 else parts.bones(a)[i - 1], tuple(j[i]), tuple(j[i + 1]))
        sk.bone('paw' + a, parts.bones(a)[-1], tuple(j[-1]), tuple(flesh.of_paw(a, np.array([0.0, 0.26, 0.0]))))
        sk.bone('pad' + a, 'paw' + a, tuple(flesh.of_paw(a, np.array([0.0, 0.26, 0.02]))), tuple(flesh.of_paw(a, np.array([0.0, 0.02, -0.02]))))
    for i in range(parts.FEELERS):
        j = parts.feeler(i, flesh.off_body)
        on = TRUNK[4 + int(parts._FEEL[i][0])]
        for k, b in enumerate(parts.feeler_bones(i)):
            sk.bone(b, on if k == 0 else parts.feeler_bones(i)[k - 1], tuple(j[k]), tuple(j[k + 1]))
    sk.__class__ = Sack
    return sk


def body():
    """The mesh build.py collapses: the one skin."""
    return flesh.shaped()


def few(target):
    import other_gods_mesh
    return other_gods_mesh.few(target)


def unwrap(points, tris):
    import other_gods_uv
    return other_gods_uv.unwrap(points, tris)


def clay():
    """A capsule about what each bone holds: the body's fitted to its skin, an arm's of its girth there, a paw's of its own."""
    sk = skeleton()
    c = tripo.clay(sk, SHAPED, skip=tuple(ARM_BONES + FEEL_BONES + ['root', *HANGS]))
    for a in parts.ARMS:
        j, n = parts.rest(a), parts.BONES
        for i, b in enumerate(parts.bones(a)):
            c.cone(b, j[i], j[i + 1], float(parts.girth(a, i / n)), float(parts.girth(a, (i + 1) / n)))
        r = 0.19 * parts.paw_long(a)
        for b, up, low in (('paw' + a, 0.42, 0.28), ('pad' + a, 0.24, 0.17)):
            c.cone(b, flesh.of_paw(a, np.array([0.0, up, 0.0])), flesh.of_paw(a, np.array([0.0, low, -0.01])), r, r)
    return c


# --- what the game reads ---

def _anchors():
    out = {
        'crown': ('t5', tuple(parts.neck_at(1.35)[0] + 0.45 * parts.neck_at(1.35)[2])),
        'gaze': ('snout', tuple(parts.NECK[3] + [0.0, 0.20, 0.35])),
        'snout': ('tip', tuple(parts.NECK[5])),
        'chest': ('t2', (0.0, 3.0, 0.95)),
        'belly': ('t1', (0.0, 2.1, 1.30)),
        'back': ('t2', (0.0, 3.2, -1.25)),
        'rump': ('hips', (0.0, 1.9, -1.25)),
    }
    for s, m in (('L', 1.0), ('R', -1.0)):
        out['sole' + s] = ('foot' + s, (0.90 * m, 0.0, 0.05))
        out['ball' + s] = ('toes' + s, (0.90 * m, 0.0, 0.70))
        out['heel' + s] = ('foot' + s, (0.90 * m, 0.0, -0.60))
    for a in parts.ARMS:
        out['paw' + a] = ('paw' + a, tuple(flesh.of_paw(a, np.array([0.0, 0.26, 0.0]))))
        out['pad' + a] = ('pad' + a, tuple(flesh.of_paw(a, np.array([0.0, 0.06, -0.02]))))
        out['fore' + a] = (parts.bones(a)[-1], tuple(parts.rest(a)[-2]))
    return {k: (b, tuple(round(float(v), 5) for v in at)) for k, (b, at) in out.items()}


ANCHORS = _anchors()  # a named point on a bone, in the rest pose
PARTS = {
    'body': ['root', 'hips', 'rump', 't1', 'belly'],
    'chest': ['t2', 'flankL', 'flankR', 'back'],
    'trunk': ['t3', 't4', 't5'],
    'snout': ['snout', 'tip'],
    **{'leg' + s: ['thigh' + s, 'shin' + s] for s in 'LR'},
    **{'foot' + s: ['foot' + s, 'toes' + s] for s in 'LR'},
    **{'arm' + a: parts.bones(a) for a in parts.ARMS},
    **{'paw' + a: parts.paw(a) for a in parts.ARMS},
    'crown': FEEL_BONES,
}
SOFT_PARTS = ('body', 'chest', 'trunk', 'legL', 'legR', *('arm' + a for a in parts.ARMS), *('paw' + a for a in parts.ARMS))
LOOSE_PARTS = ('crown',)  # twelve thin feelers: whether one passes into the neck is not seen
SCALES = ['hips', 't1', 't2', 't3', 'tip']  # it breathes, and its breath goes out at the blunt end of it
STRIKES = {  # what each blow strikes with, inside the game's hit sphere on every frame it is open (check.py)
    'othergods_smite': ('pawR', 'padR', 'foreR'), 'othergods_smite_2': ('pawL', 'padL', 'foreL'),
    'othergods_fall': ('crown', 'back', 'rump', 'chest', 'belly', 'ballL', 'ballR', 'heelL', 'heelR'),  # (all of it, whichever is ahead as it turns over)
    'othergods_eclipse': tuple(p + a for p in ('paw', 'pad', 'fore') for a in parts.ARMS),
}
LOOSES = {}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}
CHAINS = []  # (its arms, its feelers and its hide hang and swing in the clips: other_gods_rope.py)
CADENCE = 1.9
RUN = (1.6, 2.5)
SEVER = {}  # (its death is its own, data/bossDeathsDeep.ts: it goes whole; no blade parts it)


def solve(sk, ch):
    import other_gods_pose
    return other_gods_pose.solve(sk, ch)


_CLIPS = []


def clips(sk):
    """All it does (other_gods_dance.Act): each worked out once, across the cores."""
    if not _CLIPS:
        import other_gods_blows
        import other_gods_clips
        import other_gods_dance
        import other_gods_fall
        _CLIPS.extend(other_gods_dance.baked([*other_gods_clips.acts(), *other_gods_blows.acts(), *other_gods_fall.acts()]))
    return list(_CLIPS)
