"""
How Shub-Niggurath is posed (docs/creature_models/shub_niggurath.md). Her mass is turned and moved in three, one on another; each lobe is put out
of its place a little; what hangs, hangs from the world and not from her, and lies down on the ground where it is too long. A hoof stands where it
was set, and its leg is found from there up to the hip, wherever the mass has taken that: the hip gives, for it is only a place in the hair. A rope
is a line from its root through four places in the world, as long as it is.

Channels (metres, degrees; the world's axes unless said): `low`, `mid`, `top` and `belly`, `womb` moved, `<name>_rot` turned (pitch, yaw, roll);
`lobe` (12, 3) and `young` (5, 3) moved; `hoof` (8, 3) where a sole stands, `hoofturn` (8, 3) its toe down, its yaw, its roll; `hip` (8, 3) the hip
moved in the mass; `rope` (4, 4, 3) the places of a rope (bearing, how far out, how high); `gape`, `lift` (7) how far a jaw falls and a lip is
drawn; `mouthturn` (7, 3); `beard` (7) thrown; `horn` (2, 3) a turn shared down each; `hang` (12, 2) how far a root is blown (bearing-out, round);
`bank` (shub_niggurath_veil.py).
"""

from __future__ import annotations

import numpy as np

import shub_niggurath_rig as rig_
import shub_niggurath_veil as veil
from shub_niggurath_pieces import smooth
from rig import IDENT, between, cross, euler, qinv, qmul, qnorm, qrot, quat, slerp

UP = np.array([0.0, 1.0, 0.0])
_JOINTS = {k: np.array([rig_.leg_place(k, np.array(rig_.CUTS[c])) for c in ('a', 'b', 'c', 'd', 'hoof')] + [rig_.leg_place(k, rig_.SOLE)]) for k in range(rig_.LEGS)}
_OUT = {k: rig_.way(rig_.LEG_AT[k]) for k in range(rig_.LEGS)}
HIP_GIVES = 1.6  # metres a hip may be drawn from its place in the hair
ROPE_STEP = rig_.ROPE_LONG / rig_.LINKS
_ROPE_REST = {k: rig_.rope_line(k) for k in range(rig_.ROPES)}
_ROOT_REST = {k: rig_.root_line(k) for k in range(rig_.ROOTS)}
HOME = np.array([_JOINTS[k][5] for k in range(rig_.LEGS)])  # where her soles stand as she is made


def _frame(d, out):
    d = d / np.linalg.norm(d)
    z = out - d * float(out @ d)
    z /= np.linalg.norm(z)
    return np.stack([np.cross(d, z), d, z], 1)


def _quat(m):
    """A matrix' quaternion."""
    k = np.array([[m[0, 0] - m[1, 1] - m[2, 2], 0, 0, 0], [m[0, 1] + m[1, 0], m[1, 1] - m[0, 0] - m[2, 2], 0, 0],
                  [m[0, 2] + m[2, 0], m[1, 2] + m[2, 1], m[2, 2] - m[0, 0] - m[1, 1], 0],
                  [m[2, 1] - m[1, 2], m[0, 2] - m[2, 0], m[1, 0] - m[0, 1], m[0, 0] + m[1, 1] + m[2, 2]]]) / 3.0
    return np.linalg.eigh(k)[1][:, -1]


def _aim(was, was_out, now, now_out):
    return _quat(_frame(now, now_out) @ _frame(was, was_out).T)


def leg(k, hq, hip, sole, turn):
    """A leg's turns (each bone's own, in the world), where its hip has to be, and how far short it falls."""
    j, out = _JOINTS[k], _OUT[k]
    yaw = quat(UP, turn[1])
    ahead = qrot(yaw, out)
    foot = qmul(qmul(quat(cross(UP, ahead), turn[0]), quat(ahead, turn[2])), yaw)
    toe = sole + qrot(foot, j[4] - j[5])
    a, b, c = (float(np.linalg.norm(j[i + 1] - j[i])) for i in range(3))
    long, short = a + c, b
    pastern = slerp(yaw, foot, 0.55)
    fet = toe + qrot(pastern, j[3] - j[4])
    d = fet - hip
    far = float(np.linalg.norm(d))
    most, least = 0.992 * (long + short), long - short + 0.35
    way = d / max(far, 1e-6)
    want = float(np.clip(far, least, most))
    give = far - want
    give_ = float(np.clip(give, -HIP_GIVES, HIP_GIVES))
    hip = hip + way * give_
    d = fet - hip
    far = float(np.clip(np.linalg.norm(d), least * 0.9, 0.9999 * (long + short)))
    way = d / np.linalg.norm(d)
    side = ahead - way * float(ahead @ way)
    side /= np.linalg.norm(side)
    ca = np.clip((long * long + far * far - short * short) / (2 * long * far), -1.0, 1.0)
    cb = np.clip((short * short + far * far - long * long) / (2 * short * far), -1.0, 1.0)
    u, w = ca * way + np.sqrt(1 - ca * ca) * side, cb * way - np.sqrt(1 - cb * cb) * side
    out_u = qrot(quat(cross(way, side), np.degrees(np.arccos(ca))), side)
    out_w = qrot(quat(cross(way, side), -np.degrees(np.arccos(cb))), side)
    qa, qb, qc = _aim(j[1] - j[0], out, u, out_u), _aim(j[2] - j[1], out, w, out_w), _aim(j[3] - j[2], out, u, out_u)
    return (qa, qb, qc, pastern, foot), hip, abs(give) - abs(give_)


