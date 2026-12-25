"""
A Great One, one of the gods of earth ("The Other Gods", "The Dream-Quest of Unknown Kadath"): its skeleton and what the game reads of its
body. The sheet is docs/creature_models/great_ones.md, its table docs/CREATURE_REVIEWS.md §65 (decided 2026-12-22, Phase 16: "Crown and halo
the Great Ones, and reshape two blows"). The tales' god: "crowned and haloed beings", "the dancing forms of the gods that leap and howl in
the moonlight", with the face carved on Ngranek, "those long narrow eyes and long-lobed ears, and that thin nose and pointed chin", "stern
and terrible", that "looked down haughty and majestic upon the seeker".

Two of its bodies, its head, its crown, its halo and its mantle were generated with Tripo AI, each apart; great_ones_body.py,
great_ones_cloth.py, great_ones_hair.py and great_ones_regalia.py lay them, great_ones_shells.py joins them, great_ones_skin.py binds them
to the bones, great_ones_air.py hangs what hangs on them, great_ones_face.py moves the face, great_ones_paint.py lays the page. Two
carriages: the mild dancer, on the balls of its bare feet; and from half its life the god "grown stern" that is "falling into the sky", its
feet off the ground, all that is loose on it streaming up. A biped (biped.py); its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import sys
from types import SimpleNamespace

import numpy as np

import biped
import drape
import great_ones_air as air
import great_ones_charts as charts
import great_ones_cloth as cloth
import great_ones_feet as feet
import great_ones_hair as hair
import great_ones_hands as hands
import great_ones_mouth as mouth
import great_ones_regalia as regalia
import great_ones_shells as shells
import great_ones_skin as skin
import hypnos_fingers as fingers
import tripo
from great_ones_face import MORPHS, SHADES  # noqa: F401  (the shapes its face takes)
from hypnos_body import sharpened
from rig import Skeleton

ID = 'great_ones'
PLAN = 'jointed'
HEIGHT, RADIUS = 4.21875, 0.6  # data/bodies.ts
OVER = 0.57  # its crown and its halo stand above its capsule (its entity's `model.over`)
TRIS = (14000, 6800, 3000)
EXTRA_TRIS = 808  # the crown and the halo
PAGE = 1024
KIND = 'horror'
OWN_MATTER = True
LINED = True  # the skirt and the mantle are single sheets: their insides are drawn too
SKINS = ['base']

_mean = lambda a, b: tuple(tuple(float(v) for v in (hands.line(a)[k] + hands.line(b)[k]) / 2) for k in (0, 3))  # noqa: E731
J = {  # the kit's joints (the left side's and the middle's), metres: Tripo's rigs', both sides' mean, the head's and the jaw's by the head set on
    'hips': (0.0, 2.461, 0.033), 'spine': (0.0, 2.714, 0.048), 'chest': (0.0, 2.947, 0.031), 'neck': (0.0, 3.500, -0.040),
    'head': (0.0, 3.845, 0.022), 'crown': (0.0, 4.220, 0.020), 'jaw': (0.0, *skin.HINGE), 'chin': (0.0, 3.735, 0.235),
    'clav': (0.1245, 3.428, -0.068), 'shoulder': (0.3154, 3.3452, -0.0849), 'elbow': (0.4648, 2.7144, -0.1347), 'wrist': (0.7223, 2.0977, 0.0285),
    'knuckle': (0.8665, 1.8128, 0.0625), 'f1': _mean('in', 'mi'), 'f2': _mean('ri', 'pi'),
    'th': (hands.JOINTS['th'][0], hands.TIPS['th']), 'palm': (-0.9049, -0.4017, 0.1409),
    'thigh': (0.185, 2.382, 0.032), 'knee': (0.1505, 1.329, -0.0015), 'ankle': (0.0836, 0.2926, -0.2523), 'heel': -0.345,
    'ball': (0.117, 0.0752, 0.0152), 'toe': (0.125, 0.030, 0.146),
}


def _skirts():
    """The skirt's eight columns, by its own outline (its middle goes ahead as it rises to the belt)."""
    out = []
    for k, name in enumerate(drape.NAMES):
        t = np.radians(45.0 * k)
        ends = []
        for y in (skin.TOP, skin.HEM):
            across, along, middle = cloth.outline(y)
            ends.append(np.array([across * np.sin(t), y, along * np.cos(t) + middle]))
        out.append(('tail' + name, *ends))
    return out


