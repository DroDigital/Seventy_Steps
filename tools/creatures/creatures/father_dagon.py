"""
Father Dagon ("Dagon"): his skeleton and what the game reads of his body. The sheet is docs/creature_models/father_dagon.md ("Rework",
2026-12-20: the references decide the body). The vast thing of the tale: "Vast, Polyphemus-like, and loathsome, it darted like a
stupendous monster of nightmares to the monolith, about which it flung its gigantic scaly arms, the while it bowed its hideous head and
gave vent to certain measured sounds"; the carvings' features: "damnably human in general outline despite webbed hands and feet,
shockingly wide and flabby lips, glassy, bulging eyes"; and what twenty artists draw of him: a great fish's head, a sail of spines down
the back, fins, gills, scales and a heavy tail.

His body was generated with Tripo AI on the author's account (2026-12-20; the sheet has the prompt and the task ids): tripo_body.py
brings the rigged download to build/father_dagon/body.npz, father_dagon_form.py sets it on its feet and draws its tail in, and tripo.py
reads it. The skeleton is fitted to the body (the author's rule, docs/DECISIONS.md 2026-12-06): `J` is the biped kit's frame read where
Tripo's rigging put its joints (written here as numbers so his clips need no download), the skin is Tripo's weights carried onto the
kit's bones, and what Tripo's biped rig has not is added by hand: the jaw, and a tail of five bones. The sail down his back, his gill
covers and the swell of his throat and flanks are morphs (`MORPHS`): his first phase carries the sail laid back and the gills shut,
his second the sail erect and the gills flared and working. His left is +x, he faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import tripo
import father_dagon_form as form
from father_dagon_form import GROWN, TAIL_BONES, smooth

ID = 'father_dagon'
PLAN = 'jointed'
HEIGHT, RADIUS = 11.0, 3.3  # data/bodies.ts: his assembly's scale, and 0.3 of it
S = 5.9  # his clips' unit: a man's metre grown to him (father_dagon_clips.U)
TRIS = (14000, 6800, 3000)  # a horror's (docs/CREATURE_MODELS.md, Triangles: kept)
PAGE = 1024
OWN_MATTER = True  # its page's own colour measured into the meta: the game tones it to its realm from that, not from its sprite's, and its wounds throw it (build.py)
SKINS = ['base']
VIEW = (2.9 * S, (0.0, 0.95 * S, -0.35 * S))  # check.py's and build.py's pictures
RUN = (2.8, 3.6)  # m/s over which his wade becomes his run: at his own speed (2.6) he wades
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 1.7, 'jaw': 1.6, 'handL': 1.2, 'handR': 1.2}

J = {  # the kit's joints (the left side's and the middle's), read from Tripo's rig on the body (tripo.Body.frame on father_dagon_form.Form), metres
    'hips': (0.0, 4.848, 0.0), 'spine': (0.0, 5.81, 0.184), 'chest': (0.0, 6.767, 0.321), 'neck': (0.0, 8.499, 0.321), 'head': (0.0, 9.091, 0.822),
    'crown': (0.0, 11.3, 0.132), 'clav': (0.273, 8.134, 0.776), 'shoulder': (1.504, 7.997, -0.09), 'elbow': (2.826, 6.493, -0.409),
    'wrist': (3.877, 5.324, 0.619), 'thigh': (0.912, 4.716, 0.001), 'knee': (1.413, 2.938, 0.321), 'ankle': (1.367, 0.796, -0.637),
    'ball': (1.641, 0.385, 0.047), 'knuckle': (4.39, 4.318, 1.25), 'f1': ((4.3, 4.376, 1.487), (4.023, 3.345, 1.809)),
    'f2': ((4.48, 4.26, 1.013), (4.155, 3.221, 0.996)), 'th': ((3.757, 5.033, 0.962), (3.437, 4.057, 1.608)), 'palm': (-0.819, -0.537, -0.202),
    'heel': -1.005, 'toe': (1.641, 0.231, 0.881),
    # by hand (Tripo's rig has no jaw): the hinge at the mouth's corner, the chin under the hanging lower lip
    'jaw': (0.0, 9.0, 1.6), 'chin': (0.0, 8.42, 2.62),
}
TAIL = [(-0.121, 3.228, -1.757), (-0.085, 1.889, -2.959), (-0.314, 0.952, -4.105), (-0.881, 0.293, -5.64), (-2.34, 0.998, -6.824),
        (-3.415, 2.632, -7.414)]  # the tail's middle line, six points evenly along it from its root to its tip (father_dagon_form.Form.tail_joints): as generated it curls to his right
SPINE = [(0.0, 9.3, 2.3), J['head'], J['neck'], (0.0, 7.68, 0.275), J['chest'], J['spine'], J['hips'], *TAIL]  # his middle line, snout to tail's tip: what the sail stands on (father_dagon_form.sail)


def _own(sk):
    """The tail Tripo's biped rig has not: five bones down its middle line, from the hips."""
    for k, name in enumerate(TAIL_BONES):
        sk.bone(name, 'hips' if k == 0 else TAIL_BONES[k - 1], TAIL[k], TAIL[k + 1], kin=('thighL', 'thighR', 'hips') if k == 0 else ())