def _spline(p, n=72):
    """A line through the places, evenly walked: Catmull-Rom."""
    q = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]])
    t = np.linspace(0.0, len(p) - 1.0, n)
    i = np.minimum(t.astype(int), len(p) - 2)
    u = (t - i)[:, None]
    a, b, c, d = q[i], q[i + 1], q[i + 2], q[i + 3]
    return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3)


APART = (2.6, 2.2, 3.0)  # metres between its places, at the least


def _clear(c, girth, balls):
    """A rope's line kept off what it crosses: round the outside of a leg (`balls`: places and how thick she is there)."""
    s = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))])
    free = smooth(0.6, 2.6, s)  # (its root is in the cloud, wherever that is)

    def eased(push):  # (no elbow where it lies over a thing)
        d = np.exp(-0.5 * ((s[:, None] - s[None]) / 0.95) ** 2)
        return np.maximum((d * push[None]).max(1), 0.0) * free
    def shoulder(wide, off):  # how far it must stand from the middle of a thing it passes `off` (squared) to the side of
        return wide * np.maximum(1.0 - off / (1.6 * wide) ** 2, 0.0)
    at, thick = balls
    for _ in range(2):
        out = c * [1.0, 0.0, 1.0]
        out /= np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-6)
        v = c[:, None] - at[None]
        along = np.einsum('ijk,ik->ij', v, out)
        reach = shoulder(girth[:, None] + thick[None], (v ** 2).sum(2) - along ** 2)
        push = (np.maximum(reach - along, 0.0) * smooth(0.0, 0.25, reach) * smooth(-4.4, -2.0, along)).max(1)
        c = c + out * eased(push)[:, None]
    return c


def _loosened(c, by=0.9):
    """A line with no hump in it that is tighter than a rope's link is long: its joints would step over one, all in a frame."""
    ds = np.linalg.norm(np.diff(c, axis=0), axis=1)
    s = np.concatenate([[0.0], np.cumsum(ds)])
    wide = np.minimum(by, 0.5 * np.minimum(s, s[-1] - s)) + 1e-3  # (its ends stay where they are)
    w = np.exp(-0.5 * ((s[:, None] - s[None]) / wide[:, None]) ** 2) * (np.concatenate([[0.0], ds]) + np.concatenate([ds, [0.0]]))
    return (w[:, :, None] * c[None]).sum(1) / w.sum(1)[:, None]


