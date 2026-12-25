"""
Mother Hydra ("The Shadow over Innsmouth": "the children shud never die, but go back to the Mother Hydra an' Father Dagon what we all
come from onct"): her skeleton and what the game reads of her body. The sheet is docs/creature_models/mother_hydra.md; this is her
rework (2026-12-20, rework 1 of the boss rework programme), which overrides the review's decision of 2026-12-06 that she be a Deep
One's body at her size: the tale names her and gives her no body, so the references decide it (the sheet's Reference synthesis), and
she is a sea matron who looks nothing like Father Dagon.

Her upper body is the one Tripo AI made alone from the sheet's prompt (mother_hydra_body.py): a gaunt scaled torso with a bone-pale
belly, long clawed webbed arms, a deep-sea fish's head gaping on needle teeth under a tall crest of fin spines, a mane of fins down her
back, a skirt of red fins. She has no legs: she stands and walks on eight great tendrils that arch out from the foot of her trunk
(mother_hydra_stalks.py, dressed in a Tripo tentacle: mother_hydra_pieces.py), the ground under her free. Four long necks ending in
toothed heads lie put away in her back through her first phase (the `stow<k>` morphs) and tear out as her second begins (`phase`);
clips for her second phase are named `<clip>@1` (src/data/modelStages.ts).

The skeleton, built here: the trunk from the hips to the head and its jaw; the crest on the head and the mane on the back, the gills'
frills; each arm from the collar to the claws; the skirt's eight flaps; the tendrils' and the necks' chains. The torso's skin is
weighted from capsules about its bones (`clay`), the jaw by the line of the lips, the fins, the frills and the skirt by where they
lie; a point of a tendril or a neck takes its own piece's weights, told by the mesh's faces (`MESHED`). Her left is +x, she faces +z;
metres.
"""

from __future__ import annotations

import numpy as np

import jointed
from keykit import Channels
from rig import IDENT, Skeleton, between, euler, qinv, qmul, qnorm, qrot, quat, slerp
from sdf import Clay

import mother_hydra_body as torso
import mother_hydra_pieces as pieces
import mother_hydra_stalks as stalks

ID = 'mother_hydra'
PLAN = 'jointed'
KIND = 'horror'  # (check.py's budget: no colossus's is written there; she is held to a horror's 20,000 triangles and one 1024 px page)
HEIGHT, RADIUS = 10.5, 3.15  # data/bodies.ts: her assembly's scale, kept
TRIS = (19000, 9000, 3600)
PAGE = 1024
OWN_MATTER = True  # its page's own colour measured into the meta: the game tones it to its realm from that, and its wounds throw it (build.py)
SKINS = ['base']
VIEW = (15.5, (0.0, 5.3, 0.3))  # (check.py's and build.py's pictures)
DENSITY = {'head': 1.6, 'jaw': 1.5, 'handL': 1.1, 'handR': 1.1, **{f'mw{k}_8': 1.5 for k in range(4)}}  # (her fingers' bones are added below: `DIGITS`)
SIGMA = 0.12  # (metres) how softly the torso's skin is shared between two bones' capsules

# the trunk's joints, measured on the torso as it is placed: hips, waist, the chest's foot, the neck's, the head's
TRUNK = [(0.0, 4.6, 0.0), (0.0, 5.45, 0.02), (0.0, 6.5, -0.05), (0.0, 7.75, -0.3), (0.0, 8.35, -0.15)]
SNOUT = (0.0, 8.82, 1.15)
JAW, CHIN = (0.0, 8.45, 0.2), (0.0, 7.9, 1.0)  # the hinge behind the mouth's corner, the lower jaw's tip
ARM = ((0.35, 7.6, -0.4), (1.2, 7.61, -0.45), (2.3, 6.1, -0.3), (3.4, 5.0, 0.4), (3.78, 4.1, 0.55), (3.85, 2.78, 0.68))  # collar, shoulder, elbow, wrist, knuckles, the claws' tips
CREST = ((0.0, 9.2, -0.25), (0.0, 10.35, -0.85))  # the fin spines standing on the head
MANE = ((0.0, 7.9, -0.8), (0.0, 7.2, -1.7))  # the fan of fins down the back of the neck and the shoulders
GILL = ((0.45, 8.55, 0.2), (0.78, 8.55, 0.02))  # the left's frill: its root and its trailing end
EYE = (0.41, 8.93, 0.61)
SKIRT = ((0.72, 5.15), (1.45, 3.1))  # each flap's root and hem (out from her middle, up), on its tendril's bearing
SIDES = (('L', 1.0), ('R', -1.0))
# her left hand's three clawed fingers, measured on the torso as it is placed (the right's mirrored): each one's knuckle, its claw's root
# and its claw's tip, from the one nearest her body's front to the outermost (two claws grown together down to their roots); and the
# thumb, set on the palm's side (the author, 2026-12-20: "add bones to her fingers, so they look better animated when attacking")
FINGERS = (
    ((4.0, 3.98, 0.28), (3.99, 3.42, 0.22), (3.7, 3.17, 0.18)),
    ((4.08, 3.98, 0.55), (4.0, 3.42, 0.55), (3.78, 2.97, 0.49)),
    ((4.0, 3.98, 0.83), (4.04, 3.38, 0.85), (3.85, 2.78, 0.68)),
)
THUMB = ((3.38, 4.3, 0.8), (3.47, 3.62, 0.9))
FINGER_GIRTH = ((0.13, 0.1, 0.035), (0.14, 0.1, 0.035), (0.17, 0.15, 0.06))  # each finger's half thickness at those three places
FIRST = {s: [f'f{i}{s}' for i in (3, 2, 1)] for s in 'LR'}  # each finger's first bone, from the outermost in (the order they fan apart in)
CLAWS = {s: [f'c{i}{s}' for i in (3, 2, 1)] for s in 'LR'}  # and its claw's
DIGITS = {s: FIRST[s] + CLAWS[s] + ['th' + s] for s in 'LR'}
DENSITY.update({b: 1.1 for s in 'LR' for b in DIGITS[s]})
LIMBS = [n + s for s, _ in SIDES for n in ('clav', 'arm', 'fore', 'hand')] + DIGITS['L'] + DIGITS['R']
FLAPS = [f'flap{k}' for k in range(stalks.STALKS)]
FOOT = (3.75, 3.45)  # the heights between which her trunk's skin passes from her hips to its foot under the skirt (`under`)
FINS = ['crest', 'mane', 'gillL', 'gillR']
CORE = ('hips', 'spine', 'chest', 'neck', 'head', 'jaw', *LIMBS)  # the bones whose capsules the torso's skin is weighted from


