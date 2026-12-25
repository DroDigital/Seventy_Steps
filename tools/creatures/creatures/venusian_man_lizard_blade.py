"""
The Venusian man-lizard's sword arm, led by its blade (docs/creature_models/venusian_man_lizard.md, "Attacks"). A blade of nearly a metre
magnifies whatever the wrist does: keyed as a hand here and a wrist there, its point flicks between two keys, and moved by what it
missed by it never settles, for the forearm turns with the hand. So a blow says where the blade goes, frame by frame (the fist's place
on the grip, the way the blade runs, the way its edge leads), and the whole arm is solved to it at once: the wrist's place, the elbow's
swing about the arm, the hand's three turns (venusian_man_lizard_hold.py LIMITS) and how loosely the fist holds, each frame begun from
the one before, so nothing ever flips over. `posed` solves one key; `follow` a clip's whole way; `handed` an empty hand of either side:
where it closes, the way its thumb points, the way its fingers do.
"""

from __future__ import annotations

import numpy as np

import keykit
from keykit import Channels
from rig import euler, qmat, qmul, qrot

import venusian_man_lizard_arms as arms
import venusian_man_lizard_hold as grasp

POLE = np.array([-0.45, -0.75, -0.5])  # where the elbow falls by itself: down, out and back
ARM = ('handR', 'elbowR', 'bendR', 'loose')  # the channels it says
LO = np.array([grasp.LIMITS[k][0] for k in ('dev', 'twist', 'flex', 'loose')])
HI = np.array([grasp.LIMITS[k][1] for k in ('dev', 'twist', 'flex', 'loose')])
EYE = np.eye(3)


def _skew(v):
    z = np.zeros(v.shape[:-1])
    return np.stack([np.stack([z, -v[..., 2], v[..., 1]], -1), np.stack([v[..., 2], z, -v[..., 0]], -1), np.stack([-v[..., 1], v[..., 0], z], -1)], -2)


def _spin(axis, deg):
    """Turns about one axis by each of `deg`: (N, 3, 3)."""
    a, k = np.radians(deg), _skew(np.asarray(axis, float))
    return EYE + np.sin(a)[:, None, None] * k + (1 - np.cos(a))[:, None, None] * (k @ k)


def _short(a, b):
    """The shortest turns that carry unit a onto unit b: (N, 3, 3)."""
    k = _skew(np.cross(a, b))
    return EYE + k + (k @ k) / (1.0 + np.maximum((a * b).sum(-1), -0.9999))[:, None, None]


class Arm:
    """An arm's own forward pose, a batch at a time: jointed.py's two bones, the hand's bends (grasp.hands), the sword in the right fist."""

    def __init__(self, mod, sk, s='R'):
        self.mod, self.sk, self.s = mod, sk, s
        limbs = mod.limbs(sk)
        self.a, self.b = limbs.length['arm' + s], limbs.length['fore' + s]
        self.up, self.low = limbs.rest_dir['arm' + s], limbs.rest_dir['fore' + s]
        self.fore, self.little, self.palm, self.way, self.edge, self.normal = grasp._lines(mod.J, s)
        self.grip = np.asarray(arms.fist(mod.J, s)[0], float) - sk.head[sk.index('hand' + s)]
        self.pole = POLE * [1.0 if s == 'R' else -1.0, 1.0, 1.0]

    def root(self, ch):
        """The clavicle's world turn and the shoulder's place for a clip's channels, its carriage laid on (biped.Rig.shoulder)."""
        ch = Channels(ch)
        for name, v in self.mod.CARRY.items():
            ch.add(name, v)
        q, p = euler(*ch.v('root_rot')), self.sk.head[0].copy()
        for name in ('hips', 'spine', 'chest', 'clav' + self.s, 'arm' + self.s):
            p = p + qrot(q, self.sk.offset(self.sk.index(name)) + (ch.v('hips') if name == 'hips' else 0.0))
            if name != 'arm' + self.s:
                q = qmul(q, euler(*ch.v('hips_rot' if name == 'hips' else name)))
        return qmat(q), p

    def out(self, root, x):
        """x: (N, 8): the wrist, the elbow's swing (radians), the hand's three bends, the fist's looseness (degrees). The grip, the
        blade's way, its edge, the palm, the elbow's side, the elbow."""
        q, s = root
        to = x[:, :3] - s
        far = np.linalg.norm(to, axis=1, keepdims=True)
        axis = to / np.maximum(far, 1e-6)
        d = np.clip(far, abs(self.a - self.b) + 1e-3, self.a + self.b - 1e-3)
        side = self.pole - axis * (axis @ self.pole)[:, None]
        side /= np.linalg.norm(side, axis=1, keepdims=True)
        side = np.cos(x[:, 3:4]) * side + np.sin(x[:, 3:4]) * np.cross(axis, side)
        along = (self.a ** 2 - self.b ** 2 + d ** 2) / (2 * d)
        elbow = s + axis * along + side * np.sqrt(np.maximum(self.a ** 2 - along ** 2, 0.0))
        wrist = s + axis * d
        n = len(x)
        up = _short(np.broadcast_to(q @ self.up, (n, 3)), (elbow - s) / self.a) @ q
        low = _short(up @ self.low, (wrist - elbow) / self.b) @ up
        hand = low @ _spin(self.fore, x[:, 5]) @ _spin(self.little, x[:, 4]) @ _spin(self.palm, x[:, 6])
        held = hand @ _spin(self.normal, x[:, 7])
        return wrist + hand @ self.grip, held @ self.way, held @ self.edge, hand @ self.normal, side, elbow


