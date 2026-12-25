"""
What strikes, held to the game's own hit sphere (Phase 21a: tritons.py, nodens.py). A blow is keyed near its place, then what trails swings in the
water (swim_trail.py), so the part that strikes comes a little late of where it was keyed. This layer, laid last of all, moves the whole floating
body the little that is left (its `hips`; or another channel) so that the anchor goes round the sphere's own path through the window; eased in
over the frames before and let go after. A body in water has nothing under its feet to hold it, so nothing slides. Metres and frames.
"""

from __future__ import annotations

from math import cos, radians, sin

import numpy as np

import motion
from rig import qrot
from swim_poses import smooth


def struck_at(mod, hit, f, past=0.0):
    """Where the game's hit sphere is on frame `f`, in the creature's own frame (drawn HOVER up): round its arc through the window, and on
    past either end of it by as much as `past` of the arc."""
    h0, h1 = hit['window']
    t = min(1.0 + past, max(-past, (f - h0) / (h1 - h0)))
    a = radians(hit['arc'][0] + (hit['arc'][1] - hit['arc'][0]) * t)
    return np.array([-sin(a) * hit['reach'], hit['height'] - getattr(mod, 'HOVER', 0.0), cos(a) * hit['reach']])


class Struck:
    def __init__(self, mod, sk, clip, hit, anchor, lead=8, follow=10, slack=0.3, channel='hips', past=0.12):
        """`slack`: how much of the sphere's radius the anchor may be off its middle before it is moved."""
        self.mod, self.sk, self.clip, self.hit, self.anchor = mod, sk, clip, hit, anchor
        self.lead, self.follow, self.slack, self.channel, self.past = lead, follow, slack, channel, past
        self.busy, self.kept = False, {}

    def __call__(self, f, ch):
        h0, h1 = self.hit['window']
        w = smooth((f - h0 + self.lead) / self.lead) * smooth((h1 + self.follow - f) / self.follow)
        if self.busy or w <= 0.0:
            return
        key = (f, tuple(np.round(ch.get('lag_tail', np.zeros(1))[-3:], 3)))  # (with what trails or without it: swim_trail.py asks for both)
        if key not in self.kept:
            self.busy = True
            try:
                self.kept[key] = self._miss(f)
            finally:
                self.busy = False
        ch.add(self.channel, w * self.kept[key])

    def _miss(self, f):
        mod, sk = self.mod, self.sk
        rot, pos, _ = mod.solve(sk, motion.channels(mod, self.clip, f))
        wq, wp = sk.world(rot, pos)
        bone, at = mod.ANCHORS[self.anchor]
        b = sk.index(bone)
        off = struck_at(mod, self.hit, f, self.past) - (wp[b] + qrot(wq[b], np.asarray(at, float) - sk.head[b]))
        far = float(np.linalg.norm(off))
        return off * max(0.0, 1.0 - self.slack * self.hit['radius'] / max(far, 1e-9))
