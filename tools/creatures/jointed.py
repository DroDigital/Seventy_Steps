"""
The solver for limbed bodies (docs/CREATURE_MODELS.md, "jointed"): turns one frame's channels into each bone's rotation. A rig
of this family says its trunk, its arms and its legs; the ghoul, the dead, men and hounds key the same channels, each its own
clips. Everything is in the model's space (its left +x, ahead +z, metres), angles in degrees (pitch about x: nose down; yaw
about y: to its left; roll about z).

Channels a clip may key (a side is L or R):
  hips (x, y, z)            the hips' offset from rest          hips_rot, <trunk bone> (pitch, yaw, roll)
  hand<side> (x, y, z)      where the wrist is                   hand<side>_rot  the hand's own turn from its rest, in the model
  elbow<side> (x, y, z)     which way the elbow points           clav<side> (pitch, yaw, roll)
  curl<side> (deg,)         the digits closed                    spread<side> (deg,) the digits apart
  foot<side> (x, y, z)      where the last joint above the foot is (the fetlock, or the ankle)
  foot<side>_rot            the foot's own turn                  knee<side> (x, y, z) which way the knee points
  meta<side> (deg,)         a digitigrade leg: how far the cannon bone leans back from upright
Any other bone is keyed by its name with (pitch, yaw, roll).
"""

from __future__ import annotations

import numpy as np

from rig import IDENT, between, euler, qinv, qmul, qrot, quat, two_bone


def aim(parent_q, rest_dir, new_dir):
    """A bone's world rotation: its parent's, turned the least that points it along new_dir."""
    return qmul(between(qrot(parent_q, rest_dir), new_dir), parent_q)


