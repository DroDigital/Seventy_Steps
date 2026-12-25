"""
The long fall of the mask before the High Priest's second body (docs/creature_models/high_priest.md; Phase 16c, 2026-12-22): it hangs from
the crown by its own weight, whatever way the head leans, and where the breast stands out into it, as when it rears, it lies down over
that, and is not driven through it. The breast is read as it is on the frame: a strip of the hide's own points down its middle
(`_breast`), carried by the bones, their sizes and the morphs as the game carries them; each of the fall's four lengths is turned out
till the cloth of it, as thick as it is there (`_behind`), clears the points it hangs over. Where the head comes down so low that it would
hang through the floor, it is laid out along that.
"""

from __future__ import annotations

import numpy as np

import high_priest_cloth as cloth
import high_priest_eldritch_body as hill
import high_priest_eldritch_join as join
import high_priest_mask as mask
from region_skin import smooth
from rig import euler, qmat, qmul, qrot, slerp

HANG = 0.88  # how nearly it hangs straight down, whatever the head does
CLEAR = 0.03  # metres the back of it is kept off the hide
FLOOR = 0.012  # metres the back of it is kept off the floor
BROW = 0.11  # metres off the floor the mask is kept, where the fall comes out from under its band
ROW, ACROSS = 0.03, (-0.17, -0.11, -0.05, 0.01, 0.06, 0.12, 0.17)  # the strip: a point each so far up, in columns so far to either side
FALL = ('maskF1', 'maskF2', 'maskF3', 'maskF4')
WAYS = {n: np.subtract(b, a) for n, _, a, b in mask.bones()}  # each length as it hangs at rest
PLACES = np.linspace(0.0, 1.0, 7)  # down each length: where its thickness is read
_KEPT = {}


def one(ch, name, default=0.0):
    """A channel of a single number."""
    return float(np.ravel(ch.v(name, default))[0])


def _behind():
    """How far the cloth of each length of the fall stands in behind its middle line, at each of PLACES down it."""
    if 'behind' not in _KEPT:
        p = cloth.piece('mask')[0]
        p = p[(p[:, 2] > 0.36) & (p[:, 1] < 2.0)]
        out = {}
        for name, _, a, b in mask.bones():
            if name in FALL:
                long = float(np.linalg.norm(np.subtract(b, a)))
                down = np.subtract(b, a) / long
                ahead = np.array([0.0, 0.0, 1.0]) - down * down[2]
                at, off = (p - a) @ down / long, (p - a) @ ahead / np.linalg.norm(ahead)
                near = [off[np.abs(at - t) < 0.09] for t in PLACES]
                out[name] = np.array([max(0.0, -float(np.percentile(o, 1))) if len(o) else 0.0 for o in near])
        _KEPT['behind'] = out
    return _KEPT['behind']


class Carried:
    """Points of the skin where the bones, their sizes and its morphs carry them on a frame, as the game carries them."""

    def __init__(self, sk, p, n, bones, share, morphs):
        self.sk, self.p, self.n, self.bones, self.share = sk, p, n, bones.astype(int), share
        names = np.array(sk.names)[self.bones]
        self.morphs = {'morph_' + k: fn(p, n, names, share) for k, fn in morphs.items() if k in ('swell', 'draw', 'wave1', 'wave2', 'wave3')}

    def at(self, pose, ch, out=0.0):
        """Where they stand; `out`: metres off the skin."""
        p = self.p + out * self.n
        for name, offset in self.morphs.items():
            p = p + one(ch, name) * offset
        at = np.zeros_like(p)
        for i in np.unique(self.bones):
            w = np.where(self.bones == i, self.share, 0.0).sum(1)
            on = w > 1e-4
            if not on.any():
                continue
            size = np.broadcast_to(ch.v('scale_' + self.sk.names[i], (1.0,)), (3,))
            local = (p[on] - self.sk.head[i]) * size
            at[on] += w[on, None] * (pose.wp[i] + local @ qmat(pose.wq[i]).T)
        return at

    def faced(self, pose, ch):
        """Where they stand, and the ways out of the skin there."""
        p = self.at(pose, ch)
        n = self.at(pose, ch, 0.01) - p
        return p, n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)


