"""
The High Priest Not to Be Described, the silk slipped (The Dream-Quest of Unknown Kadath: "that wriggling, silk-robed monstrosity"; "the
figured silk slipped a trifle from one of the greyish-white paws, and Carter knew what the noisome high-priest was"): his second body's
skeleton and what the game reads of it. Sheet: docs/creature_models/high_priest.md (Phase 16c, 2026-12-22).

A great soft hill of greyish-white blubber, leaned far forward on its forepaws, the yellow mask still on its head, the figured robe slid
down about its haunches. It is of the moon-beasts' kind, which "could expand and contract at will": boneless. Its trunk bends over seven
bones and swells and draws in by others under the skin and by morphs; its forelimbs stretch as they reach (`solve`: LONGEST); the mask's
fall hangs from the crown by its own weight and lies over the breast (_hang.py), its fold behind lies on the nape and goes with it
(`GLUE`); the robe is a ring of folds round the haunches that the bulk drags and bears out behind (_girt.py). In its right paw the flute,
and when the light has failed the small clay lamp.

Its skins: high_priest_eldritch_body.py (the hide), _veil.py (the mask), _slid.py (the robe), _join.py (the three together, and their
weights); its page _paint.py; its clips _clips.py, _blows.py, _lamp.py, _fall.py, keyed in the words of _kit.py. Built upright, as it
rears; it is carried leaning. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import jointed
import tripo
from rig import IDENT, Skeleton, euler, qinv, qmul, qrot, slerp

import high_priest_cloth as cloth
import high_priest_eldritch_body as hill
import high_priest_eldritch_girt as girt
import high_priest_eldritch_hang as hang
import high_priest_eldritch_join as join
import high_priest_eldritch_limb as limb
import high_priest_eldritch_slid as slid
import high_priest_mask as mask
import high_priest_props as props
from high_priest_eldritch_hang import one

ID = 'high_priest_eldritch'
PLAN, KIND = 'jointed', 'horror'
HEIGHT, RADIUS = 2.28, 0.684  # data/bodies.ts
TRIS = (14000, 6800, 3000)  # a horror's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 1024
OWN_MATTER = cloth.MATTER  # toned from the silk, as his first body is: nothing changes colour with the body
SKINS = ['base']
VIEW = (3.0, (0.0, 1.15, 0.1))
SPARE_FIRST = 2.4
FLUTE_TRIS, LAMP_TRIS = 380, 520

J = {  # the trunk's joints at rest: the hill upright, as it rears
    'haunch': (0.0, 0.34, -0.06), 'spine1': (0.0, 0.60, -0.06), 'spine2': (0.0, 0.84, -0.05), 'spine3': (0.0, 1.07, -0.03),
    'chest': (0.0, 1.30, 0.0), 'neck': (0.01, 1.55, 0.07), 'head': (0.02, 1.80, 0.16), 'crown': (0.02, 2.20, 0.30),
}
TRUNK = join.TRUNK
FLESH = {  # what swells by itself: its joint under the skin, the way out to it, the bone it is under
    'belly': ((0.0, 0.84, 0.22), (0.0, 0.0, 0.3), 'spine2'), 'throat': ((0.01, 1.50, 0.12), (0.0, 0.0, 0.28), 'neck'),
    'flankL': ((0.18, 0.74, -0.06), (0.28, 0.0, 0.0), 'spine1'), 'flankR': ((-0.18, 0.76, -0.04), (-0.28, 0.0, 0.0), 'spine2'),
    'hump': ((0.0, 1.26, -0.14), (0.0, 0.0, -0.28), 'spine3'),
}
SHOULDER = (0.26, 1.25, -0.04)
ARM = [tuple(p) for p in limb.LINE]  # shoulder, elbow, wrist, the middle of the palm: the left


def mx(p):
    return (-p[0], p[1], p[2])


def in_paw(side, across, up, out):
    """A place in a paw at rest, where it lies flat, from the middle of it: across it (outward), up, and out toward its lobes."""
    p = limb.LINE[3] + [across, up, out]
    return tuple(p if side == 'L' else p * [-1.0, 1.0, 1.0])


# what it holds, at rest in the right paw: the flute across it, where the lobes close, its bell outward; the lamp by the rim of its dish,
# standing up when the paw is turned palm inward
FLUTE = {'at': in_paw('R', 0.0, -0.040, 0.10), 'way': (-1.0, 0.0, 0.0), 'up': (0.0, 1.0, 0.0)}  # its middle
LAMP = {'at': in_paw('R', 0.0, -0.155, 0.10), 'way': (0.0, 0.0, 1.0), 'up': (0.866, -0.5, 0.0)}  # its foot's middle
AWAY = in_paw('R', 0.0, 0.005, -0.06)  # inside the heel of that paw: where what is put away is carried, drawn to a speck about its own joint
_LAMP_MOUTH = tuple(props.placed(props.mouth()[None], LAMP['at'], LAMP['way'], LAMP['up'])[0])


class _Skins:
    """The three skins together, as tripo.clay reads a body: its points."""

    @property
    def P(self):
        return join.joined()[0]


SKINNED = _Skins()


class Slipped(tripo.Fitted):
    """Its skeleton weighted by which of the three skins a point is of (high_priest_eldritch_join.py)."""

    MESHED = True

    @property
    def body(self):
        return SKINNED

    def dense(self):
        if getattr(self, '_w', None) is None:
            from scipy.spatial import cKDTree
            P, _, of = join.joined()
            self._w = join.weights(self, P, of)[0]
            self._near = cKDTree(P)
        return self._w

    def weights(self, points, clay=None, sigma=None, limit=4, faces=None):
        points = np.asarray(points, float).reshape(-1, 3)
        w, owner = join.weights(self, points, join.pieces_of(points, faces))
        return (*join.top(w, limit), owner)


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    names = (*TRUNK, 'crown')
    for up, name, after in zip(('root', *TRUNK), TRUNK, names[1:]):
        sk.bone(name, up, J[name], J[after], kin=('robe',))
    for name, (at, out, under) in FLESH.items():
        sk.bone(name, under, at, tuple(np.add(at, out)), kin=TRUNK)
    for s, f in (('L', lambda p: tuple(p)), ('R', mx)):
        sh, el, wr, tip = (f(p) for p in ARM)
        sk.bone('shoulder' + s, 'chest', f(SHOULDER), sh, kin=('spine2', 'spine3', 'neck', 'flank' + s, 'hump'))
        sk.bone('arm' + s, 'shoulder' + s, sh, el, kin=('chest', 'spine2', 'spine3', 'flank' + s, 'belly'))
        sk.bone('fore' + s, 'arm' + s, el, wr, kin=('shoulder' + s,))
        sk.bone('paw' + s, 'fore' + s, wr, in_paw(s, 0.0, -0.05, 0.05))
        for k, across in enumerate(join.TOES):
            sk.bone(f'toe{s}{k + 1}', 'paw' + s, in_paw(s, across * 0.9, -0.02, 0.03), in_paw(s, across, -0.10, 0.15), kin=('fore' + s,))
    for name, up, a, b in mask.bones(hill.SEAT):
        sk.bone(name, up, tuple(a), tuple(b), kin=(*TRUNK, 'throat', 'hump', 'mask'))
    sk.bone('maskIn', 'mask', tuple(sk.head[sk.index('mask')]), kin=(*TRUNK, *mask.NAMES))
    for name, up, a, b in slid.bones():
        sk.bone(name, up, a, b, kin=('haunch', 'robe'))
    sk.bone('robeIn', 'robe', tuple(sk.head[sk.index('robe')]), kin=('haunch', *slid.NAMES))
    held = ('foreR', 'toeR1', 'toeR2', 'toeR3')
    sk.bone('flute', 'pawR', FLUTE['at'], tuple(np.add(FLUTE['at'], np.multiply(FLUTE['way'], 0.4))), kin=held)
    held += ('foreL', 'pawL', 'toeL1', 'toeL2', 'toeL3')  # (the lamp is held out in both)
    sk.bone('lamp', 'pawR', LAMP['at'], tuple(np.add(LAMP['at'], np.multiply(LAMP['up'], 0.1))), kin=held)
    sk.bone('flame', 'lamp', _LAMP_MOUTH, tuple(np.add(_LAMP_MOUTH, np.multiply(LAMP['up'], 0.08))), kin=held)
    sk.__class__ = Slipped
    return sk


def body():
    """The mesh build.py collapses: hide, mask and robe (high_priest_eldritch_join.joined)."""
    return join.joined()[:2]


PAWS = [n for s in 'LR' for n in ('paw' + s, *(f'toe{s}{k}' for k in (1, 2, 3)))]
LIMBS = [part + s for s in 'LR' for part in ('shoulder', 'arm', 'fore')]
DENSITY = {'mask': 1.15, **{f'maskF{k}': 1.15 for k in range(1, 5)}, 'maskIn': 0.45, 'robeIn': 0.35, 'haunch': 0.7, 'flute': 1.5, 'lamp': 1.6, 'flame': 1.5,
           **{n: 1.15 for n in PAWS}}


def spare(sk, points, owner):
    """What the collapse keeps more of: the paws, the forelimbs that bend, the mask's outer face, then the rolls of the hide."""
    names = np.array(sk.names)[owner]
    out = 0.18 * np.isin(names, mask.NAMES) + 0.35 * np.isin(names, PAWS) + 0.12 * np.isin(names, (*TRUNK, *FLESH)) + 0.26 * np.isin(names, LIMBS)
    return np.where(np.isin(names, ['maskIn', 'robeIn']), 0.0, out)