def mx(p):
    return (-p[0], p[1], p[2])


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _line_to(p, line):
    """How far each point lies from a line of joints, and how far along it its nearest place is: (N, 2)."""
    out = np.full((len(p), 2), np.inf)
    walked = 0.0
    for a, b in zip(line, line[1:]):
        d = b - a
        size = float(np.linalg.norm(d))
        t = np.clip((p - a) @ d / size ** 2, 0.0, 1.0)
        far = np.linalg.norm(p - (a + np.outer(t, d)), axis=1)
        nearer = far < out[:, 0]
        out[nearer, 0] = far[nearer]
        out[nearer, 1] = walked + t[nearer] * size
        walked += size
    return out


def _top(w, limit=4):
    """Each point's `limit` bones, their shares (the least dropped) and its bone of most."""
    order = np.argsort(-w, 1)[:, :limit]
    top = np.take_along_axis(w, order, 1)
    top[top < 0.02] = 0.0
    top /= np.maximum(top.sum(1, keepdims=True), 1e-9)
    return order.astype(np.uint8), top, w.argmax(1)


class Matron(Skeleton):
    """Her skeleton: the torso weighted from the clay and by where its fins, frills and skirt lie; a tendril's or a neck's points by
    their own piece (mother_hydra_pieces), told by the mesh's faces where build.py gives them (`MESHED`)."""

    MESHED = True

    def torso_weights(self, points, clay):
        """The torso's weights at each point (N, bones)."""
        n = len(points)
        body = Clay([p for p in clay.prims if p.bone in CORE])
        idx, w, _ = Skeleton.weights(self, points, body, SIGMA, limit=8)
        dense = np.zeros((n, len(self.names)))
        np.put_along_axis(dense, idx.astype(int), w, 1)
        at = self.index
        x, y, z = points[:, 0], points[:, 1], points[:, 2]

        def give(share, bone):
            """`share` of each point taken from what it has and given to `bone`."""
            share = np.clip(share, 0.0, 1.0)
            dense[:] *= (1.0 - share)[:, None]
            dense[:, at(bone)] += share

        both = dense[:, at('head')] + dense[:, at('jaw')]  # the head's points shared between the head and the jaw along the lips
        s = torso.jaw_share(points)
        dense[:, at('jaw')] = both * s
        dense[:, at('head')] = both * (1.0 - s)
        mid = _smooth(0.9, 0.7, np.abs(x))
        give(np.maximum(_smooth(9.15, 9.45, y), _smooth(-0.7, -0.95, z) * _smooth(8.2, 8.5, y)) * mid, 'crest')
        give(_smooth(-0.85, -1.05, z) * _smooth(8.5, 8.2, y) * _smooth(5.7, 6.0, y) * mid, 'mane')
        gill = _smooth(0.47, 0.6, np.abs(x)) * _smooth(8.2, 8.3, y) * _smooth(8.9, 8.8, y) * _smooth(-0.35, -0.2, z) * _smooth(0.7, 0.55, z)
        give(gill * (x > 0), 'gillL')
        give(gill * (x < 0), 'gillR')
        for s, sx in SIDES:  # a finger's points are that finger's alone (the capsules share them between neighbours): its nearest's
            lines = [([f'f{i}{s}', f'c{i}{s}'], np.array(joints) * [sx, 1.0, 1.0]) for i, joints in enumerate(FINGERS, 1)]
            lines.append((['th' + s], np.array(THUMB) * [sx, 1.0, 1.0]))
            mine = [at(b) for b in DIGITS[s]]
            total = dense[:, mine].sum(1)
            rows = np.nonzero(total > 1e-4)[0]
            if not len(rows):
                continue
            near = np.array([_line_to(points[rows], line) for _, line in lines])  # (fingers, points, [how far, how far along])
            best = near[:, :, 0].argmin(0)
            dense[np.ix_(rows, mine)] = 0.0
            for j, (bones, line) in enumerate(lines):
                sel = rows[best == j]
                along = near[j, best == j, 1]
                share = _smooth(-0.08, 0.08, along - np.linalg.norm(line[1] - line[0])) if len(bones) > 1 else np.zeros(len(sel))
                dense[sel, at(bones[0])] = total[sel] * (1.0 - share)
                if len(bones) > 1:
                    dense[sel, at(bones[1])] = total[sel] * share
        r = np.hypot(x, z)
        skirt = _smooth(0.75, 1.05, r) * _smooth(5.35, 5.0, y) * (r < 2.3)  # the leaves of red fins about the trunk, not the trunk itself
        u = ((np.degrees(np.arctan2(x, z)) - stalks.ANGLE[0]) / 45.0) % stalks.STALKS
        k0 = np.floor(u).astype(int) % stalks.STALKS
        f = _smooth(0.2, 0.8, u - np.floor(u))
        flaps = np.zeros((n, stalks.STALKS))
        flaps[np.arange(n), k0] = 1.0 - f
        flaps[np.arange(n), (k0 + 1) % stalks.STALKS] += f
        dense[:] *= (1.0 - skirt)[:, None]
        for k, b in enumerate(FLAPS):
            dense[:, at(b)] += skirt * flaps[:, k]
        return dense

    def weights(self, points, clay=None, sigma=None, limit=4, faces=None):
        points = np.asarray(points, float).reshape(-1, 3)
        group = pieces.groups(self, points, faces)
        w = np.zeros((len(points), len(self.names)))
        on = group >= 0
        if (~on).any():
            w[~on] = self.torso_weights(points[~on], clay if clay is not None else globals()['clay']())
        if on.any():
            w[on] = pieces.weights(self, points[on], group[on])
        # the foot of her trunk, inside the skirt where the tendrils leave her, is carried by a bone of its own that never moves on
        # her hips (`under`): the same skin in the same place, but a part with the tendrils' roots, not with her hips (`PARTS`)
        h, u = self.index('hips'), self.index('under')
        share = _smooth(FOOT[0], FOOT[1], points[:, 1])
        w[:, u] = w[:, h] * share
        w[:, h] *= 1.0 - share
        return _top(w, limit)

    def __reduce__(self):  # (the self-hit workers read a plain skeleton: hitpool.py)
        return (Skeleton, (), dict(self.__dict__))


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    names = ['hips', 'spine', 'chest', 'neck']
    for i, name in enumerate(names):
        sk.bone(name, 'root' if i == 0 else names[i - 1], TRUNK[i], TRUNK[i + 1])
    sk.bone('head', 'neck', TRUNK[4], SNOUT)
    sk.bone('jaw', 'head', JAW, CHIN, kin=('neck',))  # (one throat under both)
    sk.bone('crest', 'head', *CREST)
    sk.bone('mane', 'chest', *MANE, kin=('neck',))
    for s, sx in SIDES:
        f = (lambda p: p) if sx > 0 else mx
        collar, sh, el, wr, kn, tip = (f(p) for p in ARM)
        sk.bone('gill' + s, 'head', f(GILL[0]), f(GILL[1]))
        sk.bone('clav' + s, 'chest', collar, sh, kin=('neck', 'spine'))
        sk.bone('arm' + s, 'clav' + s, sh, el, kin=('chest',))
        sk.bone('fore' + s, 'arm' + s, el, wr)
        sk.bone('hand' + s, 'fore' + s, wr, kn)
        for i, (knuckle, root, end) in enumerate(FINGERS, 1):
            sk.bone(f'f{i}{s}', 'hand' + s, f(knuckle), f(root))
            sk.bone(f'c{i}{s}', f'f{i}{s}', f(root), f(end))
        sk.bone('th' + s, 'hand' + s, f(THUMB[0]), f(THUMB[1]))
    for k, b in enumerate(FLAPS):
        d = stalks.way(stalks.ANGLE[k])
        sk.bone(b, 'hips', d * SKIRT[0][0] + [0.0, SKIRT[0][1], 0.0], d * SKIRT[1][0] + [0.0, SKIRT[1][1], 0.0])
    sk.bone('under', 'hips', (0.0, FOOT[0], 0.0), (0.0, 2.9, 0.0))
    stalks.add(sk)
    sk.__class__ = Matron
    return sk


