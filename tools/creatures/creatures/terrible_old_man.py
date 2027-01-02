"""
The Terrible Old Man ("The Terrible Old Man"): his skeleton and what the game reads of it. The sheet is
docs/creature_models/terrible_old_man.md, the table docs/CREATURE_REVIEWS.md §16 (decided 2026-12-07, Phase 10). The tale's man: "the
tall, lean, Terrible Old Man"; "his long white hair and beard"; "a tottering, almost helpless greybeard, who could not walk without the
aid of his knotted cane, and whose thin, weak hands shook pitifully"; at the gate "leaning quietly on his knotted cane and smiling
hideously"; his eyes "were yellow"; "believed to have been a captain of East India clipper ships in his day".

His body was generated with Tripo AI from those words on the author's account (2026-12-07; the sheet has the prompt and the task ids)
and rigged there as a biped: tripo_body.py brings it to build/terrible_old_man/body.npz, and tripo.py reads it. The skeleton is fitted
to the body (the author's rule, docs/DECISIONS.md 2026-12-06): `J` is the biped kit's frame read where Tripo's rig put its joints
(tripo.Body.frame), the fingers read from his left hand alone (his right closes on the cane), the jaw added by hand. The knotted cane,
which Tripo's rig bound to the right hand's fingers, is a bone of its own held in that hand (`cane`), its points given to it by hand.
The old captain's coat (invented, fitting: the sheet) hangs open to the knee as Ephraim Waite's overcoat hangs (drape.py): its skirts
off the thighs Tripo bound them to and on the garment's eight columns, the breeches left on the legs. His left is +x, he faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import drape
import tripo

ID = 'terrible_old_man'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.62, 0.32  # data/bodies.ts: humanoid, scale 1.8
GROWN = 1.8  # "the tall, lean, Terrible Old Man": the crown, standing straight as made; stooped on his cane he stands about 1.72
OVER = 0.18  # what stands over his capsule (his entity's `model.over`): the rest pose, straight, is never drawn
TRIS = (14000, 6800, 3000)  # a horror's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 1024  # a horror's page (docs/CREATURE_MODELS.md, Textures)
OWN_MATTER = True  # its page's own colour measured into the meta (build.py), as the other Tripo bodies'
SKINS = ['base']  # (no eldritch variant in his row)
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 1.3, 'jaw': 1.25, 'handL': 1.2, 'handR': 1.2, 'f1L': 1.1, 'f1R': 1.1, 'f2L': 1.1, 'f2R': 1.1, 'thL': 1.1, 'thR': 1.1}

J = {  # the kit's joints (the left side's and the middle's), read from Tripo's rig on the body (tripo.Body.frame), metres
    'hips': (0.0, 0.988, 0.006), 'spine': (0.0, 1.086, 0.018), 'chest': (0.0, 1.213, 0.018), 'neck': (0.0, 1.494, -0.011),
    'head': (0.0, 1.593, 0.018), 'crown': (0.0, 1.8, -0.018), 'clav': (0.042, 1.445, 0.018), 'shoulder': (0.204, 1.424, -0.053),
    'elbow': (0.436, 1.262, -0.039), 'wrist': (0.649, 1.1, 0.094), 'knuckle': (0.723, 1.059, 0.129),
    # (the fingers of the left hand alone: the right's hold the cane, and its tip read as theirs)
    'f1': ((0.721, 1.074, 0.162), (0.746, 0.985, 0.192)), 'f2': ((0.732, 1.07, 0.11), (0.751, 0.992, 0.132)),
    'th': ((0.644, 1.099, 0.129), (0.663, 1.014, 0.193)), 'palm': (-0.439, -0.891, -0.112),
    'thigh': (0.098, 0.939, 0.025), 'knee': (0.12, 0.538, 0.004), 'ankle': (0.105, 0.102, -0.053), 'heel': -0.121,
    'ball': (0.162, 0.032, 0.088), 'toe': (0.162, 0.019, 0.163),
    # by hand (Tripo's rig has no jaw): the hinge before the ears, the chin under the moustache, in the beard
    'jaw': (0.0, 1.6, 0.06), 'chin': (0.0, 1.515, 0.135),
}

from terrible_old_man_body import (CANE_FOOT, CANE_HEAD, CANE_R, HEM, ROBE_Z, ROWS, TAILS, TOP, _jaw_share, _skirts,  # noqa: F401
                                    cane_points)

PUSHES = drape.pushes()

_BODY = []


def made():
    """The body as Tripo made it, grown to his crown (built once)."""
    if not _BODY:
        _BODY.append(tripo.Body(ID, GROWN))
    return _BODY[0]


class Captain(tripo.Fitted):
    """His skeleton, its skin the body's own (tripo.Fitted), the jaw's share given by hand, the coat's skirts hung on its columns and the
    cane's points its own."""

    @property
    def body(self):
        return made()

    def shares(self, body):
        return _jaw_share(body)

    def dense(self):
        if getattr(self, '_w', None) is None:
            super().dense()
            w = _skirts(self.names, self.body, self._w)
            cane = cane_points(self.body.P)
            w *= (1.0 - cane)[:, None]
            w[:, self.names.index('cane')] += cane
            self._w = w / w.sum(1, keepdims=True)
        return self._w


