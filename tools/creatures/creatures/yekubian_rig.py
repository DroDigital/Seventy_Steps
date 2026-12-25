"""
The Yekubian's bones (docs/creature_models/yekubian.md, Phase 18a): where each joint is at rest, and what its trunk's skin rides.

One chain runs along the rest line of its trunk (yekubian_body.py) and parts at the bend, 0.42 m up: `up0`..`up5` go up the raised half to
the neck and carry the `disc`; `hind0`..`hind6` go back along the ground to the cuff of the tail and carry the `fan`'s four ribs. No bend of
the trunk shows a joint: a point of its skin rides the four bones about its place on the line (a cubic B-spline's shares).

Two pairs of its legs serve as arms, on the raised half: `R`, `L` (the front pair: it rakes and clasps) and `R2`, `L2` (it carries the `box`);
each an upper joint `arm`, a `fore`, a `hand`, its three claws `dig` and its `thumb`. Six pairs behind the bend walk, `L0`..`L5`, `R0`..`R5`
from the front: a `leg` to the knee and a `shin` to the claw. Round the neck fourteen spikes of two joints, `spk` and `spt`; round the disc
twelve bones of cilia, `cil`. The comb, and the orifice, have none: they are shapes of the skin (yekubian_morphs.py). Its left is +x, it
faces +z; metres.
"""

from __future__ import annotations

from math import cos, pi, sin

import numpy as np

import yekubian_body as made

UPS, HINDS = 6, 7
BASE, NECK, CUFF = 1.42, 0.30, 3.08  # places down the line (metres from the disc's face): the bend, the neck behind the disc, the tail's end
S_UP = np.linspace(BASE, NECK, UPS + 1)
S_HIND = np.linspace(BASE, CUFF, HINDS + 1)
UP = [f'up{i}' for i in range(UPS)]
HIND = [f'hind{i}' for i in range(HINDS)]
CHAIN = HIND[::-1] + UP  # from the tail to the neck
MIDS = np.concatenate([(0.5 * (S_HIND[:-1] + S_HIND[1:]))[::-1], 0.5 * (S_UP[:-1] + S_UP[1:])])
DISC_AT = 0.26  # what the disc turns about, that far behind its face
DISC_ON = (0.36, 0.17)  # the skin's way from the neck to the disc: from the neck's alone to the disc's alone

FANS = ('fanL1', 'fanL0', 'fanR0', 'fanR1')
FAN_AT, FAN_WAY = 3.02, (44.0, 15.0, -15.0, -44.0)  # what the ribs open about, and the way each lies, degrees round to its left
FAN_ON = (3.06, 3.24)

ARMS = ('R', 'L', 'R2', 'L2')
ARM_S = {'': 0.60, '2': 0.90}  # where each pair of arms leaves the raised half
SHOULDER = {'': (0.200, -0.095), '2': (0.205, -0.100)}  # its joint there: out to its side, toward its back
ELBOW = {'': (0.392, 0.962, 0.352), '2': (0.372, 0.668, 0.226)}  # the left's joints as it stands: left, up, ahead
WRIST = {'': (0.302, 1.120, 0.655), '2': (0.262, 0.735, 0.520)}

PAIRS = 6
LEGS = tuple(f'{side}{i}' for i in range(PAIRS) for side in 'LR')
LEG_S = (1.52, 1.77, 2.02, 2.27, 2.51, 2.74)  # where each pair of legs leaves the trunk
HIP = ((0.215, -0.085), (0.222, -0.075), (0.218, -0.075), (0.205, -0.070), (0.188, -0.065), (0.176, -0.060))  # its joint there: out, toward the back
KNEE = (0.408, 0.418, 0.412, 0.398, 0.380, 0.365)  # the left's knee: out,
KNEE_UP = (0.405, 0.418, 0.410, 0.402, 0.392, 0.380)  # and up
CLAW = (0.530, 0.548, 0.540, 0.525, 0.500, 0.480)  # and its claw on the ground: out,
SPLAY = (0.075, 0.035, 0.005, -0.020, -0.045, -0.075)  # and so far ahead of its hip (the knee half that)
ODD = {'R0': (0.012, -0.020), 'L1': (-0.010, 0.014), 'R2': (-0.014, 0.018), 'L3': (0.012, -0.016), 'R4': (0.010, 0.016), 'L5': (-0.008, -0.014)}
#  so that no pair stands like a mirror: the claw further out, and further ahead

