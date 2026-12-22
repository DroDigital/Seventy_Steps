"""
How the being of Ib's body is solved (docs/creature_models/being_of_ib.md): jointed.py places its trunk, its legs and what is keyed by a
bone's own name; here the platter is carried before the chest and the paws are put under it, or sent where a clip wants them, each turned
within what a wrist can do. All in the model's frame (its left +x, up +y, ahead +z), metres and degrees.

Channels beside jointed.py's:
  <bone>_at (x, y, z)        a soft bone drawn out of its place (the neck, the head, the lips, the eyes: STRETCH)
  plate (x, y, z)            where the platter's middle is in the carried pose; it rides the chest from there (its place and its yaw)
  plate_rot (p, y, r)        the platter's own turn from level; rideP (w,) how much of the ride it takes (0: `plate` is the place itself)
  flame0..2 (p, y, r)        each flame's lean from upright, in the world: a flame stands up whatever the dish under it does
  grip<S> (w,)               the paw under the platter (1), or free (0)
  hand<S> (x, y, z)          a free paw's wrist, riding the chest as the platter does; ride<S> (w,)
  aim<S> (x, y, z, w)        a free paw's middle brought to that very place (a blow's), by w
  face<S> (x, y, z, w)       the way a free palm faces, by w; else wrist<S> (bend, turn, side): bent toward the palm, turned from thumb-up
                             (palm up more, palm down less), bent toward the thumb
  curl<S> (deg,), spread<S> (deg,), thumb<S> (deg,)   the fingers closed and apart, the thumb across; a digit's own by its bone's name
  press<S> (deg,)            a clench on the dish: the thumb tightened (the fingers lie under its foot: they can only open, by less than none)
  elbow<S> (x, y, z)         which way the elbow points, turned with the chest

A paw's turn from its forearm is split into the twist, measured as a man's is (from thumb-up: palm up 90, palm down -90) and shared down
the forearm, and the bend; both are held to LIMITS, so no clip can ask a wrist for more (`measure` reads them back).
"""

from __future__ import annotations

import numpy as np

from jointed import Limbed, aim
from rig import IDENT, euler, qinv, qmul, qrot, quat, slerp, two_bone

LIMITS = {'up': 92.0, 'down': -86.0, 'bend': 70.0}  # a forearm's turn palm up and palm down from thumb-up, and a wrist's bend; degrees
MIDDLE = 60.0  # the turn a paw's asking is read round (what lies past it by half a turn either way is held at the nearer limit)
FINGERS_LONG = 0.17  # from a paw's middle to its fingertips and a little over
SHARES = (0.30, 0.70)  # how much of the twist the forearm has taken at the elbow's bone and at the twist bone
STRETCH = ('neck', 'head', 'jaw', 'lipU', 'lipD', 'eyeL', 'eyeR')
FINGERS = ('f1', 'f2', 'f3')
UP = np.array([0.0, 1.0, 0.0])


def unit(v):
    v = np.asarray(v, float)
    return v / (np.linalg.norm(v) or 1.0)


def heading(q):
    """The turn about the upright in `q`, as a turn of its own (its twist about y)."""
    y = np.array([0.0, q[1], 0.0, q[3]])
    n = float(np.linalg.norm(y))
    return y / n if n > 1e-6 else IDENT


def basis_turn(along0, palm0, along, palm):
    """The turn that takes a paw lying `along0` with its palm facing `palm0` to `along` and `palm` (the palm's way kept exactly)."""
    def frame(d, n):
        n = unit(n)
        d = unit(np.asarray(d, float) - (np.asarray(d, float) @ n) * n)
        return np.stack([d, n, np.cross(d, n)], 1)
    return _quat(frame(along, palm) @ frame(along0, palm0).T)


