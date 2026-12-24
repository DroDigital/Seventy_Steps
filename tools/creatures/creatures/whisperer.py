"""
The Whisperer in Akeley's Chair ("The Whisperer in Darkness", VII and VIII): its skeleton and what the game reads of its first body (the
man in the chair). The sheet is docs/creature_models/whisperer.md, its table docs/CREATURE_REVIEWS.md §29 (decided 2026-12-14, Phase 12).

"Akeley" sits "rigidly" in "the great easy-chair", "a muffled figure", "the dressing-gown", "the vivid yellow scarf or hood" about the
head so that only the face shows, the "lean hands" limp in the lap, the "huge, bandaged feet"; his face "a living New England man's",
"strained, rigid, and immobile", "an unwinking, glassy stare"; and the voice a "hacking whisper" from lips that never seem to move. The
body is Tripo AI's (whisperer_body.py); the skeleton ours: the chair (the root and its back, wings and arms, which never move), the trunk
(hips, belly, chest, neck), the head with the face its own bone (it falls into the seat at the end: decided 8), two arms to the hands
and three fingers each (the right's index points: the needle), the legs to the bandaged feet, the gown's skirt on four short chains,
the scarf's two ends, and the side table with its lens machine and its disc (whisperer_table.py). Its left is +x; it faces +z; metres.
It never walks; the chair is drawn at its post's yaw and only the head comes round to its prey, within its arc (decided 5).
"""

from __future__ import annotations

import numpy as np

import tripo
from rig import Skeleton, euler
from sdf import Clay

import whisperer_body as made_by
import whisperer_shed as shed
import whisperer_table as table

ID = 'whisperer'
PLAN = 'jointed'
KIND = 'horror'
HEIGHT, RADIUS = 1.4, 0.5  # its own body (data/entities/named.ts `body`, decided 1): the chair's back 1.37 m, half its breadth 0.49 m
TRIS = (14000, 6800, 3000)  # a horror's budget
EXTRA_TRIS = table.TRIS + shed.TRIS  # of every level's: the side table and its things, made by hand, and the loose copies of the face
# and the hands that fall at its change of phase (whisperer_shed.py)
PAGE = 1024
OWN_MATTER = True  # its page's own colour is what the game tones it from (2026-12-24)
SKINS = ['base']
VIEW = (2.6, (-0.2, 0.7, 0.0))
DENSITY = {'face': 1.6, 'head': 1.2, **{f'{b}{s}': 1.4 for b in ('hand', 'index', 'fingers', 'thumb') for s in 'LR'},
           'mask': 3.4, 'shedL': 4.4, 'shedR': 4.4}  # (the loose copies are kept shrunk: as many texels as what they copy)
ARC = 100.0  # degrees the head comes round each way from the chair's facing (decided 5); past it, it holds there
# what comes round to the investigator while the chair holds its post (render/models/modelTrack.ts): the head and neck always, each its
# share; the pointing arm through the needle; the lens machine through the scan
TRACK = (('neck', 0.35, ''), ('head', 0.65, ''), ('upperArmR', 1.0, 'whisperer_needle'), ('lens', 1.0, 'whisperer_scan'))