def _jaw_share(p):
    """The lower lip, the lower teeth and the chin (under the mouth's line, which falls a little toward the front; before the throat)
    go to the jaw, eased at their edges."""
    y, z = p[:, 1], p[:, 2]
    line = 8.93 - 0.1 * (z - 1.75)
    return smooth(line + 0.05, line - 0.07, y) * smooth(8.12, 8.32, y + 0.25 * (z - 1.7)) * smooth(1.5, 1.85, z) * smooth(1.45, 1.2, np.abs(p[:, 0] + 0.1))


_BODY = []


def made():
    """The body as Tripo made it, grown to him, set on its feet, its tail drawn in (built once)."""
    if not _BODY:
        _BODY.append(form.Form())
    return _BODY[0]


class Vast(tripo.Fitted):
    """His skeleton, its skin the body's own (tripo.Fitted), the jaw's share and the tail's given by hand."""

    @property
    def body(self):
        return made()

    def dense(self):
        if getattr(self, '_w', None) is None:
            from scipy.spatial import cKDTree
            body = self.body
            jaw = _jaw_share(body.P)
            w = body.weights(self.names, [('head', 'jaw', jaw), ('neck', 'jaw', jaw), ('chest', 'jaw', jaw * 0.6)])
            hips = self.names.index('hips')
            tail = form.tail_weights(body.P, body.hips, TAIL) * w[:, hips:hips + 1]
            w[:, hips] -= tail.sum(1)
            for k, name in enumerate(TAIL_BONES):
                w[:, self.names.index(name)] += tail[:, k]
            self._w = w / w.sum(1, keepdims=True)
            self._near = cKDTree(body.P)
        return self._w


def skeleton():
    sk = biped.skeleton(J, extra=_own)
    sk.__class__ = Vast
    return sk


def body():
    """The mesh build.py collapses: the download's, its texture seams welded (tripo.py)."""
    return made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as his parts' capsules)."""
    return tripo.clay(skeleton(), made())


def spare(sk, points, owner):
    """What the collapse keeps more of: the face, the webbed hands' fingers, and the sail's spines."""
    names = np.array(sk.names)[owner]
    height = form.sail(points, SPINE)[0]
    return 0.2 * ((np.isin(names, ['head', 'jaw']) & (points[:, 2] > 1.4)) | np.isin(names, ['f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR'])) + 0.15 * (height > 0.25)


def mx(p):
    return (-p[0], p[1], p[2])


def _on(a, b, t):
    a, b = np.asarray(a, float), np.asarray(b, float)
    return tuple(a + (b - a) * t)


