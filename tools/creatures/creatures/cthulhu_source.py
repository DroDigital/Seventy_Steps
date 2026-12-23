"""
Cthulhu's flesh as Tripo AI made it (docs/creature_models/cthulhu.md, "Tripo"): the body `a5`, not rigged, made from three views of the
concept drawn for him: a hunched mountain with a ridge of plates down its back, the head hung low before it, twelve blunt root-ends where
his feelers go, long arms and great clawed hands and feet. It is brought here to the size of the sheet: thirty-two metres to the hump as it
stands, so that he comes to forty when he draws himself up. Its root-ends are named to be cut, for the feelers that take their place
(cthulhu_limbs.py). Every place on it is given in the download's own size (one, floor to hump). Left +x, ahead +z; metres.
"""

from __future__ import annotations

import numpy as np

import tripo

ID = 'cthulhu'
S = 32.0  # metres to the download's one
AHEAD = 0.04  # and how far it is set forward, in that size: his feet about his middle

# --- the joints, read off it (its left side; the right is its mirror) ---
SPINE = {'hips': (0.0, 0.430, -0.150), 'spine1': (0.0, 0.525, -0.125), 'spine2': (0.0, 0.640, -0.105), 'chest': (0.0, 0.755, -0.070),
         'neck': (0.0, 0.810, 0.015), 'head': (0.0, 0.785, 0.110)}
SNOUT = (0.0, 0.725, 0.285)
CROWN = (0.0, 0.930, 0.070)  # where the mantle goes over into the hump
ARM = {'clav': (0.070, 0.800, -0.040), 'arm': (0.180, 0.790, -0.012), 'fore': (0.283, 0.560, -0.006), 'hand': (0.350, 0.358, 0.116)}
DIGITS = (  # each from its root over its knuckle to its claw's tip: the thumb, then from the foremost out
    ((0.300, 0.312, 0.172), (0.248, 0.255, 0.200), (0.262, 0.170, 0.205)),
    ((0.345, 0.305, 0.195), (0.338, 0.225, 0.236), (0.301, 0.108, 0.221)),
    ((0.373, 0.300, 0.168), (0.386, 0.215, 0.192), (0.335, 0.090, 0.163)),
    ((0.390, 0.300, 0.135), (0.417, 0.215, 0.129), (0.392, 0.125, 0.128)),
    ((0.378, 0.300, 0.108), (0.400, 0.215, 0.094), (0.374, 0.150, 0.087)),
)
LEG = {'thigh': (0.095, 0.435, -0.150), 'shin': (0.166, 0.330, -0.030), 'foot': (0.163, 0.150, -0.165), 'ball': (0.195, 0.045, -0.050)}
TOES = (((0.112, 0.050, -0.085), (0.078, 0.008, -0.022)), ((0.160, 0.050, 0.010), (0.153, 0.008, 0.112)),
        ((0.225, 0.050, 0.005), (0.269, 0.008, 0.112)), ((0.272, 0.045, -0.030), (0.343, 0.008, 0.042)))

# --- the face ---
EYES = {  # three a side, sunk under the brow where Tripo AI put his own: the place on the skin each looks out of, and its ball's radius
    '1': ((0.0595, 0.7500, 0.2475), 0.0175), '2': ((0.0440, 0.7310, 0.2700), 0.0135), '3': ((0.0710, 0.7335, 0.2215), 0.0135),
}
LOOKS = {'1': (0.68, -0.28, 0.68), '2': (0.56, -0.30, 0.78), '3': (0.80, -0.28, 0.54)}
SUNK = 0.90  # how far in from the skin a ball's middle lies, in its radius
BROW = (((0.0260, 0.7590, 0.2860), (0.0640, 0.7730, 0.2580), (0.0890, 0.7700, 0.2140)), 0.0085)  # the ridge that overhangs them: its line, and how thick it is
MUZZLE = ((0.0, 0.7100, 0.2180), (0.0830, 0.0300, 0.0640))  # the flesh the feelers grow from: its middle and half its size
ENDS = (0.7050, 0.1500, 0.1250)  # what is cut of its own root-ends: below this height, ahead of this, within this of the middle

_MADE = {}


def grown(q):
    """A point of the download where the model has it."""
    return (np.asarray(q, float) + [0.0, 0.0, AHEAD]) * S


def sided(q, s):
    """A place given for the left side, on side `s`."""
    return grown(np.asarray(q, float) * ([1.0, 1.0, 1.0] if s == 'L' else [-1.0, 1.0, 1.0]))


def eye(s, k):
    """An eye's ball: its middle, its radius and the way it looks."""
    c, r = EYES[k]
    v = np.array(LOOKS[k]) * ([1.0, 1.0, 1.0] if s == 'L' else [-1.0, 1.0, 1.0])
    v = v / np.linalg.norm(v)
    return sided(c, s) - SUNK * r * S * v, r * S, v


def eyes():
    """[(name, its middle, its radius, the way it looks)]."""
    return [(s + k, *eye(s, k)) for s in 'LR' for k in EYES]


def made():
    """The download at the model's size, its texture with it (tripo.Body)."""
    if 'body' not in _MADE:
        b = tripo.Body(ID, 1.0)
        b.P = grown(b.P / b.k)
        b.k = S
        _MADE['body'] = b
    return _MADE['body']
