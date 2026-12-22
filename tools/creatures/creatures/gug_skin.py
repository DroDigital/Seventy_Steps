"""
The gug's skeleton and its skin's weights (docs/creature_models/gug.md, Phase 16b). A trunk of three bones with a belly that swings, a short
neck, a head whose two halves turn apart about its back (each carrying its own eye and brow), and on each side a shoulder blade, a great arm
of two bones (the second only takes its share of the twist), a fork that turns the pair of forearms as one, and on it two forearms (A the
outer, B the inner), each with a hand, a thumb and three fingers of two bones (the ring and little fingers go together); legs, feet, toes;
and the stone. The skin is weighted by region on the joined body itself, each paw in the part's own frame (gug_paw.py).
"""

from __future__ import annotations

import numpy as np

import gug_body as gb
import gug_face
import gug_field
import gug_paw as gp
import gug_reduce
import gug_stone
import region_skin as rs
import tripo
import tripo_field
from rig import Skeleton

PAWS = ('LA', 'LB', 'RA', 'RB')  # the side, and which of its pair
DIGITS = ('thumb', 'index', 'indexTip', 'middle', 'middleTip', 'outer', 'outerTip')
H = gb.HEAD_AT
J = {  # joints at rest, metres
    'hips': (0.0, 1.95, -0.25), 'spine': (0.0, 2.60, -0.22), 'chest': (0.0, 3.35, -0.22), 'neck': (0.0, 4.28, -0.18), 'head': (0.0, 4.66, -0.02),
    'crown': (0.0, 5.60, 0.10), 'belly': (0.0, 2.55, 0.20), 'jaw': (0.015, H[1] + 0.60, H[2] - 0.17), 'scap': (0.45, 4.22, -0.32),
    'leg': ((0.62, 1.95, -0.22), (0.785, 1.12, 0.10), (0.83, 0.36, -0.14), (0.90, 0.12, 0.32), (0.95, 0.05, 0.68)),
}


def mx(p):
    return (-p[0], p[1], p[2])


def side(paw):
    return 1.0 if paw[0] == 'L' else -1.0


def stand(paw, own):
    """A point of the paw's own frame where that paw stands at rest."""
    return gb.spot(paw[1], side(paw), own)


def own(paw, p):
    """Points at rest in a paw's own frame."""
    M, t = gb.lay(paw[1], side(paw))
    return (np.asarray(p, float) - t) @ M


ELBOW = (0.0, gb.ELBOW_AT * gb.ARM, 0.0)
OUTER = [np.array([0.245, 0.665, 0.02]), None, None]  # the ring and little fingers' one line: its knuckle, then the ring's


def finger_line(name):
    if name == 'outer':
        _, mid, end = gp.line('ring')
        return [OUTER[0], mid, end]
    return gp.line(name)


class _Shaped:
    """The body as tripo.clay reads one: its points (the joined skin, then the head)."""

    @property
    def P(self):
        return whole()[0]


SHAPED = _Shaped()


