"""
The bhole's bones and how its line is bent (docs/creature_models/dhole.md, Phase 16b). It has no limb and no joint: a chain along its
rest line (dhole_body.py), parted at one place at its back, 1.25 m up where the length leaves the coil: `len1`.. to `maw` go up from there
to the mouth, `coil1`.. and `tail1`.. go down into the coil and out to the tail's end. `root` carries that place.

A clip says where the line goes, never a bone's turn. The raised length is told by the way it points at six places along it, each a tilt
from the upright in degrees (`t0` at its foot .. `t5` at the mouth: to its left, ahead; 90 ahead is level, 180 straight down), a smooth
curve between: so it bends as one body, keeps its length and cannot kink. What would go through the ground or the coil lies on it
(`_draped`). The coil and the tail lie on the ground at the heights their thickness gives them: `coil` is how much of the turn is kept (1
wound as at rest, 0 trailing straight toward `trail`, degrees round from ahead), `w0`..`w4` turn (degrees to its left) and lift (degrees)
five places along it, `sink` lets it down into the earth, `plunge` is how far into the earth the length's end may go, and `under` lets the
whole down as it lies. Over all of it run waves: `sway` through the length, `snake` through what trails.
"""

from __future__ import annotations

import numpy as np
from scipy.interpolate import CubicSpline

import dhole_body as made
from rig import Skeleton, between, qinv, qmul, qrot, quat

LINE = made.line()
RISE = 1.25  # metres up the raised length from the coil at which the chains part
BASE = LINE.foot + RISE
UP, DOWN = 15, 14  # bones up to the mouth, and down to the tail's end
S_UP = np.linspace(BASE, LINE.lip, UP + 1)
S_DOWN = np.concatenate([BASE - 0.4 * np.arange(3), np.linspace(BASE - 1.2, 0.0, DOWN - 2)])
LEN = [f'len{i + 1}' for i in range(UP - 1)] + ['maw']
COIL = [f'coil{i + 1}' for i in range(9)]
TAIL = [f'tail{i + 1}' for i in range(DOWN - 9)]
BACK = COIL + TAIL
J_UP, J_DOWN = LINE.at(S_UP), LINE.at(S_DOWN)
L_UP = np.linalg.norm(np.diff(J_UP, axis=0), axis=1)
L_DOWN = np.linalg.norm(np.diff(J_DOWN, axis=0), axis=1)
R_UP = np.diff(J_UP, axis=0) / L_UP[:, None]  # the bones' ways at rest, all toward the head
R_DOWN = -np.diff(J_DOWN, axis=0) / L_DOWN[:, None]
HALF_UP, HALF_DOWN = LINE.half(S_UP), LINE.half(S_DOWN)
FLAT = 0.88  # what lies on the ground is pressed so much nearer it than its half thickness

PLACES = 6  # along the raised length
TURNS = 5  # along the coil and the tail
SPOT_UP = np.linspace(0, UP - 1, PLACES)
SPOT_DOWN = np.linspace(1, DOWN - 1, TURNS)
ALONG_UP = S_UP[:-1] + 0.5 * np.diff(S_UP) - BASE  # metres up from the parting to each bone's middle
ALONG_DOWN = BASE - (S_DOWN[:-1] + 0.5 * np.diff(S_DOWN))


def tilt_of(d):
    """A way as a tilt from the upright: (…, 3) -> (…, 2) degrees to its left and ahead."""
    d = np.asarray(d, float)
    flat = np.linalg.norm(d[..., [0, 2]], axis=-1)
    a = np.degrees(np.arctan2(flat, d[..., 1]))
    return d[..., [0, 2]] / np.maximum(flat, 1e-9)[..., None] * a[..., None]


def _cardinal(spots, n):
    """What each keyed place gives each bone: (n, places), a smooth curve through the places."""
    return np.stack([CubicSpline(spots, np.eye(len(spots))[k], bc_type='natural')(np.arange(n)) for k in range(len(spots))], 1)


