"""
The Formless Spawn of Tsathoggua ("The Mound"): a soft body (docs/CREATURE_MODELS.md, "The formats": `morphs`; its sheet,
docs/creature_models/formless_spawn.md, Phase 15b). The tale's spawn are "amorphous lumps of viscous black slime that took temporary shapes
for various purposes", that "oozed along stone channels": so no face, no eyes, no horns and nothing of the toad. One continuous surface
built in code: a low folded mass on the ground, two high curls lifted off its back at either side and two lower extensions thrust out at
its front, the four working sites of the sheet, each a short chain of bones out of the mass. Its surface's change is its morphs
(`MORPHS`): the skin's quiver, a ridge rolled through the mass, the mass drawn in, and its flattening into the stone at death. Its left
is +x; it faces +z; metres.

A chain's root may be aimed (`<bone>_aim`, a direction in the mass's frame) and drawn out of the mass or back into it (`<bone>_at`): a
shape taken for a purpose and let go again (formless_spawn_blows.py aims each blow's chain at the game's hit sphere, frame by frame).
"""

from __future__ import annotations

import numpy as np

from rig import Skeleton, between, euler, qmul
from sdf import Clay

ID = 'formless_spawn'
PLAN = 'soft'
HEIGHT, RADIUS = 2.1, 1.08  # data/bodies.ts: blob, scale 3 (k 1.105)
STEP = 0.02  # the clay's grid
TRIS = (4200, 2300, 1100)
PAGE = 256
OWN_MATTER = True  # its page's own colour measured into the meta (build.py): near-black with violet at the folds
SKINS = ['base']
VIEW = (2.8, (0.0, 0.8, 0.2))
DENSITY = {'lobeL2': 1.2, 'lobeR2': 1.2, 'tipL3': 1.2, 'tipR3': 1.2}

CORE = (0.0, 0.5, 0.0)  # the middle of the mass
REAR = (0.0, 0.45, -0.5)  # its trailing edge, which feeds a striking lobe
CURLS = {  # each high curl: its root, its bend, its lip, and its hook turned outward and down past the lip; unequal, the right lower
    'L': [(0.45, 0.74, -0.08), (0.6, 1.35, 0.0), (0.78, 1.72, 0.12), (0.9, 1.68, 0.2)],
    'R': [(-0.42, 0.7, -0.02), (-0.58, 1.2, 0.06), (-0.74, 1.52, 0.18), (-0.86, 1.48, 0.26)],
}
TIP = [(0.42, 0.32, 0.42), (0.72, 0.3, 0.78), (0.9, 0.29, 1.08), (1.0, 0.28, 1.36)]  # the left low extension: root .. its end


def mx(p):
    return (-p[0], p[1], p[2])


SIDES = (('L', lambda p: p), ('R', mx))
ROOTS = ('lobeL', 'lobeR', 'tipL', 'tipR')  # the chains' roots, which may be aimed


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    sk.bone('core', 'root', CORE)
    sk.bone('rear', 'core', REAR)
    for s, f in SIDES:
        sk.bone('lobe' + s, 'core', CURLS[s][0], CURLS[s][1])
        sk.bone('lobe' + s + '2', 'lobe' + s, CURLS[s][1], CURLS[s][2])
        sk.bone('tip' + s, 'core', f(TIP[0]), f(TIP[1]))
        sk.bone('tip' + s + '2', 'tip' + s, f(TIP[1]), f(TIP[2]))
        sk.bone('tip' + s + '3', 'tip' + s + '2', f(TIP[2]), f(TIP[3]))
    return sk


def chain_end(name):
    """Where a chain's root's chain ends at rest: its lip or its end."""
    s = name[-1]
    f = dict(SIDES)[s]
    return np.array(CURLS[s][2] if name.startswith('lobe') else f(TIP[3]), float)


def chain_dir(name):
    """The way a chain points at rest, root to end."""
    s = name[-1]
    f = dict(SIDES)[s]
    d = chain_end(name) - np.array(CURLS[s][0] if name.startswith('lobe') else f(TIP[0]), float)
    return d / np.linalg.norm(d)


def clay() -> Clay:
    c = Clay()
    # the mass: low and broad, heaped unevenly, its folds lifted in unequal ridges that run into the surface
    c.ball('core', (0.0, 0.42, 0.0), (0.95, 0.42, 0.85), k=0.2)
    c.ball('core', (0.28, 0.72, -0.15), (0.42, 0.2, 0.36), k=0.16)
    c.ball('core', (-0.32, 0.68, 0.14), (0.36, 0.2, 0.38), k=0.16)
    c.ball('core', (0.05, 0.3, 0.62), (0.6, 0.2, 0.3), k=0.14)  # the leading lip, low over the ground
    c.ball('rear', (0.0, 0.48, -0.55), (0.55, 0.28, 0.4), k=0.16)
    c.ball('rear', (-0.2, 0.62, -0.38), (0.3, 0.18, 0.26), k=0.12)
    # the mass's own length under its back, front to rear, inside the surface: its part's capsule (capfit.py: what is struck)
    c.cone('core', (0.0, 0.42, -0.5), (0.0, 0.42, 0.5), 0.34, 0.2, k=0.1)
    # unequal ridges lifted across it, each running into the surface at its ends
    c.cone('core', (-0.55, 0.6, 0.35), (0.45, 0.74, 0.1), 0.15, 0.11, k=0.1)
    c.cone('core', (-0.5, 0.7, -0.08), (0.4, 0.8, -0.3), 0.14, 0.12, k=0.1)
    c.cone('rear', (-0.45, 0.55, -0.48), (0.4, 0.6, -0.62), 0.13, 0.1, k=0.09)
    c.cone('core', (0.6, 0.52, 0.42), (0.78, 0.46, -0.2), 0.12, 0.1, k=0.09)
    c.cone('core', (-0.78, 0.44, -0.25), (-0.62, 0.5, 0.3), 0.11, 0.1, k=0.09)
    for s, f in SIDES:
        a, b, lip, hook = CURLS[s]
        c.cone('lobe' + s, a, b, 0.24, 0.14, k=0.1)  # a high curl lifted off the back
        c.cone('lobe' + s + '2', b, lip, 0.14, 0.08, k=0.07)
        c.cone('lobe' + s + '2', lip, hook, 0.08, 0.05, k=0.04)  # its hook, turned outward and down
        c.cone('tip' + s, f(TIP[0]), f(TIP[1]), 0.26, 0.18, k=0.1, squash=(1.0, 0.75), across=(0.0, 1.0, 0.0))  # a low extension
        c.cone('tip' + s + '2', f(TIP[1]), f(TIP[2]), 0.18, 0.13, k=0.08, squash=(1.0, 0.75), across=(0.0, 1.0, 0.0))
        c.cone('tip' + s + '3', f(TIP[2]), f(TIP[3]), 0.13, 0.07, k=0.06, squash=(1.0, 0.75), across=(0.0, 1.0, 0.0))
    return c