_EYE_L, _EYE_R = (0.5, 9.5, 2.2), (-0.72, 9.52, 2.2)  # "glassy, bulging eyes": the balls' fronts (the face is a little to his right)
_PALM = tuple(np.array(_on(J['wrist'], J['knuckle'], 0.55)) + np.array(J['palm']) * 0.25)
_WEB = _on(J['f1'][0], J['f1'][1], 0.55)  # between the long webbed fingers: the hand's blade
_HEEL, _BALL = (J['ankle'][0], 0.0, J['heel'] + 0.25), (J['ball'][0], 0.0, J['ball'][2])
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYE_L), 'eyeR': ('head', _EYE_R),
    'muzzle': ('head', (-0.1, 9.4, 2.8)),
    'mouth': ('jaw', (-0.1, 8.85, 2.6)),  # between the lips: where the measured sounds leave
    'brow': ('head', (-0.1, 10.0, 2.1)),
    'crown': ('head', (0.0, 10.43, 0.9)),  # the skull's top, beside the sail
    'chest': ('chest', (0.0, 7.5, 1.6)),  # the breast: the water before it is what the tide is
    'palmL': ('handL', _PALM), 'palmR': ('handR', mx(_PALM)),
    'webL': ('f1L', _WEB), 'webR': ('f1R', mx(_WEB)),
    'heelL': ('footL', _HEEL), 'heelR': ('footR', mx(_HEEL)),
    'ballL': ('footL', _BALL), 'ballR': ('footR', mx(_BALL)),
    'footL': ('footL', (J['ball'][0], 0.0, -0.3)), 'footR': ('footR', mx((J['ball'][0], 0.0, -0.3))),
    'kneeL': ('shinL', _on(J['knee'], (J['knee'][0], J['knee'][1], J['knee'][2] + 0.5), 1.0)),
    'kneeR': ('shinR', mx(_on(J['knee'], (J['knee'][0], J['knee'][1], J['knee'][2] + 0.5), 1.0))),
    'flankL': ('chest', (1.55, 6.9, 0.5)), 'flankR': ('chest', (-1.55, 6.9, 0.5)),  # the ribs' sides: where the scales split at his change
    'tailTip': ('tail5', TAIL[5]),
}

KIND = 'horror'  # (check.py's budget: it has no colossus's row; a horror's holds him)
STRIKES = {  # what delivers each blow (check.py): the arms' hands, the one hand's web, the whole body led by hands, breast and brow
    'dagon_arms': ('palmL', 'palmR', 'webL', 'webR'), 'dagon_monolith': ('palmL', 'palmR'), 'dagon_wake': ('webR', 'palmR'),
    'dagon_wade': ('palmL', 'palmR', 'brow', 'chest'), 'dagon_breach': ('chest', 'palmL', 'palmR'),
}
LOOSES = {}  # he throws nothing: the tide is the water he falls into (its wave is the simulation's)
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'hips': ['hips'],
    'chest': ['spine', 'chest', 'clavL', 'clavR'],
    'head': ['neck', 'head'],
    'jaw': ['jaw'],
    'armL': ['armL'], 'armR': ['armR'],
    'foreL': ['foreL'], 'foreR': ['foreR'],
    'handL': ['handL', 'thL', 'f1L', 'f2L'], 'handR': ['handR', 'thR', 'f1R', 'f2R'],
    'thighL': ['thighL'], 'thighR': ['thighR'],
    'shinL': ['shinL'], 'shinR': ['shinR'],
    'footL': ['footL', 'toeL'], 'footR': ['footR', 'toeR'],
    'tail': ['tail1', 'tail2'],
    'tailEnd': ['tail3', 'tail4', 'tail5'],
}
LOOSE_PARTS = ('tailEnd',)  # the tail's whip, lashing behind him: where it passes his heels cannot be seen in play (docs/DECISIONS.md 2026-12-19, loose parts)

SEVER = {}  # (his death is his own, data/bossDeathsDeep.ts: he bows and goes down whole; no blade parts him)

CHAINS = [  # what never rests: the lower lip and jaw, slack; the tail's end, lashing late behind every turn
    {'bones': ['jaw'], 'stiff': 40.0, 'damp': 6.0, 'weight': 0.35, 'sway': [0.8, 0.5]},
    {'bones': ['tail3', 'tail4', 'tail5'], 'stiff': 30.0, 'damp': 6.5, 'weight': 0.12, 'sway': [3.0, 0.45]},
]
FOLLOW = [  # follow-through (motion.py): so vast a neck and head come well behind the chest, and the tail behind itself
    (('chest', 'neck', 'head'), 4, 0.5),
    (('hips_rot', *TAIL_BONES), 5, 0.5),
]


def _held(bones, w, names):
    """How much of each point the bones `names` hold: (N,)."""
    return (w * np.isin(bones, names)).sum(1)


ROOT = (0.42, 0.5, 0.6, 0.68)  # down his middle line: about the tail's root


def _laid(p):
    """The sail laid back, and how far down his middle line each point is. Each spine and the web between is drawn down to the back and
    swept toward the tail by how far it stood out of it (father_dagon_form.sail)."""
    height, out, aft, along = form.sail(p, SPINE)
    lay = np.minimum(height, 2.4)
    sweep = 1.0 - 0.85 * smooth(ROOT[0], ROOT[1], along) * smooth(ROOT[3], ROOT[2], along)  # (where his back turns into his tail the fan only closes: swept there, the tail's spines and the back's would cross as the sail stands past its height)
    return aft * (0.6 * lay * sweep)[:, None] - out * (0.8 * lay)[:, None], along