J = {  # its joints, read on the body as grown (the slices and views of whisperer_body), metres
    'hips': (0.0, 0.49, -0.14), 'belly': (0.0, 0.63, -0.15), 'chest': (0.0, 0.8, -0.13), 'neck': (0.0, 0.99, -0.09),
    'head': (0.0, 1.08, -0.05), 'crown': (0.0, 1.31, -0.03), 'faceA': (0.0, 1.17, 0.02), 'faceB': (0.0, 1.17, 0.12),
    'L': {'shoulder': (0.19, 0.93, -0.11), 'elbow': (0.215, 0.67, -0.03), 'wrist': (0.115, 0.635, 0.175), 'knuckle': (0.105, 0.62, 0.255),
          'index': ((0.08, 0.62, 0.255), (0.075, 0.565, 0.3)), 'fingers': ((0.12, 0.62, 0.26), (0.125, 0.56, 0.305)),
          'thumb': ((0.075, 0.625, 0.2), (0.06, 0.59, 0.25)),
          'hip': (0.1, 0.47, -0.06), 'knee': (0.11, 0.52, 0.26), 'ankle': (0.115, 0.12, 0.29), 'toe': (0.115, 0.03, 0.41)},
    'R': {'shoulder': (-0.19, 0.93, -0.11), 'elbow': (-0.22, 0.67, -0.03), 'wrist': (-0.145, 0.635, 0.165), 'knuckle': (-0.135, 0.62, 0.25),
          'index': ((-0.11, 0.62, 0.25), (-0.105, 0.565, 0.3)), 'fingers': ((-0.155, 0.62, 0.255), (-0.16, 0.56, 0.3)),
          'thumb': ((-0.1, 0.625, 0.19), (-0.09, 0.59, 0.24)),
          'hip': (-0.1, 0.47, -0.06), 'knee': (-0.12, 0.52, 0.26), 'ankle': (-0.12, 0.12, 0.29), 'toe': (-0.12, 0.03, 0.4)},
    'gown': [((x, 0.5, 0.31), (x, 0.28, 0.36), (x, 0.05, 0.38)) for x in (0.2, 0.07, -0.07, -0.2)],  # the skirt's four, from its left
    'scarf': {'L': ((0.05, 0.99, 0.07), (0.04, 0.92, 0.09), (0.03, 0.85, 0.1)), 'R': ((-0.04, 0.99, 0.07), (-0.03, 0.92, 0.09), (-0.02, 0.85, 0.1))},
    'chair': {'back': ((0.0, 0.55, -0.33), (0.0, 1.3, -0.33)), 'wingL': ((0.37, 0.72, -0.24), (0.37, 1.28, -0.24)),
              'wingR': ((-0.37, 0.72, -0.24), (-0.37, 1.28, -0.24)), 'armL': ((0.41, 0.62, -0.27), (0.41, 0.62, 0.13)),
              'armR': ((-0.41, 0.62, -0.27), (-0.41, 0.62, 0.13))},
}
SIDES = 'LR'
HAND = ('hand', 'index', 'fingers', 'thumb')
GOWN = [f'gown{k}{j}' for k in range(4) for j in (0, 1)]
SCARF = ['scarfL0', 'scarfL1', 'scarfR0', 'scarfR1']
CHAIR = ['root', 'chairBack', 'chairWingL', 'chairWingR', 'chairArmL', 'chairArmR']


class Whisperer(tripo.Fitted):
    """Its own skeleton, its skin the body's as weighted here (whisperer_body.weights)."""

    def dense(self):
        if getattr(self, '_w', None) is None:
            from scipy.spatial import cKDTree
            self._w = made_by.weights(self.names, self)
            self._near = cKDTree(made_by.made().P)
        return self._w

    @property
    def body(self):
        return made_by.made()


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    c = J['chair']
    sk.bone('chairBack', 'root', *c['back'])
    for s in SIDES:
        sk.bone(f'chairWing{s}', 'root', *c[f'wing{s}'])
        sk.bone(f'chairArm{s}', 'root', *c[f'arm{s}'])
    sk.bone('hips', 'root', J['hips'], J['belly'])
    sk.bone('belly', 'hips', J['belly'], J['chest'])
    sk.bone('chest', 'belly', J['chest'], J['neck'])
    sk.bone('neck', 'chest', J['neck'], J['head'])
    sk.bone('head', 'neck', J['head'], J['crown'])
    sk.bone('face', 'head', J['faceA'], J['faceB'])
    for s in SIDES:
        q = J[s]
        sk.bone(f'upperArm{s}', 'chest', q['shoulder'], q['elbow'])
        sk.bone(f'foreArm{s}', f'upperArm{s}', q['elbow'], q['wrist'])
        sk.bone(f'hand{s}', f'foreArm{s}', q['wrist'], q['knuckle'])
        for f in ('index', 'fingers', 'thumb'):
            sk.bone(f'{f}{s}', f'hand{s}', *q[f])
        for a, k, j in (('scarf', 0, 1), ('scarf', 1, 2)):
            pts = J['scarf'][s]
            sk.bone(f'scarf{s}{k}', 'chest' if k == 0 else f'scarf{s}0', pts[k], pts[j])
    for s in SIDES:
        q = J[s]
        sk.bone(f'thigh{s}', 'hips', q['hip'], q['knee'])
        sk.bone(f'shin{s}', f'thigh{s}', q['knee'], q['ankle'])
        sk.bone(f'foot{s}', f'shin{s}', q['ankle'], q['toe'])
    for k, (a, m, e) in enumerate(J['gown']):
        sk.bone(f'gown{k}0', 'hips', a, m)
        sk.bone(f'gown{k}1', f'gown{k}0', m, e)
    for bone, (src, at, _, _) in shed.SHED.items():  # the loose copies' bones, each at the point its copy is kept shrunk about
        sk.bone(bone, src[0], np.asarray(at, float), np.asarray(at, float) + [0.0, 0.05, 0.0])  # (it rides what it copies until it falls)
    sk.bone('table', 'root', table.AT, table.AT + [0.0, table.ON, 0.0])
    sk.bone('lens', 'table', table.LENS_AT, table.LENS_AT + [0.0, 0.3, 0.0])
    sk.bone('discTop', 'table', table.DISC_AT + [0.0, 0.08, 0.0], table.DISC_AT + [0.0, 0.11, 0.0])
    for bone, kin in KIN.items():
        sk.kin[bone] |= set(kin)
    sk.__class__ = Whisperer
    return sk


