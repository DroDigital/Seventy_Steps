"""
The wamp's pose from its clips' channels (wamp_clips.py): the trunk turned about its middle, and eight legs each reached from its hip to
its ankle by two bones, the knee standing up and out, the web laid flat on the ground or carried in the air by its shin.

Channels (metres, or degrees; a leg's end in its name, `s`: L, L1, L2, L3, R, ...):
    hips, hips_rot              the trunk moved, and turned (pitch, yaw, roll) about its middle
    spine, chest, head, snout, jaw, throat      each joint's own turn (the jaw shut at wamp.SHUT, open above it)
    foot<s>                     the ankle's place
    foot<s>_rot                 the web's turn: (tip: its toes down, yaw, roll about the way it points)
    loose<s>                    0 the web held level with the ground, 1 carried by its shin as at rest
    knee<s>                     added to the way the knee stands off its leg's line
    cup<s>, fan<s>              the web's rays curled down, and spread apart
    rip<s>                      each ray's own curl (three)
    scale_throat ...            a bone's own swell (scales.py)

A web is never let into the ground: where any of it would go under, its ankle is lifted until it stands on it, so a web that tips peels
off the ground heel first. A knee bends about its own hinge, so a shin never twists on its thigh, and lies on the ground at the lowest. An
ankle bends no further than BEND: past it the web goes along with its shin.
"""

from __future__ import annotations

from math import atan2, degrees

import numpy as np

from rig import IDENT, between, euler, qinv, qmul, qrot, quat, slerp, two_bone

import wamp_legs as legs

UP = np.array([0.0, 1.0, 0.0])
MIDDLE = np.array([0.0, 0.31, -0.02])  # what the trunk turns about
TRUNK = ('spine', 'chest', 'head', 'snout', 'jaw', 'throat')
RAYS = 'abc'
SPREAD = (-1.0, 0.0, 1.0)  # how each ray goes as the web fans out
CURL = (1.1, 0.9, 1.0)  # and how far as it cups
KNEE = 0.040  # the least height of a knee over the ground: its half thickness
BEND = 66.0  # the most a web bends off square to its shin, degrees
CARRY = 0.75  # how far a leg's knee goes round with the trunk it hangs from
SHORT = 0.004  # a planted ankle further than this from where it was set is said


def _unit(v):
    return v / max(float(np.linalg.norm(v)), 1e-9)


def _square(v, axis):
    """`v` square to `axis`, one long."""
    return _unit(v - axis * float(v @ axis))


def laid(d0, n0, d1, n1):
    """The turn that carries the way d0 onto d1, and n0 (square to it) onto n1 (square to d1)."""
    q = between(d0, d1)
    m = qrot(q, n0)
    return qmul(quat(d1, degrees(atan2(float(np.cross(m, n1) @ d1), float(m @ n1)))), q)