class Gug(tripo.Fitted):
    """Its skeleton weighted to the joined body by region."""

    def dense(self):
        if getattr(self, '_w', None) is None:
            from scipy.spatial import cKDTree
            P, _, n = whole()
            self._w = np.concatenate([_trunk(self.names, P[:n]), _head(self.names, P[n:])])
            self._near = cKDTree(P)
        return self._w

    @property
    def body(self):
        return SHAPED

    def __reduce__(self):  # (the self-hit workers read a plain skeleton: hitpool.py)
        return (Skeleton, (), {k: v for k, v in self.__dict__.items() if k not in ('_w', '_near')})


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    sk.bone('hips', 'root', J['hips'], J['spine'])
    sk.bone('spine', 'hips', J['spine'], J['chest'])
    sk.bone('belly', 'spine', J['belly'], (0.0, 2.5, 0.85), kin=('hips', 'chest'))
    sk.bone('chest', 'spine', J['chest'], J['neck'])
    sk.bone('neck', 'chest', J['neck'], J['head'])
    sk.bone('head', 'neck', J['head'], J['crown'], kin=('chest', 'spine'))
    for s, f in (('L', lambda p: p), ('R', mx)):
        at = f(tuple(H + gug_face.EYE['at']))
        sk.bone('jaw' + s, 'head', f(J['jaw']), f((0.12, H[1] + 0.60, H[2] + 0.28)), kin=('neck', 'chest', 'spine', 'scapL', 'scapR'))
        sk.bone('eye' + s, 'jaw' + s, at, tuple(np.asarray(at) + 0.07 * gb.unit(np.array(gug_face.EYE['look']) * [1 if s == 'L' else -1, 1, 1])))
        sk.bone('brow' + s, 'jaw' + s, f(tuple(H + gug_face.BROW)), f(tuple(H + gug_face.BROW + np.array([0.0, 0.04, 0.10]))))
    for s, f in (('L', lambda p: p), ('R', mx)):
        sk.bone('scap' + s, 'chest', f(J['scap']), f(gb.SHOULDER), kin=('spine', 'neck', 'head'))
        sk.bone('arm' + s, 'scap' + s, f(gb.SHOULDER), f(gb.CROOK), kin=('chest', 'spine'))
        sk.bone('armlow' + s, 'arm' + s, f(gb.CROOK), f(gb.FORK), kin=('chest', 'spine', 'scap' + s))
        mid = 0.5 * (stand(s + 'A', gp.WRIST) + stand(s + 'B', gp.WRIST))
        sk.bone('fork' + s, 'armlow' + s, f(gb.FORK), tuple(mid))
        for w in 'AB':
            paw = s + w
            sk.bone('fore' + paw, 'fork' + s, stand(paw, ELBOW), stand(paw, gp.WRIST), kin=('armlow' + s,))
            sk.bone('hand' + paw, 'fore' + paw, stand(paw, gp.WRIST), stand(paw, (0.03, 0.62, 0.0)))
            a, b, c = (stand(paw, p) for p in gp.line('thumb'))
            sk.bone('thumb' + paw, 'hand' + paw, a, c)
            for name in ('index', 'middle', 'outer'):
                a, b, c = (stand(paw, p) for p in finger_line(name))
                sk.bone(name + paw, 'hand' + paw, a, b)
                sk.bone(name + 'Tip' + paw, name + paw, b, c + (c - b) * 0.8)
        for k, name in enumerate(('thigh', 'shin', 'foot', 'toes')):
            kin = {'thigh': ('spine', 'belly'), 'shin': ('hips',), 'foot': (), 'toes': ()}[name]
            up = 'hips' if k == 0 else ('thigh', 'shin', 'foot')[k - 1] + s
            sk.bone(name + s, up, f(J['leg'][k]), f(J['leg'][k + 1]), kin=kin)
    sk.bone('stone', 'root', tuple(gug_stone.AT), tuple(gug_stone.AT + 0.5 * gug_stone.LONG * gb.AXIS), kin=('hips', 'spine', 'chest'))
    sk.__class__ = Gug
    return sk


EASED = (45, 30)  # how many rounds the joined skin's fur and the head's are eased
_BODY = []


def whole():
    """The joined skin and the head as made, dense, their fur's lumps eased and each drawn again closed (a collapse stops at an edge that
    four faces share): points, triangles, how many of the points are the joined skin's."""
    if not _BODY:
        def make():
            P, Q = gug_field.joined()
            T = np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]])
            E, S = gug_field.head()
            P = gug_reduce.eased(P, T, 1.0 - 0.85 * np.maximum(_digits(P), rs.smooth(0.42, 0.30, P[:, 1])), EASED[0])
            E = gug_reduce.eased(E, S, 1.0 - 0.85 * _front(E), EASED[1])
            P, T, _ = tripo_field.closed(P, T, gug_field.VOXEL * 0.95)
            E, S, _ = tripo_field.closed(E, S, gug_field.FINE)
            return np.concatenate([P, E]), np.concatenate([T, S + len(P)]), np.array([len(P)])
        P, T, n = gug_field._kept('whole_' + gug_field.made(EASED), make)
        _BODY.append((P, T, int(n[0])))
    return _BODY[0]


_MESH = []


def body():
    """The mesh build.py collapses: each shell brought down to its own share first (gug_reduce.py)."""
    if not _MESH:
        _MESH.append(gug_field._kept('fine_' + gug_field.made(EASED, gug_reduce.WAY), _brought_down))
    return tuple(_MESH[0])


