"""
Azathoth (The Dream-Quest of Unknown Kadath: "the boundless daemon sultan Azathoth, whose name no lips dare speak aloud, and who gnaws hungrily
in inconceivable, unlighted chambers beyond time"; The Haunter of the Dark: "Lord of All Things, encircled by his flopping horde of mindless and
amorphous dancers"): his skeleton and what the game reads of his body. Sheet: docs/creature_models/azathoth.md (Phase 20d).

His sprawl, mouth, rope and dome were generated apart with Tripo AI (the sheet has the tasks) and brought unrigged (tripo_body.py): cut and
brought down in azathoth_pieces.py, laid in azathoth_rig.py, joined and weighted in azathoth_whole.py. His pose is azathoth_pose.py's, how he
moves azathoth_seethe.py's, his clips azathoth_clips.py's, _blows.py's and _fall.py's, his page azathoth_paint.py's. The whirl in the hollow of
him is the game's (src/render/shaders/whirl.ts). He has no eyes. The simulation's front is +z, his left +x; metres.
"""

from __future__ import annotations

from types import SimpleNamespace

import numpy as np
from scipy.spatial import cKDTree

import azathoth_rig as rig_
import azathoth_whole as whole
import tripo
from rig import Skeleton

ID, PLAN, KIND = 'azathoth', 'soft', 'horror'
HEIGHT, RADIUS = 30.0, 15.0  # data/bodies.ts (the sheet's H / R)
OVER = 3.8  # the ropes that stand behind the whirl, laid straight as the skin is made; bent over, as they always are, they are lower
TRIS = (34000, 20000, 6000)  # the greatest one's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 2048
OWN_MATTER = True  # his page's own colour measured into the meta: near black, wet
OWN_MEASURE = True  # a colossus: brought down to a man's height to be measured (selfhit.py)
SKINS = ['base']
VIEW = (44.0, (0.0, 11.0, 0.0))
MOUTHS = {k: rig_.mouth_bones(k) for k in range(len(rig_.MOUTHS))}
ROPES = [b for k in range(rig_.ROPES) for b in rig_.rope_bones(k)]
DOMES = [f'dome_{k}' for k in range(len(rig_.DOMES))]
DENSITY = {'core': 1.0, 'crown': 0.4, **{b: 1.0 for b in ('root', 'whirl', *rig_.LOBE, *rig_.RIM, *rig_.KNOB)}, **{b: 1.3 for b in DOMES},
           **{b: 1.8 for v in MOUTHS.values() for b in v}, **{b: 1.4 for b in ROPES}}
STRETCH = {'rounds': 8, 'pull': 1.9, 'low': 0.55, 'high': 2.0}  # (how much a chart may be stretched, uv_charts.py: a skin of blotches bears it)


class Sprawl(tripo.Fitted):
    """His skeleton, each connected shell of a mesh weighted by the points of the piece it is (`MESHED`)."""

    MESHED = True

    def dense(self):
        if getattr(self, '_w', None) is None:
            own = whole.dense(self.names)
            self._w = np.concatenate([w for _, w in own])
            self._P = np.concatenate([p for p, _ in own])
            self._own = [(cKDTree(p), w) for p, w in own]
        return self._w

    @property
    def body(self):
        self.dense()
        return SimpleNamespace(P=self._P)

    def weights(self, points, clay=None, sigma=None, limit=4, faces=None):
        self.dense()
        points = np.asarray(points, float)
        shell = whole.told(points)[0] if faces is None else self._shells(points, np.asarray(faces, int))
        w = np.zeros((len(points), len(self.names)))
        for k in np.unique(shell):
            on = shell == k
            tree, own = self._own[k]
            d, i = tree.query(points[on], k=3)
            near = 1.0 / (d + 0.01)
            near /= near.sum(1, keepdims=True)
            w[on] = (own[i] * near[:, :, None]).sum(1)
        order = np.argsort(-w, 1)[:, :limit]
        top = np.take_along_axis(w, order, 1)
        top[top < 0.02] = 0.0
        top /= top.sum(1, keepdims=True)
        return order.astype(np.uint8), top, w.argmax(1)

    def _shells(self, points, faces):
        from scipy.sparse import coo_matrix
        from scipy.sparse.csgraph import connected_components
        a, b = faces.ravel(), np.roll(faces, 1, 1).ravel()
        count, label = connected_components(coo_matrix((np.ones(len(a), np.int8), (a, b)), shape=(len(points),) * 2), directed=False)
        d = np.stack([tree.query(points)[0] for tree, _ in self._own], 1)
        votes = np.zeros((count, d.shape[1]))
        np.add.at(votes, label, np.minimum(d, 1.0))
        return votes.argmin(1)[label]

    def __reduce__(self):  # (the self-hit workers read a plain skeleton: hitpool.py)
        return (Skeleton, (), {k: v for k, v in self.__dict__.items() if k not in ('_w', '_P', '_own')})


def skeleton() -> Skeleton:
    sk = rig_.bones(Skeleton())
    sk.__class__ = Sprawl
    sk.pos_tolerance = 0.012  # (lobes of metres are carried to a centimetre)
    return sk