class Poser:
    def __init__(self, sk):
        self.sk = sk
        self.at = {n: sk.index(n) for n in ('hips', *TRUNK)}
        self.leg = {s: self._leg(s) for s in legs.SIDES}

    def _leg(self, s):
        sk = self.sk
        i, j, k = (sk.index(b + s) for b in ('thigh', 'shin', 'foot'))
        hip, knee, ankle = sk.head[i], sk.head[j], sk.head[k]
        axis = _unit(ankle - hip)
        side = _square(knee - hip, axis)
        up, down = _unit(knee - hip), _unit(ankle - knee)
        n = np.cross(axis, side)
        way = legs.way(s)
        rays = []
        for r, off in zip(RAYS, legs.RAYS):
            b = sk.index('ray' + r + s)
            rays.append((sk.head[b] - ankle, sk.tail['ray' + r + s] - sk.head[b], np.cross(UP, legs.way(s, off))))
        return {
            'parent': sk.parent[i], 'hip': hip - sk.head[sk.parent[i]], 'l1': float(np.linalg.norm(knee - hip)),
            'l2': float(np.linalg.norm(ankle - knee)), 'side': side, 'up': up, 'down': down, 'nu': _square(n, up), 'nd': _square(n, down),
            'way': way, 'tip': np.cross(UP, way), 'sign': legs.sign(s), 'rays': rays, 'ankle': ankle, 'skin': self._skin(s),
        }

    def _skin(self, s):
        """The outermost points of a web's skin, each off the joint of the bone that carries it: the foot's own, then each ray's."""
        from scipy.spatial import ConvexHull
        sk = self.sk
        w = sk.dense()
        P, own = sk.body.P, w.argmax(1)
        out = []
        for name in ('foot' + s, *('ray' + r + s for r in RAYS)):
            b = sk.index(name)
            pts = P[own == b]
            if name.startswith('foot'):
                pts = pts[pts[:, 1] < 0.05]  # (its sole; what stands over it is the ankle)
            hull = pts[ConvexHull(pts).vertices]
            keep = [int(hull[:, 1].argmin())]  # (some forty of them, spread as far apart as they go)
            far = np.linalg.norm(hull - hull[keep[0]], axis=1)
            while len(keep) < min(40, len(hull)):
                keep.append(int(far.argmax()))
                far = np.minimum(far, np.linalg.norm(hull - hull[keep[-1]], axis=1))
            out.append(hull[keep] - sk.head[b])
        return out

    def _reach(self, g, hip, target, pole):
        """The leg bent to reach: its thigh's and its shin's turns in the world, and where its ankle comes."""
        mid, end = two_bone(hip, g['l1'], g['l2'], target, pole)
        axis = _unit(end - hip)
        if mid[1] < KNEE:
            pole = self._propped(hip, axis, mid, _square(pole, axis))
            mid, end = two_bone(hip, g['l1'], g['l2'], target, pole)
        n = np.cross(axis, _square(pole, axis))
        d1, d2 = _unit(mid - hip), _unit(end - mid)
        return laid(g['up'], g['nu'], d1, _square(n, d1)), laid(g['down'], g['nd'], d2, _square(n, d2)), end

    @staticmethod
    def _propped(hip, axis, mid, side):
        """The way a knee stands off its leg's line turned up about it, just so far that the knee lies on the ground."""
        on = hip + axis * float((mid - hip) @ axis)
        off = float(np.linalg.norm(mid - on))
        up = UP - axis * axis[1]
        steep = float(np.linalg.norm(up))
        if off < 1e-4 or steep < 1e-3:
            return side
        up = up / steep
        rise = float(np.clip((KNEE - on[1]) / (off * steep), -1.0, 1.0))
        level = side - up * float(side @ up)
        return up * rise + _unit(level) * np.sqrt(max(0.0, 1.0 - rise * rise))

    def _web(self, g, ch, s, shin):
        """The web's turn in the world, and its rays' own."""
        tip, yaw, roll = ch.v('foot' + s + '_rot')
        own = qmul(quat(g['tip'], tip), quat(g['way'], roll))
        level = qmul(quat(UP, yaw), own)
        loose = float(np.clip(ch.v('loose' + s, (0.0,)).ravel()[0], 0.0, 1.0))
        q = level if loose <= 0.0 else slerp(level, qmul(shin, own), loose)
        q = qmul(shin, within(qmul(qinv(shin), q)))
        cup, fan = float(ch.v('cup' + s, (0.0,)).ravel()[0]), float(ch.v('fan' + s, (0.0,)).ravel()[0])
        rip = ch.v('rip' + s)
        rays = [qmul(quat(UP, g['sign'] * fan * SPREAD[k]), quat(g['rays'][k][2], cup * CURL[k] + rip[k])) for k in range(3)]
        return q / np.linalg.norm(q), rays, loose

    @staticmethod
    def _low(g, q, rays):
        """How far under its ankle the lowest of the web's skin comes."""
        sole, *toes = g['skin']
        low = qrot(q, sole)[:, 1].min()
        for (root, _, _), r, skin in zip(g['rays'], rays, toes):
            low = min(low, qrot(q, root)[1] + qrot(qmul(q, r), skin)[:, 1].min())
        return float(low)

    def solve(self, ch):
        """(each bone's turn, each moved bone's place, what the legs could not reach)."""
        sk = self.sk
        rot, pos, said = {}, {}, []
        q = euler(*ch.v('hips_rot'))
        rest = sk.head[self.at['hips']]
        rot['hips'] = q
        pos['hips'] = MIDDLE + ch.v('hips') + qrot(q, rest - MIDDLE) - rest
        for name in TRUNK:
            v = ch.v(name)
            if np.abs(v).max() > 1e-9:
                rot[name] = euler(*v)
        wq, wp = sk.world(rot, pos)
        for s, g in self.leg.items():
            up = g['parent']
            hip = wp[up] + qrot(wq[up], g['hip'])
            pole = qrot(slerp(IDENT, wq[up], CARRY), g['side']) + ch.v('knee' + s)
            target = np.array(ch.v('foot' + s, g['ankle']), float)
            want = target.copy()
            for _ in range(7):  # (a web that would go under the ground stands on its toes: its ankle lifted till they do)
                thigh, shin, end = self._reach(g, hip, want, pole)
                foot, rays, loose = self._web(g, ch, s, shin)
                under = -(end[1] + self._low(g, foot, rays))
                if under < 1.5e-3:
                    break
                want = want + [0.0, under, 0.0]
            short = float(np.linalg.norm(end - want))
            if short > SHORT and loose < 0.3:
                said.append(f'foot{s} is {short:.4f} m out of reach')
            rot['thigh' + s] = qmul(qinv(wq[up]), thigh)
            rot['shin' + s] = qmul(qinv(thigh), shin)
            rot['foot' + s] = qmul(qinv(shin), foot)
            for r, turn in zip(RAYS, rays):
                rot['ray' + r + s] = turn
        return rot, pos, said


def within(q):
    """A web's turn against its shin held to what its ankle can bend."""
    up = qrot(q, UP)
    bend = degrees(np.arccos(np.clip(up @ UP, -1.0, 1.0)))
    if bend <= BEND:
        return q
    return qmul(quat(_unit(np.cross(up, UP)), bend - BEND), q)


def strain(q):
    """What a web's turn against its shin asks of the ankle: (its bend off square to the shin, its twist about it), degrees."""
    up = qrot(q, UP)
    bend = degrees(np.arccos(np.clip(up @ UP, -1.0, 1.0)))
    twist = degrees(2.0 * atan2(q[1], q[3]))
    return bend, (twist + 180.0) % 360.0 - 180.0
