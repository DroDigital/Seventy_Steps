"""The investigator's Studio source (150,000 triangles, a T pose, one colour page) brought into the frame he is bound in (bindpose.py).

Two copies of his points are kept with one set of triangles: `S`, where the Studio left them (scaled to his height), and `B`, where they stand in the bind. The
colour and the fine form are read off the source wherever a point of the new body falls on it, so nothing is lost between the two but the pose.

What moves on the way: the head, small on the source as a fashion plate's is, is drawn up a little about the chin; the sleeves are drawn out to the frame's arms;
the legs come in under the frame's hips; the arms come down by the shoulder's own turn, shared over the collarbone, and the cloth about the armhole is then eased
(a "delta mush": the smoothed form is turned, the folds are laid back on it) so it lies as cloth lies and not as a bent tube.
"""
import json
import os
import sys

import numpy as np
from scipy.sparse import coo_matrix, diags
from scipy.sparse.csgraph import connected_components

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bindpose as R
from bindpose import ramp

SCALE = 1.985 * 0.95  # metres from the soles to the crown of the hat, before the head is drawn up
HEAD_UP = 1.14  # how much the head and hat grow about the chin
CHIN = np.array([0.0, 1.60, -0.012])
ARM_AT = np.array([0.18, 1.495, 0.0])  # the shoulder joint in the source's pose, his left
WRIST = 0.698  # |x| of the source's wrist
ANKLE_X = 0.128  # |x| of the source's ankles
TOE_OUT = {-1: 21.5, 1: 19.0}  # degrees the source's boots are turned out, his right and his left: taken off below the knees (a clip turns a boot out as a stride does)
SOLE_UP = {-1: 0.0, 1: 2.6}  # and how far its left toe dips


def welded(P, T, tol=2e-5):
    key = np.round(P / tol).astype(np.int64)
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    return P[first], inv.ravel()[T]


def adjacency(T, n):
    a, b = T.ravel(), np.roll(T, 1, axis=1).ravel()
    g = coo_matrix((np.ones(len(a)), (a, b)), shape=(n, n)).tocsr()
    g = g + g.T
    g.data[:] = 1.0
    return g


def pieces_of(T, n):
    a = np.concatenate([T[:, 0], T[:, 1]])
    b = np.concatenate([T[:, 1], T[:, 2]])
    _, lab = connected_components(coo_matrix((np.ones(len(a)), (a, b)), shape=(n, n)), directed=False)
    return lab[T[:, 0]]


def normals(P, T):
    n = np.zeros_like(P)
    f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    for c in range(3):
        np.add.at(n, T[:, c], f)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


# ---- dual quaternions, as the game's vertex stage blends them (src/render/figureSkinMath.ts) ----------------------------------------------------------

def dq(ms):
    """4 x 4 rigid matrices to (real, dual) quaternions, w last."""
    from frame import mat_to_quat
    real, dual = [], []
    for m in ms:
        q = mat_to_quat(m[:3, :3])
        r = np.array([q[1], q[2], q[3], q[0]])
        t = m[:3, 3]
        d = np.concatenate([0.5 * (t * r[3] + np.cross(t, r[:3])), [-0.5 * t @ r[:3]]])
        real.append(r)
        dual.append(d)
    return np.array(real), np.array(dual)


def skin(P, W, ms, N=None):
    """Points carried by bones `ms` (each from where it was bound to where it is) with weights W (points, bones)."""
    real, dual = dq(ms)
    first = np.argmax(W, 1)
    sign = np.where(real[first] @ real.T < 0, -1.0, 1.0)
    w = W * sign
    r, d = w @ real, w @ dual
    n = np.maximum(np.linalg.norm(r, axis=1, keepdims=True), 1e-9)
    r, d = r / n, d / n
    u, s = r[:, :3], r[:, 3:]
    turn = lambda v: v + 2 * np.cross(u, np.cross(u, v) + s * v)
    at = turn(P) + 2 * (s * d[:, :3] - d[:, 3:] * u + np.cross(u, d[:, :3]))
    return (at, turn(N)) if N is not None else at