TILT_REST = tilt_of(R_UP)
SHARE_UP = _cardinal(SPOT_UP, UP)
T_REST = np.stack([np.interp(SPOT_UP, np.arange(UP), TILT_REST[:, k]) for k in range(2)], 1)
FINE = TILT_REST - SHARE_UP @ T_REST  # (what of the rest line the six places do not say)
AZ_REST = np.degrees(np.unwrap(np.arctan2(-R_DOWN[:, 0], -R_DOWN[:, 2])))  # the way round, going toward the tail
SHARE_DOWN = np.stack([np.interp(np.arange(DOWN), SPOT_DOWN, np.eye(TURNS)[k]) for k in range(TURNS)], 1)
GROUND = made.LIE * LINE.thick(np.minimum(S_DOWN, LINE.foot)) / made.THICK  # the heights the coil lies at
RISEN = np.where(S_DOWN > LINE.foot, J_DOWN[:, 1] - GROUND, 0.0)
LONG, DEEP = 1.75, 0.16  # metres from one swell to the next, and how far a swell goes, a share of the thickness (dhole_morphs.py)
LUMPS = np.linspace(BASE + 0.35, LINE.lip - 0.4, 6)  # where the lumps stand along it
LUMP, LUMP_WIDE = 0.3, 0.44  # how far one goes, a share of the thickness, and how long it is (metres)
APART = 2.1  # metres of it between two places before one can lie on the other
SWAY_LONG, SWAY_GROWS = 2.6, 1.6  # metres: the wave through the length, and over how much of it from its foot it comes up to its whole
MIDDLE = 8  # the bone of the length whose turn is the plain one from its rest: the others' are carried on from it
UPRIGHT = np.array([0.0, 1.0, 0.0])


def channels():
    """Every channel at rest."""
    out = {f't{k}': T_REST[k].copy() for k in range(PLACES)}
    out.update({f'w{k}': np.zeros(2) for k in range(TURNS)})
    out.update(base=np.zeros(3), nuzzle=np.zeros(2), coil=np.ones(1), trail=np.array([-180.0]), belly=np.ones(1), sink=np.zeros(1), plunge=np.zeros(1),
               sway=np.zeros(2), sway_at=np.zeros(1), snake=np.zeros(1), snake_at=np.zeros(1), snake_long=np.array([2.8]), under=np.zeros(1),
               morph_slump=np.zeros(1))
    return out


def _one(ch, name, default=0.0):
    return float(np.asarray(ch.get(name, default), float).ravel()[0])


def _two(ch, names):
    return np.array([np.asarray(ch[n], float)[:2] for n in names])


def tail_line(ch, base):
    """The joints of the coil and the tail, from the parting to the tail's end, and the way round each bone goes."""
    coil, trail, sink = _one(ch, 'coil', 1.0), _one(ch, 'trail', -180.0), _one(ch, 'sink')
    w = SHARE_DOWN @ _two(ch, [f'w{k}' for k in range(TURNS)])
    wave = _one(ch, 'snake') * np.sin(2 * np.pi * (_one(ch, 'snake_at') - ALONG_DOWN / _one(ch, 'snake_long', 2.8)))
    az = np.radians(coil * AZ_REST + (1.0 - coil) * trail + w[:, 0] + wave)
    low = GROUND - sink
    y = low + RISEN * (base[1] - low[0]) / RISEN[0]
    step = np.clip(np.diff(y) + L_DOWN * np.sin(np.radians(w[:, 1])), -0.97 * L_DOWN, 0.97 * L_DOWN)
    out = np.zeros((DOWN + 1, 3))
    out[0] = base
    for j in range(DOWN):
        dy = step[j]
        floor = 0.94 * low[j + 1] if low[j + 1] > 0 else low[j + 1]
        if out[j, 1] + dy < floor and j > 3:
            dy = float(np.clip(floor - out[j, 1], -0.97 * L_DOWN[j], 0.97 * L_DOWN[j]))
        flat = np.sqrt(max(L_DOWN[j] ** 2 - dy ** 2, 0.0))
        out[j + 1] = out[j] + [flat * np.sin(az[j]), dy, flat * np.cos(az[j])]
    return out, np.degrees(az)


def ways_up(ch):
    """The way each bone of the raised length is asked to point."""
    tilt = SHARE_UP @ _two(ch, [f't{k}' for k in range(PLACES)]) + FINE
    sway = np.asarray(ch.get('sway', np.zeros(2)), float)
    if np.any(sway):
        at = 2 * np.pi * (_one(ch, 'sway_at') - ALONG_UP / SWAY_LONG)
        grows = made.smooth(-0.2, SWAY_GROWS, ALONG_UP)
        tilt = tilt + np.stack([sway[0] * np.sin(at), sway[1] * np.cos(at)], 1) * grows[:, None]
    nose = np.asarray(ch.get('nuzzle', np.zeros(2)), float)[:2]
    tilt[-3:] += np.array([0.25, 0.65, 1.0])[:, None] * nose
    return made.direction(tilt)


