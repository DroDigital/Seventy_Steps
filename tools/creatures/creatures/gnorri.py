"""
The gnorri (Through the Gates of the Silver Key: "that fabulous town of turrets atop the hollow cliffs of glass overlooking the twilight
sea wherein the bearded and finny Gnorri build their singular labyrinths"): its skeleton and what the game reads of its body. Sheet:
docs/creature_models/gnorri.md (Phase 16b).

Its body, its beard and its forearm fins were generated with Tripo AI (the sheet has the tasks) and brought unrigged. gnorri_body.py grows
the body to 1.70 m, pares it, cuts its mouth and weights it; gnorri_parts.py lays the beard along the jaw and stands a fan on the outer edge
of each forearm. The skeleton is this module's own: a stooped trunk carrying the head low and ahead, a jaw under the plate of bone, long
arms on hands of two pairs of fingers and a thumb, a beast's legs folded at the hock on flat feet, four bones down the sail, three rays to a
fan and three strands of three links to the beard; and one bone more for the block of stone it throws (gnorri_block.py), put away in its chest.
gnorri_rig.py turns a clip's channels into its bones. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import region_skin as rs
import tripo
from rig import Skeleton

import gnorri_block as block
import gnorri_body as made_by
import gnorri_parts as parts
from gnorri_body import placed as at
from gnorri_rig import Rig

ID = 'gnorri'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.70, 0.44  # data/bodies.ts (the sheet's H / R)
TRIS = (5000, 2500, 1150)  # a jointed standard enemy's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 256
OWN_MATTER = True  # its page's own colour measured into the meta (build.py): the wet deep teal hide
SKINS = ['base']
VIEW = (2.3, (0.0, 0.85, 0.1))
FINS = [f'fin{k}{s}' for s in 'LR' for k in (1, 2, 3)]
BEARD = [f'beard{s}{k}' for s in 'MLR' for k in (1, 2, 3)]
CREST = [f'crest{k + 1}' for k in range(made_by.CRESTS)]
FINGERS = ('th', 'f1a', 'f1b', 'f2a', 'f2b')
DENSITY = {'head': 1.7, 'jaw': 1.7, 'stone': 0.42, **{n: 1.15 for n in FINS}, 'handL': 1.2, 'handR': 1.2,
           **{f + s: 1.2 for f in FINGERS for s in 'LR'}}
SPARE_FIRST = 2.4
EXTRA_TRIS = block.TRIS

J = {k: at(*v) for k, v in {  # joints at rest on the body as made, metres (moved ahead with it: gnorri_body.AHEAD)
    'hips': (0.0, 0.76, -0.28), 'spine': (0.0, 0.93, -0.25), 'chest': (0.0, 1.14, -0.16), 'neck': (0.0, 1.21, 0.06), 'head': (0.0, 1.16, 0.22),
    'nose': (0.0, 0.92, 0.50), 'jaw': (0.0, 0.872, 0.30), 'chin': (0.0, 0.785, 0.44),
    'scap': (0.15, 1.30, -0.10), 'shoulder': (0.38, 1.25, -0.14), 'elbow': (0.655, 0.96, -0.29), 'wrist': (0.755, 0.575, -0.07),
    'knuckle': (0.785, 0.395, -0.035),
    'f1a': (0.770, 0.395, 0.010), 'f1b': (0.752, 0.285, 0.006), 'f1': (0.662, 0.178, -0.067),
    'f2a': (0.795, 0.390, -0.100), 'f2b': (0.765, 0.285, -0.120), 'f2': (0.665, 0.220, -0.160),
    'th': (0.675, 0.530, 0.000), 'thumb': (0.583, 0.340, 0.015),
    'thigh': (0.125, 0.75, -0.28), 'knee': (0.170, 0.425, -0.070), 'hock': (0.135, 0.325, -0.335), 'ankle': (0.165, 0.075, -0.285),
    'ball': (0.200, 0.045, -0.190), 'toe': (0.215, 0.020, -0.090),
}.items()}
J['heel'] = J['ankle'][2] - 0.045  # (biped_gait.py's footwork: where the heel's pad ends)
PALM = (-1.0, 0.05, 0.05)  # the way the left palm faces at rest: in, toward the thigh


def mx(p):
    return (-p[0], p[1], p[2])


class _Shaped:
    """The body built on (the body, the beard and both fins joined: `body`), as tripo.clay reads one: its points."""

    @property
    def P(self):
        return body()[0]


SHAPED = _Shaped()


class Gnorri(tripo.Fitted):
    """Its skeleton, weighted to each piece the body is joined of by that piece's own rule."""

    def dense(self):
        if getattr(self, '_w', None) is None:
            from scipy.spatial import cKDTree
            self._w = np.concatenate([made_by.weights(self.names, self, made_by.shaped()[0]), parts.beard_weights(self.names, parts.beard()[0]),
                                      parts.fin_weights(self.names, 'L'), parts.fin_weights(self.names, 'R')])
            self._near = cKDTree(SHAPED.P)
        return self._w

    @property
    def body(self):
        return SHAPED

    def __reduce__(self):  # (the self-hit workers read a plain skeleton: hitpool.py; the body's weights stay behind)
        return (Skeleton, (), {k: v for k, v in self.__dict__.items() if k not in ('_w', '_near')})


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    sk.bone('hips', 'root', J['hips'], J['spine'])
    sk.bone('spine', 'hips', J['spine'], J['chest'])
    sk.bone('chest', 'spine', J['chest'], J['neck'])
    sk.bone('neck', 'chest', J['neck'], J['head'], kin=('spine',))
    sk.bone('head', 'neck', J['head'], J['nose'], kin=('chest',))
    sk.bone('jaw', 'head', J['jaw'], J['chin'], kin=('neck',))
    for k, on in enumerate(('head', 'neck', 'chest', 'spine')):
        mid = (k + 0.5) / made_by.CRESTS
        a, b = made_by.on_sail(mid)[0], made_by.on_sail(mid, 0.15)[0]
        sk.bone(CREST[k], on, at(*a), at(*b), kin=('head', 'neck', 'chest', 'spine', 'hips', *CREST[:k]))
    for s, f in (('L', lambda p: p), ('R', mx)):
        sk.bone('scap' + s, 'chest', f(J['scap']), f(J['shoulder']), kin=('spine', 'neck', 'head'))
        sk.bone('arm' + s, 'scap' + s, f(J['shoulder']), f(J['elbow']), kin=('chest', 'neck'))
        sk.bone('fore' + s, 'arm' + s, f(J['elbow']), f(J['wrist']))
        sk.bone('hand' + s, 'fore' + s, f(J['wrist']), f(J['knuckle']))
        sk.bone('th' + s, 'hand' + s, f(J['th']), f(J['thumb']))
        for d in ('f1', 'f2'):
            sk.bone(f'{d}a{s}', 'hand' + s, f(J[d + 'a']), f(J[d + 'b']))
            sk.bone(f'{d}b{s}', f'{d}a{s}', f(J[d + 'b']), f(J[d]))
        sk.bone('thigh' + s, 'hips', f(J['thigh']), f(J['knee']), kin=('spine',))
        sk.bone('shin' + s, 'thigh' + s, f(J['knee']), f(J['hock']))
        sk.bone('meta' + s, 'shin' + s, f(J['hock']), f(J['ankle']), kin=('thigh' + s,))
        sk.bone('foot' + s, 'meta' + s, f(J['ankle']), f(J['ball']))
        sk.bone('toe' + s, 'foot' + s, f(J['ball']), f(J['toe']))
        for k, (a, b) in enumerate(parts.rays()):
            sk.bone(f'fin{k + 1}{s}', 'fore' + s, f(tuple(a)), f(tuple(b)), kin=('arm' + s, *[f'fin{i + 1}{s}' for i in range(k)]))
    for s in 'MLR':
        links = parts.strand(s)
        for k in range(3):
            sk.bone(f'beard{s}{k + 1}', 'jaw' if k == 0 else f'beard{s}{k}', tuple(links[k]), tuple(links[k + 1]),
                    kin=('head', 'neck', 'jaw', *BEARD_BEFORE[s]))
    sk.bone('stone', 'chest', block.AT, (block.AT[0], block.AT[1], block.AT[2] + block.SIZE[2] / 2),
            kin=('hips', 'spine', 'neck', 'head', 'scapL', 'scapR', *CREST))
    sk.__class__ = Gnorri
    return sk


