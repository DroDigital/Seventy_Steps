"""
A creature's skeleton (docs/CREATURE_MODELS.md): bones named in a tree, each resting at a point with the world's own axes, so a
pose is a rotation for each bone (and a translation for the few that move) and a clip is those over time. Forward kinematics,
two-bone IK, and the skin's weights from the clay each bone owns. Pure numpy; the game's axes, metres, quaternions (x, y, z, w).
"""

from __future__ import annotations

import numpy as np


def quat(axis, deg):
    axis = np.asarray(axis, float)
    axis = axis / (np.linalg.norm(axis) or 1.0)
    h = np.radians(deg) / 2
    return np.append(axis * np.sin(h), np.cos(h))


def cross(a, b):
    """np.cross; of two single vectors the same to the last bit, and several times as quick (a pose asks for hundreds)."""
    if np.ndim(a) != 1 or np.ndim(b) != 1:
        return np.cross(a, b)
    (ax, ay, az), (bx, by, bz) = a, b
    return np.array([ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx])


def qmul(a, b):
    ax, ay, az, aw = a
    bx, by, bz, bw = b
    return np.array([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz])


def qinv(q):
    return np.array([-q[0], -q[1], -q[2], q[3]])


def qrot(q, v):
    u = q[:3]
    return v + 2 * cross(u, cross(u, v) + q[3] * v)


def qnorm(q):
    return q / (np.linalg.norm(q) or 1.0)


def euler(x=0.0, y=0.0, z=0.0):
    """Degrees, applied yaw (y) first, then pitch (x), then roll (z), each about the bone's own turned axes: the game's 'YXZ'."""
    return qmul(qmul(quat((0, 1, 0), y), quat((1, 0, 0), x)), quat((0, 0, 1), z))


def between(a, b):
    """The shortest turn that carries direction a onto direction b."""
    a = np.asarray(a, float) / (np.linalg.norm(a) or 1.0)
    b = np.asarray(b, float) / (np.linalg.norm(b) or 1.0)
    d = float(a @ b)
    if d < -0.999999:
        side = np.cross(a, [1.0, 0, 0])
        if np.linalg.norm(side) < 1e-6:
            side = np.cross(a, [0, 1.0, 0])
        return np.append(side / np.linalg.norm(side), 0.0)
    return qnorm(np.append(cross(a, b), 1.0 + d))


def slerp(a, b, t):
    d = float(a @ b)
    if d < 0:
        b, d = -b, -d
    if d > 0.9995:
        return qnorm(a + (b - a) * t)
    th = np.arccos(d)
    return (np.sin((1 - t) * th) * a + np.sin(t * th) * b) / np.sin(th)


