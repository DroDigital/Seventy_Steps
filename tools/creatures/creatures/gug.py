"""
The gug (The Dream-Quest of Unknown Kadath: "It was a paw, fully two feet and a half across, and equipped with formidable talons. After it
came another paw, and after that a great black-furred arm to which both of the paws were attached by short forearms. Then two pink eyes
shone, and the head of the awakened gug sentry, large as a barrel, wobbled into view ... But the head was chiefly terrible because of the
mouth. That mouth had great yellow fangs and ran from the top to the bottom of the head, opening vertically instead of horizontally"):
what the game reads of its body. Sheet: docs/creature_models/gug.md (Phase 16b).

Three pieces Tripo AI made (the sheet names the takes) are joined here into one: a great ape's trunk, legs and arms with its head and its
forearms cut away, one clawed forearm laid four times, two on each great arm (gug_body.py, gug_paw.py, gug_field.py), and the split head.
Its skeleton and skin are gug_skin.py's, the solving of its forked arms gug_solve.py's. The tale: "gugs have no voice, but talk by
means of facial expression"; so the head, the halves of the mouth, the eyes and the brows never rest. Its left is +x, it faces
+z; metres.
"""

from __future__ import annotations

import numpy as np

import tripo
from keykit import Channels

import gug_body as gb
import gug_face
import gug_paw
import gug_skin as skin
import gug_solve
import gug_stone

ID = 'gug'
PLAN = 'jointed'
HEIGHT, RADIUS = 5.7, 1.2  # data/bodies.ts (the sheet's H / R)
TRIS = (5000, 2500, 1150)  # a jointed standard enemy's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 256
OWN_MATTER = True  # its page's own colour measured into the meta (build.py): the black-brown fur
SKINS = ['base']
VIEW = (7.4, (0.0, 2.7, 0.4))
J, PAWS, DIGITS, mx = skin.J, skin.PAWS, skin.DIGITS, skin.mx
DENSITY = {'head': 1.5, 'jawL': 2.0, 'jawR': 2.0, 'browL': 2.3, 'browR': 2.3, 'eyeL': 3.0, 'eyeR': 3.0, 'stone': 0.6,
           **{b + p: 1.35 for p in PAWS for b in ('hand', *DIGITS)}}

skeleton, body, SHAPED = skin.skeleton, skin.body, skin.SHAPED


def clay():
    """A capsule about what each bone holds of the body (build.py reads them as its parts' capsules); the eyes' and the stone's their own."""
    sk = skeleton()
    c = tripo.clay(sk, SHAPED, skip=('stone', 'eyeL', 'eyeR'))
    for s, m in (('L', 1), ('R', -1)):
        at = gb.HEAD_AT + np.array(gug_face.EYE['at']) * [m, 1, 1]
        c.cone('eye' + s, tuple(at - (0.0, 0.01, 0.0)), tuple(at + (0.0, 0.01, 0.0)), gug_face.EYE['round'], gug_face.EYE['round'])
    ends = [gug_stone.AT + k * 0.5 * (gug_stone.LONG - 0.6) * gb.AXIS for k in (-1, 1)]
    c.cone('stone', tuple(ends[0]), tuple(ends[1]), 0.34, 0.34)
    return c


def extras(sk, body_p, body_t):
    """What stays sharp whatever the body's triangles come to: the talons on the fingers' last bones, the fangs on the halves of the mouth,
    the eyes, and the stone."""
    out = []
    for paw in PAWS:
        for finger, p, t in gug_paw.talons():
            q = np.array([skin.stand(paw, v) for v in p])
            bone = {'thumb': 'thumb', 'index': 'indexTip', 'middle': 'middleTip', 'ring': 'outerTip', 'little': 'outer'}[finger]
            out.append({'points': q, 'tris': gug_face.outward(q, t), 'bones': [bone + paw] * len(q)})
    for s, p, t in gug_face.fangs():
        out.append({'points': p + gb.HEAD_AT, 'tris': t, 'bones': ['jawL' if s > 0 else 'jawR'] * len(p)})
    for s, name in ((1, 'eyeL'), (-1, 'eyeR')):
        p, t = gug_face.eye(s)
        out.append({'points': p + gb.HEAD_AT, 'tris': t, 'bones': [name] * len(p)})
    p, t = gug_stone.rest()
    out.append({'points': p, 'tris': t, 'bones': ['stone'] * len(p)})
    return out


EXTRA_TRIS = 4 * 5 * 9 + 4 * 9 + 14 * 3 + 2 * 40 + gug_stone.TRIS


def _held(bones, w, names):
    return (w * np.isin(bones, names)).sum(1)