# (the locks lie against each other)
BEARD_BEFORE = {'M': (), 'L': tuple(f'beardM{k}' for k in (1, 2, 3)), 'R': tuple(f'beard{s}{k}' for s in 'ML' for k in (1, 2, 3))}
_BODY = []


def body():
    """The mesh build.py collapses: the body (gnorri_body.shaped), the beard and the two fins (gnorri_parts), one after another."""
    if not _BODY:
        points, tris, n = [], [], 0
        for p, t in (made_by.shaped(), parts.beard(), parts.fin('L'), parts.fin('R')):
            points.append(np.asarray(p, float))
            tris.append(np.asarray(t, int) + n)
            n += len(p)
        _BODY.append((np.concatenate(points), np.concatenate(tris)))
    return _BODY[0]


def clay():
    """A capsule about what each bone holds of the body (build.py reads them as its parts' capsules)."""
    return tripo.clay(skeleton(), SHAPED)


def extras(sk, body_p, body_t):
    """The block of stone, rigid on its own bone."""
    p, t = block.laid()
    return [{'points': p, 'tris': t, 'bones': ['stone'] * len(p)}]


def spare(sk, points, owner):
    """What the collapse keeps more of: the plate of bone, the fans' rays, the claws, the sail's edge and the locks' ends."""
    names = np.array(sk.names)[owner]
    keep = np.zeros(len(points))
    for bones, share in ((('head', 'jaw'), 0.55), (FINS, 0.9), (BEARD, 0.25), (CREST, 0.35), ([f + s for f in FINGERS for s in 'LR'], 0.3),
                         (['toeL', 'toeR'], 0.25)):
        keep[np.isin(names, bones)] = share
    return keep


