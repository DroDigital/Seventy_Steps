"""
What the star-spawn's skin does that no bone can do (tools/creatures/morphs.py): the four bands that crawl over its mantle and head while it
thinks (`spawn_dream`), each a set of ridges that swell and darken, the next a quarter of the way further on; the thinning of its left arm as
it pours itself down a joint of the paving (`spawn_reach`), and the swell that runs down that arm just before its end comes up; and the
bag gone slack as it dies.
"""

from __future__ import annotations

import numpy as np

import star_spawn_arms as arms
import star_spawn_flesh as flesh

BROW = np.array([0.0, 1.95, 0.95])  # where the bands run to
WAVE = 0.70  # metres from one ridge of a band to the next
RISE = 0.060  # how far a ridge stands out at its fullest
HEAD_SAGS = 0.55  # how much of the bag's fall the head has when it dies


def _held_by(bones, w, *starts):
    """How much of each point is held by the bones whose names begin so."""
    names = np.asarray(bones).astype(str)
    held = np.zeros(names.shape, bool)
    for s in starts:
        held |= np.char.startswith(names, s)
    return (np.asarray(w) * held).sum(1)


def _band(k):
    def morph(p, n, bones, w):
        r = np.linalg.norm((p - BROW) * [1.0, 0.92, 1.0], axis=1)
        ridge = np.maximum(0.0, np.cos(2.0 * np.pi * (r / WAVE + k / 4.0)))
        lids = _held_by(bones, w, 'eye', 'lid', 'beak', 'feel')
        near = np.clip((r - 0.18) / 0.35, 0.6, 1.0)
        return n * (RISE * ridge * near * np.clip(_held_by(bones, w, 'mantle', 'head', 'body') - lids, 0.0, 1.0))[:, None]
    return morph


def _on_arm(p, name):
    """Each point's place along an arm as it was made (0 its root, 1 its tip) and the way from its middle line out to it."""
    line = np.asarray(arms.rest(name), float)
    a, b = line[:-1], line[1:]
    d = b - a
    t = np.clip(np.einsum('nij,ij->ni', p[:, None] - a[None], d) / (d ** 2).sum(1), 0.0, 1.0)
    q = a[None] + t[..., None] * d[None]
    away = p[:, None] - q
    k = np.linalg.norm(away, axis=2).argmin(1)
    i = np.arange(len(p))
    return (k + t[i, k]) / len(d), away[i, k]


def _pour(p, n, bones, w):
    u, away = _on_arm(p, 'armL')
    k = np.clip((u - 0.22) / 0.30, 0.0, 1.0)
    return -away * (0.60 * k * k * (3.0 - 2.0 * k) * _held_by(bones, w, 'armL'))[:, None]


def _swell(at):
    def morph(p, n, bones, w):
        u, away = _on_arm(p, 'armL')
        return away * (0.42 * np.exp(-((u - at) / 0.055) ** 2) * _held_by(bones, w, 'armL'))[:, None]
    return morph


def _fall(q, k):
    """How far the points `q` come down as the bag empties, each by its share `k`: let down over the coil, spread to the sides and behind."""
    return np.stack([k * q[:, 0] * 0.30, -k * np.maximum(q[:, 1] - 1.30, 0.0) * 0.60, k * (q[:, 2] + 0.25) * 0.20], 1)


def eye_falls(s):
    """How far an eye goes down with the head as the bag empties: its joint's own way and its lids' (star_spawn.solve), for they turn."""
    return _fall(flesh.eye(s)[None], np.array([HEAD_SAGS]))[0]


def _sag(p, n, bones, w):
    """The bag with nothing in it, its skin in slack folds; the head half as much, the skin about each eye going down whole with it."""
    bag, head = _held_by(bones, w, 'mantle', 'siphon'), _held_by(bones, w, 'head')
    fold = np.cos(9.0 * p[:, 0] + 2.0 * np.sin(3.0 * p[:, 2])) * np.clip(p[:, 1] - 1.30, 0.0, 1.0)
    out = _fall(p, np.clip(bag + HEAD_SAGS * head, 0.0, 1.0)) + np.outer(0.05 * bag * fold, [0.0, 1.0, 0.0])
    for s in 'LR':
        near = np.clip(1.0 - (np.linalg.norm(p - flesh.eye(s), axis=1) - flesh.BALL - 0.05) / 0.22, 0.0, 1.0)
        near = near * near * (3.0 - 2.0 * near) * np.clip(bag + head, 0.0, 1.0)
        out += near[:, None] * (eye_falls(s) - out)
    return out * (1.0 - _held_by(bones, w, 'eye', 'lid'))[:, None]


MORPHS = {**{f'band{k}': _band(k) for k in range(4)}, 'pour': _pour, 'sag': _sag, **{f'swell{k}': _swell(at) for k, at in enumerate((0.13, 0.23, 0.33))}}
SHADES = {f'band{k}': 1.9 for k in range(4)}  # how dark each makes the skin at its fullest (past one: a ridge is dark across half its breadth, a band and no mere shadow on a mottled hide)
