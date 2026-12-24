"""
Nasht and Kaman-Thah as laid out (docs/creature_models/nasht_kaman_thah.md, Phase 21c): "the bearded priests Nasht and Kaman-Thah", two men in one
body, shoulder to shoulder and half a step apart front to back. Each man was measured in a frame of his own, his feet on the ground and his middle at
nought; `put` carries that frame to where he stands. Here are both frames' joints, the names of the bones (each man's
under a letter of his own: `n_` Nasht's, `k_` Kaman-Thah's), and the columns their robes hang on.

Their left is +x, they face +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import drape

MEN = ('n', 'k')
STANDS = {'n': (0.405, 0.0, -0.085), 'k': (-0.365, 0.0, 0.075)}  # where each one's middle is
FACES = {'n': -6.0, 'k': 7.0}  # degrees he is turned toward the other as he is carried (at rest both look straight ahead)
CROWN_AT = {'n': (0.0, 1.728, 0.045), 'k': (-0.002, 1.690, 0.057)}  # the middle of the pshent's brim, on the brow
CROWN_SIZE = {'n': 1.05, 'k': 1.09}  # one crown, made to each man's head
CROWN_TILT = {'n': -7.0, 'k': -5.0}  # degrees, worn a little back

J = {  # joints at rest, the left side's and the middle's, in each man's own frame
    'n': {'hips': (0.0, 0.950, -0.010), 'spine': (0.0, 1.100, -0.012), 'chest': (0.0, 1.250, -0.015), 'neck': (0.0, 1.470, -0.035), 'head': (0.0, 1.600, 0.012),
          'crown': (0.0, 1.800, 0.045), 'jaw': (0.0, 1.628, 0.045), 'chin': (0.0, 1.520, 0.125), 'beard': ((0.0, 1.505, 0.115), (0.0, 1.400, 0.135), (0.0, 1.285, 0.150)),
          'clav': (0.045, 1.445, -0.030), 'shoulder': (0.158, 1.415, -0.022), 'elbow': (0.226, 1.130, -0.040), 'wrist': (0.243, 0.880, 0.012), 'knuckle': (0.250, 0.775, 0.028),
          'fa': ((0.250, 0.775, 0.045), (0.247, 0.725, 0.050), (0.236, 0.672, 0.050)), 'fb': ((0.252, 0.775, 0.008), (0.250, 0.730, 0.008), (0.240, 0.685, 0.008)),
          'th': ((0.222, 0.830, 0.048), (0.196, 0.750, 0.062)), 'cuff': (0.240, 0.875, 0.000),
          'thigh': (0.085, 0.915, -0.015), 'knee': (0.092, 0.500, 0.000), 'ankle': (0.094, 0.092, -0.078), 'ball': (0.108, 0.022, 0.045), 'toe': (0.112, 0.014, 0.105)},
    'k': {'hips': (0.0, 0.930, 0.010), 'spine': (0.0, 1.080, 0.012), 'chest': (0.0, 1.225, 0.005), 'neck': (0.0, 1.440, 0.000), 'head': (0.0, 1.560, 0.028),
          'crown': (0.0, 1.757, 0.055), 'jaw': (0.0, 1.590, 0.060), 'chin': (0.0, 1.500, 0.145), 'beard': ((0.0, 1.560, 0.130), (0.0, 1.480, 0.150)),
          'clav': (0.055, 1.415, -0.010), 'shoulder': (0.200, 1.380, -0.018), 'elbow': (0.303, 1.110, -0.045), 'wrist': (0.340, 0.880, 0.010), 'knuckle': (0.350, 0.775, 0.022),
          'fa': ((0.350, 0.775, 0.040), (0.346, 0.722, 0.044), (0.332, 0.668, 0.044)), 'fb': ((0.352, 0.775, 0.002), (0.350, 0.728, 0.000), (0.338, 0.682, 0.000)),
          'th': ((0.320, 0.830, 0.044), (0.293, 0.752, 0.062)), 'cuff': (0.330, 0.880, -0.010),
          'thigh': (0.110, 0.895, 0.010), 'knee': (0.125, 0.490, 0.015), 'ankle': (0.139, 0.092, -0.017), 'ball': (0.165, 0.024, 0.075), 'toe': (0.178, 0.014, 0.135)},
}

# the skirts of each robe, measured on it: a height and the half breadths across and along, from the girdle to the hem (drape.py)
ROWS = {'n': [(0.960, 0.175, 0.142), (0.600, 0.198, 0.155), (0.300, 0.192, 0.158), (0.045, 0.192, 0.158)],
        'k': [(0.940, 0.240, 0.190), (0.600, 0.272, 0.206), (0.300, 0.285, 0.212), (0.045, 0.282, 0.208)]}
ROBE_Z = {'n': -0.008, 'k': 0.012}  # the middle of the skirts, from before to behind
TOP = {'n': 0.960, 'k': 0.940}
HEM = 0.045

SIDES = {'L': np.array([1.0, 1.0, 1.0]), 'R': np.array([-1.0, 1.0, 1.0])}
COLUMNS = drape.NAMES


def put(m, p):
    """Places in man `m`'s own frame, where he stands."""
    return np.asarray(p, float) + STANDS[m]