def _under(points, tris):
    """The triangles that lie face down on the floor."""
    n = np.cross(points[tris[:, 1]] - points[tris[:, 0]], points[tris[:, 2]] - points[tris[:, 0]])
    return (points[tris][:, :, 1].max(1) < 0.5) & (n[:, 1] < -0.6 * np.linalg.norm(n, axis=1))


def charted(points, tris, part):
    """His first cuts: what lies on the floor and is never seen, apart from the rest."""
    return np.where(_under(points, tris), int(part.max()) + 1, part)


def seen(points, tris):
    """How much of its due on the page each triangle gets: next to nothing for what lies on the floor, and for the cut foot of each dome, which is in him."""
    out, at = np.where(_under(points, tris), 0.15, 1.0), 0
    for _, _, t, kind, raw in whole.meshes(0):
        if kind == 'dome':
            out[at:at + len(t)][raw[t][:, :, 1].max(1) < 0.075] = 0.15
        at += len(t)
    return out


body, few, twins, lighter = whole.body, whole.few, whole.twins, whole.lighter


def clay():
    """A capsule about what each bone holds of the body (build.py reads them as its parts' capsules)."""
    sk = skeleton()
    return tripo.clay(sk, sk.body)


# --- what the game reads ---


def _at(p):
    return tuple(float(round(v, 4)) for v in p)


def _anchors():
    out = {'whirl': ('whirl', _at(rig_.crown_place(rig_.HOLLOW))), 'crown': ('crown', _at(rig_.CROWN + rig_.AXIS * 6.0)), 'core': ('core', _at(rig_.CORE)),
           'rim': ('root', (0.0, 0.8, 14.8))}
    for k in range(len(rig_.MOUTHS)):
        out[f'mouth_{k}'] = (f'mouth_{k}', _at(rig_.mouth_place(k, np.array([0.0, 0.5, 0.42]))))
    for k, (at, r, n, _) in enumerate(rig_.DOMES):
        out[f'dome_{k}'] = (f'dome_{k}', _at(np.array(at) + 0.9 * r * np.array(n) / np.linalg.norm(n)))
    for k in range(rig_.ROPES):
        out[f'tip{k}'] = (rig_.rope_bones(k)[-1], _at(rig_.rope_line(k)[-1]))
    for k, c in enumerate(rig_.lobes()[len(rig_.LOBE):]):
        out[f'edge{k}'] = (f'rim{k}', _at(rig_.base_place(c * [1.05, 1.6, 1.05])))
    return out


ANCHORS = _anchors()  # a named point on a bone, in the rest pose
PARTS = {'root': ['root', 'core', *rig_.LOBE], 'rim': rig_.RIM, 'crown': ['crown', *rig_.KNOB], 'whirl': ['whirl'], 'domes': DOMES, 'ropes': ROPES,
         **{f'mouth_{k}': v for k, v in MOUTHS.items()}}
LOOSE_PARTS = tuple(PARTS)  # a thing that boils and gnaws itself: what passes into him is lost in him, and no fault
LOOSE_LEFT = True  # (nothing of him is measured for passing through itself)
SCALES = ['whirl', *rig_.LOBE, *rig_.RIM, *rig_.KNOB, *DOMES, *(v[3] for v in MOUTHS.values())]
STRIKES = {'maelstrom_burst': tuple(f'mouth_{k}' for k in range(8))}
LOOSES = {}
STAGES = {**{f'idle@{k}': (k, k) for k in (1, 2, 3)}, 'phase': (0, 1), **{f'phase@{k}': (k - 1, k) for k in (2, 3)}, 'death': (3, 3), 'crescendo': (3, 3)}
CHAINS = []
CADENCE = 0.5
TURN_STEPS = []
SEVER = {}
EASED = ROPES  # (easeturns.py: a rope that is flung or let go of, where one way to lie gives over to another)
_CLIPS = []


def whirl(sk):
    """What the game's shader is told of the hollow (src/render/shaders/whirl.ts): the bone whose swells are its light and how far open it is and
    whose turn is its own, where it is, which way it looks and what is across it, how wide."""
    m = rig_._CROWN_M
    return {'bone': sk.index('whirl'), 'at': [round(float(v), 4) for v in rig_.crown_place(rig_.HOLLOW)], 'axis': [round(float(v), 5) for v in m[1]],
            'across': [round(float(v), 5) for v in m[0]], 'r': rig_.WHIRL_R}


def solve(sk, ch):
    import azathoth_pose
    return azathoth_pose.solve(sk, ch)


def clips(sk):
    if not _CLIPS:
        import azathoth_blows
        import azathoth_clips
        import azathoth_fall
        for part in (azathoth_clips, azathoth_blows, azathoth_fall):
            _CLIPS.extend(part.clips())
    return list(_CLIPS)


def paint(surf, kit, skin):
    import azathoth_paint
    import sys
    return azathoth_paint.paint(surf, kit, skin, sys.modules[__name__], skeleton())
