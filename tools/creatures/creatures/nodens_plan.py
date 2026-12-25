"""
The bones of Nodens and of what carries him (docs/creature_models/nodens.md, Phase 21a): where each joint is, and the skeleton made of them. A man
in a shell on two dolphins: the root bears the shell and the dolphins, the shell bears him (his hips hang from it, so what rocks it rocks him), and
nodens_solve.py lays the shell on the dolphins' backs again on every frame. His legs are one limb of two bones, for they stand together in one
cloth and the shell's rim hides them; his hair, his moustache and his beard are twelve locks of three or four bones.

The man was measured on the body as generated, brought to 2.45 m: `man` lays a place measured there where he stands in the shell. A dolphin was
measured at 2.05 m, belly down, its beak ahead: `dolphin` lays it under the shell on its side, rolled outward so that the fin of its back lies
along the shell's flank. His left is +x, he faces +z; metres.
"""

from __future__ import annotations

import numpy as np

from swim_rig import FINGERS

MEASURED = 2.45  # the height his joints were measured at
MAN = 2.42  # and the height he is
FOOT = 0.42  # where the soles are above the ground: in the shell's floor
AHEAD = -0.02

SHELL_BOTTOM = 0.30  # the shell's lowest point above the ground
DOLPHIN = 2.05  # a dolphin's length
SIDE, HIGH, FORE, ROLL = 0.86, 0.40, 0.30, 28.0  # where a dolphin's middle is: across, up, ahead; and how far it is rolled outward
MIDDLE = np.array([0.0, 0.27, 0.0])  # of the dolphin as measured: what it rolls about

J = {  # the man, as measured
    'hips': (0.0, 1.270, 0.005), 'spine': (0.0, 1.420, -0.010), 'chest': (0.0, 1.600, -0.045), 'neck': (0.0, 2.030, -0.060), 'head': (0.0, 2.150, -0.015),
    'crown': (0.0, 2.450, 0.0), 'jaw': (0.0, 2.215, 0.045), 'chin': (0.0, 2.080, 0.180), 'knee': (0.0, 0.640, 0.020), 'sole': (0.0, 0.0, -0.06),
    'clav': (0.045, 1.975, -0.060), 'shoulder': (0.285, 1.915, -0.125), 'elbow': (0.565, 1.600, -0.155), 'wrist': (0.862, 1.335, 0.061),
}
HANDS = {  # each hand as it was made: knuckle, middle joint, tip
    'L': {'f1': ((1.035, 1.222, 0.121), (1.088, 1.165, 0.150), (1.115, 1.105, 0.182)), 'f2': ((1.018, 1.165, 0.111), (1.052, 1.100, 0.142), (1.066, 1.035, 0.183)),
          'f3': ((0.978, 1.150, 0.102), (0.998, 1.090, 0.111), (1.006, 1.022, 0.148)), 'f4': ((0.932, 1.150, 0.094), (0.952, 1.100, 0.096), (0.966, 1.045, 0.122)),
          'th': ((0.915, 1.335, 0.106), (1.000, 1.325, 0.169), (1.062, 1.265, 0.230))},
    'R': {'f1': ((-1.045, 1.268, 0.145), (-1.105, 1.205, 0.180), (-1.120, 1.155, 0.217)), 'f2': ((-1.028, 1.212, 0.128), (-1.062, 1.150, 0.157), (-1.075, 1.088, 0.206)),
          'f3': ((-0.990, 1.185, 0.113), (-1.008, 1.115, 0.133), (-1.014, 1.062, 0.168)), 'f4': ((-0.945, 1.175, 0.099), (-0.951, 1.120, 0.115), (-0.955, 1.075, 0.138)),
          'th': ((-0.912, 1.338, 0.116), (-0.985, 1.332, 0.166), (-1.050, 1.308, 0.239))},
}
PALM = (-0.313, -0.204, 0.928)  # the way the left palm faces as made: ahead
DIGITS = [f + p for f in (*FINGERS, 'th') for p in 'ab']

