"""
What Cthulhu's skin does that no bone can do (tools/creatures/morphs.py): the mantle caved into a crater when it bursts (`split`), under the
flaps thrown out of it (cthulhu_burst.py); the mantle and the throat blown up tight, as before he calls and before he bursts (`swell`); the
webs of his wings filled as they beat (`billow`), and the skin behind the last finger gathered in to it as they fold (`tuck`). Left +x, ahead +z; metres.
"""

from __future__ import annotations

import numpy as np

import cthulhu_burst as burst
import cthulhu_source as source
import cthulhu_wings as wings
from region_skin import smooth

RIM = (86.0, 50.0)  # degrees from the way the mantle parts: where the crater begins, and from where it is as deep as it goes
DEEP = 0.80  # how much of the way in to the head's middle its floor is
BLOWN = 0.95  # metres the mantle stands out blown tight
FULL = 1.6  # metres a web stands out of its plane at its fullest
TUCKED = 0.86  # how much of its way to the last finger the skin behind it is drawn as the wing is folded


def _held(bones, w, *starts):
    """How much of each point is held by the bones whose names begin so."""
    names = np.asarray(bones).astype(str)
    held = np.zeros(names.shape, bool)
    for s in starts:
        held |= np.char.startswith(names, s)
    return (np.asarray(w) * held).sum(1)


def _from_heart(p):
    d = p - source.grown(burst.HEART)
    r = np.linalg.norm(d, axis=1)
    a = burst._axes()[0]
    return d, r, np.degrees(np.arccos(np.clip((d @ a) / np.maximum(r, 1e-6), -1.0, 1.0)))


def _split(p, n, bones, w):
    d, r, far = _from_heart(p)
    ragged = 7.0 * np.sin(np.arctan2(d[:, 0], d[:, 2]) * 5.0 + 0.7) + 4.0 * np.sin(np.arctan2(d[:, 0], d[:, 2]) * 11.0)
    k = smooth(RIM[0], RIM[1], far + ragged) * (r < 6.5) * np.clip(_held(bones, w, 'mantle', 'head', 'neck', 'chest') - _held(bones, w, 'petal', 'eye', 'lid', 'feeler', 'weed'), 0.0, 1.0)
    return -d * (DEEP * k)[:, None]


def _swell(p, n, bones, w):
    d, r, far = _from_heart(p)
    mantle = smooth(118.0, 60.0, far) * _held(bones, w, 'mantle', 'head', 'neck', 'chest', 'petal')
    u = p / source.S - [0.0, 0.0, source.AHEAD]
    throat = smooth(0.62, 0.66, u[:, 1]) * smooth(0.715, 0.69, u[:, 1]) * smooth(0.04, 0.09, u[:, 2]) * smooth(0.14, 0.11, u[:, 2])
    still = _held(bones, w, 'eye', 'lid', 'feeler', 'weed', 'wing')
    return n * ((BLOWN * mantle + 0.7 * throat) * np.clip(1.0 - still, 0.0, 1.0))[:, None]


def _on_picture(p, m):
    """Where points of a wing lie on its picture (`m`: 1 his left, -1 his right)."""
    a = np.radians(wings.SWEPT)
    q = p * [m, 1.0, 1.0] - source.grown(wings.ROOT)
    return np.stack([(q[:, 0] * np.cos(a) - q[:, 2] * np.sin(a)) / wings.PIXEL + wings.ROOT_AT[0], -q[:, 1] / wings.PIXEL + wings.ROOT_AT[1]], 1)


def _tuck(p, n, bones, w):
    out = np.zeros_like(p)
    a = np.radians(wings.SWEPT)
    line, _ = wings._line(3)
    for s, m in (('L', 1.0), ('R', -1.0)):
        last = _held(bones, w, f'wing{s}4')
        of = np.flatnonzero(last > 1e-3)
        if not len(of):
            continue
        at = _on_picture(p[of], m)
        far = np.stack([wings._segment(at, x, y)[0] for x, y in zip(line[:-1], line[1:])], 1)
        near = np.stack([np.asarray(x) + wings._segment(at, x, y)[1][:, None] * (np.asarray(y) - x) for x, y in zip(line[:-1], line[1:])], 1)
        go = (near[np.arange(len(of)), far.argmin(1)] - at) * (TUCKED * last[of] * wings._beyond(at, 3))[:, None] * wings.PIXEL
        out[of] = go[:, :1] * np.array([np.cos(a) * m, 0.0, -np.sin(a)]) - go[:, 1:] * np.array([0.0, 1.0, 0.0])
    return out


def _billow(p, n, bones, w):
    out = np.zeros_like(p)
    a = np.radians(wings.SWEPT)
    for s, m in (('L', 1.0), ('R', -1.0)):
        of = np.flatnonzero(_held(bones, w, f'wing{s}') > 0.5)
        if not len(of):
            continue
        at = _on_picture(p[of], m)
        far = np.min([wings._on_finger(at, i)[0] for i in range(4)] + [wings._segment(at, x, y)[0] for x, y in zip(wings.ARM[:-1], wings.ARM[1:])], 0) * wings.PIXEL
        out[of] = (FULL * smooth(0.25, 3.2, far))[:, None] * np.array([np.sin(a) * m, 0.0, np.cos(a)])
    return out


MORPHS = {'split': _split, 'swell': _swell, 'billow': _billow, 'tuck': _tuck}
SHADES = {'split': 1.5}  # (the crater's floor is dark and wet)
