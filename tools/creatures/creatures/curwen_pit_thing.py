"""
The Thing in Curwen's Pits ("The Case of Charles Dexter Ward"): its skeleton and what the game reads of its body. The sheet is
docs/creature_models/curwen_pit_thing.md, its table docs/CREATURE_REVIEWS.md §21 (decided 2026-12-07, Phase 10). The tale will not
describe it: "Nature had never made it in this form, for it was too palpably unfinished. The deficiencies were of the most surprising
sort, and the abnormalities of proportion could not be described"; "something dark was leaping clumsily and frantically up and down at
the bottom of the narrow shaft". The body is Tripo AI's, changed by hand and weighted here (curwen_pit_thing_body.py); the skeleton is
ours: a short spine (the haunches down in the well, the trunk, the crown with its mouth gaping upward), the lower jaw, the long limb
(its last joints a soft chain: boneless), the arm with the half-made hand, and the stump. It stands in its well: "the brick-faced top of
a cylindrical well perhaps a yard and a half in diameter", the well's brick lip made by hand on the root (curwen_pit_thing_well.py),
which never moves; the body leaps in it by its haunches' place (`pith_at`). Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import tripo
from rig import Skeleton, between, euler, qinv, qmul, qrot, slerp

import curwen_pit_thing_body as made_by
import curwen_pit_thing_well as well

ID = 'curwen_pit_thing'
PLAN = 'jointed'  # (jointed limbs on a soft trunk: its trunk's skin weighted to a short spine of its own)
KIND = 'horror'
HEIGHT, RADIUS = 1.68, 0.864  # data/bodies.ts: blob, scale 2.4 (it shows from the well's mouth to its chest, 1.5 m)
TRIS = (14000, 6800, 3000)  # a horror's budget (docs/CREATURE_MODELS.md, Triangles), as Simon Orne's
EXTRA_TRIS = well.TRIS  # of the first level's: the well's lip and the stump, made by hand (extras)
PAGE = 1024
OWN_MATTER = True
SKINS = ['base']
VIEW = (3.4, (0.0, 0.8, 0.2))  # check.py's and build.py's pictures
OVER = 0.53  # its rest pose (never drawn: it stands raised out of its well, SUNK) over its capsule (its entity's `model.over`)
SUNK = np.array([0.0, -made_by.RISE, 0.0])  # where its haunches are carried: let down into the well from the rest pose
DENSITY = {'crown': 1.4, 'maw': 1.4, 'pith': 0.75}


def _p(q):
    return made_by.place(np.asarray(q, float))[0]


RAW = {  # its joints as made (the download's metres), placed by the body's own changes
    'pith': (0.0, 0.15, -0.02), 'hulk': (0.0, 0.4, -0.02), 'crown': (0.0, 0.62, 0.0), 'top': (0.0, 0.92, -0.02),
    'hinge': made_by.HINGE, 'chin': (0.0, 0.5, 0.33), 'mouth': made_by.MOUTH,
    **{'L' + k: v for k, v in made_by.LONG.items()}, **{'H' + k: v for k, v in made_by.HAND.items()},
}
RAW['Lfore'] = tuple((np.add(RAW['Lelbow'], RAW['Lwrist']) / 2).tolist())
RAW['Lpalm'] = tuple((np.add(RAW['Lwrist'], RAW['Ltip']) / 2).tolist())
J = {k: _p(v) for k, v in RAW.items()}
EYES_RAW = {'eyeA': (0.115, 0.828, 0.163), 'eyeB': (-0.143, 0.561, 0.112), 'eyeC': (-0.13, 0.512, 0.109)}  # one high on its left, two low together on its right (on the body)
CHAIN = [('longA', 'Lshoulder', 'Lelbow'), ('longB', 'Lelbow', 'Lfore'), ('longC', 'Lfore', 'Lwrist'), ('longD', 'Lwrist', 'Lpalm'), ('longE', 'Lpalm', 'Ltip'),
         ('handA', 'Hshoulder', 'Helbow'), ('handB', 'Helbow', 'Hwrist'), ('handC', 'Hwrist', 'Htip')]
SPINE = [('pith', 'root', 'pith', 'hulk'), ('hulk', 'pith', 'hulk', 'crown'), ('crown', 'hulk', 'crown', 'top')]


class Thing(tripo.Fitted):
    """Its skeleton, its skin the body's own as weighted here (curwen_pit_thing_body.weights)."""

    def dense(self):
        if getattr(self, '_w', None) is None:
            from scipy.spatial import cKDTree
            segs = {n: (np.array(RAW[a]), np.array(RAW[b])) for n, a, b in CHAIN}
            segs['hulk'] = (np.array(RAW['hulk']), np.array(RAW['crown']))
            self._w = made_by.weights(self.names, segs)
            self._near = cKDTree(made_by.made().P)
        return self._w

    @property
    def body(self):
        return made_by.made()