def _stow(p, n, bones, w):
    """The stone put away: drawn to a speck at its own foot (inside the trunk, or under the ground the paws have hold of)."""
    return gug_stone.stow(p, _held(bones, w, ['stone']) > 0.5)


MORPHS = {'stone': _stow}
HIDES = {'stone': (('stone',), 'body')}  # struck nowhere put away
STOWED = {'morph_stone': np.array([1.0])}
SCALES = ['eyeL', 'eyeR', 'belly']


def _paw_anchor(own):
    return {p: tuple(np.round(skin.stand(p, own), 4)) for p in PAWS}


_TIPS = {name: p[-1] for name, p, _ in gug_paw.talons()}
_PALM = _paw_anchor((0.03, 0.70, 0.12))
_CLAW = _paw_anchor(_TIPS['middle'])
_CLAW_I = _paw_anchor(_TIPS['index'])
_CLAW_O = _paw_anchor(_TIPS['ring'])
_FIST = _paw_anchor(tuple(np.asarray(gug_paw.line('middle')[1]) + (0.0, -0.01, -0.065)))
_KNUCK = _paw_anchor((0.05, 0.60, -0.10))
_H = gb.HEAD_AT


def _between(a, b):
    return tuple(np.round(0.5 * (np.asarray(a) + np.asarray(b)), 4))


ANCHORS = {  # a named point on a bone, in the rest pose
    'crown': ('head', (0.0, 5.58, 0.10)), 'mouth': ('head', (0.0, _H[1] + 0.58, _H[2] + 0.30)), 'chin': ('jawL', (0.05, _H[1] + 0.03, _H[2] + 0.16)),
    'lipL': ('jawL', (0.10, _H[1] + 0.60, _H[2] + 0.31)), 'lipR': ('jawR', (-0.10, _H[1] + 0.60, _H[2] + 0.31)),
    'fangL': ('jawL', tuple(np.round(_H + gug_face.fangs()[0][1][-1], 4))), 'fangR': ('jawR', tuple(np.round(_H + gug_face.fangs()[1][1][-1], 4))),
    'eyeL': ('eyeL', tuple(np.round(_H + gug_face.eye(1)[0][0], 4))), 'eyeR': ('eyeR', tuple(np.round(_H + gug_face.eye(-1)[0][0], 4))),
    'chest': ('chest', (0.0, 3.5, 0.75)), 'belly': ('belly', (0.0, 2.55, 0.92)), 'nape': ('chest', (0.0, 4.6, -0.75)),
    'shoulderL': ('armL', tuple(gb.SHOULDER)), 'shoulderR': ('armR', mx(gb.SHOULDER)),
    'palmL': ('forkL', _between(_PALM['LA'], _PALM['LB'])), 'palmR': ('forkR', _between(_PALM['RA'], _PALM['RB'])),  # between the pair
    **{'palm' + p: ('hand' + p, _PALM[p]) for p in PAWS}, **{'claw' + p: ('middleTip' + p, _CLAW[p]) for p in PAWS},
    **{'clawI' + p: ('indexTip' + p, _CLAW_I[p]) for p in PAWS}, **{'clawO' + p: ('outerTip' + p, _CLAW_O[p]) for p in PAWS},
    **{'fist' + p: ('middle' + p, _FIST[p]) for p in PAWS}, **{'hand' + p: ('middle' + p, _FIST[p]) for p in PAWS},  # (`hand`: a footfall's name)
    **{'knuckle' + p: ('hand' + p, _KNUCK[p]) for p in PAWS},
    'footL': ('footL', (0.86, 0.004, 0.02)), 'footR': ('footR', (-0.86, 0.004, 0.02)),  # the soles (modelSteps.ts)
    'toeL': ('toesL', (0.93, 0.01, 0.52)), 'toeR': ('toesR', (-0.93, 0.01, 0.52)),
    'hipL': ('thighL', J['leg'][0]), 'hipR': ('thighR', mx(J['leg'][0])),
    'stoneTop': ('stone', tuple(np.round(gug_stone.AT - 0.5 * gug_stone.LONG * gb.AXIS, 4))),
    'stoneFoot': ('stone', tuple(np.round(gug_stone.AT + 0.5 * gug_stone.LONG * gb.AXIS, 4))), 'stone': ('stone', tuple(gug_stone.AT)),
}

STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'gug_talons': ('palmRA', 'palmRB', 'clawRA', 'clawRB', 'palmR'),
    'gug_fists': ('knuckleLA', 'knuckleLB', 'fistLA', 'fistLB', 'palmL'),
    'gug_seize': ('palmRA', 'palmRB', 'clawRA', 'clawRB', 'palmR'),
    'gug_jaws': ('mouth', 'lipL', 'lipR', 'fangL', 'fangR', 'crown', 'chin'),
}
LOOSES = {'gug_stone': 'palmL'}  # the stone leaves the left pair, on the frame the simulation looses it
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'body': ['root', 'hips', 'spine', 'belly', 'chest', 'neck'],
    'head': ['head', 'browL', 'browR', 'eyeL', 'eyeR'], 'jawL': ['jawL'], 'jawR': ['jawR'],
    'armL': ['scapL', 'armL', 'armlowL'], 'armR': ['scapR', 'armR', 'armlowR'],
    'foreL': ['forkL', 'foreLA', 'foreLB'], 'foreR': ['forkR', 'foreRA', 'foreRB'],
    'pawL': [b + p for p in ('LA', 'LB') for b in ('hand', *DIGITS)], 'pawR': [b + p for p in ('RA', 'RB') for b in ('hand', *DIGITS)],
    'legL': ['thighL', 'shinL', 'footL', 'toesL'], 'legR': ['thighR', 'shinR', 'footR', 'toesR'],
    'stone': ['stone'],
}
SEVER = {'head': 'kill', 'foreL': 'kill', 'foreR': 'kill'}  # the sheet: cap the neck and the forearms' stumps
CHAINS = []
FOLLOW = []
TURN_STEPS = tuple(b + s for s in 'LR' for b in ('thigh', 'shin', 'foot', 'toes'))
RUN = (1.7, 2.7)  # m/s over which its walk becomes its lope
CADENCE = 1.25  # the most gait cycles a second: a body of this weight does not step quicker round
SETTLE = {**{b: 0.45 for b in ('hips', 'spine', 'chest', 'belly')}, 'neck': 0.55, 'head': 0.65,  # setting off it goes down onto its paws, stopping it gets up off them: seconds a bone
          **{b + s: 0.45 for s in 'LR' for b in ('scap', 'arm', 'armlow', 'fork', 'thigh', 'shin', 'foot', 'toes')}, **{b + p: 0.45 for p in PAWS for b in ('fore', 'hand')},
          **{b + p: 0.35 for p in PAWS for b in DIGITS}}

solve = gug_solve.solve
FOOT = {'L': np.array(J['leg'][2]), 'R': np.array(mx(J['leg'][2]))}  # each ankle as made


HANG = np.array([0.70, -2.06, 0.10])  # where a pair hangs below its shoulder: held off by the breadth of its own haunches
SPREAD = 6.0  # how much wider than made the V of a pair hangs, degrees
_BASE = []


def base(sk, mod=None, hang=True):
    """The carried pose: bowed, the head thrust forward and up at you, the knees a little bent, the four paws hanging low before it."""
    if _BASE:
        return {k: v.copy() for k, v in _BASE[0].items()}
    b = {
        'hips': np.array([0.0, -0.10, -0.05]), 'hips_rot': np.array([13.0, 0.0, 0.0]), 'spine': np.array([9.0, 0.0, 0.0]), 'chest': np.array([9.0, 0.0, 0.0]),
        'face': np.array([4.0, 0.0, 0.0]), 'curlL': np.array([22.0]), 'curlR': np.array([22.0]), 'thumbL': np.array([8.0]), 'thumbR': np.array([8.0]),
        'jawL': np.array([0.0, -7.5, 0.0]), 'jawR': np.array([0.0, 7.5, 0.0]),
    }
    for S, s in (('L', 1.0), ('R', -1.0)):
        b['foot' + S] = FOOT[S].copy()
        b['knee' + S] = np.array([0.35 * s, 0.1, 1.0])
        b['hung' + S] = np.array([1.0])
        b['hang' + S] = HANG * [s, 1.0, 1.0]
        b['splay' + S] = np.array([SPREAD])
        b['stand' + S] = np.array([1.2 * s, 1.6, 0.0])
        b['fing' + S], b['down' + S] = gug_solve.KNUCKLED
        b['elbow' + S] = np.array([0.75 * s, 0.05, -0.65])
        b['palm' + S] = np.array([-0.55 * s, -0.10, -0.80])
        b['wrist' + S] = np.array([10.0, 0.0])
    b.update({k: v.copy() for k, v in STOWED.items()})
    for S, at in gug_solve.shoulders(sk, Channels(b)).items():
        b['hand' + S] = at + b['hang' + S]
    _BASE.append(b)
    return {k: v.copy() for k, v in b.items()}


def clips(sk):
    import sys
    import gug_clips
    return gug_clips.clips(sk, sys.modules[__name__])