def _extra(sk):
    biped.long_skirts(sk, TAILS)
    sk.bone('cane', 'handR', CANE_HEAD, CANE_FOOT)


def skeleton():
    sk = biped.skeleton(J, extra=_extra)
    sk.__class__ = Captain
    return sk


def body():
    """The mesh build.py collapses: the download's, its texture seams welded (tripo.py)."""
    return made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as his parts' capsules); but the legs, whose
    capsules took in the coat's skirts, are a lean man's legs in breeches and boots within it (what keeps the cloth out, modelDrape.ts)."""
    sk = skeleton()
    c = tripo.clay(sk, made(), skip=('thighL', 'thighR', 'shinL', 'shinR'))
    for s in ('L', 'R'):
        hip, knee, ankle = (np.array(sk.head[sk.index(b + s)], float) for b in ('thigh', 'shin', 'foot'))
        c.cone('thigh' + s, hip, knee, 0.085, 0.065)
        c.cone('shin' + s, knee, ankle, 0.07, 0.06)
    return c


def spare(sk, points, owner):
    """What the collapse keeps more of: the face (the yellow eyes, the mouth in the beard), the fingers, and the thin cane."""
    names = np.array(sk.names)[owner]
    face = np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.07) & (points[:, 1] > 1.5) & (points[:, 1] < 1.7)
    return 0.2 * (face | np.isin(names, ['f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR', 'cane']))


def mx(p):
    return (-p[0], p[1], p[2])


def _on(a, b, t):
    a, b = np.asarray(a, float), np.asarray(b, float)
    return a + (b - a) * t


_EYES = (0.0284, 1.659, 0.125), (-0.0465, 1.6665, 0.125)  # the front of the eyes the generator made, his head a little turned: yellow (terrible_old_man_wear.py lights them)
_PALM = tuple(_on(J['wrist'], J['knuckle'], 0.5) + np.array(J['palm']) * 0.02)
_HEEL, _BALL = (J['ankle'][0], 0.0, J['heel']), (J['ball'][0], 0.0, J['ball'][2])
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYES[0]), 'eyeR': ('head', _EYES[1]),
    'muzzle': ('head', (0.0, 1.598, 0.178)),  # the nose's tip
    'mouth': ('jaw', (0.0, 1.556, 0.15)),  # in the beard, under the moustache
    'brow': ('head', (0.0, 1.68, 0.152)),
    'crown': ('head', J['crown']),
    'chest': ('chest', (0.0, 1.3, 0.15)),
    'palmL': ('handL', _PALM), 'palmR': ('handR', mx(_PALM)),
    'caneHead': ('cane', CANE_HEAD), 'caneTip': ('cane', CANE_FOOT), 'caneMid': ('cane', tuple(_on(CANE_HEAD, CANE_FOOT, 0.55))),
    'heelL': ('footL', _HEEL), 'heelR': ('footR', mx(_HEEL)),
    'ballL': ('footL', _BALL), 'ballR': ('footR', mx(_BALL)),
    'footL': ('footL', (J['ankle'][0], 0.0, 0.03)), 'footR': ('footR', mx((J['ankle'][0], 0.0, 0.03))),
}

KIND = 'horror'
STRIKES = {  # what delivers each blow (check.py): the cane swung, its foot and its middle ("as with many cutlasses")
    'oldman_cutlass': ('caneTip', 'caneMid'), 'oldman_cutlass_2': ('caneTip', 'caneMid'), 'oldman_cutlass_3': ('caneTip', 'caneMid'),
}
LOOSES = {}  # nothing leaves him: the pendulums swing out of the bottles, the tread and the boot-heels are the simulation's
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger', 'evade': 'run'}  # (a step aside plays the gaits, modelPlayer.ts)

PARTS = {
    'hips': ['hips'],
    'coat': list(drape.BONES),
    'chest': ['spine', 'chest', 'clavL', 'clavR'],
    'head': ['neck', 'head'],
    'jaw': ['jaw'],
    'armL': ['armL'], 'armR': ['armR'],
    'foreL': ['foreL'], 'foreR': ['foreR'],
    'handL': ['handL', 'thL', 'f1L', 'f2L'], 'handR': ['handR', 'thR', 'f1R', 'f2R'],
    'cane': ['cane'],
    'thighL': ['thighL'], 'thighR': ['thighR'],
    'shinL': ['shinL'], 'shinR': ['shinR'],
    'footL': ['footL', 'toeL'], 'footR': ['footR', 'toeR'],
}
CLOTH = ('coat',)  # what a limb may press up to CLOTH_DEPTH (selfhit.py): the coat's skirts, pushed by the striding legs

SEVER = {}  # (he does not die: he goes back into the dark of his house, ¶ his fall: terrible_old_man_fall.py)

CHAINS = []  # (what never rests is the coat, hung as cloth: DRAPE)
DRAPE = drape.record(ROWS, ROBE_Z, stiff=40.0, weight=1.0, sway=(1.0, 0.2))  # a heavy old sea-coat to the knee
FOLLOW = [  # follow-through (motion.py): the neck a little behind the chest's turn, the head behind the neck
    (('chest', 'neck', 'head'), 3, 0.5),
]

CARRIED = (  # how each phase carries his trunk over the body as made (degrees)
    # his first: stooped over his cane, the head brought up again to look ahead from under the brow ("a tottering, almost helpless greybeard")
    {'hips': (0.0, -0.025, -0.01), 'spine': (5.0, 0.0, 0.0), 'chest': (11.0, 0.0, 0.0), 'neck': (2.0, 0.0, 0.0), 'head': (-10.0, 0.0, 0.0)},
    # his second (2026-12-21): "the tall, lean, Terrible Old Man" drawn up to his height, the chin a little raised, and so he stays
    {'hips': (0.0, 0.0, 0.0), 'spine': (-1.5, 0.0, 0.0), 'chest': (-2.5, 0.0, 0.0), 'neck': (0.5, 0.0, 0.0), 'head': (-3.0, 0.0, 0.0)},
)
STAGES = {'phase': (0, 1), 'death': (1, 1), 'oldman_pendulums': (1, 1), 'oldman_shipmates': (1, 1)}
# his change, begun stooped and ended upright; and what only his second phase plays (data/entities/named.ts: the pendulums and the
# shipmates come at half; he goes in it; the tapping, which leads into the cutlasses, is made for both): src/data/modelStages.ts. What both phases play is made twice (`<clip>@1`).
STAGE = [0]  # the phase whose carriage `base` and `solve` read: 1 while his second phase's clips are made (terrible_old_man_clips.staged)


class Carriage(dict):
    """His carriage (the kit's `CARRY`: laid on every pose as it is solved) as the phase in hand has it (`STAGE`)."""

    def items(self):
        return CARRIED[int(STAGE[0])].items()


CARRY = Carriage(CARRIED[0])

_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J, PUSHES)
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