def _held():
    """What it holds and the flame, each in its own bone's place at rest: name, points, triangles."""
    p, t = props.made(props.FLUTE, FLUTE_TRIS)
    yield 'flute', props.placed(p, FLUTE['at'], FLUTE['way'], FLUTE['up']), t
    p, t = props.made(props.LAMP, LAMP_TRIS)
    yield 'lamp', props.placed(p, LAMP['at'], LAMP['way'], LAMP['up']), t
    p, t = props.flame()
    yield 'flame', props.placed(p, _LAMP_MOUTH, LAMP['way'], LAMP['up']), t


def extras(sk, body_p, body_t):
    return [{'points': p, 'tris': t, 'bones': [name] * len(p)} for name, p, t in _held()]


EXTRA_TRIS = FLUTE_TRIS + LAMP_TRIS + 80


def clay():
    """A capsule about what each bone holds of the body (build.py reads them as its parts' capsules), and about each thing held its own."""
    c = tripo.clay(skeleton(), SKINNED, skip=('flute', 'lamp', 'flame', 'maskIn', 'robeIn'))
    way = np.multiply(FLUTE['way'], 0.36)
    c.cone('flute', np.subtract(FLUTE['at'], way), np.add(FLUTE['at'], way), 0.035, 0.045)
    up = np.asarray(LAMP['up'])
    c.cone('lamp', np.add(LAMP['at'], up * 0.03), np.add(LAMP['at'], up * 0.07), 0.13, 0.13)
    c.cone('flame', _LAMP_MOUTH, np.add(_LAMP_MOUTH, up * 0.05), 0.02, 0.01)
    return c