SPIKES = 14
SPIKE_S = 0.310  # the ring of spikes about the neck
SPIKE = 0.47  # how long one is
CILS = 12
CIL_S = 0.028  # the ring of the cilia, just behind the disc's rim


def sign(s):
    return 1.0 if s[0] == 'L' else -1.0


def at(s, a=0.0, b=0.0):
    """The point at a place on the trunk: down the line, to its left, toward its back."""
    return made.place(np.array([float(s)]), np.array([a]), np.array([b]))[0]


def arm(s):
    """An arm's joints as it stands: shoulder, elbow, wrist."""
    k, x = s[1:], sign(s)
    out, back = SHOULDER[k]
    m = np.array([x, 1.0, 1.0])
    return at(ARM_S[k], x * out, back), np.asarray(ELBOW[k]) * m, np.asarray(WRIST[k]) * m


def leg(s):
    """A leg's joints as it stands: hip, knee, and the claw's point on the ground."""
    i, x = int(s[1:]), sign(s)
    hip = at(LEG_S[i], x * HIP[i][0], HIP[i][1])
    out, ahead = ODD.get(s, (0.0, 0.0))
    knee = np.array([x * (KNEE[i] + 0.4 * out), KNEE_UP[i], hip[2] + 0.5 * SPLAY[i] + 0.5 * ahead])
    return hip, knee, np.array([x * (CLAW[i] + out), 0.0, hip[2] + SPLAY[i] + ahead])


def carrier(s):
    """The trunk's bone whose stretch of the line holds the place `s`."""
    if s <= BASE:
        return UP[int(np.clip(np.searchsorted(-S_UP, -s, side='right') - 1, 0, UPS - 1))]
    return HIND[int(np.clip(np.searchsorted(S_HIND, s, side='right') - 1, 0, HINDS - 1))]


def around(k):
    """The way round the neck a spike stands, radians from its left over its back."""
    return 2 * pi * (k + 0.5) / SPIKES


def spike(k):
    """A spike's rest line: its root under the skin, its middle joint, its point; long, and bending back from the root."""
    c, t, back = made.rest().at(np.array([SPIKE_S]))
    c, t, back = c[0], t[0], back[0]
    w = around(k)
    out = np.array([cos(w), 0.0, 0.0]) + sin(w) * back
    under = 0.5 - 0.5 * sin(w)  # (0 on its back, 1 under its throat: those lie back further, clear of the disc's rim)
    lean = np.radians(-6.0 + 46.0 * under)
    long = SPIKE * (1.0 - 0.26 * under + 0.05 * sin(3.1 * k + 0.7))
    root = c + out * 0.150
    way = lambda a: cos(a) * out + sin(a) * t  # noqa: E731
    mid = root + 0.5 * long * way(lean)
    return root, mid, mid + 0.5 * long * way(lean + 0.36)


def rim(w):
    """The disc's rim at the way round `w` (radians from its left over its top): the point, and the way out from the disc's middle."""
    c, t, back = made.rest().at(np.array([CIL_S]))
    c, back = c[0], back[0]
    out = np.array([0.268 * cos(w), 0.0, 0.0]) + 0.292 * sin(w) * back
    return c + out, out / np.linalg.norm(out), -t[0]


def cil(j):
    """A bone of the cilia: its root in the rim, its end out past it and a little ahead."""
    p, out, ahead = rim(2 * pi * (j + 0.5) / CILS)
    return p - 0.02 * out, p + 0.15 * (0.90 * out + 0.44 * ahead)