_ARMS = {}


def _arm(mod, sk, s='R'):
    if (id(sk), s) not in _ARMS:
        _ARMS[id(sk), s] = Arm(mod, sk, s)
    return _ARMS[id(sk), s]


def _solve(arm, root, grip, way, edge, x, near=None, sure=1.0, rounds=24, empty=False):
    """The arm's numbers that bring the blade there, from `x`; `near`: the frame before's, held to; `sure`: how hard the edge is asked for;
    `empty`: a bare hand's, whose fingers have one way only and which holds nothing loosely."""
    hi = HI * [1.0, 1.0, 1.0, 0.0] if empty else HI
    unit = lambda v: np.asarray(v, float) / (np.linalg.norm(v) or 1.0)  # noqa: E731
    grip, way = np.asarray(grip, float), unit(way)
    edge = None if edge is None else unit(np.asarray(edge, float) - way * float(np.asarray(edge, float) @ way))
    ease = np.array([0.3 / 40, 0.22 / 86, 0.3 / 58, 0.12 / 38])
    most = arm.a + arm.b - 0.004

    def misses(v):
        g, w, e, _, _, _ = arm.out(root, v)
        r = [(g - grip) * 42.0, (w - way) * 5.0]
        if edge is not None:
            flip = 1.0 if empty else np.sign((e @ edge) + 1e-9)[:, None]  # (two edges: either may lead)
            r.append((e * flip - edge) * 1.5 * sure)
        r.append(v[:, 4:] * ease)
        r.append(v[:, 3:4] * 0.3)
        r.append(np.maximum(np.linalg.norm(v[:, :3] - root[1], axis=1, keepdims=True) - most, 0.0) * 60.0)
        if near is not None:
            r.append((v[:, 4:] - near[4:]) * 0.02)
            r.append((v[:, 3:4] - near[3]) * 0.8)
        return np.concatenate(r, 1)

    steps = np.array([1e-4, 1e-4, 1e-4, 1e-3, 0.05, 0.05, 0.05, 0.05])
    x = x.copy()
    damp, best = 1e-2, None
    for _ in range(rounds):
        r = misses(np.vstack([x, x + np.diag(steps)]))
        r0, jac = r[0], ((r[1:] - r[0]) / steps[:, None]).T
        cost = float(r0 @ r0)
        if best is not None and best[0] - cost < 1e-6 * best[0] and damp < 1.0:
            break
        best = (cost, x.copy())
        a, g = jac.T @ jac, jac.T @ r0
        for _ in range(6):
            step = np.linalg.solve(a + damp * np.diag(np.diag(a) + 1e-9), -g)
            y = x + np.clip(step, -np.array([0.12, 0.12, 0.12, 0.5, 14, 25, 18, 12]), [0.12, 0.12, 0.12, 0.5, 14, 25, 18, 12])
            y[4:] = np.clip(y[4:], LO, hi)
            if float((misses(y[None])[0] ** 2).sum()) < cost:
                damp = max(damp * 0.4, 1e-5)
                x = y
                break
            damp *= 4.0
        else:
            break
    return x, float((misses(x[None])[0] ** 2).sum())


