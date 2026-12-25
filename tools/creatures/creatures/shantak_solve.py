"""
The shantak's solver (shantak.py): one frame's channels into each bone's turn. Angles in degrees, metres; pitch noses down, yaw turns to
its left, roll about ahead; a side is L or R, and both sides are given as the left is (the right is its mirror).

  root, hips (x, y, z)         the whole body's place, the hips' place     root_rot, hips_rot, <trunk, neck, head, tail bone> (pitch, yaw, roll)
  gape (deg,)                  how far the jaw hangs open: 0 shut, 38 as it was made
  leer<S> (deg,)               the lip's corner drawn up off the teeth     ear<S> (laid back, turned out, 0)
  flap<S> (arm, fore, hand)    a wing raised about the trunk's own line (- beaten down toward the breast): the arm, then each part more
  lie<S> (sweep, twist, turn)  the whole wing swept forward, its trailing edge raised, the hand's twist more than the arm's
  fold<S> (0..1,)              the wing's reach: 0 stretched wide, 1 gathered in
  web<S> (cup, curl, fan)      the fingers bent toward the breast at the wrist, at their middle joints; spread apart
  scap<S> (up, ahead, 0)       the shoulder blade's own
  leg<S> (thigh, shin, shank)  each hinge from its rest, back                hip<S> (yaw, roll)   the leg turned out, spread from its fellow
  foot<S>_rot (pitch, yaw, roll) from the shank                              toes<S> (curl, spread)
  ground (0..1,)               1: its feet are set down: foot<S> (x, y, z), shank<S> (lean,), foot<S>_rot are then the ground's own (IK)
"""

from __future__ import annotations

import numpy as np

import shantak
from rig import IDENT, between, euler, qinv, qmul, qrot, quat, two_bone
from shantak_rig import AXIS, FINGERS, FRONT, J, NECK, SIDES, TAIL

X = np.array([1.0, 0.0, 0.0])
SHUT = 38.0  # degrees between the jaws as they were made: gape's nought


def _plane(v):
    """A direction's angle in the wing's plane (out along the arm, up the trunk), in degrees."""
    return float(np.degrees(np.arctan2(v @ AXIS, v[0])))


def _lines():
    wrist, elbow, shoulder = (np.array(J[k]) for k in ('wrist', 'elbow', 'shoulder'))
    out = {'arm': elbow - shoulder, 'fore': wrist - elbow, 'sail': np.array(J['sail'][1]) - np.array(J['sail'][0])}
    for k, (_, tip) in zip(FINGERS, J['fingers']):
        out[k] = np.array(tip) - wrist
    return out


LINE = _lines()  # each wing bone's line at rest (the left's)
AT = {k: _plane(v) for k, v in LINE.items()}  # and its angle in the wing's plane
WIDE = {'arm': 8.0, 'fore': 23.0, 1: -8.0, 2: -40.0, 3: -66.0, 4: -93.0, 'sail': -103.0}  # stretched for the beat
GATHERED = {'arm': -52.0, 'fore': 70.0, 1: -72.0, 2: -81.0, 3: -89.0, 4: -96.0, 'sail': -100.0}  # drawn in, the wrist high
BEND = {}  # the axis each finger bends about toward the breast
for _k in (*FINGERS, 'sail'):
    _a = np.cross(LINE[_k], FRONT)
    BEND[_k] = _a / np.linalg.norm(_a)


def turn(axis, deg, s):
    """A turn about an axis of the left side, or its mirror on the right."""
    a = np.asarray(axis, float)
    return quat(a if s == 'L' else a * [1.0, -1.0, -1.0], deg)


def chain(*qs):
    out = qs[0]
    for q in qs[1:]:
        out = qmul(out, q)
    return out


def wing_turns(ch, s):
    """One wing's bones' local turns from its channels."""
    f1, f2, f3 = ch.v('flap' + s)
    sweep, twist, more = ch.v('lie' + s)
    fold = float(ch.v('fold' + s, (0.0,))[0])
    cup, curl, fan = ch.v('web' + s)
    up, ahead, _ = ch.v('scap' + s)
    at = lambda k: WIDE[k] + (GATHERED[k] - WIDE[k]) * fold - AT[k]  # noqa: E731
    blade = qmul(turn(AXIS, 0.22 * f1 + up, s), turn(FRONT, 0.2 * sweep + ahead, s))
    whole = lambda flap, tw: chain(turn(AXIS, flap, s), turn(FRONT, sweep, s), turn(X, tw, s))  # noqa: E731
    arm = qmul(whole(f1, 0.6 * twist), turn(FRONT, at('arm'), s))
    fore = qmul(whole(f1 + f2, twist), turn(FRONT, at('fore'), s))
    hand = whole(f1 + f2 + f3, twist + more)
    out = {'scap' + s: blade, f'wing{s}1': qmul(qinv(blade), arm), f'wing{s}2': qmul(qinv(arm), fore)}
    for k in FINGERS:
        spread = fan * (2.5 - k) / 1.5
        q = chain(hand, turn(FRONT, at(k) + spread, s), turn(BEND[k], cup * (0.6 + 0.15 * k), s))
        out[f'web{s}{k}'] = qmul(qinv(fore), q)
        out[f'web{s}{k}t'] = turn(BEND[k], curl * (0.7 + 0.12 * k), s)
    sail = chain(whole(0.55 * f1, 0.6 * twist), turn(FRONT, at('sail') - 0.3 * sweep, s), turn(BEND['sail'], 0.8 * cup + 0.3 * curl, s))
    out['sail' + s] = qmul(qinv(arm), sail)
    return out


