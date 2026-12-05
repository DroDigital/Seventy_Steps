"""
The Hound ("The Hound"; docs/creature_models/the_hound.md, docs/CREATURE_REVIEWS.md §2): "that dead, fleshless monstrosity", with
"phosphorescent sockets and sharp ensanguined fangs", "claws and teeth sharpened on centuries of corpses", the "web-wings" of its
churchyard. The painted frames are the authority (canonLooks false): a skeletal, bone-grey winged dog, the ribs bare, bat wings raised
from the shoulders, green lit eyes, a long thin tail, tall pointed ears; about 0.95 m at the back, the muzzle carried at 1.05 m, ear
tips at 1.45, 1.6 m from nose to rump, 0.56 m of leg under the chest, the wings 1.8 m across and 1.6 m high at their tips. The jade
amulet hangs at its throat on the painted dark band (decided 2026-12-02). A dog's legs: the forelimb a scapula, an upper arm, a forearm
and a paw on its toes; the hind a thigh, a shank, a cannon bone up to the hock and a paw. Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import jointed
from rig import Skeleton
from sdf import Clay

ID = 'the_hound'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.32, 0.72  # data/bodies.ts: its capsule (head, wings, nose and tail stand outside it, as the painting's do)
OVER = 0.3  # the raised wings' tips above it, as its frames hold them (its entity's `model.over`)
STEP = 0.01  # the clay's grid: its ears and claws are thin
TRIS = (14000, 6800, 3000)  # a horror's budget, its headroom used (docs/CREATURE_MODELS.md, Triangles: about 14,000, 2026-12-05)
EXTRA_TRIS = 400  # the wings' membranes, bones and thumb-claws, made by hand (extras, the_hound_wings.py)
PAGE = 1024  # a horror's page (docs/CREATURE_MODELS.md, Textures: 1024 px from 2026-12-05)
SKINS = ['base']
VIEW = (2.6, (0.0, 0.85, 0.0))
DENSITY = {'head': 1.7, 'jaw': 1.5, 'earL': 1.2, 'earR': 1.2, 'amulet': 1.6}

# joints, its left side (+x)
HIPS, SPINE, CHEST, NECK = (0.0, 0.9, -0.48), (0.0, 0.95, -0.12), (0.0, 0.95, 0.2), (0.0, 0.98, 0.46)
HEAD, SNOUT = (0.0, 1.16, 0.66), (0.0, 1.05, 1.0)
JAW, CHIN = (0.0, 1.1, 0.7), (0.0, 0.99, 0.95)
EAR, EAR_TIP = (0.055, 1.24, 0.65), (0.09, 1.45, 0.6)
SCAP, SHOULDER, ELBOW, WRIST, FTOE = (0.09, 1.0, 0.32), (0.13, 0.76, 0.42), (0.13, 0.5, 0.32), (0.12, 0.1, 0.4), (0.12, 0.0, 0.52)
THIGH, KNEE, HOCK, FETLOCK, HTOE = (0.12, 0.84, -0.5), (0.13, 0.55, -0.34), (0.12, 0.3, -0.6), (0.12, 0.06, -0.54), (0.12, 0.0, -0.44)
TAIL = [(0.0, 0.9, -0.64), (0.0, 0.87, -0.74), (0.0, 0.82, -0.83), (0.0, 0.77, -0.92), (0.0, 0.72, -1.0), (0.0, 0.68, -1.08), (0.0, 0.66, -1.16)]
AMULET = ((0.0, 0.915, 0.565), (0.0, 0.855, 0.58))  # its bail at the band and the stone's foot
# the wings: a bat's arm raised from the shoulder, its wrist, three fingers spreading the web back to the flank
WROOT, WELB, WWRIST = (0.09, 1.0, 0.27), (0.3, 1.3, 0.18), (0.47, 1.52, 0.06)
TIPS = [(0.9, 1.62, -0.08), (0.8, 1.28, -0.36), (0.5, 1.08, -0.46)]
FLANK = (0.1, 0.99, -0.3)  # where the web's trailing edge meets the back


def mx(p):
    return (-p[0], p[1], p[2])


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    sk.bone('hips', 'root', HIPS, SPINE)
    sk.bone('spine', 'hips', SPINE, CHEST)
    sk.bone('chest', 'spine', CHEST, NECK)
    sk.bone('neck', 'chest', NECK, HEAD)
    sk.bone('head', 'neck', HEAD, SNOUT)
    sk.bone('jaw', 'head', JAW, CHIN)
    sk.bone('amulet', 'neck', *AMULET, kin=('jaw', 'chest'))
    for side, f in (('L', lambda p: p), ('R', mx)):
        sk.bone('ear' + side, 'head', f(EAR), f(EAR_TIP))
        sk.bone('scap' + side, 'chest', f(SCAP), f(SHOULDER), kin=('spine',))
        sk.bone('arm' + side, 'scap' + side, f(SHOULDER), f(ELBOW))
        sk.bone('fore' + side, 'arm' + side, f(ELBOW), f(WRIST))
        sk.bone('paw' + side, 'fore' + side, f(WRIST), f(FTOE))
        sk.bone('thigh' + side, 'hips', f(THIGH), f(KNEE))
        sk.bone('shin' + side, 'thigh' + side, f(KNEE), f(HOCK))
        sk.bone('meta' + side, 'shin' + side, f(HOCK), f(FETLOCK))
        sk.bone('foot' + side, 'meta' + side, f(FETLOCK), f(HTOE))
        sk.bone(f'wing{side}1', 'chest', f(WROOT), f(WELB), kin=('spine', 'scap' + side))
        sk.bone(f'wing{side}2', f'wing{side}1', f(WELB), f(WWRIST))
        for k, tip in enumerate(TIPS):
            sk.bone(f'wing{side}{3 + k}', f'wing{side}2', f(WWRIST), f(tip))
    for i in range(6):
        sk.bone(f'tail{i + 1}', 'hips' if i == 0 else f'tail{i}', TAIL[i], TAIL[i + 1])
    return sk


def _side() -> Clay:
    c = Clay()
    # the foreleg: a blade of a scapula on the ribs, the bones of the leg bare and knuckled, a paw of long-clawed toes
    c.ball('scapL', (0.128, 0.89, 0.36), (0.026, 0.11, 0.075), k=0.02)
    c.ball('armL', (0.13, 0.75, 0.41), 0.058, k=0.02)
    c.cone('armL', SHOULDER, ELBOW, 0.066, 0.048, k=0.018)
    c.ball('foreL', (0.13, 0.5, 0.31), 0.045, k=0.014)  # the elbow's knob
    c.cone('foreL', ELBOW, WRIST, 0.042, 0.032, k=0.014)
    c.cone('pawL', WRIST, FTOE, 0.042, 0.032, k=0.012, squash=(1.0, 0.62), across=(1, 0, 0))
    for dx in (-0.024, 0.0, 0.024):  # the forepaw grasps ("in its gory, filthy claw"): three long toes and their claws
        c.cone('pawL', (0.12 + dx, 0.03, 0.49), (0.12 + dx * 1.2, 0.006, 0.58), 0.013, 0.007, k=0.006)
    # the hind leg: a haunch over the thigh's bone, a lean shank, the hock's point, a long cannon bone, a paw of claws
    c.ball('thighL', (0.118, 0.79, -0.46), (0.066, 0.1, 0.092), k=0.03)
    c.cone('thighL', THIGH, KNEE, 0.07, 0.05, k=0.018)
    c.ball('shinL', KNEE, 0.046, k=0.014)
    c.cone('shinL', KNEE, HOCK, 0.045, 0.034, k=0.014)
    c.ball('metaL', (0.12, 0.31, -0.625), 0.034, k=0.012)  # the hock's point
    c.cone('metaL', HOCK, FETLOCK, 0.034, 0.03, k=0.012)
    c.cone('footL', FETLOCK, HTOE, 0.04, 0.03, k=0.012, squash=(1.0, 0.6), across=(1, 0, 0))
    for dx in (-0.02, 0.0, 0.02):
        c.cone('footL', (0.12 + dx, 0.025, -0.46), (0.12 + dx * 1.2, 0.006, -0.41), 0.011, 0.006, k=0.005)
    # an ear: tall and pointed, a leaf of hide over cartilage
    c.cone('earL', EAR, EAR_TIP, 0.046, 0.012, k=0.008, squash=(1.0, 0.38), across=(0.8, 0, 0.6))
    # the skull's side: the brow over the socket, the cheekbone's arch; the socket hollowed deep
    c.ball('head', (0.048, 1.19, 0.79), (0.036, 0.022, 0.044), k=0.012)
    c.cone('head', (0.064, 1.12, 0.7), (0.05, 1.1, 0.84), 0.018, 0.015, k=0.01)
    c.ball('head', (0.05, 1.15, 0.82), 0.027, k=0.008, cut=True)
    # the hip bone's wing, standing under the hide; the wing's shoulder, where the web's arm springs from the back
    c.ball('hips', (0.07, 0.93, -0.42), (0.034, 0.028, 0.05), k=0.012)
    c.ball('wingL1', (0.1, 1.02, 0.26), 0.038, k=0.012)
    for z in (0.08, 0.14, 0.2, 0.26, 0.32):  # the bare ribs: the hide drawn into the gaps between them
        c.ball('chest', (0.146, 0.79, z), (0.02, 0.12, 0.014), k=0.01, cut=True)
    return c


def clay() -> Clay:
    c = Clay()
    # the skull: a long dog's head stripped to the bone, the cranium round behind, the snout narrowing to the nose
    c.ball('head', (0.0, 1.16, 0.7), (0.088, 0.088, 0.105), k=0.03)
    c.cone('head', (0.0, 1.12, 0.78), (0.0, 1.06, 0.98), 0.062, 0.034, k=0.02, squash=(1.0, 0.82), across=(1, 0, 0))
    c.ball('head', (0.0, 1.064, 0.995), (0.024, 0.02, 0.016), k=0.008)  # the nose
    c.ball('head', (0.0, 1.21, 0.68), (0.012, 0.03, 0.06), k=0.012)  # the crest along the crown
    c.cone('jaw', (0.0, 1.075, 0.73), (0.0, 1.0, 0.94), 0.046, 0.026, k=0.012, squash=(1.0, 0.62), across=(1, 0, 0))
    # the neck: its vertebrae knuckled under the hide, the dark band about it
    c.cone('neck', NECK, (0.0, 1.13, 0.64), 0.07, 0.06, k=0.03)
    for k in range(4):
        t = (k + 0.5) / 4
        c.ball('neck', (0.0, 1.0 + 0.15 * t + 0.035, 0.47 + 0.18 * t), (0.026, 0.024, 0.03), k=0.012)
    c.cone('neck', (0.0, 0.995, 0.5), (0.0, 1.025, 0.545), 0.08, 0.077, k=0.008)  # the band
    c.cone('amulet', (0.0, 0.915, 0.565), (0.0, 0.895, 0.57), 0.008, 0.008, k=0.004)  # the amulet's bail
    c.ball('amulet', (0.0, 0.87, 0.575), (0.028, 0.034, 0.014), k=0.008)  # the jade: a crouching winged hound, carved
    # the ribcage: deep and barrelled, the breastbone a keel under it, the withers high over the shoulders
    c.ball('chest', (0.0, 0.81, 0.2), (0.138, 0.175, 0.21), k=0.05)
    c.cone('chest', (0.0, 0.96, 0.06), (0.0, 0.985, 0.36), 0.06, 0.068, k=0.03)
    c.cone('chest', (0.0, 0.66, 0.08), (0.0, 0.7, 0.36), 0.03, 0.032, k=0.02)
    # the loins: nothing but the spine's column between the ribs and the pelvis, the belly drawn up under it
    c.cone('spine', (0.0, 0.93, 0.04), (0.0, 0.92, -0.4), 0.068, 0.07, k=0.03)
    for z in np.arange(0.36, -0.46, -0.07):
        c.ball('chest' if z > 0.05 else 'spine', (0.0, 0.99 if z > 0.05 else 0.975, z), (0.022, 0.022, 0.026), k=0.01)  # the spine's knuckles along the back
    c.ball('hips', (0.0, 0.88, -0.5), (0.1, 0.09, 0.14), k=0.04)  # the pelvis
    # the tail: a long whip of vertebrae, thinning to its tip
    radii = [0.04, 0.035, 0.03, 0.026, 0.022, 0.018, 0.014]
    for i in range(6):
        c.cone(f'tail{i + 1}', TAIL[i], TAIL[i + 1], radii[i], radii[i + 1], k=0.01)
    left = _side()
    c.extend(left).extend(left.mirrored())
    return c


def spare(sk, points, owner):
    """More of the budget where the eye goes: the skull, its sockets and teeth, and the amulet."""
    names = np.array(sk.names)[owner]
    return 0.03 * np.isin(names, ['head', 'jaw', 'amulet', 'earL', 'earR'])


_EYE = (0.05, 1.15, 0.835)
ANCHORS = {
    'eyeL': ('head', _EYE), 'eyeR': ('head', mx(_EYE)),
    'muzzle': ('head', (0.0, 1.064, 1.005)),
    'mouth': ('jaw', (0.0, 1.03, 0.92)),  # where the fangs close: what bites (STRIKES)
    'brow': ('head', (0.0, 1.2, 0.76)),
    'amulet': ('amulet', (0.0, 0.87, 0.59)),
    'clawL': ('pawL', (0.12, 0.01, 0.57)), 'clawR': ('pawR', (-0.12, 0.01, 0.57)),
    'handL': ('pawL', (0.12, 0.0, 0.48)), 'handR': ('pawR', (-0.12, 0.0, 0.48)),  # its contacts (render/models/modelSteps.ts: 'hand' is a fore)
    'footL': ('footL', (0.12, 0.0, -0.46)), 'footR': ('footR', (-0.12, 0.0, -0.46)),
    'wristL': ('wingL2', WWRIST), 'wristR': ('wingR2', mx(WWRIST)),
    'tipL': ('wingL3', TIPS[0]), 'tipR': ('wingR3', mx(TIPS[0])),
    'tailTip': ('tail6', TAIL[6]),
}

KIND = 'horror'  # (check.py's budget: a horror's, 8,000 to 20,000 triangles on a 512 px page)
STRIKES = {  # what delivers each blow (check.py): the jaws four, the foreclaws two and the pounce's landing, the stoop led by head and wrists
    'hound_snap': ('mouth',), 'hound_snap_2': ('mouth',), 'hound_worry': ('mouth',), 'hound_maul_3': ('mouth',),
    'hound_pounce': ('clawL', 'clawR', 'mouth'), 'hound_wings': ('mouth', 'wristL', 'wristR'), 'hound_dive': ('clawL', 'clawR', 'mouth'),
    'hound_maul': ('clawR',), 'hound_maul_2': ('clawL',),
}
LOOSES = {}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'hips': ['hips'],
    'body': ['spine', 'chest', 'scapL', 'scapR'],
    'neck': ['neck', 'amulet'],
    'head': ['head', 'earL', 'earR'],
    'jaw': ['jaw'],
    'foreL': ['armL', 'foreL', 'pawL'], 'foreR': ['armR', 'foreR', 'pawR'],
    'hindL': ['thighL', 'shinL', 'metaL', 'footL'], 'hindR': ['thighR', 'shinR', 'metaR', 'footR'],
    'wingL': ['wingL1', 'wingL2', 'wingL3', 'wingL4', 'wingL5'], 'wingR': ['wingR1', 'wingR2', 'wingR3', 'wingR4', 'wingR5'],
    'tail': [f'tail{i}' for i in range(1, 7)],
}
SEVER = {}  # (its death is its own, data/bossDeathsWaking.ts: it goes up as bats; no blade parts it)

CHAINS = [  # what never rests: the tail, late behind every turn; the amulet on its band; the ears a little
    {'bones': ['tail2', 'tail3', 'tail4', 'tail5', 'tail6'], 'stiff': 60.0, 'damp': 7.0, 'weight': 0.2, 'sway': [6.0, 0.6]},
    {'bones': ['amulet'], 'stiff': 140.0, 'damp': 6.0, 'weight': 0.4, 'sway': [3.0, 1.1]},
    {'bones': ['earL'], 'stiff': 260.0, 'damp': 14.0, 'weight': 0.0, 'sway': [2.0, 1.4]},
    {'bones': ['earR'], 'stiff': 240.0, 'damp': 13.0, 'weight': 0.0, 'sway': [2.0, 1.1]},
]
FOLLOW = [  # follow-through (motion.py): the neck a little behind the chest's turn, the head behind the neck, the tail behind itself
    (('chest', 'neck', 'head'), 3, 0.5),
    (('tail1', 'tail2', 'tail3', 'tail4', 'tail5', 'tail6'), 2, 0.6),
]

WINGS = [f'wing{s}{k}' for s in 'LR' for k in range(1, 6)]
_LIMBS = {}


def limbs(sk) -> jointed.Limbed:
    if id(sk) not in _LIMBS:
        _LIMBS[id(sk)] = jointed.Limbed(
            sk, trunk=['hips', 'spine', 'chest', 'neck', 'head'],
            arms={s: ('scap' + s, 'arm' + s, 'fore' + s, 'paw' + s) for s in 'LR'},
            legs={s: ('thigh' + s, 'shin' + s, 'meta' + s, 'foot' + s) for s in 'LR'},
            free=['jaw', 'amulet', 'earL', 'earR', *WINGS, *[f'tail{i}' for i in range(1, 7)]])
    return _LIMBS[id(sk)]


CARRY = {}


def solve(sk, ch):
    for name, v in CARRY.items():
        ch.add(name, v)
    return limbs(sk).solve(sk, ch)


def base(sk, mod=None, hang=True):
    """The carried pose: four feet on the ground under it, the wings raised as the painting has them (the rest pose's)."""
    return limbs(sk).rest()


def extras(sk, body_p, body_t):
    import the_hound_wings as wings
    return wings.meshes()


def clips(sk):
    import sys
    import the_hound_clips
    return the_hound_clips.clips(sk, sys.modules[__name__])
