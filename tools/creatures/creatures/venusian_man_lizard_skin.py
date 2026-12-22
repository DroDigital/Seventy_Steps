"""
How the Venusian man-lizard's skin is held by its bones (venusian_man_lizard.py): Tripo's own weights for the frog-man it rigged, read
at the nearest of its points for the body made again on voxels (venusian_man_lizard_body.py), and by hand where Tripo's rig has nothing
to say: the stumps (the post on the shin, the sucker on the ankle, its fore rim on a joint of its own, so it can be peeled off the
ground from the heel), the lower lip on a jaw, the soft throat on a bone that swells as a frog's does, and each eye's mound on one that
draws it down into the head, which is how a frog blinks; the snout on its own three (venusian_man_lizard_snout.py). The tentacles
(venusian_man_lizard_tentacles.py) are weighted by their own pieces. Left +x, faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import tripo
from region_skin import smooth
from rig import Skeleton

import venusian_man_lizard_body as made_by
import venusian_man_lizard_snout as snout
import venusian_man_lizard_tentacles as grown

LIP = 1.905  # the height its mouth's slit runs at
EYE = (0.186, 1.957, 0.222)  # an eye's middle (its left)
THROAT = (0.0, 1.79, 0.15)  # the soft of the throat, under the jaw


class _Shaped:
    """The body built on, as tripo.clay reads one: its points."""

    @property
    def P(self):
        return made_by.shaped()[0]


SHAPED = _Shaped()


def _legs(names, p, w, J):
    """Below the knee: the post on the shin, the sucker on the foot, its fore rim on the toe's joint; nothing left of the frog's feet."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    low = (y < 0.62) & (np.abs(x) < 0.5)
    for s, side in (('L', x >= 0.0), ('R', x < 0.0)):
        at = low & side
        shin, foot, toe, thigh = (names.index(n + s) for n in ('shin', 'foot', 'toe', 'thigh'))
        w[at, shin] += w[at, foot] + w[at, toe]
        w[at, foot] = w[at, toe] = 0.0
        keep = np.zeros(len(names), bool)
        keep[[shin, thigh]] = True
        w[np.ix_(at, ~keep)] = 0.0
        post = at & (y < 0.4)  # (the stump's post, whatever of the thigh reached it)
        w[post] = 0.0
        w[post, shin] = 1.0
        down = smooth(0.2, 0.06, y) * at
        fore = smooth(J['ball'][2] - 0.045, J['ball'][2] + 0.045, z) * smooth(0.12, 0.05, y)
        given = w[:, shin] * down
        w[:, shin] -= given
        w[:, foot] += given * (1.0 - fore)
        w[:, toe] += given * fore


def _shared(names, w, share, to, froms):
    for f in froms:
        moved = w[:, names.index(f)] * np.clip(share, 0.0, 1.0)
        w[:, names.index(f)] -= moved
        w[:, names.index(to)] += moved


def weights(names, J):
    """The shaped body's weights over the skeleton's bones `names` (N, B)."""
    from scipy.spatial import cKDTree
    b = made_by.made()
    p = SHAPED.P
    d, near = cKDTree(b.P).query(p, k=6)
    k = 1.0 / (d + 0.004)
    w = (b.weights(names)[near] * (k / k.sum(1, keepdims=True))[..., None]).sum(1)
    _legs(names, p, w, J)
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    jaw = smooth(LIP + 0.006, LIP - 0.01, y) * smooth(1.81, 1.86, y) * smooth(0.1, 0.2, z)
    _shared(names, w, jaw, 'jaw', ('head', 'neck'))
    q = (p - THROAT) / [0.15, 0.085, 0.13]
    _shared(names, w, 0.9 * smooth(1.0, 0.25, np.linalg.norm(q, axis=1)), 'throat', ('neck', 'head', 'jaw', 'chest'))
    for s, m in (('L', 1.0), ('R', -1.0)):
        r = np.linalg.norm(p - np.asarray(EYE) * [m, 1.0, 1.0], axis=1)
        _shared(names, w, smooth(0.066, 0.03, r), 'lid' + s, ('head',))
    w = snout.weigh(names, w, p)
    return w / np.maximum(w.sum(1, keepdims=True), 1e-9)


class Slimy(tripo.Fitted):
    """Its skeleton weighted to the body (`weights`); a point of a tentacle by its own piece, told by the mesh's faces where
    build.py gives them (`MESHED`)."""

    MESHED = True

    def dense(self):
        if getattr(self, '_w', None) is None:
            from scipy.spatial import cKDTree
            from venusian_man_lizard import J
            self._w = weights(self.names, J)
            self._near = cKDTree(SHAPED.P)
        return self._w

    @property
    def body(self):
        return SHAPED

    def weights(self, points, clay=None, sigma=None, limit=4, faces=None):
        points = np.asarray(points, float).reshape(-1, 3)
        d = grown.dressed()
        group = d.groups(self, points, faces)
        w = self.dense()[self._near.query(points, k=3)[1]].mean(1)
        on = group >= 0
        if on.any():
            w[on] = d.weights(self, points[on], group[on])
        order = np.argsort(-w, 1)[:, :limit]
        top = np.take_along_axis(w, order, 1)
        top[top < 0.02] = 0.0
        top /= np.maximum(top.sum(1, keepdims=True), 1e-9)
        return order.astype(np.uint8), top, w.argmax(1)

    def __reduce__(self):  # (the self-hit workers read a plain skeleton: hitpool.py; the body's weights stay behind)
        return (Skeleton, (), {k: v for k, v in self.__dict__.items() if k not in ('_w', '_near')})