_SK = []


def _sk():
    """One skeleton for what this module makes of itself (the pieces, the morphs)."""
    if not _SK:
        _SK.append(skeleton())
    return _SK[0]


def clay() -> Clay:
    """A capsule about each bone: what the torso's skin is weighted from (`CORE`), and what the game strikes and is struck by (build.py
    reads them as her parts' capsules); about each tendril's and each neck's bone, its girth there."""
    c = Clay()
    wide = dict(across=(1.0, 0.0, 0.0))
    c.cone('hips', (0.0, 3.1, 0.0), TRUNK[1], 0.6, 0.72, k=0.1)
    c.cone('spine', TRUNK[1], TRUNK[2], 0.66, 0.92, k=0.1, squash=(1.0, 0.8), **wide)
    c.cone('chest', TRUNK[2], (0.0, 7.5, -0.15), 1.05, 1.2, k=0.1, squash=(1.0, 0.68), **wide)
    c.cone('neck', TRUNK[3], TRUNK[4], 0.5, 0.45, k=0.08)
    c.ball('head', (0.0, 8.85, 0.3), (0.55, 0.5, 0.95), k=0.05)
    c.cone('jaw', (0.0, 8.3, 0.25), (0.0, 7.98, 0.95), 0.3, 0.15, k=0.05)
    c.cone('crest', *CREST, 0.45, 0.25, squash=(0.3, 1.0), **wide)
    c.cone('mane', *MANE, 0.6, 0.4, squash=(0.25, 1.0), **wide)
    for s, sx in SIDES:
        f = (lambda p: p) if sx > 0 else mx
        collar, sh, el, wr, kn, tip = (f(p) for p in ARM)
        c.cone('gill' + s, f(GILL[0]), f(GILL[1]), 0.16, 0.12)
        c.cone('clav' + s, collar, sh, 0.45, 0.4, k=0.08)
        c.cone('arm' + s, sh, el, 0.38, 0.3, k=0.08)
        c.cone('fore' + s, el, wr, 0.3, 0.27, k=0.08)
        c.cone('hand' + s, wr, kn, 0.32, 0.36, k=0.06)
        for i, ((knuckle, root, end), (a, b, d)) in enumerate(zip(FINGERS, FINGER_GIRTH), 1):
            c.cone(f'f{i}{s}', f(knuckle), f(root), a, b, k=0.03)
            c.cone(f'c{i}{s}', f(root), f(end), b, d, k=0.03)
        c.cone('th' + s, f(THUMB[0]), f(THUMB[1]), 0.12, 0.04, k=0.03)
    sk = _sk()
    for b in FLAPS:
        c.cone(b, sk.head[sk.index(b)], sk.tail[b], 0.3, 0.34)
    for bone, a, b, r in stalks.capsules():
        c.cone(bone, np.asarray(a, float), np.asarray(b, float), r, r)
    return c