def fatness(ch, s):
    """How thick it is at places along the line as the clip has it swell there, a share of what it is at rest."""
    out = np.ones(len(s))
    for k in range(4):
        out += _one(ch, f'morph_wave{k}') * DEEP * np.cos(2 * np.pi * s / LONG - k * np.pi / 2)
    for i, at in enumerate(LUMPS):
        w = _one(ch, f'morph_lump{i}')
        if w:
            out += w * LUMP * np.exp(-((s - at) / LUMP_WIDE) ** 2)
    return out


S_BEDS = np.concatenate([S_DOWN[2:], 0.5 * (S_DOWN[2:] + S_DOWN[1:-1])])


def _laid(base, ways, beds, half, bed_half, flat, sunk):
    """The joints of the raised length laid end to end along `ways`, each no lower than what is under it, and how far any was raised."""
    out = np.zeros((UP + 1, 3))
    out[0] = base
    raised = 0.0
    by = 0.98 - 0.6 * min(1.0, sunk)  # (going down into the earth within its own ring, it does not ride up on it)
    for i in range(UP):
        d = ways[i]
        p = out[i] + L_UP[i] * d
        floor = flat * half[i + 1] - sunk
        gap2 = (by * (max(flat, 0.8) * half[i + 1] + bed_half)) ** 2 - ((beds[:, [0, 2]] - p[[0, 2]]) ** 2).sum(1)
        over = (gap2 > 0) & (S_UP[i + 1] - S_BEDS > APART) & (p[1] > beds[:, 1] - 0.15)  # (not what has gone under it)
        if over.any():
            floor = max(floor, float((beds[over, 1] + np.sqrt(gap2[over])).max()))
        if p[1] < floor + 0.35:
            y = 0.5 * (p[1] + floor + np.sqrt((p[1] - floor) ** 2 + 0.05 ** 2))  # (laid down softly)
            raised = max(raised, y - p[1])
            dy = float(np.clip((y - out[i, 1]) / L_UP[i], -0.985, 0.985))
            way = d[[0, 2]] / max(float(np.hypot(d[0], d[2])), 1e-6)
            flat_ = np.sqrt(1.0 - dy * dy)
            p = out[i] + L_UP[i] * np.array([way[0] * flat_, dy, way[1] * flat_])
        out[i + 1] = p
    return out, raised


def _draped(base, ways, coil, ch):
    """The joints of the raised length: what would go through the ground or the coil lies on it, and the bend that takes is shared out
    along the length (so thick a body lies over an edge in one curve)."""
    flat = FLAT - 0.22 * _one(ch, 'morph_slump')
    sunk = _one(ch, 'plunge')
    beds = np.concatenate([coil[2:], 0.5 * (coil[2:] + coil[1:-1])])
    half = HALF_UP * fatness(ch, S_UP)
    bed_half = np.concatenate([HALF_DOWN[2:], 0.5 * (HALF_DOWN[2:] + HALF_DOWN[1:-1])]) * fatness(ch, S_BEDS)
    out, raised = _laid(base, ways, beds, half, bed_half, flat, sunk)
    share = min(1.0, max(0.0, raised - 0.03) / 0.12)
    for _ in range(2):
        if share <= 0.0:
            break
        went = np.diff(out, axis=0) / L_UP[:, None]
        eased = went.copy()
        eased[1:-1] = 0.25 * went[:-2] + 0.5 * went[1:-1] + 0.25 * went[2:]
        eased[-1] = 0.35 * went[-2] + 0.65 * went[-1]
        eased = went + share * (eased - went)
        out = _laid(base, made._unit(eased), beds, half, bed_half, flat, sunk)[0]
    return out


def shape(ch):
    """The line in the pose the channels make: the joints up to the mouth, those down to the tail's end, and the latter's ways round."""
    base = J_UP[0] + np.asarray(ch.get('base', np.zeros(3)), float)
    down, az = tail_line(ch, base)
    up = _draped(base, ways_up(ch), down, ch)
    return up, down, az


def _carry(q, rest, want):
    """The turn before carried on to the next bone, which rests along `rest` and is to lie along `want`: no turn about itself added."""
    return qmul(between(qrot(q, rest), want), q)


