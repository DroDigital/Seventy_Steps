"""
How the Other Gods are posed (docs/creature_models/other_gods.md). The trunk is turned joint by joint from its hips. A foot stands where it
was set down: its leg reaches it through two short bones, and where the leg is too short, which with these legs is always, the thigh is drawn
down out of the sack, and where there is no room for it, up into it: what holds them is only hide. The arms come already hung
(other_gods_rope.py), a turn for each of their bones. A feeler leans out of the crown and is waved along its three bones.

Channels (metres, degrees): `root`, `root_rot` the whole of it (its fall alone); `hips`, `hips_rot`; `t1`..`t5`, `snout`, `tip`; the hung hide
`belly`, `rump`, `flankL`, `flankR`, `back`; `foot<s>` where a sole stands from where it was made (across, up, ahead), `foot<s>_rot` how it is
pitched (its heel up is positive, over the balls; its toes up over the heel), yawed and rolled; `toes<s>`; `tuck<s>` (0..1) how far a foot goes
with the hips and not the ground, `tuckat<s>` where it is carried then; `arm<a>` the eight turns of an arm; `feel` (lean back, to its left, how
far they open), `feelwave` (degrees, where its beat has come to).
"""

from __future__ import annotations

from math import pi, sin

import numpy as np

import other_gods_body as made_by
import other_gods_limbs as parts
from rig import IDENT, euler, qinv, qmul, qrot, quat, slerp

TRUNK = made_by.TRUNK
HANGS = tuple(made_by.HANGS)
SIDES = {'L': 1.0, 'R': -1.0}
SOLE = np.array([0.90, 0.0, 0.10])  # the middle of its left sole as made
HEEL = np.array([0.90, 0.0, -0.62])
_LEG = {s: {b: np.array(at) * [m, 1.0, 1.0] for b, at in made_by.LEG.items()} for s, m in SIDES.items()}
L1 = float(np.linalg.norm(np.subtract(made_by.LEG['shin'], made_by.LEG['thigh'])))
L2 = float(np.linalg.norm(np.subtract(made_by.LEG['foot'], made_by.LEG['shin'])))
STRAIGHT, FOLDED = 0.985 * (L1 + L2), 0.70 * (L1 + L2)  # how far its ankle may be from its thigh before the thigh is drawn after it, and how near
_BOW = {}  # the way each leg's knee stands off the line from its thigh to its ankle, as made
for _s, _r in _LEG.items():
    _d = (_r['foot'] - _r['thigh']) / np.linalg.norm(_r['foot'] - _r['thigh'])
    _k = _r['shin'] - _r['thigh']
    _BOW[_s] = (_k - _d * float(_k @ _d)) / np.linalg.norm(_k - _d * float(_k @ _d))
DRAWN = 0.75  # metres: the furthest a thigh is drawn
FEEL_ON = [TRUNK[4 + int(f[0])] for f in parts._FEEL]


def placed(s, foot, turn):
    """The ankle, and the foot's own turn, of a foot whose sole stands `foot` from where it was made, turned by `turn` (pitch, yaw, roll)."""
    m = SIDES[s]
    side = np.array([m, 1.0, 1.0])
    pitch, yaw, roll = turn
    about = (_LEG[s]['toes'] if pitch > 0.0 else HEEL * side) - SOLE * side
    qy, qp = euler(0.0, yaw, 0.0), euler(pitch, 0.0, roll)
    ankle = _LEG[s]['foot'] - SOLE * side
    return np.asarray(foot, float) + SOLE * side + qrot(qy, about + qrot(qp, ankle - about)), qmul(qy, qp)


_UNDER = np.array([(0.90, 0.0, -0.80), (0.90, 0.0, -0.40), (0.90, 0.0, 0.05), (0.90, 0.0, 0.38)])  # its left sole, from the back of the heel to the balls
_TOES = np.array([(0.90, 0.0, 0.42), (0.90, 0.0, 0.75), (0.90, 0.03, 1.06)])


def clear(s, pitch, toes):
    """How far a foot so pitched, its toes so bent, must be raised for no part of its sole to be under the ground."""
    side = np.array([SIDES[s], 1.0, 1.0])
    at, q = placed(s, (0.0, 0.0, 0.0), (pitch, 0.0, 0.0))
    joint = at + qrot(q, _LEG[s]['toes'] - _LEG[s]['foot'])
    qt = qmul(q, euler(toes, 0.0, 0.0))
    low = min([float((at + qrot(q, p * side - _LEG[s]['foot']))[1]) for p in _UNDER] + [float((joint + qrot(qt, p * side - _LEG[s]['toes']))[1]) for p in _TOES])
    return max(0.0, -low)


def leg(s, hq, hp, ankle, foot_q):
    """A leg's three turns, where its thigh is drawn to (from its rest, in the hips' own frame), and how far short it falls."""
    rest = _LEG[s]
    root = hp + qrot(hq, rest['thigh'] - made_by.SACK[0])
    d = ankle - root
    far = float(np.linalg.norm(d))
    way = d / max(far, 1e-9)
    over = _soft(far - STRAIGHT) - _soft(FOLDED - far)
    short = max(0.0, abs(over) - DRAWN)
    over = float(np.clip(over, -DRAWN, DRAWN))
    root = root + way * over
    far = min(max(far - over, 0.2), L1 + L2 - 1e-4)
    out = qrot(hq, _BOW[s]) + qrot(foot_q, _BOW[s])
    out = out - way * float(out @ way)
    out /= max(float(np.linalg.norm(out)), 1e-9)
    a = float(np.arccos(np.clip((L1 * L1 + far * far - L2 * L2) / (2 * L1 * far), -1.0, 1.0)))
    knee = root + L1 * (np.cos(a) * way + np.sin(a) * out)
    q1 = _aim(rest['shin'] - rest['thigh'], _BOW[s], knee - root, out)
    q2 = _aim(rest['foot'] - rest['shin'], _BOW[s], ankle - knee, out)
    return (qmul(qinv(hq), q1), qmul(qinv(q1), q2), qmul(qinv(q2), foot_q)), qrot(qinv(hq), way * over), short, (root, knee)


