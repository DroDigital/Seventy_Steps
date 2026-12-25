"""
How Pickman's channels become his bones' turns (docs/creature_models/pickman.md): a hocked biped who holds a shaft. jointed.py's channels, and his own:

  slump (share,)            how much of his forward slump he goes in (pickman.CARRY): 1 as he goes, 0 when he remembers himself and stands straight
  hand<side> (x, y, z)      where the wrist is             elbow<side> (x, y, z)  which way the elbow points
  wrist<side> (deg x3)      the hand's turn on its forearm: twisted about it (his palm turned forward, up), bent toward the thumb, closed toward the palm;
                            half of the twist is the forearm's own, as a man's is, so no wrist is wrung
  curl<side>, thumb<side>   the fingers closed; f1<side> to f4<side> (first joint, second joint, apart): one finger's own
  spin (deg,)               how the javelin lies in his right palm: 0 its longer head out past the thumb, 180 out past the little finger, turned across
                            the fingers between
  slide (m,)                how far the javelin is slid on through his fist, its longer head further out
  onL (share,), gripL (m,)  the left hand closed on the shaft that far from the right one toward the longer head; turnL (1 or -1): its thumb that way, or back
  foot<side>, foot<side>_rot, knee<side>, meta<side>   the fetlock's place, the hoof's turn, the knee's way, the cannon's lean back from upright (along
                            the way the hoof looks); toe<side>_bend (deg,) the toes bent up
"""

from __future__ import annotations

import numpy as np

from rig import IDENT, between, cross, euler, qinv, qmul, qrot, quat, slerp, two_bone

TRUNK = ('hips', 'belly', 'spine', 'chest', 'neck', 'head')
FREE = ('jaw', 'earL', 'earbL', 'earR', 'earbR')
GRIP = (0.128, 0.036)  # where a shaft lies in the hand: so far down it from the wrist, so far out of the palm


def unit(v):
    v = np.asarray(v, float)
    return v / (np.linalg.norm(v) or 1.0)


def twist_of(q, axis):
    """How far a turn turns about `axis`, degrees (the rest of it is swing)."""
    return float(np.degrees(2.0 * np.arctan2(np.asarray(q[:3]) @ axis, q[3]) + np.pi) % 360.0 - 180.0)


class Hand:
    """One hand as it lies at rest: `h` from the wrist to the knuckles, `n` out of the palm, `w` across it out past the thumb."""

    def __init__(self, sk, s):
        at = lambda name: sk.head[sk.index(name)]  # noqa: E731
        self.wrist = at('hand' + s)
        self.h = unit(sk.tail['hand' + s] - self.wrist)
        across = at('f11' + s) - at('f41' + s)
        self.w = unit(across - (across @ self.h) * self.h)
        self.n = cross(self.w, self.h) * (1.0 if s == 'R' else -1.0)
        self.f = unit(self.wrist - at('fore' + s))
        self.straight = between(self.h, self.f)  # the hand laid along its forearm
        self.grip = self.wrist + self.h * GRIP[0] + self.n * GRIP[1]
        self.close = cross(self.h, self.n)  # what the fingers close about
        self.m = 1.0 if s == 'L' else -1.0

    def turn(self, twist, thumb, palm):
        """The hand's turn on its forearm, for the wrist's three angles."""
        q = qmul(quat(cross(self.f, qrot(self.straight, self.w)), thumb), qmul(quat(cross(self.f, qrot(self.straight, self.n)), palm), self.straight))
        return qmul(quat(self.f, -self.m * twist), q)


