"""
Zkauba's pose from his clips' channels, for either of his bodies (zkauba_blows.py, zkauba_fall.py and the like): a trunk, two legs that bend once
more than a man's, and arms that bend as often as the body has bones for them. A rig (zkauba_rig.py, zkauba_eldritch_rig.py) says what it has.

Channels (metres, or degrees; a side `s` is L or R, a hand `h` is a side, or LL and LR for the wizard's lower pair):
    root, root_rot                        the whole of him moved and turned
    hips, hips_rot, <trunk bone>          the hips' offset from rest; each length of the trunk (pitch, yaw, roll)
    foot<s>, foot<s>_rot, toe<s>          where the ankle is, the foot's own turn, the toes'
    knee<s>, meta<s>                      which way the knee points; how far the bone over the ankle leans back from upright
    hand<h>                               where the wrist is, as the breast carries it (`tie<h>`: how much it does)
    point<h>, palm<h>                     the way the fingers point and the way the palm faces, as the breast carries them
    elbow<h>, crook<h>, clav<h>           which way the elbow points, as the breast carries it; how sharply the joint after it bends the other way; the shoulder's own turn
    yield<h>                              how much the elbow gives way to the hand, to stand behind it
    open<h>, spread<h>, <digit>           the talons opened (+) or shut (-) at the root and at the knuckle; and apart
    slide<h>                              how far the claw is out of its mitten
    <free bone>                           (pitch, yaw, roll) of whatever else there is; `<bone>_at` moves it
    <bone>_w                              that bone laid at a place of its own (x, y, z, pitch, yaw, roll, how much of it): what he lets go of
    clock, clock_rot, door, hands         the clock moved from its rest and turned; its door opened (degrees); its four hands (degrees)
    size_<group>                          a group of bones drawn small, each about the joint it hangs from (one number, or three)
"""

from __future__ import annotations

import numpy as np

from rig import IDENT, between, euler, qinv, qmul, qnorm, qrot, quat, slerp, two_bone

DIGITS = ('th', 'f1', 'f2')
ROLLS = 105.0  # degrees a wrist is rolled from how it is carried, all of it taken along the limb
UP = np.array([0.0, 1.0, 0.0])


def unit(v):
    v = np.asarray(v, float)
    return v / (np.linalg.norm(v) or 1.0)


def of_matrix(m):
    """The quaternion of a turn given as a matrix (its columns where x, y and z go)."""
    q0 = between(UP, m[:, 1])
    x = qrot(q0, np.array([1.0, 0.0, 0.0]))
    a = np.degrees(np.arctan2(float(np.cross(x, m[:, 0]) @ m[:, 1]), float(x @ m[:, 0])))
    return qnorm(qmul(quat(m[:, 1], a), q0))


def one(ch, name, default=0.0):
    return float(np.asarray(ch.get(name, default), float).ravel()[0])


def framed(along, across):
    """The turn whose y goes `along` and whose x lies nearest `across`."""
    y = unit(along)
    x = np.asarray(across, float) - y * (np.asarray(across, float) @ y)
    x = unit(x)
    return of_matrix(np.stack([x, y, np.cross(x, y)], 1))


def round_axis(q, axis):
    """How far a turn goes round an axis (degrees)."""
    a = 2.0 * np.degrees(np.arctan2(float(np.asarray(q[:3]) @ axis), float(q[3])))
    return (a + 180.0) % 360.0 - 180.0