def _held(bones, w, names):
    return (w * np.isin(bones, names)).sum(1)


def _breath(p, n, bones, w):
    """The barrel of the chest filled: its flanks and its underside out along the skin, none at the arms' roots or the sail."""
    q = made_by.raw(p)
    share = _held(bones, w, ['spine', 'chest', 'neck']) * rs.smooth(0.72, 0.88, q[:, 1]) * rs.smooth(1.42, 1.2, q[:, 1])
    share *= rs.smooth(0.16, 0.02, q[:, 2]) * rs.smooth(0.34, 0.22, np.abs(q[:, 0]))
    return n * (0.032 * share)[:, None]


def _throat(p, n, bones, w):
    """The throat filled with brine: the skin between the jaw and the breast swollen down and out, a sac as a frog's."""
    q = made_by.raw(p)
    r = np.linalg.norm((q - [0.0, 0.93, 0.17]) / [0.17, 0.13, 0.20], axis=1)
    share = rs.smooth(1.0, 0.25, r) * np.clip(0.35 - n[:, 1], 0.0, 1.0) * _held(bones, w, ['chest', 'neck', 'head'])
    return (n * [1.0, 0.8, 0.5] + [0.0, -0.35, 0.05]) * (0.085 * share)[:, None]


def _stone(p, n, bones, w):
    """The block put away: drawn down to a speck inside the chest."""
    on = _held(bones, w, ['stone']) > 0.5
    return ((np.asarray(block.AT) - p) * 0.994 + [0.0, 0.0005, 0.0]) * on[:, None]