def _brought_down():
    P, T, n = whole()
    joined, head = T[(T < n).all(1)], T[(T >= n).all(1)] - n
    J, E = P[:n], P[n:]
    about = []
    for paw in PAWS:
        o = own(paw, J)
        near = (np.hypot(o[:, 0], o[:, 2]) < 0.62) & (o[:, 1] < 1.15) & (o[:, 1] > -0.1) & (np.abs(J[:, 0]) > 1.36)
        about.append((stand(paw, gp.WRIST), gug_reduce.PAW, near * rs.smooth(1.08, 0.84, o[:, 1])))
    for s in (1.0, -1.0):
        about.append((np.array([0.86 * s, 0.30, 0.0]), gug_reduce.SOLE, (J[:, 0] * s > 0) * rs.smooth(0.55, 0.32, J[:, 1])))
    parts = [gug_reduce.collapsed(J, joined, gug_reduce.JOINED, about),
             gug_reduce.collapsed(E, head, gug_reduce.HEAD, [(H + np.array([0.0, 0.62, 0.05]), gug_reduce.FACE, _front(E))])]
    out = [gug_reduce.fine(p, t) for p, t in parts]
    return np.concatenate([out[0][0], out[1][0]]), np.concatenate([out[0][1], out[1][1] + len(out[0][0])])


def _digits(p):
    """1 where a point is a paw's finger or thumb, 0 up its forearm."""
    out = np.zeros(len(p))
    for paw in PAWS:
        o = own(paw, p)
        near = (np.hypot(o[:, 0], o[:, 2]) < 0.55) & (o[:, 1] < 1.0) & (o[:, 1] > -0.1)
        out = np.maximum(out, near * rs.smooth(0.80, 0.62, o[:, 1]))
    return out


def _front(p):
    """1 on the lips, the lids and the brows of the head, 0 behind them."""
    h = p - H
    return rs.smooth(0.12, 0.22, h[:, 2]) * rs.smooth(0.34, 0.24, np.abs(h[:, 0])) * rs.smooth(-0.02, 0.05, h[:, 1])


def _paw(o):
    """The shares of one forearm's bones at points of its own frame: {bone: share}."""
    y = o[:, 1]
    hand = rs.smooth(1.05, 0.79, y)
    out = {'fore': 1.0 - hand}
    which, share = gp.finger_of(o)
    thumb = rs.smooth(-0.185, -0.265, o[:, 0]) * rs.smooth(0.94, 0.84, y)
    left = hand * (1.0 - thumb)
    out['thumb'] = hand * thumb
    order = list(gp.FINGERS)
    whole = np.zeros(len(o))
    for i, finger in enumerate(order):
        on = (which == i + 1) * share
        bone = 'outer' if finger in ('ring', 'little') else finger
        a, m, e = gp.line(finger)
        tip = np.zeros(len(o)) if finger == 'little' else rs.smooth(-0.05, 0.05, (o - m) @ gb.unit(e - a))
        out[bone] = out.get(bone, 0.0) + left * on * (1.0 - tip)
        out[bone + 'Tip'] = out.get(bone + 'Tip', 0.0) + left * on * tip
        whole = whole + on
    out['hand'] = left * (1.0 - whole)
    return out


