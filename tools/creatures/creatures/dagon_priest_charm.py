"""
The priest's lead charm (docs/creature_models/dagon_priest.md): "a funny kind o' thingumajig made aout o' lead or something ... drop it
daown with the right kind o' prayers an' sech" ("The Shadow over Innsmouth"). The tale gives it no shape; so (invented, fitting: the
sheet) a rough lump of cast lead, a little out of round, on a short cord from the right paw, made by hand on the finished body and
rigid on a bone of its own (`charm`, a chain: it swings). The call lets it go (`let_go`, `free`): it falls from the paw as a weight falls,
topples on its side and lies through the prayer, and the paw stooped to it takes it up by its cord. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

from math import cos, sin, tau

import numpy as np

GRIP = np.array([-0.6695, 1.31, 0.173])  # the right palm, at rest (dagon_priest.py `_PALM`, mirrored)
LUMP = np.array([-0.6695, 1.06, 0.19])  # the lump's middle, the cord's length below the palm
BONE = (tuple(GRIP), tuple(LUMP))  # the charm's bone: from the palm down the cord to the lump
CORD = LUMP - GRIP  # the cord, from the paw's end to the lump's middle, at rest
FOOT, SIDE = 0.04, 0.034  # the lump's middle above the ground, stood on its end and lying on its side (made: its length and girth)
G = 9.8
TOPPLE, LIFT = 6, 7  # frames: from striking the ground to lying; from the cord's end taken to the charm hanging upright over the lump


def _lathe(a, b, profile, sides, wobble=0.0):
    """A body of revolution from `a` toward `b`: `profile` (t along, radius) rings of `sides` points, closed at both ends."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = (b - a) / np.linalg.norm(b - a)
    u = np.cross(d, [0.0, 0.0, 1.0])
    u /= np.linalg.norm(u)
    v = np.cross(d, u)
    L = np.linalg.norm(b - a)
    pts = [a + d * profile[0][0] * L]
    for i, (t, r) in enumerate(profile):
        for k in range(sides):
            ang = tau * k / sides
            rr = r * (1.0 + wobble * sin(3 * ang + i))  # (cast rough: out of round)
            pts.append(a + d * t * L + (u * cos(ang) + v * sin(ang)) * rr)
    pts.append(a + d * profile[-1][0] * L)
    tris = []
    n = len(profile)
    for k in range(sides):
        k1 = (k + 1) % sides
        tris.append((0, 1 + k1, 1 + k))
        for i in range(n - 1):
            p, q = 1 + i * sides, 1 + (i + 1) * sides
            tris += [(p + k, p + k1, q + k1), (p + k, q + k1, q + k)]
        last = 1 + (n - 1) * sides
        tris.append((len(pts) - 1, last + k, last + k1))
    return np.array(pts), np.array(tris)


def made():
    """The cord and the lump, both on the charm's bone."""
    cord_p, cord_t = _lathe(GRIP, LUMP, [(0.0, 0.004), (0.86, 0.004)], 4)
    lump_p, lump_t = _lathe(LUMP + [0.0, 0.035, 0.0], LUMP - [0.0, 0.04, 0.0], [(0.0, 0.006), (0.18, 0.026), (0.45, 0.036), (0.75, 0.03), (1.0, 0.008)], 7, wobble=0.18)
    return [{'points': cord_p, 'tris': cord_t, 'bones': ['charm'] * len(cord_p)},
            {'points': lump_p, 'tris': lump_t, 'bones': ['charm'] * len(lump_p)}]


def hung(mod, sk):
    """A clip's layer (`Clip.layer`): the charm hangs from the paw by its cord, whatever way the paw is turned. A clip keys `charm` as the
    cord's tilt from straight down in degrees (x toward the face, z toward its right), in the creature's own frame; this turns it into the
    charm bone's own turn on the paw that holds it, on every frame."""
    from keykit import Channels
    from rig import euler, qinv, qrot
    hand = sk.index('handR')

    def layer(f, ch):
        tilt = ch.v('charm')
        rot, pos, _ = mod.solve(sk, Channels(ch, charm=np.zeros(3)))
        wq, _ = sk.world(rot, pos)
        down = qrot(euler(*ch.v('root_rot')), qrot(euler(tilt[0], 0.0, tilt[2]), np.array([0.0, -1.0, 0.0])))
        v = qrot(qinv(wq[hand]), down)
        ch['charm'] = np.degrees([np.arctan2(-v[2], -v[1]), 0.0, np.arcsin(np.clip(v[0], -1.0, 1.0))])
    return layer