HUNG = ({'L': (0.17, -0.46, 0.1)}, {'L': (0.15, -0.5, 0.06)})  # the left wrist from its shoulder: the arm down at his side, clear of the
# coat; in his second phase hanging straighter from the shoulder drawn back, the hand still


class Hang(dict):
    """Where the left wrist hangs from its shoulder (the kit's `HANG`), as the phase in hand has it (`STAGE`)."""

    def __getitem__(self, s):
        return HUNG[int(STAGE[0])][s]


HANG = Hang(HUNG[0])
CANE_ATS = ((-0.3, 1.07, 0.3), (-0.36, 1.06, 0.16))  # where the cane's head is carried: before his right hip, its foot on the ground (the
# cane plumb, his weight on it); in his second phase out at his right side, held, not leaned on, as a captain carries his stick
CANE_AT = CANE_ATS[0]
CURL = ((30.0, 14.0), (22.0, 10.0))  # the left hand's fingers and thumb: half closed and shaking; then easy and still
_BASES = {}


def base(sk, mod=None, hang=True, stage=None):
    """The carried pose of a phase (`stage`, else the one being made: `STAGE`): in his first stooped on the cane in his right hand, its
    foot on the ground before his right foot, the left hand half closed at his side; in his second upright, the cane held plumb at his
    right side, the right hand's grip closed round its head with the knuckles forward, the left hand still. (The right hand is placed once,
    the wrist turned so the cane stands plumb: biped_blow.place.)"""
    import sys
    from keykit import Channels
    k = int(STAGE[0]) if stage is None else int(stage)
    key = (id(sk), k)
    if key not in _BASES:
        from biped_blow import place
        was, STAGE[0] = STAGE[0], k
        try:
            b = rig(sk).rest()
            b['elbowL'], b['elbowR'] = (0.7, 0.0, -0.7), ((-0.6, -0.3, -0.6), (-0.8, -0.2, -0.45))[k]
            b['wristL'], b['wristR'] = ((0.0, 0.0, 6.0), (0.0, 0.0, 3.0))[k], ((0.0, 0.0, 0.0), (-12.0, 0.0, -10.0))[k]  # (his second's right wrist turned so the knuckles face ahead round the cane's head)
            b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (CURL[k][0],), (0.0,), (CURL[k][1],), (0.0,)  # (the right's fingers close on the cane as Tripo made them)
            b['footL'], b['footR'] = np.array([0.1, J['ankle'][1], -0.053]), np.array([-0.1, J['ankle'][1], -0.053])
            b['kneeL'], b['kneeR'] = (0.15, 0.0, 1.0), (-0.15, 0.0, 1.0)
            b['footL_rot'], b['footR_rot'] = (0.0, -6.0, 0.0), (0.0, 6.0, 0.0)
            b['stage'] = np.array([float(k)])  # (read on each frame as it is solved: `staging`)
            carried = Channels(b)
            for name, v in CARRY.items():
                carried.add(name, v)
            b['handL'] = rig(sk).shoulder(sk, carried, 'L') + HUNG[k]['L']
            b['handR'] = rig(sk).shoulder(sk, carried, 'R') + np.array([-0.08, -0.32, 0.28])
            _BASES[key] = b  # (place reads the base for its wrist's start)
            at = CANE_ATS[k]
            b = place(sys.modules[__name__], sk, b, 'R', 'caneHead', at)
            b['tip'] = np.array([at[0] - 0.02, 0.02, at[2] + 0.03])  # the cane's foot, where it is set down (`solve` aims the cane at it)
            _BASES[key] = b
        finally:
            STAGE[0] = was
    b = {kk: (np.array(v) if isinstance(v, np.ndarray) else v) for kk, v in _BASES[key].items()}
    if hang:
        was, STAGE[0] = STAGE[0], k
        carried = Channels(dict(b))
        for name, v in CARRY.items():
            carried.add(name, v)
        b['hangL'] = np.asarray(b['handL'], float) - rig(sk).shoulder(sk, carried, 'L')
        STAGE[0] = was
    return b


