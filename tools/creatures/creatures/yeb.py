"""
Yeb (`public/creatures/models/yeb.s7m`; "The Mound": "the temples of Yig, Tulu, Nug, Yeb, and the Not-to-Be-Named One"): its skeleton
and what the game reads of its body. Sheet: docs/creature_models/yeb.md (its Reference synthesis: the black twin, the hanging mass,
clawed limbs, the trunk), the Phase 15 review §49 (the blows' performers and shapes).

Its body was generated with Tripo AI (the sheet has the task) and brought unrigged; yeb_body.py closes it, lifts it off the ground (it
floats, held up on its supports: docs/DECISIONS.md) and weights it. The skeleton is the module's own, fitted to that body: a trunk of
three bones (the pod's low half over its root, its upper half with the cleft and the eye, the crown between the crests), each plate on
its hinge at the flank in two bones (the shell, then the pincer), each crest in two, the cleft's red inside (`cleft`) and the root
(`bulb`) the limbs hang from; and the chains of yeb_limbs.py (four supports and two lashes, the trunk, six whips), each dressed in its
Tripo part. The six limbs are reached to their claws as one even bend each (chain_arc.py): a support's claw is where a clip sets it
down, a lash's where it strikes or where it is held. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import chain_arc
import jointed
import tripo
from rig import Skeleton

import yeb_body as made_by
import yeb_limbs as limbs_of

ID = 'yeb'
PLAN = 'soft'
KIND = 'horror'
HEIGHT, RADIUS = 5.46, 1.68  # data/bodies.ts (the sheet's H / R)
OVER = 0.3  # a lash or a crest above its capsule as it rears (its entity's `model.over`)
TRIS = (19000, 9000, 3600)  # a horror's budget raised as Nug's is, for the thirteen chains its parts are laid on (docs/DECISIONS.md)
PAGE = 1024
OWN_MATTER = True  # its page's own colour measured into the meta (build.py): the black of its shell
SKINS = ['base']
VIEW = (11.0, (0.0, 3.0, 0.3))
DENSITY = {'cleft': 1.25, 'core': 1.15, 'hookL': 1.1, 'hookR': 1.1}
SPARE_FIRST = 2.0

TRUNK = ((0.0, 2.45, -0.05), (0.0, 3.7, -0.15), (0.0, 4.8, -0.2), (0.0, 5.42, -0.1))  # the pod's foot, its middle, the crown, its top
SIDES = (('L', 1.0), ('R', -1.0))


class _Shaped:
    """The body built on (yeb_body.shaped), as tripo.clay reads one: its points."""

    @property
    def P(self):
        return made_by.shaped()[0]


SHAPED = _Shaped()


class Pod(tripo.Fitted):
    """Its skeleton weighted to the body by region (yeb_body.weights); a point of a chain's piece by its own piece (yeb_limbs), told
    by the mesh's faces where build.py gives them (`MESHED`)."""

    MESHED = True

    def dense(self):
        if getattr(self, '_w', None) is None:
            from scipy.spatial import cKDTree
            self._w = made_by.weights(self.names, self, SHAPED.P)
            self._near = cKDTree(SHAPED.P)
        return self._w

    @property
    def body(self):
        return SHAPED

    def weights(self, points, clay=None, sigma=None, limit=4, faces=None):
        points = np.asarray(points, float).reshape(-1, 3)
        d = limbs_of.dressed()
        group = d.groups(self, points, faces)
        w = self.dense()[self._near.query(points, k=3)[1]].mean(1)
        on = group >= 0
        if on.any():
            w[on] = d.weights(self, points[on], group[on])
        order = np.argsort(-w, 1)[:, :limit]
        top = np.take_along_axis(w, order, 1)
        top[top < 0.02] = 0.0
        top /= np.maximum(top.sum(1, keepdims=True), 1e-9)
        return order.astype(np.uint8), top, w.argmax(1)

    def __reduce__(self):  # (the self-hit workers read a plain skeleton: hitpool.py; the body's weights stay behind)
        return (Skeleton, (), {k: v for k, v in self.__dict__.items() if k not in ('_w', '_near')})


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    for i, name in enumerate(('pod', 'core', 'crown')):
        sk.bone(name, 'root' if i == 0 else ('pod', 'core')[i - 1], TRUNK[i], TRUNK[i + 1])
    sk.bone('cleft', 'pod', *made_by.CLEFT, kin=('core', 'pod', 'plateL', 'plateR'))
    sk.bone('bulb', 'pod', *made_by.BULB, kin=('pod',))
    for s, _ in SIDES:
        hinge, wide, point = made_by.PLATES[s]
        sk.bone('plate' + s, 'core', hinge, wide, kin=('core', 'pod', 'cleft'))  # (a plate lies on the flank it is hinged to)
        sk.bone('hook' + s, 'plate' + s, wide, point, kin=('pod', 'cleft'))
        root, top, end = made_by.CRESTS[s]
        sk.bone('crest' + s, 'crown', root, top, kin=('core',))
        sk.bone('crestTip' + s, 'crest' + s, top, end, kin=('core',))
    limbs_of.add(sk)
    sk.__class__ = Pod
    return sk