def _soft(x, k=0.05):
    """Nought below nought and `x` above it, going from one to the other without a corner."""
    return float(k * np.logaddexp(0.0, x / k)) if x < 12 * k else float(x)


def _frame(d, out):
    d = d / np.linalg.norm(d)
    z = out - d * float(out @ d)
    z /= np.linalg.norm(z)
    return np.stack([np.cross(d, z), d, z], 1)


def _aim(was, bow, now, out):
    """The turn that carries a bone's rest line on to `now`, and the way its leg was bowed at rest toward `out`."""
    m = _frame(np.asarray(now, float), out) @ _frame(np.asarray(was, float), bow).T
    w = np.sqrt(max(0.0, 1.0 + m[0, 0] + m[1, 1] + m[2, 2])) / 2
    if w > 1e-3:
        return np.array([(m[2, 1] - m[1, 2]) / (4 * w), (m[0, 2] - m[2, 0]) / (4 * w), (m[1, 0] - m[0, 1]) / (4 * w), w])
    i = int(np.argmax(np.diag(m)))
    j, k = (i + 1) % 3, (i + 2) % 3
    r = np.sqrt(1.0 + m[i, i] - m[j, j] - m[k, k])
    q = np.zeros(4)
    q[i], q[j], q[k], q[3] = r / 2, (m[j, i] + m[i, j]) / (2 * r), (m[k, i] + m[i, k]) / (2 * r), (m[k, j] - m[j, k]) / (2 * r)
    return q


def trunk(ch):
    """The world's turn and place of each bone of the trunk, as the channels have it: {bone: (q, p)}."""
    q, p = euler(*ch.v('root_rot')), ch.v('root')
    at = made_by.SACK[0]
    out = {}
    q, p = qmul(q, euler(*ch.v('hips_rot'))), p + qrot(q, at + ch.v('hips'))
    out['hips'] = (q, p)
    joints = np.concatenate([made_by.SACK, parts.NECK])
    for i, b in enumerate(TRUNK[1:], 1):
        p = p + qrot(q, joints[i] - joints[i - 1])
        q = qmul(q, euler(*ch.v(b)))
        out[b] = (q, p)
    return out


def ankles(ch, s, hips):
    """Where a foot's ankle is and how it is turned: on the ground where it stands, or carried with the hips."""
    at, q = placed(s, ch.v('foot' + s), ch.v('foot' + s + '_rot'))
    k = float(ch.v('tuck' + s, 0.0).ravel()[0])
    if k > 0.0:
        hq, hp = hips
        up = hp + qrot(hq, _LEG[s]['foot'] - made_by.SACK[0] + ch.v('tuckat' + s))
        uq = qmul(hq, euler(*ch.v('tuckrot' + s)))
        at, q = at + (up - at) * k, slerp(q, uq, k)
    return at, q


def solve(sk, ch):
    rot, pos, said = {}, {}, []
    rot['root'], pos['root'] = euler(*ch.v('root_rot')), ch.v('root')
    rot['hips'], pos['hips'] = euler(*ch.v('hips_rot')), ch.v('hips')
    for b in (*TRUNK[1:], *HANGS):
        rot[b] = euler(*ch.v(b))
    hq, hp = trunk(ch)['hips']
    for s in SIDES:
        at, q = ankles(ch, s, (hq, hp))
        (a, b, c), drawn, short, _ = leg(s, hq, hp, at, q)
        rot['thigh' + s], rot['shin' + s], rot['foot' + s] = a, b, c
        rot['toes' + s] = euler(*np.resize(np.append(np.atleast_1d(ch.v('toes' + s, 0.0)), [0.0, 0.0]), 3))
        pos['thigh' + s] = drawn
        if short > 0.0:
            said.append(f'foot{s} is {short:.4f} m out of reach')
    for a in parts.ARMS:
        got = ch.get('arm' + a)
        if got is not None:
            for b, q in zip((*parts.bones(a), *parts.paw(a)), np.asarray(got).reshape(-1, 4)):
                rot[b] = q
    _feelers(rot, ch)
    return rot, pos, said


def _feelers(rot, ch):
    back, left, wide = ch.v('feel')
    deep, beat = ch.v('feelwave', (0.0, 0.0))[:2]
    for i, (_, around, long, _) in enumerate(parts._FEEL):
        a = around * pi / 180.0
        out = np.array([sin(a), 0.0, -0.35])  # (which way it opens: out from the ridge of the neck, and back)
        axis = np.array([out[2], 0.0, -out[0]])
        for k, b in enumerate(parts.feeler_bones(i)):
            late = beat - 0.85 * k - 1.9 * i
            q = quat((1.0, 0.0, 0.0), -(0.5 - 0.1 * k) * back + deep * (0.6 + 0.35 * k) * sin(late))
            q = qmul(quat((0.0, 0.0, 1.0), -(0.45 - 0.05 * k) * left + 0.7 * deep * (0.6 + 0.35 * k) * sin(late + 2.3 * i + 1.1)), q)
            rot[b] = qmul(quat(axis, (0.55 - 0.1 * k) * wide), q) if abs(wide) > 1e-6 else q


__all__ = ['solve', 'trunk', 'leg', 'ankles', 'IDENT']
