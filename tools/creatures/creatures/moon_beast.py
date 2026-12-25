"""
The moon-beast (The Dream-Quest of Unknown Kadath: "great greyish-white slippery things which could expand and contract at will, and
whose principal shape ... was that of a sort of toad without any eyes, but with a curious vibrating mass of short pink tentacles on the
end of its blunt, vague snout"): its skeleton and what the game reads of its body. Sheet: docs/creature_models/moon_beast.md (Phase 16a).

Its body was generated with Tripo AI (the sheet has the task) and brought unrigged (tripo_body.py --ahead x): a squat toad sitting up
on its hind legs, the short fore limbs hanging. moon_beast_body.py grows it to 1.56 m, smooths away the two eye mounds Tripo gave it and
weights it by region onto this module's own skeleton: a trunk of three bones, the head with the blunt snout thrust forward, short arms
on broad paws, and a frog's hind legs folded under the haunch. The feelers are a Tripo part of their own, set on the snout and carried
by a fan of seven bones; the pole, the javelin and the flute are props on bones under the paws, each put away by a morph while it is not
in use (moon_beast_parts.py). The trunk swells and shrinks by two morphs. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import jointed
import tripo
from rig import IDENT, Skeleton, euler, qinv, qmat, qmul, qrot, slerp

import moon_beast_body as made_by
import moon_beast_parts as parts

ID = 'moon_beast'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.56, 0.936  # data/bodies.ts (the sheet's H / R)
TRIS = (5000, 2500, 1150)  # a jointed standard enemy's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 256
OWN_MATTER = True  # its page's own colour measured into the meta (build.py): the wet grey-white hide
SKINS = ['base']
VIEW = (2.6, (0.0, 0.8, 0.1))
DENSITY = {'head': 1.3, 'snout': 1.5, 'feelC': 1.5, **{f'feel{k}': 1.5 for k in range(parts.RING)}, 'handL': 1.2, 'handR': 1.2,
           'fingersL': 1.2, 'fingersR': 1.2, 'pole': 0.5, 'javelin': 0.5, 'flute': 0.8}
SPARE_FIRST = 3.0  # (the feelers are thin: the collapse keeps them at the density they have at three times the budget)

J = {  # joints at rest on the body as made (sitting up on the hind legs), metres
    'hips': (0.0, 0.42, -0.15), 'spine': (0.0, 0.70, -0.12), 'chest': (0.0, 0.95, -0.08), 'head': (0.0, 1.12, 0.0), 'nose': (0.0, 1.27, 0.59),
    # the fore limbs: shoulder blade -> shoulder -> elbow -> wrist -> knuckles -> the middle claw's tip
    'arm': ((0.30, 0.98, -0.12), (0.52, 0.90, -0.04), (0.64, 0.71, 0.07), (0.67, 0.56, 0.22), (0.69, 0.50, 0.27), (0.70, 0.45, 0.31)),
    # the hind legs: hip -> knee (folded forward and out) -> ankle (back under the haunch) -> the middle toe's tip
    'leg': ((0.24, 0.40, -0.18), (0.36, 0.24, -0.06), (0.34, 0.09, -0.27), (0.38, 0.01, 0.05)),
}
GRIP = (-0.69, 0.50, 0.27)  # where the right paw closes on the pole and the javelin (its knuckles)
FLUTE_AT = (0.69, 0.50, 0.27)  # where the left paw holds the flute's mouth end (it is held across the face, the bell in the right paw)


def mx(p):
    return (-p[0], p[1], p[2])


class _Shaped:
    """The body built on (moon_beast_body.shaped, and the feelers set on it), as tripo.clay reads one: its points."""

    @property
    def P(self):
        return body()[0]


SHAPED = _Shaped()


class MoonBeast(tripo.Fitted):
    """Its skeleton weighted to the body by region (moon_beast_body.weights) and the feelers by their fan (moon_beast_parts)."""

    def dense(self):
        if getattr(self, '_w', None) is None:
            from scipy.spatial import cKDTree
            n = len(made_by.shaped()[0])
            P = SHAPED.P
            self._w = np.concatenate([made_by.weights(self.names, self, P[:n]), parts.feeler_weights(self.names, P[n:])])
            self._near = cKDTree(P)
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
    sk.bone('chest', 'spine', J['chest'], J['head'])
    sk.bone('head', 'chest', J['head'], J['nose'])
    sk.bone('snout', 'head', parts.ROOT, tuple(np.asarray(parts.ROOT) + parts._local((0.0, 0.06, 0.0))))
    for name, (a, b) in parts.fan().items():
        sk.bone(name, 'snout', tuple(a), tuple(b))
    for s, f in (('L', lambda p: p), ('R', mx)):
        sc, sh, el, wr, kn, tip = (f(p) for p in J['arm'])
        sk.bone('scap' + s, 'chest', sc, sh, kin=('spine',))
        sk.bone('arm' + s, 'scap' + s, sh, el, kin=('chest', 'spine'))  # (the short upper arm lies against the flank it hangs from)
        sk.bone('fore' + s, 'arm' + s, el, wr, kin=('spine', 'hips'))
        sk.bone('hand' + s, 'fore' + s, wr, kn)
        sk.bone('fingers' + s, 'hand' + s, kn, tip)
        hip, knee, ankle, toe = (f(p) for p in J['leg'])
        sk.bone('thigh' + s, 'hips', hip, knee, kin=('spine', 'shin' + s))  # (a frog's leg folds flat on itself: the thigh on the shin)
        sk.bone('shin' + s, 'thigh' + s, knee, ankle, kin=('hips', 'spine'))
        sk.bone('foot' + s, 'shin' + s, ankle, toe, kin=('thigh' + s,))
    sk.bone('pole', 'handR', GRIP, tuple(np.add(GRIP, (0.0, 0.0, 0.3))), kin=('foreR', 'fingersR'))  # (the shaft laid along the paw and the forearm)
    sk.bone('javelin', 'handR', GRIP, tuple(np.add(GRIP, (0.0, 0.0, 0.3))), kin=('foreR', 'fingersR'))
    sk.bone('flute', 'handL', FLUTE_AT, tuple(np.add(FLUTE_AT, (-0.3, 0.0, 0.0))), kin=('handR', 'fingersR'))  # (its bell in the right paw)
    sk.__class__ = MoonBeast
    return sk


_BODY = []


def body():
    """The mesh build.py collapses: the body made again on voxels (moon_beast_body.shaped), its quads halved, and the feelers joined at
    the snout's end (moon_beast_parts.feelers), so every level of detail collapses them with it."""
    if not _BODY:
        P, Q = made_by.shaped()
        Q = np.asarray(Q, int)
        T = np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]])
        fp, ft = parts.feelers()
        _BODY.append((np.concatenate([P, fp]), np.concatenate([T, ft + len(P)])))
    return _BODY[0]