def _furled(p, n, bones, w):
    """The `furled` morph: the sail laid back. At 1 he carries it as his first phase does; under 0 it stands taller than made."""
    return _laid(p)[0]


NAPE = (0.34, 0.56)  # down his middle line: the sail before the first stands with `risen`, behind the second it does not (his hips are at a half)


def _risen(p, n, bones, w):
    """The `risen` morph: the sail's fore part, from the crown to the small of the back, stood up again out of `furled`. His change of
    phase raises the sail with it from the nape, then lets `furled` go: so it tears erect down his back to the tail."""
    laid, along = _laid(p)
    return -laid * smooth(NAPE[1], NAPE[0], along)[:, None]


def _gills(p, n, bones, w):
    """The `gills` morph: the gill covers at the sides of his head flared, hinged at their front edge and widest behind, the fan fin
    on each spread with them."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    cover = _held(bones, w, ['head', 'neck', 'jaw']) * smooth(1.5, 0.9, z) * smooth(-0.7, -0.1, z) * smooth(8.75, 9.0, y) * smooth(10.4, 10.0, y)
    cover *= smooth(0.55, 0.95, np.abs(x)) * smooth(1.5, 0.0, z)
    out = np.zeros_like(p)
    out[:, 0] = np.sign(x) * 0.7 * cover
    out[:, 2] = -0.18 * cover
    return out


def _swell(p, n, bones, w):
    """The `swell` morph: a great breath held. The throat's pouch and the plated belly pushed out, the ribs' flanks spread."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    trunk = _held(bones, w, ['spine', 'chest', 'hips']) * smooth(-0.9, 0.2, z) * smooth(4.6, 5.6, y) * smooth(8.6, 7.6, y) * (form.sail(p, SPINE)[0] < 0.05)
    throat = _held(bones, w, ['jaw', 'neck', 'head', 'chest']) * smooth(0.8, 1.3, z) * smooth(7.55, 7.9, y) * smooth(8.4, 8.15, y) * smooth(1.3, 0.8, np.abs(x))
    return n * (0.2 * trunk + 0.22 * throat)[:, None]


MORPHS = {'furled': _furled, 'risen': _risen, 'gills': _gills, 'swell': _swell}
STAGES = {'phase': (0, 1), 'death': (1, 1), 'dagon_bellow': (1, 1), 'dagon_wade': (1, 1), 'dagon_breach': (1, 1)}  # his change, begun as his first phase carries him and ended as his second; and what only his second phase plays (data/entities/greatOldOnes.ts: the bellow, the wade and the breach come at half; he dies in it): src/data/modelStages.ts
STAGE = [0]  # the phase whose carried pose `base` makes: 1 while his second phase's clips are made (father_dagon_clips.staged)
SAIL = ({'morph_furled': (1.0,), 'morph_gills': (0.0,), 'morph_risen': (0.0,), 'morph_swell': (0.0,)}, {'morph_furled': (-0.1,), 'morph_gills': (0.5,), 'morph_risen': (0.0,), 'morph_swell': (0.0,)})  # each phase's: laid back and shut; erect, a little taller than made, and flared
CARRIED = (  # how each phase carries his trunk over the body as made (degrees): his first bowed forward under the sail laid back, the head lifted to look out; his second reared to his height
    {'hips_rot': (7.0, 0.0, 0.0), 'spine': (4.0, 0.0, 0.0), 'chest': (6.0, 0.0, 0.0), 'neck': (-4.0, 0.0, 0.0), 'head': (-8.0, 0.0, 0.0)},
    {'hips_rot': (-2.0, 0.0, 0.0), 'spine': (-2.0, 0.0, 0.0), 'chest': (-3.0, 0.0, 0.0), 'neck': (0.0, 0.0, 0.0), 'head': (3.0, 0.0, 0.0)},
)
CURL = (  # the tail as each phase carries it (degrees, each bone on the one before; + pitch lifts it, + yaw turns it to his right): curled round to his right as it was made, and more, so it sweeps inside the temple; his second phase's lifted off the flood
    {'tail1': (0.0, 6.0, 0.0), 'tail2': (0.0, 10.0, 0.0), 'tail3': (0.0, 14.0, 0.0), 'tail4': (0.0, 16.0, 0.0), 'tail5': (0.0, 14.0, 0.0)},
    {'tail1': (5.0, 4.0, 0.0), 'tail2': (5.0, 8.0, 0.0), 'tail3': (3.0, 12.0, 0.0), 'tail4': (0.0, 14.0, 0.0), 'tail5': (-4.0, 14.0, 0.0)},
)
BOTH = {'hips': (0.0, -0.12, 0.0), 'jaw': (5.0, 0.0, 0.0)}  # how he is carried in both: a little lower on his legs, the lip slack


