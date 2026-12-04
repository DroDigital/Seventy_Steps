"""
Dr Muñoz's gear carried on every frame (dr_munoz.solve): the knife and the nozzle each put away (the knife in his breast pocket, the
nozzle clipped on the canister's face) or in its hand, as a clip's `drawn` and `held` say, passing from the one to the other over a
few frames; the hose's two lengths hung from the canister's foot to the nozzle's back.
"""

from __future__ import annotations

import numpy as np

import dr_munoz as body
from rig import qinv, qmul, qrot, slerp


def _local(sk, rot, pos, wq, wp, name, q_world, head_world):
    """Sets bone `name`'s local turn and offset so that it lies at a world turn and head place (its parent already placed)."""
    i = sk.index(name)
    p = sk.parent[i]
    rot[name] = qmul(qinv(wq[p]), q_world)
    pos[name] = qrot(qinv(wq[p]), head_world - wp[p]) - sk.offset(i)


def _arc(a, b):
    """The shortest turn from direction a to direction b."""
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
    w = 1.0 + float(a @ b)
    if w < 1e-6:
        axis = np.cross(a, [1.0, 0.0, 0.0])
        axis = axis if np.linalg.norm(axis) > 1e-6 else np.cross(a, [0.0, 1.0, 0.0])
        axis /= np.linalg.norm(axis)
        return np.array([axis[0], axis[1], axis[2], 0.0])
    v = np.cross(a, b)
    q = np.array([v[0], v[1], v[2], w])
    return q / np.linalg.norm(q)


_PUT = {  # where each piece is put away, as a turn and a head about its rest, in its parent's frame
    'knife': (_arc(body.TIP - body.GRIP, np.array([0.08, -1.0, 0.1])), body.POCKET),
    'nozzle': (_arc(body.MOUTH - body.NGRIP, np.array([0.0, 1.0, 0.05])), body.CLIP),
}


def solve(sk, ch):
    rot, pos, said = body.rig(sk).solve(sk, ch, body.CARRY)
    wq, wp = sk.world(rot, pos)
    for name, flag, hand in (('knife', 'drawn', 'handR'), ('nozzle', 'held', 'handL')):
        i, h = sk.index(name), sk.index(hand)
        p = sk.parent[i]
        q, at = _PUT[name]  # put away: turned and set about its rest as `_PUT` says, in its parent's frame
        away_q, away_at = qmul(wq[p], q), wp[p] + qrot(wq[p], np.asarray(at, float) - sk.head[p])
        held_q, held_at = wq[h], wp[h] + qrot(wq[h], sk.head[i] - sk.head[h])  # in the hand: carried by it as it lies in it at rest
        t = float(np.clip(ch.v(flag, (0.0,))[0], 0.0, 1.0))  # (between, it passes from the one to the other: drawn, or put away, over a few frames)
        _local(sk, rot, pos, wq, wp, name, slerp(away_q, held_q, t), away_at + (held_at - away_at) * t)
        wq, wp = sk.world(rot, pos)
    _hose(sk, rot, pos, wq, wp)
    return rot, pos, said


def _hose(sk, rot, pos, wq, wp):
    """The hose's two lengths from the canister's foot to the nozzle's back: a bend that hangs below the line between them."""
    n, h = sk.index('nozzle'), sk.index('hips')
    start = wp[h] + qrot(wq[h], body.OUTLET - sk.head[h])
    end = wp[n] + qrot(wq[n], body.NBACK - sk.head[n])
    gap = end - start
    d = float(np.linalg.norm(gap))
    way = gap / max(d, 1e-6)
    d = min(d, 2 * body.HOSE * 0.999)
    want = qrot(wq[h], np.array([0.25, -1.0, 0.3]))  # down, a little out and forward of the hip: square to the line
    sag = want - way * (want @ way)
    sag /= max(np.linalg.norm(sag), 1e-6)
    knee = start + way * d / 2 + sag * np.sqrt(max(body.HOSE * body.HOSE - d * d / 4, 0.0))
    one, two = sk.index('hose1'), sk.index('hose2')
    q1 = qmul(_arc(qrot(wq[h], sk.tail['hose1'] - sk.head[one]), knee - start), wq[h])
    _local(sk, rot, pos, wq, wp, 'hose1', q1, start)
    wq, wp = sk.world(rot, pos)
    q2 = qmul(_arc(qrot(wq[one], sk.tail['hose2'] - sk.head[two]), (start + way * d) - knee), wq[one])
    _local(sk, rot, pos, wq, wp, 'hose2', q2, knee)
