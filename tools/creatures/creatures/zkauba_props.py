"""
What both of Zkauba's bodies are made with beside the clock (docs/creature_models/zkauba.md, Phase 19a): his black claws, "a blurred black
claw", the hard ringed segments his arms are, and the Silver Key, "a heavy key of tarnished silver—nearly five inches long" (his own hold it).

One claw was generated, a knobbed wrist with two long jointed talons: the wrist is one shell here, and the better talon is cut in its two
segments and laid three times about it, two and a thumb, each on bones of its own. One arm's shaft was generated: it is each segment of
every arm. A hand's own frame, for either side: `a` toward its thumb, `f` along its fingers, `p` out of its palm.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import zkauba_pieces as made
from shelled import Shell

AROUND = {'th': 0.0, 'f1': 132.0, 'f2': 228.0}  # where each talon stands round the wrist, degrees from the thumb's side toward the palm
ROOT, WAY = np.array([0.128, 0.292]), np.array([0.67, 0.742])  # where a talon leaves the wrist, and which way (out, along), as generated
KNUCKLE = np.array([0.372, 0.583])
TIP = np.array([0.098, 0.995])
WRIST = 0.25  # the height, as generated, of the joint the claw turns on
TRIS = {'wrist': 96, 'near': 44, 'far': 40, 'seg': 96, 'key': 400}
SEG = (0.004, 0.595)  # the arm's shaft as generated, from the ball at its root to the last ring under its fork
KEY = 0.150  # metres long: "nearly five inches"; a hair more, to be read at the game's size
VERSION = 'v5'
STOUT = 0.017  # how much a talon is filled out, in the claw's own heights: as generated it was a wire at five metres


def _parts():
    def make():
        out = {}
        P, T = made.piece('claw')[3:]
        c = P[T].mean(1)
        off = (np.abs(c[:, 0]) - ROOT[0]) * WAY[0] + (c[:, 1] - ROOT[1]) * WAY[1]
        talon = (off > 0.0) & (np.abs(c[:, 0]) > 0.105)
        import tripo_field
        for name, keep, n in (('wrist', ~talon & (np.abs(c[:, 0]) < 0.175), 'wrist'), ('near', talon & (c[:, 0] > 0) & (c[:, 1] < KNUCKLE[1] + 0.012), 'near'),
                              ('far', talon & (c[:, 0] > 0) & (c[:, 1] > KNUCKLE[1] - 0.004), 'far')):
            p, t = made.only(P, T, keep)
            p, t = tripo_field.largest(p, t)
            p, t = made.brought(p, t, TRIS[n], first=20000)
            out[name + 'P'], out[name + 'T'] = (p if name == 'wrist' else _filled(p, t)), t
        P, T = made.piece('arm')[3:]
        y = P[T].mean(1)[:, 1]
        r = np.hypot(*(P[T].mean(1)[:, [0, 2]] - _axis(y)).T)
        p, t = tripo_field.largest(*made.only(P, T, (y < SEG[1]) & (r < 0.075)))
        out['segP'], out['segT'] = made.brought(p, t, TRIS['seg'], first=20000)
        P, T = _whole_key()
        bit = made.smooth(0.24, 0.20, P[:, 1]) * made.smooth(0.03, 0.05, np.abs(P[:, 0]))
        out['keyP'], out['keyT'] = made.brought(P, T, TRIS['key'], [(np.array([0.05, 0.12, 0.0]), 2.2, bit)])
        return out
    d = made.kept('props', (tuple(TRIS.items()), tuple(ROOT), tuple(WAY), tuple(KNUCKLE), SEG, STOUT, VERSION), make)
    return {k: (np.asarray(v, int) if k[-1] == 'T' else v) for k, v in d.items()}


def _filled(P, T):
    """A talon filled out along its own normals, less and less toward its point."""
    face = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    n = np.zeros_like(P)
    for k in range(3):
        np.add.at(n, T[:, k], face)
    return P + made.unit(n) * (STOUT * made.smooth(1.0, 0.72, P[:, 1]))[:, None]


def _whole_key():
    """The key with the engraving cut right through its bow closed up (it is on the page): only its one ring is left open."""
    import tripo_field
    from scipy.ndimage import binary_closing, binary_dilation, distance_transform_edt
    P, T, N = made.closed('key', 0.006)
    step = 0.009
    lo, n, at = made.grid(P.min(0) - 0.12, P.max(0) + 0.12, step)
    inside = tripo_field.signed(P, N, at, far=0.05).reshape(n) < 0.0
    ball = np.array([[[i * i + j * j + k * k <= 9 for k in range(-3, 4)] for j in range(-3, 4)] for i in range(-3, 4)])
    inside = binary_closing(inside, ball) | (inside & binary_dilation(inside))
    f = distance_transform_edt(~inside) - distance_transform_edt(inside)
    from scipy.ndimage import gaussian_filter
    return made.drawn(gaussian_filter(f * step, 1.1), lo, n, step)


def _axis(y):
    """The middle line of the arm's shaft as generated: (x, z) at each height."""
    ys, mid = _line()
    return np.stack([np.interp(y, ys, mid[:, 0]), np.interp(y, ys, mid[:, 1])], -1)


