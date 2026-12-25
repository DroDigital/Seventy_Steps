"""
The robed High Priest's arms inside his sleeves (docs/creature_models/high_priest.md; Phase 16c, 2026-12-22): "silk-covered paws". There
is no bone in them: an arm draws out to a quarter more than its length where a blow asks it, and its shoulder slips forward under the
cape. A paw lies on the flute where a clip has it grip (and where an arm cannot come to the flute, the flute comes to the arm:
`brought`), or goes free to where the clip puts it; either way its wrist is held to what a wrist can do (BEND, TWIST), the paw giving
way to the arm. A sleeve with nothing in it (`fall<S>`) goes down to the floor and lies there flat, its shoulder, its elbow and its paw
each in its own time.

All in the frame of `root`, metres, degrees; `S` is L or R.
"""

from __future__ import annotations

import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..'))
import high_priest_body as built  # noqa: E402
import high_priest_props as props  # noqa: E402
from region_skin import smooth  # noqa: E402
from rig import between, qinv, qmul, qnorm, qrot, quat, slerp, two_bone  # noqa: E402

BONES = ('slv', 'arm', 'fore', 'paw', 'tip', 'hangA', 'hangB')
JOINTS = {s: [np.asarray(p, float) for p in built.ARM[s]] for s in 'LR'}
LONGS = {s: [float(np.linalg.norm(b - a)) for a, b in zip(JOINTS[s], JOINTS[s][1:])] for s in 'LR'}
HANGS = {s: [np.asarray(h, float) for h in built.HANG[s]] for s in 'LR'}
MOST = 1.28  # an arm draws out so far
ON = 0.062  # metres from the flute's own line to the middle of a paw that lies on it
BEND = 56.0  # the most a paw is bent on its forearm
TWIST = 70.0  # and turned about it
ALONG = 0.55  # how much of what of a paw's way runs along the flute is taken out of it (one would lie square across it)
FLAT = np.array([0.50, 0.84, 0.92])  # an empty sleeve, of a full one: how thick, how long, how deep in its hang
THICK = 0.06  # metres: how high its middle lies,
FOLDS = (0.95, 1.55, 0.80, 1.45, 0.85)  # joint by joint: two soft folds along it,
WINDS = (0.0, 1.0, 0.3, 1.15)  # and it lies in a slack bend and back
DOWN = np.array([0.0, -1.0, 0.0])
PAW = {s: props.basis(JOINTS[s][4] - JOINTS[s][2], built.BACK[s]) for s in 'LR'}  # each covered paw's own axes at rest


def unit(v):
    v = np.asarray(v, float)
    return v / max(float(np.linalg.norm(v)), 1e-9)


def turn_of(m):
    """A rotation matrix as a quaternion (x, y, z, w)."""
    t = np.trace(m)
    if t > 0.0:
        r = np.sqrt(1.0 + t) * 2.0
        return qnorm(np.array([(m[2, 1] - m[1, 2]) / r, (m[0, 2] - m[2, 0]) / r, (m[1, 0] - m[0, 1]) / r, r / 4.0]))
    i = int(np.argmax(np.diag(m)))
    j, k = (i + 1) % 3, (i + 2) % 3
    r = np.sqrt(max(1.0 + m[i, i] - m[j, j] - m[k, k], 1e-12)) * 2.0
    q = np.zeros(4)
    q[i], q[j], q[k], q[3] = r / 4.0, (m[j, i] + m[i, j]) / r, (m[k, i] + m[i, k]) / r, (m[k, j] - m[j, k]) / r
    return qnorm(q)


def twist(q_fore, q_paw, line):
    """How far a paw is turned about its forearm's own line from where it hangs at rest, degrees, -180..180."""
    line = unit(line)
    rel = qmul(q_paw, qinv(q_fore))
    a = 2.0 * np.degrees(np.arctan2(rel[:3] @ line, rel[3]))
    return (a + 180.0) % 360.0 - 180.0


def bend(line, way):
    """The angle between a forearm and its paw, degrees."""
    return float(np.degrees(np.arccos(np.clip(unit(line) @ unit(way), -1.0, 1.0))))