def turns(up, down, az, belly=1.0):
    """The bones' turns in the world that lay them along the joints: (up to the mouth, down to the tail's end)."""
    want_up = np.diff(up, axis=0) / L_UP[:, None]
    want_down = -np.diff(down, axis=0) / L_DOWN[:, None]
    q_up = [None] * UP
    q_up[MIDDLE] = between(R_UP[MIDDLE], want_up[MIDDLE])
    for i in range(MIDDLE + 1, UP):
        q_up[i] = _carry(q_up[i - 1], R_UP[i], want_up[i])
    for i in range(MIDDLE - 1, -1, -1):
        q_up[i] = _carry(q_up[i + 1], R_UP[i], want_up[i])
    q_down, q = [], q_up[0]
    for j in range(DOWN):
        q = _carry(q, R_DOWN[j], want_down[j])
        laid = q
        share = belly * float(made.smooth(0.5, 7.0, j))
        if share > 0.0:  # (the coil lies on its own underside: what the length turned it about its line is let out along it)
            plain = quat(UPRIGHT, az[j] - AZ_REST[j])
            plain = qmul(between(qrot(plain, R_DOWN[j]), want_down[j]), plain)
            rel = qmul(plain, qinv(q))
            angle = np.degrees(2.0 * np.arctan2(float(np.dot(rel[:3], want_down[j])), float(rel[3])))
            angle = (angle + 180.0) % 360.0 - 180.0
            laid = qmul(quat(want_down[j], share * angle), q)
        q_down.append(laid)
    return q_up, q_down


def solve(sk, ch):
    """The channels of a frame as the bones' turns and the root's move."""
    up, down, az = shape(ch)
    q_up, q_down = turns(up, down, az, _one(ch, 'belly', 1.0))
    rot = {}
    for names, q in ((LEN, q_up), (BACK, q_down)):
        before = None
        for name, own in zip(names, q):
            rot[name] = own if before is None else qmul(qinv(before), own)
            before = own
    return rot, {'root': up[0] - J_UP[0] - [0.0, _one(ch, 'under'), 0.0]}, []


CHAIN = BACK[::-1] + LEN  # from the tail's end to the mouth
MIDS = np.concatenate([(0.5 * (S_DOWN[:-1] + S_DOWN[1:]))[::-1], 0.5 * (S_UP[:-1] + S_UP[1:])])


def _spread(x):
    """A smooth hump two bones wide each way (a cubic B-spline's): the four bones about a place share its skin."""
    x = np.abs(x)
    return np.where(x < 1, 2 / 3 - x * x + 0.5 * x ** 3, np.where(x < 2, (2 - x) ** 3 / 6, 0.0))


class Worm(Skeleton):
    """Its skin's weights from the place along the line alone: each point rides the four bones about it, so that no bend shows a joint."""

    def weights(self, points, clay=None, sigma=None, limit=4):
        s, _ = LINE.near(points)
        n = len(CHAIN)
        first, last = MIDS[1] - MIDS[0], MIDS[-1] - MIDS[-2]
        x = np.interp(s, np.concatenate([[MIDS[0] - first], MIDS, [MIDS[-1] + last]]), np.arange(-1, n + 1))
        w = np.zeros((len(x), len(self.names)))
        rows = np.arange(len(x))
        for k in range(-2, n + 2):  # (what would ride a bone past either end rides the end)
            w[rows, self.names.index(CHAIN[min(max(k, 0), n - 1)])] += _spread(x - k)
        order = np.argsort(-w, 1)[:, :limit]
        top = np.take_along_axis(w, order, 1)
        top[top < 0.01] = 0.0
        top /= top.sum(1, keepdims=True)
        return order.astype(np.uint8), top, w.argmax(1)

    def __reduce__(self):  # (the self-hit workers read a plain skeleton: hitpool.py)
        return (Skeleton, (), dict(self.__dict__))


def skeleton():
    sk = Skeleton()
    sk.bone('root', None, (0.0, 0.0, 0.0))
    for names, joints, other in ((LEN, J_UP, BACK), (BACK, J_DOWN, LEN)):
        for i, name in enumerate(names):
            near = [b for b in names[max(0, i - 3):i]]  # (so thick a body is one with itself a good way along: a bend's own fold is no fault)
            if other[0] in sk.names and i < 3:
                near += other[:3 - i]  # (and where the chains part)
            sk.bone(name, 'root' if i == 0 else names[i - 1], tuple(joints[i]), tuple(joints[i + 1]), kin=near)
    sk.__class__ = Worm
    return sk
