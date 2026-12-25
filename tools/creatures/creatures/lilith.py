"""
Lilith ("The Horror at Red Hook"): her skeleton and what the game reads of her body. The sheet is docs/creature_models/lilith.md, the
table docs/CREATURE_REVIEWS.md §19 (decided 2026-12-07, Phase 10). The tale never calls her a woman: "a naked phosphorescent thing which
swam into sight, scrambled ashore, and climbed up to squat leeringly"; "the leprous limbs of phosphorescent Lilith"; "anointed its feet
with red"; the claw-mark that "could not have come from her husband's or any other human hand". Nothing of the tale's racial caricature
is carried into her.

Her body was generated with Tripo AI from the sheet's words (2026-12-08; the sheet has the prompt, its rewording, and the task ids),
rigged there as a biped and read by tripo.py; `J` is the kit's frame read where Tripo's rig put its joints, the jaw by hand. Tripo gave
the chest a small swell for all the prompt asked: the sheet wants her drawn without sex, so the chest is pressed back to a flat, ribbed
breast by hand (`_flat`) before anything else reads the body. Her demon's horns and bat's wings (2026-12-19) were generated alone and are
set on her by lilith_parts.py; each wing rides three bones of its own, the upper arm, the forearm past its elbow (2026-12-21) and the
fingers, keyed in every clip (lilith_wingbeat.py).
Left +x, faces +z.
"""

from __future__ import annotations

import numpy as np

import biped
import lilith_parts as parts
import tripo

ID = 'lilith'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.89, 0.294  # data/bodies.ts: humanoid, scale 2.1
OVER = 0.2  # her wings' raised fingers and her horns above her capsule (her entity's `model.over`)
GROWN = 1.85  # her crown, standing as made: "She stands about 1.85 m" (the sheet)
TRIS = (14000, 6800, 3000)  # a horror's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 1024  # a horror's page
OWN_MATTER = True  # her page's own colour measured into the meta (build.py), as the other Tripo bodies'
SKINS = ['base']  # (no eldritch variant in her row)
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 1.7, 'jaw': 1.5, 'handL': 1.3, 'handR': 1.3, 'f1L': 1.3, 'f1R': 1.3, 'f2L': 1.25, 'f2R': 1.25, 'thL': 1.2, 'thR': 1.2,
           'wingL': 0.4, 'wingforeL': 0.4, 'wingtipL': 0.4, 'wingR': 0.4, 'wingforeR': 0.4, 'wingtipR': 0.4}
# (the wings' broad membranes, both their faces, are more than half her surface: at her own density they would take half her page)

J = {  # the kit's joints (the left side's and the middle's), read from Tripo's rig on the body (tripo.Body.frame), metres
    'hips': (0.0, 0.998, -0.012), 'spine': (0.0, 1.124, 0.004), 'chest': (0.0, 1.247, 0.011), 'neck': (0.0, 1.528, -0.04),
    'head': (0.0, 1.658, 0.033), 'crown': (0.0, 1.85, 0.061), 'clav': (0.04, 1.471, -0.011), 'shoulder': (0.163, 1.453, -0.054),
    'elbow': (0.358, 1.203, -0.047), 'wrist': (0.549, 1.082, 0.019), 'knuckle': (0.678, 0.99, 0.063),
    'f1': ((0.676, 0.996, 0.085), (0.74, 0.868, 0.115)), 'f2': ((0.68, 0.984, 0.041), (0.713, 0.852, 0.051)),
    'th': ((0.576, 1.044, 0.065), (0.627, 0.934, 0.167)), 'palm': (-0.616, -0.772, 0.155),
    'thigh': (0.105, 0.965, -0.018), 'knee': (0.217, 0.531, 0.072), 'ankle': (0.35, 0.141, -0.134), 'heel': -0.195,
    'ball': (0.387, 0.04, 0.04), 'toe': (0.387, 0.024, 0.113),
    # by hand (Tripo's rig has no jaw): the hinge under the ears, the chin under the wide mouth
    'jaw': (0.0, 1.625, 0.03), 'chin': (0.0, 1.53, 0.1),
}


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0); return t * t * (3 - 2 * t)  # noqa: E702


