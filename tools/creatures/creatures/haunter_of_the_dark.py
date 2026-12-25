"""
The Haunter of the Dark ("The Haunter of the Dark"; its sheet, docs/creature_models/haunter_of_the_dark.md; docs/CREATURE_REVIEWS.md
§15 and "Decided (2026-12-07, Phase 10)" 1-4). It is never seen whole: "a great spreading blur of denser blackness ... something like
a formless cloud of smoke", "titan blur—black wings—... the three-lobed burning eye". So a soft body (as the Unnamable's and the Being's):
a viscous heap of black jelly-smoke on a few blobs, its outline frayed by tongues of smoke that stream off it (their edge smoked away
by the shader: data/creatureFx.ts SMOKE_EDGE), and drawn-down strands under it ("flopping and bumping around in a viscous, altogether
dreadful way"); two great black wings on bones of our own (haunter_of_the_dark_wings.py); one eye of three lobes, shut until a clip
opens it (`unseen`: render/models/modelShows.ts, the body drawn whole and only the eye hidden). The game draws it 2 m up (`HOVER`, its
archetype's hover) and it hangs `HANG` lower than its rest in every clip, so its mass looms over a man's head and its strands come
down near him. Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import haunter_of_the_dark_clay as shape
import haunter_of_the_dark_wings as wings
from rig import Skeleton, euler, qmul, quat

ID = 'haunter_of_the_dark'
PLAN = 'soft'
KIND = 'horror'
HEIGHT, RADIUS = 2.8, 1.0  # data/bodies.ts: winged, scale 4
OVER = 1.0  # the wings' raised fingers above its capsule (its entity's `model.over`)
HOVER = 2.0  # metres the game draws it above its ground (its archetype's hover): check.py holds what strikes there
HANG = (0.0, -0.8, 0.0)  # every clip carries the mass this far below its rest
STEP = 0.02  # the clay's grid
TRIS = (12000, 6000, 2800)
EXTRA_TRIS = 1300  # the wings' webs, bones and thumbs and the eye's three lobes, made by hand (haunter_of_the_dark_wings.py)
PAGE = 1024
SKINS = ['base']
VIEW = (5.4, (0.0, 1.7, 0.0))
FINGERS = [b for s in 'LR' for pair in wings.finger_bones(s) for b in pair]
DENSITY = {'eyeA': 1.15, 'eyeB': 1.15, 'eyeC': 1.15, **{f'wing{s}{k}': 0.8 for s in 'LR' for k in (1, 2)}, **{b: 0.8 for b in FINGERS}}

CORE, LOBES, DRIPS, WISPS = shape.CORE, shape.LOBES, shape.DRIPS, shape.WISPS
MASS = (*LOBES, *DRIPS, *WISPS)
EYES = tuple(wings.LOBES)


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    sk.bone('mass', 'root', CORE)
    jelly = tuple(LOBES)  # one jelly: what is set in it or streams off it is kin to every lobe of it (it passes into itself unseen)
    for name, (at, _) in LOBES.items():
        if name != 'mass':
            sk.bone(name, 'mass', at)
    for name, (top, end, _) in DRIPS.items():
        sk.bone(name, 'skirt', top, end, kin=jelly)
    for name, (lobe, root, _, end, _) in WISPS.items():
        sk.bone(name, lobe, root, end, kin=jelly)
    for name in EYES:
        sk.bone(name, 'hood', wings.lobe_at(name), kin=jelly)
    for s in 'LR':
        f = wings.side(s)
        sk.bone(f'wing{s}1', 'mass', f(wings.SHOULDER), f(wings.ELBOW), kin=('back', 'hood', 'side' + s))
        sk.bone(f'wing{s}2', f'wing{s}1', f(wings.ELBOW), f(wings.WRIST))
        for (k, t), (a, b) in zip(wings.FINGERS, wings.finger_bones(s)):
            sk.bone(a, f'wing{s}2', f(wings.WRIST), f(k))
            sk.bone(b, a, f(k), f(t))
    return sk


def clay():
    return shape.clay()


_K, _T = wings.FINGERS[1]
ANCHORS = {
    'crown': ('hood', shape.on((0.0, 1.0, 0.0))),  # (where rain breaks on it: render/models/modelWeather.ts)
    'core': ('mass', CORE),  # the heart of the blur: what spreads, and what the light burns
    'mouth': ('fore', shape.on((0.0, 0.42, 1.0))),  # a fold in the mass under the eye, where the foetor wells out
    'fore': ('fore', shape.on((0.0, -0.15, 1.0))),  # the front of the blackness, which comes down over what it takes
    'rim': ('skirt', shape.on((0.0, -0.45, 1.0), origin=LOBES['skirt'][0])),  # its smoking lower edge
    'wristL': ('wingL2', tuple(wings.WRIST)), 'wristR': ('wingR2', tuple(wings.mx(wings.WRIST))),
    'knuckleL': ('wingL4a', tuple(_K)), 'knuckleR': ('wingR4a', tuple(wings.mx(_K))),
    'tipL': ('wingL4b', tuple(_T)), 'tipR': ('wingR4b', tuple(wings.mx(_T))),
}

WING_HIT = ('wristL', 'wristR', 'knuckleL', 'knuckleR', 'tipL', 'tipR')
STRIKES = {'haunter_stoop': ('fore', 'rim'), 'haunter_plunge': ('fore', 'rim'), 'haunter_talon': ('fore', 'rim', 'wristL', 'wristR'),
           'haunter_wingbeat': WING_HIT}
LOOSES = {}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {  # a part hangs from its parent by the joint at its first bone
    'mass': list(MASS),
    'eye': ['eyeA'], 'eye2': ['eyeB'], 'eye3': ['eyeC'],  # its three lobes, each opening in its turn
    **{f'wing{s}': [f'wing{s}1', f'wing{s}2', *[b for pair in wings.finger_bones(s) for b in pair]] for s in 'LR'},
}
SEVER = {}  # its death is its own (data/bossDeathsWaking.ts, no `gore`): no blade parts it
CHAINS = [  # what never rests: the smoke off its edge and the strands under it, late behind every move
    *[{'bones': [w], 'stiff': 40.0 + 8 * i, 'damp': 5.0, 'weight': 0.0, 'sway': [7.0, 0.5 + 0.13 * i]} for i, w in enumerate(WISPS)],
    *[{'bones': [d], 'stiff': 70.0 + 10 * i, 'damp': 6.0, 'weight': 0.35, 'sway': [3.0, 0.7 + 0.2 * i]} for i, d in enumerate(DRIPS)],
]
FOLLOW = [  # follow-through (motion.py): each wing's hand and fingers late behind its arm
    *[((f'wing{s}1', f'wing{s}2', f'wing{s}4a', f'wing{s}4b'), 3, 0.35) for s in 'LR'],
]


def unseen():
    """Never seen whole (build.py, the meta's `unseen`): the body is drawn whole (`body`), only the eye is hidden but when a clip opens it."""
    import haunter_of_the_dark_blows as blows
    import haunter_of_the_dark_clips as carried
    return {'hidden': ['eye', 'eye2', 'eye3'], 'body': 1.0, 'shows': {**carried.SHOWS, **blows.shows()}}


def extras(sk, body_p, body_t):
    return wings.meshes()


def spare(sk, points, owner):
    """What the collapse keeps more of (mesh_ops.decimate): the hollow of the eye and the tongues of smoke."""
    names = np.array(sk.names)[owner]
    return 0.03 * np.isin(names, list(WISPS))


def _soft(bones, w, eye=False):
    """How much of each vertex is the heap's (its hood, which carries the eye, kept to its bones; a wing keeps its own form, and the
    smoke and strands off it go as their bones carry them: drawn with the heap, they were drawn out into threads)."""
    keep = [b for b in LOBES if b != 'hood' or eye]
    return (w * np.isin(bones, keep)).sum(1)


def _quiver(p, n, bones, w):
    """Its viscous shudder: a standing ripple of its skin, keyed through -1..1."""
    wave = np.sin(p[:, 1] * 7.0 + p[:, 0] * 4.0) * np.cos(p[:, 2] * 6.0 - p[:, 1] * 3.0)
    return n * (0.05 * wave * _soft(bones, w))[:, None]


def _loom(p, n, bones, w):
    """It heaps itself up and looms: drawn in, and tall."""
    d = p - np.array(CORE)
    return _soft(bones, w)[:, None] * np.stack([-0.14 * d[:, 0], 0.34 * np.clip(d[:, 1] + 0.55, 0.0, 1.6), -0.12 * d[:, 2]], 1)


def _spread(p, n, bones, w):
    """It spreads: flattened toward the floor and thrown wide, most of all ahead (it comes down over you; its dark runs out)."""
    d = p - np.array(CORE)
    ahead = np.clip(d[:, 2], 0.0, None)
    return _soft(bones, w)[:, None] * np.stack([0.5 * d[:, 0], -0.42 * np.clip(p[:, 1] - 0.25, 0.0, None), 0.45 * d[:, 2] + 0.3 * ahead], 1)


def _sag(p, n, bones, w):
    """It slumps: lower and wider, heaped on what is under it."""
    d = p - np.array(CORE)
    return _soft(bones, w)[:, None] * np.stack([0.26 * d[:, 0], -0.36 * np.clip(p[:, 1] - 0.1, 0.0, None), 0.26 * d[:, 2]], 1)


MORPHS = {'quiver': _quiver, 'loom': _loom, 'spread': _spread, 'sag': _sag}


def solve(sk, ch):
    """Each bone's turn from its channel (degrees of pitch, yaw, roll), a wing's bone folded in the web's own face by `<bone>_fold`
    (degrees about wings.NORMAL: + closes it down and back), and its move from `<bone>_at` (metres); the mass hung `HANG`."""
    rot, pos = {}, {}
    for name in sk.names:
        if name in ch:
            rot[name] = euler(*ch.v(name))
        if name + '_fold' in ch:
            turn = quat(wings.NORMAL[name[4]], float(np.asarray(ch[name + '_fold']).ravel()[0]))
            rot[name] = qmul(rot[name], turn) if name in rot else turn
        if name + '_at' in ch:
            pos[name] = ch.v(name + '_at')
    pos['mass'] = np.asarray(pos.get('mass', (0.0, 0.0, 0.0)), float) + HANG
    return rot, pos, []


def clips(sk):
    import sys
    import haunter_of_the_dark_blows as blows
    import haunter_of_the_dark_clips as carried
    mod = sys.modules[__name__]
    return carried.clips(sk, mod) + blows.clips(sk, mod)
