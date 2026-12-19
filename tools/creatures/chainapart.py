"""
Chains kept from passing through each other (2026-12-11; docs/CREATURE_MODELS.md, "Chains kept apart"): opt-in, a creature's module
saying `CHAIN_APART = True` (its `CHAINS` of two bones or more) or naming its runs, `CHAIN_APART = [['tail1', 'tail2', ...], ...]`. After
its solver has posed a frame (keykit.solve_clip), each chain's bones are capsules (capfit.py: its module's `CHAIN_RADIUS`, the clay's,
or a share of its length) pushed out of each other and out of the body's capsules (the parts' capsules, capfit.capsules), as the
self-hit pass would measure them (bones more than selfhit.REACH joints apart): a few passes, each bone in turn from the root of its chain
to its end, turned about its own joint so that its tip carries it clear. Two chains share a push; the body does not move.

What holds: only a chain's bones turn, and only about their joints, so every bone keeps its length (and its offset, the length a module
draws a bone out to, as the Gorgon's ropes); a pass turns a bone no more than STEP; the push depends on the frame's pose alone (the same
pose is pushed the same way: a loop closes, a clip that begins in the carried pose still does), and `settle` then holds every chain
bone to TURN between two frames, inside seams.py's 75 degrees. Nothing is random. A module that does not opt in is posed as before.
"""

from __future__ import annotations

import numpy as np

import capfit
import capgeo
from rig import IDENT, qinv, qmul
from selfhit import REACH, _apart

PASSES = 8  # how many times each chain is pushed in a frame
STEP = np.radians(12.0)  # the most a bone is turned in one pass
GAP = 0.005  # metres of clearance sought beyond touching (the capsules are coarser than the skin)
NEAR = 0.3  # a push at a share along the bone nearer its joint than this is carried as if it were this far out
TURN = np.radians(59.5)  # the most a chain bone turns between two frames (seams.py allows 75; the player 60, and the file's rounding eats
# a little: 2026-12-19, Wilbur's feeler03 at 60.002)


def runs_of(mod):
    """The runs a module pushes apart: its CHAIN_APART's own, or with True its CHAINS of two bones or more; [] if it does not opt in."""
    apart = getattr(mod, 'CHAIN_APART', None)
    if not apart:
        return []
    if apart is True:
        return [list(c['bones']) for c in getattr(mod, 'CHAINS', []) if len(c['bones']) >= 2]
    return [list(r) for r in apart]


def of(mod, sk):
    """The pusher for a creature, or None if it has not opted in (keykit.solve_clip asks for it once a clip)."""
    runs = runs_of(mod)
    return Apart(mod, sk, runs, capfit.capsules(mod, sk, mod.clay())) if runs else None