LOCKS = {  # each lock's joints on the man as measured, root to tip: from the scalp, the lip, the chin
    'brdC': ((0.010, 2.120, 0.175), (0.000, 1.960, 0.232), (0.018, 1.790, 0.228), (-0.004, 1.600, 0.222), (0.022, 1.400, 0.236)),
    'brdL': ((0.052, 2.130, 0.150), (0.082, 1.980, 0.196), (0.092, 1.820, 0.206), (0.076, 1.660, 0.206), (0.096, 1.500, 0.196)),
    'brdR': ((-0.054, 2.130, 0.150), (-0.080, 1.970, 0.198), (-0.074, 1.800, 0.208), (-0.096, 1.620, 0.200), (-0.080, 1.440, 0.208)),
    'lipL': ((0.012, 2.188, 0.205), (0.062, 2.125, 0.214), (0.088, 2.000, 0.236), (0.082, 1.860, 0.252)),
    'lipR': ((-0.012, 2.188, 0.205), (-0.064, 2.120, 0.214), (-0.084, 1.985, 0.238), (-0.092, 1.830, 0.250)),
    'forL': ((0.100, 2.375, 0.055), (0.158, 2.215, 0.062), (0.176, 2.050, 0.078), (0.184, 1.880, 0.128), (0.172, 1.700, 0.160)),
    'forR': ((-0.100, 2.375, 0.055), (-0.160, 2.205, 0.064), (-0.172, 2.040, 0.082), (-0.190, 1.860, 0.130), (-0.176, 1.660, 0.158)),
    'sidL': ((0.120, 2.350, -0.040), (0.190, 2.170, -0.070), (0.232, 2.020, -0.095), (0.290, 1.880, -0.245)),
    'sidR': ((-0.120, 2.350, -0.040), (-0.188, 2.180, -0.072), (-0.236, 2.025, -0.100), (-0.282, 1.850, -0.250)),
    'bakL': ((0.070, 2.385, -0.080), (0.132, 2.190, -0.142), (0.140, 1.990, -0.226), (0.122, 1.800, -0.268), (0.156, 1.590, -0.262)),
    'bakR': ((-0.070, 2.385, -0.080), (-0.130, 2.180, -0.144), (-0.128, 1.980, -0.228), (-0.156, 1.780, -0.266), (-0.128, 1.550, -0.258)),
    'bakC': ((0.000, 2.400, -0.085), (0.010, 2.190, -0.164), (-0.016, 1.980, -0.240), (0.018, 1.770, -0.276), (-0.012, 1.520, -0.262)),
}
THICK = {'brd': 0.062, 'lip': 0.034, 'for': 0.050, 'sid': 0.052, 'bak': 0.062}  # a lock's girth where it is thickest

DOLPHIN_J = {  # a dolphin as measured
    'dol': (0.0, 0.27, 0.12), 'dhd': (0.0, 0.265, 0.56), 'beak': (0.0, 0.200, 1.02),
    'fin': ((0.120, 0.150, 0.530), (0.225, 0.085, 0.485), (0.335, 0.005, 0.420)),
}
TAIL_J = ((0.0, 0.290, -0.10), (0.0, 0.300, -0.33), (0.0, 0.280, -0.54), (0.0, 0.255, -0.71), (0.0, 0.225, -0.85), (0.0, 0.195, -1.02))
DTAIL = [f'dt{k}' for k in range(1, 6)]  # (the last of them is the flukes)


def man(p):
    """Places measured on the man, where he stands."""
    return np.asarray(p, float) * (MAN / MEASURED) + [0.0, FOOT, AHEAD]


def man_back(p):
    return (np.asarray(p, float) - [0.0, FOOT, AHEAD]) * (MEASURED / MAN)


def _rolled(s):
    a = np.radians(-ROLL if s == 'L' else ROLL)
    c, n = np.cos(a), np.sin(a)
    return np.array([[c, -n, 0.0], [n, c, 0.0], [0.0, 0.0, 1.0]])