def rope(k, root, places, balls):
    """The joints of a rope through its places (bearing, out, up), from its root; past the last it goes on as it was going."""
    pts = np.array([rig_.way(b) * r + [0.0, y, 0.0] for b, r, y in places])
    for j in range(1, len(pts)):  # (two places that pass each other pass on the outside: the rope swings round there, and does not fold)
        v = pts[j] - pts[j - 1]
        short = APART[j - 1] ** 2 - float(v @ v)
        if short > 0.0:
            pts[j:] = pts[j:] + rig_.way(places[j][0]) * np.sqrt(short)
    c = _loosened(_spline(np.concatenate([[root], pts])))
    s = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))])
    on = c[-1] - c[-5]
    on /= np.linalg.norm(on)
    long = rig_.ROPE_LONG + 0.5
    if s[-1] < long:
        c = np.concatenate([c, [c[-1] + on * (long - s[-1])]])
    c = np.concatenate([c, [c[-1] + on * 6.0]])  # (what cuts the corners comes to its end sooner)
    c = np.concatenate([c[:-3], c[-3] + (c[-2] - c[-3]) * np.linspace(0, 1, 12)[:, None], c[-2] + (c[-1] - c[-2]) * np.linspace(0, 1, 12)[1:, None]])
    s = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))])
    c = c + CLEARS * (_clear(c, 1.05 * rig_.ROPE_GIRTH[k] * (1.12 - 0.72 * np.clip(s / rig_.ROPE_LONG, 0.0, 1.0) ** 1.15), balls) - c)
    s = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))])
    low = 0.62 * rig_.ROPE_GIRTH[k] * (1.12 - 0.72 * np.clip(s / rig_.ROPE_LONG, 0.0, 1.0) ** 1.15)
    c[:, 1] = low + np.logaddexp(0.0, (c[:, 1] - low) * 6.0) / 6.0  # it lies on the ground, and does not go into it
    c[0] = root
    out, seen = [np.asarray(root, float)], 0
    for _ in range(rig_.LINKS):  # each joint where the line first leaves a link's length about the last
        off = np.linalg.norm(c[seen + 1:] - out[-1], axis=1)
        n = seen + 1 + (int(np.argmax(off >= ROPE_STEP)) if (off >= ROPE_STEP).any() else len(off) - 1)
        a, b = c[n - 1] if n - 1 > seen else out[-1], c[n]
        for _ in range(18):  # (halved to the place on it)
            m = 0.5 * (a + b)
            a, b = (m, b) if np.linalg.norm(m - out[-1]) < ROPE_STEP else (a, m)
        seen = n - 1
        d = b - out[-1]
        out.append(out[-1] + d / np.linalg.norm(d) * ROPE_STEP)
    return np.array(out)


def _chain(rest, joints, q0, names, rot, parent):
    """The turns of a chain laid through its joints, twisted no more than it must be."""
    before = (rest[1] - rest[0]) / np.linalg.norm(rest[1] - rest[0])
    q = qmul(between(qrot(q0, before), joints[1] - joints[0]), q0)
    up = parent
    for i, n in enumerate(names):
        if i:
            q = qnorm(qmul(between(joints[i] - joints[i - 1], joints[i + 1] - joints[i]), q))
        rot[n] = qmul(qinv(up), q)
        up = q


def hanging(k, root, lean):
    """A hanging root's joints: straight down, blown a little, and laid out over the ground where it is too long, always toward its own side."""
    rest = _ROOT_REST[k]
    step = float(np.linalg.norm(rest[1] - rest[0]))
    out = rig_.way(rig_.ROOT_AT[k])
    side = cross(UP, out)
    lies = np.array([0.80, 0.60 if k % 2 else -0.60])  # (outward, round: the way it lies)
    over = np.array([-lies[1], lies[0]])
    joints = [np.asarray(root, float)]
    for i in range(3):
        blown = np.tan(np.radians(np.clip(np.asarray(lean, float) * (0.5 + 0.5 * i), -62.0, 62.0)))
        room = max(joints[-1][1] - 0.30 - 0.12 * step * (2 - i), 0.02) / step
        fall = 1.0 - np.logaddexp(0.0, (1.0 - room) * 14.0) / 14.0  # (1 where there is room; it slants before it lies: no elbow in it)
        fall = min(max(fall, 0.04), 0.9995)
        need = np.sqrt(1.0 - fall * fall) / fall
        along, across = float(blown @ lies), float(blown @ over)
        along = max(along, -3.0 * (1.0 - smooth(0.02, 0.45, need)))
        if along * along + across * across < need * need:
            along = np.sqrt(max(need * need - across * across, 0.0))
        h = along * lies + across * over
        d = -UP + out * h[0] + side * h[1]
        joints.append(joints[-1] + d / np.linalg.norm(d) * step)
    return np.array(joints)


CLEARS = 0.75  # how much of the way clear a rope is laid: all of it, and it folds where it turns back
THICK = (1.45, 1.45, 0.95, 0.85, 1.10, 1.20)  # how far her hide is from each joint of a leg (metres), hip to sole


def _balls(legs):
    """The legs as balls down each, and how thick each is."""
    t = np.linspace(0.0, 1.0, 6)[:-1, None]
    at = np.concatenate([a + (b - a) * t for leg_ in legs for a, b in zip(leg_[:-1], leg_[1:])])
    thick = np.concatenate([a + (b - a) * t[:, 0] for _ in legs for a, b in zip(THICK[:len(legs[0]) - 1], THICK[1:len(legs[0])])])
    return at, thick