# what rests on what as it sits, one surface where Tripo made it so (the self-hit gate's neighbours: selfhit.py `kin`): the sleeves and
# the hands on the lap, the lap and the sleeves against the chair's arms, the back against the chair's, the shoulders against its wings,
# the skirt over the shins
KIN = {
    **{f'thigh{s}': [f'foreArm{s}', f'upperArm{s}', f'chairArm{s}'] for s in SIDES},
    **{f'chairArm{s}': [f'foreArm{s}', f'upperArm{s}'] for s in SIDES},
    **{f'chairWing{s}': [f'upperArm{s}'] for s in SIDES},
    'chairBack': ['chest'],
    **{f'gown{k}{j}': [f'thigh{s}', f'shin{s}'] for k, s in ((0, 'L'), (1, 'L'), (2, 'R'), (3, 'R')) for j in (0, 1)},
}


def body():
    return made_by.made().welded()


CAPS = {  # what is struck (decided 2: the chair as the body; the table and its things not at all): bone -> (a, b, radius)
    'root': ((-0.26, 0.36, -0.06), (0.26, 0.36, -0.06), 0.14),  # the seat
    'chairBack': ((0.0, 0.6, -0.33), (0.0, 1.22, -0.33), 0.1), 'chairWingL': ((0.37, 0.8, -0.24), (0.37, 1.2, -0.24), 0.08),
    'chairWingR': ((-0.37, 0.8, -0.24), (-0.37, 1.2, -0.24), 0.08), 'chairArmL': ((0.41, 0.6, -0.22), (0.41, 0.6, 0.1), 0.085),
    'chairArmR': ((-0.41, 0.6, -0.22), (-0.41, 0.6, 0.1), 0.085),
    'hips': ((-0.13, 0.52, -0.08), (0.13, 0.52, -0.08), 0.12), 'belly': ((0.0, 0.62, -0.12), (0.0, 0.74, -0.1), 0.15),
    'chest': ((0.0, 0.76, -0.1), (0.0, 0.93, -0.1), 0.16), 'neck': ((0.0, 0.97, -0.07), (0.0, 1.04, -0.05), 0.08),
    'head': ((0.0, 1.13, -0.02), (0.0, 1.23, -0.02), 0.12),
}
for _s in SIDES:
    _q = J[_s]
    CAPS.update({
        f'upperArm{_s}': (_q['shoulder'], _q['elbow'], 0.07), f'foreArm{_s}': (_q['elbow'], _q['wrist'], 0.06),
        f'hand{_s}': (_q['wrist'], _q['knuckle'], 0.04), f'index{_s}': (*_q['index'], 0.014), f'fingers{_s}': (*_q['fingers'], 0.02),
        f'thumb{_s}': (*_q['thumb'], 0.014), f'thigh{_s}': (_q['hip'], _q['knee'], 0.09), f'shin{_s}': (_q['knee'], _q['ankle'], 0.065),
        f'foot{_s}': (_q['ankle'], _q['toe'], 0.06),
        f'scarf{_s}0': (*J['scarf'][_s][:2], 0.03), f'scarf{_s}1': (*J['scarf'][_s][1:], 0.03),
    })