def _trunk(names, p):
    """The joined skin's weights (N, B)."""
    col = {n: k for k, n in enumerate(names)}
    w = np.zeros((len(p), len(names)))
    s = np.where(p[:, 0] >= 0, 1.0, -1.0)
    q = p * np.stack([s, np.ones(len(p)), np.ones(len(p))], 1)  # everything as on its left
    x, y, z = q.T
    edge = np.interp(y, [1.5, 1.9, 2.1, 2.4, 2.7, 2.85, 3.0, 3.15, 3.9, 4.7], [1.43, 1.38, 1.32, 1.29, 1.24, 1.20, 1.14, 1.10, 1.10, 0.95])  # between the flank and the arm that hangs beside it
    soft = np.interp(y, [3.25, 3.9], [0.025, 0.28])
    arm = rs.smooth(edge - soft, edge + soft, x) * rs.smooth(1.00, 1.16, y)  # (a foot stands as far out as the paw that hangs over it)
    # the trunk
    up, top = rs.smooth(2.00, 2.75, y), rs.smooth(2.80, 3.65, y)
    neck = rs.smooth(4.26, 4.60, y) * rs.smooth(0.70, 0.40, x)
    head = neck * rs.smooth(4.62, 4.96, y)
    leg = np.maximum(rs.smooth(1.26, 1.04, y), rs.smooth(2.15, 1.40, y) * rs.smooth(0.0, 0.34, x))
    leg = leg * (1.0 - 0.92 * rs.smooth(-0.45, -0.92, z) * rs.smooth(1.18, 1.50, y))  # (the rump is the hips', however the thigh is drawn up)
    scap = 0.75 * rs.smooth(0.30, 0.90, x) * rs.smooth(3.55, 4.10, y) * (1.0 - neck)
    belly = 0.85 * rs.smooth(0.25, 0.75, z) * rs.smooth(1.70, 2.10, y) * rs.smooth(3.35, 2.90, y) * rs.smooth(1.0, 0.55, x)
    rest = 1.0 - arm
    trunk = {'hips': (1 - up) * (1 - leg), 'spine': up * (1 - top), 'chest': up * top * (1 - neck) * (1 - scap)}
    for name, share in trunk.items():
        w[:, col[name]] = rest * share * (1.0 - belly)
    w[:, col['belly']] = rest * belly * (1.0 - leg * (1 - up))
    w[:, col['neck']] = rest * (neck - head)
    w[:, col['head']] = rest * head
    shin = rs.smooth(1.34, 0.90, y)
    foot = rs.smooth(0.54, 0.28, y)
    toes = foot * rs.smooth(0.22, 0.42, z)
    legs = rest * leg * (1 - up) * (1.0 - belly)
    # the arm
    low = rs.smooth(-0.30, 0.30, (q - gb.CROOK) @ gb.unit(gb.UPPER + gb.LOWER))
    r = q - gug_field.ELBOW['at']
    along = r @ gb.LOWER
    across = np.linalg.norm(r - np.outer(along, gb.LOWER), axis=1)
    past = (np.hypot(np.maximum(along, 0.0) / gug_field.ELBOW['long'], across / gug_field.ELBOW['round']) - 1.0) * gug_field.ELBOW['long']
    fore = rs.smooth(-0.03, 0.15, past) * (along > 0)
    oa, ob = own('LA', q), own('LB', q)
    ra = np.hypot(oa[:, 0], oa[:, 2]) / gp._girth(oa[:, 1])
    rb = np.hypot(ob[:, 0], ob[:, 2]) / gp._girth(ob[:, 1])
    is_a = rs.smooth(-0.07, 0.07, rb - ra)
    for sgn, S in ((1.0, 'L'), (-1.0, 'R')):
        m = s == sgn
        for name, share in (('thigh', 1 - shin), ('shin', shin - foot), ('foot', foot - toes), ('toes', toes)):
            w[m, col[name + S]] += (legs * share)[m]
        w[m, col['scap' + S]] += (rest * scap * up * top * (1 - neck) * (1 - belly))[m]
        w[m, col['arm' + S]] += (arm * (1 - fore) * (1 - low))[m]
        w[m, col['armlow' + S]] += (arm * (1 - fore) * low)[m]
        for which, o, mine in (('A', oa, is_a), ('B', ob, 1.0 - is_a)):
            on = np.flatnonzero(m & (arm * fore * mine > 1e-4))
            if not len(on):
                continue
            share = (arm * fore * mine)[on]
            root = rs.smooth(1.36, 1.66, o[on][:, 1])  # (by the fork, the pair's own hinge)
            w[on, col['fork' + S]] += share * root
            for bone, v in _paw(o[on]).items():
                w[on, col[bone + S + which]] += share * (1.0 - root) * v
    return w / np.maximum(w.sum(1, keepdims=True), 1e-9)


def _head(names, p):
    """The head's weights (N, B): each half its own bone's in front of the slit's end, both the head's behind it, the brows their own."""
    col = {n: k for k, n in enumerate(names)}
    w = np.zeros((len(p), len(names)))
    h = p - H
    half = rs.smooth(-0.27, -0.05, h[:, 2])
    neck = 0.6 * rs.smooth(0.34, 0.06, h[:, 1]) * rs.smooth(0.10, -0.12, h[:, 2])
    for s, S in ((1.0, 'L'), (-1.0, 'R')):
        on = (h[:, 0] * s >= 0) if s > 0 else (h[:, 0] < 0)
        d = np.linalg.norm((h * [s, 1, 1] - gug_face.BROW) * [1.0, 1.25, 1.0], axis=1)
        brow = 0.9 * np.exp(-(d / 0.115) ** 2)
        w[on, col['jaw' + S]] = (half * (1 - brow))[on]
        w[on, col['brow' + S]] = (half * brow)[on]
    w[:, col['neck']] = (1 - half) * neck
    w[:, col['head']] = (1 - half) * (1 - neck)
    return w / np.maximum(w.sum(1, keepdims=True), 1e-9)