MORPHS = {'breath': _breath, 'throat': _throat, 'stone': _stone}
HIDES = {'stone': (('stone',), 'chest')}  # struck nowhere while it is put away

_RAY = parts.rays()
ANCHORS = {  # a named point on a bone, in the rest pose
    'mouth': ('head', at(0.0, 0.836, 0.45)), 'brow': ('head', at(0.0, 1.10, 0.51)), 'chin': ('jaw', at(0.0, 0.775, 0.445)),
    'crown': ('crest2', at(0.0, 1.64, 0.06)), 'chest': ('chest', at(0.0, 0.93, 0.09)), 'back': ('chest', at(0.0, 1.53, -0.14)),
    'throat': ('neck', at(0.0, 0.92, 0.16)), 'beardTip': ('beardM3', tuple(parts.strand('M')[3])), 'stone': ('stone', block.AT),
}
for _s, _f in (('L', lambda p: p), ('R', mx)):
    ANCHORS.update({
        'shoulder' + _s: ('scap' + _s, _f(at(0.40, 1.28, -0.02))), 'elbow' + _s: ('fore' + _s, _f(at(0.70, 0.98, -0.36))),
        'palm' + _s: ('hand' + _s, _f(at(0.705, 0.45, -0.03))), 'knuckle' + _s: ('hand' + _s, _f(at(0.845, 0.40, -0.03))),
        'wrist' + _s: ('hand' + _s, _f(J['wrist'])),
        'claw' + _s: ('f1b' + _s, _f(at(0.662, 0.172, -0.067))), 'claws' + _s: ('f2b' + _s, _f(at(0.665, 0.215, -0.160))),
        'pads' + _s: ('f1b' + _s, _f(at(0.700, 0.240, -0.02))), 'thumb' + _s: ('th' + _s, _f(J['thumb'])),
        'finHorn' + _s: ('fin1' + _s, _f(tuple(_RAY[0][1]))), 'finTip' + _s: ('fin2' + _s, _f(tuple(_RAY[1][1]))),
        'finEdge' + _s: ('fin3' + _s, _f(tuple(_RAY[2][1]))),
        'heel' + _s: ('foot' + _s, _f(at(0.165, 0.004, -0.325))), 'ball' + _s: ('foot' + _s, _f(at(0.200, 0.004, -0.190))),
        'foot' + _s: ('foot' + _s, _f(at(0.185, 0.004, -0.245))), 'knee' + _s: ('shin' + _s, _f(at(0.175, 0.44, 0.0))),
        'hip' + _s: ('thigh' + _s, _f(J['thigh'])),
    })

STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'gnorri_fin': ('finEdgeR', 'finTipR', 'finHornR'),
    'gnorri_set': ('palmL', 'palmR', 'padsL', 'padsR'),
    'gnorri_surge': ('brow', 'chest', 'shoulderL', 'shoulderR'),
    'gnorri_build': ('palmR', 'padsR'), 'gnorri_build_2': ('palmL', 'padsL'),
    'gnorri_build_3': ('palmL', 'palmR', 'padsL', 'padsR'),
}
LOOSES = {'gnorri_brine': 'mouth', 'gnorri_stone': 'stone'}  # what leaves it, on the frame the simulation looses it (the block, off its right palm)
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'body': ['root', 'hips', 'spine'],
    'chest': ['chest', 'neck'],
    'head': ['head', 'crest1'],
    'jaw': ['jaw'],
    'beard': list(BEARD),
    'crest': ['crest2', 'crest3', 'crest4'],
    'shoulderL': ['scapL'], 'shoulderR': ['scapR'],
    'armL': ['armL'], 'armR': ['armR'],
    'forearmL': ['foreL'], 'forearmR': ['foreR'],
    'finL': FINS[:3], 'finR': FINS[3:],
    'handL': [f + 'L' for f in ('hand', *FINGERS)], 'handR': [f + 'R' for f in ('hand', *FINGERS)],
    'thighL': ['thighL'], 'thighR': ['thighR'],
    'shinL': ['shinL', 'metaL'], 'shinR': ['shinR', 'metaR'],
    'footL': ['footL', 'toeL'], 'footR': ['footR', 'toeR'],
    'stone': ['stone'],
}
SEVER = {'head': 'kill', 'forearmL': 'kill', 'forearmR': 'kill'}  # the sheet: cap the neck and the forearms for a killing cut
CLOTH = ('beard',)  # wet locks that lie on what they hang against, as a cloth does
LOOSE_PARTS = ('finL', 'finR')  # thin rays that brush the thigh and the flank they swing past: unseen in play

