"""
The gug's solver (docs/creature_models/gug.md, Phase 16b): jointed.py places its trunk and legs; this file turns its forked arms, its head
and the stone. What a clip keys, beside jointed.py's own channels (a side S is L or R, a paw LA LB RA RB):
  hand<S> (x, y, z)     where the middle between the pair's two wrists is, in the model        elbow<S>  which way the fork points
  hung<S> (0..1,)       how far the pair hangs from the shoulder instead: `hang<S>` (x, y, z) below where the trunk carries it
  palm<S> (x, y, z)     the way the pair's palms face, in the model (none: as the great arm turns them)
  clasp<S> (-1..1,)     -1 both palms face that way, 0 each half turned to its fellow (the rest), 1 palm to palm
  splay<S> (deg,)       the V wider                        wrist<S>, wrist<paw> (bend to the palm, aside to the thumb), degrees
  set<S> (0..1,)        how far the paws are held as `fing<S>` (the way the fingers point) and `down<S>` (the way the palms face) say
                        (`fing<paw>`, `down<paw>`: one paw its own way)
  curl<S>, curl<paw> (deg,)   the fingers closed     fan<S> (deg,)  spread     thumb<S> (deg,)     dig<paw> (thumb, index, middle, outer)
  scap<S> (pitch, yaw, roll)  beside its own share of the reach
  face (pitch, yaw, roll)     the way the head is held in the model: the neck and the head share the turn; `neck`, `head` are laid on it
  stone_held (0..1,)          the stone in the left pair's paws (1) or inside the trunk, put away (0)
  eye_out<S>, brow_up<S> (m,) an eye thrust out along its look, a brow lifted
Each forearm turns on its own length by half its paw's turn and the hand by the rest; what the pair must roll is shared between the great
arm, the fork and, past what a fork turns, the forearms. `measure` reads the bends and twists of a solved pose back.
"""

from __future__ import annotations

import numpy as np

import gug_body as gb
import gug_face
import gug_paw as gp
import gug_skin as skin
import gug_stone
import jointed
from rig import IDENT, between, euler, qinv, qmul, qnorm, qrot, quat, slerp, two_bone

TWIST = 75.0  # the most a great arm turns on its own length, degrees
FORKED = 66.0  # the most the pair turns at its fork: past it each forearm turns on its own length,
FORE = 32.0  # so much and no more: a palm asked further round than all of these stays short of it
SCAP = 0.24  # the shoulder blade's share of the arm's swing
SCAP_MOST = 26.0
NECK = 0.42  # the neck's share of what the head turns from the chest
LEAN = np.radians(20.0)  # how far ahead of straight down the fingers point as it stands on its knuckles
KNUCKLED = (np.array([0.0, -np.cos(LEAN), np.sin(LEAN)]), np.array([0.0, -np.sin(LEAN), -np.cos(LEAN)]))  # the way they point, the way the palms face


def unit(v):
    v = np.asarray(v, float)
    return v / max(float(np.linalg.norm(v)), 1e-9)