def _breast(sk, morphs):
    """The strip of the hide the fall hangs over."""
    P, T = hill.skin()[:2]
    n = np.zeros_like(P)
    face = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    for k in range(3):
        np.add.at(n, T[:, k], face)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    pick = []
    for y in np.arange(0.55, 1.92, ROW):
        for x in ACROSS:
            near = np.flatnonzero((np.abs(P[:, 1] - y) < ROW) & (np.abs(P[:, 0] - x) < 0.03) & (P[:, 2] > 0.0))
            if len(near):
                pick.append(near[P[near, 2].argmax()])
    return Carried(sk, P[pick], n[pick], *join.top(join._hide_weights(list(sk.names), P[pick])), morphs)


def kept_up(pose):
    """The mask borne up where the head under it goes down to the floor: its brow never under BROW."""
    sk = pose.sk
    d = BROW - float((pose.at('mask') + qrot(pose.turn('mask'), sk.offset(sk.index('maskF1'))))[1])
    lift = 0.0 if d < -0.05 else d if d > 0.05 else (d + 0.05) ** 2 / 0.2
    if lift > 1e-6:
        pose.lay('mask', pose.turn('mask'), pose.at('mask') + [0.0, lift, 0.0])


def hung(pose, ch, morphs):
    """The fall laid for one frame: `hang` says how nearly straight down, `maskF1`..`maskF4` swing its lengths, `clear` (1) keeps it off the
    breast."""
    sk = pose.sk
    crown = pose.turn('mask')
    ahead = qrot(crown, np.array([0.0, 0.0, 1.0]))
    yaw = float(np.arctan2(ahead[0], ahead[2]))
    level = euler(0.0, float(np.degrees(yaw)), 0.0)
    ahead, side = np.array([np.sin(yaw), 0.0, np.cos(yaw)]), np.array([np.cos(yaw), 0.0, -np.sin(yaw)])
    clear = one(ch, 'clear', 1.0)
    breast = None
    if clear > 1e-3:
        if 'breast' not in _KEPT:
            _KEPT['breast'] = _breast(sk, morphs)
        breast = _KEPT['breast'].at(pose, ch)
    wish = qmul(slerp(crown, level, one(ch, 'hang', HANG)), euler(*ch.v('maskF1')))
    for k, name in enumerate(FALL):
        i = sk.index(name)
        if k:
            wish = qmul(wish, euler(*ch.v(name)))
        head = pose.wp[sk.parent[i]] + qrot(pose.wq[sk.parent[i]], sk.offset(i) + pose.pos.get(name, 0.0))
        size = float(np.max(ch.v('scale_' + name, (1.0,))))  # (all that follows is in lengths of its own: `priest_slip` begins with it small)
        way = qrot(wish, WAYS[name])
        out_, down_ = float(way @ ahead), -float(way[1])
        now, long = float(np.arctan2(out_, down_)), float(np.linalg.norm(way))
        more = 0.0
        if breast is not None:
            to = (breast - head) / size
            out, down = to @ ahead, -to[:, 1]
            far = np.hypot(out, down)
            out = out + CLEAR + np.interp(far / long, PLACES, _behind()[name])
            hangs_over = smooth(long + 0.16, long + 0.05, far) * smooth(0.0, 0.04, down) * smooth(0.25, 0.19, np.abs(to @ side))
            more = float(np.max((np.arctan2(out, down) - now) * hangs_over, initial=0.0)) * clear
        low = float(np.arccos(np.clip((head[1] / size - FLOOR - _behind()[name][-1]) / max(np.hypot(out_, down_), 1e-6), -1.0, 1.0)))
        if abs(now + more) < low:
            more = low - now
        turn = wish
        if more > 1e-5:
            half = 0.5 * -more
            turn = qmul(np.append(side * np.sin(half), np.cos(half)), wish)
        pose.lay(name, turn, head)