def body():
    """The mesh build.py collapses: the torso made again on voxels (mother_hydra_body.closed), then each tendril and each neck
    (mother_hydra_pieces), so every level of detail collapses them with her."""
    P, T = torso.closed()
    p, t = pieces.mesh(_sk(), len(P))
    return np.concatenate([P, p]), np.concatenate([np.asarray(T, int), t])


def spare(sk, points, owner):
    """What the collapse keeps more of: her face and its teeth, the claws, each neck's head and its jaws."""
    names = np.array(sk.names)[owner]
    heads = [stalks.bones(n)[-1] for n in stalks.MAW_NAMES]
    return 0.22 * np.isin(names, ['head', 'jaw', *DIGITS['L'], *DIGITS['R']]) + 0.2 * np.isin(names, heads)


def _palm(sx):
    return (sx * 3.62, 4.5, 0.52)


ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', EYE), 'eyeR': ('head', mx(EYE)), 'brow': ('head', (0.0, 9.15, 0.55)),
    'muzzle': ('head', SNOUT),
    'mouth': ('jaw', (0.0, 8.3, 0.85)),  # between the jaws at the front: where the water leaves
    'gillL': ('gillL', GILL[1]), 'gillR': ('gillR', mx(GILL[1])),
    'palmL': ('handL', _palm(1.0)), 'palmR': ('handR', _palm(-1.0)),
    'clawL': ('c3L', ARM[5]), 'clawR': ('c3R', mx(ARM[5])),  # the longest claw's tip
    'belly': ('spine', (0.0, 5.9, 0.62)),
    'hem': ('hips', (0.0, 3.0, 0.0)),  # the foot of her trunk, under the skirt
    **{f'plant{k}': (stalks.bones(stalks.stalk(k))[stalks.UPPER], tuple(float(v) for v in stalks.plant(k) * [1.0, 0.0, 1.0])) for k in range(stalks.STALKS)},  # where each tendril stands
    **{f'maw{k}': (stalks.bones(stalks.maw(k))[-1], tuple(float(v) for v in stalks.joints(stalks.maw(k))[-1])) for k in range(stalks.MAWS)},  # each neck's jaws
}
PLANTS = tuple(f'plant{k}' for k in range(stalks.STALKS))
STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'hydra_clasp': ('palmL', 'palmR', 'clawL', 'clawR'),
    'hydra_paws': ('clawR', 'palmR'), 'hydra_paws_2': ('clawL', 'palmL'),
    'hydra_hop': (*PLANTS, 'hem'),
    'hydra_depths_burst': ('palmL', 'palmR', 'clawL', 'clawR', *PLANTS),
    'hydra_eels': ('maw0', 'maw1'), 'hydra_eels_2': ('maw2', 'maw3'),  # her second phase's necks bite: the upper pair, then the lower
}
LOOSES = {'hydra_spit': 'mouth'}  # the gout of sea-water leaves her mouth
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'hips': ['root', 'hips'],
    'skirt': FLAPS,
    'chest': ['spine', 'chest', 'clavL', 'clavR'],
    'head': ['neck', 'head', 'gillL', 'gillR'],
    'jaw': ['jaw'],
    'crest': ['crest', 'mane'],
    'armL': ['armL'], 'armR': ['armR'],
    'foreL': ['foreL'], 'foreR': ['foreR'],
    'handL': ['handL', *DIGITS['L']], 'handR': ['handR', *DIGITS['R']],
    'roots': [*stalks.ROOTS, 'under'],  # the tendrils where they leave her, crowded under the skirt's hem, and the foot of her trunk
    # they leave: the skirt's underside is webbed to it, and a tendril laid out flat under her lies in that web
    **{n: stalks.bones(n) for n in stalks.MAW_NAMES},
    'stalks': stalks.STANDS,  # (the game reads a part named `stalk...` as what she stands on: systems/stance.ts)
    'tails': stalks.LOWERS,  # (last: a body's last part is taken as one that stands on the ground, tests/hurtShapes.test.ts)
}
CLOTH = ('skirt',)  # what a limb may press up to CLOTH_DEPTH (selfhit.py): the skirt's leaves, lifted by the tendrils under them
SOFT_PARTS = ('stalks',)  # whose chains may press each other up to SOFT_DEPTH: the tendrils, crowded where they leave her
LOOSE_PARTS = ('tails', 'skirt', 'roots', 'crest')  # the tendrils' thin ends, lying curled on the floor: where they pass into each other it is not
# seen (the author, 2026-12-19: "don't get hung up on clipping things that are unnoticeable anyway"); the skirt's leaves, which lie on
# the tendrils' roots and are pressed by the arms that hang before them (the author, 2026-12-20, of this body's check pictures: "those
# selfhits are not even noticable, so leave them and keep it as a decision"); and, by the same word, the tendrils' roots, bunched in
# the shadow under the skirt's hem and pressed together as she sinks or turns over them, and the crest's fin spines and the hair,
# which brush each other as they sway: said by the build, never a fault
SEVER = {}  # (her death is her own, data/bossDeathsDeep.ts: she goes under whole)