for _k, (_a, _m, _e) in enumerate(J['gown']):
    CAPS[f'gown{_k}0'] = (_a, _m, 0.05)
    CAPS[f'gown{_k}1'] = (_m, _e, 0.05)


def clay():
    """No clay to grow: each bone's capsule laid by hand on the body as made (CAPS), which build.py reads as its parts' capsules."""
    c = Clay()
    for bone, (a, b, r) in CAPS.items():
        c.cone(bone, np.asarray(a, float), np.asarray(b, float), r, r)
    return c


def extras(sk, body_p, body_t):
    sk.dense()
    return table.pieces() + shed.pieces(sk, made_by.made())


def spare(sk, points, owner):
    """More of the budget where the eye goes (the face, the hands, the scarf's folds at the face); less on the chair's back and its
    underside, seldom seen."""
    names = np.array(sk.names)[owner]
    return (0.25 * np.isin(names, ['face']) + 0.12 * np.isin(names, ['head'] + [f'{b}{s}' for b in HAND for s in SIDES])
            - 0.08 * np.isin(names, ['chairBack', 'chairWingL', 'chairWingR']) - 0.05 * np.isin(names, ['root']))


ANCHORS = {
    'mouth': ('head', (0.0, 1.135, 0.11)),  # the still lips under the moustache (the buzz, the summon)
    'eyeL': ('face', (0.033, 1.19, 0.1)), 'eyeR': ('face', (-0.033, 1.19, 0.1)),
    'crownTop': ('head', (0.0, 1.3, -0.02)),
    'fingerR': ('indexR', J['R']['index'][1]),  # the pointing fingertip (the needle)
    'seat': ('hips', (0.0, 0.44, 0.06)),  # the seat under the gown, where it sits (the odour: "strongest where he sat")
    'lens': ('lens', tuple(table.LENS)),  # between the lens machine's two lenses (the scan)
    'speech': ('table', tuple(table.SPEECH)),  # the speech machine's sounding-board (the cylinders' words)
}
STRIKES = {}  # (nothing it does is struck by a body: a gaze, a pulse, a sweep, three words, a haze, a call)
LOOSES = {'whisperer_needle': 'fingerR', 'whisperer_cylinders': 'speech'}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'chair': CHAIR,
    'body': ['hips', 'belly', 'chest', 'neck', 'upperArmL', 'foreArmL', 'upperArmR', 'foreArmR', 'thighL', 'shinL', 'thighR', 'shinR', *GOWN, *SCARF],
    'head': ['head'], 'face': ['face'],
    'handL': [f'{b}L' for b in HAND], 'handR': [f'{b}R' for b in HAND],
    'feet': ['footL', 'footR'],
    'table': ['table', 'lens', 'discTop'],
    'shed': list(shed.SHED),
}
SEVER = {}  # (a killing cut takes nothing: its death is its own, decided 8)
KEEPS = list(PARTS)  # (all of it stays at its fall: data/entities/named.ts `model.keeps`)
LOOSE_PARTS = ('shed',)  # the loose copies are kept inside the head and the thighs until they fall: never seen there (whisperer_shed.py)
CLOTH = ('body',)  # the gown: what presses it may go as deep as cloth gives (selfhit.py)

CHAINS = [  # what never rests: the scarf's two ends, and the gown's skirt, which settles and sags
    *[{'bones': [f'scarf{s}0', f'scarf{s}1'], 'stiff': 80.0 + 6.0 * k, 'damp': 6.0, 'weight': 0.12, 'sway': [2.5, 0.35 + 0.05 * k]} for k, s in enumerate(SIDES)],
    *[{'bones': [f'gown{k}0', f'gown{k}1'], 'stiff': 150.0 + 10.0 * k, 'damp': 9.0, 'weight': 0.3, 'sway': [0.8, 0.25]} for k in range(4)],
]


def _share(bones, w, of):
    return (w * np.isin(bones, list(of))).sum(1)


BREAST = ['chest', 'neck', 'scarfL0', 'scarfR0', 'belly']