TAILS = _skirts()
HAIR = [b for n in hair.LOCKS for b in skin.chain(n)]
MANTLE = [b for c in skin.COLUMNS for b in skin.chain('mantle' + c)]
SASH = [b for n in ('sashA', 'sashB') for b in skin.chain(n)]
DENSITY = {  # the page's texels go to the face, then the hands, the feet and the crown
    'head': 2.3, 'jaw': 2.2, 'neck': 1.1, 'lobeL': 1.5, 'lobeR': 1.5, 'crown': 1.1, 'halo': 0.6, **{b: 0.8 for b in HAIR},
    **{b: 1.35 for s in 'LR' for b in ('hand' + s, *fingers.bones(s, hands))}, **{b + s: 1.25 for b in ('foot', 'toe') for s in 'LR'},
    **{b + s: 0.85 for b in ('arm', 'fore', 'clav') for s in 'LR'}, **{b: 0.95 for b in ('spine', 'chest')}, 'hips': 0.7,
    **{b: 0.62 for b in drape.BONES}, **{b: 0.62 for b in MANTLE}, **{b: 0.8 for b in SASH}, **{b + s: 0.55 for b in ('thigh', 'shin') for s in 'LR'},
}


class Dancer(Skeleton):
    """Its skeleton; its skin the joined shells', bound one by one (great_ones_skin.py): the weights are asked for with the mesh's faces."""

    MESHED = True

    def dense(self):
        """The joined body's own weights (N, bones), for the capsules."""
        if getattr(self, '_w', None) is None:
            P, T, _ = shells.joined()
            self._w = skin.weights(self.names, P, T)
        return self._w

    def weights(self, points, clay=None, sigma=None, limit=4, faces=None):
        w = skin.weights(self.names, points, faces)
        order = np.argsort(-w, 1)[:, :limit]
        top = np.take_along_axis(w, order, 1)
        top[top < 0.02] = 0.0
        top /= top.sum(1, keepdims=True)
        return order.astype(np.uint8), top, w.argmax(1)

    def __reduce__(self):  # (the self-hit workers read a plain skeleton: hitpool.py)
        return (Skeleton, (), {k: v for k, v in self.__dict__.items() if k != '_w'})


def _own(sk):
    biped.long_skirts(sk, TAILS, skin.FOLD)
    fingers.add(sk, hands)
    air.bones(sk)


def skeleton():
    sk = biped.skeleton(J, extra=_own)
    sk.__class__ = Dancer
    return sk


def body():
    """The joined body, so moved that the builder's smoothing gives it back as it was drawn."""
    P, T, _ = shells.joined()
    return sharpened(P, T), T


def extras(sk, body_p, body_t):
    return regalia.extras(sk)


def charted(points, tris, part):
    return charts.charted(list(PARTS), points, tris, part)


_BARE = (*drape.BONES, *air.BONES, 'lobeL', 'lobeR', 'crown', 'halo', 'lightL', 'lightR', *(d + s for d in biped.DIGITS for s in 'LR'),
         *(b + s for b in ('th3', 'in3', 'mi3', 'ri3', 'pi3') for s in 'LR'))


def clay():
    """No clay: a capsule about what each bone holds of the joined body (build.py reads them as its parts' capsules); what hangs has none, nor
    does what it wears but for the crown's band, which the stars are called down by."""
    sk = skeleton()
    c = tripo.clay(sk, SimpleNamespace(P=shells.joined()[0]), skip=_BARE)
    c.cone('crown', tuple(regalia.SITS), tuple(regalia.SITS + [0.0, 0.10, 0.0]), 0.20, 0.20)
    return c


def mx(p):
    return (-p[0], p[1], p[2])