ANCHORS = {
    'crown': ('core', (0.0, 0.9, 0.0)),  # (where rain breaks on it: render/models/modelWeather.ts)
    'lipL': ('lobeL2', CURLS['L'][2]), 'lipR': ('lobeR2', CURLS['R'][2]),  # the curls' ends, where a nozzle forms for a moment (the casts)
    'curlL': ('lobeL2', CURLS['L'][1]), 'curlR': ('lobeR2', CURLS['R'][1]),
    'endL': ('tipL3', TIP[3]), 'endR': ('tipR3', mx(TIP[3])),
    'midL': ('tipL3', TIP[2]), 'midR': ('tipR3', mx(TIP[2])),
}

STRIKES = {'nkai_flick': ('endR', 'midR'), 'nkai_fold': ('lipL', 'curlL'), 'nkai_crest': ('lipR', 'curlR'), 'nkai_crest_2': ('endL', 'midL')}
LOOSES = {}  # (the slime leaves a lip of itself: no hand throws it)
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {  # a part hangs from its parent by the joint at its first bone
    'mass': ['root', 'core', 'rear'],
    'lobeL': ['lobeL', 'lobeL2'], 'lobeR': ['lobeR', 'lobeR2'],
    'tipL': ['tipL', 'tipL2', 'tipL3'], 'tipR': ['tipR', 'tipR2', 'tipR3'],
}
SEVER = {'lobeR': 'kill', 'tipR': 'kill'}  # data/gore.ts gives it 'split': a killing cut tears at a fold, a curl coming away in a black split

CHAINS = []  # what never rests is its morphs' quiver and the ridges rolled through it


def _mass(bones, w):
    """How much of each vertex is the mass itself, not a chain drawn out of it."""
    return w.sum(1)


def _quiver(p, n, bones, w):
    """The skin's slow tremor: a standing ripple of the surface, keyed through -1..1."""
    wave = np.sin(p[:, 0] * 6.0 + p[:, 1] * 9.0) * np.cos(p[:, 2] * 7.0 - p[:, 1] * 4.0)
    return n * (0.03 * wave * _mass(bones, w))[:, None]


def _roll(p, n, bones, w):
    """A ridge rolled through the mass from its back to its front, keyed through -1..1: a swell that travels along its length."""
    along = np.sin(p[:, 2] * 4.0 + p[:, 0] * 1.5)
    up = np.clip(p[:, 1] - 0.2, 0.0, 0.6)
    return n * (0.08 * along * up * _mass(bones, w))[:, None]


def _gather(p, n, bones, w):
    """Drawn in about its middle and heaped up: it gathers itself to cast or to strike."""
    d = p - np.array(CORE)
    m = _mass(bones, w)[:, None]
    return m * np.stack([-0.18 * d[:, 0], 0.18 * np.clip(d[:, 1] + 0.4, 0.0, 1.0), -0.16 * d[:, 2]], 1)


def _flatten(p, n, bones, w):
    """Let go of every shape: flattened into the stone, wider, its height drained to a film over the ground."""
    m = _mass(bones, w)[:, None]
    return m * np.stack([0.22 * p[:, 0], -0.86 * (p[:, 1] - 0.03), 0.22 * p[:, 2]], 1)


MORPHS = {'quiver': _quiver, 'roll': _roll, 'gather': _gather, 'flatten': _flatten}


def solve(sk, ch):
    """Each bone's turn from its channel (degrees of pitch, yaw and roll), a chain's root also from `<bone>_aim` (its chain pointed that
    way, in the mass's frame, before its own turn), and the few that move from `<bone>_at` (metres)."""
    rot, pos = {}, {}
    for name in sk.names:
        q = euler(*ch.v(name)) if name in ch else None
        if name in ROOTS and name + '_aim' in ch:
            aim = ch.v(name + '_aim')
            if np.linalg.norm(aim) > 1e-6:
                turn = between(chain_dir(name), aim)
                q = qmul(turn, q) if q is not None else turn
        if q is not None:
            rot[name] = q
        if name + '_at' in ch:
            pos[name] = ch.v(name + '_at')
    return rot, pos, []


def clips(sk):
    import sys
    import formless_spawn_clips
    return formless_spawn_clips.clips(sk, sys.modules[__name__])