def _quiver(p, n, bones, w):
    """The vibration's shiver at the throat and the breast (decided 7: as loud as the voice when it speaks): a fine ripple along the
    surface's normal, most at the scarf's knot and the gown's breast, nothing below the belly or on the head."""
    k = _share(bones, w, BREAST) * np.clip((p[:, 1] - 0.6) / 0.25, 0.0, 1.0) * (p[:, 2] > -0.12)
    wave = np.sin(61.0 * p[:, 1] + 23.0 * p[:, 0]) * np.sin(47.0 * p[:, 0] - 31.0 * p[:, 1] + 1.3)
    return n * (0.006 * wave * k)[:, None]


SEAT_Y = 0.47  # where the gown comes down to, emptied


def _empty(p, n, bones, w):
    """The gown sagging as nothing fills it (decided 8: its death): the breast and shoulders down into the seat and back, the sleeves
    with them, the lap flattened, the skirt fallen in from the knees it hung over. The hood, the face and the hands go by their bones."""
    return _sag(p, _share(bones, w, ['hips', 'belly', 'chest', 'neck'] + [f'{b}{s}' for b in ('upperArm', 'foreArm', 'thigh', 'shin') for s in SIDES] + GOWN))


def _slack(p, n, bones, w):
    """The scarf gone down with the gown under it (its change of phase, 2026-12-20): the same sag as `empty`, of what rides the scarf's
    bones, so it lies on the emptied gown as it lay on the full one, and neither hangs in the air nor swings through the chair's arms."""
    return _sag(p, _share(bones, w, SCARF))


def _sag(p, man):
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    out = np.zeros_like(p)
    up = np.clip((y - SEAT_Y) / 0.5, 0.0, 1.0)
    out[:, 1] = -(y - SEAT_Y) * 0.8 * np.clip((y - SEAT_Y) / 0.08, 0.0, 1.0)  # (all above the seat brought down to it, the folds
    out[:, 2] = -(z + 0.12) * 0.35 * up  # kept a little: four fifths of the way)
    out[:, 0] = -x * 0.2 * up
    skirt = np.clip((z - 0.18) / 0.15, 0.0, 1.0) * (y < SEAT_Y + 0.06)  # the skirt fallen in from the knees
    out[:, 2] -= (z - 0.18) * 0.45 * skirt
    out[:, 1] -= 0.05 * skirt * np.clip((y - 0.1) / 0.3, 0.0, 1.0)
    return out * man[:, None]