_SK = []


def _sk():
    """One skeleton for what this module makes of itself (the pieces)."""
    if not _SK:
        _SK.append(skeleton())
    return _SK[0]


def body():
    """The mesh build.py collapses: the body made again on voxels (yeb_body.shaped), then each chain's piece (yeb_limbs), so every
    level of detail collapses them with it."""
    P, T = made_by.shaped()
    p, t = limbs_of.dressed().mesh(_sk(), len(P))
    return np.concatenate([P, p]), np.concatenate([np.asarray(T, int), t])


def clay():
    """A capsule about what each bone holds of the body (build.py reads them as its parts' capsules), and about each chain's bones its
    girth there."""
    c = tripo.clay(skeleton(), SHAPED, skip=tuple(limbs_of.ALL))
    for bone, a, b, r in limbs_of.capsules():
        c.cone(bone, np.asarray(a, float), np.asarray(b, float), r, r)
    return c


def spare(sk, points, owner):
    """What the collapse keeps more of: the cleft and its eye, the pincers' points, the limbs' claws."""
    names = np.array(sk.names)[owner]
    claws = [limbs_of.bones(n)[-1] for n in limbs_of.SUPPORTS + limbs_of.LASHES]
    return 0.25 * np.isin(names, ['cleft', 'core', 'hookL', 'hookR']) + 0.2 * np.isin(names, claws)


def _tip(name):
    c = limbs_of.BY_NAME[name]
    return (limbs_of.bones(name)[-1], tuple(float(v) for v in c['joints'][-1]))


ANCHORS = {  # a named point on a bone, in the rest pose
    'cleft': ('cleft', (0.0, 3.55, 0.78)),  # the opening between the plates: what both volleys and the darkness come from
    'lip': ('cleft', (0.0, 3.2, 0.8)),  # just inside it, low: where the gouts and the embers leave
    'eye': ('core', made_by.EYE),
    'crown': ('crown', (0.0, 5.42, -0.05)),
    'root': ('bulb', made_by.BULB[1]),
    'hookL': ('hookL', made_by.PLATES['L'][2]), 'hookR': ('hookR', made_by.PLATES['R'][2]),
    'trunkTip': ('trunk4', tuple(float(v) for v in limbs_of.TRUNK['joints'][-1])),
    **{limbs_of.TIPS[n]: _tip(n) for n in limbs_of.SUPPORTS + limbs_of.LASHES},  # the claws: the supports' (contacts) and the lashes'
}

STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'yeb_tendrils': ('lashR',),
    'yeb_grope': ('lashL',),
}
LOOSES = {'yeb_ichor': 'lip', 'yeb_embers': 'lip'}  # the gouts and embers leave its lip (bossMovesDeep.ts `at`)
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'mass': ['root', 'pod'],
    'core': ['core'],
    'crown': ['crown'],
    'cleft': ['cleft'],
    'bulb': ['bulb'],
    'plateL': ['plateL', 'hookL'], 'plateR': ['plateR', 'hookR'],
    'crestL': ['crestL', 'crestTipL'], 'crestR': ['crestR', 'crestTipR'],
    'supports': [b for n in limbs_of.SUPPORTS for b in limbs_of.bones(n)],
    'lashL': limbs_of.bones('lashL'), 'lashR': limbs_of.bones('lashR'),
    'trunk': limbs_of.bones('trunk'),
    'skirt': [b for n in limbs_of.WHIPS for b in limbs_of.bones(n)],
}
SOFT_PARTS = ('cleft',)  # (it settles over what is under it: the self-hit pass lets it lie on it)
LOOSE_PARTS = ('skirt', 'trunk')  # thin whips about the root, whose passing into each other cannot be seen in play (the author, 2026-12-20)
SCALES = ['cleft', 'bulb']
SEVER = {}  # its death (bossDeathsDeep.ts `yeb`) drains it from the rim: nothing is cut away here
CHAINS = [  # what never rests, the game's own springs: each whip's outer half, the trunk's curl
    *[{'bones': limbs_of.bones(n)[1:], 'stiff': 20.0 + 3.0 * k, 'damp': 3.2, 'weight': 0.55, 'sway': [1.1 + 0.15 * k, 0.5 + 0.08 * k]}
      for k, n in enumerate(limbs_of.WHIPS)],
    {'bones': limbs_of.bones('trunk')[2:], 'stiff': 26.0, 'damp': 4.0, 'weight': 0.7, 'sway': [0.7, 0.4]},
]
FOLLOW = [(('pod', 'core', 'crown'), 3, 0.4), (('core', 'plateL', 'hookL'), 3, 0.45), (('core', 'plateR', 'hookR'), 3, 0.45)]
FOLLOW_SKIP = ()
_LIMBS = {}
OWN = ['bulb', 'cleft', 'plateL', 'hookL', 'plateR', 'hookR', 'crestL', 'crestTipL', 'crestR', 'crestTipR']
FREE = OWN + [b for n in limbs_of.WHIPS + ['trunk'] for b in limbs_of.bones(n)]