PROPS = {'pole': ('pole', GRIP, (0.0, 0.0, 1.0)), 'javelin': ('javelin', GRIP, (0.0, 0.0, 1.0)), 'flute': ('flute', FLUTE_AT, (-1.0, 0.0, 0.0))}
AIMS = {'pole': 'handR', 'javelin': 'handR', 'flute': 'handL'}  # the paw each prop rides


def clay():
    """A capsule about what each bone holds of the body (build.py reads them as its parts' capsules), and about each prop its own."""
    c = tripo.clay(skeleton(), SHAPED, skip=tuple(PROPS))
    for bone, (kind, at, way) in PROPS.items():
        a, b = parts.ends(kind, at, way)
        c.cone(bone, a, b, 0.03, 0.03)
    return c


def extras(sk, body_p, body_t):
    """The props, each rigid on its own bone (moon_beast_parts.held)."""
    out = []
    for bone, (kind, at, way) in PROPS.items():
        p, t = parts.held(kind, at, way)
        out.append({'points': p, 'tris': t, 'bones': [bone] * len(p)})
    return out


EXTRA_TRIS = 2 * parts.SPEAR_TRIS + 4 * parts.FLUTE['sides']


def spare(sk, points, owner):
    """What the collapse keeps more of: the feelers (thin, and what the eye goes to on a face without eyes), the paws."""
    names = np.array(sk.names)[owner]
    feel = np.isin(names, ['snout', 'feelC', *[f'feel{k}' for k in range(parts.RING)]])
    return 1.0 * feel + 0.1 * np.isin(names, ['handL', 'handR', 'fingersL', 'fingersR'])