def skeleton():
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    for name, parent, a, b in SPINE:
        sk.bone(name, parent, J[a], J[b])
    sk.bone('maw', 'crown', J['hinge'], J['chin'])
    for name, a, b in CHAIN:
        parent = 'hulk' if name in ('longA', 'handA') else CHAIN[[c[0] for c in CHAIN].index(name) - 1][0]
        sk.bone(name, parent, J[a], J[b])
    sk.bone('stump', 'hulk', well.STUMP[0], well.STUMP[1])
    sk.__class__ = Thing
    return sk


def body():
    return made_by.mesh()


def clay():
    """No clay: a capsule about what each bone holds of the body, and the stump's own."""
    sk = skeleton()
    c = tripo.clay(sk, made_by.made(), skip=('stump',))
    c.cone('stump', np.asarray(well.STUMP[0], float), np.asarray(well.STUMP[1], float), well.STUMP_R[0] * 0.85, well.STUMP_R[1] * 0.85)
    return c


def extras(sk, body_p, body_t):
    return [well.lip(), well.stump()]


def spare(sk, points, owner):
    """What the collapse keeps more of: the crown (the mouth's ring of teeth, the eyes) and the hands; less of the haunches, never seen."""
    names = np.array(sk.names)[owner]
    return 0.2 * np.isin(names, ['crown', 'maw', 'handC', 'longE']) - 0.15 * np.isin(names, ['pith'])


ANCHORS = {  # a named point on a bone, in the rest pose
    **{n: ('crown' if n == 'eyeA' else 'hulk', tuple(_p(v))) for n, v in EYES_RAW.items()},
    'mouth': ('crown', tuple(J['mouth'])),
    'muzzle': ('crown', tuple(_p((0.0, 0.6, 0.34)))),  # the mouth's front lip
    'crown': ('crown', tuple(J['top'])),
    'chin': ('maw', tuple(J['chin'])),
    'tipLong': ('longE', tuple(J['Ltip'])),
    'foreLong': ('longC', tuple(J['Lwrist'])),
    'palmHand': ('handC', tuple((J['Hwrist'] + J['Htip']) / 2)),
    'tipHand': ('handC', tuple(J['Htip'])),  # the half-made fingers' ends
    'stumpEnd': ('stump', tuple(well.STUMP[1])),
}

STRIKES = {  # what delivers each blow (check.py)
    'pit_reach': ('tipLong', 'foreLong', 'mouth', 'chin'),  # the long limb seizes, the teeth after
    'pit_thrash': ('tipLong', 'foreLong', 'palmHand', 'tipHand', 'stumpEnd'),  # its limbs flailed round the well's mouth
    'pit_leap': ('mouth', 'chin', 'foreLong', 'palmHand', 'tipHand', 'tipLong'),  # its whole weight, fallen across the lip
}
LOOSES = {}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'trunk': ['root', 'pith', 'hulk', 'crown'], 'teeth': ['maw'],
    'limbLong': ['longA', 'longB', 'longC', 'longD', 'longE'], 'limbHand': ['handA', 'handB', 'handC'], 'limbStump': ['stump'],
}
SEVER = {}
CHAINS = [  # what never rests: the long limb's boneless end, dragging late behind every move
    {'bones': ['longD', 'longE'], 'stiff': 60.0, 'damp': 6.0, 'weight': 0.4, 'sway': [6.0, 0.35]},
]
FOLLOW = [(('hulk', 'crown'), 3, 0.4)]  # follow-through (motion.py): the crown a little behind the trunk's heave


LAID = {  # the carried pose's limbs, each bone laid along a way in the model's frame: the long limb out over the lip and along the floor
    # before it, to its left; the half-made hand over the lip at its right, its fingers on the floor
    'longA': (0.55, -0.55, 0.62), 'longB': (0.32, -0.3, 0.9), 'longC': (0.3, -0.2, 0.93), 'longD': (0.05, -0.1, 1.0), 'longE': (-0.12, -0.04, 1.0),
    'handA': (-0.55, -0.42, 0.72), 'handB': (-0.2, -0.32, 0.93), 'handC': (0.1, -0.3, 0.95),
}
_BASE = {}


