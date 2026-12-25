"""
The wamp (The Dream-Quest of Unknown Kadath: the ghouls of the waking world "do no business in the graveyards of upper dreamland
(leaving that to the web-footed wamps that are spawned in dead cities)"; the tale has no more of it): its skeleton and what the game
reads of its body. Sheet: docs/creature_models/wamp.md (Phase 16b).

Its trunk and its leg were generated apart with Tripo AI (the sheet has the tasks) and brought unrigged (tripo_body.py): a low broad
toad with a wide mouth, and one webbed leg, laid eight times (wamp_legs.py) and sunk in the trunk's flanks once the trunk's own six
clawed legs were cut off it (wamp_body.py). Here the joined body is given its bones: a trunk of three, the head with its snout, its jaw
and the loose sac of its throat, and for each of the eight legs a thigh, a shin, a foot and three rays that spread, cup and slap its web.
Each leg is a shell of its own and is weighted by its own place in the leg, however near another part it lies. The pose is wamp_solve.py's.

A leg is named by its side and its pair from the front: `L`, `L1`, `L2`, `L3`. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

from types import SimpleNamespace

import numpy as np
from scipy.spatial import cKDTree

import tripo
from rig import Skeleton

import wamp_body as made_by
import wamp_legs as legs
import wamp_solve

ID = 'wamp'
PLAN = 'jointed'
HEIGHT, RADIUS = 0.715, 0.39  # data/bodies.ts (the sheet's H / R)
TRIS = (5000, 2500, 1150)  # a jointed standard enemy's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 256
OWN_MATTER = True  # its page's own colour measured into the meta (build.py): the dull earth-brown hide
SKINS = ['base']
VIEW = (1.5, (0.0, 0.3, 0.05))
SIDES = legs.SIDES
RAYS = 'abc'
DENSITY = {'head': 1.8, 'snout': 1.7, 'jaw': 1.4, 'throat': 1.1, **{f'foot{s}': 1.1 for s in SIDES},
           **{f'ray{r}{s}': 1.1 for r in RAYS for s in SIDES}, **{f'thigh{s}': 0.8 for s in SIDES}, **{f'shin{s}': 0.8 for s in SIDES}}
SPARE_FIRST = 1.7

J = {  # the trunk's joints as it hangs between its legs (wamp_body.slung), metres: each with the point its bone runs to
    'hips': ((0.0, 0.278, -0.250), (0.0, 0.3125, -0.100)),
    'spine': ((0.0, 0.3125, -0.100), (0.0, 0.3295, 0.050)),
    'chest': ((0.0, 0.3295, 0.050), (0.0, 0.308, 0.280)),
    'head': ((0.0, 0.308, 0.280), (0.0, 0.345, 0.430)),
    'snout': ((0.0, 0.328, 0.436), (0.0, 0.329, 0.521)),
    'jaw': ((0.0, 0.292, 0.3236), (0.0, 0.250, 0.515)),
    'throat': ((0.0, 0.262, 0.312), (0.0, 0.183, 0.355)),  # (its joint up at the mouth's floor, so that its swell hangs the sac out down)
}
HANGS = ('chest', 'chest', 'spine', 'hips')  # which bone of the trunk each pair of legs hangs from


class Wamp(tripo.Fitted):
    """Its skeleton weighted to the generated points where they were laid (wamp_body.dense), each connected shell of the mesh by the
    points of the part it is (`MESHED`: the trunk, or one leg), so that a web beside the flank never takes the flank's bones."""

    MESHED = True

    def dense(self):
        if getattr(self, '_w', None) is None:
            self._P, self._w, self._shell = made_by.dense(self.names, self)
            self._own = [np.flatnonzero(self._shell == k) for k in range(len(SIDES) + 1)]
            self._near = [cKDTree(self._P[own]) for own in self._own]
        return self._w

    @property
    def body(self):
        self.dense()
        return SimpleNamespace(P=self._P)

    def shells(self, points, faces):
        """Which part each point of a mesh belongs to (0 the trunk, 1.. each leg): its whole connected shell goes to the part most of
        its points lie nearest."""
        from scipy.sparse import coo_matrix
        from scipy.sparse.csgraph import connected_components
        faces = np.asarray(faces, int)
        a = np.concatenate([faces[:, k] for k in range(faces.shape[1])])
        b = np.concatenate([faces[:, (k + 1) % faces.shape[1]] for k in range(faces.shape[1])])
        n = len(points)
        count, label = connected_components(coo_matrix((np.ones(len(a), np.int8), (a, b)), shape=(n, n)), directed=False)
        d = np.stack([tree.query(points)[0] for tree in self._near], 1)
        votes = np.zeros((count, d.shape[1]))
        np.add.at(votes, (label, d.argmin(1)), 1.0)
        return votes.argmax(1)[label]

    def weights(self, points, clay=None, sigma=None, limit=4, faces=None):
        self.dense()
        points = np.asarray(points, float)
        shell = self.shells(points, faces) if faces is not None else np.stack([t.query(points)[0] for t in self._near], 1).argmin(1)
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
        return (Skeleton, (), {k: v for k, v in self.__dict__.items() if k not in ('_w', '_near', '_P', '_shell', '_own')})


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    for name, parent, kin in (('hips', 'root', ()), ('spine', 'hips', ()), ('chest', 'spine', ()), ('head', 'chest', ()),
                              ('snout', 'head', ()), ('jaw', 'head', ('snout', 'chest')), ('throat', 'head', ('jaw', 'chest'))):
        sk.bone(name, parent, *J[name], kin=kin)
    trunk = ('hips', 'spine', 'chest', 'head', 'throat', 'jaw')
    for s in SIDES:
        hip, knee, ankle, web = legs.joints(s)
        sk.bone('thigh' + s, HANGS[legs.pair(s)], hip, knee, kin=trunk)  # (its root is sunk in the flank it leaves)
        sk.bone('shin' + s, 'thigh' + s, knee, ankle, kin=trunk)  # (a frog's leg folds flat: the shin by the thigh and the flank)
        sk.bone('foot' + s, 'shin' + s, ankle, web, kin=('thigh' + s,))
        for k, r in enumerate(RAYS):
            sk.bone('ray' + r + s, 'foot' + s, *legs.ray(s, k))
    sk.__class__ = Wamp
    return sk


