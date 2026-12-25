"""
Hastur, the King in Yellow (The Whisperer in Darkness names him; Chambers' The King in Yellow gives him his tattered mantle, the Pallid Mask and the Sign): his
skeleton and what the game reads of his body. Sheet: docs/creature_models/hastur.md (Phase 18c).

There is nobody in the mantle. The robe with its hood, the torn cloth of the tatters, the sleeve, the hand, the face and the clasp were
generated apart with Tripo AI (the sheet has the tasks) and brought unrigged (tripo_body.py): cut and placed in hastur_cut.py and hastur_robe.py,
the tatters in hastur_strips.py, joined in hastur_whole.py. His bones are hastur_rig.py's, how his cloth falls hastur_cloth.py's, his pose
hastur_solve.py's, his skin's own shapes hastur_morphs.py's, his page hastur_paint.py's. His left is +x, he faces +z; metres.
"""

from __future__ import annotations

import sys
from types import SimpleNamespace

import numpy as np
from scipy.spatial import cKDTree

import tripo
from rig import Skeleton

import hastur_charts
import hastur_rig as rig_
import hastur_whole as whole

ID, PLAN = 'hastur', 'jointed'
HEIGHT, RADIUS = 7.2, 1.76  # data/bodies.ts (the sheet's H / R)
TRIS = (18000, 8700, 3700)  # a great old one's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 1024
KIND = 'horror'
OWN_MATTER = True  # its page's own colour measured into the meta (build.py): dull cloth
SKINS = ['base']
VIEW = (9.6, (0.0, 3.5, -0.2))
LINED = True  # there is nobody in it: what is seen in the sleeves, the hood and the hem is their own dark inside
COLUMNS = [b for row in rig_.NAMES['c'] for b in row]
LONGS = [b for row in rig_.NAMES['s'] for b in row]
SHORTS = [b for row in rig_.NAMES['t'] for b in row]
HOODS = list(rig_.HOODS)
FINGER = {s: [f'f{k}{j}{s}' for k in range(rig_.FINGERS) for j in 'ab'] for s in 'LR'}
DENSITY = {**{b: 0.62 for b in COLUMNS}, 'chest': 0.85, 'hood': 0.95, **{n: 0.95 for n in HOODS}, 'dark': 0.45, 'face': 2.2, 'sign': 3.4, **{b: 0.95 for b in LONGS}, **{b: 0.95 for b in SHORTS},
           **{b + s: 0.80 for b in ('arm', 'fore', 'cuff0', 'cuff1') for s in 'LR'}, **{b: 1.35 for s in 'LR' for b in ('palm' + s, *FINGER[s])}, **{n: 0.62 for n in rig_.INNER}, 'light': 0.6}


class Hastur(tripo.Fitted):
    """His skeleton weighted to the generated points where they were laid (hastur_whole.dense), each connected shell of the mesh by the points of the
    piece it is (`MESHED`), so that a tatter never takes the bones of the mantle under it."""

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
            if k == 0 and faces is not None:  # (the robe: a point beside the cut is carried as its own side's cloth is, never as the other's)
                w[on] = self._robe(points[on], (np.cumsum(on) - 1)[faces[on[faces[:, 0]]]])
            else:
                w[on] = _between(self._w[own], self._near[k], points[on])
        order = np.argsort(-w, 1)[:, :limit]
        top = np.take_along_axis(w, order, 1)
        top[top < 0.02] = 0.0
        top /= top.sum(1, keepdims=True)
        return order.astype(np.uint8), top, w.argmax(1)

    def _robe(self, points, faces):
        side, mine = whole.sides(points, faces), whole.mantle()[2]
        own = self._own[0]
        out = np.zeros((len(points), len(self.names)))
        for s in (-1.0, 0.0, 1.0):
            on = side == s
            like = np.flatnonzero(mine != -s) if s else np.arange(len(own))
            out[on] = _between(self._w[own[like]], cKDTree(self._P[own[like]]), points[on])
        return out

    def __reduce__(self):  # (the self-hit workers read a plain skeleton: hitpool.py; the generated points stay behind)
        return (Skeleton, (), {k: v for k, v in self.__dict__.items() if k not in ('_w', '_near', '_P', '_shell', '_own', '_tree', '_of')})


def _between(shares, tree, points):
    """What carries each point, from the three nearest that are known."""
    d, i = tree.query(points, k=min(3, len(shares)))
    near = 1.0 / (d.reshape(len(points), -1) ** 2 + 1e-5)
    near /= near.sum(1, keepdims=True)
    return (shares[i.reshape(len(points), -1)] * near[:, :, None]).sum(1)


def skeleton() -> Skeleton:
    sk = rig_.bones(Skeleton())
    sk.__class__ = Hastur
    # what hangs may stray from its solved turn by the more, the less there is of it below (it is most of what the file holds)
    stray = {'s': (0.45, 0.5, 0.6, 0.8, 1.0, 1.3, 1.6, 2.0), 't': (0.8, 1.2, 1.8), 'c': (0.45, 0.6, 0.9, 1.3)}
    sk.rot_tolerance = {b: np.radians(stray[k][j]) for k in stray for chain in rig_.NAMES[k] for j, b in enumerate(chain)}
    return sk


def body():
    """The mesh build.py takes: every piece where it stands, each a shell of its own (hastur_whole.body)."""
    return whole.body()


twins, lighter = whole.twins, whole.lighter
charted, STRETCH = hastur_charts.charted, hastur_charts.STRETCH


def clay():
    """A capsule about what each bone holds of the body (build.py reads them as its parts' capsules)."""
    sk = skeleton()
    return tripo.clay(sk, sk.body)


