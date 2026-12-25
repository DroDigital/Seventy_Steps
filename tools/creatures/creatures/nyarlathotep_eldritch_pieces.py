"""
The Crawling Chaos's pieces, as Tripo AI made them, and where each is laid (docs/creature_models/nyarlathotep.md, Phase 20e; shells.py): the torn wet robe
with a hollow where a head would be; one man's arm ten times over, drawn out long, half of them with a finger too many and half with one too few; the front
of that hand twelve times under the hem; and the Pharaoh's face and crown, which it has taken off. Faces +z, its left +x; metres.
"""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np

import nyarlathotep_arm as arm
import nyarlathotep_pieces as man
from nyarlathotep_wires import fewer
from shells import Piece, Pieces, smooth

TALL = 4.90  # metres to one of the robe as generated, up
MID = 0.018  # (its middle, as generated)
_Y = (0.00, 0.06, 0.25, 0.45, 0.62, 0.78, 0.90, 1.00)
_ACROSS = (2.35, 2.95, 3.25, 3.55, 3.80, 4.05, 4.10, 4.10)  # and how wide one of it is there: tall for what it was made
_ALONG = (2.25, 2.85, 3.15, 3.45, 3.75, 4.00, 4.05, 4.05)
BACK = -0.030

# -- the pieces -----------------------------------------------------------------------------------------------------------------------------------


def _robe(g, f):
    return np.maximum(f, 0.004 - g[:, 1])


def _between(a, b, y):
    """The plane between two fingers: where it is across the hand at a height up it."""
    p, q = (arm.JOINTS[n] for n in (a, b))
    return np.interp(y, (p[:, 1] + q[:, 1]) / 2, (p[:, 0] + q[:, 0]) / 2)


def _whole(g, f):
    return np.maximum(f, 0.012 - g[:, 1])


def _short(g, f):
    """The arm with one finger too few, and the skin gone over where it was."""
    x, y, _ = g.T
    ring = np.maximum(np.maximum(_between('mi', 'ri', y) - x, x - _between('ri', 'pi', y)), 0.806 - y)
    return np.maximum(_whole(g, f), -ring)


def _digit(g, f):
    x, y, _ = g.T
    return np.maximum(np.maximum(f, x - _between('in', 'mi', y)), np.maximum(0.800 - y, -0.080 - x))


def _creeps(g, f):
    return np.maximum(f, 0.690 - g[:, 1])


_HAND = lambda P: [(np.array([0.03, 0.86, 0.0]), 1.6, smooth(0.66, 0.74, P[:, 1]))]  # noqa: E731
PIECES = Pieces('nyarlathotep_eldritch', {
    'robe': Piece('nyarlathotep_robe2', 0.0060, 0.0, _robe, (6300, 3000, 1250), None,
                  lambda P: [(np.array([MID, 0.845, 0.08]), 1.5, smooth(0.66, 0.72, P[:, 1]) * smooth(-0.02, 0.03, P[:, 2]))], far=fewer),
    'arm': Piece('nyarlathotep_arm', 0.0050, 0.0, _whole, (570, 270, 140), None, _HAND),
    'short': Piece('nyarlathotep_arm', 0.0050, 0.0, _short, (540, 260, 132), None, _HAND),
    'digit': Piece('nyarlathotep_arm', 0.0030, 0.0, _digit, (64, 34, 16)),
    'creeps': Piece('nyarlathotep_arm', 0.0050, 0.0, _creeps, (170, 76, 34)),
    'mask': Piece('nyarlathotep_head', 0.0085, 0.0, man._mask, (1250, 560, 190), None,
                  lambda P: [(np.array([0.0, 0.52, 0.28]), 1.7, smooth(0.05, 0.16, P[:, 2]) * smooth(0.80, 0.70, P[:, 1]))]),
    'crown': Piece('nyarlathotep_crown', 0.0060, 0.0, man._crown, (560, 260, 100), version=2),
    'panel': Piece('nyarlathotep_crown', 0.0040, 0.0, man._panel, (48, 28, 16)),
})

# -- the robe ---------------------------------------------------------------------------------------------------------------------------------------