def _held(bones, w, names):
    return (w * np.isin(bones, names)).sum(1)


TRUNK_BONES = ['hips', 'spine', 'chest']


def _swell(p, n, bones, w):
    """The trunk blown out (the tale: they "could expand and contract at will"): the belly and the flanks pushed out along their
    normals, most about the middle, none at the limbs' roots or the head."""
    share = _held(bones, w, TRUNK_BONES) * np.clip((p[:, 1] - 0.15) / 0.2, 0.0, 1.0) * np.clip((1.15 - p[:, 1]) / 0.2, 0.0, 1.0)
    share *= np.clip((0.5 - np.abs(p[:, 0])) / 0.14, 0.0, 1.0) * (0.45 + 0.55 * np.clip(n[:, 2], 0.0, 1.0))  # (the belly most: the flanks
    return n * (0.075 * share)[:, None]  # under the hanging arms little)


def _shrink(p, n, bones, w):
    """The trunk drawn in: the same skin pulled in, less far."""
    return -0.55 * _swell(p, n, bones, w)


def _stow(bone, at):
    def fn(p, n, bones, w):
        on = _held(bones, w, [bone]) > 0.5
        return ((np.asarray(at, float) - p) * 0.97 + [0.0, 0.0005, 0.0]) * on[:, None]  # (every point moved: the self-hit pass hides what moves)
    fn.__doc__ = f'The {bone} put away: drawn into the paw that holds it (a speck there, hidden in the closed paw).'
    return fn


MORPHS = {'swell': _swell, 'shrink': _shrink, 'pole': _stow('pole', GRIP), 'javelin': _stow('javelin', GRIP),
          'flute': _stow('flute', FLUTE_AT)}
HIDES = {'pole': (('pole',), 'forepawR'), 'javelin': (('javelin',), 'forepawR'), 'flute': (('flute',), 'forepawL')}  # struck nowhere put away
STOWED = {'morph_pole': np.array([1.0]), 'morph_javelin': np.array([1.0]), 'morph_flute': np.array([1.0])}

_FEEL_TIPS = {name: tuple(np.round(b, 4)) for name, (a, b) in parts.fan().items()}
_POLE = parts.ends('pole', GRIP)
_JAV = parts.ends('javelin', GRIP)
_FLUTE = parts.ends('flute', FLUTE_AT, (-1.0, 0.0, 0.0))

ANCHORS = {  # a named point on a bone, in the rest pose
    'snout': ('head', (0.0, 1.25, 0.6)), 'crown': ('head', (0.0, 1.5, 0.05)), 'mouth': ('head', (0.0, 1.12, 0.5)),
    'chest': ('chest', (0.0, 0.95, 0.32)), 'belly': ('spine', (0.0, 0.6, 0.46)),
    'feelTip': ('feelC', _FEEL_TIPS['feelC']), 'feelTipL': ('feel0', _FEEL_TIPS['feel0']), 'feelTipR': ('feel3', _FEEL_TIPS['feel3']),
    'feelTipD': ('feel1', _FEEL_TIPS['feel1']), 'feelTipU': ('feel4', _FEEL_TIPS['feel4']),
    'shoulderL': ('armL', J['arm'][1]), 'shoulderR': ('armR', mx(J['arm'][1])),
    'palmL': ('handL', (0.685, 0.52, 0.25)), 'palmR': ('handR', (-0.685, 0.52, 0.25)),
    'pawL': ('fingersL', (0.695, 0.47, 0.29)), 'pawR': ('fingersR', (-0.695, 0.47, 0.29)),  # the paw, where it closes on what it holds
    'clawL': ('fingersL', J['arm'][5]), 'clawR': ('fingersR', mx(J['arm'][5])),
    'footL': ('footL', (0.36, 0.004, -0.12)), 'footR': ('footR', (-0.36, 0.004, -0.12)),  # the soles (modelSteps.ts)
    'hipL': ('thighL', J['leg'][0]), 'hipR': ('thighR', mx(J['leg'][0])),
    'poleTip': ('pole', tuple(_POLE[1])), 'poleHead': ('pole', tuple(_POLE[1] - (0.0, 0.0, 0.22))),
    'poleMid': ('pole', tuple((_POLE[0] + _POLE[1]) / 2)), 'poleButt': ('pole', tuple(_POLE[0])),
    'javelinTip': ('javelin', tuple(_JAV[1])), 'flute': ('flute', tuple((_FLUTE[0] + _FLUTE[1]) / 2)), 'fluteBell': ('flute', tuple(_FLUTE[1])),
}

STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'moonbeast_cuff': ('pawR', 'clawR', 'palmR'),
    'moonbeast_feelers': ('feelTip', 'feelTipL', 'feelTipR', 'feelTipD', 'feelTipU', 'snout'),
    'moonbeast_swell': ('chest', 'belly', 'snout'),
    'moonbeast_pole': ('poleTip', 'poleHead'), 'moonbeast_pole_2': ('poleTip', 'poleHead'),
    'moonbeast_pole_3': ('poleTip', 'poleHead', 'poleMid'),
}
LOOSES = {'moonbeast_javelin': 'pawR'}  # the javelin leaves its right paw, on the frame the simulation looses it
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'body': ['root', 'hips', 'spine', 'chest'],
    'head': ['head'],
    'feelers': ['snout', 'feelC', *[f'feel{k}' for k in range(parts.RING)]],
    'shoulderL': ['scapL'], 'shoulderR': ['scapR'],
    'forepawL': ['armL', 'foreL', 'handL', 'fingersL'], 'forepawR': ['armR', 'foreR', 'handR', 'fingersR'],
    'legL': ['thighL', 'shinL', 'footL'], 'legR': ['thighR', 'shinR', 'footR'],
    'pole': ['pole'], 'javelin': ['javelin'], 'flute': ['flute'],
}
SEVER = {'head': 'kill', 'forepawL': 'kill', 'forepawR': 'kill'}  # the sheet: cap the neck and the fore limbs for a killing cut
LOOSE_PARTS = ('feelers',)  # the feelers' trembling tips brush the snout they grow from: unseen in play

CHAINS = []
FOLLOW = [(('spine', 'chest', 'head'), 2, 0.25)]
FOLLOW_SKIP = ('moonbeast_cuff', 'moonbeast_feelers', 'moonbeast_swell', 'moonbeast_pole', 'moonbeast_pole_2', 'moonbeast_pole_3',
               'moonbeast_javelin', 'moonbeast_flute')
FEELERS = ['feelC', *[f'feel{k}' for k in range(parts.RING)]]
_LIMBS = {}


def limbs(sk) -> jointed.Limbed:
    if id(sk) not in _LIMBS:
        _LIMBS[id(sk)] = jointed.Limbed(
            sk,
            trunk=['hips', 'spine', 'chest', 'head'],
            arms={s: ('scap' + s, 'arm' + s, 'fore' + s, 'hand' + s) for s in 'LR'},
            legs={s: ('thigh' + s, 'shin' + s, 'foot' + s) for s in 'LR'},
            digits={s: ['fingers' + s] for s in 'LR'},
            free=['snout', *FEELERS],
        )
    return _LIMBS[id(sk)]


HAND = {'L': np.array(J['arm'][3]), 'R': np.array(mx(J['arm'][3]))}  # each wrist as made
FOOT = {'L': np.array(J['leg'][2]), 'R': np.array(mx(J['leg'][2]))}  # each ankle under its haunch


def _pole(a, b, c, back):
    """The way a limb's middle joint points at rest (off the line from its root to its end), and `back` of the way up that line."""
    a, b, c = (np.asarray(v, float) for v in (a, b, c))
    d = (c - a) / np.linalg.norm(c - a)
    off = (b - a) - ((b - a) @ d) * d
    return off / np.linalg.norm(off) - back * d


