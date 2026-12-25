"""
The hairlines a collapse leaves (2026-12-24): brought down to a few hundred triangles, a long limb came out with a tenth to a third of them spent on pairs lying
back to back, millimetres wide and as long as the limb's own rings: nothing to look at, and each a smear on the page.
"""

from __future__ import annotations

import numpy as np


def healed(p, t, near):
    """The collapse leaves hairlines, two triangles back to back along an edge no longer than `near`: its two ends made one point, the two
    triangles are gone, and what is left is as closed as it was."""
    p, t = np.array(p, float), np.array(t, int)
    to = np.arange(len(p))

    def find(i):
        while to[i] != i:
            i = to[i]
        return i
    for f in t:
        for i in range(3):
            a, b = int(f[i]), int(f[(i + 1) % 3])
            if np.linalg.norm(p[a] - p[b]) < near:
                a, b = find(a), find(b)
                to[max(a, b)] = min(a, b)
    root = np.array([find(i) for i in range(len(p))])
    mean = np.stack([np.bincount(root, p[:, k], len(p)) for k in range(3)], 1) / np.maximum(np.bincount(root, minlength=len(p)), 1)[:, None]
    t = root[t]
    t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 2] != t[:, 0])]
    _, which, many = np.unique(np.sort(t, 1), axis=0, return_inverse=True, return_counts=True)
    t = t[many[which.ravel()] == 1]
    used, local = np.unique(t, return_inverse=True)
    return mean[used], local.reshape(-1, 3)