PARTS = {
    'body': ['root', 'haunch', 'spine1', 'spine2', 'spine3', 'chest', 'belly', 'flankL', 'flankR', 'hump'],
    'head': ['neck', 'head', 'throat'],
    'mask': [*mask.NAMES, 'maskIn'],
    'robe': [*slid.NAMES, 'robeIn'],
    'flute': ['flute'], 'lamp': ['lamp', 'flame'],
    'armL': ['shoulderL', 'armL', 'foreL'], 'armR': ['shoulderR', 'armR', 'foreR'],
    'pawL': ['pawL', 'toeL1', 'toeL2', 'toeL3'], 'pawR': ['pawR', 'toeR1', 'toeR2', 'toeR3'],
}
SOLE = {'L': in_paw('L', 0.0, limb.PAD, 0.0), 'R': in_paw('R', 0.0, limb.PAD, -0.10)}  # where each bears: the right on its heel, its lobes shut on what it holds
ANCHORS = {  # a named point on a bone, in the rest pose
    'mask': ('maskF1', tuple(mask.carried((0.02, 1.80, 0.45), hill.SEAT))), 'crown': ('head', (0.03, 2.26, 0.3)),
    'maskTip': ('maskF4', tuple(mask.carried((0.0, 1.02, 0.49), hill.SEAT))),
    'flute': ('flute', tuple(np.add(FLUTE['at'], np.multiply(FLUTE['way'], 0.39)))),
    'fluteMouth': ('flute', tuple(np.subtract(FLUTE['at'], np.multiply(FLUTE['way'], 0.38)))),
    'lamp': ('lamp', _LAMP_MOUTH), 'lampFoot': ('lamp', LAMP['at']),
    'hem': ('hem0', (0.03, 0.03, 0.60)), 'hemL': ('hem2', (0.70, 0.03, 0.10)), 'hemR': ('hem8', (-0.66, 0.03, 0.10)), 'hemB': ('hem5', (0.03, 0.05, -0.68)),
    'footL': ('pawL', SOLE['L']), 'footR': ('pawR', SOLE['R']),
    'palmL': ('pawL', in_paw('L', 0.0, -0.13, 0.03)), 'palmR': ('pawR', in_paw('R', 0.0, -0.13, 0.03)),
    'tipL': ('toeL2', in_paw('L', 0.0, -0.05, 0.17)), 'tipR': ('toeR2', in_paw('R', 0.0, -0.05, 0.17)),
    'breast': ('belly', (0.0, 0.84, 0.52)), 'back': ('hump', (0.0, 1.28, -0.42)), 'flankL': ('flankL', (0.47, 0.72, -0.05)),
    'flankR': ('flankR', (-0.47, 0.76, -0.02)),
    'flame': ('flame', tuple(np.round(np.add(_LAMP_MOUTH, np.multiply(LAMP['up'], 0.03)), 4))),  # where the game draws its halo (src/data/creatureFx.ts FAR_READ)
}
STRIKES = {'priest_silk': ('tipL', 'palmL', 'hem', 'hemL', 'hemR', 'hemB', 'back'), 'priest_void_burst': ('mask', 'breast', 'back', 'hem', 'hemL', 'hemR')}
LOOSES = {'priest_fan': 'flute'}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}
SEVER = {}
CLOTH = ('mask', 'robe')  # what the flesh may press up to CLOTH_DEPTH (selfhit.py)
SOFT_PARTS = ('body', 'head', 'armL', 'armR', 'pawL', 'pawR')  # a boneless body: where it lies against itself it gives
LOOSE_PARTS = ('robe',)  # the bulk lies in it and leans out over it: where it presses into the folds is under them, unseen
SCALES = [*TRUNK, *FLESH, *(f'{part}{s}' for s in 'LR' for part in ('shoulder', 'arm', 'fore', 'paw')), *(f'toe{s}{k}' for s in 'LR' for k in (1, 2, 3)),
          *mask.NAMES, 'maskIn', *slid.NAMES, 'robeIn', 'flute', 'lamp', 'flame']  # all of it goes from small to whole as it comes out (`priest_slip`)