STERNUM = ((1.16, 0.114), (1.19, 0.118), (1.22, 0.126), (1.25, 0.13), (1.28, 0.13), (1.31, 0.124), (1.34, 0.112), (1.37, 0.1), (1.4, 0.08))


def _flat(p):
    """The chest pressed back to the breastbone's line (STERNUM, measured down her middle), falling away to the sides: what Tripo swelled
    there is taken back, eased in over its edges so the ribs and the scabs it carries stay where they lie."""
    ys, zs = zip(*STERNUM)
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    cap = np.interp(y, ys, zs) + 0.004 - 0.7 * x * x
    w = _smooth(1.17, 1.22, y) * _smooth(1.41, 1.36, y) * _smooth(0.17, 0.125, np.abs(x)) * _smooth(0.02, 0.05, z)
    out = p.copy()
    out[:, 2] = z - w * np.maximum(0.0, z - cap)
    return out


def _jaw_share(body):
    """The lower lip and the small chin under the wide mouth (y 1.585 down to 1.525) go to the jaw, eased at their edges."""
    p = body.P
    s = _smooth
    share = s(0.05, 0.075, p[:, 2]) * s(1.59, 1.578, p[:, 1]) * s(1.515, 1.528, p[:, 1]) * s(0.05, 0.036, np.abs(p[:, 0]))
    return [('head', 'jaw', share), ('neck', 'jaw', share)]


_BODY = []


def made():
    """The body as Tripo made it, grown to her crown, the chest pressed flat (read once)."""
    if not _BODY:
        b = tripo.Body(ID, GROWN)
        b.P = _flat(b.P)
        _BODY.append(b)
    return _BODY[0]


WINGS = ('wingL', 'wingforeL', 'wingtipL', 'wingR', 'wingforeR', 'wingtipR')
WING_TRUNK = ('hips', 'spine', 'chest')  # the bones of hers the membrane's inner edge may follow
WING_HOLD = (0.04, 0.16)  # how far out from its root along her back a wing's membrane passes from her skin's weights to its own bone
WING_HAND = (0.06, 0.2)  # how far from the knuckle the fingers' membrane passes from the wing's arm to its fingers
WING_FAN = (-0.1, 0.8)  # and by which way from the knuckle (the cosine with the leading finger's): the lowest finger, pointing down, keeps
# to the arm and the leading one goes whole with the fingers' bone, so the fan closes as it folds rather than turning whole
WING_ELBOW = (0.28, 0.46)  # (2026-12-21) where along the arm, root to knuckle, the arm's membrane passes from the upper arm to the forearm


def _wing_bones(sk):
    for s, sx in (('L', 1.0), ('R', -1.0)):
        root, elbow, knuckle, tip = parts.joints(sx)
        sk.bone('wing' + s, 'chest', root, elbow)
        sk.bone('wingfore' + s, 'wing' + s, elbow, knuckle, kin=('chest',))  # (the arm's whole length a neighbour of her back, as the
        # wing's one bone was before it had an elbow: each wing's membrane is not measured against the other's along the spine)
        sk.bone('wingtip' + s, 'wingfore' + s, knuckle, tip)