def toes(ch, s):
    """The toes' turns: closed under the foot (- opened), and spread apart."""
    curl, spread = ch.v('toes' + s, (0.0, 0.0))[:2]
    m = 1.0 if s == 'L' else -1.0
    out = {}
    for k, fan in ((1, -1.0), (2, 0.0), (3, 1.0)):
        out[f'toe{s}{k}'] = qmul(quat((0, 1, 0), m * fan * spread), quat(X, curl))
    out[f'toe{s}4'] = quat(X, -0.9 * max(curl, 0.0) - 0.4 * spread)  # the hind toe closes to meet them (bent back, they leave it be)
    return out


def solve(sk, ch):
    rot, pos, said = {}, {}, []
    wq, wp = {}, {}
    ground = float(ch.v('ground', (0.0,))[0])

    def put(name, local):
        i = sk.index(name)
        p = sk.parent[i]
        rot[name] = local
        move = pos.get(name, 0.0)
        if p < 0:
            wq[name], wp[name] = local, sk.offset(i) + move
        else:
            up = sk.names[p]
            wq[name] = qmul(wq[up], local)
            wp[name] = wp[up] + qrot(wq[up], sk.offset(i) + move)

    pos['root'] = ch.v('root') + shantak.HANG * (1.0 - ground)
    put('root', euler(*ch.v('root_rot')))
    pos['hips'] = ch.v('hips')
    put('hips', euler(*ch.v('hips_rot')))
    for name in ('spine', 'chest', *NECK, 'head', *TAIL):
        put(name, euler(*ch.v(name)))
    put('jaw', quat(X, float(ch.v('gape', (SHUT,))[0]) - SHUT))
    for s in SIDES:
        m = 1.0 if s == 'L' else -1.0
        put('lip' + s, quat(X, -float(ch.v('leer' + s, (0.0,))[0])))
        back, wide, _ = ch.v('ear' + s)
        put('ear' + s, euler(-back, m * wide, -m * 0.5 * wide))
        for name, q in wing_turns(ch, s).items():
            put(name, q)
        if ground < 0.5:
            t, h, k = ch.v('leg' + s)
            yaw, roll = ch.v('hip' + s, (0.0, 0.0))[:2]
            put('thigh' + s, euler(t, m * yaw, m * roll))
            put('shin' + s, quat(X, h))
            put('shank' + s, quat(X, k))
            put('foot' + s, euler(*(ch.v(f'foot{s}_rot') * [1.0, m, m])))
        else:
            said += _stand(sk, ch, s, m, wq, wp, put)
        for name, q in toes(ch, s).items():
            put(name, q)
    return {k: v for k, v in rot.items() if np.abs(v - IDENT).max() > 1e-9}, pos, said


def _stand(sk, ch, s, m, wq, wp, put):
    """A leg whose foot is set on the ground: its joints found from where the foot is and how far the shank leans back."""
    head = lambda n: sk.head[sk.index(n)]  # noqa: E731
    thigh, shin, shank, foot = (n + s for n in ('thigh', 'shin', 'shank', 'foot'))
    long = [float(np.linalg.norm(head(b) - head(a))) for a, b in ((thigh, shin), (shin, shank), (shank, foot))]
    hip = wp['hips'] + qrot(wq['hips'], sk.offset(sk.index(thigh)))
    target = ch.v('foot' + s, head(foot))
    lean = np.radians(float(ch.v('shank' + s, (14.0,))[0]))
    hock = target + long[2] * np.array([0.0, np.cos(lean), -np.sin(lean)])
    said = []
    short = float(np.linalg.norm(hock - hip)) - long[0] - long[1]
    if short > 0.004:
        said.append(f'foot{s} is {short:.3f} m out of reach')
    knee, hock = two_bone(hip, long[0], long[1], hock, np.array([0.3 * m, 0.2, 1.0]))
    way = ((thigh, 'hips', shin, knee - hip), (shin, thigh, shank, hock - knee), (shank, shin, foot, target - hock))
    for name, up, end, to in way:
        rest = head(end) - head(name)
        world = qmul(between(qrot(wq[up], rest), to), wq[up])
        put(name, qmul(qinv(wq[up]), world))
    put(foot, qmul(qinv(wq[shank]), euler(*(ch.v(f'foot{s}_rot') * [1.0, m, m]))))
    return said