SIZES = {  # which channel says how small each bone is (`_sizes`)
    **{n: 'small' for n in (*TRUNK, *FLESH)}, 'haunch': 'small_low', 'spine1': 'small_waist',
    **{n: 'small_high' for n in ('spine3', 'chest', 'hump')}, **{n: 'small_head' for n in ('neck', 'head', 'throat')},
    **{n: 'small_mask' for n in (*mask.NAMES, 'maskIn')}, **{n: 'small_robe' for n in (*slid.NAMES, 'robeIn')},
    **{part + s: 'small_arm' + s for s in 'LR' for part in ('shoulder', 'arm', 'fore')}, **{n: 'small_paw' + n[3 if n.startswith('toe') else -1] for n in PAWS},
    **{n: 'small_held' for n in ('flute', 'lamp', 'flame')},
}
STAGES = {n: (2, 2) for n in ('priest_lamp', 'priest_lamp_2', 'priest_sweep', 'priest_void', 'priest_void_burst')}  # blows only the lamp's phase has
TURN_STEPS = ('armL', 'foreL', 'pawL', 'toeL1', 'toeL2', 'toeL3')  # the paw that shuffles round while a blow turns it (render/models/modelPlayer.ts)
CHAINS = [{'bones': ['maskF1', 'maskF2', 'maskF3', 'maskF4'], 'stiff': 60, 'damp': 9, 'weight': 0.55, 'sway': [2.2, 0.31]}]
FOLLOW = [(('spine1', 'spine2', 'spine3', 'chest', 'neck', 'head'), 4, 0.3)]
FOLLOW_SKIP = ('priest_slip', 'phase@2', 'death', 'death@2')
RUN = (1.5, 2.6)