def _part_weights(sk, q, kind, side, near):
    """A part's weights (N, B): a horn the head's; a wing its upper arm's, passing to her own skin's (`near`) where its membrane's inner
    edge lies down her back, to its forearm's past the elbow, and to its fingers' beyond the knuckle."""
    w = np.zeros((len(q), len(sk.names)))
    if kind == 'horn':
        w[:, sk.index('head')] = 1.0
        return w
    s = 'L' if side > 0 else 'R'
    src = parts.back(q, 'wing', side)
    out = src[:, 2] - parts.WING_FROM[2]  # how far out along the span, on the source
    knuckle = np.asarray(parts.KNUCKLE)
    lead = np.asarray(parts.TIP) - knuckle
    away = src - knuckle
    gone = np.linalg.norm(away, axis=1)
    fan = (away @ lead) / np.maximum(gone, 1e-9) / np.linalg.norm(lead)
    hand = _smooth(*WING_HAND, gone) * _smooth(*WING_FAN, fan)
    own = _smooth(*WING_HOLD, out)
    root = np.asarray(parts.WING_FROM)
    span = knuckle - root
    fore = _smooth(*WING_ELBOW, ((src - root) @ span) / (span @ span))
    w[:, sk.index('wing' + s)] = own * (1.0 - hand) * (1.0 - fore)
    w[:, sk.index('wingfore' + s)] = own * (1.0 - hand) * fore
    w[:, sk.index('wingtip' + s)] = own * hand
    trunk = np.zeros(len(sk.names))
    trunk[[sk.index(b) for b in WING_TRUNK]] = 1.0
    back = near * trunk  # (only her trunk's: the membrane by her shoulder blade is nearer her upper arm than her back, and must not swing with it)
    held = back.sum(1, keepdims=True)
    back = np.where(held > 1e-6, back / np.maximum(held, 1e-6), trunk * (np.arange(len(sk.names)) == sk.index('chest')))
    return w + back * (1.0 - own)[:, None]


class Thing(tripo.Fitted):
    """Her skeleton, its skin the body's own (tripo.Fitted), the jaw's share given by hand; her horns and wings their own (`_part_weights`)."""

    @property
    def body(self):
        return made()

    def shares(self, body):
        return _jaw_share(body)

    def weights(self, points, clay=None, sigma=None, limit=4):
        points = np.asarray(points, float)
        w = self.dense()[self._near.query(points, k=3)[1]].mean(1)
        kind, side, _ = parts.which(points)
        for k in ('wing', 'horn'):
            for sx in (1.0, -1.0):
                on = (kind == k) & (side == sx)
                if on.any():
                    w[on] = _part_weights(self, points[on], k, sx, w[on])
        order = np.argsort(-w, 1)[:, :limit]
        top = np.take_along_axis(w, order, 1)
        top[top < 0.02] = 0.0
        top /= top.sum(1, keepdims=True)
        return order.astype(np.uint8), top, w.argmax(1)


def skeleton():
    sk = biped.skeleton(J, extra=_wing_bones)
    sk.__class__ = Thing
    return sk


def body():
    """The mesh build.py collapses: the download's, its texture seams welded (tripo.py), and her horns and wings (lilith_parts.py), so
    every level of detail collapses them with her."""
    points, tris = [], []
    at = 0
    for p, t in [made().welded()] + [(p, t) for _, _, p, t in parts.pieces()]:
        points.append(p)
        tris.append(t + at)
        at += len(p)
    return np.concatenate(points), np.concatenate(tris)


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as her parts' capsules)."""
    return tripo.clay(skeleton(), made())


def spare(sk, points, owner):
    """What the collapse keeps more of: the leering face, and the long clawed fingers."""
    names = np.array(sk.names)[owner]
    face = np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.06) & (points[:, 1] > 1.52) & (points[:, 1] < 1.72)
    return 0.2 * (face | np.isin(names, ['f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR']))


def mx(p):
    return (-p[0], p[1], p[2])


def _on(a, b, t):
    return np.asarray(a, float) + (np.asarray(b, float) - np.asarray(a, float)) * t