class Carriage(dict):
    """His carriage (the kit's `CARRY`: laid on every pose as it is solved) as the phase in hand has it (`STAGE`: a whole phase while
    its clips are made, and on each frame the clip's own `stage` channel, which his change of phase carries from nought to one)."""

    def items(self):
        k = float(STAGE[0])
        out = {name: tuple(np.asarray(v, float)) for name, v in BOTH.items()}
        for name, v in CARRIED[0].items():
            out[name] = tuple(np.asarray(v, float) + (np.asarray(CARRIED[1][name], float) - np.asarray(v, float)) * k)
        return out.items()


CARRY = Carriage(BOTH)


def staging(f, ch):
    """A clip's first layer (father_dagon_clips): the phase its frame is in, for whatever reads his carriage after it."""
    STAGE[0] = float(ch.v('stage', (STAGE[0],))[0])


_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J, free=TAIL_BONES)
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


HUNG = ({'L': (1.85, -3.25, 0.95), 'R': (-1.85, -3.25, 0.95)}, {'L': (2.2, -2.95, 0.9), 'R': (-2.2, -2.95, 0.9)})  # each wrist from its shoulder: his first phase's long arms hang before his thighs, his second's are held wide of him, as made


class Hang(dict):
    """Where each wrist hangs from its shoulder (the kit's `HANG`), as the phase in hand has it (`STAGE`, as his carriage)."""

    def __getitem__(self, s):
        k = int(round(float(STAGE[0])))
        return HUNG[k][s]


HANG = Hang(HUNG[0])


def base(sk, mod=None, hang=True, stage=None):
    """The carried pose of a phase (`stage`, else the one being made: `STAGE`): broad on bent legs, the feet a little turned out, the long
    arms hanging, the claws half open, the tail curled round behind; the sail and the gills as that phase has them."""
    from keykit import Channels
    k = int(round(float(STAGE[0]))) if stage is None else stage  # (a frame within his change is made as the nearer phase)
    b = rig(sk).rest()
    b['elbowL'], b['elbowR'] = (0.9, 0.0, -0.5), (-0.9, 0.0, -0.5)
    b['wristL'], b['wristR'] = (0.0, 0.0, 0.0), (0.0, 0.0, 0.0)
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (4.0,), (4.0,), (2.0,), (2.0,)
    b['footL'], b['footR'] = np.array([J['ankle'][0] + 0.1, J['ankle'][1], J['ankle'][2]]), np.array([-J['ankle'][0] - 0.1, J['ankle'][1], J['ankle'][2]])
    b['kneeL'], b['kneeR'] = (0.55, 0.0, 1.0), (-0.55, 0.0, 1.0)
    b['footL_rot'], b['footR_rot'] = (0.0, 8.0, 0.0), (0.0, -8.0, 0.0)
    b['stage'] = np.array([float(k)])
    for table in (CURL[k], SAIL[k]):
        for name, v in table.items():
            b[name] = np.asarray(v, float)
    carried = Channels(b)
    was, STAGE[0] = STAGE[0], k
    for name, v in CARRY.items():
        carried.add(name, v)
    STAGE[0] = was
    for s in 'LR':
        b['hand' + s] = rig(sk).shoulder(sk, carried, s) + HUNG[k][s]
        if hang:
            b['hang' + s] = np.array(HUNG[k][s])
    return b


def solve(sk, ch):
    """The body by its rig, carried as the frame's phase has him."""
    staging(0, ch)
    return rig(sk).solve(sk, ch, CARRY)


def clips(sk):
    import sys
    import father_dagon_clips
    return father_dagon_clips.clips(sk, sys.modules[__name__])
