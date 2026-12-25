"""
The eldritch Deep One's webs ("their long paws were webbed"): Tripo's body has none, and these are skins of our own between its fingers and its toes
(docs/creature_models/deep_one.md). Each is a sheet between two digits' middles, from where they part to near their claws, its free edge drawn in
between them as a frog's is; drawn on both its sides, and carried by the two digits it joins, each point by how near it is.
"""

from __future__ import annotations

import numpy as np

import deep_one_eldritch_shape as shape

ALONG, ACROSS = 3, 3  # a web's spans
THICK = 0.0025  # from one side of it to the other, metres
HANDS = (('Thumb', 'th', 'Index', 'f1', 0.70, 0.62, 0.42), ('Index', 'f1', 'Mid', 'f1', 0.80, 0.80, 0.24), ('Ring', 'f2', 'Pinky', 'f2', 0.80, 0.80, 0.22))
# (two fingers and their bones; how far down each the web goes, as shares of its length; and how far its edge is drawn in between them)
FEET = {  # each foot's toes: where each leaves the foot and where its claw begins, read from the body (the inner, the middle, the outer), metres
    'L': (((0.345, 0.05, -0.04), (0.33, 0.045, 0.17)), ((0.405, 0.055, -0.03), (0.60, 0.045, 0.235)), ((0.43, 0.055, -0.10), (0.755, 0.045, 0.02))),
    'R': (((-0.31, 0.05, -0.04), (-0.245, 0.045, 0.21)), ((-0.40, 0.055, -0.03), (-0.575, 0.045, 0.265)), ((-0.45, 0.055, -0.09), (-0.755, 0.045, 0.09))),
}
FOOT_EDGE = 0.26


def _finger(body, s, name):
    """A finger's middle line, from its root to its claw's tip."""
    a, b, c = (body.at(f'{s}_{name}{k}') for k in '123')
    held = body.P[body.owned(f'{s}_{name}3', f'{s}_{name}2')]
    d = (c - a) / np.linalg.norm(c - a)
    tip = held[np.argsort((held - a) @ d)[-max(1, len(held) // 20):]].mean(0)
    return np.array([a, b, c, tip])


def _on(line, share):
    """The place `share` of the way along a line of points."""
    step = np.linalg.norm(np.diff(line, axis=0), axis=1)
    run = np.concatenate([[0.0], np.cumsum(step)]) / step.sum()
    return np.array([np.interp(share, run, line[:, k]) for k in range(3)])


def _sheet(one, two, far_one, far_two, drawn):
    """A web between two lines: its points (both sides), its triangles, and how near each point is to the second line."""
    pts, near = [], []
    for i in range(ALONG + 1):
        for j in range(ACROSS + 1):
            t = j / ACROSS
            far = (far_one + (far_two - far_one) * t) * (1.0 - drawn * 4.0 * t * (1.0 - t))
            s = far * i / ALONG
            a, b = _on(one, s), _on(two, s)
            pts.append(a + (b - a) * t)
            near.append(t)
    pts, near = np.array(pts), np.array(near)
    row = ACROSS + 1
    quads = [(i * row + j, i * row + j + 1, (i + 1) * row + j + 1, (i + 1) * row + j) for i in range(ALONG) for j in range(ACROSS)]
    tris = np.array([t for a, b, c, d in quads for t in ((a, b, c), (a, c, d))])
    n = np.zeros_like(pts)
    for t in tris:
        face = np.cross(pts[t[1]] - pts[t[0]], pts[t[2]] - pts[t[0]])
        n[t] += face
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    count = len(pts)
    return (np.concatenate([pts + n * THICK / 2, pts - n * THICK / 2]), np.concatenate([tris, tris[:, ::-1] + count]), np.concatenate([near, near]))


def pieces():
    """The webs, as build.py's `extras`: three to a hand, two to a foot."""
    out = []
    for s in 'LR':
        for one, bone_one, two, bone_two, far_one, far_two, drawn in HANDS:
            lines = [np.array([shape.at(('hand' if k == 0 else bone) + s, q) for k, q in enumerate(_lean(s, name))]) for name, bone in ((one, bone_one), (two, bone_two))]
            p, t, near = _sheet(*lines, far_one, far_two, drawn)
            blend = [[(bone_one + s, 1.0 - v), (bone_two + s, v)] for v in near] if bone_one != bone_two else [[(bone_one + s, 0.5), (bone_two + s, 0.5)] for _ in near]
            out.append({'points': p, 'tris': t, 'bones': [bone_one + s] * len(p), 'blend': blend})
        toes = [np.array(line, float) for line in FEET[s]]
        for one, two in zip(toes, toes[1:]):
            p, t, _ = _sheet(one, two, 0.96, 0.96, FOOT_EDGE)
            out.append({'points': p, 'tris': t, 'bones': [None] * len(p)})  # (held as the foot's skin beside it is)
    return out


def _lean(s, name):
    """A finger's middle line on the lean body, which its bones then carry."""
    import deep_one
    return _finger(deep_one.made(), s, name)


TRIS = 2 * (len(HANDS) + 2) * ALONG * ACROSS * 4
