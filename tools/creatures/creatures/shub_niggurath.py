"""
Shub-Niggurath (The Whisperer in Darkness: "the Black Goat of the Woods with a Thousand Young"; a letter: "an evil cloud-like entity"): her
skeleton and what the game reads of her body. Sheet: docs/creature_models/shub_niggurath.md (Phase 20b).

Her mass, leg, rope, horn and mouth were generated apart with Tripo AI (the sheet has the tasks) and brought unrigged (tripo_body.py): cut and
brought down in shub_niggurath_pieces.py, stood in shub_niggurath_rig.py, joined and weighted in shub_niggurath_whole.py. Her pose is
shub_niggurath_pose.py's, her clips shub_niggurath_clips.py's, _blows.py's and _fall.py's, her page shub_niggurath_paint.py's, her vapour
shub_niggurath_veil.py's. She has no front; the simulation's is +z, her left +x; metres.
"""

from __future__ import annotations

from types import SimpleNamespace

import numpy as np
from scipy.spatial import cKDTree

import shub_niggurath_rig as rig_
import shub_niggurath_veil as veil
import shub_niggurath_whole as whole
import tripo
from rig import Skeleton

ID, PLAN, KIND = 'shub_niggurath', 'soft', 'horror'
HEIGHT, RADIUS = 18.0, 9.0  # data/bodies.ts (the sheet's H / R)
OVER = 1.6  # her horns, that are only cloud, stand over it
TRIS = (30000, 14000, 5000)  # a great one's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 2048
VEIL_PAGE = veil.PAGE
FORM = veil.FORM
OWN_MATTER = True  # her page's own colour measured into the meta: near black, wet
OWN_MEASURE = True  # a colossus: brought down to a man's height to be measured (selfhit.py)
SKINS = ['base']
VIEW = (27.0, (0.0, 9.0, 0.0))
MOUTHS = [b for k in range(len(rig_.MOUTHS)) for b in rig_.mouth_bones(k)]
LEGS = {k: rig_.leg_bones(k) for k in range(rig_.LEGS)}
ROPES = [b for k in range(rig_.ROPES) for b in rig_.rope_bones(k)]
ROPE_ROOTS = [b for k in range(rig_.ROPES) for b in rig_.rope_bones(k)[:3]]  # (where a rope comes out of her hair, beside a hip: lost in it, as the hanging roots are)
HANGS = [b for k in range(rig_.ROOTS) for b in rig_.root_bones(k)]
HORNS = [b for s in 'LR' for b in rig_.horn_bones(s)]
DENSITY = {**{b: 1.0 for b in ('root', 'low', 'mid', 'top', 'belly', 'womb', *rig_.LOBE, *rig_.KNOT)}, **{b: 1.6 for v in LEGS.values() for b in v}, **{v[4]: 2.6 for v in LEGS.values()},
           **{b: 2.4 for b in MOUTHS}, **{b: 1.6 for b in ROPES}, **{b: 1.0 for b in HORNS}, **{b: 1.6 for b in HANGS}}


class Goat(tripo.Fitted):
    """Her skeleton, each connected shell of a mesh weighted by the points of the piece it is (`MESHED`)."""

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
    sk = veil.bones(rig_.bones(Skeleton()))
    sk.__class__ = Goat
    return sk


body, few, twins, lighter = whole.body, whole.few, whole.twins, whole.lighter


def clay():
    """A capsule about what each bone holds of the body (build.py reads them as its parts' capsules)."""
    sk = skeleton()
    return tripo.clay(sk, sk.body)


def ribbons(sk):
    return veil.ribbons(sk)


def veil_capsules(sk):
    return veil.capsules(sk)


# --- what the game reads ---


def _at(p):
    return tuple(float(round(v, 4)) for v in p)