def _ramp(lo, hi, v):
    t = np.clip((v - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


TRUNK = ['hips', 'belly', 'chest', 'neck', 'scarfL0', 'scarfR0', 'scarfL1', 'scarfR1', 'upperArmL', 'upperArmR']
LUMPED = ['hips', 'belly', 'chest', 'neck', 'scarfL0', 'scarfR0', 'scarfL1', 'scarfR1', 'thighL', 'thighR']  # what the knots under the gown push out


def _lumps(at):
    """A morph of knots pushed out under the gown's front from within (the change of phase: what is in it gathers itself), each
    (x, y, radius, depth) on the breast, the belly and the lap. Everything on the trunk's front goes out one way together (forward
    at the breast, up at the lap), the scarf with the gown under it, so nothing of it passes through anything else of it; the knots
    are kept to its middle, clear of the sleeves and the hands, which do not move (2026-12-20)."""
    def fn(p, n, bones, w):
        k = _share(bones, w, LUMPED) * _ramp(-0.16, -0.06, p[:, 2])
        out = np.zeros(len(p))
        for x, y, r, d in at:
            out += d * np.exp(-((p[:, 0] - x) ** 2 + (p[:, 1] - y) ** 2) / (2 * r * r))
        lap = 1.0 - _ramp(0.62, 0.72, p[:, 1])
        way = np.stack([np.zeros(len(p)), lap, 1.0 - 0.6 * lap], 1)
        way /= np.linalg.norm(way, axis=1)[:, None]
        return way * (out * k)[:, None]
    return fn


def _torn(p, n, bones, w):
    """The gown split from the throat to the belly, and the hood from its brow back over the crown (the change of phase): what lies
    beside the split is drawn wide to either side and curls out, raggedly; the strip along the split itself is drawn back into the
    body (where what comes through hides it, and after it is a dark fold), so no web of cloth is left across the opening."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    a, s = np.abs(x), np.sign(x)
    rag = 0.78 + 0.22 * np.sin(41.0 * y + 3.0 * np.sin(17.0 * y))
    out = np.zeros_like(p)
    gown = _share(bones, w, TRUNK) * _ramp(-0.12, -0.04, z) * _ramp(0.6, 0.7, y) * (1.0 - _ramp(1.0, 1.06, y))  # (down to the belly: the lap is left under the hands, 2026-12-20)
    wide = _ramp(0.0, 0.03, a) * (1.0 - _ramp(0.1, 0.36, a)) * rag
    out[:, 0] += s * 0.13 * wide * gown
    out[:, 2] += (0.035 * wide - 0.17 * (1.0 - _ramp(0.0, 0.035, a))) * gown
    hood = _share(bones, w, ['head']) * _ramp(-0.1, 0.0, z)
    open_ = _ramp(0.0, 0.025, a) * (1.0 - _ramp(0.07, 0.2, a)) * rag
    out[:, 0] += s * 0.12 * open_ * hood
    out[:, 1] -= 0.07 * open_ * hood
    out[:, 2] -= (0.05 * open_ + 0.1 * (1.0 - _ramp(0.0, 0.03, a))) * hood
    return out


MORPHS = {
    'quiver': _quiver, 'empty': _empty,
    'strain': _lumps([(0.06, 0.88, 0.07, 0.05), (-0.05, 0.76, 0.07, 0.055), (0.0, 0.7, 0.05, 0.04), (-0.07, 0.95, 0.06, 0.04)]),
    'heave': _lumps([(-0.06, 0.9, 0.08, 0.06), (0.06, 0.74, 0.07, 0.05), (-0.01, 0.82, 0.09, 0.035), (-0.05, 0.69, 0.05, 0.04)]),
    'torn': _torn, 'slack': _slack,
}
# torn open, it is no longer what is fought (the simulation's body is the second by then: systems/bossFight.ts): nothing of it is
# struck (the hurt bake draws these parts' capsules into the chair). The self-hit pass leaves out only the points the tear itself
# moves; the rest of the torn gown is held to the gate as any clip is
HIDES = {'torn': (('body', 'head', 'face', 'handL', 'handR', 'feet'), 'chair')}
SCALES = ['face', *shed.HANDS['L'], *shed.HANDS['R'], *shed.SHED, 'head']  # what is shed: the body's own drawn to nothing, its copy swollen to its size; and the split hood, crumpled as the thing comes up through it
STAGES = {'phase': (0, 1)}  # its change of phase ends as the husk left in the chair (`stagger@1`, whisperer_fall.husk), not as it sat


HAND_R_UP = (0.0, 0.012, 0.006)  # (2026-12-20, rework 3) the right hand's rest lifted: the mesh made again with the loose copies laid its thumb deeper in the lap, and every jolt pressed it past what cloth gives


def base(sk, mod=None, **_):
    """The carried pose: as made, bolt upright and rigid, the hands limp on the knees (every bone at rest)."""
    return dict({n: np.zeros(3) for n in sk.names if n not in CHAIR and n not in ('table',)}, handR_at=np.array(HAND_R_UP))


MOVED = ('head', 'face', 'handL', 'handR', 'footL', 'footR', 'hips', 'chest', 'scarfL0', 'scarfR0', *shed.HANDS['L'], *shed.HANDS['R'], *shed.SHED)


def solve(sk, ch):
    """Each bone's turn from its channel (degrees, rig.euler), and a few moved whole (`<bone>_at`, metres in its parent's frame: the
    head, the face and the hands dropped into the seat at the fall, the bandages slid off the feet)."""
    rot, pos = {}, {}
    for name in sk.names:
        if name in ch:
            rot[name] = euler(*ch.v(name))
        if name + '_at' in ch:
            pos[name] = np.asarray(ch.v(name + '_at'), float)
    return rot, pos, []


def clips(sk):
    import sys
    import whisperer_clips
    return whisperer_clips.clips(sk, sys.modules[__name__])
