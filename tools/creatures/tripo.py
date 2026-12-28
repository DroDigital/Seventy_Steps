"""
A creature whose body was generated with Tripo AI (tripo_body.py brings the download to `build/<id>/body.npz`): what its module needs
of it. The skeleton is fitted to the body, not the body to a skeleton (the author's rule, docs/DECISIONS.md 2026-12-06): the joints
of the biped kit's frame are read where Tripo's own rigging put them, the skin's weights are Tripo's carried onto the kit's bones,
and the page is Tripo's texture found again on the baked mesh. A module then adds what Tripo's rig has not (a jaw, gills), by hand.

    body = tripo.load('father_dagon', 10.9)        the body grown so that it stands that high
    J = body.frame()                               the biped kit's joints (left side and middle), to which a module adds jaw and chin
    sk.__class__ = tripo.Fitted; sk.body = body    the skeleton's weights are then the body's
"""

from __future__ import annotations

import os

import numpy as np
from scipy.spatial import cKDTree

from rig import Skeleton
from sdf import Clay

HERE = os.path.dirname(os.path.abspath(__file__))

TRUNK = {'BoneRoot': 'hips', 'Hip': 'hips', 'Pelvis': 'hips', 'Waist': 'spine', 'Spine01': 'chest', 'Spine02': 'chest', 'NeckTwist01': 'neck', 'NeckTwist02': 'neck',
         'Head': 'head', 'FacialBone': 'head', 'R_Eye': 'head', 'L_Eye': 'head'}
LIMB = (('Clavicle', 'clav'), ('Upperarm', 'arm'), ('UpperarmTwist01', 'arm'), ('UpperarmTwist02', 'arm'), ('Forearm', 'fore'), ('ElbowShareBone', 'fore'),
        ('ForearmTwist01', 'fore'), ('ForearmTwist02', 'fore'), ('Hand', 'hand'), ('Thigh', 'thigh'), ('ThighTwist01', 'thigh'), ('ThighTwist02', 'thigh'),
        ('Calf', 'shin'), ('KneeShareBone', 'shin'), ('CalfTwist01', 'shin'), ('CalfTwist02', 'shin'), ('Foot', 'foot'), ('ToeBase', 'toe'))
FINGER = (('Pinky', 'f2'), ('Ring', 'f2'), ('Mid', 'f1'), ('Index', 'f1'), ('Thumb', 'th'))


def bone_map():
    """Tripo's bone -> the kit's."""
    out = dict(TRUNK)
    for s in 'LR':
        for theirs, ours in LIMB:
            out[f'{s}_{theirs}'] = ours + s
        for theirs, ours in FINGER:
            for k in '123':
                out[f'{s}_{theirs}{k}'] = ours + s
    return out