import high_priest_eldritch_flesh as flesh  # noqa: E402  (its morphs: it reads the names above)

MORPHS, HIDES = flesh.MORPHS, flesh.HIDES


# --- the solver ---------------------------------------------------------------------------------------------------------------------------
SLACK, LONGEST = 0.90, 1.44  # a forelimb is never straighter than the first share of its length: past that it draws out, to the second
GLUE = {n: join.trunk_shares((sk_a[1] + sk_b[1]) / 2)[0] for n, _, sk_a, sk_b in mask.bones(hill.SEAT) if n in ('maskB1', 'maskB2', 'maskB3', 'maskL', 'maskR')}
WRUNG = (0.50, 0.20)  # how much of a paw's twist its forearm takes, and its upper arm: a boneless limb is wrung along its whole length
_LIMBS = {}


def limbs(sk) -> jointed.Limbed:
    if id(sk) not in _LIMBS:
        _LIMBS[id(sk)] = jointed.Limbed(
            sk, trunk=list(TRUNK), legs={},
            arms={s: ('shoulder' + s, 'arm' + s, 'fore' + s, 'paw' + s) for s in 'LR'},
            digits={s: [f'toe{s}{k}' for k in (1, 2, 3)] for s in 'LR'},
        )
    return _LIMBS[id(sk)]


def _quat(m):
    """The turn a rotation matrix makes."""
    w = np.sqrt(max(0.0, 1.0 + m[0][0] + m[1][1] + m[2][2])) / 2
    x = np.sqrt(max(0.0, 1.0 + m[0][0] - m[1][1] - m[2][2])) / 2 * (1.0 if m[2][1] >= m[1][2] else -1.0)
    y = np.sqrt(max(0.0, 1.0 - m[0][0] + m[1][1] - m[2][2])) / 2 * (1.0 if m[0][2] >= m[2][0] else -1.0)
    z = np.sqrt(max(0.0, 1.0 - m[0][0] - m[1][1] + m[2][2])) / 2 * (1.0 if m[1][0] >= m[0][1] else -1.0)
    q = np.array([x, y, z, w])
    return q / np.linalg.norm(q)


def _arc(a, b):
    """The shortest turn taking the way `a` to the way `b`."""
    a, b = np.asarray(a, float) / np.linalg.norm(a), np.asarray(b, float) / np.linalg.norm(b)
    q = np.append(np.cross(a, b), 1.0 + float(a @ b))
    n = float(np.linalg.norm(q))
    return q / n if n > 1e-9 else np.array([0.0, 1.0, 0.0, 0.0])