def robe_place(p):
    p = np.asarray(p, float)
    x, y, z = p.T
    return np.stack([(x - MID) * np.interp(y, _Y, _ACROSS), y * TALL, z * np.interp(y, _Y, _ALONG) + BACK], 1)


def spot(*p):
    return robe_place(np.array([p]))[0]


RIM = np.array([MID, 0.845, 0.075])  # the middle of the hollow's rim, as generated
HOLLOW = spot(MID, 0.845, 0.050)
OPENS = np.array([0.0, 0.21, 0.978])  # the way it faces, as it is made
DEEP = HOLLOW - OPENS * 0.34  # its bottom

# -- the arms ---------------------------------------------------------------------------------------------------------------------------------------

LONG_Y = (0.012, 0.190, 0.645, 0.790, 1.010)  # heights up the arm as it was made: its cut, the elbow, the wrist, the knuckles, the longest finger's end
LONG_AT = (0.0, 0.88, 1.92, 2.20, 2.74)  # and how far out each is laid: long, and longest in the fingers (its cut end is `stub` metres back in the dark behind the tear)
THICK = 1.86  # metres to one of it, across


@dataclass(frozen=True)
class Arm:
    root: tuple  # where it comes out, on the robe as generated
    way: tuple  # which way it goes at rest, and which way its palm faces
    palm: tuple
    bone: str  # what carries it
    size: float = 1.0
    right: bool = False
    six: bool = False
    stout: float = 1.0  # hands of every age: how thick it is for its length
    stub: float = 0.62


ARMS = (
    Arm((0.225, 0.445, 0.030), (0.70, -0.62, 0.36), (-0.30, -0.65, -0.60), 'spine', 1.04, False, True),  # out of the left sleeve
    Arm((-0.200, 0.450, 0.030), (-0.70, -0.62, 0.36), (0.30, -0.65, -0.60), 'spine', 1.00, True, False, 0.94),  # and the right
    Arm((0.150, 0.485, 0.120), (0.40, -0.40, 0.82), (-0.50, -0.80, 0.0), 'spine', 0.88, False, False, 0.82),  # the parting high at its left breast: a woman's
    Arm((-0.165, 0.350, 0.110), (-0.52, 0.10, 0.85), (0.50, -0.80, 0.30), 'hips', 0.94, True, True, 0.78),  # the hole under its right sleeve: an old man's
    Arm((0.115, 0.190, 0.200), (0.30, -0.10, 0.95), (0.0, -1.0, 0.0), 'hips', 0.84, False, True, 1.06),  # the long tears low in front
    Arm((-0.115, 0.180, 0.195), (-0.42, -0.14, 0.90), (0.0, -1.0, 0.0), 'hips', 0.80, True, False),
    Arm((0.085, 0.800, 0.000), (0.42, 0.26, 0.86), (0.20, -0.90, 0.40), 'hood', 0.62, False, False, 1.0, 0.16),  # up out of the hollow, over its rim
    Arm((-0.070, 0.790, 0.000), (-0.34, 0.05, 0.94), (-0.10, -1.0, 0.0), 'hood', 0.60, True, True, 1.08, 0.16),  # and a child's
    Arm((0.330, 0.030, -0.080), (0.93, 0.10, -0.34), (0.0, -1.0, 0.0), 'hips', 0.88, True, True, 1.06),  # and from under the hem
    Arm((-0.300, 0.030, 0.150), (-0.62, 0.10, 0.78), (0.0, -1.0, 0.0), 'hips', 0.86, False, False, 0.96),
)
COUNT = len(ARMS)


def _unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


def frame(k):
    """An arm's rest: where it begins, the way it goes, the way its palm faces, and the way from its thumb to its little finger."""
    a = ARMS[k]
    d = _unit(a.way)
    n = np.asarray(a.palm, float)
    n = _unit(n - d * (n @ d))
    return spot(*a.root), d, n, np.cross(d, n) * (-1.0 if a.right else 1.0)