def _wanted(ch, s, q_c, at, along):
    """Where a clip has the paw: its middle, its way (wrist to tip) and the way its back faces."""
    free = float(np.clip(ch.v('free' + s, 0.0), 0.0, 1.0))
    way = unit(qrot(q_c, unit(ch.v(f'grip{s}_way'))))
    way = unit(way - along * (way @ along) * ALONG)
    back = qrot(q_c, unit(ch.v(f'grip{s}_back')))
    back = unit(back - along * (back @ along) - way * (back @ way))
    middle = at + along * float(ch.v('grip' + s, 0.0)) + back * ON
    if free > 0.0:
        middle = middle + (ch.v(f'paw{s}_at') - middle) * free
        way = unit(way * (1.0 - free) + unit(ch.v(f'paw{s}_way')) * free)
        back = unit(back * (1.0 - free) + unit(ch.v(f'paw{s}_back')) * free)
    return middle, way, back


def _reach(s, shoulder, wrist, pole):
    """The elbow and the wrist an arm comes to, and how much it is drawn out."""
    long = np.linalg.norm(wrist - shoulder)
    out = float(np.clip(long / (LONGS[s][0] + LONGS[s][1]) * 1.004, 1.0, MOST))
    return two_bone(shoulder, LONGS[s][0] * out, LONGS[s][1] * out, wrist, pole)


def bears(ch, s):
    """How far a paw bears the flute: nought to one. One that is free of it, or a sleeve with nothing in it, does not."""
    empty = float(np.max(ch.v('fall' + s)))
    return (1.0 - float(np.clip(ch.v('free' + s, 0.0), 0.0, 1.0))) * float(smooth(0.3, 0.0, empty)) * float(smooth(0.0, 0.5, ch.v('flute_on', 1.0)))


def brought(ch, q_c, shoulders, flute):
    """The flute's middle brought to the paws that bear it: where an arm cannot come to it, it comes to the arm."""
    at, along = flute
    for _ in range(4):
        miss, most = np.zeros(3), 0.0
        for s, shoulder in shoulders.items():
            share = bears(ch, s)
            if share > 0.0:
                off = share * (worn(ch, s, q_c, shoulder, (at, along), [])[2] - _wanted(ch, s, q_c, at, along)[0])
                if np.linalg.norm(off) > most:
                    miss, most = off, np.linalg.norm(off)
        if most < 1e-3:
            break
        at = at + miss
    return at


def worn(ch, s, q_c, shoulder, flute, said):
    """One arm in its sleeve: {bone: (turn, place)}, the paw's axes, its middle, and its bend and twist at the wrist."""
    rest = JOINTS[s]
    at, along = flute
    middle, way, back = _wanted(ch, s, q_c, at, along)
    pole = qrot(q_c, unit(ch.v('elbow' + s)))
    loose = float(ch.v('wrist' + s, 0.0))  # (1: exactly as keyed, for the hand-over)
    for _ in range(5):
        axes = props.basis(way, back)
        q_paw = turn_of(axes @ PAW[s].T)
        wrist = middle - qrot(q_paw, rest[3] - rest[2])
        elbow, end = _reach(s, shoulder, wrist, pole)
        q_arm = qmul(between(qrot(q_c, rest[1] - rest[0]), elbow - shoulder), q_c)
        q_fore = qmul(between(qrot(q_arm, rest[2] - rest[1]), end - elbow), q_arm)
        line = unit(end - elbow)
        bent, turned = bend(line, axes[:, 2]), twist(q_fore, q_paw, line)
        over, past = max(bent - BEND, 0.0) * (1.0 - loose), (turned - np.clip(turned, -TWIST, TWIST)) * (1.0 - loose)
        if over < 0.2 and abs(past) < 0.2:
            break
        n = np.cross(axes[:, 2], line)
        fix = quat(line, -past)
        if np.linalg.norm(n) > 1e-6:
            fix = qmul(quat(unit(n), over), fix)
        way, back = qrot(fix, axes[:, 2]), qrot(fix, axes[:, 1])
    if np.linalg.norm(end - wrist) > 0.01:
        said.append(f'arm{s} is {np.linalg.norm(end - wrist):.3f} m short')
        middle, wrist = middle + (end - wrist), end
    q_fore = qmul(quat(line, 0.55 * turned), q_fore)
    down = qmul(between(qrot(q_fore, DOWN), unit(ch.v('hang' + s, DOWN))), q_fore)  # (which way what hangs of the sleeve is drawn)
    q_hang = slerp(q_fore, down, 0.75)
    fold = HANGS[s]
    root = elbow + 0.5 * (qrot(q_fore, fold[0] - rest[1]) + qrot(q_arm, fold[0] - rest[1]))
    slip = float(ch.v('slip' + s, 0.0))  # the closed end of the sleeve drawn back up the arm, off what is in it
    draw = -axes[:, 2] * slip
    return {
        'slv' + s: (slerp(q_c, q_arm, 0.30), shoulder), 'arm' + s: (q_arm, shoulder), 'fore' + s: (q_fore, elbow + draw * 0.25), 'paw' + s: (q_paw,
                    wrist + draw * 0.55),
        'tip' + s: (qmul(quat(axes[:, 0], float(ch.v('curl' + s, 0.0))), q_paw), middle + draw), 'hangA' + s: (q_hang, root + draw * 0.2),
        'hangB' + s: (slerp(q_hang, down, 0.6), root + draw * 0.2 + qrot(q_hang, fold[1] - fold[0])),
    }, axes, middle, (bent, turned)