class _Pose:
    """One frame's bones being laid: their turns and offsets as the clip keeps them, and where that puts them."""

    def __init__(self, sk, rot, pos):
        self.sk, self.rot, self.pos = sk, rot, pos
        self.wq, self.wp = sk.world(rot, pos)

    def at(self, name, point=None):
        i = self.sk.index(name)
        return self.wp[i] if point is None else self.wp[i] + qrot(self.wq[i], np.asarray(point, float) - self.sk.head[i])

    def turn(self, name):
        return self.wq[self.sk.index(name)]

    def lay(self, name, q, p=None):
        """A bone turned to `q` in the model, and its joint brought to `p` (left where its parent has it if none is given)."""
        sk = self.sk
        i, up = sk.index(name), sk.parent[sk.index(name)]
        self.rot[name] = qmul(qinv(self.wq[up]), q)
        if p is not None:
            self.pos[name] = qrot(qinv(self.wq[up]), np.asarray(p, float) - self.wp[up]) - sk.offset(i)
        self.wq[i] = q
        self.wp[i] = self.wp[up] + qrot(self.wq[up], sk.offset(i) + self.pos.get(name, 0.0))


def _wrung(pose, s):
    """A paw's twist run back up its limb: forearm and upper arm turned about their own lengths, the paw and both joints left where they are."""
    sk = pose.sk
    arm, fore, paw = 'arm' + s, 'fore' + s, 'paw' + s
    held = {n: pose.turn(n) for n in (arm, fore, paw)}
    axis = sk.offset(sk.index(paw)) / np.linalg.norm(sk.offset(sk.index(paw)))
    r = qmul(qinv(held[fore]), held[paw])
    twist = 2.0 * np.arctan2(float(r[:3] @ axis), float(r[3]))
    twist = (twist + np.pi) % (2 * np.pi) - np.pi
    for bone, after, share in ((arm, fore, WRUNG[1]), (fore, paw, WRUNG[0])):
        along = sk.offset(sk.index(after)) / np.linalg.norm(sk.offset(sk.index(after)))
        half = 0.5 * twist * share
        pose.lay(bone, qmul(held[bone], np.append(along * np.sin(half), np.cos(half))), pose.at(bone))
    pose.lay(paw, held[paw], pose.at(paw))


def _glued(pose, ch):
    """The mask's fold behind and its corners laid on the nape: each bone goes as the trunk's bones under it go, by their shares; as much
    as `glue` leaves (nought: they go with the mask)."""
    on = one(ch, 'glue', 1.0)
    for name, share in GLUE.items():
        if on < 1e-4:
            break
        head = pose.sk.head[pose.sk.index(name)]
        first, q, p = pose.turn('neck'), np.zeros(4), np.zeros(3)
        for w, bone in zip(share, TRUNK):
            if w > 1e-4:
                t = pose.turn(bone)
                q += w * t * (1.0 if t @ first >= 0 else -1.0)
                p += w * pose.at(bone, head)
        q = qmul(q / np.linalg.norm(q), euler(*ch.v(name)))
        pose.lay(name, slerp(pose.turn(name), q, on), pose.at(name) + (p - pose.at(name)) * on)


def _away(ch, name):
    """How far a thing it holds is put away, 0 to 1."""
    return float(np.clip(one(ch, 'morph_' + name), 0.0, 1.0))


def _prop(pose, ch, name, rest):
    """The flute or the lamp in the paw: turned so its way (`<name>_aim`: a direction, a share) or its up (`<name>_up`: a share) lies as
    asked, or laid at a place of the clip's own (`<name>_w`: place, way, up, share). As much as it is put away (`morph_<name>`) its joint
    is carried in the heel of the paw."""
    i = pose.sk.index(name)
    up = pose.sk.parent[i]
    q = qmul(pose.wq[up], euler(*ch.v(name)))
    p = pose.wp[up] + qrot(pose.wq[up], pose.sk.offset(i) + ch.v('at_' + name))
    root = pose.turn('root')
    aim = ch.v(name + '_aim', (0.0, 0.0, 0.0, 0.0))
    if aim[3] > 1e-6 and np.linalg.norm(aim[:3]) > 1e-6:
        q = qmul(slerp(IDENT, _arc(qrot(q, np.asarray(rest['way'], float)), qrot(root, aim[:3])), min(1.0, aim[3])), q)
    level = one(ch, name + '_up')
    if level > 1e-6:
        q = qmul(slerp(IDENT, _arc(qrot(q, np.asarray(rest['up'], float)), np.array([0.0, 1.0, 0.0])), min(1.0, level)), q)
    p = p + (pose.at('pawR', AWAY) - p) * _away(ch, name)
    own = ch.v(name + '_w', np.zeros(10))
    if own[9] > 1e-6:
        turn = _quat(props.basis(own[3:6], own[6:9]) @ props.basis(rest['way'], rest['up']).T)
        share = min(1.0, own[9])
        q = slerp(q, qmul(root, turn), share)
        p = p + (pose.at('root') + qrot(root, own[:3]) - p) * share
    pose.lay(name, q, p)