_PALM = tuple(float(v) for v in (np.array(J['wrist']) + np.array(J['knuckle'])) / 2 + np.array(J['palm']) * 0.045)
_BALL, _HEEL, _TOES = (0.117, 0.0, 0.015), (0.084, 0.222, -0.330), (0.125, 0.0, 0.135)
_FOOT = (0.110, 0.0, -0.030)
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyes': ('head', (0.0, 3.987, 0.275)),
    'eyeL': ('head', air.LIGHTS['L']), 'eyeR': ('head', air.LIGHTS['R']),
    'glowL': ('lightL', air.LIGHTS['L']), 'glowR': ('lightR', air.LIGHTS['R']),  # (the glance's light: as bright as these bones stand)
    'brow': ('head', (0.0, 4.066, 0.250)),
    'crown': ('crown', (0.0, 4.420, 0.0)),
    'mouth': ('head', (0.0, mouth.LINE, 0.262)),
    'muzzle': ('head', (0.0, 3.879, 0.311)),  # the face's foremost point, the nose (the name the game's halo and turn read)
    'hem': ('hips', (0.0, 0.60, 0.0)),  # the middle of the skirt's hem, where its vapours gather
    'palmL': ('handL', _PALM), 'palmR': ('handR', mx(_PALM)),
    'tipL': ('mi3L', hands.TIPS['mi']), 'tipR': ('mi3R', mx(hands.TIPS['mi'])),
    'neck': ('neck', (0.0, 3.560, -0.030)),
    'heelL': ('footL', _HEEL), 'heelR': ('footR', mx(_HEEL)),
    'ballL': ('footL', _BALL), 'ballR': ('footR', mx(_BALL)),
    'toesL': ('toeL', _TOES), 'toesR': ('toeR', mx(_TOES)),
    'footL': ('footL', _FOOT), 'footR': ('footR', mx(_FOOT)),
    **air.tips(),
}

PARTS = {
    'head': ['neck', 'head', 'jaw', 'lobeL', 'lobeR', 'lightL', 'lightR'],
    'crown': ['crown'], 'halo': ['halo'], 'hair': HAIR,
    'body': ['hips', 'spine', 'chest', 'clavL', 'clavR'],
    'mantle': MANTLE, 'sash': SASH, 'hem': list(drape.BONES),
    'armL': ['armL'], 'armR': ['armR'],
    'foreL': ['foreL'], 'foreR': ['foreR'],
    'handL': ['handL', *(d + 'L' for d in biped.DIGITS), *fingers.bones('L', hands)],
    'handR': ['handR', *(d + 'R' for d in biped.DIGITS), *fingers.bones('R', hands)],
    'thighL': ['thighL'], 'thighR': ['thighR'],
    'shinL': ['shinL'], 'shinR': ['shinR'],
    'footL': ['footL', 'toeL'], 'footR': ['footR', 'toeR'],
}
SEVER = {}
SEAMS = {  # where each part's skin is opened for the page
    'head': (0, 0, -1), 'body': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
    'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0), 'footL': (0, 0, -1), 'footR': (0, 0, -1),
}
STRETCH = charts.stretch(list(PARTS))
CLOTH = ('hem', 'mantle', 'sash')  # what a limb may press (selfhit.py)
LOOSE_PARTS = ('mantle', 'sash', 'hair', 'crown', 'halo')  # what streams about it, and may pass where it likes
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}
CHAINS = air.CHAINS
_CLOTH = [(y, *cloth.outline(y)[:2]) for y in (skin.TOP, 2.10, 1.60, 1.05, skin.HEM)]
DRAPE = {**drape.record(_CLOTH, 0.0, stiff=30.0, weight=0.8, sway=(1.5, 0.15), stretch=0.4),
         'hems': [[round(float(v), 5) for v in low] for _, _, low in TAILS]}