class Apart:
    def __init__(self, mod, sk, runs, caps):
        self.sk = sk
        self.chain = [sk.index(b) for r in runs for b in r]
        assert len(set(self.chain)) == len(self.chain), 'a bone in two runs of CHAIN_APART'
        mine = set(self.chain)
        self.next = {}  # a chain bone's line runs to the next bone of its run when that is its child
        for r in runs:
            for a, b in zip(r, r[1:]):
                if sk.parent[sk.index(b)] == sk.index(a):
                    self.next[sk.index(a)] = sk.index(b)
        self.tip, radius = {}, []
        for i in self.chain:
            name = sk.names[i]
            line = capfit.segment(sk, i)
            self.tip[i] = None if i in self.next else (line[1] if line else None)
            length = float(np.linalg.norm(sk.offset(self.next[i]))) if i in self.next else (float(np.linalg.norm(line[1] - line[0])) if line else 0.0)
            r = capfit.told(mod, name)
            if r is None and name in caps:
                r = caps[name][6]
            radius.append(float(r) if r is not None else max(capfit.MIN_RADIUS, capfit.LENGTH_SHARE * length))
        self.rc = np.array(radius)
        body = [(sk.index(n), c) for n, c in caps.items() if n in sk.names and sk.index(n) not in mine]
        self.bb = np.array([b for b, _ in body], int)
        self.ba = np.array([c[:3] for _, c in body], float).reshape(-1, 3)
        self.bz = np.array([c[3:6] for _, c in body], float).reshape(-1, 3)
        self.rb = np.array([c[6] for _, c in body], float)
        far = _apart(sk)
        others = np.concatenate([self.bb, np.array(self.chain, int)])
        self.meet = far[np.array(self.chain, int)[:, None], others[None, :]] > REACH  # (chain, body + chain)
        self.share = np.concatenate([np.ones(len(self.bb)), np.full(len(self.chain), 0.5)])
        self.ro = np.concatenate([self.rb, self.rc])
        self.allow = 0.0  # what each pair overlaps at rest, where the skin is clear: only a pose that goes deeper is pushed
        rest = capgeo.world_frames(sk, np.tile(IDENT, (1, len(sk.names), 1)), np.zeros((1, len(sk.names), 3)))
        self.allow = np.maximum(0.0, self._over(rest[0][0], rest[1][0])[0])

    def _lines(self, wq, wp):
        """Each chain bone's line in the pose: its joint to the next of its run, or to its own tip turned with it."""
        a = wp[self.chain]
        b = np.array([wp[self.next[i]] if i in self.next else (wp[i] + capgeo.qrot_n(wq[i], self.tip[i] - self.sk.head[i]) if self.tip[i] is not None else wp[i])
                      for i in self.chain])
        return a, b

    def _over(self, wq, wp):
        """How far each chain bone's capsule overlaps each other capsule it meets in this pose, past GAP (C, body + chain), and the
        nearest points: (overlap, the share along the chain bone, its point, the other's, the lines, the others' lines)."""
        a, b = self._lines(wq, wp)
        oa, ob = capgeo.carry(self.sk, self.bb, self.ba, self.bz, wq, wp) if len(self.bb) else (np.zeros((0, 3)),) * 2
        oa, ob = np.concatenate([oa, a]), np.concatenate([ob, b])
        s, _, c1, c2, d = capgeo.closest(a[:, None], b[:, None], oa[None], ob[None])
        over = np.where(self.meet, self.rc[:, None] + self.ro[None] + GAP - d - self.allow, 0.0)
        return over, s, c1, c2, d, (a, b, oa, ob)

    def _pushes(self, wq, wp):
        """How far each chain bone's tip should go (C, 3) to clear what it meets in this pose."""
        over, s, c1, c2, d, (a, b, oa, ob) = self._over(wq, wp)
        if not (over > 0).any():
            return None
        away = c1 - c2
        lone = d < 1e-6  # (lines that cross exactly: pushed across both, the same way every time)
        if lone.any():
            u, v = (b - a)[:, None].repeat(len(oa), 1), (ob - oa)[None].repeat(len(a), 0)
            side = np.cross(u, v)
            flat = np.linalg.norm(side, axis=-1) < 1e-9
            side[flat] = np.cross(u[flat], [0.0, 1.0, 0.0])
            away = np.where(lone[..., None], side, away)
        away = away / np.maximum(np.linalg.norm(away, axis=-1, keepdims=True), 1e-12)
        push = away * (np.maximum(over, 0.0) * self.share[None])[..., None] / np.maximum(s, NEAR)[..., None]
        return push.sum(1)

    def push(self, rot, pos):
        """A frame's local rotations {bone: quaternion} (keykit's, from the module's solver) with its chains pushed apart."""
        sk, n = self.sk, len(self.sk.names)
        local = np.array([rot.get(name, IDENT) for name in sk.names], float)
        moved = np.array([np.broadcast_to(np.asarray(pos.get(name, 0.0), float), 3) for name in sk.names])
        off = np.array([sk.offset(i) for i in range(n)]) + moved
        for _ in range(PASSES):
            wq, wp = capgeo.world_frames(sk, local[None], moved[None])
            wq, wp = wq[0], wp[0]
            tips = self._pushes(wq, wp)
            if tips is None:
                break
            for k, i in enumerate(self.chain):
                p = sk.parent[i]
                wq[i] = qmul(wq[p], local[i]) if p >= 0 else local[i]
                wp[i] = wp[p] + capgeo.qrot_n(wq[p], off[i]) if p >= 0 else off[i]
                along = (capgeo.qrot_n(wq[i], off[self.next[i]]) if i in self.next else
                         (capgeo.qrot_n(wq[i], self.tip[i] - sk.head[i]) if self.tip[i] is not None else None))
                if along is None or np.linalg.norm(along) < 1e-9:
                    continue
                u = along / np.linalg.norm(along)
                across = tips[k] - (tips[k] @ u) * u
                size = float(np.linalg.norm(across))
                if size < 1e-9:
                    continue
                angle = min(np.arctan2(size, float(np.linalg.norm(along))), STEP)
                axis = np.cross(u, across / size)
                turn = np.append(axis * np.sin(angle / 2), np.cos(angle / 2))
                wq[i] = qmul(turn, wq[i])
                local[i] = qmul(qinv(wq[p]), wq[i]) if p >= 0 else wq[i]
        return {name: local[i] for i, name in enumerate(sk.names) if np.abs(local[i] - IDENT).max() > 1e-9}

    def settle(self, rot, loop=False):
        """A clip's rotations (F+1, B, 4), signed through the clip: no chain bone turning more than TURN between two frames. A loop is
        held round twice and the second time kept, so that it begins where it ends (once, its last frames lagged its first: Wilbur's run,
        2026-12-19)."""
        if loop and len(rot) > 2:
            ring = np.concatenate([rot[:-1], rot[:-1], rot[:1]])
            for i in self.chain:  # (one sign through the two rounds)
                for f in range(1, len(ring)):
                    if ring[f, i] @ ring[f - 1, i] < 0:
                        ring[f, i] = -ring[f, i]
            self._held(ring)
            n = len(rot) - 1
            rot[:] = ring[n:]
            return rot
        return self._held(rot)

    def _held(self, rot):
        """No chain bone turning more than TURN between two frames, from the first frame on."""
        for i in self.chain:
            for f in range(1, len(rot)):
                a, b = rot[f - 1, i], rot[f, i]
                d = float(abs(a @ b))
                turn = 2 * np.arccos(min(1.0, d))
                if turn > TURN:
                    b = b if a @ b >= 0 else -b
                    th, t = np.arccos(min(1.0, d)), TURN / turn
                    rot[f, i] = (np.sin((1 - t) * th) * a + np.sin(t * th) * b) / np.sin(th)
        return rot