def dolphin(p, s, ways=False):
    """Places (or `ways`: directions) on the dolphin as measured, where the one on the `s` side swims; the right one is the left's looking-glass self."""
    q = np.asarray(p, float) * ([1.0, 1.0, 1.0] if s == 'L' else [-1.0, 1.0, 1.0])
    if ways:
        return q @ _rolled(s).T
    return (q - MIDDLE) @ _rolled(s).T + [SIDE if s == 'L' else -SIDE, HIGH, FORE]


def dolphin_back(p, s):
    q = (np.asarray(p, float) - [SIDE if s == 'L' else -SIDE, HIGH, FORE]) @ _rolled(s) + MIDDLE
    return q * ([1.0, 1.0, 1.0] if s == 'L' else [-1.0, 1.0, 1.0])


def lock_bones(name):
    return [f'{name}{k}' for k in range(1, len(LOCKS[name]))]


def bones(sk):
    """`sk` given every bone."""
    at = lambda n: man(J[n])  # noqa: E731
    sk.bone('root', None, (0.0, 0.0, 0.0))
    sk.bone('shell', 'root', (0.0, SHELL_BOTTOM + 0.10, 0.0), (0.0, SHELL_BOTTOM + 0.35, 0.0))
    sk.bone('hips', 'shell', at('hips'), at('spine'), kin=('legs1', 'legs2'))
    sk.bone('spine', 'hips', at('spine'), at('chest'))
    sk.bone('chest', 'spine', at('chest'), at('neck'))
    sk.bone('neck', 'chest', at('neck'), at('head'), kin=('spine',))
    sk.bone('head', 'neck', at('head'), at('crown'), kin=('chest',))
    sk.bone('jaw', 'head', at('jaw'), at('chin'), kin=('neck', 'chest'))
    sk.bone('legs1', 'hips', at('hips'), at('knee'), kin=('spine', 'shell'))
    sk.bone('legs2', 'legs1', at('knee'), at('sole'), kin=('hips', 'shell'))
    for s, m in (('L', 1.0), ('R', -1.0)):
        side = lambda p, m=m: man(np.asarray(p, float) * [m, 1.0, 1.0])  # noqa: E731
        sk.bone('clav' + s, 'chest', side(J['clav']), side(J['shoulder']), kin=('spine', 'neck', 'head'))
        sk.bone('arm' + s, 'clav' + s, side(J['shoulder']), side(J['elbow']), kin=('chest', 'neck'))
        sk.bone('fore' + s, 'arm' + s, side(J['elbow']), side(J['wrist']))
        sk.bone('hand' + s, 'fore' + s, side(J['wrist']), man(np.mean([HANDS[s][f][0] for f in FINGERS], 0)))
        for f, (a, b, c) in HANDS[s].items():
            sk.bone(f'{f}a{s}', 'hand' + s, man(a), man(b))
            sk.bone(f'{f}b{s}', f'{f}a{s}', man(b), man(c), kin=('hand' + s,))
    for name, joints in LOCKS.items():
        j = man(joints)
        for k, b in enumerate(lock_bones(name)):
            sk.bone(b, 'head' if k == 0 else f'{name}{k}', j[k], j[k + 1], kin=('neck', 'jaw') if k == 0 else ())
    for s in 'LR':
        lay = lambda p, s=s: dolphin(p, s)  # noqa: E731
        sk.bone('dol' + s, 'root', lay(DOLPHIN_J['dol']), lay(DOLPHIN_J['dhd']))
        sk.bone('dhd' + s, 'dol' + s, lay(DOLPHIN_J['dhd']), lay(DOLPHIN_J['beak']))
        for k, b in enumerate(DTAIL):
            sk.bone(b + s, 'dol' + s if k == 0 else DTAIL[k - 1] + s, lay(TAIL_J[k]), lay(TAIL_J[k + 1]))
        a, b, c = DOLPHIN_J['fin']
        sk.bone('dfa' + s, 'dol' + s, lay(a), lay(b))
        sk.bone('dfb' + s, 'dfa' + s, lay(b), lay(c), kin=('dol' + s,))
    return sk