FOLLOW = [  # follow-through (motion.py): the neck a little behind the chest's turn, the head behind the neck, the halo behind the head
    (('chest', 'neck', 'head', 'halo'), 5, 0.5),
]
SCALES = ('lightL', 'lightR')  # the light of its eyes, nought but in the glance
STAGES = {'phase': (0, 1), 'arrive': (0, 0), 'death': (1, 1), 'greatones_dance': (0, 0), 'greatones_stars': (1, 1), 'greatones_glance': (1, 1)}
STAGE = [0]  # the phase whose carriage `base` and `solve` read (hypnos_ways.staged)
STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'greatones_stamp': ('footR', 'ballR'), 'greatones_reap': ('palmR', 'tipR'), 'greatones_descent': ('footL', 'ballL'),
}
LOOSES = {}  # nothing of its is thrown: its marks fall where its feet and its hands bid them, its light runs from its eyes
RUN = (2.0, 3.0)  # metres a second over which its walk becomes the prance (and its glide its flight): it has a long step
VIEW = (5.2, (0.0, 2.45, 0.0))

BORNE = 0.10  # how far the sky has it off the ground from half its life on
CARRIED = (  # how each phase carries it (degrees; the hips in metres)
    # the dancer: its weight on its right leg, the breast lifted and turned a little off the hips, the long neck drawn up, the head inclined
    {'hips': (-0.030, -0.055, 0.0), 'hips_rot': (0.0, -5.0, 2.4), 'spine': (-1.0, 2.0, -2.0), 'chest': (-3.0, 3.0, -2.6), 'neck': (6.0, 0.0, 1.0),
     'head': (11.0, 0.0, 2.4), 'jaw': (0.0, 0.0, 0.0), 'clavL': (0.0, 0.0, 2.0), 'clavR': (0.0, 0.0, -4.0)},
    # the god grown stern: hung by the breast from the sky, the hips and the legs trailing under it, the head bent down on whoever stands there
    {'hips': (0.0, BORNE, -0.03), 'hips_rot': (7.0, 8.0, -2.0), 'spine': (-4.0, -2.0, 2.0), 'chest': (-7.0, -6.0, 3.0), 'neck': (12.0, 0.0, -1.0),
     'head': (18.0, 0.0, -3.0), 'jaw': (0.0, 0.0, 0.0), 'clavL': (0.0, 0.0, 14.0), 'clavR': (0.0, 0.0, -5.0)},
)
FACED = (  # and the face it wears: the shapes' weights
    {'lids': 0.12, 'stern': 0.0, 'round': 0.0, 'mirth': 0.35, 'breath': 0.0},
    {'lids': 0.0, 'stern': 1.0, 'round': 0.0, 'mirth': 0.0, 'breath': 0.0},
)
HUNG = (  # each wrist from its shoulder
    {'L': (0.400, -1.150, 0.150), 'R': (-0.500, -0.930, 0.400)},  # the left hanging wide of the gown, the right borne up before it
    {'L': (0.700, 0.420, 0.060), 'R': (-0.740, -0.520, 0.560)},  # the left borne up by the sky, the right held out over whoever stands there
)
ELBOWS = ({'L': (0.75, 0.0, -0.65), 'R': (-0.95, 0.15, -0.35)}, {'L': (0.80, -0.55, -0.25), 'R': (-0.80, 0.45, -0.40)})
WRISTS = ({'L': (-8.0, 0.0, 6.0), 'R': (-16.0, 0.0, -26.0)}, {'L': (24.0, 0.0, 10.0), 'R': (-24.0, 0.0, -30.0)})
FINGERS = (((-32.0, -20.0, -13.0, -18.0), 4.0), ((-36.0, -26.0, -18.0, -26.0), 0.0))  # each phase's fingers, from the forefinger to the little one; its thumbs
FEET = (  # each foot (great_ones_feet.py): its ball's print, its turn, how far its heel is raised past what it always is
    {'L': ((0.175, 0.0, 0.215), 16.0, 9.0), 'R': ((-0.150, 0.0, -0.045), -14.0, 0.0)},
    {'L': ((0.120, 0.085, -0.030), 8.0, 34.0), 'R': ((-0.115, 0.230, -0.330), -8.0, 46.0)},  # off the ground, their toes hanging
)
HANGS = ({'rise': 0.0, 'wind': (0.0, 0.0, 0.0), 'wave': (0.0, 0.35), 'bell': (0.0, 0.0), 'lift': 0.0},  # great_ones_air.py's
         {'rise': 1.0, 'wind': (0.0, 0.0, 0.0), 'wave': (0.0, 1.0), 'bell': (6.0, 9.0), 'lift': 0.085})