def _stow(k):
    def morph(p, n, bone_names, w):
        return stalks.stowed(k, p, bone_names, w)
    return morph


MORPHS = {f'stow{k}': _stow(k) for k in range(stalks.MAWS)}  # each neck put away in her back: let go one by one as she changes
HIDES = {f'stow{k}': ((stalks.maw(k),), 'chest') for k in range(stalks.MAWS)}  # what a morph puts away is struck nowhere while it is
STAGES = {name: (1, 1) for name in ('death', 'hydra_spit', 'hydra_depths', 'hydra_depths_burst', 'hydra_eels', 'hydra_eels_2')}
STAGES['phase'] = (0, 1)  # (the clips only her second phase plays, and the act that changes her: src/data/modelStages.ts)

CHAINS = [  # what never rests, the game's own springs: the crest and the mane, the gills' frills, the skirt's leaves, the necks
    {'bones': ['crest'], 'stiff': 40.0, 'damp': 5.0, 'weight': 0.0, 'sway': [0.9, 0.9]},
    {'bones': ['mane'], 'stiff': 34.0, 'damp': 5.0, 'weight': 0.0, 'sway': [0.8, 1.1]},
    {'bones': ['gillL'], 'stiff': 30.0, 'damp': 4.0, 'weight': 0.0, 'sway': [1.6, 1.4]},
    {'bones': ['gillR'], 'stiff': 30.0, 'damp': 4.0, 'weight': 0.0, 'sway': [1.6, 1.6]},
    *[{'bones': [b], 'stiff': 26.0 + 2.0 * (k % 3), 'damp': 4.0, 'weight': 0.4, 'sway': [0.7 + 0.05 * (k % 4), 0.9]} for k, b in enumerate(FLAPS)],
    *[{'bones': stalks.bones(n), 'stiff': 70.0 + 4.0 * k, 'damp': 9.0, 'weight': 0.0, 'sway': [1.1 + 0.15 * k, 0.012]} for k, n in enumerate(stalks.MAW_NAMES)],
]
FOLLOW = [(('chest', 'neck', 'head'), 4, 0.4), (('head', 'crest'), 3, 0.5), (('chest', 'mane'), 4, 0.5)]  # the great head comes a little
# behind the trunk's turn, and the fins behind what carries them
FOLLOW_SKIP = ('hydra_spit',)  # (her mouth is where the game looses the water, on that frame: check.py)

HANDS = {'L': (2.25, 4.72, 1.05), 'R': (-2.35, 5.05, 1.0)}  # each wrist as she is carried: the long arms hung heavy from the shoulders, out past the
# skirt and a little ahead of her, the elbows low and only softly bent (her left all but hanging, her right a little more gathered), the
# clawed hands hanging forward of the wrists (the author, 2026-12-20, of the first carried pose, whose upper arms stood straight out
# with the forearms hanging: "having the elbows bent like this it looks very stiff and unnatural")
ELBOWS = {'L': (0.55, -0.8, -0.65), 'R': (-0.4, -0.85, -0.75)}  # which way each elbow is turned out of the line from shoulder to wrist: down and back
FACES = {'L': ((-0.12, -0.78, 0.6), (-0.55, -0.45, -0.7)), 'R': ((0.2, -0.7, 0.68), (0.6, -0.55, -0.6))}  # each hand's claws (forward and down) and palm (down and in)
REACH = 3.56  # (metres) the shoulder to the wrist, the arm all but straight: a hand keyed further is met as near as that
HAND_TURNS = 0.6  # how much of the chest's turn a carried hand takes (the rest it hangs by its own weight)
FLARE = 9.0  # degrees each of the skirt's flaps is lifted as she is carried: its leaves lie on the tendril under them
STAGE = [0]  # the phase whose carried pose `base` makes: 1 while her second phase's clips are made (mother_hydra_poses.staged)
_LIMBS = {}
RAW_WRISTS = bool(__import__('os').environ.get('HYDRA_RAW_WRISTS'))  # (a probe's: the hands as keyed, to see what was asked)