def _quat(m):
    """A turn's matrix as a quaternion."""
    t = m.trace()
    if t > 0:
        s = np.sqrt(t + 1.0) * 2
        q = np.array([(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s, 0.25 * s])
    else:
        i = int(np.argmax(np.diag(m)))
        j, k = (i + 1) % 3, (i + 2) % 3
        s = np.sqrt(max(1.0 + m[i, i] - m[j, j] - m[k, k], 1e-12)) * 2
        q = np.zeros(4)
        q[i] = 0.25 * s
        q[j] = (m[j, i] + m[i, j]) / s
        q[k] = (m[k, i] + m[i, k]) / s
        q[3] = (m[k, j] - m[j, k]) / s
    return q / np.linalg.norm(q)


def swing_twist(q, axis):
    """`q` as (swing, twist in degrees): first the twist about `axis`, then the swing across it."""
    q = q if q[3] >= 0 else -q
    p = float(q[:3] @ axis)
    t = np.append(axis * p, q[3])
    n = float(np.linalg.norm(t))
    t = t / n if n > 1e-9 else IDENT
    return qmul(q, qinv(t)), float(np.degrees(2 * np.arctan2(p, q[3])))


def angle(q):
    return float(np.degrees(2 * np.arccos(np.clip(abs(q[3]), 0.0, 1.0))))


class Held(Limbed):
    """Its trunk and its legs (jointed.Limbed, no arms), then the platter, then the arms. `paws`: {side: {'arm': the chain's bones,
    'palm': the palm's way at rest, 'mid': the paw's middle at rest, 'grip': (the wrist from the platter's middle, the paw's way along,
    the palm's way), 'curl': (fingers, thumb) under the platter}}; `home`: the free wrists' and the platter's places in the carried pose."""

    def __init__(self, sk, paws, home, **more):
        super().__init__(sk, arms={}, **more)
        self.paws, self.home = paws, home
        self.missed = {}  # how far (degrees) each paw is left from the way it was asked to lie, by its limits
        self.len_arm = {}
        for s, spec in paws.items():
            _, up, fore, tw, hand = spec['arm']
            h = {n: sk.head[sk.index(n)] for n in (up, fore, tw, hand)}
            self.rest_dir[up] = unit(h[fore] - h[up])
            self.rest_dir[fore] = unit(h[hand] - h[fore])
            self.len_arm[s] = (float(np.linalg.norm(h[fore] - h[up])), float(np.linalg.norm(h[hand] - h[fore])))
            along = unit(sk.head[sk.index('f2' + s)] - h[hand])
            palm = unit(np.asarray(spec['palm'], float) - (np.asarray(spec['palm'], float) @ along) * along)
            spec['along0'], spec['palm0'] = along, palm
            spec['hinge'] = unit(np.cross(along, palm))  # (closing: the fingers turn about it toward the palm)
            spec['mid0'] = np.asarray(spec['mid'], float) - h[hand]
            at, way, face = spec['grip']
            spec['grip_at'], spec['grip_q'] = np.asarray(at, float), basis_turn(along, palm, way, face)
        self.chest0 = None

    def _neutral(self, s, f, shoulder, elbow, pole):
        """The way a thumb-up palm faces: along the elbow's hinge, inward."""
        h = np.cross(elbow - shoulder, f)
        if np.linalg.norm(h) < 0.05 * self.len_arm[s][0]:  # (an arm all but straight has no hinge of its own: its pole's)
            h = np.cross(pole, f)
        h = unit(h - (h @ f) * f)
        return h if s == 'L' else -h

    def turn_of(self, s, f, neutral, palm):
        """How far a palm facing `palm` is turned from thumb-up about the forearm `f`: palm up more, palm down less; degrees."""
        n = unit(palm - (palm @ f) * f)
        a = float(np.degrees(np.arctan2(np.cross(neutral, n) @ f, neutral @ n)))
        return -a if s == 'L' else a

    def solve(self, sk, ch):
        rot, pos, said = super().solve(sk, ch)
        for name in STRETCH:
            v = ch.v(name + '_at')
            if np.abs(v).max() > 1e-6:
                pos[name] = v
        wq, wp = sk.world(rot, pos)
        chest = sk.index('chest')
        if self.chest0 is None:
            self.chest0 = np.asarray(self.home['chest'], float)
        yaw = heading(wq[chest])

        def ride(p, w):
            p = np.asarray(p, float)
            return p + w * (wp[chest] + qrot(yaw, p - self.chest0) - p)

        w = float(ch.v('rideP', (1.0,))[0])
        plate = ride(ch.v('plate', self.home['plate']), w)
        q_plate = qmul(slerp(IDENT, yaw, w), euler(*ch.v('plate_rot')))
        i = sk.index('platter')
        rot['platter'] = qmul(qinv(wq[chest]), q_plate)
        pos['platter'] = qrot(qinv(wq[chest]), plate - wp[chest]) - sk.offset(i)
        for name in ('flame0', 'flame1', 'flame2'):
            rot[name] = qmul(qinv(q_plate), euler(*ch.v(name)))
        for s, spec in self.paws.items():
            self._arm(sk, ch, s, spec, rot, wq, wp, ride, yaw, plate, q_plate, said)
        return {k: v for k, v in rot.items() if np.abs(v - IDENT).max() > 1e-9}, pos, said

    def _arm(self, sk, ch, s, spec, rot, wq, wp, ride, yaw, plate, q_plate, said):
        scap, up, fore, tw, hand = spec['arm']
        a0, a1 = self.len_arm[s]
        shoulder = wp[sk.index(up)]
        axis = self.rest_dir[fore]
        g = float(np.clip(ch.v('grip' + s, (1.0,))[0], 0.0, 1.0))
        free = ride(ch.v('hand' + s, self.home['hand' + s]), float(ch.v('ride' + s, (1.0,))[0]))
        under = plate + qrot(q_plate, spec['grip_at'])
        q_under = qmul(q_plate, spec['grip_q'])
        target = free + g * (under - free)
        at = ch.v('aim' + s, (0.0, 0.0, 0.0, 0.0))
        pole = qrot(yaw, ch.v('elbow' + s, self.home['elbow' + s]))
        q_hand = None
        rounds = 4 if at[3] > 1e-6 else (3 if g > 0.5 else 1)
        below = 0.0
        for _ in range(rounds):
            to = target - qrot(q_plate, np.array([0.0, below, 0.0]))
            if at[3] > 1e-6 and q_hand is not None:
                to = target + min(1.0, float(at[3])) * (at[:3] - qrot(q_hand, spec['mid0']) - target)
            elbow, wrist = two_bone(shoulder, a0, a1, to, pole)
            f = unit(wrist - elbow)
            q_up = aim(wq[sk.index(scap)], self.rest_dir[up], elbow - shoulder)
            q_fore = aim(q_up, axis, f)
            neutral = self._neutral(s, f, shoulder, elbow, pole)
            q_hand, twist = self._turned(s, spec, ch, g, q_fore, f, neutral, q_under, axis)
            below = g * FINGERS_LONG * float(np.sin(np.radians(min(80.0, self.missed[s]))))  # (a paw that cannot lie flat to the dish bears it lower, on its fingers)
        far = float(np.linalg.norm(to - shoulder)) - a0 - a1
        if far > 0.004:
            said.append(f'hand{s} is {far:.3f} m out of reach')
        q_scap = wq[sk.index(scap)]
        q_f = qmul(q_fore, quat(axis, SHARES[0] * twist))
        q_t = qmul(q_fore, quat(axis, SHARES[1] * twist))
        rot[up] = qmul(qinv(q_scap), q_up)
        rot[fore] = qmul(qinv(q_up), q_f)
        rot[tw] = qmul(qinv(q_f), q_t)
        rot[hand] = qmul(qinv(q_t), q_hand)
        self._digits(s, spec, ch, g, rot)

    def _turned(self, s, spec, ch, g, q_fore, f, neutral, q_under, axis):
        """The paw's turn in the world and the forearm's twist under it (degrees), held to LIMITS."""
        bend, turn, side = ch.v('wrist' + s, self.home['wrist' + s])
        palm0 = qrot(q_fore, spec['palm0'])
        was = self.turn_of(s, f, neutral, palm0)
        sign = -1.0 if s == 'L' else 1.0
        # the wrist's own way: turned from thumb-up by `turn`, then bent toward the palm and toward the thumb
        q = qmul(q_fore, quat(axis, sign * (turn - was)))
        q = qmul(q, qmul(quat(spec['hinge'], bend), quat(spec['palm0'], -sign * side)))
        face = ch.v('face' + s, (0.0, 0.0, 0.0, 0.0))
        if face[3] > 1e-6 and np.linalg.norm(face[:3]) > 1e-6:
            n = unit(face[:3])
            way = f - (f @ n) * n
            way = way if np.linalg.norm(way) > 0.12 else way + 0.3 * (qrot(q, spec['along0']) - (qrot(q, spec['along0']) @ n) * n)
            q = slerp(q, basis_turn(spec['along0'], spec['palm0'], way, n), min(1.0, float(face[3])))
        q = slerp(q, q_under, g) if g > 1e-6 else q
        swing, twist = swing_twist(qmul(qinv(q_fore), q), axis)
        now = was + sign * twist
        now = MIDDLE + (now - MIDDLE + 180.0) % 360.0 - 180.0  # (a paw asked past the end of its turn is held at that end, not swung round to the other)
        twist = sign * (min(max(now, LIMITS['down']), LIMITS['up']) - was)
        a = angle(swing)
        if a > LIMITS['bend']:
            swing = slerp(IDENT, swing if swing[3] >= 0 else -swing, LIMITS['bend'] / a)
        out = qmul(q_fore, qmul(swing, quat(axis, twist)))
        self.missed[s] = angle(qmul(qinv(out), q))
        return out, twist

    def _digits(self, s, spec, ch, g, rot):
        curl, thumb = float(ch.v('curl' + s, (0.0,))[0]), float(ch.v('thumb' + s, (0.0,))[0])
        under = spec['curl']
        press = g * float(ch.v('press' + s, (0.0,))[0])
        curl = curl + g * (under[0] - curl) + min(press, 0.0)
        thumb = thumb + g * (under[1] - thumb) + 0.6 * press
        spread = float(ch.v('spread' + s, (0.0,))[0]) * (1.0 - g) + g * spec.get('spread', 0.0)
        for k, d in enumerate(FINGERS):
            own, tip = ch.v(d + s), ch.v(d + 'b' + s)
            fan = (1 - k) * spread * (1.0 if s == 'L' else -1.0) + own[1]
            rot[d + s] = qmul(quat(spec['palm0'], fan), quat(spec['hinge'], curl + own[0]))
            rot[d + 'b' + s] = quat(spec['hinge'], 0.75 * curl + tip[0])
        own = ch.v('th' + s)
        way = quat(spec['along0'], (-1.0 if s == 'L' else 1.0) * thumb)
        rot['th' + s] = qmul(way, quat(spec['hinge'], 0.35 * thumb + own[0]))
        rot['thb' + s] = quat(spec['hinge'], 0.4 * thumb + ch.v('thb' + s)[0])

    def measure(self, sk, rot, pos):
        """What each wrist does in a solved pose: {side: (the forearm's turn from thumb-up, the wrist's bend, the palm's way)}."""
        wq, wp = sk.world(rot, pos)
        out = {}
        for s, spec in self.paws.items():
            _, up, fore, _, hand = spec['arm']
            shoulder, elbow, wrist = (wp[sk.index(n)] for n in (up, fore, hand))
            f = unit(wrist - elbow)
            q_fore = aim(wq[sk.index(up)], self.rest_dir[fore], f)
            swing, twist = swing_twist(qmul(qinv(q_fore), wq[sk.index(hand)]), self.rest_dir[fore])
            was = self.turn_of(s, f, self._neutral(s, f, shoulder, elbow, self.home['elbow' + s]), qrot(q_fore, spec['palm0']))
            out[s] = (was + (-1.0 if s == 'L' else 1.0) * twist, angle(swing), qrot(wq[sk.index(hand)], spec['palm0']))
        return out