def _anchors():
    out = {'crown': ('top', (0.0, 16.6, 0.0)), 'heart': ('mid', _at(rig_.MID)), 'womb': ('womb', (0.3, 1.6, 0.0)), 'belly': ('belly', (0.0, 5.0, 2.2)),
           'rim': ('low', (0.0, 5.4, 6.6)), 'back': ('mid', (0.0, 8.5, -7.6)), 'front': ('lobe7', (0.0, 9.0, 7.9))}
    for k in range(rig_.LEGS):
        out[f'hoof{k + 1}'] = (f'hoof_{k + 1}', _at(rig_.leg_place(k, rig_.SOLE)))
        out[f'hock{k + 1}'] = (f'leg_{k + 1}c', _at(rig_.leg_place(k, np.array(rig_.CUTS['c']))))
    for k in range(rig_.ROPES):
        line = rig_.rope_line(k)
        out[f'tip{k}'] = (rig_.rope_bones(k)[-1], _at(line[-1]))
        out[f'lash{k}'] = (rig_.rope_bones(k)[-3], _at(line[-3]))
    for k in range(len(rig_.MOUTHS)):
        out[f'mouth{k + 1}'] = (f'mouth{k + 1}', _at(rig_.mouth_place(k, np.array([-0.075, 0.55, 0.36]))))
    for k in range(rig_.ROOTS):
        out[f'root{k}'] = (rig_.root_bones(k)[-1], _at(rig_.root_line(k)[-1]))
    return out


ANCHORS = _anchors()  # a named point on a bone, in the rest pose
PARTS = {
    'cloud': ['root', 'low', 'mid', 'top', *rig_.LOBE], 'belly': ['belly', *rig_.KNOT], 'womb': ['womb'], 'horns': HORNS, 'mouths': MOUTHS, 'ropes': [b for b in ROPES if b not in ROPE_ROOTS], 'roots': [*HANGS, *ROPE_ROOTS],
    'vapour': [n for k in range(len(veil.BANKS)) for n in veil.names(k)],
    **{f'leg_{k + 1}': b[:4] for k, b in LEGS.items()}, **{f'hoof_{k + 1}': b[4:] for k, b in LEGS.items()},
}
LOOSE_PARTS = ('cloud', 'belly', 'womb', 'horns', 'roots', 'mouths')  # a cloud: what passes into matted hair and vapour is lost in it (a mouth's beard lies on a thigh, hair on hair)
LOOSE_LEFT = True  # (selfhit.py: only legs, hoofs, ropes and vapour are measured against; the verdict is the same)
SOFT_PARTS = ('ropes', *(f'leg_{k + 1}' for k in range(rig_.LEGS)))
SCALES = ['low', 'mid', 'top', 'belly', 'womb', *rig_.LOBE, *rig_.KNOT]
STRIKES = {  # what each blow strikes with, inside the game's hit sphere on every frame it is open (check.py)
    'shub_ropes': tuple(f'{a}{k}' for k in range(rig_.ROPES) for a in ('tip', 'lash')),
    'shub_stampede': ('rim', 'front', 'hoof1', 'hoof2', 'hoof8', 'root0', 'root11'),
    'shub_hoof': ('hoof1',), 'shub_womb_burst': ('womb', 'belly', 'rim', 'hoof1'),
}
LOOSES = {}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}
STAGES = {**{n: (1, 1) for n in ('idle@1', 'shub_bleat', 'shub_young', 'shub_womb', 'shub_womb_burst', 'death')}, 'phase': (0, 1)}
CHAINS = [{'bones': rig_.root_bones(k)[1:], 'stiff': 26.0 + 4.0 * (k % 3), 'damp': 4.5, 'weight': 0.25, 'sway': [2.6, 0.13 + 0.02 * (k % 4)]} for k in range(rig_.ROOTS)]
CADENCE = 0.9
RUN = (2.2, 3.4)
TURN_STEPS = [b for v in LEGS.values() for b in v]
SEVER = {}  # (her death, data/bossDeathsDeep.ts: she comes apart into her thousand young; no blade parts her)
_CLIPS = []


def capsules(sk):
    """Which way the last bone of each hanging root goes (formhit.py: a chain's end has no child to say it)."""
    out = {}
    for k in range(rig_.ROOTS):
        line = rig_.root_line(k)
        out[rig_.root_bones(k)[-1]] = [_at(line[-2]), _at(line[-1]), rig_.ROOT_GIRTH]
    return out


def solve(sk, ch):
    import shub_niggurath_pose
    return shub_niggurath_pose.solve(sk, ch)


def clips(sk):
    if not _CLIPS:
        import shub_niggurath_blows
        import shub_niggurath_clips
        import shub_niggurath_fall
        for part in (shub_niggurath_clips, shub_niggurath_blows, shub_niggurath_fall):
            _CLIPS.extend(part.clips())
    return list(_CLIPS)