def _at(p):
    return tuple(float(round(v, 4)) for v in p)


def _tip(kind, i):
    return _at(rig_.rest_joints(kind)[0][i][-1])


def _hand(s):
    put = lambda q: _at(rig_.hand_place(np.asarray(q, float), s))  # noqa: E731
    return {'palm' + s: ('palm' + s, put([0.0, 0.34, 0.08])), 'finger' + s: (f'f2b{s}', put(rig_.TIP[2])), 'thumb' + s: (f'f0b{s}', put(rig_.TIP[0]))}


ANCHORS = {  # a named point on a bone, in the rest pose
    'hood': ('hood', (0.0, 6.12, 0.86)), 'sign': ('sign', _at(rig_.SIGN + [0.0, 0.0, 0.06])), 'hem': ('root', (0.0, 0.35, 0.30)), 'breast': ('chest', (0.0, 4.30, 0.90)),
    'hands': ('grasp', _at(0.5 * (rig_.hand_place(np.array([0.0, 0.5, 0.0]), 'L') + rig_.hand_place(np.array([0.0, 0.5, 0.0]), 'R')))),
    'brow': ('brow', (0.0, 6.80, 0.98)), 'crown': ('peak', (0.0, 7.16, 0.16)), 'face': ('face', _at(rig_.FACE + [0.0, 0.0, 0.2])), 'back': ('chest', (0.0, 5.0, -0.35)),
    **{f'tip{i:02d}': (rig_.NAMES['s'][i][-1], _tip('s', i)) for i in range(len(rig_.LONG))},
    **{k: v for s in 'LR' for k, v in _hand(s).items()},
}

STRIKES = {'hastur_tatters': tuple(f'tip{i:02d}' for i in range(len(rig_.LONG)))}  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
LOOSES = {}
STAGES = {**{'hastur_' + n: (1, 1) for n in ('mask', 'carcosa', 'king')}, **{'hastur_' + n: (2, 2) for n in ('star', 'stride')}, 'phase': (0, 1), 'phase@2': (1, 2), 'death': (2, 2)}  # which phase each is played in (src/data/modelStages.ts)
TURN_STEPS = []
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}
PARTS = {
    'mantle': ['chest', *[b for b in COLUMNS if b[-1] in '012']], 'hem': [b for b in COLUMNS if b[-1] == '3'], 'hood': ['hood', *HOODS], 'dark': ['dark'], 'face': ['face'], 'sign': ['sign'],
    'tatters': LONGS, 'tiers': SHORTS,
    **{'sleeve' + s: ['arm' + s, 'fore' + s, 'cuff0' + s, 'cuff1' + s] for s in 'LR'}, **{'hand' + s: ['palm' + s, *FINGER[s]] for s in 'LR'},
    'breast': [*rig_.INNER, 'light'],
}
SEVER = {}
LOOSE_PARTS = ('mantle', 'hem', 'hood', 'dark', 'face', 'sign', 'tatters', 'tiers', 'breast', 'sleeveL', 'sleeveR')  # cloth with nobody in it, open below: it lies on itself
FAINT = 0.32  # (paint.py: his face is lit no more than this, and the light in the mantle never less)
LOOSE_LEFT = True  # (selfhit.py: only the hands are measured against)
SOFT_PARTS = ()
SCALES = ['sign', 'light', 'dark']
HIDES = {'shut': (('breast',), 'mantle'), 'faceaway': (('face',), 'hood')}  # what is not to be seen is struck nowhere
# The ends of the cloth swing of themselves, and only the ends: the waves, the lag and the streaming are keyed, and a soft spring, or one
# that goes far down a strand metres long, crumples them as he moves (tests/modelSwing.test.ts)
CHAINS = [
    *({'bones': rig_.NAMES['s'][i][-1:], 'stiff': 2400.0, 'damp': 44.0, 'weight': 0.0, 'sway': [2.0, 0.17 + 0.02 * (i % 4)]} for i in range(len(rig_.LONG))),
    *({'bones': rig_.NAMES['t'][i][-1:], 'stiff': 1400.0, 'damp': 38.0, 'weight': 0.10, 'sway': [2.6, 0.23 + 0.03 * (i % 3)]} for i in range(len(rig_.SHORT))),
    *({'bones': [f'cuff1{s}'], 'stiff': 520.0, 'damp': 24.0, 'weight': 0.15, 'sway': [2.0, 0.27]} for s in 'LR'),
]
FOLLOW = [(('chest_rot', 'hood_rot'), 3, 0.5)]  # the hood comes round after the shoulders (motion.py)
CADENCE = 1.4  # the most waves of the hem a second
KEYED = ('clips', 'gait', 'hurts', 'blows', 'wide', 'change')  # the files his clips are in (hastur_<name>.py)
_POSED, _CLIPS = {}, []


def __getattr__(name):
    if name == 'MORPHS':  # (the shapes are read off the pieces: made when the build asks)
        import hastur_morphs
        return hastur_morphs.TABLE
    raise AttributeError(name)


def poser(sk):
    if id(sk) not in _POSED:
        import hastur_solve
        _POSED[id(sk)] = hastur_solve.Poser(sk)
    return _POSED[id(sk)]


def solve(sk, ch):
    return poser(sk).solve(ch)


def base(sk=None, mod=None, hang=True):
    """The carried pose of his first phase (hastur_life.rest)."""
    import hastur_life
    return hastur_life.rest()


def paint(*a):
    import hastur_paint
    return hastur_paint.paint(*a)


def clips(sk):
    if not _CLIPS:
        import importlib
        for name in KEYED:
            _CLIPS.extend(importlib.import_module(f'hastur_{name}').clips(sk, sys.modules[__name__]))
    return list(_CLIPS)
