"""
How the Daemon Pipers are posed (docs/creature_models/daemon_pipers.md). The heap turns and leans on three joints, on twelve lobes; two necks bend out
of it, and may be wound round one another; a flute is between each one's lips; and every arm is laid afresh in each frame from where it leaves the
flesh to where its paw holds, wherever the flute has gone.

Channels (metres, degrees): `mass` moved, `mass_rot`; `heap` (3, 3) turned, `heap_go` (3, 3) moved; `lobe` (12, 3) out, up and round; `fold` (4, 2)
slid down and out; `neck_a`, `neck_b` (8, 3) turned; `wind` how far they are wound, `gather` how near (0..1; `apart` metres from the middle
of the two); `sunk_a`, `sunk_b` drawn down into the heap (0..1), `deep` metres under its top; `lip_a`, `lip_b`, `flute_a`,
`flute_b` turned; `aim_a`, `aim_b` (0..1) laid along `aim_way_a`, `aim_way_b` instead; `slip_<arm>` moved along its flute, `lift_<arm>` off it, `roll_<arm>` about it; `into_<arm>` drawn into the
flesh it came out of (0..1); `lies` (0..1) the flutes free of everything, `lie_a`, `lie_b` where, `lie_way_a`, `lie_way_b`
which way they lie, and `lie_roll_a`, `lie_roll_b` rolled so far;
`scale_<bone>`, `morph_<name>`.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import daemon_pipers_rig as rig_
from acts import Posed
from rig import IDENT, between, euler, qinv, qmul, qnorm, qrot, quat, slerp
from shells import smooth

UP = np.array([0.0, 1.0, 0.0])
AXIS = np.array([0.0, 0.0, -0.04])  # what they wind about


@lru_cache(maxsize=1)
def _necks():
    """Each neck's joints at rest, and the way from each to the next."""
    out = {}
    for side in rig_.SIDES:
        at, way, _ = rig_.flute_frame(side)
        p = np.concatenate([rig_.along(side, rig_.NECK_AT), [at - 0.05 * rig_.lips(side)[1]]])
        d = np.diff(p, axis=0)
        out[side] = p, d / np.linalg.norm(d, axis=1, keepdims=True), smooth(0.06, 0.86, np.append(rig_.NECK_AT, 1.0))
    return out


@lru_cache(maxsize=None)
def _arm(name):
    p, d = rig_.bend(rig_.arm_line(name), rig_.ARM_AT)
    h, q = rig_.held(name)
    d = d / np.linalg.norm(d, axis=1, keepdims=True)
    return p, d, h, q


TWIST = {}  # (what the paws asked of their arms, for whoever measures it)