class Poser:
    def __init__(self, sk, rig, carried=None):
        """`rig`: TRUNK (names, the hips first), ARMS {hand: (clav, upper, fore[, meta], hand)}, FRAMES {hand: its frame at rest, rows a f p},
        CLAWS {hand: the claw's own bone}, LEGS {side: (thigh, shin, meta, foot, toe)}, GROUPS {size channel: bones}, and SKIRTS or None.
        `carried`: the channels of the pose his hands are told in, where that is not the one he was made in (he stands bent)."""
        self.sk, self.rig = sk, rig
        self.at = {n: i for i, n in enumerate(sk.names)}
        self.rest = [np.asarray(h, float) for h in sk.head]
        self.size_of = {b: g for g, bones in rig.GROUPS.items() for b in bones}
        self.limbs = {}
        for kind, chains in (('arm', {h: c[1:] for h, c in rig.ARMS.items()}), ('leg', rig.LEGS)):
            for s, chain in chains.items():
                self.limbs[kind + s] = [(n, unit(self.R(m) - self.R(n)), float(np.linalg.norm(self.R(m) - self.R(n)))) for n, m in zip(chain, chain[1:])]
        done = {'root', *rig.TRUNK, 'clock', 'door', *(f'hand{k}' for k in range(4))}
        done |= {b for c in rig.ARMS.values() for b in c} | {b for c in rig.LEGS.values() for b in c} | set(getattr(rig, 'SKIRTS', ()) or ())
        self.free = [n for n in sk.names if n not in done]
        self.digit = {}
        for h, claw in rig.CLAWS.items():
            for d in DIGITS:
                root, knuckle = self.R(f'{d}{h}'), self.R(f'{d}{h}2')
                out = unit(knuckle - root)
                axis = unit(np.cross(rig.FRAMES[h][1], out))  # (a turn about it opens the talon away from the way the claw points)
                self.digit[h, d] = axis
        self.hinge, self.rolled = {}, {}
        self.bent = (IDENT, self.R('chest'))
        if carried is not None:
            self.sizes, self.world, self.rot, self.pos = {}, {}, {}, {}
            self._trunk(carried)
            self.bent = self.world[self.at['chest']]

    def hinged(self, ch):
        """The elbows and the knees made hinges, set so that the pose of `ch` is as it was: from then on a bone of a limb is turned about its own
        length only as the way its joint bends goes round. (By the least turn from where it was made, a limb raised over his head, or folded under
        him, spun about itself in one frame.)"""
        self.hinge, self.rolled = {}, {}
        self.solve(ch)
        self.hinge = {n: qrot(qinv(lay), axis) for n, (lay, axis) in self.lay.items()}
        self.rolled = {h: v[1] for h, v in self.wrist.items()}
        return self

    def R(self, name):
        return self.rest[self.at[name]]

    # -- laying bones ---------------------------------------------------------------------------------------------------------------------

    def _put(self, name, own, by=None):
        i = self.at[name]
        up = self.sk.parent[i]
        q, p = self.world[up]
        off = self.rest[i] - self.rest[up]
        size = self.sizes.get(self.sk.names[up])
        if size is not None:
            off = off * size
        if by is not None:
            off = off + np.asarray(by, float)
        self.pos[name] = off - (self.rest[i] - self.rest[up])
        self.rot[name] = own
        self.world[i] = (qnorm(qmul(q, own)), p + qrot(q, off))

    def _toward(self, name, way, new, roll=0.0, axis=None):
        """A bone pointed (at rest along `way`) along `new`, its joint's own axis along `axis` (or by the least turn there is), and rolled about it."""
        up = self.world[self.sk.parent[self.at[name]]][0]
        if axis is not None and name in self.hinge:
            q = qmul(framed(new, axis), qinv(framed(way, self.hinge[name])))
        else:
            q = qmul(between(qrot(up, way), new), up)
        if axis is not None and not roll:
            self.lay[name] = (qnorm(q), np.asarray(axis, float))
        if roll:
            q = qmul(quat(new, roll), q)
        self._put(name, qmul(qinv(up), q))

    def place(self, name, p=None):
        q, at = self.world[self.at[name]]
        return at if p is None else at + qrot(q, np.asarray(p, float) - self.rest[self.at[name]])

    def _on_breast(self, p):
        """Where a place told of him as he is carried has gone with his breast."""
        (q, at), (q0, at0) = self.world[self.at['chest']], self.bent
        return at + qrot(qmul(q, qinv(q0)), np.asarray(p, float) - at0)

    def _laid(self, name, ch):
        """What lies at a place of its own (`<bone>_w`), as much as it does."""
        own = ch.get(name + '_w')
        if own is None or own[6] <= 1e-6:
            return
        i = self.at[name]
        k = min(1.0, float(own[6]))
        rq, rp = self.world[self.at['root']]
        q0, p0 = self.world[i]
        q = slerp(q0, qmul(rq, euler(*own[3:6])), k)
        p = p0 + (rp + qrot(rq, np.asarray(own[:3], float)) - p0) * k
        uq, up = self.world[self.sk.parent[i]]
        self.rot[name] = qnorm(qmul(qinv(uq), q))
        self.pos[name] = qrot(qinv(uq), p - up) - (self.rest[i] - self.rest[self.sk.parent[i]])
        self.world[i] = (qnorm(q), p)

    # -- the parts of him -----------------------------------------------------------------------------------------------------------------

    def _trunk(self, ch):
        self.world[self.at['root']] = (euler(*ch.v('root_rot')), self.rest[0] + ch.v('root'))
        self.rot['root'], self.pos['root'] = euler(*ch.v('root_rot')), ch.v('root')
        for n in self.rig.TRUNK:
            self._put(n, euler(*ch.v('hips_rot' if n == 'hips' else n)), ch.v('hips') if n == 'hips' else ch.v(n + '_at'))
            self._laid(n, ch)

    def _leg(self, s, ch):
        thigh, shin, meta, foot, toe = self.rig.LEGS[s]
        (_, d0, l0), (_, d1, l1), (_, d2, l2), _ = self.limbs['leg' + s]
        size = self.sizes.get(thigh)
        k = 1.0 if size is None else float(size[1])  # (its bones stand upright at rest: their length is what its height is drawn to)
        rq, rp = self.world[self.at['root']]
        ankle = rp + qrot(rq, ch.v('foot' + s, self.R(foot)))
        turn = qmul(rq, euler(*ch.v(f'foot{s}_rot')))
        rest = np.degrees(np.arctan2(d2[2], -d2[1]))  # (how far the bone over the ankle leans back as it was made)
        lean, long_ = np.radians(one(ch, 'meta' + s, rest)), np.hypot(d2[1], d2[2])
        yaw = euler(0.0, ch.v(f'foot{s}_rot')[1], 0.0)
        way = qrot(qmul(rq, yaw), np.array([d2[0], -long_ * np.cos(lean), long_ * np.sin(lean)]))
        hock = ankle - unit(way) * l2 * k
        self._put(thigh, IDENT)
        hip = self.world[self.at[thigh]][1]
        sign = 1.0 if s == 'L' else -1.0
        pole = qrot(rq, ch.v('knee' + s, (0.22 * sign, 0.0, 1.0)))
        far = float(np.linalg.norm(hock - hip)) - (l0 + l1) * k
        if far > 0.012 and one(ch, 'limp', 0.0) < 0.05:  # (nobody is in the trousers of a heap)
            self.said.append(f'foot{s} is {far:.3f} m out of reach')
        knee, end = two_bone(hip, l0 * k, l1 * k, hock, pole)
        axis = np.cross(hock - hip, pole)
        self._toward(thigh, d0, knee - hip, axis=axis)
        self._toward(shin, d1, end - knee, axis=axis)
        self._toward(meta, d2, ankle - end, axis=qrot(between(unit(end - knee), unit(ankle - end)), axis))
        up = self.world[self.at[meta]][0]
        self._put(foot, qmul(qinv(up), turn))
        self._put(toe, euler(*ch.v('toe' + s)))

    def _arm(self, h, ch):
        chain = self.rig.ARMS[h]
        clav, bones, hand = chain[0], self.limbs['arm' + h], chain[-1]
        self._put(clav, euler(*ch.v('clav' + h)))
        bq = qmul(self.world[self.at['chest']][0], qinv(self.bent[0]))
        rq, _ = self.world[self.at['root']]
        tie = one(ch, 'tie' + h, 1.0)
        want = ch.v('hand' + h, self.R(hand))
        q = slerp(rq, bq, tie)
        target = self.place('root', want) * (1.0 - tie) + self._on_breast(want) * tie
        rest = self.rig.FRAMES[h]
        f = unit(qrot(q, ch.v('point' + h, rest[1])))
        p = qrot(q, ch.v('palm' + h, rest[2]))
        p = unit(p - f * (p @ f))
        a = np.cross(f, p) * (1.0 if h[-1] == 'R' else -1.0)
        hq = of_matrix(np.stack([a, f, p], 1) @ rest)  # (the frame at rest carried onto the one that is asked)
        size = self.sizes.get(chain[1])
        k = 1.0 if size is None else float(np.mean(size))
        self._put(chain[1], IDENT)
        root = self.world[self.at[chain[1]]][1]
        sign = 1.0 if h[-1] == 'L' else -1.0
        pole = unit(qrot(bq, ch.v('elbow' + h, (0.6 * sign, -0.25, -0.75))))  # (always as the breast carries it: an elbow hangs from its shoulder)
        yields = one(ch, 'yield' + h, 0.0)
        if yields > 0.0:  # (the elbow goes where the wrist is bent least: behind the hand)
            line = unit(target - root)
            asked = pole - line * (pole @ line) - 1.6 * yields * (f - line * (f @ line))
            asked[1] = min(asked[1], -0.45 * np.hypot(asked[0], asked[2]))  # (and never over the shoulder)
            own = qrot(qinv(bq), asked)
            own[0] = sign * max(sign * own[0], 0.30 * np.hypot(own[1], own[2]))  # (nor in across his breast)
            pole = unit(qrot(bq, own))
        end = target
        if len(bones) == 3:  # (one more joint than there should be, bent the other way)
            u = unit(target - root)
            side = unit(pole - u * (pole @ u))
            m = unit(0.55 * f + 0.45 * u + one(ch, 'crook' + h, 0.45) * side)
            end = target - m * bones[2][2] * k
        l0, l1 = bones[0][2] * k, bones[1][2] * k
        far = float(np.linalg.norm(end - root)) - l0 - l1
        if far > 0.012 and k > 0.9 and one(ch, 'limp', 0.0) < 0.05:
            self.said.append(f'hand{h} is {far:.3f} m out of reach')
        elbow, end = two_bone(root, l0, l1, end, pole)
        ways = [elbow - root, end - elbow] + ([target - end] if len(bones) == 3 else [])
        if far > 0.0 and len(bones) == 3:
            ways[2] = m
        axes = [np.cross(end - root, pole)] * 2
        if len(bones) == 3:  # (the last length's own axis is its neighbour's, brought round with it)
            axes.append(qrot(between(unit(ways[1]), unit(ways[2])), axes[1]))
        for (n, d, _), w, axis in zip(bones, ways, axes):
            self._toward(n, d, w, axis=axis)
        n, d, _ = bones[-1]
        lay = self.world[self.at[n]][0]
        about = self.rolled.get(h, 0.0)
        off = (round_axis(qnorm(qmul(hq, qinv(lay))), unit(ways[-1])) - about + 180.0) % 360.0 - 180.0
        twist = about + off
        self.wrist[h] = (float(np.degrees(np.arccos(np.clip(unit(ways[-1]) @ f, -1, 1)))), twist)
        if abs(off) > ROLLS:  # (past that the wrist keeps more and more of it, so that a hand rolled right round never spins the limb back)
            off = np.sign(off) * ROLLS * (180.0 - abs(off)) / (180.0 - ROLLS)
        given = about + off
        for i, (n, d, _) in enumerate(bones):  # (what the wrist is turned, the limb takes along its length)
            share = (0.12, 0.5)[i] if len(bones) == 2 else (0.10, 0.35, 0.65)[i]
            self._toward(n, d, ways[i], given * share, axes[i])
        up = self.world[self.at[bones[-1][0]]][0]
        self._put(hand, qmul(qinv(up), hq))
        self._laid(hand, ch)

    def _claw(self, h, ch):
        claw = self.rig.CLAWS[h]
        if claw != self.rig.ARMS[h][-1]:
            self._put(claw, euler(*ch.v(claw)), self.rig.FRAMES[h][1] * one(ch, 'slide' + h))
        a, b = (list(ch.v('open' + h, (0.0, 0.0)).ravel()) + [0.0])[:2]
        apart = one(ch, 'spread' + h)
        for d in DIGITS:
            axis, own = self.digit[h, d], ch.v(d + h, (0.0, 0.0))
            fan = {'th': 0.0, 'f1': 1.0, 'f2': -1.0}[d] * apart
            self._put(d + h, qmul(quat(self.rig.FRAMES[h][1], fan), quat(axis, a + own[0])))
            self._put(d + h + '2', quat(axis, b + own[1]))

    def _clock(self, ch):
        self._put('clock', euler(*ch.v('clock_rot')), ch.v('clock'))
        self._put('door', euler(0.0, one(ch, 'door'), 0.0))
        turns = np.broadcast_to(ch.v('hands', (0.0, 95.0, 205.0, 310.0)), (4,))
        for k in range(4):
            self._put(f'hand{k}', euler(0.0, 0.0, -float(turns[k])))

    def solve(self, ch):
        self.world, self.rot, self.pos, self.said, self.wrist, self.lay = {}, {}, {}, [], {}, {}
        self.sizes = {}
        for b, g in self.size_of.items():
            v = np.broadcast_to(ch.v('size_' + g, (1.0,)), (3,))
            if np.abs(v - 1.0).max() > 1e-6:
                self.sizes[b] = np.maximum(v, 1e-3)
        self._trunk(ch)
        for s in self.rig.LEGS:
            self._leg(s, ch)
        for h in self.rig.ARMS:
            self._arm(h, ch)
        for h in self.rig.CLAWS:
            self._claw(h, ch)
        if getattr(self.rig, 'SKIRTS', None):
            self.rig.skirts(self, ch)
        for n in self.free:
            if self.at[n] not in self.world:
                self._put(n, euler(*ch.v(n)), ch.v(n + '_at'))
                self._laid(n, ch)
        self._clock(ch)
        rot = {n: q for n, q in self.rot.items() if np.abs(q - IDENT).max() > 1e-9}
        pos = {n: np.asarray(p, float) for n, p in self.pos.items() if np.abs(p).max() > 1e-9}
        return rot, pos, self.said


def sized(rig):
    """A clip's last layer: each bone's own swell (scales.py) from the sizes its groups are keyed at."""
    def layer(f, ch):
        for g, bones in rig.GROUPS.items():
            v = ch.get('size_' + g)
            if v is not None:
                for b in bones:
                    ch['scale_' + b] = np.maximum(np.asarray(v, float), 1e-3)
    return layer