def eased(P, g, count, rounds, weight=0.6, hold=None):
    """A form smoothed `rounds` times (each point toward the middle of its neighbours by `weight`, times `hold`)."""
    h = weight if hold is None else weight * hold[:, None]
    for _ in range(rounds):
        P = P + h * ((g @ P) / count[:, None] - P)
    return P


def frames(P, T, g):
    """A turn at every point of a form: its normal, and a neighbour's direction square to it."""
    n = normals(P, T)
    first = g.indices[g.indptr[:-1]]
    e = P[first] - P
    e = e - n * (e * n).sum(1, keepdims=True)
    e /= np.maximum(np.linalg.norm(e, axis=1, keepdims=True), 1e-12)
    return np.stack([e, np.cross(n, e), n], -1)


class Studio:
    def __init__(self, glb):
        sys.path.insert(0, os.path.join(HERE, '..', '..', 'people'))
        from source import Source
        from pathlib import Path
        s = Source(Path(glb))
        P = s.P * SCALE
        P[:, 0] -= 0.0107 * 0.95
        P[:, 2] += 0.048 * 0.95
        self.S, self.T = welded(P, s.T)
        self.UV, self.tex, self.picture = s.UV, s.tex, s.picture  # a uv for each corner of each triangle (v up); the page, and its bytes as they were downloaded
        self.g = adjacency(self.T, len(self.S))
        self.count = np.asarray(self.g.sum(1)).ravel()
        self._split()
        self._bind()

    # ---- what is what --------------------------------------------------------------------------------------------------------------------------------

    def _split(self):
        S, T = self.S, self.T
        mid = S[T].mean(1)
        # the head: what lies over the slanting line from the chin to the nape where it sinks into the scarf and the collar, joined to the crown of the hat
        over = S[:, 1] - (1.607 + 0.6 * (0.104 - (S[:, 2] + 0.012)))
        up = (over[T] > 0).all(1)
        lab = pieces_of(T[up], len(S))
        top = lab[np.argmax(mid[up][:, 1])]
        head = np.zeros(len(T), bool)
        head[np.flatnonzero(up)[lab == top]] = True
        self.neckline = over
        # the legs: the two tubes inside the coat's skirt, up to where they are one with it
        low = (S[T][:, :, 1].max(1) < 0.655)
        lab = pieces_of(T[low], len(S))
        leg = np.zeros((2, len(T)), bool)
        for i, sign in enumerate((-1, 1)):
            foot = np.argmin(mid[low][:, 1] + 10 * (np.sign(mid[low][:, 0]) != sign))
            leg[i, np.flatnonzero(low)[lab == lab[foot]]] = True
        self.head, self.legR, self.legL = head, leg[0], leg[1]
        self.coat = ~(head | leg[0] | leg[1])

    # ---- into the bind ------------------------------------------------------------------------------------------------------------------------------

    def _bind(self):
        P = self.S.copy()
        n = len(P)
        head = np.zeros(n, bool)
        head[self.T[self.head].ravel()] = True
        big = np.maximum(ramp(0.0, 0.055, self.neckline), ramp(-0.02, 0.03, self.S[:, 2]))[head, None]  # (the nape keeps its size where it goes into the collar)
        P[head] = CHIN + (P[head] - CHIN) * (1 + (HEAD_UP - 1) * big)
        for sign, tris in ((-1, self.legR), (1, self.legL)):
            of = np.zeros(n, bool)
            of[self.T[tris].ravel()] = True
            P[of, 0] -= sign * (ANKLE_X - R.F.HIP_X)
            a = np.radians(-sign * TOE_OUT[sign]) * ramp(0.60, 0.26, P[of, 1])
            x, z = P[of, 0] - sign * R.F.HIP_X, P[of, 2].copy()
            P[of, 0], P[of, 2] = sign * R.F.HIP_X + x * np.cos(a) + z * np.sin(a), z * np.cos(a) - x * np.sin(a)
            a = np.radians(SOLE_UP[sign]) * ramp(0.30, 0.12, P[of, 1])
            y, z = P[of, 1] - 0.09, P[of, 2].copy()
            P[of, 1], P[of, 2] = 0.09 + y * np.cos(a) + z * np.sin(a) + 0.002 * (sign > 0), z * np.cos(a) - y * np.sin(a)
        # the sleeves drawn out to the frame's wrists
        x = np.abs(P[:, 0])
        reach = ARM_AT[0] + R.F.UPPER + R.F.FORE
        past = 0.25
        arm = (x > past) & (P[:, 1] > 1.2)
        P[arm, 0] = np.sign(P[arm, 0]) * (past + (x[arm] - past) * (reach - past) / (WRIST - past))
        self.drawn = P.copy()  # the T pose, drawn to the frame's lengths
        w, bones = self._armholes(P)
        turned = skin(P, w, bones)
        # the cloth about the armholes eased, its folds laid back on it
        near = np.zeros(n)
        x = np.abs(P[:, 0])
        near = ramp(0.06, 0.14, x) * ramp(0.42, 0.30, x) * ramp(1.24, 1.32, P[:, 1]) * ~head
        soft0 = eased(P, self.g, self.count, 60, hold=near)
        soft1 = eased(turned, self.g, self.count, 60, hold=near)
        f0, f1 = frames(soft0, self.T, self.g), frames(soft1, self.T, self.g)
        pit = near * ramp(1.44, 1.38, P[:, 1]) * ramp(0.125, 0.16, x) * ramp(0.27, 0.23, x)  # (in the pit of the arm the folds would lie on one another)
        fold = np.einsum('nij,ni->nj', f0, P - soft0) * (1 - 0.85 * pit[:, None])
        self.B = soft1 + np.einsum('nij,nj->ni', f1, fold)
        self.N = normals(self.B, self.T)

    def _armholes(self, P):
        """The turn from the T pose to the bind: the collarbone's share, half the shoulder's, then all of it."""
        x, y = P[:, 0], P[:, 1]
        W = np.zeros((len(P), 7))
        bind = R.bind()
        bones = [np.eye(4)]
        for i, (side, sign) in enumerate(R.SIDES):
            u = sign * x
            clav = ramp(0.04, 0.17, u) * ramp(1.32, 1.47, y)
            arm = ramp(0.115, 0.285, u) * ramp(1.27, 1.40, y + 0.45 * np.clip(u - 0.18, 0, 1))
            half = 1 - np.abs(2 * arm - 1)
            full = np.clip(2 * arm - 1, 0, 1)
            W[:, 1 + 3 * i] = clav * (1 - half - full).clip(0)
            W[:, 2 + 3 * i] = half
            W[:, 3 + 3 * i] = full
            at = ARM_AT * [sign, 1, 1]
            to = bind['arm' + side][:3, 3]
            turn = R.BIND - 90.0
            root = np.array([sign * R.F.CLAV[0], R.F.HIP + R.F.CLAV[1], R.F.CLAV[2]])
            drop = np.degrees(np.arctan2(to[1] - at[1], at[0] * sign - R.F.CLAV[0]))
            m = np.eye(4)
            m[:3, :3] = R.rz(sign * drop)
            m[:3, 3] = root - m[:3, :3] @ root
            bones.append(m)
            for share in (0.5, 1.0):
                m = np.eye(4)
                m[:3, :3] = R.rz(sign * turn * share)
                m[:3, 3] = to - m[:3, :3] @ at
                bones.append(m)
        W[:, 0] = 1 - W[:, 1:].sum(1)
        return W.clip(0), bones


def load():
    glb = os.environ.get('INVESTIGATOR_GLB') or os.path.join(HERE, '..', '..', 'people', 'build', 'investigator.glb')
    return Studio(glb)


if __name__ == '__main__':
    s = load()
    print(json.dumps({k: int(getattr(s, k).sum()) for k in ('head', 'legR', 'legL', 'coat')}))
    print('bind', s.B.min(0).round(3), s.B.max(0).round(3))
    np.savez_compressed(sys.argv[1], B=s.B, S=s.S, T=s.T, N=s.N, head=s.head, legR=s.legR, legL=s.legL, coat=s.coat)
