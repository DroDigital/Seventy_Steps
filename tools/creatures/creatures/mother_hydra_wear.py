"""
Mother Hydra's originals where they lie on her (tools/creatures/wear.py): the torso as grown, and the tentacle and the eel as her tendrils and her necks
were dressed in them (mother_hydra_pieces.py). "Prodigious bulging eyes that never closed": the balls are the generator's own, let up in mends/mother_hydra.py
with a wet light on each, and both alike keep a little light of their own, the wet of them most; the marks her painter laid lay on the one ball alone.
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree

import mother_hydra_body as torso
import mother_hydra_pieces as pieces
import mother_hydra_stalks as stalks
from wear_bodies import Body, whole
from wear_laid import MANY, original
from wear_lit import eyeballs
from wear_set import bent
from wear_source import Carried

OF = {'tendril': pieces.TENDRIL, 'neck': pieces.NECK}  # the work folder, its size as brought

BALLS = [((0.383, 8.910, 0.650), 0.21), ((-0.258, 8.935, 0.655), 0.21)]
_near = eyeballs(BALLS, 1.0)


def _wet(rgb, pos, way):
    """The ball, and not the red lids about it; the light that lies on it most."""
    pale = np.clip((rgb.min(1) - 0.36) / 0.18, 0.0, 1.0)
    glint = np.clip((rgb.min(1) - 0.82) / 0.08, 0.0, 1.0)
    return _near(rgb, pos, way) * (0.42 * pale + 0.48 * glint)


DROPPED = {'base': BALLS}
LIT = {'base': _wet}


CELL = (0.03, 3.0)  # metres down a neck and degrees about it: the steps in which its drawing out is measured
DRAWN = 1.6  # times as long as the neck's hide was drawn out at most places: there it shows

DEGREE = 0.009  # metres a degree about a neck takes on it


def _runs(on):
    """The runs of True down each column of a grid: for each cell of one, the first cell of its run and the last."""
    first, last = np.zeros(on.shape, int), np.zeros(on.shape, int)
    for c in range(on.shape[1]):
        edge = np.flatnonzero(np.diff(np.concatenate([[False], on[:, c], [False]]).astype(int)))
        for i, j in zip(edge[::2], edge[1::2]):
            first[i:j, c], last[i:j, c] = i, j - 1
    return first, last


def _longest(e, f, e2, f2):
    """How many times as long each triangle of the edges `e`, `f` is as one of the edges `e2`, `f2`, the way it was drawn out the most."""
    ee, ef, ff = (e * e).sum(1), (e * f).sum(1), (f * f).sum(1)
    was = np.stack([np.stack([ee, ef], 1), np.stack([ef, ff], 1)], 1) + 1e-12 * np.eye(2)
    now = np.stack([np.stack([(e2 * e2).sum(1), (e2 * f2).sum(1)], 1), np.stack([(e2 * f2).sum(1), (f2 * f2).sum(1)], 1)], 1)
    m = np.linalg.solve(was, now)
    half, whole = 0.5 * np.trace(m, axis1=1, axis2=2), np.linalg.det(m)
    return np.sqrt(np.maximum(half + np.sqrt(np.maximum(half ** 2 - whole, 0.0)), 1e-9))


def _outer(tube, s):
    """Which triangles of the eel as it lies straight are its hide, and not the inside of its mouth: they look away from the line down its middle."""
    q = np.stack([tube.x, tube.y, s], 1)
    a, b, c = q[tube.T].transpose(1, 0, 2)
    way, mid = np.cross(b - a, c - a), (a + b + c) / 3.0
    away = (way[:, :2] * mid[:, :2]).sum(1) / np.maximum(np.linalg.norm(way, axis=1) * np.linalg.norm(mid[:, :2], axis=1), 1e-12)
    return away * np.sign(np.median(away)) > 0.35


def _neck(p):
    """A neck in the eel's picture. The eel lay curled, and where it was straightened (tube_dress.py) a slanting ring of its hide, behind the head, was drawn
    out to four times its length, in long pale streaks. There the hide on either side of the ring is laid on over it, turned back at its edge as a hem is, so
    that it runs on unbroken there and meets near the head: most of it is the neck's, for the head's has its eyes and gills."""
    P, T, raw, tube = np.asarray(p['points'], float), np.asarray(p['tris'], int), np.asarray(p['src'], float), pieces.tube('neck')
    e, f = P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]
    flat = np.cross(e, f)
    area = np.linalg.norm(flat, axis=1)
    drawn_out = _longest(raw[T[:, 1]] - raw[T[:, 0]], raw[T[:, 2]] - raw[T[:, 0]], e, f)
    ways = np.zeros_like(P)
    for c in range(3):
        np.add.at(ways, T[:, c], flat)
    ways /= np.maximum(np.linalg.norm(ways, axis=1, keepdims=True), 1e-12)
    r = np.random.default_rng(3)
    who, share = r.choice(len(T), MANY, p=area / area.sum()), r.dirichlet(np.ones(3), MANY)
    at = lambda v: np.einsum('nk,nkd->nd', share, v[T[who]])  # noqa: E731
    long = float(np.linalg.norm(np.diff(stalks.joints(p['name']), axis=0), axis=1).sum())
    down = at(np.asarray(p['t'], float)[:, None])[:, 0] * long
    x, y = at(np.stack([tube.x, tube.y], 1)).T
    about, off = np.degrees(np.arctan2(y, x)) % 360.0, down - down.min()
    row, col = (off / CELL[0]).astype(int), (about / CELL[1]).astype(int) % int(360.0 / CELL[1])
    size = (row.max() + 1, int(360.0 / CELL[1]))
    ink = tube.colour(at(raw))
    hide = _outer(tube, tube.u * tube.length + tube.e)[who] & (ink[:, 0] - ink[:, 1] < 0.06) & (ink.max(1) < 0.75)  # (nor gums, nor eyes)
    cell = (row * size[1] + col)[hide]
    mean = lambda v: gaussian_filter(np.bincount(cell, v[hide], size[0] * size[1]).reshape(size), (2.0, 4.0), mode=('nearest', 'wrap'))  # noqa: E731
    grown = np.exp(mean(np.log(drawn_out)[who]) / np.maximum(mean(np.ones(MANY)), 1e-6))
    first, last = _runs(grown > DRAWN * np.median(grown))
    ring = hide & (last[row, col] > 0)
    low, high = (first[row, col] - 1) * CELL[0], (last[row, col] + 2) * CELL[0]
    to = np.where(off < 0.15 * low + 0.85 * high + 0.05 * np.sin(np.radians(5.0 * about)), 2.0 * low - off, 2.0 * high - off)
    clean, places = np.flatnonzero(hide & ~ring), at(raw)
    spread = lambda d, a: np.stack([d, a * DEGREE], 1)  # noqa: E731
    tree = cKDTree(np.concatenate([spread(off[clean], about[clean] + turn) for turn in (-360.0, 0.0, 360.0)]))
    places[ring] = places[clean[tree.query(spread(to, about)[ring], workers=-1)[1] % len(clean)]]
    return Carried(original(*pieces.NECK), at(P), at(ways), places)


def laid(mod, sk):
    dressed = [_neck(p) if p['kind'] == 'neck' else bent(OF['tendril'][0], p['src'], p['points'], p['tris'], OF['tendril'][1]) for p in pieces.pieces(sk)]
    return Body([whole(torso.made()), *dressed], mod.HEIGHT, apart=True)