class Limbed:
    def __init__(self, sk, trunk, arms, legs, digits=None, free=(), hand_turn=None, digit_axes=None):
        """trunk: bones keyed by name, root to tip. arms: {side: (clav, upper, lower, hand)}. legs: {side: (thigh, shin, [meta,] foot)}.
        digits: {side: [bone, ...]} on the hand. free: other bones keyed by name (ears, a jaw). hand_turn: {side: quaternion} laid under a
        hand's keyed turn, for a body fitted anew whose hand lies otherwise at rest than the one its clips were keyed for (the ghoul's).
        digit_axes: {side: (hinge, fan)}, the axes the digits close and spread about at rest, where the rest's own would mislead (a
        hanging hand's)."""
        self.sk, self.trunk, self.arms, self.legs, self.digits, self.free = sk, trunk, arms, legs, digits or {}, free
        self.hand_turn, self.digit_axes = hand_turn or {}, digit_axes or {}
        self.rest_dir = {}
        for i, name in enumerate(sk.names):
            kids = sk.children(i)
            tip = sk.tail.get(name, sk.head[kids[0]] if kids else sk.head[i] + [0, 0, 0.1])
            d = tip - sk.head[i]
            self.rest_dir[name] = d / (np.linalg.norm(d) or 1.0)
        self.length = {}
        for side, (_, upper, lower, hand) in arms.items():
            self.length[upper] = float(np.linalg.norm(sk.head[sk.index(lower)] - sk.head[sk.index(upper)]))
            self.length[lower] = float(np.linalg.norm(sk.head[sk.index(hand)] - sk.head[sk.index(lower)]))
        for side, chain in legs.items():
            for a, b in zip(chain, chain[1:]):
                self.length[a] = float(np.linalg.norm(sk.head[sk.index(b)] - sk.head[sk.index(a)]))

    def rest(self):
        """The channels of the rest pose: what a clip that keys nothing holds."""
        sk, out = self.sk, {}
        for side, (_, _, _, hand) in self.arms.items():
            out['hand' + side] = sk.head[sk.index(hand)].copy()
        for side, chain in self.legs.items():
            out['foot' + side] = sk.head[sk.index(chain[-1])].copy()
            if len(chain) == 4:
                d = sk.head[sk.index(chain[2])] - sk.head[sk.index(chain[3])]
                out['meta' + side] = np.array([np.degrees(np.arctan2(-d[2], d[1]))])
        return out

    def solve(self, sk, ch):
        rot, pos, said = {}, {}, []
        wq, wp = {}, {}

        def place(name, q_local):
            i = sk.index(name)
            p = sk.parent[i]
            rot[name] = q_local
            if p < 0:
                wq[name], wp[name] = q_local, sk.offset(i) + pos.get(name, 0.0)
            else:
                pn = sk.names[p]
                wq[name] = qmul(wq[pn], q_local)
                wp[name] = wp[pn] + qrot(wq[pn], sk.offset(i) + pos.get(name, 0.0))

        def world(name, q_world):
            p = sk.names[sk.parent[sk.index(name)]]
            place(name, qmul(qinv(wq[p]), q_world))

        place(sk.names[0], euler(*ch.v('root_rot')))
        first = self.trunk[0]
        pos[first] = ch.v('hips')
        place(first, euler(*ch.v('hips_rot')))
        for name in self.trunk[1:]:
            place(name, euler(*ch.v(name)))
        for name in self.free:
            if sk.names[sk.parent[sk.index(name)]] in wq:
                place(name, euler(*ch.v(name)))

        for side, (clav, upper, lower, hand) in self.arms.items():
            place(clav, euler(*ch.v('clav' + side)))
            i_up = sk.index(upper)
            shoulder = wp[clav] + qrot(wq[clav], sk.offset(i_up))
            target = ch.v('hand' + side, sk.head[sk.index(hand)])
            sign = 1.0 if side.endswith('L') else -1.0  # (a side may name its limb too: the Mi-Go's HL, NR)
            pole = ch.v('elbow' + side, (0.6 * sign, 0.1, -0.8))
            reach = float(np.linalg.norm(target - shoulder))
            if reach > self.length[upper] + self.length[lower] + 0.004:
                said.append(f'hand{side} is {reach - self.length[upper] - self.length[lower]:.3f} m out of reach')
            elbow, wrist = two_bone(shoulder, self.length[upper], self.length[lower], target, pole)
            world(upper, aim(wq[clav], self.rest_dir[upper], elbow - shoulder))
            world(lower, aim(wq[upper], self.rest_dir[lower], wrist - elbow))
            world(hand, qmul(euler(*ch.v(f'hand{side}_rot')), self.hand_turn[side]) if side in self.hand_turn else euler(*ch.v(f'hand{side}_rot')))
            curl, spread = float(ch.v('curl' + side, (0.0,))[0]), float(ch.v('spread' + side, (0.0,))[0])
            for k, digit in enumerate(self.digits.get(side, [])):
                d = self.rest_dir[digit]
                flat = np.array([d[0], 0.0, d[2]])
                hinge = np.cross([0.0, 1.0, 0.0], flat / (np.linalg.norm(flat) or 1.0))
                about = (0, 1, 0)
                if side in self.digit_axes:
                    hinge, about = (np.asarray(a, float) for a in self.digit_axes[side])
                own = ch.v(digit, (0.0, 0.0, 0.0))
                fan = (k - (len(self.digits[side]) - 1) / 2) * spread * sign
                place(digit, qmul(quat(about, fan + own[1]), quat(hinge, curl + own[0])))

        for side, chain in self.legs.items():
            thigh, shin = chain[0], chain[1]
            foot = chain[-1]
            hip = wp[first] + qrot(wq[first], sk.offset(sk.index(thigh)))
            target = ch.v('foot' + side, sk.head[sk.index(foot)])
            sign = 1.0 if side.endswith('L') else -1.0  # (a side may name its limb too: the Mi-Go's HL, NR)
            if len(chain) == 4:
                meta = chain[2]
                lean = np.radians(float(ch.v('meta' + side, (40.0,))[0]))
                ankle = target + self.length[meta] * np.array([0.0, np.cos(lean), -np.sin(lean)])
            else:
                ankle = target
            pole = ch.v('knee' + side, (0.35 * sign, 0.1, 1.0))
            reach = float(np.linalg.norm(ankle - hip))
            if reach > self.length[thigh] + self.length[shin] + 0.004:
                said.append(f'foot{side} is {reach - self.length[thigh] - self.length[shin]:.3f} m out of reach')
            knee, ankle = two_bone(hip, self.length[thigh], self.length[shin], ankle, pole)
            world(thigh, aim(wq[first], self.rest_dir[thigh], knee - hip))
            world(shin, aim(wq[thigh], self.rest_dir[shin], ankle - knee))
            if len(chain) == 4:
                world(chain[2], aim(wq[shin], self.rest_dir[chain[2]], target - ankle))
            world(foot, euler(*ch.v(f'foot{side}_rot')))

        for name in sk.names:  # whatever a clip keys by a bone's own name beside these (a rag held, an ear laid back)
            if name not in wq:
                place(name, euler(*ch.v(name)))
        return {k: v for k, v in rot.items() if np.abs(v - IDENT).max() > 1e-9}, pos, said
