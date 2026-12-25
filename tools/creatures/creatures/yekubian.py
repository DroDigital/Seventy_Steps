"""
The Yekubian (The Challenge from Beyond: "a gigantic, pale-grey worm or centipede, as large around as a man and twice as long, with a
disc-like, apparently eyeless, cilia-fringed head bearing a purple central orifice"): its skeleton and what the game reads of its body.
Sheet: docs/creature_models/yekubian.md (Phase 18a).

Its body, an arm, a leg, its comb and its box were generated apart with Tripo AI (the sheet has the tasks) and brought unrigged
(tripo_body.py); its spikes and its fringe are the tentacle made for the Venusian man-lizard. The body is laid along one line, L-shaped
(yekubian_body.py), and every other piece is a shell of its own sunk in it (yekubian_whole.py), weighted by its own place in the piece,
however near another it lies. Its bones are yekubian_rig.py's, its pose yekubian_solve.py's, its skin's own shapes yekubian_morphs.py's, its
page yekubian_paint.py's. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import sys
from types import SimpleNamespace

import numpy as np
from scipy.spatial import cKDTree

import tripo
from rig import Skeleton

import yekubian_body as made
import yekubian_box as box_
import yekubian_limbs as limbs
import yekubian_morphs
import yekubian_rig as rig_
import yekubian_solve
import yekubian_whole as whole
from yekubian_rig import ARMS, CILS, FANS, HIND, LEGS, SPIKES, UP

ID, PLAN = 'yekubian', 'jointed'
HEIGHT, RADIUS = 1.8, 0.9  # data/bodies.ts (the sheet's H / R)
OVER = 0.12  # the topmost cilia and the back of the ring of spikes stand over the disc (data: its entity's `model.over`)
TRIS = (5000, 2500, 1150)  # a jointed standard enemy's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 256
OWN_MATTER = True  # its page's own colour measured into the meta (build.py): the wet pale grey hide
SKINS = ['base']
VIEW = (3.4, (0.0, 0.95, -0.85))
HANDS = {s: ('hand' + s, 'dig' + s, 'thumb' + s) for s in ARMS}
SPK = [f'{n}{k}' for k in range(SPIKES) for n in ('spk', 'spt')]
CIL = [f'cil{j}' for j in range(CILS)]
DENSITY = {'disc': 1.6, 'box': 1.7, **{b: 1.35 for s in ARMS for b in HANDS[s]}, **{n: 0.9 for n in SPK}, **{n: 0.7 for n in CIL}, **{n: 0.9 for n in HIND},
           **{'leg' + s: 0.8 for s in LEGS}, **{'shin' + s: 0.8 for s in LEGS}}
MORPHS = yekubian_morphs.TABLE
SCALES = UP + HIND  # its breath, and the swellings that run up it as it glides (scales.py)


class Yekubian(tripo.Fitted):
    """Its skeleton weighted to the generated points where they were laid (yekubian_whole.dense), each connected shell of the mesh by the
    points of the piece it is (`MESHED`), so that a leg by the flank or a hand on the box never takes the other's bones."""

    MESHED = True

    def dense(self):
        if getattr(self, '_w', None) is None:
            self._P, self._w, self._shell, _ = whole.dense(self.names)
            self._tree = cKDTree(self._P)
            self._own = [np.flatnonzero(self._shell == k) for k in range(int(self._shell.max()) + 1)]
            self._near = [cKDTree(self._P[own]) for own in self._own]
        return self._w

    @property
    def body(self):
        self.dense()
        return SimpleNamespace(P=self._P)

    def shells(self, points, faces):
        """Which piece each point of a mesh belongs to: its whole connected shell goes to the piece most of its points lie nearest."""
        from scipy.sparse import coo_matrix
        from scipy.sparse.csgraph import connected_components
        faces = np.asarray(faces, int)
        a = np.concatenate([faces[:, k] for k in range(faces.shape[1])])
        b = np.concatenate([faces[:, (k + 1) % faces.shape[1]] for k in range(faces.shape[1])])
        n = len(points)
        count, label = connected_components(coo_matrix((np.ones(len(a), np.int8), (a, b)), shape=(n, n)), directed=False)
        votes = np.zeros((count, len(self._own)))
        near = self._shell[self._tree.query(points, k=5)[1]]
        for k in range(near.shape[1]):
            np.add.at(votes, (label, near[:, k]), 1.0)
        return votes.argmax(1)[label]

    def weights(self, points, clay=None, sigma=None, limit=4, faces=None):
        self.dense()
        points = np.asarray(points, float)
        shell = self.shells(points, faces) if faces is not None else self._shell[self._tree.query(points)[1]]
        w = np.zeros((len(points), len(self.names)))
        for k in np.unique(shell):
            on = shell == k
            w[on] = self._w[self._own[k][self._near[k].query(points[on], k=3)[1]]].mean(1)
        order = np.argsort(-w, 1)[:, :limit]
        top = np.take_along_axis(w, order, 1)
        top[top < 0.02] = 0.0
        top /= top.sum(1, keepdims=True)
        return order.astype(np.uint8), top, w.argmax(1)

    def __reduce__(self):  # (the self-hit workers read a plain skeleton: hitpool.py; the generated points stay behind)
        return (Skeleton, (), {k: v for k, v in self.__dict__.items() if k not in ('_w', '_near', '_P', '_shell', '_own', '_tree')})