class Carriage(dict):
    """Its carriage (the kit's `CARRY`) as the phase in hand has it (`STAGE`); between the two, its change of phase, a share of each."""

    def items(self):
        k = min(1.0, max(0.0, float(STAGE[0])))
        return {n: np.asarray(v, float) + (np.asarray(CARRIED[1][n], float) - np.asarray(v, float)) * k for n, v in CARRIED[0].items()}.items()


class Hang(dict):
    """Where each wrist hangs from its shoulder (the kit's `HANG`), as the phase in hand has it."""

    def __getitem__(self, s):
        return HUNG[int(round(STAGE[0]))][s]


CARRY, HANG = Carriage(CARRIED[0]), Hang(HUNG[0])
_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J, free=('crown', 'halo', 'lobeL', 'lobeR'))
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


def base(sk, mod=None, hang=True, stage=None):
    """The carried pose of a phase (`stage`, else the one being made: `STAGE`)."""
    from keykit import Channels
    k = int(STAGE[0]) if stage is None else int(stage)
    was, STAGE[0] = STAGE[0], k
    try:
        b = rig(sk).rest()
        for s in 'LR':
            curl, thumb = FINGERS[k]
            b['fingers' + s], b['curl' + s], b['thumb' + s], b['spread' + s] = np.array(curl), np.zeros(1), np.array([thumb]), np.array([2.0])
            b['elbow' + s], b['wrist' + s] = ELBOWS[k][s], WRISTS[k][s]
            place, yaw, tip = FEET[k][s]
            b['print' + s], b['yaw' + s], b['tip' + s], b['bow' + s] = np.array(place), np.array([yaw]), np.array([tip]), np.array([0.10, 0.0])
            b['scale_light' + s] = np.zeros(1)
        for name in ('crown', 'halo', 'lobeL', 'lobeR'):
            b[name] = np.zeros(3)
        for name, v in HANGS[k].items():
            b[name] = np.atleast_1d(np.asarray(v, float))
        for name, v in FACED[k].items():
            b['morph_' + name] = np.array([float(v)])
        b['stage'] = np.array([float(k)])  # (read on each frame as it is solved: `staging`)
        carried = Channels(b)
        for name, v in CARRY.items():
            carried.add(name, v)
        for s in 'LR':
            b['hand' + s] = rig(sk).shoulder(sk, carried, s) + HUNG[k][s]
            if hang:
                b['hang' + s] = np.array(HUNG[k][s])
    finally:
        STAGE[0] = was
    return b


def staging(f, ch):
    """A clip's first layer (hypnos_ways.staged): the phase its frame is in, for whatever reads its carriage after it."""
    STAGE[0] = float(ch.v('stage', (STAGE[0],))[0])


def posed(sk, ch):
    """The body by its rig and the fingers joint by joint: what a pose is made with (hypnos_ways.py)."""
    for name, v in CARRY.items():
        ch.add(name, v)
    feet.set_down(sk, sys.modules[__name__], ch)
    rot, pos, said = rig(sk).solve(sk, ch)
    fingers.solve(sk, ch, rot, J['palm'], hands)
    return rot, pos, said


def solve(sk, ch):
    """A frame as it is drawn: posed, then what hangs on it hung, and the crown lifted off its hair."""
    rot, pos, said = posed(sk, ch)
    air.skirted(sk, ch, rot, pos)
    air.hung(sk, ch, rot, pos)
    pos['crown'] = np.array([0.0, float(np.asarray(ch.v('lift', (0.0,))).ravel()[0]), 0.0])
    return rot, pos, said


def poses(sk):
    import great_ones_ways
    return great_ones_ways.extremes(sk)


def clips(sk):
    import great_ones_clips
    return great_ones_clips.clips(sk, sys.modules[__name__])