def base(sk, mod=None, **_):
    """The carried pose: crouched in the well's mouth, the long limb laid out over the lip on the floor before it, the half-made hand
    gripping the floor at its right, the jaw a little open."""
    if id(sk) not in _BASE:
        b = {'pith': (0.0, 0.0, 0.0), 'hulk': (0.0, 0.0, 0.0), 'crown': (0.0, 0.0, 0.0), 'maw': (8.0, 0.0, 0.0), 'stump': (0.0, 0.0, 0.0),
             **{n: (0.0, 0.0, 0.0) for n in LAID}, 'pith_at': (0.0, 0.0, 0.0), 'longAim': (0.0, 0.0, 0.0, 0.0), 'handAim': (0.0, 0.0, 0.0, 0.0)}
        b = {k: np.asarray(v, float) for k, v in b.items()}
        _BASE[id(sk)] = dict(b, **lay(sk, b, LAID))
    return {k: np.array(v) for k, v in _BASE[id(sk)].items()}


def yxz(q):
    """A turn as the rig's euler degrees (rig.euler: yaw, then pitch, then roll)."""
    x, y, z, w = q
    m = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
                  [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]])
    p = np.arcsin(-np.clip(m[1, 2], -1.0, 1.0))
    return np.degrees([p, np.arctan2(m[0, 2], m[2, 2]), np.arctan2(m[1, 0], m[1, 1])])


def lay(sk, keys, ways):
    """The turns (degrees) that lay each bone named in `ways` along its way (the model's frame), parents first, over the pose `keys`."""
    from keykit import Channels
    rot, pos, _ = solve(sk, Channels({k: np.asarray(v, float) for k, v in keys.items()}))
    out = {}
    for n in sk.names:
        if n in ways:
            i = sk.index(n)
            wq, _ = sk.world(rot, pos)
            way = np.asarray(ways[n], float)
            rot[n] = qmul(qinv(wq[sk.parent[i]]), between(sk.tail[n] - sk.head[i], way / np.linalg.norm(way)))
            out[n] = yxz(rot[n])
    return out


AIMS = {'longAim': ['longA', 'longB', 'longC', 'longD', 'longE'], 'handAim': ['handA', 'handB', 'handC']}


def solve(sk, ch):
    """Each bone's turn from its channel (degrees); the haunches' place from `pith_at` (the leap) under SUNK; and a limb thrown straight at a
    point (`longAim`, `handAim`: the share, then the point in the model's frame), laid over its keyed turns by that share; then the
    limbs kept out of the well's bricks (curwen_pit_thing_well.over_lip)."""
    rot, pos = {}, {}
    for name in sk.names:
        if name in ch:
            rot[name] = euler(*ch.v(name))
    pos['pith'] = SUNK + np.asarray(ch.v('pith_at'), float)
    for key, bones in AIMS.items():
        aim = np.asarray(ch.v(key, (0.0, 0.0, 0.0, 0.0)), float)
        if aim[0] > 1e-4:
            _throw(sk, rot, pos, bones, aim[1:], float(min(1.0, aim[0])))
    return well.over_lip(sk, rot, pos), pos, []


def _throw(sk, rot, pos, bones, target, share):
    """The chain `bones` swung, by `share` of the way, to lie straight from its root toward `target` (each bone the shortest way from
    where its keys have it: no twist, and never round the far side)."""
    wq, wp = sk.world(rot, pos)
    first = sk.index(bones[0])
    way = target - wp[first]
    way = way / max(np.linalg.norm(way), 1e-9)
    parent_q = wq[sk.parent[first]]
    for n in bones:
        i = sk.index(n)
        have = qmul(parent_q, rot.get(n, np.array([0.0, 0.0, 0.0, 1.0])))
        swing = slerp(np.array([0.0, 0.0, 0.0, 1.0]), between(qrot(have, sk.tail[n] - sk.head[i]), way), share)
        rot[n] = qmul(qinv(parent_q), qmul(swing, have))
        parent_q = qmul(parent_q, rot[n])


def clips(sk):
    import sys
    import curwen_pit_thing_clips
    return curwen_pit_thing_clips.clips(sk, sys.modules[__name__])