def _said(arm, root, x):
    """The channels the arm's numbers are."""
    _, _, _, _, side, _ = arm.out(root, x[None])
    to = x[:3] - root[1]
    d = float(np.linalg.norm(to))
    s = arm.s
    said = {'hand' + s: root[1] + to / d * min(d, arm.a + arm.b - 0.003), 'elbow' + s: side[0], 'bend' + s: x[4:7].copy()}
    return {**said, 'loose': x[7:8].copy()} if s == 'R' else said


def _numbers(arm, root, ch):
    """The numbers a key's channels are: the other way."""
    s = arm.s
    wrist = np.asarray(ch['hand' + s], float)
    axis = (wrist - root[1]) / np.linalg.norm(wrist - root[1])
    side = arm.pole - axis * (axis @ arm.pole)
    side /= np.linalg.norm(side)
    pole = np.asarray(ch['elbow' + s], float)
    turn = float(np.arctan2(pole @ np.cross(axis, side), pole @ side))
    return np.concatenate([wrist, [turn], np.asarray(ch['bend' + s], float), np.asarray(ch['loose'], float) if s == 'R' else [0.0]])


def held(mod, sk, keys):
    """Where the fist is on the grip, the blade's way and its edge, in the pose `keys` make."""
    arm = _arm(mod, sk)
    ch = Channels({**mod.base(sk, hang=False), **{k: np.asarray(v, float) for k, v in keys.items()}})
    root = arm.root(ch)
    g, w, e, _, _, _ = arm.out(root, _numbers(arm, root, ch)[None])
    return g[0], w[0], e[0]


def posed(mod, sk, keys, grip, way, edge=None, near=None):
    """`keys` with the sword arm solved so that the fist is at `grip` and the blade runs along `way`, an edge toward `edge`; from `near`
    (another key, so as not to turn the arm over between them), else from several beginnings, the easiest arm kept."""
    arm = _arm(mod, sk)
    base = mod.base(sk, hang=False)
    ch = Channels({**base, **{k: np.asarray(v, float) for k, v in keys.items()}})
    root = arm.root(ch)
    at = root[1] + (np.asarray(grip, float) - root[1]) * 0.75
    if near is not None:
        first = _numbers(arm, arm.root(Channels({**base, **{k: np.asarray(v, float) for k, v in near.items()}})), {**base, **near})
        x, _ = _solve(arm, root, grip, way, edge, np.concatenate([at, first[3:]]), near=first)
    else:
        tries = [np.array([*at, turn, -10.0, twist, 0.0, 15.0]) for turn in (-0.6, 0.6) for twist in (-55.0, 0.0, 55.0)]
        x, _ = min((_solve(arm, root, grip, way, edge, t) for t in tries), key=lambda got: got[1])
    return {**keys, **_said(arm, root, x)}


def handed(mod, sk, keys, s, grip, thumb, fingers, near=None, sure=1.6):
    """`keys` with the empty `s` hand solved so that it closes at `grip`, its thumb's side toward `thumb` and its fingers toward `fingers`
    (as far as a wrist goes: `sure`, how hard the fingers' way is asked for), the elbow where that is easiest; from `near` (another key)
    if given, so the arm is not turned over between them."""
    arm = _arm(mod, sk, s)
    base = mod.base(sk, hang=False)
    ch = Channels({**base, **{k: np.asarray(v, float) for k, v in keys.items()}})
    root = arm.root(ch)
    at = root[1] + (np.asarray(grip, float) - root[1]) * 0.75
    if near is not None:
        first = _numbers(arm, arm.root(Channels({**base, **{k: np.asarray(v, float) for k, v in near.items()}})), {**base, **near})
        x, _ = _solve(arm, root, grip, thumb, fingers, np.concatenate([at, first[3:7], [0.0]]), near=first, sure=sure, empty=True)
    else:
        tries = [np.array([*at, turn, -10.0, twist, flex, 0.0]) for turn in (-1.2, -0.4, 0.4, 1.2) for twist in (-50.0, 0.0, 50.0) for flex in (-25.0, 25.0)]
        x, _ = min((_solve(arm, root, grip, thumb, fingers, t, sure=sure, empty=True) for t in tries), key=lambda got: got[1])
    out = {**keys, **_said(arm, root, x)}
    if s == 'R':
        out['loose'] = keys.get('loose', base['loose'])
    return out


