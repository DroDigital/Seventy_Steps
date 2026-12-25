"""
A bone's own swell (2026-12-12, the author: "shapes a bone's turn cannot make"): a clip's `scale_<bone>` channels, a number (the same
every way) or three (along the model's x, y and z), scaling the skin that bone carries about its joint along the rest pose's axes (a
bone rests with the world's axes), its children unmoved (they move by their own turns and offsets). Kept in the file as tracks of kind
`scale` (keykit.py), played by the game (render/models/modelPose.ts, shaders/skin.ts `SKIN_SCALES`) and posed so by the self-hit pass
(selfhit.py) and check.py's pictures (rig.py `skin_matrices`). A creature names the bones that swell in `SCALES` (a list of names); a
creature without it keys none, and its file and its digest stay as they were.
"""

from __future__ import annotations

import numpy as np

import motion

LEAST = 1e-4  # a swell under this is none


def of(mod, sk, clip, frames):
    """A clip's scales on each frame, (F, B, 3): ones where it keys none; None for a creature that names no `SCALES`."""
    names = list(getattr(mod, 'SCALES', ()))
    if not names:
        return None
    out = np.ones((frames, len(sk.names), 3))
    at = [sk.index(n) for n in names]
    for f in range(frames):
        ch = motion.channels(mod, clip, f)
        for b, n in zip(at, names):
            v = ch.get('scale_' + n)
            if v is not None:
                out[f, b] = np.broadcast_to(np.asarray(v, float).ravel(), (3,)) if np.size(v) in (1, 3) else 1.0
    return out


def pre(points, bi, bw, head, s):
    """The rest points swollen before their bones turn them: each bone's swell about its joint, blended by the point's weights
    (as the shader blends them for its dual quaternions)."""
    if s is None:
        return points
    sk_s = np.asarray(s, float)[np.asarray(bi, int)]  # (N, 4, 3)
    hd = np.asarray(head, float)[np.asarray(bi, int)]
    w = np.asarray(bw, float)[:, :, None]
    each = sk_s * points[:, None, :] + (1.0 - sk_s) * hd
    return (w * each).sum(1) / np.maximum(w.sum(1), 1e-9)