def arm_place(p, k):
    p = np.asarray(p, float)
    x, y, z = p.T
    root, d, n, s = frame(k)
    bend = np.maximum(arm.ELBOW[1] - y, 0.0)  # (it was made with its upper arm bent out: straight, inside the cloth)
    x = x - arm.ELBOW[0] - 0.16 * bend - 0.4 * bend ** 2 + 0.010 * smooth(arm.ELBOW[1], arm.WRIST[1], y)
    z = z - arm.ELBOW[2] - 0.044 * np.clip(y - arm.ELBOW[1], 0.0, None)
    size = ARMS[k].size
    far = np.interp(y, LONG_Y, (-ARMS[k].stub / size, *LONG_AT[1:])) + np.maximum(y - LONG_Y[-1], 0.0) * 2.4
    thick = size * ARMS[k].stout * THICK * (1.0 - 0.10 * smooth(0.64, 0.45, y) * smooth(0.19, 0.30, y))
    return root + d * (far * size)[:, None] + n * (z * thick)[:, None] + s * (x * thick)[:, None]


_LEAN, _FOOT = np.radians(-17.0), np.array([-0.020, 0.788, -0.002])
SIXTH = np.array([0.112, 0.752, 0.006])  # where the finger too many begins, beyond the little one


def sixth(p):
    """The finger too many, on the hand as it was made: the index again, leaning out past the little finger."""
    q = (np.asarray(p, float) - _FOOT) * [1.05, 0.86, 1.05]
    return np.stack([q[:, 0] * np.cos(_LEAN) - q[:, 1] * np.sin(_LEAN), q[:, 0] * np.sin(_LEAN) + q[:, 1] * np.cos(_LEAN), q[:, 2]], 1) + SIXTH


def digits(k):
    """The digits an arm has."""
    return ('th', 'in', 'mi', 'ri', 'pi', 'xx') if ARMS[k].six else ('th', 'in', 'mi', 'pi')


def line(k, f):
    """A digit's joints and its tip, where the arm is laid."""
    raw = sixth(arm.JOINTS['in']) if f == 'xx' else arm.JOINTS[f]
    return arm_place(raw, k)


# -- what crawls at its hem -------------------------------------------------------------------------------------------------------------------------

CREEPERS = 12
CREEP = 1.45  # metres to one of the hand


def creeper(k):
    """Where one of them comes out from under the hem, which way it goes, and whether it is a right hand."""
    t = np.radians(360.0 * (k + 0.5) / CREEPERS + 7.0 * np.sin(2.4 * k))
    out = np.array([np.sin(t), 0.0, np.cos(t)])
    return np.array([1.00, 0.0, 0.84]) * out + [0.0, 0.0, 0.02], _unit(out + 0.35 * np.sin(1.7 * k) * np.array([out[2], 0.0, -out[0]])), k % 2 == 1


KNUCKLE = np.array([0.030, 0.800, 0.000])


def creep_place(p, k):
    """A hand on the floor, its knuckles up, its fingers set down before it."""
    at, d, right = creeper(k)
    s = np.cross(d, [0.0, -1.0, 0.0]) * (-1.0 if right else 1.0)
    q = np.asarray(p, float) - KNUCKLE
    on = np.maximum(q[:, 1], 0.0)
    return at + d * (q[:, 1] * CREEP * (1.0 + 0.45 * smooth(0.0, 0.05, q[:, 1])) + 0.12)[:, None] + s * (q[:, 0] * CREEP)[:, None] + np.array([0.0, 1.0, 0.0]) * (0.100 - q[:, 2] * CREEP - 1.6 * on ** 1.15 * smooth(0.0, 0.05, on) * 0.28)[:, None]


# -- the face it took off ---------------------------------------------------------------------------------------------------------------------------

BEARER = 2  # the hand that has it
OFF_PALM = 0.115  # metres from that palm to the middle of the face
FACE = man.head_place(np.array([[0.0, 0.56, 0.10]]))[0]  # the middle of the face, as he wore it


def held():
    """How the face lies on the palm of the hand that has it: (what turns it from how he wore it, where its middle is)."""
    root, d, n, s = frame(BEARER)
    palm = arm_place(np.array([(0.030, 0.745, 0.030)]), BEARER)[0]
    return np.stack([np.cross(d, n), d, n], 1), palm + n * OFF_PALM + d * 0.02


def on_palm(q):
    m, at = held()
    return (np.asarray(q, float) - FACE) @ m.T + at
