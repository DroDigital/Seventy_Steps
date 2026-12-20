"""
Father Dagon's body as it is read from the download (rework of 2026-12-20; docs/creature_models/father_dagon.md, "Rework"): Tripo's
mesh set on its feet, its tail drawn in, and the measures of what Tripo's biped rig has no bones for: the tail's middle line, the sail
down his back, the lower jaw and the gill covers. All of it geometry of the rest pose: no clip reads this file.

- **Set on its feet.** The download is centred on its whole length, tail and all; here the hips stand over the origin.
- **The crest within his height.** Grown so his skull's top is at 10.5 m, the sail's tallest spines over his head end at 11.3: what
  stands over `CREST` is eased down so the tips end at 11.0, his capsule's height.
- **The tail drawn in.** As generated it lies 7.5 m behind his heels, more than twice his capsule's radius: what the hips hold behind
  `TAIL_Z` is drawn toward its root to `TAIL_KEEP` of its length (eased in over the first of it), so it sweeps the temple and not its walls.
- **The tail's line** (`tail_line`): the middle of the tail slice by slice from its root to its tip, and `tail_joints`, six points
  evenly along it: the five tail bones of his skeleton.
- **The sail** (`sail`): for every point how far it stands out of the back's own surface on the middle line, and which way is out
  and which way is toward the tail there: what the `furled` morph lays down.
"""

from __future__ import annotations

import numpy as np

import tripo

ID = 'father_dagon'
GROWN = 11.3  # the tip of the sail over his head, standing as made; the skull's top is at 10.5 (the download is grown to it)
CREST = (10.45, 0.9)  # over his skull only the sail's spines stand: from this height they are eased down (over this many metres) so their tips end at his capsule's 11 m (tests/creatureModels.test.ts: a body stands within its capsule)
TAIL_Z = -1.7  # behind this the hips hold only the tail (the heels are at -1.1, the buttocks before it)
TAIL_KEEP = 0.7  # of the tail's length as generated
TAIL_EASE = 0.7  # metres over which the drawing-in begins
TAIL_BONES = ('tail1', 'tail2', 'tail3', 'tail4', 'tail5')
HIPS = ('BoneRoot', 'Hip', 'Pelvis')  # Tripo's bones the kit's hips are


def _drawn(d):
    """How far behind the root a point lies once the tail is drawn in, from how far it lay (metres, 0 and up)."""
    return TAIL_KEEP * d + (1.0 - TAIL_KEEP) * TAIL_EASE * (1.0 - np.exp(-d / TAIL_EASE))


class Form(tripo.Body):
    """The download grown to him, set over its hips, the tail drawn in."""

    def __init__(self):
        super().__init__(ID, GROWN)
        dz = -float(self.at('Hip')[2])
        self.P = self.P.copy()
        self.P[:, 2] += dz
        over = np.maximum(self.P[:, 1] - CREST[0], 0.0)
        self.P[:, 1] = np.minimum(self.P[:, 1], CREST[0]) + CREST[1] * (1.0 - np.exp(-over / CREST[1]))  # the crest's tips brought within his height
        self.head = self.head + [0.0, 0.0, dz]
        self.tail = self.tail + [0.0, 0.0, dz]
        cols = [self.names.index(n) for n in HIPS]
        self.hips = (self.SW * np.isin(self.SI, cols)).sum(1)  # each point's share of Tripo's hips
        d = np.maximum(TAIL_Z - self.P[:, 2], 0.0)
        self.P[:, 2] += self.hips * (d - _drawn(d))
        self._line = None

    def tail_line(self, slices=48):
        """The tail's middle, root to tip: (slices, 3), and each slice's half thickness (the 80th percentile of its points' distance)."""
        if self._line is None:
            p = self.P[(self.hips > 0.5) & (self.P[:, 2] < TAIL_Z)]
            edges = np.linspace(TAIL_Z, p[:, 2].min(), slices + 1)
            mid, thick = [], []
            for a, b in zip(edges[:-1], edges[1:]):
                s = p[(p[:, 2] <= a) & (p[:, 2] > b)]
                if len(s) < 6:
                    continue
                c = np.array([np.median(s[:, 0]), (np.percentile(s[:, 1], 8) + np.percentile(s[:, 1], 80)) / 2, s[:, 2].mean()])  # (not its sail's spines)
                mid.append(c)
                thick.append(np.percentile(np.linalg.norm(s[:, :2] - c[:2], axis=1), 80))
            self._line = np.array(mid), np.array(thick)
        return self._line

    def tail_joints(self):
        """Six points evenly along the tail's line: its five bones' heads, and the tip."""
        mid, _ = self.tail_line()
        tip = self.P[self.P[:, 2].argmin()]
        line = np.vstack([mid, tip])
        step = np.linalg.norm(np.diff(line, axis=0), axis=1)
        along = np.concatenate([[0.0], np.cumsum(step)])
        at = np.linspace(0.0, along[-1], len(TAIL_BONES) + 1)
        return np.stack([np.interp(at, along, line[:, k]) for k in range(3)], 1)


def smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def tail_weights(p, hips, joints):
    """What of the hips' hold on each point goes to each tail bone: (N, 5), summing to the tail's share of it. A point is a tail bone's
    by how far along the tail it lies (by z: the tail runs straight back), blended over the joints."""
    joints = np.asarray(joints, float)
    z = p[:, 2]
    share = smooth(joints[0][2] + 0.5, joints[0][2] - 0.9, z) * (np.asarray(hips) > 0.0)
    out = np.zeros((len(p), len(TAIL_BONES)))
    heads = joints[:-1, 2]
    for k in range(len(TAIL_BONES)):
        lo = 1.0 if k == 0 else smooth(heads[k] + 0.35, heads[k] - 0.35, z)
        hi = 0.0 if k == len(TAIL_BONES) - 1 else smooth(heads[k + 1] + 0.35, heads[k + 1] - 0.35, z)
        out[:, k] = lo * (1.0 - hi)
    out /= np.maximum(out.sum(1, keepdims=True), 1e-9)
    return out * share[:, None]


def _curve(points, n=240):
    """A smooth line through `points` (Catmull-Rom), `n` points along it."""
    pts = np.asarray(points, float)
    pts = np.vstack([2 * pts[0] - pts[1], pts, 2 * pts[-1] - pts[-2]])
    out = []
    per = max(2, n // (len(pts) - 3))
    for i in range(1, len(pts) - 2):
        a, b, c, d = pts[i - 1], pts[i], pts[i + 1], pts[i + 2]
        for t in np.linspace(0.0, 1.0, per, endpoint=False):
            out.append(0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3))
    out.append(pts[-2])
    return np.array(out)


SAIL_HALF = 0.26  # the sail and its spines are this near the middle plane (metres)
SKIN = (0.4, 0.85)  # the back's own surface is read beside the sail, between these distances from the middle plane


def sail(p, spine):
    """The sail on each point: (height, out, aft, along). `height` metres the point stands out of the back's surface along the middle line (0
    off the sail), `out` the unit way out of the back there and `aft` the unit way toward the tail (both in the middle plane). `spine`:
    the points of his middle line from the skull to the tail's tip (his bones' joints). `along`: how far down that line the point is,
    nought at the snout and one at the tail's tip."""
    whole = _curve(np.asarray(spine, float), 300)
    line = whole[:, 1:]  # (y, z)
    tang = np.gradient(line, axis=0)
    tang /= np.linalg.norm(tang, axis=1, keepdims=True)
    from scipy.spatial import cKDTree
    tree = cKDTree(line)
    yz = p[:, 1:]
    dist, at = tree.query(yz)
    rel = yz - line[at]
    back = rel[:, 1] * tang[at, 0] - rel[:, 0] * tang[at, 1]  # the side of the line a point is on: the back's is positive (the line runs head to tail)
    r = np.where(back > 0, dist, 0.0)
    ax = np.abs(p[:, 0] - whole[at, 0])  # (from the line's own middle: the tail's end curls to his right)
    skin = (ax > SKIN[0]) & (ax < SKIN[1]) & (back > 0)
    surf = np.zeros(len(line))
    order = at[skin]
    np.maximum.at(surf, order, r[skin])
    width = 9  # the surface smoothed along the line (a spine's root must not read as the skin's own bump)
    pad = np.pad(surf, width, mode='edge')
    surf = np.array([np.percentile(pad[i:i + 2 * width + 1], 75) for i in range(len(line))])
    height = np.where((ax < SAIL_HALF) & (back > 0), np.maximum(r - surf[at], 0.0), 0.0)
    height *= smooth(SAIL_HALF, SAIL_HALF * 0.6, ax)
    out = np.zeros((len(p), 3))
    out[:, 1:] = rel / np.maximum(dist, 1e-9)[:, None]
    aft = np.zeros((len(p), 3))
    aft[:, 1:] = tang[at]
    return height, out, aft, at / float(len(line) - 1)
