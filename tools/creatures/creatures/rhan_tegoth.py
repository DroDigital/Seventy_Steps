"""
Rhan-Tegoth (The Horror in the Museum: "an almost globular torso, with six long, sinuous limbs terminating in crab-like claws. From the upper
end a subsidiary globe bulged forward bubble-like"): his skeleton and what the game reads of his body. Sheet: docs/creature_models/rhan_tegoth.md
(Phase 18b).

His torso, head, limb, claw, lock, tuft of fur and hide were generated apart with Tripo AI (the sheet has the tasks) and brought unrigged
(tripo_body.py): cut and closed in rhan_tegoth_pieces.py, drawn out straight in rhan_tegoth_tubes.py, laid in rhan_tegoth_limbs.py and
rhan_tegoth_fur.py, joined in rhan_tegoth_whole.py. His bones are rhan_tegoth_rig.py's, his pose rhan_tegoth_solve.py's, his skin's own shapes
rhan_tegoth_morphs.py's, his page rhan_tegoth_paint.py's. His left is +x, he faces +z; metres.
"""

from __future__ import annotations

import sys
from types import SimpleNamespace

import numpy as np
from scipy.spatial import cKDTree

import tripo
from rig import Skeleton

import rhan_tegoth_arc as arc
import rhan_tegoth_pieces as pieces
import rhan_tegoth_rig as rig_
import rhan_tegoth_whole as whole
from rhan_tegoth_rig import EYES, FURS, GILLS, HIDE_BONES, LIMBS, LOCKS, LOCK_BONES, PROB

ID, PLAN = 'rhan_tegoth', 'jointed'
HEIGHT, RADIUS = 3.0, 1.5  # data/bodies.ts (the sheet's H / R)
TRIS = (17000, 8200, 3500)  # a named horror's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 1024
OWN_MATTER = True  # its page's own colour measured into the meta (build.py): near black, wet
SKINS = ['base']
VIEW = (4.4, (0.0, 1.45, 0.1))
FUR = list(FURS)
LOCK = [f'lock{k}{c}' for k in range(LOCKS) for c in 'abcd'[:LOCK_BONES]]
PROBS = [f'prob{i}' for i in range(PROB)]
HIDE = [f'hide{i}' for i in range(HIDE_BONES)]
CLAW = {s: ('paw' + s, 'jawA' + s, 'jawB' + s) for s in LIMBS}
SHAFT = {s: tuple(f'{s}{i}' for i in range(arc.BONES)) for s in LIMBS}
DENSITY = {'root': 0.80, 'low': 0.72, 'breast': 0.92, 'head': 1.30, **{n: 2.1 for n in EYES}, **{n: 1.6 for n in PROBS}, **{n: 1.25 for n in GILLS},
           **{b: 1.15 for s in LIMBS for b in SHAFT[s]}, **{b: 1.6 for s in LIMBS for b in CLAW[s]}, **{n: 1.7 for n in LOCK}, **{n: 1.0 for n in HIDE}, **{n: 1.3 for n in FUR}}