def limbs(sk) -> jointed.Limbed:
    if id(sk) not in _LIMBS:
        _LIMBS[id(sk)] = jointed.Limbed(sk, trunk=['hips', 'spine', 'chest', 'neck', 'head'],
                                        arms={s: ('clav' + s, 'arm' + s, 'fore' + s, 'hand' + s) for s, _ in SIDES},
                                        legs={}, digits={s: FIRST[s] for s, _ in SIDES}, free=['jaw', *FINS],
                                        digit_axes={'L': ((0.0, 0.0, -1.0), (1.0, 0.0, 0.0)), 'R': ((0.0, 0.0, 1.0), (-1.0, 0.0, 0.0))})  # (the
        # fingers close toward the palm, which faces her body as the hand hangs; they fan apart about the palm's way)
    return _LIMBS[id(sk)]


def base(sk, mod=None, hang=True, stage=None):
    """The carried pose: upright on her eight tendrils, the long arms brought in before her with the claws hanging, the head bent a
    little to what is small before her, the jaws half shut; in her first phase the necks put away, in her second out and reared, and
    she herself drawn up taller, the crest and the gills stood out."""
    from mother_hydra_poses import turned
    k = STAGE[0] if stage is None else stage
    b = limbs(sk).rest()
    for s, sx in SIDES:
        b['hand' + s] = np.array(HANDS[s]) + ([sx * 0.3, 0.3, -0.1] if k else [0.0, 0.0, 0.0])
        b['elbow' + s] = np.array(ELBOWS[s])
        b.update(turned(s, *FACES[s]))
        b['hand' + s + '_rot'] = np.zeros(3)
        b['curl' + s] = np.array([6.0])
    b.update(hips=np.zeros(3), hips_rot=np.zeros(3), root_rot=np.zeros(3))
    b.update(spine=np.array([3.0, 0, 0]), chest=np.array([4.0, 0, 0]), neck=np.array([2.0, 0, 0]), head=np.array([6.0, 0, 0]), jaw=np.array([-8.0, 0, 0]))
    b.update(crest=np.zeros(3), mane=np.zeros(3), gillL=np.zeros(3), gillR=np.zeros(3))
    if k:
        b.update(spine=np.array([0.0, 0, 0]), chest=np.array([-2.0, 0, 0]), head=np.array([8.0, 0, 0]), jaw=np.array([-4.0, 0, 0]),
                 crest=np.array([10.0, 0, 0]), mane=np.array([9.0, 0, 0]), gillL=np.array([0.0, -16.0, 0]), gillR=np.array([0.0, 16.0, 0]))
    for i in range(stalks.STALKS):
        b[f'plant{i}'] = stalks.plant(i)
        b[f'tail{i}'] = np.zeros(2)
    b['tails'] = np.array([-22.0, 0.0, 0.0, 0.0])  # (the ends lie a little open at rest: the floor between two tendrils is clear at her rim, tests/hurtShapes.test.ts)
    b['skirt'] = np.array([FLARE])
    b['hang'] = np.array([1.0])
    b['wristL'] = b['wristR'] = np.array([0.0])  # (1: the hand follows on from its forearm, whatever it is keyed to face)
    b['maws'] = np.zeros(3)
    for i in range(stalks.MAWS):
        b[f'maw{i}'] = np.zeros(4)
        b[f'sway{i}'] = np.zeros(3)
        b[f'morph_stow{i}'] = np.array([0.0 if k else 1.0])
    return b


def _skirt(sk, ch, rot, lines, wq, wp):
    """Each of the skirt's flaps lifted out about its root: as `skirt` says (degrees), and as the tendril under it has risen."""
    h = sk.index('hips')
    flare = float(np.asarray(ch.v('skirt', (FLARE,))).ravel()[0])
    for k, b in enumerate(FLAPS):
        d = stalks.way(stalks.ANGLE[k])
        up = max(0.0, stalks.lift_of(k, lines[stalks.stalk(k)], wq[h], wp[h], sk.head[h]))
        own = np.asarray(ch.v(b, (0.0, 0.0, 0.0)), float)
        rot[b] = quat((d[2], 0.0, -d[0]), -min(flare + 0.8 * min(up, 60.0) + own[0], 72.0))


def _chest(sk, ch):
    """The chest's turn and place as the trunk's channels have it this frame."""
    q = euler(*ch.v('root_rot'))
    at = np.zeros(3)
    for name, turn in (('hips', 'hips_rot'), ('spine', 'spine'), ('chest', 'chest')):
        at = at + qrot(q, sk.offset(sk.index(name)) + (ch.v('hips') if name == 'hips' else 0.0))
        q = qmul(q, euler(*ch.v(turn)))
    return q, at