def free(sk, rot, pos, ch):
    """The solver's last step (dagon_priest.solve): the charm let go. `charm_free` (0..1) is how far it is its own and not the paw's,
    `charm_at` where the cord's end is then and `charm_q` its turn, in the creature's frame; carried from the paw by the bone's offset."""
    from rig import qinv, qmul, qrot, slerp
    w = float(ch.v('charm_free', (0.0,))[0])
    if w <= 0.0:
        return
    i, h = sk.index('charm'), sk.index('handR')
    wq, wp = sk.world(rot, pos)
    at = wp[i] + (ch.v('charm_at') - wp[i]) * w
    q = slerp(wq[i], ch.v('charm_q'), w)
    pos['charm'] = qrot(qinv(wq[h]), at - wp[h]) - sk.offset(i)
    rot['charm'] = qmul(qinv(wq[h]), q)


def let_go(mod, sk, clip, drop, take, held):
    """A clip's layer: "drop it daown with the right kind o' prayers". At frame `drop` the paw lets the charm go: it falls from where the
    paw held it as a weight falls (from rest), strikes the ground on the lump, topples on its side away from the body (to its right) and
    lies. At `take` the paw, stooped to it, takes the cord's end: the cord is drawn up over the lump until the charm hangs upright on the
    ground, and by `held` it is the paw's again, lifted with it."""
    import motion
    from rig import between, qmul, qrot, slerp
    start = {}

    def first():  # where the paw lets it go: the charm's end and turn as the clip has them on that frame
        if not start:
            rot, pos, _ = mod.solve(sk, motion.channels(mod, clip, drop))
            wq, wp = sk.world(rot, pos)
            i = sk.index('charm')
            q0, p0 = wq[i], wp[i]
            lump = p0 + qrot(q0, CORD)
            fall = np.sqrt(2.0 * max(lump[1] - FOOT, 0.0) / G) * 60.0  # frames to the ground
            ground = np.array([lump[0], FOOT, lump[2]])
            up = -qrot(q0, CORD)  # from the lump to the cord's end, as it falls
            side = np.array([-np.sqrt(max(np.dot(CORD, CORD) - (SIDE - 0.004) ** 2, 0.0)), -(SIDE - 0.004), 0.0])  # lying, the end on the ground
            start.update(q0=q0, p0=p0, fall=fall, ground=ground, lie=qmul(between(up, side), q0))
        return start

    def layer(f, ch):
        if f <= drop:
            return
        s = first()
        q0, t = s['q0'], (f - drop) / 60.0
        if f < drop + s['fall']:  # falling
            ch['charm_free'], ch['charm_q'] = np.array([1.0]), q0
            ch['charm_at'] = s['p0'] - [0.0, 0.5 * G * t * t, 0.0]
            return
        if f < take:  # struck, toppling over the lump, then lying
            k = min(1.0, (f - drop - s['fall']) / TOPPLE) ** 2
            q, foot = slerp(q0, s['lie'], k), FOOT + (SIDE - FOOT) * k
        else:  # its end taken up: drawn upright over the lump, then the paw's
            k = min(1.0, (f - take) / LIFT)
            k = k * k * (3 - 2 * k)
            q, foot = slerp(s['lie'], q0, k), SIDE + (FOOT - SIDE) * k
        lump = s['ground'] + [0.0, foot - FOOT, 0.0]
        u = min(1.0, max(0.0, (f - take - LIFT) / max(1.0, held - take - LIFT)))
        ch['charm_free'] = np.array([1.0 - u * u * (3 - 2 * u)])
        ch['charm_q'], ch['charm_at'] = q, lump - qrot(q, CORD)
    return layer