def facing(out, palm):
    """The turn of a paw whose lobes point `out` and whose palm faces `palm`, as a matrix: from lying flat, its lobes ahead."""
    z = np.asarray(out, float) / np.linalg.norm(out)
    y = z * float(z @ palm) - np.asarray(palm, float)
    y /= np.linalg.norm(y)
    return np.stack([np.cross(y, z), y, z], 1)


def _sizes(ch):
    """How much of its size each bone is of just now (one number, or one for each way of its own), by which part of it it is (`small`: the
    trunk; `small_low`, `small_waist`: what of it lies in the robe; `small_high`, `small_head`: its upper lengths; `small_mask`, `small_robe`, `small_held`, `small_armL`, `small_pawL`...), or None
    if all of it is whole."""
    of = {name: np.broadcast_to(ch.v(key, (1.0,)), (3,)) for name, key in SIZES.items()}
    return of if any(np.abs(v - 1.0).max() > 1e-6 for v in of.values()) else None


def _shrunk(sk, pos, size):
    """Every joint drawn toward the one before it by how small that one is: with each bone's `scale_` the same (high_priest_eldritch_kit.py
    `shrunk`), a part of it is made small about the joint it hangs from."""
    for i, name in enumerate(sk.names):
        up = sk.names[sk.parent[i]] if sk.parent[i] >= 0 else None
        if up in size:
            pos[name] = size[up] * (sk.offset(i) + pos.get(name, 0.0)) - sk.offset(i)


def _placed(pose, ch):
    """What the clip lays at a place of its own, whatever carries it: the mask (`mask_w`: place, way ahead, way up, share), and a paw
    (`paw<S>_w`: where its wrist is, share), its limb drawn out or in to it along its length."""
    root, at = pose.turn('root'), pose.at('root')
    for s in 'LR':
        own = ch.v(f'paw{s}_w', np.zeros(4))
        if own[3] > 1e-6:
            chain = [part + s for part in ('arm', 'fore', 'paw')]
            turns = {n: pose.turn(n) for n in chain}
            short = (at + qrot(root, own[:3]) - pose.at('paw' + s)) * min(1.0, own[3])
            for k, name in enumerate(chain, 1):
                pose.lay(name, turns[name], pose.at(name) + short * k / 3)
    own = ch.v('mask_w', np.zeros(10))
    if own[9] > 1e-6:
        share, turn = min(1.0, own[9]), _quat(props.basis(own[3:6], own[6:9]))
        pose.lay('mask', slerp(pose.turn('mask'), qmul(root, turn), share), pose.at('mask') + (at + qrot(root, own[:3]) - pose.at('mask')) * share)


def solve(sk, ch):
    """The bones of one frame."""
    return _laid(sk, ch)[:3]