BELL = ((0.0, 2.95), (2.0, 2.9), (2.8, 2.65), (3.2, 2.3), (3.6, 1.9), (4.4, 1.7), (5.0, 1.2), (5.6, 0.0))  # what a hand keeps outside of, as she stands:
# (how high, how far from her middle) the cage of her tendrils and the skirt over it
PROBES = ((0.0, 0.4), (1.0, 0.35), (2.0, 0.15))  # the places along a hand that are kept outside it: metres from the wrist down the claws, the
# hand's half thickness there
HEM = 3.2  # how high the skirt's hem hangs as she stands


GIRTHS = (0.82, 0.88, 0.88)  # her trunk's half width at the hips, at the chest's foot and at the shoulders: what a hand lies on, not in


def _outside(sk, ch, s, sx, hand, turn, chest):
    """A wrist's place moved out from her middle until the hand is outside her skirt and the cage of her tendrils (`BELL`: about
    her hips above the hem, about where her tendrils stand below it; sunk and spread as she sinks over them) and outside her trunk
    (`GIRTHS`, about the line from her hips to her shoulders as she is bent; `chest`: its turn and place): a blow keys where a
    hand begins and where it lands, and on the way there and back it goes round her, never through her."""
    own = qmul(qnorm(np.asarray(ch.v('face' + s, IDENT), float)), euler(*ch.v(f'hand{s}_rot')))
    claws = qrot(qmul(turn, own), np.array([0.0, -1.0, 0.0]))
    hips = sk.head[sk.index('hips')] + ch.v('hips')
    sink = float(np.clip(-ch.v('hips')[1], 0.0, HEM - 0.8))
    hem = HEM - sink
    stand = np.mean([ch.v(f'plant{k}', stalks.plant(k)) for k in range(stalks.STALKS)], axis=0)
    most, push = 0.0, np.zeros(3)
    for along, girth in PROBES:
        p = hand + claws * along
        y = p[1] * HEM / hem if p[1] < hem else HEM + (p[1] - hem)
        low = float(np.clip((HEM - y) / 1.2, 0.0, 1.0))  # (below the hem: the cage, about where it stands)
        mid = hips + (stand - hips) * low
        off = np.array([p[0] - mid[0], 0.0, p[2] - mid[2]])
        need = float(np.interp(y, [b[0] for b in BELL], [b[1] for b in BELL])) + max(0.3 * sink, stalks.slid(-float(ch.v('hips')[1]))) * low + girth
        short = need - float(np.linalg.norm(off))
        if short > most:
            out = off + np.array([0.4 * sx, 0.0, 0.2])  # (a hand at her very middle goes out by its own side)
            most, push = short, out / max(float(np.linalg.norm(out)), 1e-9) * short
        top = chest[1] + qrot(chest[0], np.array([0.0, 1.1, 0.0]))
        for (a, b), (ra, rb) in zip(((hips, chest[1]), (chest[1], top)), ((GIRTHS[0], GIRTHS[1]), (GIRTHS[1], GIRTHS[2]))):
            ab = b - a
            t = float(np.clip((p - a) @ ab / max(float(ab @ ab), 1e-9), 0.0, 1.0))
            off = p - a - ab * t
            short = ra + (rb - ra) * t + girth - float(np.linalg.norm(off))
            if short > most:
                out = off + qrot(chest[0], np.array([0.3 * sx, 0.0, 0.3]))  # (and one in her trunk's very middle out before her, by its own side)
                most, push = short, out / max(float(np.linalg.norm(out)), 1e-9) * short
    return hand + push


def _hung(sk, ch):
    """The channels with each hand's place (and its elbow's pole) carried by the chest, as far as `hang` says (1 as she is carried: a
    hand is keyed where it would be were her trunk at rest, and rides with the trunk's every move; 0 where a blow keys a hand to a
    place in the world), and kept within its arm's reach of the shoulder; and the chest's turn, for the hands' own."""
    w = float(np.asarray(ch.v('hang', (1.0,))).ravel()[0])
    q, at = _chest(sk, ch)
    out = Channels(ch)
    c = sk.head[sk.index('chest')]
    for s, sx in SIDES:
        hand = ch.v('hand' + s)
        if w > 0.0:  # (`lead<S>`, `bend<S>`: mother_hydra_poses.led)
            hand = hand + (at + qrot(q, hand + ch.v('lead' + s) - c) - hand) * w
            pole = ch.v('elbow' + s, (0.6 * sx, 0.1, -0.8))
            out['elbow' + s] = pole + (qrot(q, pole + ch.v('bend' + s)) - pole) * w
        hand = _outside(sk, ch, s, sx, hand, slerp(IDENT, q, HAND_TURNS * w) if w > 0.0 else IDENT, (q, at))
        collar = qmul(q, euler(*ch.v('clav' + s)))
        shoulder = at + qrot(q, sk.offset(sk.index('clav' + s))) + qrot(collar, sk.offset(sk.index('arm' + s)))
        to = hand - shoulder
        far = float(np.linalg.norm(to))
        out['hand' + s] = hand if far <= REACH else shoulder + to * (REACH / far)
    return out, q, max(w, 0.0)