def solve(sk, ch):
    rot, pos, said = {}, {}, []
    at = {n: sk.head[sk.index(n)] for n in ('low', 'mid', 'top', 'belly', 'womb')}
    wq, wp = {}, {}
    up, upq, upp = np.zeros(3), IDENT, np.zeros(3)
    for n in ('low', 'mid', 'top'):
        move, q = ch.v(n), euler(*ch.v(n + '_rot'))
        rot[n], pos[n] = q, move
        wp[n] = upp + qrot(upq, at[n] - up + move)
        wq[n] = qmul(upq, q)
        up, upq, upp = at[n], wq[n], wp[n]
    for n in ('belly', 'womb'):
        rot[n], pos[n] = euler(*ch.v(n + '_rot')), ch.v(n)
    for name, bones in (('lobe', rig_.LOBE), ('young', rig_.KNOT)):
        if name in ch:
            for n, v in zip(bones, np.asarray(ch[name], float).reshape(-1, 3)):
                pos[n] = v
    hoofs = np.asarray(ch['hoof'], float).reshape(-1, 3)
    turns = np.asarray(ch.get('hoofturn', np.zeros((rig_.LEGS, 3))), float).reshape(-1, 3)
    hips = np.asarray(ch.get('hip', np.zeros((rig_.LEGS, 3))), float).reshape(-1, 3)
    legs = []
    for k in range(rig_.LEGS):
        rest = _JOINTS[k][0] - at['low']
        hip = wp['low'] + qrot(wq['low'], rest + hips[k])
        qs, there, short = leg(k, wq['low'], hip, hoofs[k], turns[k])
        if short > 0.01:
            said.append(f'leg{k + 1} is {short:.4f} m')
        names = rig_.leg_bones(k)
        pos[names[0]] = qrot(qinv(wq['low']), there - wp['low']) - rest
        before = wq['low']
        for n, q in zip(names, qs):
            rot[n] = qmul(qinv(before), q)
            before = q
        j, places = there, [there]
        for i, q in enumerate(qs):
            j = j + qrot(q, _JOINTS[k][i + 1] - _JOINTS[k][i])
            places.append(j)
        legs.append(np.array(places))
    ropes = np.asarray(ch.get('rope_near', ch['rope']), float).reshape(-1, rig_.ROPES, 4, 3)
    share = rig_.NEAR_SHARE if len(ropes) > 1 else (1.0,)
    balls = _balls(legs)
    for k in range(rig_.ROPES):
        root = wp['mid'] + qrot(wq['mid'], _ROPE_REST[k][0] - at['mid'])
        line = sum(w * rope(k, root, r[k], balls) for w, r in zip(share, ropes))
        _chain(_ROPE_REST[k], line, wq['mid'], rig_.rope_bones(k), rot, wq['mid'])
    hangs = np.asarray(ch.get('hang', np.zeros((rig_.ROOTS, 2))), float).reshape(-1, 2)
    for k in range(rig_.ROOTS):
        root = wp['low'] + qrot(wq['low'], _ROOT_REST[k][0] - at['low'])
        _chain(_ROOT_REST[k], hanging(k, root, hangs[k]), wq['low'], rig_.root_bones(k), rot, wq['low'])
    many = len(rig_.MOUTHS)
    gape, lift, beard = (np.asarray(ch.get(n, np.zeros(many)), float).ravel() for n in ('gape', 'lift', 'beard'))
    faces = np.asarray(ch.get('mouthturn', np.zeros((many, 3))), float).reshape(-1, 3)
    for k in range(many):
        base, jaw, lip, chin = rig_.mouth_bones(k)
        m = _FACE.setdefault(k, rig_.mouth_frame(k)[1])
        pitch, yaw = m[0], m[1]  # (across a mouth and up it, in her own axes)
        rot[base] = qmul(qmul(quat(yaw, faces[k, 1]), quat(pitch, faces[k, 0])), quat(m[2], faces[k, 2]))
        rot[jaw], rot[lip], rot[chin] = quat(pitch, gape[k]), quat(pitch, -lift[k]), quat(pitch, beard[k])
    horns = np.asarray(ch.get('horn', np.zeros((2, 3))), float).reshape(2, 3)
    for s, turn in zip('LR', horns):
        for i, n in enumerate(rig_.horn_bones(s)):
            rot[n] = euler(*(turn * (0.5 + 0.35 * i)))
    veil.solve(ch, rot, pos)
    return rot, pos, said


_FACE = {}