def _laid(sk, ch):
    """jointed.py's solve, and what is this body's own, and the pose it makes. A paw's place and turn (`out<S>`: the way its lobes point;
    `palm<S>`: the way its palm faces) are in the body's own frame, and go round with `root_rot`, but as much as `floor<S>` says, which leaves
    them on the floor. Everything above the haunch is drawn back from them by `gives` (metres: high_priest_eldritch_gives.py), and the neck
    reaches forward again by `piping` of it, to keep the mask at the flute."""
    from keykit import Channels
    ch = Channels({k: np.asarray(v, float) for k, v in ch.items()})
    back = one(ch, 'gives')
    lim = limbs(sk)
    round_it, moved = euler(*ch.v('root_rot')), ch.v('at_root')
    turns = {}
    for s in 'LR':
        on = one(ch, 'floor' + s)
        ch['hand' + s] = on * (ch.v('hand' + s) - moved) + (1.0 - on) * qrot(round_it, ch.v('hand' + s))
        ch['elbow' + s] = qrot(round_it, ch.v('elbow' + s))
        own = _quat(facing(ch.v('out' + s), ch.v('palm' + s)))
        turns[s] = slerp(qmul(round_it, own), own, on)
    ahead = qrot(round_it, np.array([0.0, 0.0, back]))
    for s in 'LR':
        ch['hand' + s] = ch['hand' + s] + ahead  # (the trunk is drawn back when the limbs are solved)
    rot, pos, _ = lim.solve(sk, ch)
    wp = sk.world(rot, pos)[1]
    made, drawn = dict(lim.length), {}
    for s in 'LR':
        a, b = 'arm' + s, 'fore' + s
        far = float(np.linalg.norm(ch.v('hand' + s) - wp[sk.index(a)]))
        drawn[s] = float(np.clip(far / (SLACK * (made[a] + made[b])), 1.0, LONGEST))
        lim.length[a], lim.length[b] = made[a] * drawn[s], made[b] * drawn[s]
    rot, pos, said = lim.solve(sk, ch)
    lim.length = made
    for s in 'LR':
        for bone in ('fore' + s, 'paw' + s):
            pos[bone] = sk.offset(sk.index(bone)) * (drawn[s] - 1.0)
    for name in sk.names:
        if 'at_' + name in ch and name not in ('flute', 'lamp'):
            pos[name] = pos.get(name, 0.0) + ch.v('at_' + name)
    size = _sizes(ch)
    if size:
        _shrunk(sk, pos, size)
    if back:
        turned = sk.world(rot, pos)[0]
        for name in ('spine1', 'spine2'):
            pos[name] = pos.get(name, 0.0) - qrot(qinv(turned[sk.parent[sk.index(name)]]), ahead / 2)
        for name in ('neck', 'head'):
            pos[name] = pos.get(name, 0.0) + qrot(qinv(turned[sk.parent[sk.index(name)]]), ahead * one(ch, 'piping') / 2)
    pose = _Pose(sk, rot, pos)
    for s in 'LR':
        pose.lay('paw' + s, turns[s])
        _wrung(pose, s)
    _placed(pose, ch)
    hang.kept_up(pose)
    _glued(pose, ch)
    hang.hung(pose, ch, MORPHS)
    girt.girt(pose, ch, MORPHS)
    _prop(pose, ch, 'flute', FLUTE)
    _prop(pose, ch, 'lamp', LAMP)
    stands = pose.at('lamp') + qrot(pose.turn('lamp'), sk.offset(sk.index('flame')) + ch.v('at_flame'))
    stands = stands + (pose.at('lamp') - stands) * _away(ch, 'lamp')  # (with the lamp into the heel of the paw)
    pose.lay('flame', qmul(euler(*ch.v('flame')), _quat(props.basis((0.0, 0.0, 1.0)) @ props.basis(LAMP['way'], LAMP['up']).T)), stands)
    return {k: v for k, v in rot.items() if np.abs(v - IDENT).max() > 1e-9}, pos, said, pose


def base(sk, mod=None):
    """What a clip that keys nothing holds: the hill upright, as built, all of it whole, the lamp put away (high_priest_eldritch_kit.py has
    the carried poses)."""
    b = limbs(sk).rest()
    for s, x in (('L', 1.0), ('R', -1.0)):
        b['elbow' + s] = np.array([0.8 * x, 0.1, -0.6])
        b['out' + s], b['palm' + s] = np.array([0.0, 0.0, 1.0]), np.array([0.0, -1.0, 0.0])
    b['morph_lamp'] = np.array([1.0])
    return b


def clips(sk):
    import sys
    import high_priest_eldritch_clips
    return high_priest_eldritch_clips.clips(sk, sys.modules[__name__])
