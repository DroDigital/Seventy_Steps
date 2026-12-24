"""
The bones of the window that Erich Zann played against, and of Erich Zann (docs/creature_models/zann_window_thing.md, Phase 19b), and where all
of it stands (metres; the window's own left +x, the room it looks into +z, the floor nought). The window stands on `frame`, which leans and rights
itself; past `PLANE` is the dark (render/shaders/beyond.ts). He is made sitting in the window as he sits when he has come; till then his chair's bone,
`seat`, is far down the dark.
"""

from __future__ import annotations

import numpy as np

TALL = 2.8  # metres to the frame as it was generated, one high
DEEP = 1.15  # and how much deeper it is laid than that
PLANE = -0.20  # where the room ends and the dark begins: the back of the posts
SILL = 0.165  # the top of the sill, where the chair stands
OPEN = (-0.552, SILL, 0.552, 1.858)  # the opening: its low corner and its high one
DARK = (-0.586, 0.142, 0.586, 1.893)  # and how far the dark reaches behind the stone round it, so that no sky is seen between the two
HINGE = np.array([0.556, 0.0, 0.225])  # a casement's hinge, on its own left post
ROD = np.array([0.0, 1.985, 0.285])  # the curtains' rod
SHUT = np.array([-0.60, 0.0, -0.245])  # the shutter's hinge: outside, on the window's right post
SIDES = {'L': 1.0, 'R': -1.0}

LINKS = 8  # bones in each edge of a curtain
CLOTH = 1.72  # metres of curtain, hung
WIDE = 0.60  # and across
CURTAIN = {'a': 0.10, 'b': 0.10 + WIDE}  # where the inner and the outer edge of a curtain hang as it was made
PAGES = 16
STRINGS = 6
FUMES, PUFFS = 5, 4  # the ribbons of the dark that come in over the sill, and the bones in each

MAN = 1.24  # metres to him, seated, with his chair
SEAT = np.array([0.0, SILL, 0.200])  # the middle of him, as generated, on the sill


def his(p):
    """A place on him as generated, where he sits."""
    return np.asarray(p, float) * MAN + SEAT


def chain(side, edge):
    return [f'cur{side}{edge}{k}' for k in range(LINKS)]


def string_at(k):
    """A string of the music, far enough down the dark to slide behind the sill: its foot, its head, both past the opening's edge."""
    x = -0.62 + 0.25 * k
    z = PLANE - (0.42 + 0.23 * ((k * 5) % 6))
    return np.array([0.42 * x - 0.10, -1.0, z]), np.array([1.40 * x + 0.10, 2.8, z - 0.20])


def fume_at(j, k):
    x = (-0.50, -0.25, 0.0, 0.25, 0.50)[j]
    return np.array([x, SILL + 0.03, PLANE - 0.10 + 0.24 * k])


# him, in the piece's own measures (one high, his left +x)
JOINTS = {
    'hips': (0.0, 0.425, -0.105), 'spine': (0.0, 0.530, -0.110), 'chest': (0.0, 0.655, -0.095), 'neck': (0.0, 0.795, -0.045), 'head': (0.0, 0.842, 0.004),
    'clavL': (0.045, 0.775, -0.070), 'armL': (0.150, 0.748, -0.078), 'foreL': (0.281, 0.628, -0.006), 'handL': (0.262, 0.768, 0.098),
    'clavR': (-0.045, 0.775, -0.070), 'armR': (-0.150, 0.742, -0.078), 'foreR': (-0.272, 0.580, -0.108), 'handR': (-0.274, 0.500, 0.056),
    'thighL': (0.085, 0.425, -0.090), 'shinL': (0.105, 0.410, 0.160), 'footL': (0.106, 0.080, 0.118),
    'thighR': (-0.085, 0.425, -0.090), 'shinR': (-0.110, 0.410, 0.160), 'footR': (-0.118, 0.080, 0.118),
}
UP = {'hips': 'seat', 'spine': 'hips', 'chest': 'spine', 'neck': 'chest', 'head': 'neck', 'thighL': 'seat', 'shinL': 'thighL', 'footL': 'shinL',
      'thighR': 'seat', 'shinR': 'thighR', 'footR': 'shinR', 'clavL': 'chest', 'armL': 'clavL', 'foreL': 'armL', 'handL': 'foreL',
      'clavR': 'chest', 'armR': 'clavR', 'foreR': 'armR', 'handR': 'foreR'}
