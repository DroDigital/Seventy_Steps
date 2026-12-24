"""
How the archivist is posed (docs/creature_models/yithian_archivist.md): as the race is (yithian_limbs.py: members with no elbow and no length of their
own), and besides that what he carries:

    machine                     how far the mirror-machine is up out of the front satchel, nought to one
    satchel<k>, flap<k>         each satchel's swing and its flap's, in degrees
    mirror, case, pen           their own turns
    wheel<S>                    a wheel's turn about its own axle, the axle's direction times the degrees: it may go round many times
"""

from __future__ import annotations

import numpy as np

import archivist_rig as rig
from rig import IDENT, qrot, quat
from yithian_limbs import Poser as Race, one

UP = 0.42  # metres the machine comes up


def _about(turn):
    deg = float(np.linalg.norm(turn))
    return quat(np.asarray(turn, float) / deg, deg) if deg > 1e-6 else IDENT


class Poser(Race):
    def _own(self, name, q, by=None):
        if name == 'mirror' and by is None:
            by = rig.AXES[0][:, 1] * UP * self.risen
        if name in self.spun:
            q = self.spun[name]
        super()._own(name, q, by)

    def solve(self, ch):
        self.risen = one(ch, 'machine')
        self.spun = {name: _about(ch[name]) for name in ('wheelL', 'wheelR') if name in ch}
        return super().solve(ch)

    def seen(self, bone, p):
        """Where a place told at rest is in the pose last solved, and which way its bone is turned (before `root`)."""
        i = self.at[bone]
        q, at = self.world.get(i, (IDENT, self.rest[i]))
        return at + qrot(q, p - self.rest[i]), q
