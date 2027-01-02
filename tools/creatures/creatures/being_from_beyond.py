"""
The Being from Beyond ("From Beyond"): the first soft body (docs/CREATURE_MODELS.md, "The formats": `morphs`; its sheet,
docs/creature_models/being_from_beyond.md). The tale's things are "inky, jellyish monstrosities which flabbily quivered in harmony with
the vibrations from the machine", "semi-fluid", "never still, but seemed ever floating about with some malignant purpose", and they
"devour one another, the attacker launching itself at its victim and instantaneously obliterating the latter from sight". So no bell and
no count of limbs, whatever the painted frames' pale jellyfish has: a lopsided mass of black jelly afloat at a man's chest, sagging under
its own weight. No threads hang from it (2026-12-04, the author: "don't invent anything": the tale gives it none, and they were the
frames' tentacles kept). A few bones carry its mass and its reach; its surface's change is its morphs (`MORPHS`), and what never rests
the shader's own quiver. Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

from rig import Skeleton, euler
from sdf import Clay

ID = 'being_from_beyond'
PLAN = 'soft'
HEIGHT, RADIUS = 1.96, 0.84  # data/bodies.ts: orb, scale 2.8
STEP = 0.02  # the clay's grid
TRIS = (3200, 1900, 1000)
PAGE = 256
SKINS = ['base']
VIEW = (2.4, (0.0, 0.95, 0.0))
DENSITY = {'core': 1.15, 'crown': 1.15}

CORE = (0.0, 1.10, 0.0)  # the middle of its mass, afloat
LOBES = {  # the mass is lopsided: lumps of jelly heaped and sagging off its core, each carried by its own bone
    'lobeF': ((0.10, 1.00, 0.30), (0.30, 0.26, 0.28)),
    'lobeB': ((-0.12, 1.22, -0.28), (0.32, 0.30, 0.30)),
    'lobeL': ((0.40, 1.16, 0.02), (0.26, 0.28, 0.30)),
    'lobeR': ((-0.36, 0.96, -0.02), (0.27, 0.25, 0.30)),
    'crown': ((0.02, 1.42, 0.04), (0.26, 0.20, 0.25)),
}


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    sk.bone('core', 'root', CORE)
    sk.bone('belly', 'core', (0.0, 0.90, 0.0))
    for name, (at, _) in LOBES.items():
        sk.bone(name, 'core', at)
    return sk


def clay() -> Clay:
    c = Clay()
    c.ball('core', CORE, (0.42, 0.33, 0.40), k=0.15)
    c.ball('belly', (0.0, 0.92, 0.0), (0.36, 0.18, 0.34), k=0.13)
    for name, (at, r) in LOBES.items():
        c.ball(name, at, r, k=0.13)
    # what sags and drips from it: a drawn-down drop under its right side, a lip at its front, a blob half come away at its back
    c.ball('lobeR', (-0.30, 0.76, 0.12), (0.12, 0.13, 0.11), k=0.09)
    c.ball('lobeF', (0.20, 0.82, 0.38), (0.08, 0.10, 0.08), k=0.07)
    c.ball('lobeB', (0.24, 1.40, -0.36), (0.12, 0.11, 0.12), k=0.05)
    c.ball('lobeL', (0.52, 0.98, -0.18), (0.10, 0.10, 0.10), k=0.07)
    return c


ANCHORS = {
    'crown': ('crown', (0.02, 1.62, 0.04)),  # (where rain breaks on it: render/models/modelWeather.ts)
    'maw': ('lobeF', (0.10, 1.00, 0.58)),  # the fore edge of the mass, which launches itself and closes over what it takes
    'rimB': ('lobeB', (-0.12, 1.15, -0.58)),  # the mass's edge behind and to each side: with the maw, what its quiver strikes with
    'rimL': ('lobeL', (0.66, 1.08, 0.02)),
    'rimR': ('lobeR', (-0.63, 0.96, -0.02)),
}

STRIKES = {'being_devour': ('maw',), 'being_quiver': ('maw', 'rimB', 'rimL', 'rimR'), 'being_drift': ('maw', 'rimB', 'rimL', 'rimR')}
LOOSES = {}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {  # a part hangs from its parent by the joint at its first bone
    'mass': ['core', 'belly', 'lobeF', 'lobeB', 'lobeL', 'lobeR'],
    'crown': ['crown'],
}
SEVER = {'crown': 'kill'}  # data/gore.ts gives it 'split': a killing cut tears its upper lump away, which slides off and slumps

CHAINS = []  # nothing hangs from it (its threads are gone, 2026-12-04): what never rests is the shader's quiver and its heave


def _mass(bones, w):
    """How much of each vertex is the mass: all of it (it had threads, 2026-12-04)."""
    return w.sum(1)


def _quiver(p, n, bones, w):
    """The flabby quiver: a standing ripple of its skin, keyed through -1..1."""
    wave = np.sin(p[:, 1] * 13.0 + p[:, 0] * 7.0) * np.cos(p[:, 2] * 11.0 - p[:, 1] * 5.0)
    return n * (0.04 * wave * _mass(bones, w))[:, None]


def _gather(p, n, bones, w):
    """Drawn in about its middle and heaped up: it gathers itself to launch."""
    d = p - np.array(CORE)
    m = _mass(bones, w)[:, None]
    return m * np.stack([-0.22 * d[:, 0], 0.16 * np.clip(d[:, 1] + 0.45, 0.0, 1.0), -0.18 * d[:, 2]], 1)


def _spread(p, n, bones, w):
    """Flung forward and wide: its fore part opens over what it takes."""
    d = p - np.array(CORE)
    m = _mass(bones, w)[:, None]
    ahead = np.clip(d[:, 2] + 0.25, 0.0, None)
    return m * np.stack([0.30 * d[:, 0] * (0.4 + ahead), -0.22 * d[:, 1] * ahead, 0.55 * ahead + 0.04], 1)


def _sag(p, n, bones, w):
    """It slumps under its own weight: flatter and wider, all of it sinking toward its underside."""
    d = p - np.array(CORE)
    m = _mass(bones, w)[:, None]
    return m * np.stack([0.32 * d[:, 0], -0.46 * (d[:, 1] + 0.28), 0.32 * d[:, 2]], 1)


MORPHS = {'quiver': _quiver, 'gather': _gather, 'spread': _spread, 'sag': _sag}


def solve(sk, ch):
    """Each bone's turn from its channel and the few that move from `<bone>_at` (metres). The mass's channels are degrees of pitch,
    yaw and roll."""
    rot, pos = {}, {}
    for name in sk.names:
        if name in ch:
            rot[name] = euler(*ch.v(name))
        if name + '_at' in ch:
            pos[name] = ch.v(name + '_at')
    return rot, pos, []


def clips(sk):
    import sys
    import being_from_beyond_clips
    return being_from_beyond_clips.clips(sk, sys.modules[__name__])