def laid(ch, s, ground):
    """The empty sleeve lying on its side as it hung, one soft thing, the back of its paw up: `lay<S>` is where its middle lies (left,
    ahead), which way it points from shoulder to paw (degrees from ahead toward his left) and how much more it is bent. `ground`: how
    high what is under it is, at a place."""
    x, z, head, bent = ch.v('lay' + s, (0.0, 0.0, 0.0, 0.0))
    up = np.array([0.0, 1.0, 0.0])
    back = up if s == 'L' else -up
    a = np.radians(head)
    along = np.array([np.sin(a), 0.0, np.cos(a)])
    flat = turn_of(np.stack([back, -along, np.cross(back, -along)], 1))
    turns = [qmul(quat(up, bent * share), flat) for share in WINDS]
    rest = JOINTS[s]
    line = [np.zeros(3)]
    for q, a_, b_ in zip(turns, rest, rest[1:]):
        line.append(line[-1] + qrot(q, (b_ - a_) * FLAT) * [1.0, 0.0, 1.0])
    line = np.array(line)
    line += np.array([x, 0.0, z]) - line.mean(0)
    line[:, 1] = [ground(p) + THICK * v for p, v in zip(line, FOLDS)]
    for i in range(4):  # (it follows what is under it)
        d = line[i + 1] - line[i]
        turns[i] = qmul(between(unit(d * [1.0, 0.0, 1.0]), unit(d)), turns[i])
    fold = HANGS[s]
    side = line[1] + qrot(turns[1], (fold[0] - rest[1]) * FLAT)
    more = side + qrot(turns[1], (fold[1] - fold[0]) * FLAT)
    side[1], more[1] = max(side[1], ground(side) + 0.6 * THICK), max(more[1], ground(more) + 0.5 * THICK)
    return {
        'slv' + s: (turns[0], line[0]), 'arm' + s: (turns[0], line[0]), 'fore' + s: (turns[1], line[1]), 'paw' + s: (turns[2], line[2]), 'tip' + s: (turns[3],
                    line[3]),
        'hangA' + s: (turns[1], side), 'hangB' + s: (turns[1], more),
    }


def fallen(ch, s, bones, ground):
    """The sleeve on its way down: `fall<S>` how far its shoulder, its elbow and its paw have gone, each nought to one."""
    gone = ch.v('fall' + s)
    if not np.any(gone > 0.0):
        return bones
    flat = laid(ch, s, ground)
    of = {'slv': 0, 'arm': 0, 'fore': 1, 'hangA': 1, 'hangB': 1, 'paw': 2, 'tip': 2}
    out = {}
    for name, (q, p) in bones.items():
        t = float(gone[of[name[:-1]]])
        q1, p1 = flat[name]
        out[name] = (slerp(q, q1, t), p + (p1 - p) * t)
    return out


def drawn(gone):
    """How a sleeve is drawn in along the rest pose's axes by how far it has gone down."""
    return 1.0 + (FLAT - 1.0) * float(smooth(0.35, 1.0, np.mean(gone)))