def qmat(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                     [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                     [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


IDENT = np.array([0.0, 0.0, 0.0, 1.0])


class Skeleton:
    def __init__(self):
        self.names: list[str] = []
        self.parent: list[int] = []
        self.head: list[np.ndarray] = []  # where each bone's joint rests, in the model
        self.tail: dict[str, np.ndarray] = {}  # where a bone points to, for IK and for looking at it
        self.kin: dict[str, set[str]] = {}  # the bones whose skin may share a vertex with this one's, beside its parent and children

    def bone(self, name, parent, head, tail=None, kin=()):
        assert name not in self.names, name
        self.names.append(name)
        self.parent.append(-1 if parent is None else self.names.index(parent))
        self.head.append(np.asarray(head, float))
        if tail is not None:
            self.tail[name] = np.asarray(tail, float)
        self.kin[name] = set(kin)
        return self

    def index(self, name):
        return self.names.index(name)

    def offset(self, i):
        return self.head[i] - (self.head[self.parent[i]] if self.parent[i] >= 0 else 0.0)

    def children(self, i):
        return [j for j, p in enumerate(self.parent) if p == i]

    def mirror_name(self, name):
        return name[:-1] + ('R' if name.endswith('L') else 'L') if name[-1:] in 'LR' else name

    def world(self, rot: dict[str, np.ndarray], pos: dict[str, np.ndarray] | None = None):
        """World rotation and place of every bone for a pose: `rot` a local rotation by name (rest: none), `pos` a local offset added to a bone's rest."""
        n = len(self.names)
        wq, wp = [IDENT] * n, [np.zeros(3)] * n
        for i, name in enumerate(self.names):
            q = rot.get(name, IDENT)
            t = self.offset(i) + (pos.get(name, 0.0) if pos else 0.0)
            p = self.parent[i]
            if p < 0:
                wq[i], wp[i] = q, t
            else:
                wq[i], wp[i] = qmul(wq[p], q), wp[p] + qrot(wq[p], t)
        return wq, wp

    def skin_matrices(self, rot, pos=None, scale=None):
        """A 3x4 matrix for each bone that carries a rest point to where the pose has it; `scale` (B, 3), each bone's own swell about
        its joint along the rest axes (scales.py)."""
        wq, wp = self.world(rot, pos)
        out = np.zeros((len(self.names), 3, 4))
        for i in range(len(self.names)):
            r = qmat(wq[i])
            s = np.ones(3) if scale is None else np.asarray(scale[i], float)
            out[i, :, :3] = r * s[None, :]
            out[i, :, 3] = wp[i] - r @ (s * self.head[i])
        return out

    def weights(self, points: np.ndarray, clay, sigma=0.035, limit=4):
        """Each vertex's bones and weights: the bone of the clay nearest it, shared with that bone's kin where their clay is near too."""
        from sdf import dist
        prims = [p for p in clay.prims if not p.cut]
        d = np.stack([dist(p, points) for p in prims], 1)  # (N, P)
        bone_of = np.array([self.index(p.bone) for p in prims])
        n = len(self.names)
        near = np.full((len(points), n), np.inf)
        for b in range(n):
            cols = np.nonzero(bone_of == b)[0]
            if len(cols):
                near[:, b] = d[:, cols].min(1)
        owner = near.argmin(1)
        allowed = np.zeros((n, n), bool)
        for b, name in enumerate(self.names):
            allowed[b, b] = True
            if self.parent[b] >= 0:
                allowed[b, self.parent[b]] = True
            for c in self.children(b):
                allowed[b, c] = True
            for k in self.kin[name]:
                allowed[b, self.index(k)] = allowed[self.index(k), b] = True
        base = near[np.arange(len(points)), owner]
        w = np.exp(-((np.maximum(near - base[:, None], 0.0) / sigma) ** 2))
        w[~allowed[owner]] = 0.0
        order = np.argsort(-w, 1)[:, :limit]
        top = np.take_along_axis(w, order, 1)
        top[top < 0.02] = 0.0
        top /= top.sum(1, keepdims=True)
        return order.astype(np.uint8), top, owner

    def skin(self, points, idx, w, mats):
        """The points as the pose has them (linear blend skinning, as the game's shader does it)."""
        p1 = np.concatenate([points, np.ones((len(points), 1))], 1)
        out = np.zeros_like(points)
        for k in range(idx.shape[1]):
            m = mats[idx[:, k]]  # (N, 3, 4)
            out += w[:, k:k + 1] * np.einsum('nij,nj->ni', m, p1)
        return out


def two_bone(root, mid_len, end_len, target, pole):
    """Where the middle joint of a two-bone limb goes for its end to reach `target` from `root`, bending toward `pole`; the end clamped to its reach."""
    to = target - root
    d = float(np.linalg.norm(to))
    reach = mid_len + end_len
    d = float(np.clip(d, abs(mid_len - end_len) + 1e-4, reach - 1e-4))
    axis = to / (np.linalg.norm(to) or 1.0)
    a = (mid_len * mid_len - end_len * end_len + d * d) / (2 * d)
    hgt = np.sqrt(max(mid_len * mid_len - a * a, 0.0))
    side = pole - axis * (pole @ axis)
    side /= np.linalg.norm(side) or 1.0
    mid = root + axis * a + side * hgt
    return mid, root + axis * d
