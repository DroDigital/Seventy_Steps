"""
Hands and chains pushed out of the body after the solver (2026-12-12, the author): opt-in, a creature's module saying `SELF_PUSH = True`.
keykit.solve_clip poses every frame of a clip as before; then each frame is measured by the creature's capsules (`capsules`: fitted
to the skin of its last build, or the parts' capsules, or a chain's bones by its module's word or a share of their length), as the self-hit pass would measure it (bones more than
selfhit.REACH joints apart, a cloth part never pushed against, the chains of one soft part let press each other SOFT_DEPTH): how far each
hand's capsules (its forearm, hand and fingers) and each chain bone's lie inside another part's. That push is smoothed over the clip
(SIGMA frames, round a loop), faded to nothing at the clip's first and last frames (FADE: the clip still opens and closes on its carried
pose) and over every strike window (its `hit0`/`hit1` markers, and RAMP frames either side), and held off a hand while the clip plants
it (`plant`) and off a pair of parts the module names as meant to touch (`CONTACTS`). A hand is moved by its target (the `hand` or `hang`
channel the solver reaches for) and the frame solved again; a chain bone is turned about its own joint, root to end, so that its tip
goes where the push sends it. ROUNDS times. Nothing is random; the self-hit pass stays the check (selfhit.py).
"""

from __future__ import annotations

import os

import numpy as np

import capfit
import capgeo
from rig import qinv, qmul
from selfhit import REACH, SOFT_DEPTH, _apart

ROUNDS = 2  # measure, push, solve again: this many times
SIGMA = 3.0  # frames: the push smoothed over time by a Gaussian this wide
FADE = 10  # frames: the push grows from nothing at a clip's first frame, and dies to nothing at its last
RAMP = 6  # frames: and dies to nothing this many frames before a strike window, and grows again as long after it
GAP = 0.005  # metres of clearance sought beyond touching
REACH_MOST = 0.15  # metres: the most a hand's target is moved
TRUST = 0.06  # metres: the most of any one overlap pushed (deeper, the capsules misjudge the skin more often than the clip goes through it)
FIRM = 0.8  # a point a bone weighs this much or more is that bone's, for its capsule
STEP = np.radians(20.0)  # the most a chain bone is turned


def capsules(mod, sk):
    """A capsule about every bone, fitted to the skin of its last build where it carries enough of it: the median distance from its
    line of the points it holds firmly (FIRM). The parts' own capsules, fitted to the clay, are too coarse to push a hand by (Wilbur
    Whateley's hand's 26 cm round, his finger's 19, his hips' 47). Else the parts' capsule, or a chain's by its module's word."""
    rough, _ = capfit.gather(mod, sk, capfit.capsules(mod, sk, mod.clay()))
    lod = capfit.skin(mod, os.path.join(capfit.HERE, 'build', mod.ID))
    if lod is not None:
        bi, bw, pts = np.asarray(lod['bi']), np.asarray(lod['bw'], float), np.asarray(lod['pos'], float)
        heavy = bi[np.arange(len(bi)), bw.argmax(1)]
        firm = bw.max(1) >= FIRM
    out = []
    for i, a, b, r in rough:
        line = capfit.segment(sk, i)
        mine = pts[(heavy == i) & firm] if lod is not None and line is not None else np.zeros((0, 3))
        if len(mine) >= capfit.FEW:
            a, b = line
            d = (b - a) / np.linalg.norm(b - a)
            t = np.clip((mine - a) @ d, 0.0, np.linalg.norm(b - a))
            r = float(np.median(np.linalg.norm(mine - (a + t[:, None] * d), axis=1)))
        out.append((i, a, b, r))
    return out


def of(mod, sk):
    """The pass for a creature, or None if it has not opted in."""
    return SelfPush(mod, sk) if getattr(mod, 'SELF_PUSH', False) else None


