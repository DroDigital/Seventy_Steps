"""
Yig, Father of Serpents (`public/creatures/models/yig.s7m`; "The Curse of Yig": "the half-human father of serpents"; `canonLooks: false`):
his skeleton and what the game reads of his body. Sheet: docs/creature_models/yig.md (its Reference synthesis: a serpent-man reared on
his coil, bat-winged, as the author chose, overriding the review's decision 5).

His upper body is the one Tripo AI made alone from the sheet's prompt (yig_body.py): the gaunt man's torso plated pale down the front,
the long arms with hooked claws, the cobra hood, the horned skull-like head gaping on its fangs; the wings are cut from the body's
fourth generation (yig_wings.py). The rest is built here in code: the trunk rising from the middle of one broad turn lying on the ground
into his waist, out to the tail raised behind on his right and its rattle. The skeleton: the trunk's three bones up to the shoulders,
the neck and the nape under the hood, the head with its jaw and the tongue's two bones (yig_pieces.py), each arm from the blade to the
claws, each wing's arm and hand, the coil's eleven bones from under the trunk round to the tail, the tail's three and the rattle. Its
left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import jointed
from rig import Skeleton
from sdf import Clay

import yig_body as made_by
import yig_pieces as pieces
import yig_wings as wings

ID = 'yig'
PLAN = 'jointed'
KIND = 'horror'
HEIGHT, RADIUS = 4.5, 1.5  # data/bodies.ts (the sheet's H / R)
OVER = 0.35  # the wings' fingers above his capsule (his entity's `model.over`)
TRIS = (14000, 7000, 3000)  # a horror's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 1024
OWN_MATTER = True  # its page's own colour measured into the meta (build.py): the ochre of his hide
SKINS = ['base']
VIEW = (7.4, (0.0, 2.3, -0.4))
DENSITY = {'head': 1.4, 'jaw': 1.3, 'nape': 1.1}
EXTRA_TRIS = 200  # the tongue
SHIFT = (0.0, 0.0, 0.55)  # the whole of him written 0.55 m forward on his capsule (build.py): built about a trunk 0.42 m behind its middle,
# nothing of him at a blade's height came within a light blow's reach from his front (docs/CREATURE_MODELS.md §8, 2026-12-19); so moved,
# the coil's turn lies about the middle and the trunk 1.4 m from one who stands against him. His blows aim where the game wounds less it
ACROSS_SEAMS = (2,)  # the far level collapsed as a bare mesh (mesh_close.py): kept to the page's seams, the wings' many charts
# held most of its budget and the coil went down to 6 triangles, where across them it keeps about 290

# the spine, from the trunk's foot in the middle of the coil: up through the waist and the chest to the shoulders, the neck to the head
TRUNK = [(0.0, 0.45, -0.42), (0.0, 1.0, -0.48), (0.0, 1.75, -0.52), (0.0, 2.95, -0.62), (0.0, 3.35, -0.66), (0.0, 3.78, -0.62)]
GIRTH_UP = [0.33, 0.36, 0.56]  # the trunk's half breadth up to the waist (its depth 0.72 of it): the torso takes over above
HEAD, SNOUT, JAW, CHIN = (0.0, 3.78, -0.62), (0.0, 3.85, 0.42), (0.0, 3.74, -0.6), (0.0, 3.47, 0.15)
ARM = ((0.15, 2.9, -0.62), (0.89, 2.95, -0.93), (1.3, 2.26, -1.34), (1.71, 1.45, -0.41), (1.79, 0.72, -0.28))  # blade, shoulder, elbow, wrist, claws
RING = {'centre': (0.0, -0.35), 'r': 0.95, 'y': 0.345}  # the turn on the ground, seen from above (x, z), and its middle's height


def _ring(deg):
    c, r = RING['centre'], RING['r']
    a = np.radians(deg)
    return (round(c[0] + r * np.sin(a), 4), RING['y'], round(c[1] + r * np.cos(a), 4))


# and down from the trunk's foot: back under it into the turn on the ground, round by his left, the front and his right, and up into the tail
COIL = [TRUNK[0], (0.06, 0.385, -0.85), *[_ring(a) for a in (167, 130, 95, 60, 25, -10, -45, -80, -115, -140)]]
TAILS = [COIL[-1], (-0.72, 0.55, -1.28), (-0.82, 0.82, -1.36), (-0.86, 1.05, -1.38)]
RATTLE = ((-0.86, 1.05, -1.38), (-0.84, 1.38, -1.36))
GIRTH = [0.33, 0.33, 0.33, 0.33, 0.33, 0.33, 0.32, 0.32, 0.31, 0.3, 0.28, 0.26]  # half thickness at each of COIL's points
TAIL_GIRTH = [0.26, 0.2, 0.14, 0.09]
CNAMES = [f'coil{i + 1}' for i in range(len(COIL) - 1)]
TNAMES = [f'tail{i + 1}' for i in range(len(TAILS) - 1)]
PIECES = [b[0] for b in pieces.bones()]
SIDES = (('L', 1.0), ('R', -1.0))
LIMBS = [n + s for s, _ in SIDES for n in ('scap', 'arm', 'fore', 'hand', 'wing', 'wingtip')]
HEAD_BONES = ('chest', 'neck', 'nape', 'head', 'jaw', *PIECES, *LIMBS)  # their clay is for the weights alone: the torso is the surface


def mx(p):
    return (-p[0], p[1], p[2])


class Serpent(Skeleton):
    """His skeleton weighted from the clay, the head's points shared between the head and the jaw along the mouth's slit."""

    def weights(self, points, clay=None, sigma=0.035, limit=4):
        body = Clay([p for p in clay.prims if p.bone not in PIECES])
        idx, w, _ = Skeleton.weights(self, points, body, sigma, limit=8)
        dense = np.zeros((len(points), len(self.names)))
        np.put_along_axis(dense, idx.astype(int), w, 1)
        h, j = self.index('head'), self.index('jaw')
        both = dense[:, h] + dense[:, j]
        s = made_by.jaw_share(points)
        dense[:, j] = both * s
        dense[:, h] = both * (1.0 - s)
        side = wings.which(points)
        for s_, sx in SIDES:  # (a wing's membrane rides its own two bones and the chest, by the nearest)
            on = side == sx
            if not on.any():
                continue
            bones = [self.index(n) for n in ('chest', 'wing' + s_, 'wingtip' + s_)]
            d = np.stack([_segment(points[on], self.head[b], self.tail[self.names[b]]) for b in bones], 1)
            d[:, 0] += 0.35  # (the chest holds only the root)
            k = np.exp(-((d - d.min(1, keepdims=True)) / 0.25) ** 2)
            dense[on] = 0.0
            dense[np.ix_(np.flatnonzero(on), bones)] = k / k.sum(1, keepdims=True)
        order = np.argsort(-dense, 1)[:, :limit]
        top = np.take_along_axis(dense, order, 1)
        top[top < 0.02] = 0.0
        top /= np.maximum(top.sum(1, keepdims=True), 1e-9)
        return order.astype(np.uint8), top, dense.argmax(1)

    def __reduce__(self):  # (the self-hit workers read a plain skeleton: hitpool.py)
        return (Skeleton, (), dict(self.__dict__))


def _segment(p, a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((p - a) @ d) / max(d @ d, 1e-12), 0.0, 1.0)
    return np.linalg.norm(p - (a + t[:, None] * d), axis=1)


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    names = ['hips', 'spine', 'chest', 'neck', 'nape']
    for i, name in enumerate(names):
        kin = ('coil2',) if name == 'hips' else ()  # (the trunk grows out of the turn it rises from)
        sk.bone(name, 'root' if i == 0 else names[i - 1], TRUNK[i], TRUNK[i + 1], kin=kin)
    sk.bone('head', 'nape', HEAD, SNOUT)
    sk.bone('jaw', 'head', JAW, CHIN, kin=('nape',))  # (the jaw's hinge sits on the nape: one throat under both)
    for name, parent, a, b in pieces.bones():
        sk.bone(name, parent, a, b, kin=('head', 'jaw'))  # (it lies in the mouth, on its floor)
    for s, sx in SIDES:
        f = (lambda p: p) if sx > 0 else mx
        blade, sh, el, wr, claw = (f(p) for p in ARM)
        sk.bone('scap' + s, 'chest', blade, sh, kin=('neck', 'spine'))
        sk.bone('arm' + s, 'scap' + s, sh, el, kin=('chest',))
        sk.bone('fore' + s, 'arm' + s, el, wr, kin=('chest',))
        sk.bone('hand' + s, 'fore' + s, wr, claw)
        root, knuckle, tip = wings.joints(sx)
        sk.bone('wing' + s, 'chest', root, knuckle, kin=('neck', 'nape', 'scap' + s, 'arm' + s))
        sk.bone('wingtip' + s, 'wing' + s, knuckle, tip, kin=('chest',))
    for i, name in enumerate(CNAMES):
        sk.bone(name, 'root' if i == 0 else CNAMES[i - 1], COIL[i], COIL[i + 1])
    for i, name in enumerate(TNAMES):
        sk.bone(name, CNAMES[-1] if i == 0 else TNAMES[i - 1], TAILS[i], TAILS[i + 1])
    sk.bone('rattle', TNAMES[-1], *RATTLE)
    sk.__class__ = Serpent
    return sk


def clay() -> Clay:
    """The coil's clay (the body's surface below the torso's waist: yig_body.shaped), and the torso's bones' capsules (what the weights
    and the parts' capsules read)."""
    c = Clay()
    wide = dict(squash=(1.0, 0.72), across=(1.0, 0.0, 0.0))
    c.cone('hips', TRUNK[0], TRUNK[1], GIRTH_UP[0], GIRTH_UP[1], k=0.06)
    c.cone('spine', TRUNK[1], TRUNK[2], GIRTH_UP[1], GIRTH_UP[2], k=0.06, **wide)
    c.cone('chest', TRUNK[2], TRUNK[3], 0.56, 0.62, k=0.06, **wide)
    c.cone('neck', TRUNK[3], TRUNK[4], 0.3, 0.26, k=0.04)
    c.cone('nape', TRUNK[4], TRUNK[5], 0.26, 0.22, k=0.04)
    c.ball('nape', (0.0, 3.75, -1.05), (0.95, 0.65, 0.25), k=0.04)  # the hood
    flat = dict(squash=(1.0, 0.9), across=(0.0, 1.0, 0.0))
    for i, name in enumerate(CNAMES):
        c.cone(name, COIL[i], COIL[i + 1], GIRTH[i], GIRTH[i + 1], k=0.06, **({} if i == 0 else flat))
    for i, name in enumerate(TNAMES):
        c.cone(name, TAILS[i], TAILS[i + 1], TAIL_GIRTH[i], TAIL_GIRTH[i + 1], k=0.04)
    a, b = np.array(RATTLE[0]), np.array(RATTLE[1])
    for k in range(6):  # the rattle's rings, each a flattened bead, smaller to the tip
        t = (k + 0.5) / 6
        c.ball('rattle', a + (b - a) * t, (0.075 - 0.025 * t, 0.034, 0.1 - 0.035 * t), k=0.012)
    c.ball('head', (0.0, 3.95, -0.15), (0.28, 0.18, 0.56), k=0.02)
    c.ball('head', (0.0, 4.25, -0.62), (0.32, 0.25, 0.25), k=0.02)  # the crown and its horns
    c.cone('jaw', (0.0, 3.68, -0.5), CHIN, 0.14, 0.07, k=0.02, squash=(1.0, 0.6), across=(1.0, 0.0, 0.0))
    for name, _, a, b in pieces.bones():
        c.cone(name, np.asarray(a), np.asarray(b), 0.02, 0.02)
    for s, sx in SIDES:
        f = (lambda p: p) if sx > 0 else mx
        blade, sh, el, wr, claw = (f(p) for p in ARM)
        c.cone('scap' + s, blade, sh, 0.3, 0.24, k=0.04)
        c.cone('arm' + s, sh, el, 0.22, 0.16, k=0.04)
        c.cone('fore' + s, el, wr, 0.16, 0.12, k=0.04)
        c.cone('hand' + s, wr, claw, 0.14, 0.1, k=0.03)
        root, knuckle, tip = wings.joints(sx)
        c.cone('wing' + s, root, knuckle, 0.1, 0.07, k=0.02)
        c.cone('wingtip' + s, knuckle, tip, 0.07, 0.04, k=0.02)
    return c