def of_matrix(m):
    """The quaternion of a rotation matrix."""
    t = np.trace(m)
    if t > 0:
        s = np.sqrt(t + 1.0) * 2
        return qnorm(np.array([(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s, 0.25 * s]))
    i = int(np.argmax(np.diag(m)))
    j, k = (i + 1) % 3, (i + 2) % 3
    s = np.sqrt(max(1.0 + m[i, i] - m[j, j] - m[k, k], 1e-12)) * 2
    q = np.zeros(4)
    q[i], q[3] = 0.25 * s, (m[k, j] - m[j, k]) / s
    q[j], q[k] = (m[j, i] + m[i, j]) / s, (m[k, i] + m[i, k]) / s
    return qnorm(q)


def framed(way, palm, hand):
    """An orthonormal frame (columns) of a way and the way a palm faces, `hand` its handedness."""
    way = unit(way)
    palm = unit(np.asarray(palm, float) - (np.asarray(palm, float) @ way) * way)
    return np.stack([hand * np.cross(way, palm), way, palm], 1)


def angle(a, b, about):
    """The signed turn from `a` to `b` about a unit axis they stand off, degrees."""
    a = a - (a @ about) * about
    b = b - (b @ about) * about
    return float(np.degrees(np.arctan2(np.cross(a, b) @ about, a @ b)))


class Side:
    """One arm's rest: what the solver measures its turns from."""

    def __init__(self, S):
        s = 1.0 if S == 'L' else -1.0
        m = np.array([s, 1.0, 1.0])
        self.S = S
        self.shoulder, self.crook, self.fork = gb.SHOULDER * m, gb.CROOK * m, gb.FORK * m
        self.axis, self.palm, self.across = gb.AXIS * m, gb.BACK * m, gb.ACROSS * m
        self.hand = float(np.sign(self.across @ np.cross(self.axis, self.palm)))
        self.arm = unit(self.fork - self.shoulder)
        self.low = unit(self.fork - self.crook)
        self.long = float(np.linalg.norm(self.fork - self.shoulder))
        self.paws = {}
        wrists = {}
        for w in 'AB':
            paw = S + w
            at = lambda p: skin.stand(paw, p)  # noqa: E731
            wrists[w] = at(gp.WRIST)
            way = unit(at(gp.WRIST) - at(skin.ELBOW))
            palm = at((0.0, 0.0, 1.0)) - at((0.0, 0.0, 0.0))
            palm = unit(palm - (palm @ way) * way)
            thumb = at((-1.0, 0.0, 0.0)) - at((0.0, 0.0, 0.0))
            digits = {}
            for name in ('index', 'middle', 'outer'):
                a, _, c = (at(p) for p in skin.finger_line(name))
                digits[name] = unit(np.cross(unit(c - a), palm))
            a, _, c = (at(p) for p in gp.line('thumb'))
            digits['thumb'] = unit(np.cross(unit(c - a), unit(at((0.05, 0.62, 0.30)) - c)))
            self.paws[w] = {'way': way, 'palm': palm, 'hinge': unit(np.cross(way, palm)), 'aside': unit(np.cross(way, thumb)), 'digits': digits,
                            'open': angle(palm, self.palm, way), 'hand': float(np.sign(np.linalg.det(np.stack([np.cross(way, palm), way, palm], 1)))),
                            'splay': 1.0 if w == 'A' else -1.0}
        self.mid = 0.5 * (wrists['A'] + wrists['B'])
        self.short = float(np.linalg.norm(self.mid - self.fork))
        self.apart = unit(np.cross(self.axis, self.across))  # turning the way of the pair toward its outer side
        sc = np.array(skin.J['scap']) * m
        self.reach = unit(self.mid - sc)


ARMS = {S: Side(S) for S in 'LR'}
FAN = {'index': -1.0, 'middle': 0.0, 'outer': 1.0}
_LIMBS = {}


def limbs(sk):
    if id(sk) not in _LIMBS:
        _LIMBS[id(sk)] = jointed.Limbed(sk, trunk=['hips', 'spine', 'chest'], arms={}, legs={s: ('thigh' + s, 'shin' + s, 'foot' + s) for s in 'LR'})
    return _LIMBS[id(sk)]


def _one(ch, name, default=0.0):
    return float(np.asarray(ch.get(name, default), float).ravel()[0])


def _head(sk, ch, rot, chest):
    want = euler(*ch.v('face'))
    turn = qmul(qinv(chest), want)
    if turn[3] < 0:
        turn = -turn
    neck = qmul(slerp(IDENT, turn, NECK), euler(*ch.v('neck')))
    rot['neck'] = neck
    rot['head'] = qmul(qmul(qinv(qmul(chest, neck)), want), euler(*ch.v('head')))


def _carried(sk, a, chest_q, chest_p):
    """Where the trunk alone carries the shoulder."""
    return chest_p + qrot(chest_q, a.shoulder - sk.head[sk.index('chest')])


def _target(sk, a, ch, chest_q, chest_p):
    """Where the middle between the pair's wrists is asked to be."""
    hung = min(1.0, max(0.0, _one(ch, 'hung' + a.S)))
    out = ch.v('hand' + a.S, a.mid)
    if hung > 0:
        out = out * (1.0 - hung) + hung * (_carried(sk, a, chest_q, chest_p) + ch.v('hang' + a.S))
    return out


def _blade(sk, a, ch, chest_q, chest_p, target):
    """The shoulder blade's own turn as the arm reaches for `target`, its turn in the model, and where that puts the shoulder."""
    i = sk.index('scap' + a.S)
    at = chest_p + qrot(chest_q, sk.head[i] - sk.head[sk.index('chest')])
    swing = between(a.reach, qrot(qinv(chest_q), target - at))
    deg = 2 * np.degrees(np.arccos(np.clip(abs(swing[3]), 0, 1)))
    own = qmul(euler(*ch.v('scap' + a.S)), slerp(IDENT, swing, min(SCAP, SCAP_MOST / max(deg, 1e-6))))
    blade = qmul(chest_q, own)
    return own, blade, at + qrot(blade, a.shoulder - sk.head[i])


def trunk(sk, ch):
    """The chest's turn and place in the model for a frame's channels."""
    rot, pos, _ = limbs(sk).solve(sk, ch)
    wq, wp = sk.world({k: v for k, v in rot.items() if k in ('root', 'hips', 'spine', 'chest')}, pos)
    c = sk.index('chest')
    return wq[c], wp[c]


def shoulders(sk, ch):
    """{side: where the trunk alone carries its shoulder} for a frame's channels."""
    q, p = trunk(sk, ch)
    return {S: _carried(sk, a, q, p) for S, a in ARMS.items()}


def reaching(sk, ch, S, chest=None):
    """The shoulder as the arm reaches, what it is asked to reach, and how far it can."""
    a = ARMS[S]
    q, p = chest or trunk(sk, ch)
    target = _target(sk, a, ch, q, p)
    return _blade(sk, a, ch, q, p, target)[2], target, a.long + a.short


def _arm(sk, a, ch, rot, chest_q, chest_p, said):
    """One great arm and its pair: rotations by bone, and the pair's own turn and the middle of its palms in the model."""
    S = a.S
    target = _target(sk, a, ch, chest_q, chest_p)
    rot['scap' + S], blade, shoulder = _blade(sk, a, ch, chest_q, chest_p, target)
    s = 1.0 if S == 'L' else -1.0
    far = float(np.linalg.norm(target - shoulder))
    if far > a.long + a.short + 0.004:
        said.append(f'hand{S} is {far - a.long - a.short:.3f} m out of reach')
    fork, wrist = two_bone(shoulder, a.long, a.short, target, ch.v('elbow' + S, (0.6 * s, 0.1, -0.8)))
    up = unit(fork - shoulder)
    way = unit(wrist - fork)
    arm = jointed.aim(blade, a.arm, up)
    plain = jointed.aim(arm, a.axis, way)
    palm = ch.v('palm' + S)
    off = palm - (palm @ way) * way
    twist = 0.0
    if np.linalg.norm(off) > 1e-3:
        roll = angle(qrot(plain, a.palm), off, way)
        twist = TWIST * np.tanh(0.8 * roll * (0.5 + 0.5 * float(up @ way)) / TWIST)
    arm = qmul(quat(up, 0.4 * twist), arm)
    rot['arm' + S] = qmul(qinv(blade), arm)
    rot['armlow' + S] = quat(a.low, 0.6 * twist)
    low = qmul(arm, rot['armlow' + S])
    pair = jointed.aim(low, a.axis, way)
    over = 0.0
    if np.linalg.norm(off) > 1e-3:
        roll = angle(qrot(pair, a.palm), off, way)
        own = float(np.clip(roll, -FORKED, FORKED))
        over = float(np.clip(roll - own, -FORE, FORE))
        pair = qmul(quat(way, own), pair)
    rot['fork' + S] = qmul(qinv(low), pair)
    clasp, splay = _one(ch, 'clasp' + S), _one(ch, 'splay' + S)
    held = min(1.0, max(0.0, _one(ch, 'set' + S)))
    hands = {}
    for w, p in a.paws.items():
        paw = S + w
        turn = -clasp * p['open'] + _one(ch, 'twist' + paw) + over
        rot['fore' + paw] = qmul(quat(a.apart, p['splay'] * splay), quat(p['way'], 0.5 * turn))
        bend = ch.v('wrist' + S, (0.0, 0.0))[:2] + ch.v('wrist' + paw, (0.0, 0.0))[:2]
        own = qmul(quat(p['way'], 0.5 * turn), qmul(quat(p['aside'], bend[1]), quat(p['hinge'], bend[0])))
        fore = qmul(pair, rot['fore' + paw])
        if held > 1e-6:
            want = framed(ch.v('fing' + paw, ch.v('fing' + S)), ch.v('down' + paw, ch.v('down' + S)), p['hand']) @ framed(p['way'], p['palm'], p['hand']).T
            own = slerp(own, qmul(qinv(fore), of_matrix(want)), held)
        rot['hand' + paw] = own
        hands[w] = qmul(fore, own)
        curl = _one(ch, 'curl' + S) + _one(ch, 'curl' + paw)
        each = ch.v('dig' + paw, (0.0, 0.0, 0.0, 0.0))
        fan = _one(ch, 'fan' + S)
        for k, name in enumerate(('index', 'middle', 'outer')):
            c = curl + each[1 + k]
            rot[name + paw] = qmul(quat(p['aside'], -FAN[name] * fan), quat(p['digits'][name], 0.62 * c))
            rot[name + 'Tip' + paw] = quat(p['digits'][name], 0.78 * c)
        rot['thumb' + paw] = quat(p['digits']['thumb'], 0.55 * curl + _one(ch, 'thumb' + S) + each[0])
    mid = wrist + qrot(pair, 0.29 * a.axis)
    return pair, mid


def solve(sk, ch):
    """One frame's channels as each bone's rotation and offset."""
    rot, pos, said = limbs(sk).solve(sk, ch)
    for name in list(rot):
        if name.startswith(('scap', 'arm', 'fork', 'neck', 'head', 'stone')):
            del rot[name]
    wq, wp = sk.world(rot, pos)
    c = sk.index('chest')
    _head(sk, ch, rot, wq[c])
    put_away = wp[c] + qrot(wq[c], gug_stone.AT - sk.head[c]) - gug_stone.AT  # (the stone's speck goes where the trunk goes, inside it)
    pos['stone'] = put_away
    for S, a in ARMS.items():
        pair, mid = _arm(sk, a, ch, rot, wq[c], wp[c], said)
        if S == 'L':
            held = _one(ch, 'stone_held')
            if held > 0:
                turn = qmul(pair, euler(*ch.v('stone')))
                rot['stone'] = slerp(IDENT, turn, held)
                pos['stone'] = (mid + qrot(pair, gug_stone.HOLD * gb.AXIS + ch.v('stone_off')) - gug_stone.AT) * held + put_away * (1.0 - held)
    for S, s in (('L', 1.0), ('R', -1.0)):
        out, lift = _one(ch, 'eye_out' + S), _one(ch, 'brow_up' + S)
        if out:
            pos['eye' + S] = out * unit(np.array(gug_face.EYE['look']) * [s, 1, 1])
        if lift:
            pos['brow' + S] = lift * unit((0.25 * s, 0.9, 0.3))
    return rot, pos, said


def measure(sk, rot):
    """The bends and twists of a solved pose, degrees: {paw: (wrist bend, hand and forearm twist), S: (great arm twist, fork twist)}."""
    out = {}

    def swing_twist(q, axis):
        t = 2 * np.degrees(np.arctan2(float(np.asarray(q[:3]) @ axis), float(q[3])))
        t = (t + 180) % 360 - 180
        return float(np.degrees(np.arccos(np.clip(qrot(q, axis) @ axis, -1, 1)))), t
    for S, a in ARMS.items():
        out[S] = (swing_twist(rot['armlow' + S], a.low)[1] / 0.6, swing_twist(rot['fork' + S], a.axis)[1])
        for w, p in a.paws.items():
            bend, turn = swing_twist(rot['hand' + S + w], p['way'])
            out[S + w] = (bend, turn + swing_twist(rot['fore' + S + w], p['way'])[1])
    return out
