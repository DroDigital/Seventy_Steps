"""
Nug (`public/creatures/models/nug.s7m`; "The Mound": "The ceremonies of Nug and Yeb sickened him especially"): its skeleton and what
the game reads of its body. Sheet: docs/creature_models/nug.md (its Reference synthesis: a mass, not an animal; the vertical maw; the
crown; the eyes; the hanging tentacles; claws and hooves), the Phase 15 review §48 (the blows' performers and shapes).

Its body was generated with Tripo AI (the sheet has the task) and brought unrigged (tripo_body.py --ahead x); nug_body.py closes it and
weights it. The skeleton is the module's own, fitted to that body: a trunk of four bones (the mass's low hips, its back, its chest and
the domed crown with its eye cluster), the two lips of the maw on their hinges at its sides, the long ridge hanging before the maw in
three bones, the red inside (`throat`), a fold in each flank and four knots down the back (these swell: `SCALES`), each forelimb from
its collar to its clawed hand, each hind leg from the hip to the hoofed foot; and the chains of nug_tentacles.py (six crown feelers, two
eye stalks, four hung tentacles), each dressed in its Tripo part. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import jointed
import tripo
from rig import Skeleton

import nug_body as made_by
import nug_tentacles as tentacles

ID = 'nug'
PLAN = 'jointed'
KIND = 'horror'
HEIGHT, RADIUS = 5.81, 1.96  # data/bodies.ts (the sheet's H / R)
OVER = 1.17  # the crown feelers' tips above its capsule (its entity's `model.over`; within the 7 m of its sprite's frames)
TRIS = (19000, 9000, 3600)  # a horror's budget raised as Mother Hydra's is, for the twelve chains its parts are laid on (docs/DECISIONS.md)
PAGE = 1024
OWN_MATTER = True  # its page's own colour measured into the meta (build.py): the ivory-pink of its hide
SKINS = ['base']
VIEW = (11.0, (0.0, 3.2, 0.3))
DENSITY = {'lipL': 1.25, 'lipR': 1.25, 'head': 1.2, 'handL': 1.15, 'handR': 1.15, 'beak0': 1.1}
SPARE_FIRST = 2.0

TRUNK = ((0.0, 2.0, -1.0), (0.0, 3.0, -0.75), (0.0, 4.0, -0.35), (0.0, 4.9, 0.1), (0.0, 5.75, 0.4))  # hips, back, chest, crown, its top
ARMS = {  # collar's root, shoulder, elbow, wrist, the claws' tips (each side its own: the body is not even)
    'L': ((0.9, 4.45, 0.0), (1.85, 4.0, 0.3), (2.25, 2.55, 0.25), (2.28, 1.0, 0.85), (2.45, 0.05, 1.8)),
    'R': ((-0.85, 4.4, -0.05), (-1.72, 3.9, 0.12), (-2.18, 2.2, -0.05), (-2.42, 1.0, 0.4), (-2.6, 0.05, 1.05)),
}
LEGS = {  # hip, knee, ankle, the hoof's tip
    'L': ((1.2, 2.25, -0.85), (2.05, 1.3, -0.55), (2.38, 0.55, -1.0), (2.42, 0.03, -0.22)),
    'R': ((-0.45, 2.2, -0.95), (-0.7, 1.3, -0.5), (-0.78, 0.6, -1.15), (-0.9, 0.03, -0.38)),
}
LIPS = {'L': ((0.62, 3.0, 0.55), (0.2, 3.0, 1.05)), 'R': ((-0.88, 3.0, 0.5), (-0.45, 3.0, 1.0))}  # each lip's hinge and its edge
THROAT = ((-0.12, 2.2, 0.35), (-0.12, 3.8, 0.75))
SIDES = (('L', 1.0), ('R', -1.0))
LIMBS = [n + s for s, _ in SIDES for n in ('clav', 'arm', 'fore', 'hand', 'thigh', 'shin', 'foot')]


class _Shaped:
    """The body built on (nug_body.shaped), as tripo.clay reads one: its points."""

    @property
    def P(self):
        return made_by.shaped()[0]


SHAPED = _Shaped()


class Mass(tripo.Fitted):
    """Its skeleton weighted to the body by region (nug_body.weights); a point of a chain's piece by its own piece (nug_tentacles),
    told by the mesh's faces where build.py gives them (`MESHED`)."""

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
        d = tentacles.dressed()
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
    for i, name in enumerate(('hips', 'spine', 'chest', 'head')):
        sk.bone(name, 'root' if i == 0 else ('hips', 'spine', 'chest')[i - 1], TRUNK[i], TRUNK[i + 1])
    for s, _ in SIDES:
        sk.bone('lip' + s, 'spine', *LIPS[s], kin=('chest', 'hips', 'throat'))  # (a lip lies on the maw's inside when it shuts)
    sk.bone('throat', 'spine', *THROAT, kin=('chest', 'hips'))
    beak = made_by.BEAK
    for k in range(3):
        sk.bone(f'beak{k}', 'head' if k == 0 else f'beak{k - 1}', beak[k], beak[k + 1] if k < 2 else beak[-1], kin=('chest', 'spine', 'lipL', 'lipR'))
    for s, sx in SIDES:
        c = np.asarray(made_by.FOLDS[s])
        sk.bone('fold' + s, 'spine', tuple(c - [0.3 * sx, 0.0, 0.0]), tuple(c), kin=('chest', 'hips'))
        collar, sh, el, wr, tip = ARMS[s]
        sk.bone('clav' + s, 'chest', collar, sh, kin=('spine', 'head'))
        sk.bone('arm' + s, 'clav' + s, sh, el, kin=('spine', 'chest'))  # (a limb lies against the flank it is set on)
        sk.bone('fore' + s, 'arm' + s, el, wr, kin=('spine',))
        sk.bone('hand' + s, 'fore' + s, wr, tip, kin=('spine',))
        hip, kn, an, toe = LEGS[s]
        sk.bone('thigh' + s, 'hips', hip, kn, kin=('spine',))
        sk.bone('shin' + s, 'thigh' + s, kn, an, kin=('spine', 'hips'))
        sk.bone('foot' + s, 'shin' + s, an, toe, kin=('spine', 'hips'))
    for k, c in enumerate(made_by.KNOTS):
        c = np.asarray(c)
        sk.bone(f'knot{k}', 'chest' if c[1] > 3.6 else 'spine', tuple(c + [0.0, 0.0, 0.35]), tuple(c), kin=('chest', 'spine', 'hips'))
    tentacles.add(sk)
    sk.__class__ = Mass
    return sk