def staging(f, ch):
    """A clip's first layer (terrible_old_man_clips): the phase its frame is in, for whatever reads his carriage after it (his change of
    phase keeps nought throughout and keys the second carriage's difference on each bone, each on its own beat)."""
    STAGE[0] = int(round(float(ch.v('stage', (STAGE[0],))[0])))


_D0 = (np.array(CANE_FOOT) - CANE_HEAD) / np.linalg.norm(np.array(CANE_FOOT) - CANE_HEAD)


def solve(sk, ch):
    """The kit's solve, then the cane turned in his grip as little as it must to point at `tip` (a point in his own frame: where its foot
    is set down, or what it is swung at): an old man leans on a cane, its foot set where he puts it, and the hand above it moves."""
    from rig import between, qinv, qmul, qrot
    rot, pos, said = rig(sk).solve(sk, ch, CARRY)
    if 'tip' in ch:
        wq, wp = sk.world(rot, pos)
        hand, cane = sk.index('handR'), sk.index('cane')
        tip = wp[0] + qrot(wq[0], np.asarray(ch.v('tip'), float))
        rot['cane'] = qmul(qinv(wq[hand]), between(_D0, tip - wp[cane]))  # (the least turn from its own plumb line: no flip as the hand turns over)
    return rot, pos, said


def poses(sk):
    import sys
    return biped.extremes(sys.modules[__name__], sk)


def clips(sk):
    import sys
    import terrible_old_man_clips
    return terrible_old_man_clips.clips(sk, sys.modules[__name__])
