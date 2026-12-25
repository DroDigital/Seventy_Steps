"""
What Cthulhu's head comes apart into when the Alert is driven through it (docs/creature_models/cthulhu.md; "There was a bursting as of an
exploding bladder, a slushy nastiness as of a cloven sunfish", and then "the scattered plasticity of that nameless sky-spawn was nebulously
recombining"): six great flaps of the mantle, hide without and raw within, each hinged at the mantle's foot on a bone and folding on a second.
They lie on the skin where it is whole and are nothing at all until the frame it goes (cthulhu_pose.py swells them from nothing); as they
open, the mantle under them caves in (`split`, cthulhu_morphs.py). Left +x, ahead +z; metres.
"""

from __future__ import annotations

import numpy as np

import cthulhu_flesh as flesh
import cthulhu_source as source
import one_skin

HEART = (0.0, 0.800, 0.135)  # the middle of the head, which the flaps are told from (the download's size)
AXIS = (0.0, 0.900, 0.435)  # the way they part from: up and ahead over the brow
COUNT = 6
FOOT, FOLD, TIP = 88.0, 48.0, 5.0  # degrees from that way: where a flap is hinged, where it folds, and where its point is
ROWS = (FOOT, 72.0, 58.0, 42.0, 24.0, TIP)
ACROSS = (-1.0, 0.0, 1.0)
PROUD = 0.10  # metres it lies off the skin
THICK = 0.34  # and how thick it is at its middle
TURN = 30.0  # degrees the first is turned round from straight aside


def _axes():
    a = np.array(AXIS) / np.linalg.norm(AXIS)
    x = np.array([1.0, 0.0, 0.0])
    return a, x, np.cross(a, x)


def _way(far, round_):
    a, x, y = _axes()
    far, round_ = np.radians(far), np.radians(round_)
    return np.cos(far)[..., None] * a + np.sin(far)[..., None] * (np.cos(round_)[..., None] * x + np.sin(round_)[..., None] * y)


def _reach(ways):
    """How far the skin is from the head's middle, each way."""
    def make():
        at = np.arange(0.4, 7.6, 0.1)
        p = source.grown(HEART) + ways.reshape(-1, 1, 3) * at[None, :, None]
        inside = flesh.off_body(p.reshape(-1, 3)).reshape(len(p), -1) < 0
        first = np.where(inside.all(1), len(at) - 1, (~inside).argmax(1))
        return [at[first].reshape(ways.shape[:-1])]
    return one_skin.kept(source.ID, 'petals', ('v2', HEART, AXIS, ROWS, TURN, COUNT, flesh.SHAPE, np.round(ways, 4).tolist()), make)[0]


def _grid():
    """Each flap's points on the skin: (COUNT, rows, across, 3), and the way each lies."""
    mid = TURN + 360.0 / COUNT * np.arange(COUNT)
    half = 180.0 / COUNT
    ragged = np.sin(np.arange(COUNT)[:, None] * 2.4 + np.arange(len(ROWS))[None] * 1.9)
    side = np.array(ACROSS)[None, None, :]
    round_ = mid[:, None, None] + side * half * (1.0 + 0.10 * ragged[:, :, None])
    far = np.array(ROWS)[None, :, None] + 0.0 * round_
    ways = _way(far, round_)
    r = _reach(ways)
    r = np.minimum(r, np.median(r, axis=(0, 2), keepdims=True) * 1.35)
    return source.grown(HEART) + ways * (r + PROUD)[..., None], ways


def joints():
    """{bone: (its joint, its end)}: two to a flap."""
    P, ways = _grid()
    out = {}
    fold = int(np.argmin(np.abs(np.array(ROWS) - FOLD)))
    for i in range(COUNT):
        out[f'petal{i}a'] = (P[i, 0, 1], P[i, fold, 1])
        out[f'petal{i}b'] = (P[i, fold, 1], P[i, -1, 1])
    return out


def hinge(i):
    """The axis flap `i` opens about: across its foot, so that a turn about it throws it outward."""
    P, ways = _grid()
    a = P[i, 0, 2] - P[i, 0, 0]
    a /= np.linalg.norm(a)
    out = np.cross(a, P[i, -1, 1] - P[i, 0, 1])
    return a if out @ ways[i, 2, 1] > 0 else -a


def pieces():
    out = []
    P, ways = _grid()
    rows, cols = len(ROWS), len(ACROSS)
    grid = np.array([t for r in range(rows - 1) for c in range(cols - 1) for t in
                     ((r * cols + c, r * cols + c + 1, (r + 1) * cols + c), (r * cols + c + 1, (r + 1) * cols + c + 1, (r + 1) * cols + c))])
    fold = int(np.argmin(np.abs(np.array(ROWS) - FOLD)))
    for i in range(COUNT):
        outer = P[i].reshape(-1, 3)
        deep = THICK * np.outer(np.sin(np.linspace(0.35, 3.0, rows)), 1.0 - np.abs(np.array(ACROSS)))
        inner = (P[i] - ways[i] * deep[..., None]).reshape(-1, 3)
        n = np.cross(outer[grid[:, 1]] - outer[grid[:, 0]], outer[grid[:, 2]] - outer[grid[:, 0]]).sum(0)
        t = grid if n @ ways[i, 2, 1] > 0 else grid[:, ::-1]
        run = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(P[i, :, 1], axis=0), axis=1))])
        wide = ((P[i] - P[i, :, 1:2]) ** 2).sum(-1) ** 0.5 * np.sign(np.array(ACROSS))
        flat = np.stack([wide, np.repeat(run[:, None], cols, 1)], -1).reshape(-1, 2)
        k = np.repeat(np.arange(rows), cols)
        a, b = f'petal{i}a', f'petal{i}b'
        bones = [a if r < fold else b for r in k]
        blend = [[(a, 0.5), (b, 0.5)] if r == fold else [] for r in k]
        for kind, p, tri in (('petal', outer, t), ('raw', inner, t[:, ::-1])):
            out.append({'kind': kind, 'points': p, 'tris': tri, 'bones': bones, 'blend': blend, 'uv': flat[tri], 'like': None})
    return out
