"""
The shantak's joints and its skeleton (docs/creature_models/shantak.md), read on the body as Tripo AI made it, and the growing of its
wings. The body was generated standing, its wings half open and raised, 4.2 m across for a crown at 3.22 m: a bird's proportions for a
thing that must carry a body "larger than elephants" in the air. So each wing is grown here about its own root, eased in over the
shoulder and the flank it hangs from: longer than deep, and let down a little, so that its wrists stand under the crown (`grow`). The
same growing is laid on the joints, so the skeleton is the grown body's. The trunk is four bones, the neck four, the head with its jaw,
its lips' corners and its ears; each wing a shoulder blade, an arm, a forearm, four fingers of two joints and the sail along the flank;
each leg a thigh, a shin, a shank, the foot, three toes ahead and one behind; the tail six. Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

from region_skin import smooth
from rig import Skeleton

GROWN = 3.22  # the ears' points (data/bodies.ts: H)
ROOT = np.array([0.34, 2.08, 0.42])  # the left wing's root: its shoulder
_T = np.array([0.0, 0.84, 0.58])
AXIS = _T / np.linalg.norm(_T)  # along the trunk, from the hips toward the neck: a wing beats about it
FRONT = np.array([0.0, -AXIS[2], AXIS[1]])  # out of its breast: a wing beats down toward it
LONG, DEEP, THICK = 1.82, 1.46, 1.3  # how much a wing is grown: out along the arm, down the web, through it
DROP = 0.26  # and how far it is let down, for each metre out
EASE = 0.45  # metres out from the flank over which the growing comes in


def out(p):
    """How far out of the flank each point stands on a wing (metres; under nought, no wing's)."""
    p = np.asarray(p, float)
    side = np.abs(p[..., 0])
    front = (p - ROOT) @ FRONT
    return np.minimum((side - ROOT[0]) * 0.924 - (front - 0.05) * 0.383, (side - 0.25) * 1.5)


def grow(p):
    """Points of the body as made, where the grown wings carry them."""
    p = np.asarray(p, float)
    side = np.where(p[..., 0] < 0, -1.0, 1.0)
    a = np.abs(p[..., 0]) - ROOT[0]
    b, g = (p - ROOT) @ AXIS, (p - ROOT) @ FRONT
    t = smooth(0.0, EASE, out(p))
    a2 = a * (1.0 + t * (LONG - 1.0))
    b2 = b * (1.0 + t * (DEEP - 1.0)) - t * DROP * a
    g2 = g * (1.0 + t * (THICK - 1.0))
    q = ROOT * [0.0, 1.0, 1.0] + b2[..., None] * AXIS + g2[..., None] * FRONT
    q[..., 0] = side * (ROOT[0] + a2)
    return q


MADE = {  # its joints on the body as made, metres (the left side's: the right mirrors it to a centimetre)
    'hips': (0.0, 1.22, 0.28), 'spine': (0.0, 1.5, 0.5), 'chest': (0.0, 1.78, 0.7),
    'neck1': (0.0, 2.06, 0.86), 'neck2': (0.0, 2.28, 0.92), 'neck3': (0.0, 2.48, 0.95), 'neck4': (0.0, 2.68, 0.98), 'head': (0.0, 2.85, 1.12),
    'crown': (0.0, 3.02, 1.36), 'jaw': (0.0, 2.755, 1.25), 'chin': (0.0, 2.42, 1.52), 'muzzle': (0.0, 2.66, 1.73),
    'lip': (0.07, 2.69, 1.39), 'lipEnd': (0.075, 2.66, 1.55), 'ear': (0.095, 3.0, 1.27), 'earTip': (0.115, 3.22, 1.21),
    'hip': (0.24, 1.26, 0.3), 'knee': (0.36, 1.06, 0.6), 'hock': (0.285, 0.62, 0.06), 'ankle': (0.28, 0.22, 0.17), 'pad': (0.29, 0.06, 0.36),
    'toes': (((0.21, 0.09, 0.4), (0.155, 0.02, 0.62)), ((0.335, 0.11, 0.41), (0.385, 0.0, 0.72)), ((0.4, 0.09, 0.37), (0.525, 0.02, 0.52)),
             ((0.25, 0.23, 0.1), (0.25, 0.38, -0.06))),  # the inner, the middle and the outer ahead, and the one behind
    'scap': (0.16, 1.98, 0.62), 'shoulder': (0.36, 2.08, 0.42), 'elbow': (0.74, 2.2, 0.22), 'wrist': (1.24, 2.82, 0.46),
    'fingers': (((1.6, 2.9, 0.32), (1.97, 2.94, 0.19)), ((1.7, 2.42, -0.13), (2.08, 2.13, -0.37)), ((1.52, 2.2, -0.12), (1.84, 1.68, -0.39)),
                ((1.15, 2.0, -0.1), (1.1, 1.23, -0.28))),
    'sail': ((0.68, 1.95, 0.1), (0.54, 1.17, -0.16)),
    'tail': ((0.0, 1.08, -0.02), (0.0, 0.97, -0.32), (0.0, 0.86, -0.62), (0.0, 0.73, -0.92), (0.0, 0.59, -1.2), (0.0, 0.44, -1.46), (0.0, 0.25, -1.74)),
}


def _grown(v):
    return tuple(_grown(x) for x in v) if isinstance(v[0], tuple) else tuple(float(x) for x in grow(np.array(v)))


J = {k: _grown(v) for k, v in MADE.items()}  # the same on the grown body: the skeleton's
SIDES = 'LR'
NECK = ['neck1', 'neck2', 'neck3', 'neck4']
TAIL = [f'tail{k}' for k in range(1, 7)]
FINGERS = (1, 2, 3, 4)


def wing(s):
    """The bones of one wing, from its shoulder blade out."""
    return ['scap' + s, f'wing{s}1', f'wing{s}2'] + [f'web{s}{k}{e}' for k in FINGERS for e in ('', 't')] + ['sail' + s]


def leg(s):
    return ['thigh' + s, 'shin' + s, 'shank' + s, 'foot' + s] + [f'toe{s}{k}' for k in (1, 2, 3, 4)]


def side_of(v, s):
    """A joint of the left side, or its fellow on the right."""
    return tuple(np.multiply(v, (1.0 if s == 'L' else -1.0, 1.0, 1.0)))


def skeleton(joints=None) -> Skeleton:
    j = joints or J
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    sk.bone('hips', 'root', j['hips'], j['spine'])
    sk.bone('spine', 'hips', j['spine'], j['chest'])
    sk.bone('chest', 'spine', j['chest'], j['neck1'])
    chain = NECK + ['head']
    for k, name in enumerate(NECK):
        sk.bone(name, 'chest' if k == 0 else chain[k - 1], j[name], j[chain[k + 1]])
    sk.bone('head', 'neck4', j['head'], j['muzzle'])
    sk.bone('jaw', 'head', j['jaw'], j['chin'])
    for s in SIDES:
        sk.bone('lip' + s, 'head', side_of(j['lip'], s), side_of(j['lipEnd'], s))
        sk.bone('ear' + s, 'head', side_of(j['ear'], s), side_of(j['earTip'], s))
    for s in SIDES:
        at = lambda v: side_of(v, s)  # noqa: E731,B023
        sk.bone('scap' + s, 'chest', at(j['scap']), at(j['shoulder']))
        sk.bone(f'wing{s}1', 'scap' + s, at(j['shoulder']), at(j['elbow']))
        sk.bone(f'wing{s}2', f'wing{s}1', at(j['elbow']), at(j['wrist']))
        for k, (mid, tip) in zip(FINGERS, j['fingers']):
            sk.bone(f'web{s}{k}', f'wing{s}2', at(j['wrist']), at(mid))
            sk.bone(f'web{s}{k}t', f'web{s}{k}', at(mid), at(tip))
        sk.bone('sail' + s, f'wing{s}1', at(j['sail'][0]), at(j['sail'][1]))
    for s in SIDES:
        at = lambda v: side_of(v, s)  # noqa: E731,B023
        sk.bone('thigh' + s, 'hips', at(j['hip']), at(j['knee']))
        sk.bone('shin' + s, 'thigh' + s, at(j['knee']), at(j['hock']))
        sk.bone('shank' + s, 'shin' + s, at(j['hock']), at(j['ankle']))
        sk.bone('foot' + s, 'shank' + s, at(j['ankle']), at(j['pad']))
        for k, (base, tip) in zip((1, 2, 3, 4), j['toes']):
            sk.bone(f'toe{s}{k}', 'foot' + s, at(base), at(tip))
    for k, name in enumerate(TAIL):
        sk.bone(name, 'hips' if k == 0 else TAIL[k - 1], j['tail'][k], j['tail'][k + 1])
    return sk