def limbs(sk) -> jointed.Limbed:
    if id(sk) not in _LIMBS:
        _LIMBS[id(sk)] = jointed.Limbed(sk, trunk=['pod', 'core', 'crown'], arms={}, legs={}, free=FREE)
    return _LIMBS[id(sk)]


REST_TIPS = {limbs_of.TIPS[n]: np.asarray(limbs_of.BY_NAME[n]['joints'][-1], float) for n in limbs_of.SUPPORTS + limbs_of.LASHES}


def base(sk, mod=None, hang=True):
    """The carried pose: afloat on its four supports, their claws on the ground where they were laid, the lashes held in coils."""
    b = limbs(sk).rest()
    b.update({k: v.copy() for k, v in REST_TIPS.items()})
    return b


def solve(sk, ch):
    """The body by its channels (jointed.Limbed: the trunk, the plates, crests, cleft, root, trunk and whips by name); then each of the
    six limbs reached from where its root is now to its claw's channel (a support's `foreL`, `foreR`, `footL`, `footR`, a lash's `lashL`,
    `lashR`) as one even bend, bowed toward `bow_<limb>` (in the root's frame; unless keyed, as yeb_limbs.support_pole and
    lash_pole lay them on the line to the claw), rippled by `wave_<limb>` (degrees, phase) if keyed; a lash
    raised round its inner side where `way_<lash>` is keyed -1."""
    from keykit import Channels
    from rig import qmul, qrot, quat
    ch = Channels(ch)
    rot, pos, said = limbs(sk).solve(sk, ch)
    wq, wp = sk.world(rot, pos)
    for name in limbs_of.SUPPORTS + limbs_of.LASHES:
        c = limbs_of.BY_NAME[name]
        bones = limbs_of.bones(name)
        first = sk.index(bones[0])
        up = sk.parent[first]
        root = wp[up] + qrot(wq[up], sk.head[first] - sk.head[up])
        rest_root = np.asarray(c['joints'][0], float)
        tip = limbs_of.TIPS[name]
        target = ch.v(tip, REST_TIPS[tip])
        if 'bow_' + name in ch:  # (keyed in the root's frame: it turns with the root)
            pole = qrot(wq[up], ch.v('bow_' + name))
        elif name in limbs_of.LASHES:  # (a lash's by the world's up: it rises and falls as the player sees it)
            pole = limbs_of.lash_pole(name, root, target, float(ch.v('way_' + name, 1.0)))
        else:  # (a support's on the line as the pod sees it, so that it pitches and rolls with the plates it keeps clear of)
            back = np.array([-wq[up][0], -wq[up][1], -wq[up][2], wq[up][3]])
            pole = qrot(wq[up], limbs_of.support_pole(name, qrot(back, root - wp[up]), qrot(back, target - wp[up])))
        joints, short = chain_arc.arc(root, target, c['length'], pole, len(bones))
        rot.update(chain_arc.lay(sk, bones, joints, wq[up]))
        if short > 0.005:
            said.append(f'{tip} is {short:.4f} m out of reach')
        amp, phase = ch.v('wave_' + name, (0.0, 0.0, 0.0))[:2]
        if abs(amp) > 1e-6:
            u = joints[-1] - joints[0]
            axis = np.cross(u, pole)
            axis = axis / max(float(np.linalg.norm(axis)), 1e-9)
            q_up = wq[up]
            for i, b in enumerate(bones):  # (each bone's ripple about the bend's own axis, turned into the bone's frame)
                world_axis = axis
                local = qrot(np.array([-q_up[0], -q_up[1], -q_up[2], q_up[3]]), world_axis)
                a = amp * np.sin(phase - 1.1 * i) * (i + 1) / len(bones)
                rot[b] = qmul(quat(local, a), rot[b])
                q_up = qmul(q_up, rot[b])
    return rot, pos, said


def clips(sk):
    import sys
    import yeb_clips
    return yeb_clips.clips(sk, sys.modules[__name__])