_EYE = (0.042, 1.675, 0.13)  # dark and wet, as painted: no light of their own (the frames' red is gone)
_PALM = tuple(_on(J['wrist'], J['knuckle'], 0.5) + np.array(J['palm']) * 0.025)
_CLAW = tuple(J['f1'][1])  # the hooked claw at the long fingers' tip (the kit's first finger holds the fore and the middle)
_HEEL, _BALL = (J['ankle'][0], 0.0, J['heel']), (J['ball'][0], 0.0, J['ball'][2])
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYE), 'eyeR': ('head', mx(_EYE)),
    'muzzle': ('head', (0.0, 1.625, 0.176)),  # the nose's tip
    'mouth': ('jaw', (0.0, 1.578, 0.128)),
    'crown': ('head', J['crown']),
    'chest': ('chest', (0.0, 1.28, 0.13)),
    'palmL': ('handL', _PALM), 'palmR': ('handR', mx(_PALM)),
    'clawL': ('f1L', _CLAW), 'clawR': ('f1R', mx(_CLAW)),
    'heelL': ('footL', _HEEL), 'heelR': ('footR', mx(_HEEL)),
    'ballL': ('footL', _BALL), 'ballR': ('footR', mx(_BALL)),
    'footL': ('footL', (J['ankle'][0], 0.0, 0.0)), 'footR': ('footR', mx((J['ankle'][0], 0.0, 0.0))),
    # her phosphorescence, strongest at the joints (lilith_paint.py lights them): where the sheet's `glow` lies
    'glowNeck': ('neck', (0.0, 1.5, 0.04)), 'glowChest': ('chest', (0.0, 1.22, 0.12)),
    'glowElbowL': ('armL', J['elbow']), 'glowElbowR': ('armR', mx(J['elbow'])),
    'glowKneeL': ('thighL', _on(J['knee'], (0.217, 0.531, 0.13), 0.6)), 'glowKneeR': ('thighR', mx(_on(J['knee'], (0.217, 0.531, 0.13), 0.6))),
}

KIND = 'horror'
STRIKES = {  # the anchor that must pass through each blow's volume (check.py)
    'lilith_embrace': ('clawL', 'clawR'), 'lilith_talons': ('clawL',), 'lilith_talons_2': ('clawR',), 'lilith_tear': ('clawL', 'clawR'),
    'lilith_waters_burst': ('footL', 'footR', 'palmL', 'palmR'),  # (the black water bursts up about her as she rises: the ring is all about her)
}
LOOSES = {'lilith_curse': 'palmR', 'lilith_hymn': 'palmR'}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger', 'evade': 'run'}  # (a step aside plays the gaits, modelPlayer.ts)

PARTS = {
    'hips': ['hips'],
    'chest': ['spine', 'chest', 'clavL', 'clavR', *WINGS],  # (the wings have no capsule of their own: nothing of the body is theirs)
    'head': ['neck', 'head'],
    'jaw': ['jaw'],
    'armL': ['armL'], 'armR': ['armR'],
    'foreL': ['foreL'], 'foreR': ['foreR'],
    'handL': ['handL', 'thL', 'f1L', 'f2L'], 'handR': ['handR', 'thR', 'f1R', 'f2R'],
    'thighL': ['thighL'], 'thighR': ['thighR'],
    'shinL': ['shinL'], 'shinR': ['shinR'],
    'footL': ['footL', 'toeL'], 'footR': ['footR', 'toeR'],
}

SEVER = {}  # (her end is the black water she goes down into: no blade parts her)

CHAINS = []
FOLLOW = [(('chest', 'neck', 'head'), 3, 0.45)]  # the head a little behind the chest's turn

CARRIED = (  # how each phase carries her trunk over the body as made (degrees)
    # her first: a thing's crouch, the back bent forward and the knees under it, the face craned up to look at you
    {'hips': (0.0, -0.045, 0.0), 'spine': (6.0, 0.0, 0.0), 'chest': (9.0, 0.0, 0.0), 'neck': (-5.0, 0.0, 0.0), 'head': (-7.0, 0.0, 0.0)},
    # her second (2026-12-21): unveiled, drawn up to her height, the shoulders back and the chest open under the spread wings, the chin
    # high ("strode insolently"), and so she stays
    {'hips': (0.0, -0.01, 0.0), 'spine': (-2.0, 0.0, 0.0), 'chest': (-5.0, 0.0, 0.0), 'neck': (-1.0, 0.0, 0.0), 'head': (-5.0, 0.0, 0.0)},
)
STAGES = {'phase': (0, 1), 'death': (1, 1), 'lilith_hymn': (1, 1), 'lilith_rite': (1, 1), 'lilith_waters': (1, 1), 'lilith_waters_burst': (1, 1)}
# her change, begun crouched and ended unveiled; what only one phase plays (data/entities/named.ts: the curse and the talons in her first,
# the hymn, the step, the rite and the waters in her second, where she goes down); src/data/modelStages.ts. What both play is made
# twice (`<clip>@1`: the embrace, the summons, and the step, which leads into the embrace and so is made in each phase's carriage, that
# each embrace begins where a step of its own phase ends).
STAGE = [0]  # the phase whose carriage `base` and `solve` read: 1 while her second phase's clips are made (lilith_clips.staged)