# each finger: its root, its middle joint, its tip
FINGERS = {
    'thL': ((0.222, 0.800, 0.120), (0.190, 0.832, 0.150), (0.163, 0.850, 0.172)),
    'f1L': ((0.226, 0.852, 0.158), (0.220, 0.885, 0.195), (0.214, 0.912, 0.232)),
    'f2L': ((0.246, 0.858, 0.162), (0.243, 0.892, 0.200), (0.238, 0.914, 0.240)),
    'f3L': ((0.265, 0.848, 0.166), (0.262, 0.878, 0.204), (0.256, 0.898, 0.240)),
    'f4L': ((0.280, 0.832, 0.168), (0.281, 0.852, 0.202), (0.277, 0.862, 0.236)),
    'thR': ((-0.244, 0.470, 0.090), (-0.228, 0.440, 0.112), (-0.222, 0.412, 0.128)),
    'fiR': ((-0.292, 0.440, 0.118), (-0.296, 0.400, 0.146), (-0.292, 0.362, 0.164)),
}
MEN = ('seat', 'hips', 'spine', 'chest', 'neck', 'head', *(f'{b}{s}' for b in ('clav', 'arm', 'fore', 'hand', 'thigh', 'shin', 'foot') for s in 'LR'),
       *(n + e for n in FINGERS for e in ('', '2')))
VIOL = 1.13  # metres to the viol
BOW = 0.70  # and to its bow


def bones(sk):
    sk.bone('root', None, (0, 0, 0))
    sk.bone('frame', 'root', (0, 0.0, 0.0))
    sk.bone('sill', 'frame', (0, 0.08, 0.0))
    for s, x in SIDES.items():
        sk.bone('post' + s, 'frame', (x * 0.64, 0.2, 0.0))
    sk.bone('gable', 'frame', (0, 1.95, 0.0))
    sk.bone('deep', 'frame', (0, 1.0, PLANE))  # (what the dark is doing: how far it is moved from here; it carries nothing)
    sk.bone('pane', 'frame', (0, 1.0, PLANE))
    sk.bone('bare', 'frame', (0, 1.0, PLANE - 0.05))
    for s, x in SIDES.items():
        sk.bone('case' + s, 'frame', (x * HINGE[0], SILL, HINGE[2]))
    sk.bone('shut', 'frame', (SHUT[0], SILL, SHUT[2]))
    for s, x in SIDES.items():
        for e, at in CURTAIN.items():
            for k, n in enumerate(chain(s, e)):
                sk.bone(n, chain(s, e)[k - 1] if k else 'frame', (x * at, ROD[1] - CLOTH * k / LINKS, ROD[2]), kin=(chain(s, 'ab'['ba'.index(e)])[k],) if e == 'b' else ())
    for k in range(PAGES):
        sk.bone(f'page{k}', 'frame', (0.0, 1.0, PLANE - 1.0 - 0.05 * k))
    for k in range(STRINGS):
        lo, hi = string_at(k)
        sk.bone(f'str{k}', 'frame', (lo + hi) / 2)
        sk.bone(f'str{k}v', f'str{k}', (lo + hi) / 2)
    for j in range(FUMES):
        for k in range(PUFFS):
            sk.bone(f'fume{j}{k}', f'fume{j}{k - 1}' if k else 'frame', fume_at(j, k))
    sk.bone('seat', 'frame', SEAT)
    for n, up in UP.items():
        sk.bone(n, up, his(JOINTS[n]))
    for n, (a, b, _) in FINGERS.items():
        sk.bone(n, 'hand' + n[-1], his(a))
        sk.bone(n + '2', n, his(b))
    sk.bone('viol', 'seat', SEAT + [0.0, 0.0, 0.30])
    sk.bone('bow', 'viol', SEAT + [0.0, 0.40, 0.42])
    return sk