def body():
    """The mesh build.py collapses: the trunk pared and slung, and the eight legs, each a shell of its own sunk in it (wamp_body.body)."""
    return made_by.body()


def clay():
    """A capsule about what each bone holds of the body (build.py reads them as its parts' capsules)."""
    sk = skeleton()
    return tripo.clay(sk, sk.body)


def spare(sk, points, owner):
    """What the collapse keeps more of: the face, the knees (a leg must bend round, not break), the warts of the back, the webs' toes."""
    names = np.array(sk.names)[owner]
    web = np.char.startswith(names, 'ray') | np.char.startswith(names, 'foot')
    face = np.isin(names, ['snout', 'jaw']) | ((names == 'head') & (points[:, 2] > 0.36))
    trunk = np.isin(names, ['hips', 'spine', 'chest', 'head']) & ~face
    sac = names == 'throat'  # (it is blown up three times over: it must stay round)
    knee = np.max([np.exp(-(np.linalg.norm(points - legs.joints(s)[1], axis=1) / 0.07) ** 2) for s in SIDES], 0)
    return np.maximum(0.09 * web + 0.40 * face + 0.17 * trunk + 0.45 * sac, 0.30 * knee)


def _at(p):
    return tuple(float(round(v, 4)) for v in p)


def _sole(s):
    ankle = legs.joints(s)[2]
    return ('foot' + s, _at((ankle[0], 0.004, ankle[2])))


ANCHORS = {  # a named point on a bone, in the rest pose
    'mouth': ('head', (0.0, 0.292, 0.470)), 'snout': ('snout', (0.0, 0.325, 0.520)), 'chin': ('jaw', (0.0, 0.254, 0.512)),
    'throat': ('throat', (0.0, 0.180, 0.360)), 'eyes': ('head', (0.0, 0.383, 0.411)), 'crown': ('head', (0.0, 0.409, 0.355)),
    'belly': ('spine', (0.0, 0.190, -0.020)), 'back': ('spine', (0.0, 0.461, -0.020)), 'rump': ('hips', (0.0, 0.257, -0.457)),
    **{'palm' + s: ('rayb' + s, _at(legs.joints(s)[3])) for s in ('L', 'R')},  # the front webs' middles
    **{'toe' + s: ('rayb' + s, _at(legs.ray(s, 1)[1])) for s in ('L', 'R')},  # and the ends of their middle toes
    **{'foot' + s: _sole(s) for s in SIDES},  # the soles (modelSteps.ts): under each ankle
}

STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'wamp_snap': ('snout', 'mouth', 'chin'),
    'wamp_slap': ('palmR', 'toeR'),
    'wamp_hop': ('palmL', 'palmR', 'toeL', 'toeR'),
    'wamp_gnaw': ('snout', 'mouth', 'chin'), 'wamp_gnaw_2': ('snout', 'mouth', 'chin'), 'wamp_gnaw_3': ('snout', 'mouth', 'chin'),
}
LOOSES = {'wamp_muck': 'palmL'}  # the grave-muck leaves its front left web (foeMovesLesser.ts `at`)
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'body': ['chest', 'spine', 'hips', 'root'],  # (the chest first: where a wound in the body is laid, by its capsule)
    'head': ['head'],
    'jaws': ['jaw', 'snout'],  # the jaw and the snout it closes on
    'throat': ['throat'],
    **{'leg' + s: ['thigh' + s, 'shin' + s] for s in SIDES},
    **{'web' + s: ['foot' + s, *['ray' + r + s for r in RAYS]] for s in SIDES},  # (the blows' plural `webs` is every one)
}
SEVER = {'head': 'kill', **{'leg' + s: 'kill' for s in SIDES}}  # the sheet: cap the legs and the neck for a killing cut
SCALES = ['throat', 'chest', 'spine', 'hips']  # the sac's swell, and the flanks' breath (scales.py)
TURN_STEPS = [b for s in SIDES for b in PARTS['leg' + s] + PARTS['web' + s]]  # its legs ripple round while a blow turns it
CADENCE = 4.0  # the most gait cycles a second: a quicker turn than its legs can ripple glides
CHAINS = []
FOLLOW = [(('hips_rot', 'spine', 'chest', 'head', 'throat'), 2, 0.3)]
FOLLOW_SKIP = ('wamp_snap', 'wamp_slap', 'wamp_hop', 'wamp_gnaw', 'wamp_gnaw_2', 'wamp_gnaw_3', 'wamp_muck')
SHUT = -17.0  # the jaw's turn that closes the mouth, which was generated a little open
_POSED = {}


def poser(sk) -> wamp_solve.Poser:
    if id(sk) not in _POSED:
        _POSED[id(sk)] = wamp_solve.Poser(sk)
    return _POSED[id(sk)]


def base(sk, mod=None, hang=True):
    """The carried pose: slung between its eight legs, every web flat on the ground, the mouth shut."""
    out = {'foot' + s: legs.joints(s)[2].copy() for s in SIDES}
    out['jaw'] = np.array([SHUT, 0.0, 0.0])
    return out


def solve(sk, ch):
    return poser(sk).solve(ch)


def clips(sk):
    import sys
    import wamp_clips
    return wamp_clips.clips(sk, sys.modules[__name__])