CHAINS = [  # what never rests, on top of what each clip swings (gnorri_dress.py): the locks answer how the game moves it
    {'bones': [f'beardM{k}' for k in (1, 2, 3)], 'stiff': 120.0, 'damp': 9.0, 'weight': 0.4, 'sway': [0.8, 0.31]},
    {'bones': [f'beardL{k}' for k in (1, 2, 3)], 'stiff': 130.0, 'damp': 9.5, 'weight': 0.4, 'sway': [0.8, 0.27]},
    {'bones': [f'beardR{k}' for k in (1, 2, 3)], 'stiff': 130.0, 'damp': 9.5, 'weight': 0.4, 'sway': [0.8, 0.35]},
]
FOLLOW = [(('hips_rot', 'spine', 'chest', 'neck', 'head'), 3, 0.35)]
FOLLOW_SKIP = ('evade',)
_RIGS = {}


def rig(sk) -> Rig:
    if id(sk) not in _RIGS:
        fans = parts.fan()[3]
        _RIGS[id(sk)] = Rig(sk, PALM, fans, [made_by.on_sail((k + 0.5) / made_by.CRESTS)[1] for k in range(made_by.CRESTS)])
    return _RIGS[id(sk)]


HANG = {'L': np.array([0.25, -0.72, 0.16]), 'R': np.array([-0.25, -0.72, 0.16])}  # the arms hung heavy, a little ahead of the shoulders
STANCE = {'L': np.array([0.03, 0.0, 0.07]), 'R': np.array([-0.03, 0.0, 0.05])}  # the feet set a little wider and under its weight
ELBOW = (0.5, 0.1, -0.85)  # the left elbow's way, as the chest faces: back, a little out


def base(sk, mod=None, hang=True):
    """The carried pose: stooped as it was made, the arms hung ahead of it with half-closed hands, the feet under its weight, the sail
    half laid back, the fins half shut and the stone put away."""
    b = rig(sk).rest()
    for s, m in (('L', 1.0), ('R', -1.0)):
        b['hang' + s] = HANG[s].copy()
        b['foot' + s] = b['foot' + s] + STANCE[s]
        b['foot' + s + '_rot'] = np.array([0.0, 6.0 * m, 0.0])
        b['elbow' + s] = np.array(ELBOW) * [m, 1.0, 1.0]
        b['curl' + s] = np.array([14.0])
        b['thumb' + s] = np.array([6.0])
        b['fin' + s] = np.array([0.45])
    b['sail'] = np.array([0.35, 0.35, 0.35, 0.35])
    b['morph_stone'] = np.array([1.0])
    return b


CARRY = {}


def solve(sk, ch):
    from keykit import Channels
    ch = Channels(ch)
    for name, v in CARRY.items():
        ch.add(name, v)
    return rig(sk).solve(ch)


_CLIPS = {}


def clips(sk):
    import sys
    import gnorri_clips
    if id(sk) not in _CLIPS:  # (keyed once: check.py asks for them again and again)
        _CLIPS[id(sk)] = gnorri_clips.clips(sk, sys.modules[__name__])
    return _CLIPS[id(sk)]
