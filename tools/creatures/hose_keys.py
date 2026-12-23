"""
What the clips of a body that goes on hoses are keyed with (hose.py): eased ramps over frames, a curve that leaves and lands at a speed,
the way that lies at a bearing, and one limb's channels set together. Shared by the star-spawn (star_spawn_clips.py, Phase 17a) and
Ghatanothoa (ghatanothoa_clips.py, 17b). Pure numpy; left +x, ahead +z, metres, degrees, frames.
"""

from __future__ import annotations

import numpy as np

UP = np.array([0.0, 1.0, 0.0])


def smooth(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def ramp(f, a, b):
    """0 before frame `a`, 1 after `b`, eased between (falling if `b` comes first)."""
    return smooth((f - a) / (b - a)) if b >= a else 1.0 - smooth((f - b) / (a - b))


def hermite(s, p0, p1, m0, m1):
    s2, s3 = s * s, s * s * s
    return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * m1


def heading(bearing, pitch=0.0):
    """The way that lies `bearing` degrees to its left of ahead, `pitch` degrees up."""
    a, p = np.radians(bearing), np.radians(pitch)
    return np.array([np.sin(a) * np.cos(p), np.sin(p), np.cos(a) * np.cos(p)])


def rolled(bearing):
    """The axis an end rolls up about, over its own back, when it goes toward `bearing`."""
    return np.cross(heading(bearing), UP)


def put(ch, name, **v):
    """A limb's channels set: `p`, `to`, `out`, `bow`, `at`, `curl`, `up`, `lie`, `roll`."""
    for k, x in v.items():
        ch[name if k == 'p' else f'{name}_{k}'] = np.atleast_1d(np.asarray(x, float))