class Carriage(dict):
    """Her carriage (the kit's `CARRY`: laid on every pose as it is solved) as the phase in hand has it (`STAGE`)."""

    def items(self):
        return CARRIED[int(STAGE[0])].items()


CARRY = Carriage(CARRIED[0])

_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J, {}, free=WINGS)
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


HUNG = (  # each wrist from its shoulder, by phase
    {'L': (0.13, -0.44, 0.17), 'R': (-0.13, -0.44, 0.17)},  # the long arms hung forward, the claws by her thighs
    {'L': (0.2, -0.46, 0.12), 'R': (-0.2, -0.46, 0.12)},  # (2026-12-21) held a little out from her, open, the claws spread before her hips
)


class Hang(dict):
    """Where each wrist hangs from its shoulder (the kit's `HANG`), as the phase in hand has it (`STAGE`)."""

    def __getitem__(self, s):
        return HUNG[int(STAGE[0])][s]


HANG = Hang(HUNG[0])
_BASES = {}


def base(sk, mod=None, hang=True, stage=None):
    """The carried pose of a phase (`stage`, else the one being made: `STAGE`): crouched a little, the knees bent under it, the long arms
    hung forward and a little out, the claws hooked; in her second drawn up tall, the arms held open, the claws spread."""
    from keykit import Channels
    k = int(STAGE[0]) if stage is None else int(stage)
    key = (id(sk), k)
    if key not in _BASES:
        was, STAGE[0] = STAGE[0], k
        try:
            b = rig(sk).rest()
            b['elbowL'], b['elbowR'] = ((0.7, -0.2, -0.6), (-0.7, -0.2, -0.6)) if k == 0 else ((0.8, -0.1, -0.5), (-0.8, -0.1, -0.5))
            b['wristL'], b['wristR'] = (8.0, 12.0, 22.0), (8.0, -12.0, -22.0)  # the claws turned out from the thighs
            curl = (32.0, 22.0)[k]  # (her second: the claws held a little more open)
            b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (curl,), (curl,), (14.0,), (14.0,)
            b['f1L'], b['f1R'] = (8.0, 0.0, 0.0), (8.0, 0.0, 0.0)  # the long first fingers hooked a little further: the claws
            b['footL'], b['footR'] = np.array([0.15, J['ankle'][1], -0.12]), np.array([-0.15, J['ankle'][1], -0.12])
            b['kneeL'], b['kneeR'] = (0.25, 0.0, 1.0), (-0.25, 0.0, 1.0)
            b['footL_rot'], b['footR_rot'] = (0.0, -10.0, 0.0), (0.0, 10.0, 0.0)
            b['stage'] = np.array([float(k)])
            carried = Channels(b)
            for name, v in CARRY.items():
                carried.add(name, v)
            for s in 'LR':
                b['hand' + s] = rig(sk).shoulder(sk, carried, s) + HANG[s]
            _BASES[key] = b
        finally:
            STAGE[0] = was
    b = {kk: (np.array(v) if isinstance(v, np.ndarray) else v) for kk, v in _BASES[key].items()}
    if hang:
        for s in 'LR':
            b['hang' + s] = np.array(HUNG[k][s])
    return b


def staging(f, ch):
    """A clip's first layer (lilith_clips.staged): the phase its frame is in, for whatever reads her carriage after it (her change of
    phase keeps nought throughout and keys the second carriage's difference on each bone, each on its own beat)."""
    STAGE[0] = int(round(float(ch.v('stage', (STAGE[0],))[0])))


def solve(sk, ch):
    return rig(sk).solve(sk, ch, CARRY)


def poses(sk):
    import sys; return biped.extremes(sys.modules[__name__], sk)  # noqa: E401,E702


def clips(sk):
    import sys
    import lilith_clips
    return lilith_clips.clips(sk, sys.modules[__name__])