class RhanTegoth(tripo.Fitted):
    """His skeleton weighted to the generated points where they were laid (rhan_tegoth_whole.dense), each connected shell of the mesh by the
    points of the piece it is (`MESHED`), so that a claw by the breast or a strand of the fur never takes another's bones."""

    MESHED = True

    def dense(self):
        if getattr(self, '_w', None) is None:
            self._P, self._w, self._shell, _ = whole.dense(tuple(self.names))
            self._own = [np.flatnonzero(self._shell == k) for k in range(int(self._shell.max()) + 1)]
            self._near = [cKDTree(self._P[own]) for own in self._own]
            shells = whole.meshes()
            self._tree = cKDTree(np.concatenate([s[1] for s in shells]))
            self._of = np.repeat(np.arange(len(shells)), [len(s[1]) for s in shells])
        return self._w

    @property
    def body(self):
        self.dense()
        return SimpleNamespace(P=self._P)

    def shells(self, points, faces):
        """Which piece each point of a mesh belongs to: its whole connected shell goes to the piece most of its points lie on."""
        from scipy.sparse import coo_matrix
        from scipy.sparse.csgraph import connected_components
        faces = np.asarray(faces, int)
        a = np.concatenate([faces[:, k] for k in range(faces.shape[1])])
        b = np.concatenate([faces[:, (k + 1) % faces.shape[1]] for k in range(faces.shape[1])])
        count, label = connected_components(coo_matrix((np.ones(len(a), np.int8), (a, b)), shape=(len(points), len(points))), directed=False)
        votes = np.zeros((count, len(self._own)))
        np.add.at(votes, (label, self._of[self._tree.query(points)[1]]), 1.0)
        return votes.argmax(1)[label]

    def weights(self, points, clay=None, sigma=None, limit=4, faces=None):
        self.dense()
        points = np.asarray(points, float)
        shell = self.shells(points, faces) if faces is not None else self._of[self._tree.query(points)[1]]
        w = np.zeros((len(points), len(self.names)))
        for k in np.unique(shell):
            on = shell == k
            own = self._own[k]
            d, i = self._near[k].query(points[on], k=min(3, len(own)))
            near = 1.0 / (d.reshape(on.sum(), -1) + 0.002)
            near /= near.sum(1, keepdims=True)
            w[on] = (self._w[own[i.reshape(on.sum(), -1)]] * near[:, :, None]).sum(1)
        order = np.argsort(-w, 1)[:, :limit]
        top = np.take_along_axis(w, order, 1)
        top[top < 0.02] = 0.0
        top /= top.sum(1, keepdims=True)
        return order.astype(np.uint8), top, w.argmax(1)

    def __reduce__(self):  # (the self-hit workers read a plain skeleton: hitpool.py; the generated points stay behind)
        return (Skeleton, (), {k: v for k, v in self.__dict__.items() if k not in ('_w', '_near', '_P', '_shell', '_own', '_tree', '_of')})


def skeleton() -> Skeleton:
    sk = rig_.bones(Skeleton())
    sk.__class__ = RhanTegoth
    return sk


def body():
    """The mesh build.py takes: every piece where it stands, each a shell of its own (rhan_tegoth_whole.body)."""
    return whole.body()


twins, lighter = whole.twins, whole.lighter


def clay():
    """A capsule about what each bone holds of the body (build.py reads them as its parts' capsules)."""
    sk = skeleton()
    return tripo.clay(sk, sk.body)


def _at(p):
    return tuple(float(round(v, 4)) for v in p)


def _claw(s):
    _, tips, _, aim, palm = rig_.limb(s)
    put = lambda q: _at(rig_.paw_place(q, aim, palm, tips))  # noqa: E731
    return {'claw' + s: ('paw' + s, _at(tips)), 'palm' + s: ('paw' + s, put([0.0, 0.50, 0.16])), 'wrist' + s: ('paw' + s, put(rig_.WRIST_AT)),
            'tipA' + s: ('jawA' + s, put([0.05, 0.0, 0.11])), 'tipB' + s: ('jawB' + s, put([-0.05, 0.0, 0.11]))}


_LINE = rig_.prob_line()
ANCHORS = {  # a named point on a bone, in the rest pose
    'proboscis': (f'prob{PROB - 1}', _at(_LINE[-1])), 'snout': ('prob2', _at(_LINE[2])), 'brow': ('head', _at(pieces.head_place(np.array([0.0, 0.93, 0.15])))),
    'breast': ('breast', _at(rig_.MIDDLE + rig_.GLOBE * [0.0, 0.10, 0.99])), 'belly': ('root', _at(rig_.MIDDLE + rig_.GLOBE * [0.0, -0.45, 0.89])),
    'back': ('root', _at(rig_.MIDDLE + rig_.GLOBE * [0.0, 0.55, -0.83])), 'rump': ('low', _at(rig_.MIDDLE + rig_.GLOBE * [0.0, -0.62, -0.78])),
    **{n: (n, _at(pieces.head_place(np.asarray(pieces.EYES[i][0]) + [0.0, 0.0, pieces.EYES[i][1]]))) for i, n in enumerate(EYES)},
    **{k: v for s in LIMBS for k, v in _claw(s).items()},
    'hide': ('hide2', _at(rig_.hide_at(2))),
}

STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'rhan_suckers': ('clawfR', 'clawfL'), 'rhan_proboscis': ('proboscis', 'snout'), 'rhan_claws': ('clawfR', 'clawfL'),
    'rhan_feast': ('clawfR',), 'rhan_feast_2': ('clawfL',), 'rhan_feast_3': ('proboscis', 'snout'), 'rhan_throne': ('brow', 'breast'),
}
LOOSES = {}
STAGES = {**{n: (1, 1) for n in ('rhan_throne', 'rhan_hum', 'rhan_stomp', 'death')}, 'phase': (0, 1)}  # which half each is played in (src/data/modelStages.ts)
TURN_STEPS = [b for s in ('hL', 'hR') for b in (*SHAFT[s], *CLAW[s])]  # his hind limbs step round while a blow turns him
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}
PARTS = {
    'body': ['root', 'low', 'breast', *GILLS[2:]], 'fur': FUR, 'head': ['head', *EYES, *GILLS[:2]],
    'proboscis': PROBS, 'locks': LOCK,
    **{'limb' + s[1] + k: list(SHAFT[s]) for k, p in (('', 'f'), ('2', 'm'), ('3', 'h')) for s in (p + 'L', p + 'R')},  # (the embrace's plural `limbs` is every one)
    **{'forepaw' + s[1]: ['paw' + s] for s in ('fL', 'fR')}, **{'foreclaw' + s[1]: ['jawA' + s, 'jawB' + s] for s in ('fL', 'fR')},
    **{'claw' + s[1] + k: list(CLAW[s]) for k, p in (('2', 'm'), ('3', 'h')) for s in (p + 'L', p + 'R')},
    'meal': HIDE,
}
SEVER = {}  # (his death, data/bossDeathsDeep.ts, turns him whole to the wax he was taken for: a blade's killing cut takes nothing away)
LOOSE_PARTS = ('fur', 'locks', 'meal')
SOFT_PARTS = ('body', 'head')
SCALES = ['root', 'low', 'breast', *FUR, *PROBS]
MORPH_FACES = True
HIDES = {'away': (('meal',), 'body')}  # when he has flung it from him it is struck nowhere
CHAINS = [{'bones': [f'lock{k}c', f'lock{k}d'], 'stiff': 46.0 + 5.0 * (k % 3), 'damp': 6.0, 'weight': 0.12, 'sway': [2.4, 0.21 + 0.03 * (k % 4)]} for k in range(LOCKS)]  # the locks' ends swing of themselves
FOLLOW = [(('root_rot', 'comb'), 4, 0.8), (('look', 'combH'), 3, 0.7)]  # the coat comes round after the hide it grows on (motion.py)
CADENCE = 1.9  # the most gait cycles a second
KEYED = ('clips', 'gait', 'blows', 'feast', 'fed', 'fall', 'phase')  # the files his clips are in (rhan_tegoth_<name>.py)
_POSED, _CLIPS = {}, []


def __getattr__(name):
    if name == 'MORPHS':  # (the shapes are read off the pieces: made when the build asks)
        import rhan_tegoth_morphs
        return rhan_tegoth_morphs.TABLE
    raise AttributeError(name)


def poser(sk):
    if id(sk) not in _POSED:
        import rhan_tegoth_solve
        _POSED[id(sk)] = rhan_tegoth_solve.Poser(sk)
    return _POSED[id(sk)]


def solve(sk, ch):
    return poser(sk).solve(ch)


def base(sk=None, mod=None, hang=True):
    """The carried pose of his first half (rhan_tegoth_life.rest)."""
    import rhan_tegoth_life
    return rhan_tegoth_life.rest()


def clips(sk):
    if not _CLIPS:
        import importlib
        for name in KEYED:
            _CLIPS.extend(importlib.import_module(f'rhan_tegoth_{name}').clips(sk, sys.modules[__name__]))
    return list(_CLIPS)