def skeleton() -> Skeleton:
    sk = Skeleton()
    rig_.bones(sk)
    limbs.add(sk)
    box_.add(sk)
    sk.__class__ = Yekubian
    sk.rot_tolerance = {**{n: np.radians(0.25) for n in ['root', *HIND]}, **{'leg' + s: np.radians(0.3) for s in LEGS}}  # (long limbs, planted)
    return sk


def body():
    """The mesh build.py takes: every piece where it stands, each a shell of its own (yekubian_whole.body)."""
    return whole.body()


def clay():
    """A capsule about what each bone holds of the body (build.py reads them as its parts' capsules)."""
    sk = skeleton()
    return tripo.clay(sk, sk.body)


def _at(p):
    return tuple(float(round(v, 4)) for v in p)


def _on(s, a=0.0, b=0.0):
    """A point of the trunk, down it, to its left, toward its back, on the bone that carries it."""
    return ('disc' if s < 0.2 else FANS[1 if a >= 0 else 2] if s > 3.2 else rig_.carrier(s), _at(rig_.at(s, a, b)))


def _hand(s):
    root, tip, _, thumb, hollow = limbs.digits(s)
    return {'claw' + s: ('dig' + s, _at(tip)), 'palm' + s: ('hand' + s, _at(hollow)), 'knuckle' + s: ('hand' + s, _at(root))}


BREAST = {f'breast{i}': _on(s, 0.0, -0.21) for i, s in enumerate((1.10, 0.90, 0.70, 0.50))}  # down the front of the raised half, under the disc
LASH = {f'lash{i}': _on(s) for i, s in enumerate((1.75, 2.05, 2.35, 2.65, 2.95))}  # along the hind part
ANCHORS = {  # a named point on a bone, in the rest pose
    'mouth': _on(0.03), 'rim': _on(0.05, 0.0, -0.28), 'crown': _on(0.05, 0.0, 0.28), **BREAST, **LASH,
    'fan': _on(3.40), 'fanL': ('fanL1', _at(rig_.at(3.42, 0.42))), 'fanR': ('fanR1', _at(rig_.at(3.42, -0.42))),
    **{k: v for s in ARMS for k, v in _hand(s).items()},
    'box': ('box', _at(box_.AT)), 'face': ('box', _at(box_.face()[0])),
    **{'foot' + s: ('shin' + s, _at(rig_.leg(s)[2])) for s in LEGS},  # the claws' points on the ground (modelSteps.ts)
}

STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'yekub_rake': ('clawR', 'knuckleR', 'palmR'),
    'yekub_clasp': ('palmL', 'palmR', 'knuckleL', 'knuckleR', 'clawL', 'clawR'),
    'yekub_topple': ('mouth', 'rim', 'crown', *BREAST),
    'yekub_topple_2': (*LASH, 'fan', 'fanL', 'fanR'),
}
LOOSES = {'yekub_spark': 'face'}  # the thread of blue lightning leaves the box's bright plate (foeMovesGreater.ts `at`)
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'forebody': ['up2', 'up0', 'up1', 'up3', 'up4', 'up5'],  # (its middle first: where a wound in it is laid, by its capsule)
    'disc': ['disc'], 'cilia': CIL, 'spikes': SPK,
    'hind': ['hind1', 'root', 'hind0', 'hind2', 'hind3', 'hind4'],
    'tail': ['hind5', 'hind6', *FANS],
    **{'arm' + s: ['arm' + s, 'fore' + s] for s in ARMS},  # (the clasp's plural `arms` is every one)
    **{'hand' + s: list(HANDS[s]) for s in ARMS},
    **{'leg' + s: ['leg' + s, 'shin' + s] for s in LEGS},
    'box': ['box'],
}
SEVER = {'forebody': 'kill', **{'arm' + s: 'kill' for s in ARMS}}  # the sheet: cap the bend for a killing cut, "as the tale kills one"
LOOSE_PARTS = ('spikes', 'cilia')  # a ring of soft thin spikes that lie down along the neck, and the fringe: where they brush is not seen in play
SOFT_PARTS = ('forebody', 'disc', 'hind', 'tail')  # a boneless length: where it lies on itself both give
TURN_STEPS = [b for s in LEGS for b in ('leg' + s, 'shin' + s)]  # its legs ripple round while a blow turns it
CADENCE = 4.0  # the most gait cycles a second
CHAINS = []
_POSED, _CLIPS = {}, []


def poser(sk) -> yekubian_solve.Poser:
    if id(sk) not in _POSED:
        _POSED[id(sk)] = yekubian_solve.Poser(sk)
    return _POSED[id(sk)]


def solve(sk, ch):
    return poser(sk).solve(ch)


def base(sk=None, mod=None, hang=True):
    """The carried pose (yekubian_life.rest)."""
    import yekubian_life
    return yekubian_life.rest()


def clips(sk):
    if not _CLIPS:
        import yekubian_blows
        import yekubian_clips
        import yekubian_fall
        import yekubian_far
        import yekubian_gait
        mod = sys.modules[__name__]
        for part in (yekubian_clips, yekubian_gait, yekubian_blows, yekubian_far, yekubian_fall):
            _CLIPS.extend(part.clips(sk, mod))
    return _CLIPS