class SelfPush:
    def __init__(self, mod, sk):
        self.sk = sk
        caps = capsules(mod, sk)
        parts = getattr(mod, 'PARTS', {})
        part_of = {sk.index(b): name for name, bones in parts.items() for b in bones}
        self.part = part_of
        cloth, soft = set(getattr(mod, 'CLOTH', ())), set(getattr(mod, 'SOFT_PARTS', ()))
        meant = {tuple(sorted(p)) for p in getattr(mod, 'CONTACTS', ())}
        self.sides = [s for s in 'LR' if f'hand{s}' in sk.names]
        hand_parts = {s: {f'fore{s}', f'hand{s}'} for s in self.sides}
        self.hand_bones = {s: {i for i, p in part_of.items() if p in hand_parts[s]} for s in self.sides}
        self.runs = [[sk.index(b) for b in c['bones']] for c in getattr(mod, 'CHAINS', []) if len(c['bones']) >= 1]
        chained = {i for r in self.runs for i in r}
        movers = set().union(*self.hand_bones.values()) | chained
        self.bone = np.array([c[0] for c in caps], int)
        self.a = np.array([c[1] for c in caps], float).reshape(-1, 3)
        self.b = np.array([c[2] for c in caps], float).reshape(-1, 3)
        self.r = np.array([c[3] for c in caps], float)
        far = _apart(sk)
        mi = [k for k, i in enumerate(self.bone) if i in movers]
        pairs, allow = [], []
        for x in mi:
            for y in range(len(self.bone)):
                bx, by = self.bone[x], self.bone[y]
                px, py = part_of.get(bx), part_of.get(by)
                if x == y or far[bx, by] <= REACH or py in cloth or px is None or py is None:
                    continue
                if tuple(sorted((px, py))) in meant:
                    continue
                if any(bx in h and by in h for h in self.hand_bones.values()):
                    continue
                pairs.append((x, y))
                allow.append(SOFT_DEPTH if px == py and px in soft else 0.0)
        self.i = np.array([p[0] for p in pairs], int)
        self.j = np.array([p[1] for p in pairs], int)
        self.allow = np.array(allow, float)
        rest = np.tile(np.array([0.0, 0.0, 0.0, 1.0]), (1, len(sk.names), 1)), np.zeros((1, len(sk.names), 3))
        self.allow = self.allow + np.maximum(0.0, self._overlap(*capgeo.world_frames(sk, *rest))[0][0])  # (what overlaps at rest, where the skin is clear)

    def _overlap(self, wq, wp):
        """Each pair's overlap past GAP on each frame (F, P), the share along the mover's capsule, and the way out of the other (F, P, 3)."""
        A, B = capgeo.carry(self.sk, self.bone, self.a, self.b, wq, wp)
        s, _, c1, c2, d = capgeo.closest(A[:, self.i], B[:, self.i], A[:, self.j], B[:, self.j])
        away = c1 - c2
        away = away / np.maximum(np.linalg.norm(away, axis=-1, keepdims=True), 1e-9)
        return self.r[self.i] + self.r[self.j] + GAP - d, s, away

    def pushes(self, rot, pos):
        """The raw pushes of every frame: {side: (F, 3)} for the hands' targets, {bone: (F, 3)} for the chain bones' tips."""
        wq, wp = capgeo.world_frames(self.sk, rot, pos)
        over, s, away = self._overlap(wq, wp)
        over = np.clip(over - self.allow[None], 0.0, TRUST)
        push = away * over[..., None]
        movers = self.bone[self.i]
        hands = {}
        for side in self.sides:
            mine = np.isin(movers, list(self.hand_bones[side]))
            fore = np.char.startswith(np.array([self.sk.names[m] for m in movers]), 'fore')
            share = np.where(fore[None], s, 1.0)  # (a forearm's push carried to the wrist as near it as it lies)
            hands[side] = (push * (share * mine[None])[..., None]).sum(1)
        tips = {}
        for run in self.runs:
            for i in run:
                mine = movers == i
                if mine.any():
                    tips[i] = (push * (s * mine[None])[..., None]).sum(1)
        return hands, tips

    def weights(self, clip, n, mod):
        """How much of the push each frame takes (n,), and each hand's own (n,) for the frames it is planted."""
        f = np.arange(n, dtype=float)
        edge = np.minimum(f, n - 1 - f)
        w = np.clip(edge / FADE, 0.0, 1.0)
        w = w * w * (3 - 2 * w)
        for name, frames in clip.markers.items():
            if not name.startswith('hit0'):
                continue
            ends = clip.markers.get('hit1' + name[4:], frames)
            for h0, h1 in zip(frames, ends):
                gap = np.maximum(np.maximum(h0 - f, f - h1), 0.0)
                u = np.clip((gap - 1.0) / RAMP, 0.0, 1.0)
                w = w * u * u * (3 - 2 * u)
        own = {s: np.ones(n) for s in self.sides}
        for anchor, a, b in clip.contacts:
            bone = getattr(mod, 'ANCHORS', {}).get(anchor, (anchor,))[0]
            for s in self.sides:
                if bone in self.sk.names and self.sk.index(bone) in self.hand_bones[s]:
                    gap = np.maximum(np.maximum(a - f, f - b), 0.0)
                    u = np.clip((gap - 1.0) / RAMP, 0.0, 1.0)
                    own[s] = own[s] * u * u * (3 - 2 * u)
        return w, own

    def smooth(self, v, loop):
        """A push (F, 3) smoothed over time."""
        k = int(3 * SIGMA)
        g = np.exp(-0.5 * (np.arange(-k, k + 1) / SIGMA) ** 2)
        g /= g.sum()
        pad = np.concatenate([v[-k - 1:-1], v, v[1:k + 1]]) if loop and len(v) > 2 * k + 2 else np.pad(v, ((k, k), (0, 0)), mode='edge')
        return np.stack([np.convolve(pad[:, c], g, mode='valid') for c in range(v.shape[1])], 1)

    def turn_chains(self, rot, pos, tips):
        """The chain bones of one frame (rot (B, 4) local, pos (B, 3)) turned so that each tip goes where its push sends it."""
        sk = self.sk
        wq, wp = capgeo.world_frames(sk, rot[None], pos[None])
        want = {i: self._tip(wq[0], wp[0], i) + t for i, t in tips.items() if np.linalg.norm(t) > 1e-5}
        if not want:
            return rot
        rot = rot.copy()
        for run in self.runs:
            for i in run:
                if i not in want:
                    continue
                wq, wp = capgeo.world_frames(sk, rot[None], pos[None])
                wq, wp = wq[0], wp[0]
                joint, tip = wp[i], self._tip(wq, wp, i)
                u, v = tip - joint, want[i] - joint
                if np.linalg.norm(u) < 1e-6 or np.linalg.norm(v) < 1e-6:
                    continue
                u, v = u / np.linalg.norm(u), v / np.linalg.norm(v)
                axis = np.cross(u, v)
                size = float(np.linalg.norm(axis))
                if size < 1e-9:
                    continue
                angle = min(float(np.arctan2(size, float(u @ v))), STEP)
                q = np.append(axis / size * np.sin(angle / 2), np.cos(angle / 2))
                p = sk.parent[i]
                world = qmul(q, wq[i])
                rot[i] = qmul(qinv(wq[p]), world) if p >= 0 else world
        return rot

    def _tip(self, wq, wp, i):
        k = np.nonzero(self.bone == i)[0]
        if not len(k):
            return wp[i]
        return wp[i] + capgeo.qrot_n(wq[i], self.b[k[0]] - self.sk.head[i])