def _toward(a, b, u):
    """A direction `u` of the way round from a to b."""
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
    t = float(np.arccos(np.clip(a @ b, -1.0, 1.0)))
    return a if t < 1e-5 else (np.sin((1 - u) * t) * a + np.sin(u * t) * b) / np.sin(t)


def _way(path, f):
    """The blade's place, way and edge on frame f of its path [(frame, grip, way, edge, ease)]."""
    if f <= path[0][0]:
        return path[0][1:4]
    for p, q in zip(path, path[1:]):
        if f <= q[0]:
            u = keykit.EASE[q[4]]((f - p[0]) / max(1e-6, q[0] - p[0]))
            return p[1] + (q[1] - p[1]) * u, _toward(p[2], q[2], u), _toward(p[3], q[3], u)
    return path[-1][1:4]


def follow(c, mod, sk, path, begin=None, end=None, let=(3.0, 7.0), sure=None, still=None):
    """The clip's sword arm led by its blade all through: `path` [(frame, grip, way, edge[, ease])] (the first and the last frame's are the
    pose it begins and ends in, `begin` and `end`, else the carried pose's), the trunk as the clip already has it (its keys and the
    layers laid before this one). It is let in over the first `let` frames and out again over the last, before the frame `still` from which
    the end's arm is held (else the clip's last). `sure`: how hard the edge is asked for on a frame (a function). What it could not do is
    told in `c.off`: a frame's miss of the fist's place (metres) and of the blade's way (degrees)."""
    arm, n = _arm(mod, sk), c.frames
    base = mod.base(sk, hang=False)
    ends = [{k: np.asarray((e or base)[k], float) for k in ARM} for e in (begin, end)]
    laid = [arm.root(c.at(f)) for f in range(n + 1)]
    shut = [arm.out(laid[f], _numbers(arm, laid[f], e)[None]) for f, e in ((0, ends[0]), (n, ends[1]))]
    way = [(0, shut[0][0][0], shut[0][1][0], shut[0][2][0], 'smooth')]
    way += [(p[0], np.asarray(p[1], float), np.asarray(p[2], float), np.asarray(p[3], float), p[4] if len(p) > 4 else 'smooth') for p in path]
    if path[-1][0] < n:
        way.append((n, shut[1][0][0], shut[1][1][0], shut[1][2][0], 'smooth'))
    for i in range(1, len(way)):  # (two edges: the nearer one of each is followed)
        if way[i][3] @ way[i - 1][3] < 0.0:
            way[i] = (*way[i][:3], -way[i][3], way[i][4])
    x = _numbers(arm, laid[0], ends[0])
    rows, c.off = [], []
    for f in range(n + 1):
        g, w, e = _way(way, f)
        if f:
            x = np.concatenate([x[:3] + laid[f][1] - laid[f - 1][1], x[3:]])
        x, _ = _solve(arm, laid[f], g, w, e, x, near=x, sure=sure(f) if sure else 0.6)
        got = arm.out(laid[f], x[None])
        c.off.append((float(np.linalg.norm(got[0][0] - g)), float(np.degrees(np.arccos(np.clip(got[1][0] @ w / np.linalg.norm(w), -1, 1))))))
        said = _said(arm, laid[f], x)
        a = min(1.0, f / let[0])
        b = min(1.0, max(0.0, ((n if still is None else still) - f) / let[1]))
        for share, last in ((a * a * (3 - 2 * a), ends[0]), (b * b * (3 - 2 * b), ends[1])):
            said = {k: last[k] + (said[k] - last[k]) * share for k in ARM}
        rows.append(said)
    table = {k: np.array([r[k] for r in rows]) for k in ARM}

    def layer(f, ch):
        i = int(min(max(f, 0.0), n - 1e-6))
        u = min(max(float(f), 0.0), float(n)) - i
        for k in ARM:
            ch[k] = table[k][i] * (1 - u) + table[k][i + 1] * u
    return c.layer(layer)