class Body:
    def __init__(self, creature, height):
        path = os.path.join(HERE, 'build', creature, 'body.npz')
        if not os.path.exists(path):
            raise SystemExit(f'{creature}: its body is not here ({path}). It was generated with Tripo AI on the author\'s account and is not in the '
                             'repository: download the rigged model named in its sheet, then glb_plain.mjs and tripo_body.py (docs/TOOLS.md)')
        d = np.load(path)
        self.creature, self.height = creature, height
        self.k = k = height / float(d['P'][:, 1].max())
        self.P, self.T, self.UV, self.tex = d['P'].astype(float) * k, d['T'], d['UV'], d['tex']
        self.names = [str(n) for n in d['names']]
        if self.names:  # (an unrigged body, its skeleton the module's own, has none of Tripo's bones: tripo_body.py --ahead)
            self.head, self.tail = d['head'] * k, d['tail'] * k
            self.SI, self.SW = d['SI'].astype(int), d['SW'].astype(float)
        self._tree = self._tris = None

    def at(self, name):
        return self.head[self.names.index(name)]

    def mid(self, name):
        """A joint of the left side, as the mean of the left and the right mirrored: the kit's skeleton is two like sides."""
        return (self.at('L_' + name) + self.at('R_' + name) * [-1.0, 1.0, 1.0]) / 2

    def owned(self, *theirs):
        """The points Tripo's bones `theirs` hold most of."""
        idx = [self.names.index(n) for n in theirs]
        return np.isin(self.SI[np.arange(len(self.P)), self.SW.argmax(1)], idx)

    def frame(self):
        """The biped kit's joints (biped.skeleton), read from Tripo's rig and the body: all but `jaw` and `chin`, which Tripo's rig has not."""
        c = lambda n: self.at(n) * [0.0, 1.0, 1.0]  # noqa: E731
        J = {'hips': c('Hip'), 'spine': c('Waist'), 'chest': c('Spine01'), 'neck': c('NeckTwist01'), 'head': c('Head')}
        skull = self.P[self.owned('Head', 'FacialBone', 'L_Eye', 'R_Eye')]
        J['crown'] = np.array([0.0, skull[:, 1].max(), skull[skull[:, 1] > skull[:, 1].max() - 0.02 * self.k * 10][:, 2].mean()])
        for ours, theirs in (('clav', 'Clavicle'), ('shoulder', 'Upperarm'), ('elbow', 'Forearm'), ('wrist', 'Hand'), ('thigh', 'Thigh'), ('knee', 'Calf'),
                             ('ankle', 'Foot'), ('ball', 'ToeBase')):
            J[ours] = self.mid(theirs)
        firsts = [self.mid(f + '1') for f in ('Index', 'Mid', 'Ring', 'Pinky')]
        J['knuckle'] = np.mean(firsts, 0)
        tip = lambda f: self._tip(f)  # noqa: E731
        J['f1'] = ((firsts[0] + firsts[1]) / 2, (tip('Index') + tip('Mid')) / 2)
        J['f2'] = ((firsts[2] + firsts[3]) / 2, (tip('Ring') + tip('Pinky')) / 2)
        J['th'] = (self.mid('Thumb1'), tip('Thumb'))
        along = J['knuckle'] - J['wrist']
        n = np.cross(firsts[0] - J['wrist'], firsts[3] - J['wrist'])
        curl = (J['f1'][1] + J['f2'][1]) / 2 - J['knuckle']
        curl -= along * (curl @ along) / (along @ along)
        J['palm'] = n / np.linalg.norm(n) * (1.0 if n @ curl > 0 else -1.0)  # the way the palm faces: the side the fingers close to
        foot = np.concatenate([self.P[self.owned(s + '_Foot', s + '_ToeBase')] * [m, 1.0, 1.0] for s, m in (('L', 1.0), ('R', -1.0))])
        J['heel'] = float(np.percentile(foot[:, 2], 2))
        J['toe'] = np.array([J['ball'][0], J['ball'][1] * 0.6, float(np.percentile(foot[:, 2], 98))])
        return J

    def _tip(self, finger):
        """A finger's tip: the far end of what its last bone holds, both sides' mean."""
        out = []
        for s, m in (('L', 1.0), ('R', -1.0)):
            a, b = self.at(f'{s}_{finger}1'), self.at(f'{s}_{finger}3')
            pts = self.P[self.owned(f'{s}_{finger}3', f'{s}_{finger}2')]
            d = (b - a) / np.linalg.norm(b - a)
            far = pts[np.argsort((pts - a) @ d)[-max(1, len(pts) // 20):]].mean(0) if len(pts) else b + (b - a) * 0.5
            out.append(far * [m, 1.0, 1.0])
        return np.mean(out, 0)

    def weights(self, names, more=()):
        """The body's weights over the kit's bones `names` (N, B). `more`: [(from bone, to bone, share (N,))] moves that share of one
        bone's weight to another the rig of Tripo has not (a jaw, a gill)."""
        col = np.array([names.index(bone_map()[t]) for t in self.names])
        w = np.zeros((len(self.P), len(names)))
        np.add.at(w, (np.repeat(np.arange(len(self.P)), 4), col[self.SI].reshape(-1)), self.SW.reshape(-1))
        for src, dst, share in more:
            a, b = names.index(src), names.index(dst)
            give = w[:, a] * np.clip(share, 0.0, 1.0)
            w[:, a] -= give
            w[:, b] += give
        return w / w.sum(1, keepdims=True)

    def welded(self):
        """The mesh with the points a texture seam doubled made one again (a collapse would open it along them): points, triangles."""
        key = np.round(self.P / (self.k * 1e-5)).astype(np.int64)
        _, first, inverse = np.unique(key, axis=0, return_index=True, return_inverse=True)
        tris = inverse.reshape(-1)[self.T]
        keep = (tris[:, 0] != tris[:, 1]) & (tris[:, 1] != tris[:, 2]) & (tris[:, 0] != tris[:, 2])
        return self.P[first], tris[keep]

    def colour(self, points):
        """The texture's colour at the place on the body nearest each point: (..., 3), 0..1."""
        if self._tree is None:
            self._tris = self.P[self.T]
            self._tree = cKDTree(self._tris.mean(1))
        flat = np.asarray(points, float).reshape(-1, 3)
        out = np.zeros_like(flat)
        h, w = self.tex.shape[:2]
        for lo in range(0, len(flat), 200000):
            q = flat[lo:lo + 200000]
            near = self._tree.query(q, k=6)[1]
            best, uv = np.full(len(q), np.inf), np.zeros((len(q), 2))
            for j in range(near.shape[1]):
                t = near[:, j]
                bary = _closest(q, self._tris[t])
                d = np.linalg.norm(np.einsum('nk,nkd->nd', bary, self._tris[t]) - q, axis=1)
                better = d < best
                best[better] = d[better]
                uv[better] = np.einsum('nk,nkd->nd', bary, self.UV[t])[better]
            x, y = uv[:, 0] * w - 0.5, (1.0 - uv[:, 1]) * h - 0.5
            x0, y0 = np.clip(np.floor(x).astype(int), 0, w - 2), np.clip(np.floor(y).astype(int), 0, h - 2)
            fx, fy = np.clip(x - x0, 0, 1)[:, None], np.clip(y - y0, 0, 1)[:, None]
            tex = self.tex.astype(float) / 255
            out[lo:lo + 200000] = (tex[y0, x0] * (1 - fx) * (1 - fy) + tex[y0, x0 + 1] * fx * (1 - fy) + tex[y0 + 1, x0] * (1 - fx) * fy + tex[y0 + 1, x0 + 1] * fx * fy)
        return out.reshape(np.asarray(points).shape)


def _closest(p, tri):
    """Barycentric weights (N, 3) of the point of each triangle (N, 3, 3) nearest each p (N, 3)."""
    a, b, c = tri[:, 0], tri[:, 1], tri[:, 2]
    ab, ac, ap = b - a, c - a, p - a
    d00, d01, d11 = (ab * ab).sum(1), (ab * ac).sum(1), (ac * ac).sum(1)
    d20, d21 = (ap * ab).sum(1), (ap * ac).sum(1)
    den = np.maximum(d00 * d11 - d01 * d01, 1e-18)
    v, w = (d11 * d20 - d01 * d21) / den, (d00 * d21 - d01 * d20) / den
    u = 1 - v - w
    bary = np.stack([u, v, w], 1)
    out = (u < 0) | (v < 0) | (w < 0)
    if out.any():  # outside it: the nearest point of its three edges
        best = np.full(out.sum(), np.inf)
        fix = bary[out].copy()
        po = p[out]
        for i, j in ((0, 1), (1, 2), (2, 0)):
            e0, e1 = tri[out, i], tri[out, j]
            t = np.clip(((po - e0) * (e1 - e0)).sum(1) / np.maximum(((e1 - e0) ** 2).sum(1), 1e-18), 0, 1)
            d = np.linalg.norm(e0 + (e1 - e0) * t[:, None] - po, axis=1)
            better = d < best
            best[better] = d[better]
            w3 = np.zeros((len(t), 3))
            w3[:, i], w3[:, j] = 1 - t, t
            fix[better] = w3[better]
        bary[out] = fix
    return bary


class Fitted(Skeleton):
    """A skeleton whose skin is the body's own: each point takes the weights of the body's points nearest it (`body`, `shares`)."""

    def dense(self):
        if getattr(self, '_w', None) is None:
            self._w = self.body.weights(self.names, self.shares(self.body) if getattr(self, 'shares', None) else ())
            self._near = cKDTree(self.body.P)
        return self._w

    def weights(self, points, clay=None, sigma=None, limit=4):
        w = self.dense()[self._near.query(points, k=3)[1]].mean(1)
        order = np.argsort(-w, 1)[:, :limit]
        top = np.take_along_axis(w, order, 1)
        top[top < 0.02] = 0.0
        top /= top.sum(1, keepdims=True)
        return order.astype(np.uint8), top, w.argmax(1)

    def __reduce__(self):  # (the self-hit workers read a plain skeleton: hitpool.py)
        return (Skeleton, (), {k: v for k, v in self.__dict__.items() if k not in ('body', 'shares', '_w', '_near')})


def clay(sk, body, skip=()):
    """A capsule about each bone, fitted to the body it holds (what the game reads as its parts' capsules: build.py `capsules`)."""
    c = Clay()
    w = sk.dense()
    owner = w.argmax(1)
    for i, name in enumerate(sk.names):
        kids = sk.children(i)
        if name in skip or (name not in sk.tail and not kids):
            continue
        a, b = sk.head[i], sk.tail.get(name, sk.head[kids[0]] if kids else sk.head[i])
        pts = body.P[owner == i]
        if len(pts) < 8 or np.linalg.norm(b - a) < 1e-6:
            continue
        d = (b - a) / np.linalg.norm(b - a)
        t = np.clip((pts - a) @ d, 0.0, np.linalg.norm(b - a))
        r = float(np.percentile(np.linalg.norm(pts - (a + t[:, None] * d), axis=1), 70))
        c.cone(name, a, b, r, r)
    return c
