"""
How one of the Ancient Ones is posed (docs/creature_models/ancient_ones.md). Everything is on the stone; a spine of six bends in the cloth, the hood
and its mitre on it. The fold that holds the sceptre is a line from the shoulder to the knot, wherever the knot is led; what hangs of it hangs
plumb. The sceptre stands with its foot on the stone and leans as the knot is moved, or is free of it and is turned as it is told.

Channels (metres, degrees): `stone`, `seat` moved, `stone_rot`, `seat_rot` turned (pitch: forward; yaw: to its left; roll: to its right);
`spine` (6, 3), `head`, `mitre` (2, 3) turned, `tall` how much of the mitre is up (0..1); `grip` the knot moved from where it goes with the shoulder, and `goes` how far it does; `free` (0..1),
`rod` how the sceptre is turned when it is free, `slide` how far it is let up through the knot; `drape` (3, 2, 2) what hangs, off the plumb (pitch,
roll); `cape` (4) lifted; `knee` (2, 3) moved; `hem` (14, 2, 2) swung out, and round; `halo` turned; `scale_<bone>`.
"""

from __future__ import annotations

import numpy as np

import ancient_ones_rig as rig_
from acts import Posed
from rig import IDENT, between, euler, qmul, qrot, quat, slerp

UP = np.array([0.0, 1.0, 0.0])
_LINE = rig_._ARM_LINE
_ON = (0.0, 0.33, 0.66, 0.95)
_REST = np.array([rig_.arm_line(t) for t in _ON])
_WAY = np.array([rig_._arm_frame(np.array(t))[0] for t in _ON])
FOOT = np.array([rig_.GRIP[0], rig_.ROD_FOOT, rig_.GRIP[2] + 0.055])
_OFF = np.array([0.0, 0.0, 0.055])  # the sceptre's middle from the knot's


def _flat(v):
    return v * [1.0, 0.0, 1.0]


def _bend(p, t):
    a, b, c, d = p
    u = 1.0 - t
    return a * u ** 3 + 3 * b * u * u * t + 3 * c * u * t * t + d * t ** 3, 3 * u * u * (b - a) + 6 * u * t * (c - b) + 3 * t * t * (d - c)


def solve(sk, ch):
    body = Posed(sk)
    put, set_, at, wq, wp = body.put, body.set, body.at, body.wq, body.wp
    put('stone', 'root', euler(*ch.v('stone_rot')), ch.v('stone'))
    put('seat', 'stone', euler(*ch.v('seat_rot')), ch.v('seat'))
    up = 'seat'
    for n, turn in zip(rig_.SPINE, np.asarray(ch['spine'], float).reshape(6, 3)):
        put(n, up, euler(*turn))
        up = n
    put('head', up, euler(*ch.v('head')))
    mitre = np.asarray(ch['mitre'], float).reshape(2, 3)
    put('mitre1', 'head', euler(*mitre[0]))
    put('mitre2', 'mitre1', euler(*mitre[1]), (at['mitre2'] - at['mitre1']) * (float(ch['tall'][0]) - 1.0))
    put('nimbus', 'head', euler(*ch.v('halo')))
    for n, a, lift in zip(rig_.CAPES, rig_.CAPES.values(), np.asarray(ch['cape'], float).ravel()):
        put(n, 'spine6', quat(np.cross(rig_.way(a), UP), lift))
    for n, move in zip(('kneeL', 'kneeR'), np.asarray(ch['knee'], float).reshape(2, 3)):
        put(n, 'seat', quat((1, 0, 0), -30.0 * move[1]), move)

    # the knot, and the line of cloth to it
    sq, sp = wq['stone'], wp['stone']
    in_stone = lambda p: sp + qrot(sq, p - at['stone'])  # noqa: E731
    shoulder = wp['spine4'] + qrot(wq['spine4'], at['fold1'] - at['spine4'])
    knot = in_stone(rig_.GRIP) + float(ch['goes'][0]) * (shoulder - in_stone(rig_.SHOULDER)) + qrot(sq, ch.v('grip'))
    round_ = between(_flat(_LINE[3] - _LINE[0]), _flat(knot - shoulder)) if np.linalg.norm(_flat(knot - shoulder)) > 0.05 else IDENT
    much = float(np.clip(np.linalg.norm(knot - shoulder) / np.linalg.norm(_LINE[3] - _LINE[0]), 0.5, 1.7))
    line = [shoulder, shoulder + much * qrot(slerp(wq['spine4'], round_, 0.6), _LINE[1] - _LINE[0]), knot + much * qrot(round_, _LINE[2] - _LINE[3]), knot]
    up = 'spine4'
    for i, n in enumerate(rig_.ARM):
        p, d = _bend(line, _ON[i])
        q = qmul(between(qrot(round_, _WAY[i]), d), round_)
        set_(n, up, q, p)
        up = n

    # the sceptre in it
    foot, stands = in_stone(FOOT), knot + _OFF
    free = float(ch['free'][0])
    long = float(np.linalg.norm(stands - foot))
    q = slerp(between(UP, stands - foot), euler(*ch.v('rod')), free)
    slide = (1.0 - free) * (rig_.GRIP[1] - rig_.ROD_FOOT - long) + free * float(ch['slide'][0])  # (its foot stays where it stands)
    lean = slerp(IDENT, q, 0.55)
    set_('knot', 'fold3', qmul(lean, wq['knot']), wp['knot'])
    set_('sceptre', 'knot', q, knot + qrot(slerp(IDENT, q, 0.8), _OFF) + qrot(q, UP) * slide)

    # what hangs of the fold: plumb, blown a little
    for k, two in enumerate(np.asarray(ch['drape'], float).reshape(3, 2, 2)):
        a, b = f'drape{k}a', f'drape{k}b'
        up = rig_.ARM[k]
        p = wp[up] + qrot(wq[up], at[a] - at[up])
        yaw = slerp(IDENT, round_, 0.8)
        qa = qmul(euler(two[0, 0], 0.0, two[0, 1]), yaw)
        set_(a, up, qa, p)
        put(b, a, euler(two[1, 0], 0.0, two[1, 1]))
    for k, two in enumerate(np.asarray(ch['hem'], float).reshape(rig_.HEMS, 2, 2)):
        way = rig_.way(360.0 * k / rig_.HEMS)
        a, b = rig_.hem_bones(k)
        put(a, 'stone', qmul(quat(np.cross(way, UP), two[0, 0]), quat(way, two[0, 1])))
        put(b, a, qmul(quat(np.cross(way, UP), two[1, 0]), quat(way, two[1, 1])))
    return body.rot, body.pos, []