BEND = (55.0, 88.0, 140.0)  # degrees a hand may lie off its forearm's line freely, and at the very most (a palm set flat under a
# steep arm); asked past the last (a hand keyed folded back along its own forearm) it comes back toward the line
TWIST = (70.0, 105.0, 150.0)  # degrees a hand may be turned about its forearm freely and at the most; asked past the last (a hand
# keyed all but back to front) it comes back toward none: so no hand ever snaps from one side to the other
ROLL = 0.55  # how much of that turn the forearm takes on itself (it rolls, as a forearm does; the wrist takes the rest)
SLACK = 0.5  # a hand that follows its forearm (`wrist<S>` 1) lies this much of the way from how it was modelled to dead in line


def _soft(x, free, most):
    """`x` as it is up to `free`, and never past `most` however far it is asked."""
    return x if x <= free else free + (most - free) * (1.0 - np.exp(-(x - free) / (most - free)))


def _wrist(sk, s, local, follow):
    """A hand's turn on its forearm made one a wrist can do (the author, 2026-12-20, of a coiled pose: "her hands are weirdly
    flipped"): followed on from the forearm as far as `follow` says, bent off its line no further than `BEND`, turned about it no
    further than `TWIST`; and the share of that turn the forearm takes (`ROLL`), which is returned beside the hand's."""
    h = sk.index('hand' + s)
    ha = sk.tail['hand' + s] - sk.head[h]
    ha = ha / np.linalg.norm(ha)
    fa = sk.head[h] - sk.head[sk.index('fore' + s)]
    fa = fa / np.linalg.norm(fa)
    now = qrot(local, ha)
    bend = float(np.degrees(np.arccos(np.clip(now @ fa, -1.0, 1.0))))
    axis = np.cross(now, fa)
    if bend > BEND[0] and np.linalg.norm(axis) > 1e-6:
        to = _soft(bend, BEND[0], BEND[1]) * float(np.clip((180.0 - bend) / (180.0 - BEND[2]), 0.0, 1.0))
        local = qmul(quat(axis / np.linalg.norm(axis), bend - to), local)
    q = local * (1.0 if local[3] >= 0.0 else -1.0)
    twist = float(np.degrees(2.0 * np.arctan2(float(q[:3] @ fa), q[3])))
    twist = (twist + 180.0) % 360.0 - 180.0
    held = np.sign(twist) * _soft(abs(twist), TWIST[0], TWIST[1]) * float(np.clip((180.0 - abs(twist)) / (180.0 - TWIST[2]), 0.0, 1.0))
    local = qmul(local, quat(fa, held - twist))
    if follow > 0.0:  # (from what a wrist can do, never from what was keyed: half-way from a hand back to front is nowhere)
        local = slerp(local, slerp(IDENT, between(ha, fa), SLACK), min(follow, 1.0))
        q = local * (1.0 if local[3] >= 0.0 else -1.0)
        held = float(np.degrees(2.0 * np.arctan2(float(q[:3] @ fa), q[3])))
    roll = quat(fa, ROLL * held)
    return qmul(qinv(roll), local), roll


def solve(sk, ch):
    ch, chest_q, hang = _hung(sk, ch)
    rot, pos, said = limbs(sk).solve(sk, ch)
    # a hand's keyed turn (`face<S>`, a whole turn: between two keys it goes the short way round) is the world's, and `hand<S>_rot`
    # a small turn of its own laid over that; as she is carried it goes most of the way round with her chest
    turn = slerp(IDENT, chest_q, HAND_TURNS * hang) if hang > 0.0 else IDENT
    for s, _ in SIDES:
        fore = chest_q
        for b in ('clav' + s, 'arm' + s, 'fore' + s):
            fore = qmul(fore, rot.get(b, IDENT))
        own = qmul(qnorm(np.asarray(ch.v('face' + s, IDENT), float)), euler(*ch.v(f'hand{s}_rot')))
        local = qmul(qinv(fore), qmul(turn, own))
        if not RAW_WRISTS:
            local, roll = _wrist(sk, s, local, float(np.ravel(ch.v('wrist' + s, (0.0,)))[0]))
            rot['fore' + s] = qmul(rot.get('fore' + s, IDENT), roll)
        rot['hand' + s] = local
    for s, sx in SIDES:  # each claw hooks on from its finger (`hook<S>`, and its own channel), and the thumb closes across the palm
        hook = float(np.asarray(ch.v('hook' + s, (0.0,))).ravel()[0])
        for b in CLAWS[s]:
            rot[b] = quat((0.0, 0.0, -sx), hook + float(ch.v(b, (0.0, 0.0, 0.0))[0]))
        curl = float(np.asarray(ch.v('curl' + s, (0.0,))).ravel()[0])
        rot['th' + s] = quat((0.75, 0.0, 0.65 * sx), 0.45 * curl + float(ch.v('th' + s, (0.0, 0.0, 0.0))[0]))
    rot, pos, lines = stalks.pose(sk, ch, rot, pos)
    wq, wp = sk.world(rot, pos)
    _skirt(sk, ch, rot, lines, wq, wp)
    return rot, pos, said


def clips(sk):
    import sys
    import mother_hydra_clips
    return mother_hydra_clips.clips(sk, sys.modules[__name__])