_SK = []


def _sk():
    """One skeleton for what this module makes of itself (the pieces)."""
    if not _SK:
        _SK.append(skeleton())
    return _SK[0]


def body():
    """The mesh build.py collapses: the body made again on voxels (nug_body.shaped), then each chain's piece (nug_tentacles), so every
    level of detail collapses them with it."""
    P, T = made_by.shaped()
    p, t = tentacles.dressed().mesh(_sk(), len(P))
    return np.concatenate([P, p]), np.concatenate([np.asarray(T, int), t])


def clay():
    """A capsule about what each bone holds of the body (build.py reads them as its parts' capsules), and about each chain's bones its
    girth there."""
    c = tripo.clay(skeleton(), SHAPED, skip=tuple(tentacles.ALL))
    for bone, a, b, r in tentacles.capsules():
        c.cone(bone, np.asarray(a, float), np.asarray(b, float), r, r)
    return c


def spare(sk, points, owner):
    """What the collapse keeps more of: the lips and the ridge, the claws, the stalks' eyes."""
    names = np.array(sk.names)[owner]
    eyes = [tentacles.bones(n)[-1] for n in tentacles.STALKS]
    return 0.25 * np.isin(names, ['lipL', 'lipR', 'beak0', 'handL', 'handR', 'head']) + 0.2 * np.isin(names, eyes)


ANCHORS = {  # a named point on a bone, in the rest pose
    'maw': ('lipL', (-0.12, 2.2, 1.25)),  # the lips' meeting at the foot of the slit: where the bite closes
    'mawTop': ('head', (-0.1, 4.4, 1.45)),
    'throat': ('throat', (-0.12, 3.0, 0.7)),
    'crown': ('head', (0.0, 5.75, 0.3)),
    'fistL': ('handL', (2.4, 0.35, 1.35)), 'fistR': ('handR', (-2.55, 0.35, 0.8)),  # the knuckles a pound comes down on
    'handL': ('handL', (2.42, 0.0, 1.5)), 'handR': ('handR', (-2.58, 0.0, 0.85)),  # its contacts: the forefeet, and the hind hooves
    'footL': ('footL', (2.4, 0.0, -0.6)), 'footR': ('footR', (-0.84, 0.0, -0.75)),  # (render/models/modelSteps.ts: 'hand' is a fore)
    'shoulderL': ('armL', (2.0, 3.7, 0.45)), 'shoulderR': ('armR', (-1.95, 3.6, 0.35)),
    'rump': ('hips', (0.0, 1.55, -1.6)),
    'foldL': ('foldL', made_by.FOLDS['L']), 'foldR': ('foldR', made_by.FOLDS['R']),
    'back': ('knot0', made_by.KNOTS[0]),
    'beakTip': ('beak2', made_by.BEAK[-1]),
}

STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'nug_maw': ('maw',),
    'nug_pound': ('fistL',),
    'nug_pound_2': ('fistR',),
    'nug_roll': ('shoulderR',),
    'nug_burst': ('foldL', 'foldR'),  # (the ring breaks from the slits opened in the side folds)
}
LOOSES = {}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'mass': ['root', 'spine'],
    'rump': ['hips'],
    'chest': ['chest'],
    'crown': ['head'],
    'maw': ['lipL', 'lipR'],
    'throat': ['throat'],
    'beak': ['beak0', 'beak1', 'beak2'],
    'foldL': ['foldL'], 'foldR': ['foldR'],
    'back': [f'knot{k}' for k in range(len(made_by.KNOTS))],
    'shoulderL': ['clavL', 'armL'], 'shoulderR': ['clavR', 'armR'],
    'fistL': ['foreL', 'handL'], 'fistR': ['foreR', 'handR'],
    'haunchL': ['thighL', 'shinL', 'footL'], 'haunchR': ['thighR', 'shinR', 'footR'],
    'feelers': [b for n in tentacles.FEELERS for b in tentacles.bones(n)],
    'eyestalks': [b for n in tentacles.STALKS for b in tentacles.bones(n)],
    'tentacles': [b for n in tentacles.HANGERS for b in tentacles.bones(n)],
}
SOFT_PARTS = ('throat', 'foldL', 'foldR', 'maw')  # (they settle over what is under them: the self-hit pass lets them lie on it)
LOOSE_PARTS = ('feelers', 'tentacles')  # thin feelers whose passing into each other cannot be seen in play (the author, 2026-12-20)
SCALES = ['throat', 'foldL', 'foldR'] + [f'knot{k}' for k in range(len(made_by.KNOTS))]
SEVER = {}  # its death (bossDeathsDeep.ts `nug`) divides it into cells: nothing is cut away here
CHAINS = [  # what never rests, the game's own springs: each feeler's and hung tentacle's outer half, each stalk's eye
    *[{'bones': tentacles.bones(n)[3:], 'stiff': 22.0 + 3.0 * k, 'damp': 3.5, 'weight': 0.25, 'sway': [1.4 + 0.2 * k, 0.6 + 0.07 * k]}
      for k, n in enumerate(tentacles.FEELERS)],
    *[{'bones': tentacles.bones(n)[2:], 'stiff': 18.0 + 3.0 * k, 'damp': 3.0, 'weight': 0.6, 'sway': [1.0, 0.5 + 0.1 * k]}
      for k, n in enumerate(tentacles.HANGERS)],
    *[{'bones': tentacles.bones(n)[2:], 'stiff': 40.0, 'damp': 6.0, 'weight': 0.0, 'sway': [0.8, 0.35 + 0.1 * k]} for k, n in enumerate(tentacles.STALKS)],
]
FOLLOW = [(('chest', 'head'), 3, 0.4), (('head', 'beak0', 'beak1', 'beak2'), 3, 0.5)]  # the crown a little behind the trunk, the ridge behind the crown
FOLLOW_SKIP = ()
_LIMBS = {}
FREE = ['lipL', 'lipR', 'throat', 'beak0', 'beak1', 'beak2', 'foldL', 'foldR', *[f'knot{k}' for k in range(len(made_by.KNOTS))], *tentacles.ALL]


def limbs(sk) -> jointed.Limbed:
    if id(sk) not in _LIMBS:
        _LIMBS[id(sk)] = jointed.Limbed(
            sk,
            trunk=['hips', 'spine', 'chest', 'head'],
            arms={s: ('clav' + s, 'arm' + s, 'fore' + s, 'hand' + s) for s in 'LR'},
            legs={s: ('thigh' + s, 'shin' + s, 'foot' + s) for s in 'LR'},
            free=FREE,
        )
    return _LIMBS[id(sk)]


ELBOWS = {'L': (0.7, 0.0, -0.7), 'R': (-0.15, 0.0, -1.0)}  # which way each elbow is turned from shoulder to wrist at rest: out and back
KNEES = {'L': (0.5, 0.0, 0.85), 'R': (-0.1, 0.0, 1.0)}  # and each knee: forward (the hind legs folded under it)


def base(sk, mod=None, hang=True):
    """The carried pose: crouched on all four, the forefeet set wide on their claws, the maw shut."""
    b = limbs(sk).rest()
    for s in 'LR':
        b['elbow' + s] = ELBOWS[s]
        b['knee' + s] = KNEES[s]
    return b


CARRY = {}
DROP = 0.3  # metres the bulk is carried lower than it was made: its limbs stand bent under it, with the slack to bear it as it shifts
BEND, TWIST = 75.0, 30.0  # degrees a hand bends off its forearm's line (from how it was made) and turns about it, at most (the author, 2026-12-20)
CLEAR = 0.18  # metres the ridge's tip is kept above the ground, swung forward at its root as far as it needs


