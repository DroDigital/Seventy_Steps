"""
The Other Gods off their feet (docs/creature_models/other_gods.md: it "trips on its own dance and rolls over you"; and its death): a sack that
rolls lies on whatever of it is lowest. `stand` lifts it, or lets it down, on every frame it is off its feet, till the lowest of its skin
is on the ground; `rolled` is where its root goes when it is turned over about its own middle.
"""

from __future__ import annotations

import numpy as np

import one_skin
import other_gods_flesh as flesh
import other_gods_source as source
from rig import euler, qrot

MIDDLE = np.array([0.0, 2.25, 0.10])  # what it turns over about
_SKIN = []


def rolled(deg, ahead=0.0, aside=0.0):
    """The channels of the whole of it turned `deg` over forward (rolled `aside`, degrees), its middle carried `ahead` metres."""
    q = euler(deg, 0.0, aside)
    return {'root': MIDDLE - qrot(q, MIDDLE) + [0.0, 0.0, ahead], 'root_rot': np.array([deg, 0.0, aside])}


def _skin():
    """Points of its body's skin (not its arms' or its feelers'), and the four bones that hold each."""
    if not _SKIN:
        import other_gods as mod
        sk = mod.skeleton()

        def make():
            import other_gods_body as made_by
            p = flesh.shaped()[0][::23]
            w = made_by.weights(sk.names, p)
            own = np.array([not n.startswith(('arm', 'paw', 'pad', 'feel')) for n in sk.names])
            keep = w[:, own].sum(1) > 0.9
            p, w = p[keep], w[keep] * own
            order = np.argsort(-w, 1)[:, :4]
            top = np.take_along_axis(w, order, 1)
            return [p, order, top / top.sum(1, keepdims=True)]
        _SKIN.extend([sk, *one_skin.kept(source.ID, 'ground_skin', (flesh.SHAPE, source.ACROSS, source.GROWN, source.TOED), make)])
    return _SKIN


def lowest(ch):
    import other_gods_pose as pose
    sk, p, bi, bw = _skin()
    rot, pos, _ = pose.solve(sk, ch)
    m = sk.skin_matrices(rot, pos)
    y = (m[:, 1, :3] @ p.T + m[:, 1, 3:]).T  # (N, B): how high each bone would have each point
    return float((np.take_along_axis(y, bi, 1) * bw).sum(1).min())


def stand(frames, a, b):
    """It lies on the ground from frame `a` to frame `b` of a clip (its last frames, if it stays there)."""
    for f in range(a, min(b, len(frames) - 1) + 1):
        ch = frames[f]
        for _ in range(2):  # (a foot still on the ground gives a little as it is moved)
            low = lowest(ch)
            ch['root'] = ch.v('root') - [0.0, low, 0.0]
            if abs(low) < 0.004:
                break