def back(m, p):
    """Places where he stands, in his own frame."""
    return np.asarray(p, float) - STANDS[m]


def side(m, name, s):
    """A joint of man `m` on side `s`, in his own frame."""
    return np.asarray(J[m][name], float) * SIDES[s]


def digit(m, name, s):
    return [np.asarray(p, float) * SIDES[s] for p in J[m][name]]


def tails(m):
    """The robe's columns, each from the hips to the hem in his own frame: (name, head, tail)."""
    return [(f'{m}_{n}', a, b) for n, a, b in drape.tails(ROWS[m], ROBE_Z[m], TOP[m], HEM)]


def beards(m):
    return [f'{m}_beard{k + 1}' for k in range(len(J[m]['beard']) - 1)]


def robe(m):
    """Every bone of his robe's skirts."""
    return [f'{m}_{b}' for b in drape.BONES]


def hand(m, s):
    return [f'{m}_{b}{s}' for b in ('hand', 'fa1', 'fa2', 'fb1', 'fb2', 'th')]


def bones(sk):
    """Both men's bones on one root."""
    sk.bone('root', None, (0, 0, 0))
    for m in MEN:
        _man(sk, m)
    return sk


def _man(sk, m):
    at = lambda name: put(m, J[m][name])  # noqa: E731
    b = lambda name: f'{m}_{name}'  # noqa: E731
    sk.bone(b('root'), 'root', put(m, (0, 0, 0)))
    sk.bone(b('hips'), b('root'), at('hips'), at('spine'))
    sk.bone(b('spine'), b('hips'), at('spine'), at('chest'), kin=(b('chest'),))
    sk.bone(b('chest'), b('spine'), at('chest'), at('neck'), kin=(b('hips'),))
    sk.bone(b('neck'), b('chest'), at('neck'), at('head'))
    sk.bone(b('head'), b('neck'), at('head'), at('crown'), kin=(b('chest'),))
    sk.bone(b('crown'), b('head'), put(m, CROWN_AT[m]), put(m, np.asarray(CROWN_AT[m]) + [0.0, 0.30, -0.02]))  # (it sits on his brow: it nods a little after him)
    sk.bone(b('jaw'), b('head'), at('jaw'), at('chin'), kin=(b('neck'), b('chest')))
    up, line = b('jaw'), [put(m, p) for p in J[m]['beard']]
    for k, name in enumerate(beards(m)):  # (it lies on his breast)
        sk.bone(name, up, line[k], line[k + 1], kin=(b('chest'), b('neck'), b('head'), b('spine')))
        up = name
    for s in 'LR':
        o = 'R' if s == 'L' else 'L'
        j = lambda name, s=s: put(m, side(m, name, s))  # noqa: E731
        sleeved = tuple(f'{m}_{n}{o}' for n in ('fore', 'sleeve', 'hand', 'fa1', 'fa2', 'fb1', 'fb2', 'th'))  # (each hand is kept in the other's sleeve)
        sk.bone(b('clav' + s), b('chest'), j('clav'), j('shoulder'), kin=(b('neck'), b('spine')))
        sk.bone(b('arm' + s), b('clav' + s), j('shoulder'), j('elbow'), kin=(b('chest'),))
        sk.bone(b('fore' + s), b('arm' + s), j('elbow'), j('wrist'), kin=sleeved)
        sk.bone(b('sleeve' + s), b('fore' + s), put(m, side(m, 'elbow', s) * 0.45 + side(m, 'cuff', s) * 0.55), j('cuff'), kin=(b('hand' + s), *sleeved, *hand(m, s)))
        sk.bone(b('hand' + s), b('fore' + s), j('wrist'), j('knuckle'), kin=sleeved)
        for f in ('fa', 'fb'):
            p = [put(m, v) for v in digit(m, f, s)]
            sk.bone(f'{m}_{f}1{s}', b('hand' + s), p[0], p[1], kin=(b('fore' + s), *sleeved))
            sk.bone(f'{m}_{f}2{s}', f'{m}_{f}1{s}', p[1], p[2], kin=(b('hand' + s), *sleeved))
        p = [put(m, v) for v in digit(m, 'th', s)]
        sk.bone(b('th' + s), b('hand' + s), p[0], p[1], kin=(b('fore' + s), *sleeved))
    legs = tuple(b(f'{n}{s}') for n in ('thigh', 'shin', 'foot', 'toe') for s in 'LR')
    for name, head, tail in tails(m):
        fold = head + (tail - head) * biped.FOLD
        sk.bone(name, b('hips'), put(m, head), put(m, fold), kin=(*legs, b('spine')))
        sk.bone(name + '2', name, put(m, fold), put(m, tail), kin=legs)
    for s in 'LR':
        j = lambda name, s=s: put(m, side(m, name, s))  # noqa: E731
        sk.bone(b('thigh' + s), b('hips'), j('thigh'), j('knee'), kin=(b('spine'),))
        sk.bone(b('shin' + s), b('thigh' + s), j('knee'), j('ankle'), kin=(b('hips'),))
        sk.bone(b('foot' + s), b('shin' + s), j('ankle'), j('ball'))
        sk.bone(b('toe' + s), b('foot' + s), j('ball'), j('toe'), kin=(b('shin' + s),))