def body():
    full = clay()
    return made_by.shaped(Clay([p for p in full.prims if p.bone not in HEAD_BONES]))


def extras(sk, body_p, body_t):
    return pieces.made()


def spare(sk, points, owner):
    """What the first collapse keeps more of: the head and the jaw, the hands' claws, the rattle, the coil and the tail (the far level
    keeps the coil by ACROSS_SEAMS)."""
    names = np.array(sk.names)[owner]
    return 0.25 * np.isin(names, ['head', 'jaw', 'handL', 'handR', 'rattle']) + 0.2 * np.isin(names, [*CNAMES, *TNAMES])


ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', (0.18, 4.01, 0.04)), 'eyeR': ('head', (-0.18, 4.01, 0.04)), 'brow': ('head', (0.0, 4.08, -0.05)),
    'snout': ('head', SNOUT),
    'mouth': ('jaw', (0.0, 3.56, 0.2)),  # between the jaws at the front: where the venom leaves
    'fang': ('head', (0.0, 3.47, 0.16)),  # between the two fangs' tips
    'chin': ('jaw', CHIN), 'throat': ('nape', (0.0, 3.4, -0.45)),
    'clawL': ('handL', ARM[4]), 'clawR': ('handR', mx(ARM[4])),
    'coil': (CNAMES[6], _ring(-10)),  # the front of the turn
    'flankL': (CNAMES[4], _ring(60)), 'flankR': (CNAMES[8], _ring(-80)),
    'whip': (CNAMES[10], tuple((np.add(COIL[10], COIL[11]) / 2).round(4))),
    'tail': (TNAMES[1], TAILS[2]), 'rattle': ('rattle', RATTLE[1]),
}
STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'yig_fangs': ('fang', 'chin'),
    'yig_strike': ('chin', 'fang', 'snout'),
    'yig_coils': ('whip', 'tail', 'rattle'),
    'yig_coils_2': ('whip', 'tail', 'rattle'),
    'yig_coils_3': ('fang', 'chin'),
    'yig_slither': ('coil', 'flankL', 'flankR'),
}
LOOSES = {'yig_venom': 'mouth'}  # (the review: one viper spat from the mouth 1.80 m up and 1.80 m ahead)
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'coil': ['root', *CNAMES],
    'trunk': ['hips', 'spine', 'chest'],
    'neck': ['neck', 'nape'],
    'head': ['head', 'tongue1', 'tongue2'],
    'jaw': ['jaw'],
    'armL': ['scapL', 'armL', 'foreL', 'handL'], 'armR': ['scapR', 'armR', 'foreR', 'handR'],
    'wingL': ['wingL', 'wingtipL'], 'wingR': ['wingR', 'wingtipR'],
    'tail': TNAMES,
    'rattle': ['rattle'],
}
SCALES = ['tongue2']  # (the forked tongue flicked out past the lips: drawn long along its length)
SEVER = {}  # his death (bossDeathsDeep.ts `yig`) has no `gore`: he slides off whole into the grass and leaves his skin
CHAINS = []
FOLLOW = [((*TNAMES, 'rattle'), 2, 0.5), (('tongue1', 'tongue2'), 2, 0.4)]
SETTLE = {n: round(0.35 + 0.1 * i, 2) for i, n in enumerate([*CNAMES, *TNAMES, 'rattle'])}  # setting off he unwinds from under him out
# to the rattle, and stopping winds back in that order: each bone of the coil a tenth of a second after the one before it
_LIMBS = {}


def limbs(sk) -> jointed.Limbed:
    if id(sk) not in _LIMBS:
        _LIMBS[id(sk)] = jointed.Limbed(sk, trunk=['hips', 'spine', 'chest', 'neck', 'nape', 'head'], arms={}, legs={},
                                        free=['jaw', *PIECES, *LIMBS, *CNAMES, *TNAMES, 'rattle'])
    return _LIMBS[id(sk)]


def base(sk, mod=None, hang=True):
    """The carried pose: the rest pose, reared up out of his coil, the mouth shut."""
    return limbs(sk).rest()


CARRY = {}


def solve(sk, ch):
    rot, pos, said = limbs(sk).solve(sk, ch)
    if 'root_at' in ch:  # (all of him carried: up out of the ground, at his arrival)
        pos['root'] = ch.v('root_at')
    return rot, pos, said


def clips(sk):
    import sys
    import yig_clips
    return yig_clips.clips(sk, sys.modules[__name__])
