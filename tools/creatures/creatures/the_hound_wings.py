"""
The Hound's wings, made by hand on the finished body (the_hound.extras): "those ... web-wings" of the tale, a bat's, as the painting
raises them from the shoulders. Each wing: the arm's two bones and three fingers as thin closed tubes, a hooked thumb-claw at the wrist,
and the web, two-sided, stretched from the arm and between the fingers back to the flank, its trailing edge scalloped between the
fingers' tips. Every point rides one bone: the web's points the finger (or the arm) they lie nearest, its root on the back the spine's.
"""

from __future__ import annotations

import numpy as np

import the_hound as body


def _outward(pts, tris):
    centre = pts.mean(0)
    out = []
    for a, b, c in tris:
        nrm = np.cross(pts[b] - pts[a], pts[c] - pts[a])
        out.append((a, b, c) if nrm @ (pts[[a, b, c]].mean(0) - centre) >= 0 else (a, c, b))
    return np.array(out)


def _tube(a, b, ra, rb, bone, sides=5):
    """A closed tube from a to b on one bone."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = (b - a) / np.linalg.norm(b - a)
    e = np.cross(d, [0.0, 1.0, 0.0] if abs(d[1]) < 0.9 else [1.0, 0.0, 0.0])
    e /= np.linalg.norm(e)
    f = np.cross(d, e)
    ring = [np.cos(t) * e + np.sin(t) * f for t in np.linspace(0, 2 * np.pi, sides, endpoint=False)]
    pts = np.array([a + r * ra for r in ring] + [b + r * rb for r in ring] + [a - d * ra * 0.5, b + d * rb * 0.5])
    tris = []
    for i in range(sides):
        j = (i + 1) % sides
        tris += [(i, j, sides + j), (i, sides + j, sides + i), (2 * sides, j, i), (2 * sides + 1, sides + i, sides + j)]
    return {'points': pts, 'tris': _outward(pts, tris), 'bones': [bone] * len(pts)}


def _web(s):
    """The web of one wing: strips between each finger and the next, and between the last finger and the arm and back (the inner
    panel, from the wrist along the arm to the shoulder and down the back to the flank); the trailing edge scalloped between the tips;
    two-sided, each side on points of its own (as the coat's skirts)."""
    f = (lambda p: np.asarray(p, float)) if s == 'L' else (lambda p: np.asarray(body.mx(p), float))
    root, elb, wrist, flank = f(body.WROOT), f(body.WELB), f(body.WWRIST), f(body.FLANK)
    n = 6  # points along each spoke from the wrist
    spokes = [([wrist + (f(t) - wrist) * (i / n) for i in range(1, n + 1)], [f'wing{s}{3 + k}'] * n) for k, t in enumerate(body.TIPS)]
    line = [wrist, elb, root + [0.0, 0.025, -0.02], flank]  # the inner panel's edge: along the arm to the shoulder, down the back
    owners = [f'wing{s}2', f'wing{s}1', 'chest', 'spine']
    run = np.concatenate([[0.0], np.cumsum([np.linalg.norm(q - p) for p, q in zip(line, line[1:])])])
    inner, bones = [], []
    for i in range(1, n + 1):  # n points along it at even steps, each riding the bone of the corner it lies nearest
        d = run[-1] * i / n
        j = min(int(np.searchsorted(run, d, side='right')) - 1, len(line) - 2)
        q = line[j] + (line[j + 1] - line[j]) * (d - run[j]) / (run[j + 1] - run[j])
        inner.append(q)
        bones.append(owners[int(np.argmin([np.linalg.norm(q - c) for c in line[1:]])) + 0] if i > 1 else f'wing{s}2')
    spokes.append((inner, bones))
    pts, names, tris = [f(body.WWRIST)], [f'wing{s}2'], []

    def add(p, b):
        pts.append(np.asarray(p, float))
        names.append(b)
        return len(pts) - 1

    rows = [[0] + [add(p, b) for p, b in zip(line, bones)] for line, bones in spokes]
    for ia, ib in zip(rows, rows[1:]):
        tris.append((ia[0], ia[1], ib[1]))
        for i in range(1, n):
            tris += [(ia[i], ia[i + 1], ib[i]), (ia[i + 1], ib[i + 1], ib[i])]
        ta, tb = pts[ia[n]], pts[ib[n]]  # the trailing edge between two tips, scalloped in toward the wrist
        mid = (ta + tb) / 2 + (wrist - (ta + tb) / 2) * 0.2
        sc = add(mid, names[ia[n]] if np.linalg.norm(mid - ta) <= np.linalg.norm(mid - tb) else names[ib[n]])
        tris.append((ia[n], sc, ib[n]))
    pts = np.array(pts)
    tris = np.array(tris)
    up = np.cross(pts[tris[:, 1]] - pts[tris[:, 0]], pts[tris[:, 2]] - pts[tris[:, 0]]).sum(0)
    up /= np.linalg.norm(up)
    a, b = pts + up * 0.002, pts - up * 0.002
    return {'points': np.concatenate([a, b]), 'tris': np.concatenate([tris, tris[:, ::-1] + len(pts)]), 'bones': names + names}


def _bones(s):
    f = (lambda p: np.asarray(p, float)) if s == 'L' else (lambda p: np.asarray(body.mx(p), float))
    root, elb, wrist = f(body.WROOT), f(body.WELB), f(body.WWRIST)
    out = [_tube(root + (elb - root) * 0.25, elb, 0.022, 0.018, f'wing{s}1'), _tube(elb, wrist, 0.018, 0.013, f'wing{s}2')]
    for k, tip in enumerate(body.TIPS):
        out.append(_tube(wrist, f(tip), 0.011, 0.004, f'wing{s}{3 + k}', sides=4))
    out.append(_tube(wrist, wrist + f((0.02, 0.07, 0.07)), 0.014, 0.003, f'wing{s}2', sides=4))  # the thumb's hooked claw
    return out


def meshes():
    return [m for s in 'LR' for m in (_web(s), *_bones(s))]