def solve(sk, ch):
    body = Posed(sk)
    put, set_, at, wq, wp = body.put, body.set, body.at, body.wq, body.wp
    put('mass', 'root', euler(*ch.v('mass_rot')), ch.v('mass'))
    up = 'mass'
    for n, turn, go in zip(rig_.HEAPS, np.asarray(ch['heap'], float).reshape(3, 3), np.asarray(ch['heap_go'], float).reshape(3, 3)):
        put(n, up, euler(*turn), go)
        up = n
    for k, (out, high, round_) in enumerate(np.asarray(ch['lobe'], float).reshape(rig_.LOBES, 3)):
        way = rig_.lobe(k)
        put(f'lobe{k}', 'mass', quat(np.cross(way, UP), -90.0 * high), way * out + UP * high + np.cross(UP, way) * round_)
    for k, (down, out) in enumerate(np.asarray(ch['fold'], float).reshape(4, 2)):
        a = np.radians(45.0 + 90.0 * k)
        way = np.array([np.sin(a), 0.0, np.cos(a)])
        put(f'fold{k}', 'heap1', quat(np.cross(way, UP), 60.0 * down), way * out - UP * down)

    wind, gather = float(ch['wind'][0]), float(ch['gather'][0])
    hq, axis = wq['heap3'], body.on('heap3', AXIS + [0.0, at['heap3'][1], 0.0])
    lies = float(ch['lies'][0])
    for side in rig_.SIDES:
        rest, ways, s = _necks()[side]
        turns = np.asarray(ch['neck_' + side], float).reshape(rig_.NECK, 3)
        q, p, Q, P = wq['heap3'], body.on('heap3', rest[0]), [], []
        for i in range(rig_.NECK):
            q = qmul(q, euler(*turns[i]))
            Q.append(q)
            P.append(p)
            p = p + qrot(q, rest[i + 1] - rest[i])
        P.append(p)
        if wind or gather:
            for i in range(rig_.NECK + 1):
                off = qrot(qinv(hq), P[i] - axis)
                near = gather * float(s[i])
                r = np.hypot(off[0], off[2])
                want = r + (float(ch['apart'][0]) - r) * near  # (as near as two of them may lie)
                turn = quat(UP, wind * float(s[i]))
                off = np.array([off[0] * want / max(r, 1e-6), off[1] * (1.0 - 0.13 * near), off[2] * want / max(r, 1e-6)])
                P[i] = axis + qrot(hq, qrot(turn, off))
                if i < rig_.NECK:
                    Q[i] = qmul(qmul(qmul(hq, turn), qinv(hq)), Q[i])
            for i in range(rig_.NECK):
                Q[i] = qmul(between(qrot(Q[i], ways[i]), P[i + 1] - P[i]), Q[i])
        sunk = float(ch['sunk_' + side][0])
        if sunk:  # drawn down into the heap it came out of
            foot = P[0] - qrot(hq, UP) * float(ch['deep'][0]) * sunk
            P = [foot + (v - P[0]) * (1.0 - 0.93 * sunk) for v in P]
        up = 'heap3'
        for i, n in enumerate(rig_.neck_bones(side)):
            set_(n, up, qnorm(Q[i]), P[i])
            up = n
        lip, flute = 'lip_' + side, 'flute_' + side
        set_(lip, up, qmul(Q[-1], euler(*ch.v('lip_' + side))), P[-1])
        put(flute, lip, euler(*ch.v('flute_' + side)), ch.v('slid_' + side))
        aims = float(ch['aim_' + side][0])
        if aims:
            now = qrot(wq[flute], rig_.flute_frame(side)[1])
            set_(flute, lip, qmul(slerp(IDENT, between(now, qrot(body.wq['mass'], ch.v('aim_way_' + side))), aims), wq[flute]), wp[flute])
        if lies > 0.0:
            to = between(rig_.flute_frame(side)[1], ch.v('lie_way_' + side))
            to = qmul(quat(ch.v('lie_way_' + side), float(ch['lie_roll_' + side][0])), to)
            set_(flute, lip, slerp(wq[flute], to, lies), wp[flute] + (ch.v('lie_' + side) - wp[flute]) * lies)

    for name, (side, _, _, out0, _) in rig_.ARMS.items():
        p0, d0, h0, q0 = _arm(name)
        flute, carry = 'flute_' + side, rig_.SHOULDERS[name]
        _, way, _ = rig_.flute_frame(side)
        fq = wq[flute]
        w = qrot(fq, way)
        hold = body.on(flute, h0) + w * float(ch['slip_' + name][0])
        q = qmul(quat(w, float(ch['roll_' + name][0])), fq)
        away = qrot(qmul(q, q0), np.array([-0.35, 1.0, 0.0]))
        hold = hold + away * float(ch['lift_' + name][0])
        paw = qnorm(qmul(q, q0))
        shoulder = body.on(carry, p0[0])
        line = rig_.arm_line(name, shoulder, qrot(wq[carry], np.array(out0)), hold, paw)
        pts, ds = rig_.bend(line, rig_.ARM_AT)
        into = float(ch['into_' + name][0])
        if into:  # to its root first, and then to the middle of the heap
            pts = pts + (shoulder - pts) * min(0.95, 2.0 * into)
            pts = pts + (body.wp['heap1'] - shoulder) * max(0.0, 2.0 * into - 1.0)
        # turned as the flesh is at its root, each stretch as the one before it and the bend between them; and round itself, more and more, till it meets the paw
        up, n_, root, fwd = carry, len(pts), wq[carry], []
        ds = ds / np.linalg.norm(ds, axis=1, keepdims=True)
        for i in range(n_):
            root = qmul(between(qrot(root, d0[i]), ds[i]), root)
            fwd.append(root)
        off = qmul(q, qinv(root))
        coil = float(ch['coil_' + name][0])  # (degrees round itself about which the paw's own turn is counted, so that it never jumps from one way round to the other)
        round_ = (np.degrees(2.0 * np.arctan2(float(off[:3] @ ds[-1]), float(off[3]))) - coil + 180.0) % 360.0 - 180.0 + coil
        TWIST[name] = round_
        for i, n in enumerate(rig_.arm_bones(name)):
            t = float(smooth(0.0, 0.85, i / (n_ - 1)))
            set_(n, up, q if i == n_ - 1 else qnorm(qmul(quat(ds[i], round_ * t), fwd[i])), pts[i])
            up = n
    return body.rot, body.pos, []