def fan(j):
    a = np.radians(FAN_WAY[j])
    c, t, _ = made.rest().at(np.array([FAN_AT]))
    d = cos(a) * t[0] + sin(a) * np.array([1.0, 0.0, 0.0])
    return c[0], c[0] + 0.5 * d


def bones(sk):
    """The skeleton filled: parents before children."""
    sk.bone('root', None, at(BASE))
    for names, s, other in ((UP, S_UP, HIND), (HIND, S_HIND, UP)):
        for i, name in enumerate(names):
            near = names[max(0, i - 3):i]  # (so thick a body is one with itself a good way along: a bend's own fold is no fault)
            if other[0] in sk.names and i < 3:
                near = near + other[:3 - i]
            sk.bone(name, 'root' if i == 0 else names[i - 1], at(s[i]), at(s[i + 1]), kin=near)
    sk.bone('disc', UP[-1], at(DISC_AT), at(0.0), kin=UP[-3:])
    for j, name in enumerate(FANS):
        sk.bone(name, HIND[-1], *fan(j), kin=HIND[-3:])
    for s in ARMS:
        shoulder, elbow, wrist = arm(s)
        k = UP.index(carrier(ARM_S[s[1:]]))
        near = UP[max(0, k - 2):k + 3]
        sk.bone('arm' + s, UP[k], shoulder, elbow, kin=near)
        sk.bone('fore' + s, 'arm' + s, elbow, wrist, kin=())
    for s in LEGS:
        hip, knee, claw = leg(s)
        k = HIND.index(carrier(LEG_S[int(s[1:])]))
        near = HIND[max(0, k - 2):k + 3] + (UP[:1] if k < 2 else [])
        sk.bone('leg' + s, HIND[k], hip, knee, kin=near)
        sk.bone('shin' + s, 'leg' + s, knee, claw, kin=near)
    for k in range(SPIKES):
        root, mid, end = spike(k)
        sk.bone(f'spk{k}', UP[-1], root, mid, kin=(UP[-2], 'disc'))
        sk.bone(f'spt{k}', f'spk{k}', mid, end, kin=(UP[-1],))
    for j in range(CILS):
        sk.bone(f'cil{j}', 'disc', *cil(j), kin=(UP[-1],))
    return sk


def _spread(x):
    """A smooth hump two bones wide each way (a cubic B-spline's)."""
    x = np.abs(x)
    return np.where(x < 1, 2 / 3 - x * x + 0.5 * x ** 3, np.where(x < 2, (2 - x) ** 3 / 6, 0.0))


def trunk_shares(names, s, a):
    """What carries points of the trunk, by their places down the line and to its left: (N, bones)."""
    s, a = np.asarray(s, float), np.asarray(a, float)
    w = np.zeros((len(s), len(names)))
    rows = np.arange(len(s))
    n = len(CHAIN)
    x = np.interp(-s, np.concatenate([[-MIDS[0] - (MIDS[0] - MIDS[1])], -MIDS, [-MIDS[-1] + (MIDS[-2] - MIDS[-1])]]), np.arange(-1, n + 1))
    for k in range(-2, n + 2):  # (what would ride a bone past either end rides the end)
        w[rows, names.index(CHAIN[min(max(k, 0), n - 1)])] += _spread(x - k)
    face = made.smooth(*DISC_ON, s)
    ribs = made.smooth(*FAN_ON, s)
    w *= (1.0 - face - ribs)[:, None]
    w[:, names.index('disc')] += face
    way = np.degrees(np.arctan2(a, np.maximum(s - FAN_AT, 0.05)))
    order = np.argsort(FAN_WAY)
    spot = np.interp(way, np.asarray(FAN_WAY)[order], np.arange(len(FANS)))
    for i, j in enumerate(order):
        w[:, names.index(FANS[j])] += ribs * np.clip(1.0 - np.abs(spot - i), 0.0, 1.0)
    return w