def _soft(x, most):
    """`x` as it is up to two thirds of `most`, and never past `most` however far it is asked."""
    free = most * 2.0 / 3.0
    return x if x <= free else free + (most - free) * (1.0 - np.exp(-(x - free) / (most - free)))


def _wrist(sk, s, local):
    """A hand's turn on its forearm made one a wrist can do: its turn about the forearm (the twist) and off its line (the bend), each
    held softly within `TWIST` and `BEND` of how it was made."""
    from rig import qmul, qinv, quat
    fa = sk.head[sk.index('hand' + s)] - sk.head[sk.index('fore' + s)]
    fa = fa / np.linalg.norm(fa)
    q = np.asarray(local, float) * (1.0 if local[3] >= 0.0 else -1.0)
    p = float(q[:3] @ fa)
    tw = np.array([*(fa * p), q[3]])
    tw = tw / max(float(np.linalg.norm(tw)), 1e-9)
    swing = qmul(q, qinv(tw))
    t = float(np.degrees(2.0 * np.arctan2(float(tw[:3] @ fa), tw[3])))
    t = (t + 180.0) % 360.0 - 180.0
    sw = swing * (1.0 if swing[3] >= 0.0 else -1.0)
    b = float(np.degrees(2.0 * np.arccos(min(1.0, sw[3]))))
    ax = sw[:3] / max(float(np.linalg.norm(sw[:3])), 1e-9)
    swing = quat(ax, _soft(b, BEND)) if b > 1e-3 else swing
    return qmul(swing, quat(fa, np.sign(t) * _soft(abs(t), TWIST)))


SWAY = 12.0  # how alike two ways of clearing the ground may cost (degrees) before the ridge eases from one to the other


def _clear(sk, rot, pos, ground):
    """The ridge swung forward at its root (about the crown's own pitch) as far as keeps its tip `CLEAR` above the `ground`: solved for the
    turn that lifts it so, in closed form (it moves smoothly with the pose: no searching step by step)."""
    from rig import qinv, qmul, qrot, quat
    i = sk.index('beak0')
    up = sk.parent[i]
    wq, wp = sk.world(rot, pos)
    bone, at = ANCHORS['beakTip']
    b = sk.index(bone)
    tip = wp[b] + qrot(wq[b], np.asarray(at, float) - sk.head[b])
    least = ground + CLEAR
    if tip[1] >= least:
        return
    ax = qrot(wq[up], np.array([-1.0, 0.0, 0.0]))  # (a turn about it by a positive angle brings a hanging tip forward)
    v = tip - wp[i]
    cr, along = np.cross(ax, v), ax * float(ax @ v)

    # (the tip's height over the turn t is c + R cos(t - t0), highest at t0: the least turn either way that clears it, or t0 itself where
    # none does, so the answer runs on from frame to frame; forward up to 110 degrees, back over the crown up to 45)
    ca, sa, c = v[1] - along[1], cr[1], wp[i][1] + along[1]
    big, t0 = float(np.hypot(ca, sa)), float(np.arctan2(sa, ca))
    give = float(np.arccos(np.clip((least - c) / big, -1.0, 1.0))) if c + big >= least else 0.0
    ways = []
    for r in (t0 - give, t0 + give):  # (each root both ways round: forward, and back the other way)
        r = (float(np.degrees(r)) + 180.0) % 360.0 - 180.0
        ways += [r, r - 360.0 * np.sign(r)]
    cost = np.array([w if w >= 0.0 else -w * 110.0 / 45.0 for w in ways])  # (a turn back costs as its share of the 45 allowed it)
    weight = np.exp(-(cost - cost.min()) / SWAY)  # (the cheapest way, eased into the next where two cost alike: no snap from one to the other)
    t = float(weight @ np.clip(ways, -45.0, 110.0) / weight.sum())
    rot['beak0'] = qmul(qinv(wq[up]), qmul(quat(ax, t), wq[i]))


def solve(sk, ch):
    from keykit import Channels
    ch = Channels(ch)
    ch['hips'] = ch.v('hips') + [0.0, -DROP, 0.0]
    rot, pos, said = limbs(sk).solve(sk, ch)
    for s in 'LR':
        rot['hand' + s] = _wrist(sk, s, rot['hand' + s])
    _clear(sk, rot, pos, float(ch.v('ground', (0.0,))[0]))  # (`ground`: how high it is; lower the while it comes up from under)
    return rot, pos, said


def clips(sk):
    import sys
    import nug_clips
    return nug_clips.clips(sk, sys.modules[__name__])