@lru_cache(maxsize=1)
def _line():
    P = made.seen('arm')[0]
    ys = np.linspace(0.02, 0.58, 15)
    near = [P[np.abs(P[:, 1] - h) < 0.012][:, [0, 2]] for h in ys]
    return ys, np.array([0.5 * (q.min(0) + q.max(0)) for q in near])


# -- the claw ------------------------------------------------------------------------------------------------------------------------------


def frame(f, p, side):
    """A hand's frame from the way its fingers point and its palm faces: a matrix of its rows a, f, p."""
    f = made.unit(f)
    p = np.asarray(p, float)
    p = made.unit(p - f * (p @ f))
    return np.stack([np.cross(f, p) * (1.0 if side == 'R' else -1.0), f, p])


def _round(q, turn):
    """A point of the talon as generated (out, along, across) stood round the wrist: in the hand's frame."""
    q = np.asarray(q, float)
    c, s = np.cos(np.radians(turn)), np.sin(np.radians(turn))
    return np.stack([q[..., 0] * c - q[..., 2] * s, q[..., 1] - WRIST, q[..., 0] * s + q[..., 2] * c], -1)


def joints(at, axes, size):
    """Where a claw's joints are: {'th': (root, knuckle, tip), ...}."""
    flat = lambda v: np.array([v[0], v[1], 0.02])  # noqa: E731
    return {d: tuple(at + size * (_round(flat(v), turn) @ axes) for v in (ROOT, KNUCKLE, TIP)) for d, turn in AROUND.items()}


def claw(name, at, axes, size, side, bones):
    """A claw's seven shells: `at` its wrist's joint, `axes` its frame, `size` metres to its own height. `bones`: {'wrist': bone, 'th': (near,
    far), 'f1': .., 'f2': ..}."""
    d = _parts()
    Q, N, C = made.seen('claw')
    off = (np.abs(Q[:, 0]) - ROOT[0]) * WAY[0] + (Q[:, 1] - ROOT[1]) * WAY[1]
    talon = (off > -0.01) & (np.abs(Q[:, 0]) > 0.10)
    turned = side == 'L'  # (its frame is a left hand's: the triangles are turned about)

    def laid(part, on, place, bone, kin):
        i = np.flatnonzero(on)[:16000]
        p, t = d[part + 'P'], d[part + 'T']
        spin = lambda n: made.unit(place(n) - place(np.zeros(3)))  # noqa: E731
        return Shell(f'{name}_{kin}', place(p), t[:, ::-1] if turned else t, (place(Q[i]), spin(N[i]), C[i], Q[i]), {bone: 1.0}, kin='claw_' + part, far=(0.55, 0.32))
    out = [laid('wrist', ~talon, lambda q: at + size * ((q - [0.0, WRIST, 0.0]) @ axes), bones['wrist'], 'wrist')]
    for digit, turn in AROUND.items():
        for k, part in enumerate(('near', 'far')):
            on = talon & (Q[:, 0] > 0) & ((Q[:, 1] < KNUCKLE[1] + 0.015) if k == 0 else (Q[:, 1] > KNUCKLE[1] - 0.007))
            out.append(laid(part, on, lambda q, t=turn: at + size * (_round(q, t) @ axes), bones[digit][k], digit + part))
    for s in out[1:]:
        s.name = s.name.replace('near', 'a').replace('far', 'b')
    return out