class Rig:
    def __init__(self, sk, carry):
        self.sk, self.carry = sk, carry
        self.hands = {s: Hand(sk, s) for s in 'LR'}
        self.rest_dir, self.long = {}, {}
        for i, name in enumerate(sk.names):
            kids = sk.children(i)
            tip = sk.tail.get(name, sk.head[kids[0]] if kids else sk.head[i] + [0, 0, 0.1])
            self.rest_dir[name], self.long[name] = unit(tip - sk.head[i]), float(np.linalg.norm(tip - sk.head[i]))

    def carried(self, ch):
        """The channels with his slump in them."""
        from keykit import Channels
        out = Channels(ch)
        share = float(np.ravel(ch.v('slump', (1.0,)))[0])
        for name, v in self.carry.items():
            out.add(name, np.asarray(v, float) * share)
        return out

    def _trunk(self, ch, put):
        put(self.sk.names[0], euler(*ch.v('root_rot')))
        put('hips', euler(*ch.v('hips_rot')))
        for name in TRUNK[1:] + FREE:
            put(name, euler(*ch.v(name)))

    def solve(self, ch):
        sk = self.sk
        ch = self.carried(ch)
        rot, pos, said, wq, wp = {}, {'hips': ch.v('hips')}, [], {}, {}

        def put(name, local):
            i = sk.index(name)
            up = sk.parent[i]
            rot[name] = local
            if up < 0:
                wq[name], wp[name] = local, sk.offset(i) + pos.get(name, 0.0)
                return
            above = sk.names[up]
            wq[name] = qmul(wq[above], local)
            wp[name] = wp[above] + qrot(wq[above], sk.offset(i) + pos.get(name, 0.0))

        def world(name, q):
            put(name, qmul(qinv(wq[sk.names[sk.parent[sk.index(name)]]]), q))

        def aimed(above, name, way):
            return qmul(between(qrot(above, self.rest_dir[name]), way), above)

        self._trunk(ch, put)

        def swung(s, way):
            """The upper arm's turn to lie along `way`, taken round by the front of his shoulder: so it goes from hanging to straight up over his head and
            never rolls right over on the way, as the shortest turn does."""
            above = wq['clav' + s]
            hangs, front = qrot(above, self.rest_dir['arm' + s]), qrot(above, unit([0.7 if s == 'L' else -0.7, -0.1, 0.7]))
            return qmul(between(front, way), qmul(between(hangs, front), above))

        def arm(s, target):
            """The arm's two bones to a wrist's place: (the upper arm's turn, the forearm's untwisted, the elbow, the wrist)."""
            a, b = self.long['arm' + s], self.long['fore' + s]
            at = wp['arm' + s]
            away = target - at
            far = float(np.linalg.norm(away))
            if far > a + b + 0.004:
                said.append(f'hand{s} is {far - a - b:.3f} m out of reach')
            if far > 0.997 * (a + b):
                target = at + away * (0.997 * (a + b) / far)
            elbow, wrist = two_bone(at, a, b, target, ch.v('elbow' + s))
            upper = swung(s, elbow - at)
            return upper, aimed(upper, 'fore' + s, wrist - elbow), elbow, wrist

        def set_arm(s, target, turn):
            """The arm to `target`, the hand turned to `turn` (its world turn, given the forearm's); half of its twist the forearm's."""
            hand = self.hands[s]
            upper, fore, _, _ = arm(s, target)
            held = turn(fore)
            own = twist_of(qmul(qmul(qinv(fore), held), qinv(hand.straight)), hand.f)
            world('arm' + s, upper)
            world('fore' + s, qmul(fore, quat(hand.f, 0.5 * own)))
            world('hand' + s, held)
            self._fingers(ch, s, put)

        for s in 'RL':
            put('clav' + s, euler(*ch.v('clav' + s)))
            i = sk.index('arm' + s)
            wp['arm' + s] = wp['clav' + s] + qrot(wq['clav' + s], sk.offset(i))
        right, left = self.hands['R'], self.hands['L']
        set_arm('R', ch.v('handR'), lambda fore: qmul(fore, right.turn(*ch.v('wristR'))))
        lies = quat(cross(right.w, right.h), float(np.ravel(ch.v('spin', (0.0,)))[0]))
        pos['spear'] = qrot(lies, right.w) * float(np.ravel(ch.v('slide', (0.0,)))[0])
        put('spear', lies)
        share = float(np.clip(np.ravel(ch.v('onL', (0.0,)))[0], 0.0, 1.0))
        keyed = lambda fore: qmul(fore, left.turn(*ch.v('wristL')))  # noqa: E731
        if share <= 0.0:
            set_arm('L', ch.v('handL'), keyed)
        else:
            way = qrot(wq['spear'], right.w)
            on = wp['spear'] + way * float(np.ravel(ch.v('gripL'))[0] - np.ravel(ch.v('slide', (0.0,)))[0])
            thumb = way * (1.0 if float(np.ravel(ch.v('turnL', (1.0,)))[0]) >= 0.0 else -1.0)
            at = on - unit(on - wp['armL']) * GRIP[0]
            for _ in range(5):  # (the hand lies across the shaft as near along its forearm as it can, and the forearm runs to where that puts the wrist)
                _, _, elbow, wrist = arm('L', at)
                q = self.across(left, self.aslant(thumb, wrist - elbow, float(np.ravel(ch.v('leanL', (0.0,)))[0])), wrist - elbow)
                at = on + qrot(q, left.wrist - left.grip)
            said[:] = [t for t in said if not t.startswith('handL')]
            target = ch.v('handL') + (at - ch.v('handL')) * share
            set_arm('L', target, lambda fore: slerp(keyed(fore), q, share))

        for s in 'LR':
            self._leg(ch, s, world, wq, wp, aimed, said)
        for name in sk.names:
            if name not in wq:
                put(name, euler(*ch.v(name)))
        return {k: v for k, v in rot.items() if np.abs(v - IDENT).max() > 1e-9}, pos, said

    @staticmethod
    def aslant(thumb, fore, most):
        """The way a hand's thumb side faces when the shaft lies up to `most` degrees off square in its fist, for the wrist to bend the less."""
        off = float(np.degrees(np.arccos(np.clip(unit(thumb) @ unit(fore), -1.0, 1.0)))) - 90.0
        return qrot(quat(unit(cross(thumb, fore)), float(np.clip(off, -most, most))), thumb)

    @staticmethod
    def across(hand, thumb, fore):
        """A hand's world turn with its thumb side along `thumb` and its length as near along the forearm as that lets it, leant to it by a third."""
        d, f = unit(thumb), unit(fore)
        h = unit(f - (f @ d) * d)
        lean = np.clip(np.degrees(np.arcsin(np.clip(f @ d, -1.0, 1.0))) * 0.35, -24.0, 24.0)
        first = between(hand.w, d)
        q = qmul(quat(d, np.degrees(np.arctan2(cross(qrot(first, hand.h), h) @ d, qrot(first, hand.h) @ h))), first)
        return qmul(quat(cross(h, d), lean), q)

    def _fingers(self, ch, s, put):
        hand = self.hands[s]
        curl, thumb = float(np.ravel(ch.v('curl' + s, (0.0,)))[0]), float(np.ravel(ch.v('thumb' + s, (0.0,)))[0])
        for k in range(1, 5):
            first, second, apart = ch.v(f'f{k}{s}')
            put(f'f{k}1{s}', qmul(quat(hand.n, apart * hand.m), quat(hand.close, 0.92 * curl + first)))
            put(f'f{k}2{s}', quat(hand.close, 1.0 * curl + second))
        across = unit(-hand.close)  # (the thumb lies over the palm as made: it closes down on what the fingers hold)
        put('th1' + s, quat(across, 0.55 * thumb))
        put('th2' + s, quat(across, 0.75 * thumb))

    def _leg(self, ch, s, world, wq, wp, aimed, said):
        sk, long = self.sk, self.long
        hip = wp['hips'] + qrot(wq['hips'], sk.offset(sk.index('thigh' + s)))
        target, turn = ch.v('foot' + s), ch.v(f'foot{s}_rot')
        lean, yaw = np.radians(float(np.ravel(ch.v('meta' + s))[0])), np.radians(turn[1])
        up = long['meta' + s] * np.array([-np.sin(yaw) * np.sin(lean), np.cos(lean), -np.cos(yaw) * np.sin(lean)])
        hock = target + up
        far = float(np.linalg.norm(hock - hip))
        most = long['thigh' + s] + long['shin' + s]
        if far > most + 0.004:
            said.append(f'foot{s} is {far - most:.3f} m out of reach')
        knee, hock = two_bone(hip, long['thigh' + s], long['shin' + s], hock, ch.v('knee' + s))
        world('thigh' + s, aimed(wq['hips'], 'thigh' + s, knee - hip))
        world('shin' + s, aimed(wq['thigh' + s], 'shin' + s, hock - knee))
        world('meta' + s, aimed(wq['shin' + s], 'meta' + s, target - hock))
        world('foot' + s, euler(*turn))
        world('toe' + s, qmul(wq['foot' + s], quat((1.0, 0.0, 0.0), -float(np.ravel(ch.v(f'toe{s}_bend', (0.0,)))[0]))))

    def shoulder(self, ch, s):
        """Where a shoulder is for these channels (his slump put in)."""
        ch, sk = self.carried(ch), self.sk
        q, p = euler(*ch.v('root_rot')), sk.head[0].copy()
        for name in ('hips', 'belly', 'spine', 'chest', 'clav' + s, 'arm' + s):
            p = p + qrot(q, sk.offset(sk.index(name)) + (ch.v('hips') if name == 'hips' else 0.0))
            q = qmul(q, euler(*(ch.v('hips_rot') if name == 'hips' else ch.v(name))))
        return p