ELBOW = _pole(J['arm'][1], J['arm'][2], J['arm'][3], 0.2)
KNEE = _pole(J['leg'][0], J['leg'][1], J['leg'][2], 0.5)


def base(sk, mod=None, hang=True):
    """The carried pose: sat up on the folded hind legs as it was made, the fore paws hanging half open, every prop put away."""
    b = limbs(sk).rest()
    for s in 'LR':
        b['hand' + s] = HAND[s].copy()
        b['foot' + s] = FOOT[s].copy()
        b['elbow' + s] = ELBOW * ([1.0, 1.0, 1.0] if s == 'L' else [-1.0, 1.0, 1.0])
        b['knee' + s] = KNEE * ([1.0, 1.0, 1.0] if s == 'L' else [-1.0, 1.0, 1.0])
    b.update({k: v.copy() for k, v in STOWED.items()})
    return b


CARRY = {}


def _yxz(q):
    """A turn as the solver's Euler angles (rig.euler: yaw, then pitch, then roll), degrees."""
    m = qmat(q)
    return (float(np.degrees(np.arcsin(-np.clip(m[1][2], -1.0, 1.0)))), float(np.degrees(np.arctan2(m[0][2], m[2][2]))),
            float(np.degrees(np.arctan2(m[1][0], m[1][1]))))


def _arc(a, b):
    """The shortest turn taking the unit way `a` to the unit way `b`."""
    c = np.cross(a, b)
    q = np.append(c, 1.0 + float(a @ b))
    n = float(np.linalg.norm(q))
    return q / n if n > 1e-9 else np.array([0.0, 1.0, 0.0, 0.0])


def _aimed(sk, rot, pos, ch):
    """Each prop a clip aims (its `<prop>_at`: a place and how much, four numbers) turned in its paw to point there: the pole and the
    javelin at the place, the flute across at the right paw's knuckles (it is held in both)."""
    wq = wp = None
    for prop, hand in AIMS.items():
        v = np.asarray(ch.v(prop + '_at', (0.0, 0.0, 0.0, 0.0)), float).ravel()
        if v.size < 4 or v[3] <= 1e-6:
            continue
        if wq is None:
            wq, wp = sk.world(rot, pos)
        i, h = sk.index(prop), sk.index(hand)
        target = v[:3]
        if prop == 'flute':
            r = sk.index('handR')
            target = wp[r] + qrot(wq[r], np.asarray(GRIP) - sk.head[r])
        d = target - wp[i]
        if np.linalg.norm(d) < 1e-6:
            continue
        own = qrot(qinv(wq[h]), d / np.linalg.norm(d))
        q = _arc(np.asarray(PROPS[prop][2], float), own)
        rot[prop] = slerp(rot.get(prop, IDENT), q, min(1.0, float(v[3])))
    return rot


def solve(sk, ch):
    """jointed.py's solve, the paws carried by the forearms: a key's `hand<S>_rot` is the wrist's own bend from the forearm's line (the
    solver alone holds a paw's turn in the world, so a raised arm would leave its paw hanging as made); and the props aimed (`_aimed`)."""
    from keykit import Channels
    for name, v in CARRY.items():
        ch.add(name, v)
    lim = limbs(sk)
    rot, pos, said = lim.solve(sk, ch)
    wq, _ = sk.world(rot, pos)
    trial = Channels({k: np.asarray(v, float) for k, v in ch.items()})
    for s in 'LR':
        own = euler(*trial.v(f'hand{s}_rot', (0.0, 0.0, 0.0)))
        trial[f'hand{s}_rot'] = np.array(_yxz(qmul(wq[sk.index('fore' + s)], own)))
    rot, pos, said = lim.solve(sk, trial)
    return _aimed(sk, rot, pos, trial), pos, said


def clips(sk):
    import sys
    import moon_beast_clips
    return moon_beast_clips.clips(sk, sys.modules[__name__])
