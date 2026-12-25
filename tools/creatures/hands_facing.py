"""
Hands that face the way they work (the author, 2026-12-20: "Always make sure the hands face the logical direction"; and of a wrist bent past what a wrist
can do: "did you see that her hands are weirdly flipped?"). A clip keys each hand's facing as well as its place, as two directions in the body's space:

    face<side> = (the way its palm faces, the way its fingers point)     six numbers; between two keys both directions turn with them

and `Hands.set` turns the hand that way as far as a wrist goes: its turn about the forearm is shared with the forearm (a forearm rolls, a wrist does not),
and neither the bend nor the turn passes what it may, however it was keyed. A rig calls it after its limbs are solved; a hand with no `face` is let be.
"""

from __future__ import annotations

import numpy as np

from rig import IDENT, qinv, qmul, qnorm, qrot, quat

BEND = (45.0, 80.0)  # degrees a hand may be bent off its forearm freely, and at the very most
TWIST = (60.0, 95.0)  # and turned about it
ROLL = 0.62  # the share of that turn the forearm takes


def facing(palm, fingers):
    """A `face` key: the way the palm faces and the way the fingers point."""
    return np.array([*palm, *fingers], float)


def mirrored(face):
    """The other side's."""
    return np.asarray(face, float) * [-1.0, 1.0, 1.0, -1.0, 1.0, 1.0]


def _basis(along, palm):
    along = np.asarray(along, float) / np.linalg.norm(along)
    palm = np.asarray(palm, float) - along * float(np.dot(palm, along))
    palm = palm / max(float(np.linalg.norm(palm)), 1e-9)
    return np.stack([along, palm, np.cross(along, palm)], 1)


def _turn_of(m):
    """A turn's matrix as a quaternion (x, y, z, w)."""
    w = np.sqrt(max(0.0, 1.0 + m[0, 0] + m[1, 1] + m[2, 2])) / 2
    x = np.sqrt(max(0.0, 1.0 + m[0, 0] - m[1, 1] - m[2, 2])) / 2
    y = np.sqrt(max(0.0, 1.0 - m[0, 0] + m[1, 1] - m[2, 2])) / 2
    z = np.sqrt(max(0.0, 1.0 - m[0, 0] - m[1, 1] + m[2, 2])) / 2
    return qnorm(np.array([np.copysign(x, m[2, 1] - m[1, 2]), np.copysign(y, m[0, 2] - m[2, 0]), np.copysign(z, m[1, 0] - m[0, 1]), w]))


def soft(x, free, most):
    """`x` as it is up to `free`, and never past `most` however far it is asked."""
    return x if x <= free else free + (most - free) * (1.0 - np.exp(-(x - free) / (most - free)))


class Hands:
    """Both hands of a body whose rest pose has each `wrist`, `knuckle` and the way its `palm` faces: the left side's. The right is its mirror, or, on a body
    whose two sides are not alike, its own three (`right`)."""

    def __init__(self, sk, wrist, knuckle, palm, right=None):
        self.sk = sk
        flip = np.array([-1.0, 1.0, 1.0])
        sides = {'L': (wrist, knuckle, palm), 'R': right or tuple(np.asarray(v, float) * flip for v in (wrist, knuckle, palm))}
        self.rest = {s: _basis(np.asarray(k, float) - np.asarray(w, float), p) for s, (w, k, p) in sides.items()}

    def set(self, s, face, rot):
        """The `s` hand's and forearm's turns in `rot` (each bone's own, solved) set so that the hand has the facing `face`."""
        sk = self.sk
        fore, hand = 'fore' + s, 'hand' + s
        q = IDENT
        for name in self._above(fore):
            q = qmul(q, rot.get(name, IDENT))
        face = np.asarray(face, float)
        want = _turn_of(_basis(face[3:], face[:3]) @ self.rest[s].T)
        local = qmul(qinv(q), want)
        i, j = sk.index(fore), sk.index(hand)
        axis = sk.head[j] - sk.head[i]
        axis = axis / np.linalg.norm(axis)
        local = local if local[3] >= 0.0 else -local
        twist = quat(axis, np.degrees(2.0 * np.arctan2(float(local[:3] @ axis), float(local[3]))))
        swing = qmul(local, qinv(twist))
        about = (np.degrees(2.0 * np.arctan2(float(local[:3] @ axis), float(local[3]))) + 180.0) % 360.0 - 180.0
        about = np.sign(about) * soft(abs(about), *TWIST)
        swing = swing if swing[3] >= 0.0 else -swing
        size = float(np.linalg.norm(swing[:3]))
        if size > 1e-6:
            bend = float(np.degrees(2.0 * np.arctan2(size, float(swing[3]))))
            swing = quat(swing[:3] / size, soft(bend, *BEND))
        roll = quat(axis, about * ROLL)
        rot[fore] = qmul(rot.get(fore, IDENT), roll)
        rot[hand] = qmul(qinv(roll), qmul(swing, quat(axis, about)))

    def _above(self, name):
        """The bones from the root down to `name`."""
        out, i = [], self.sk.index(name)
        while i >= 0:
            out.append(self.sk.names[i])
            i = self.sk.parent[i]
        return out[::-1]


def asked(sk, rot, s):
    """How far a solved hand is bent off its forearm and turned about it, with the forearm's own roll left out: what a check prints."""
    q = rot['hand' + s]
    i, j = sk.index('fore' + s), sk.index('hand' + s)
    axis = sk.head[j] - sk.head[i]
    axis = axis / np.linalg.norm(axis)
    along = sk.tail['hand' + s] - sk.head[j]
    along = along / np.linalg.norm(along)
    return float(np.degrees(np.arccos(np.clip(qrot(q, along) @ axis, -1.0, 1.0))))
