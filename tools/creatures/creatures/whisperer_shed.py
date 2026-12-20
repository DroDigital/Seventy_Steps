"""
The Whisperer in Akeley's Chair: what it sheds at its change of phase (docs/creature_models/whisperer.md, "Rework 3"): the waxen face
and the two hands, "the face and hands of Henry Wentworth Akeley", which come away and fall to the floor before the chair and lie
there. The body is one skin, and a part of it carried off would draw the skin between after it; so each is a loose copy of its own
piece of the body as Tripo made it (the same points, thinned), on a bone of its own that rides the piece's. Until the change a copy is kept out of sight,
shrunk about a point inside the body (the head's middle, each thigh under its hand); at the change the body's own piece is drawn to
nothing inside the hood or the cuff and the copy is swollen back to its size in the same place on the same frame (the bones' `SCALES`:
1 / SHRUNK about the point it was shrunk to), and falls (whisperer_fall.phase). The pages find a copy's paint where it came from
(`home`). Their triangles come out of the first level's budget with the table's (build.py `EXTRA_TRIS`).
"""

from __future__ import annotations

import numpy as np

HANDS = {s: [f'{b}{s}' for b in ('hand', 'index', 'fingers', 'thumb')] for s in 'LR'}
# bone -> (the body's bones it copies, the point it is kept shrunk about, by how much, its triangles)
SHED = {
    'mask': (['face'], (0.0, 1.17, -0.11), 0.45, 220),
    'shedL': (HANDS['L'], (0.11, 0.5, 0.15), 0.3, 130),
    'shedR': (HANDS['R'], (-0.11, 0.5, 0.15), 0.3, 130),
}
TRIS = sum(v[3] for v in SHED.values())
_PIECES = []


def home(bone, points):
    """Where a kept copy's points came from on the body (its paint's place)."""
    _, at, k, _ = SHED[bone]
    at = np.asarray(at, float)
    return at + (np.asarray(points, float) - at) / k


def pieces(sk, body):
    """Each copy, kept shrunk: {points, tris, bones} (build.py's extras). `body`: the body as made (whisperer_body.made)."""
    if _PIECES:
        return _PIECES
    import mesh_ops
    points, tris = body.welded()
    w = sk.dense()[sk._near.query(points)[1]]
    for bone, (src, at, k, budget) in SHED.items():
        own = w[:, [sk.index(n) for n in src]].sum(1) > 0.5
        t = tris[own[tris].all(1)]
        used = np.unique(t)
        back = np.full(len(points), -1)
        back[used] = np.arange(len(used))
        p, t = mesh_ops.decimate(points[used], back[t], budget)
        assert len(t) <= budget, f'{bone}: {len(t)} triangles of {budget}'
        at = np.asarray(at, float)
        _PIECES.append({'points': at + (np.asarray(p, float) - at) * k, 'tris': np.asarray(t, int), 'bones': [bone] * len(p)})
    return _PIECES


NOUGHT = 0.02  # what a piece of the body is drawn down to once its copy has taken its place


def shed(sk, mod, prop, f0, f1, to, turn, lift=0.0, into=(0.0, 0.0, 0.0)):
    """A layer for a clip: at frame f0 the copy `prop` takes the place of the piece of the body it copies, wherever the clip has
    carried that, and falls, to lie with its bone's joint at `to` (the model's frame) turned `turn` (degrees) from f1 on. The body's
    own piece is drawn to nothing on the same frame, `into` its sleeve or hood (an offset of its first bone, metres)."""
    from rig import euler, qinv, qmul, qrot, slerp
    from whisperer_blows import yxz
    src, at, k, _ = SHED[prop]
    at = np.asarray(at, float)
    first, own = sk.index(src[0]), sk.index(prop)
    lying = euler(*turn)

    def fall(f, ch):
        for n in (prop, *src):
            ch['scale_' + n] = np.ones(1)
        if f < f0:
            return
        wq, wp = sk.world(*mod.solve(sk, ch)[:2])
        held = wp[first] + qrot(wq[first], at - sk.head[first])  # the copy's joint, were it still carried
        u = min(1.0, (f - f0) / (f1 - f0))
        place = held + (np.asarray(to, float) - held) * [u, u * u, u]
        place[1] += lift * 4.0 * u * (1.0 - u)
        turned = slerp(wq[first], lying, u * u * (3 - 2 * u))
        for n in src:
            ch['scale_' + n] = np.array([NOUGHT])
            ch[n + '_at'] = np.asarray(into, float) if n == src[0] else -sk.offset(sk.index(n))  # (its fingers drawn into the wrist)
        wq, wp = sk.world(*mod.solve(sk, ch)[:2])  # (the copy rides the piece it copies: found against that, drawn in as it now is)
        ch[prop] = yxz(qmul(qinv(wq[first]), turned))
        ch[prop + '_at'] = qrot(qinv(wq[first]), place - wp[first]) - sk.offset(own)
        ch['scale_' + prop] = np.array([1.0 / k])
    return fall