# -- an arm's segment ------------------------------------------------------------------------------------------------------------------------


def segment(name, a, b, thick, bone, across=(0.0, 0.0, 1.0), taper=(1.0, 1.0)):
    """The ringed shaft laid from joint `a` to joint `b`, `thick` metres through at its widest, tapering from its root to its end."""
    d = _parts()
    a, b = np.asarray(a, float), np.asarray(b, float)
    way = made.unit(b - a)
    u = made.unit(np.cross(way, across))
    v = np.cross(u, way)
    long_ = np.linalg.norm(b - a)

    def place(q):
        h = np.clip((q[:, 1] - SEG[0]) / (SEG[1] - SEG[0]), -0.02, 1.02)
        r = (q[:, [0, 2]] - _axis(q[:, 1])) * (thick / 0.088) * (taper[0] + (taper[1] - taper[0]) * h)[:, None]
        return a + np.outer((h * 1.03 - 0.015) * long_, way) + np.outer(r[:, 0], u) + np.outer(r[:, 1], v)
    Q, N, C = made.seen('arm')
    on = np.flatnonzero((Q[:, 1] < SEG[1]) & (np.hypot(*(Q[:, [0, 2]] - _axis(Q[:, 1])).T) < 0.075))
    on = on[np.random.default_rng(9).permutation(len(on))[:9000]]
    n = made.unit(np.outer(N[on, 1], way) + np.outer(N[on, 0], u) + np.outer(N[on, 2], v))
    t = d['segT']
    if np.linalg.det(np.stack([u, way, v])) < 0:
        t = t[:, ::-1]
    return Shell(name, place(d['segP']), t, (place(Q[on]), n, C[on], Q[on]), {bone: 1.0}, kin='seg', far=(0.5, 0.26))


# -- the key ---------------------------------------------------------------------------------------------------------------------------------

GRIP = 0.60  # the height on the key, as generated, it is held at: under the collar of its shaft


def key(at, axes, bone, size=KEY):
    """The Silver Key: `at` where it is held, `axes` its rows (across its bow, along to its bow, through it)."""
    d = _parts()
    place = lambda q: at + size * ((q - [0.0, GRIP, 0.0]) * [1.0, 1.0, 1.5] @ axes)  # noqa: E731
    Q, N, C = made.seen('key')
    return Shell('key', place(d['keyP']), d['keyT'], (place(Q), made.unit(N @ axes), C, Q), {bone: 1.0}, far=(0.5, 0.25))


@lru_cache(maxsize=1)
def shells():  # (for a look at them)
    axes = frame((0, 1, 0), (0, 0, 1), 'R')
    b = {'wrist': 'w', 'th': ('a', 'b'), 'f1': ('a', 'b'), 'f2': ('a', 'b')}
    return [*claw('R', np.zeros(3), axes, 0.3, 'R', b), *claw('L', np.array([0.4, 0, 0]), frame((0, 1, 0), (0, 0, 1), 'L'), 0.3, 'L', b),
            segment('s', (0.62, -0.1, 0), (0.70, 0.2, 0.0), 0.06, 'w'), key(np.array([0.85, 0.05, 0]), np.eye(3), 'k', 0.3)]
