"""Reads the source clips (sources.npz, pack.py): the bones' places and turns at any time of a clip, splined between its own frames (24 to 60 a second)."""
import os
from functools import lru_cache
import numpy as np
from scipy.interpolate import CubicSpline

from . import maths as M
from .pack import BONES, METRE

NPZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sources.npz')


@lru_cache(None)
def _pack():
    z = np.load(NPZ)
    return {k: z[k] for k in z.files}


def names():
    return sorted({k.split(':')[0] for k in _pack()} - {'rest'})


@lru_cache(None)
def rest():
    """The bones' places in the source's own rest, a T-pose: name -> (3,)."""
    return dict(zip(BONES, _pack()['rest:p'].astype(float) / METRE))


class Source:
    def __init__(self, name):
        z = _pack()
        self.name, self.fps = name, int(z[name + ':fps'])
        self.p, self.q = z[name + ':p'].astype(float) / METRE, z[name + ':q'].astype(float) / 32767
        self.n = len(self.p)
        self.last = self.n - 1  # the last frame's number: a cycle's period

    def at(self, u, loop=False):
        """Each bone's place (m, 3) and its turn from the rest (m, 3, 3) at the source frames `u` (any numbers; a loop's run round), as two dicts by name."""
        u = np.asarray(u, float)
        x, p, q = np.arange(self.n, dtype=float), self.p, self.q
        if loop:
            u = u % self.last
            p, q = p.copy(), q.copy()
            q[-1] *= np.where((q[-1] * q[0]).sum(-1) < 0, -1.0, 1.0)[:, None]
            p[0] = p[-1] = (p[0] + p[-1]) / 2
            q[0] = q[-1] = (q[0] + q[-1]) / 2
        else:
            u = np.clip(u, 0, self.last)
        bc = 'periodic' if loop else 'natural'
        P = CubicSpline(x, p, axis=0, bc_type=bc)(u)
        Q = CubicSpline(x, q, axis=0, bc_type=bc)(u)
        R = M.mats(Q.reshape(-1, 4)).reshape(len(u), len(BONES), 3, 3)
        return {b: P[:, i] for i, b in enumerate(BONES)}, {b: R[:, i] for i, b in enumerate(BONES)}
