"""
How the robed High Priest's robe hangs (docs/creature_models/high_priest.md; Phase 16c, 2026-12-22): where each joint of its ring
(high_priest_body.py: twelve columns, five heights and the hem) lies on one frame, and how each is turned. The silk has no life but
what is under it, so every place is worked out from that, and a clip keys only what is under it:

- it hangs from the trunk, each height from the bones of the trunk nearest it, the hem from the floor;
- `breath` fills it; `bulA` and `bulB` (angle round him, height, how far out) are what goes round beneath it; a pad set down pushes the
  hem out where it stands;
- `ripple` (metres, degrees) runs along the hem from before backward as it goes; `swirl` turns the lower silk behind the upper, `flare`
  throws it out, `drag` (left, ahead) leaves the hem behind him;
- `sink` lets him down: first his skirts go, out and down over the floor, and what is above his waist sits whole upon them, lower; past
  the half that goes too, and all of it is one heap, highest in its middle, with a few soft folds in it and no inner side showing;
- `slide` slips the upper half down round what rises out of it (the change of phase).

The two lowest joints of a column are the skirt the game swings, so their lengths are kept: a column let down stands out at its knee.
All in the frame of `root`, metres, degrees.
"""

from __future__ import annotations

import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..'))
import high_priest_body as body  # noqa: E402
import high_priest_robed_silk as silk  # noqa: E402
from region_skin import smooth  # noqa: E402

N = body.COLUMNS
REST = np.array([[body.ring(row, k) for k in range(N)] for row in range(6)])  # (6, 12, 3): five joints and the hem
LONG = np.linalg.norm(np.diff(REST, axis=0), axis=2)  # (5, 12)
AXIS = np.array([silk.AXIS[0], 0.0, silk.AXIS[1]])
TURN = np.array([body.angle(k) for k in range(N)])
OUT = np.stack([np.sin(TURN), np.zeros(N), np.cos(TURN)], 1)  # each column's way out from the middle
FAR = np.array(body.RADII)
CARRY = (  # what each height hangs from
    (('chest', 0.8), ('neck', 0.2)),
    (('chest', 0.35), ('spine', 0.65)),
    (('spine', 0.4), ('hips', 0.6)),
    (('hips', 0.75), ('root', 0.25)),
    (('hips', 0.3), ('root', 0.7)),
    (('root', 1.0),),
)
BREATH = np.array([0.030, 0.045, 0.040, 0.020, 0.006, 0.0])  # metres out at a full breath, by height
SWIRL = np.array([0.0, 0.12, 0.32, 0.58, 0.82, 1.0])
FLARE = np.array([0.0, 0.06, 0.24, 0.55, 0.85, 1.0])
LIFT = np.array([0.0, 0.0, 0.03, 0.10, 0.22, 0.40])  # how much of a flare the silk rises by
RIPPLE = np.array([0.0, 0.10, 0.35, 0.70, 1.0, 1.0])
DRAG = np.array([0.0, 0.0, 0.10, 0.34, 0.70, 1.0])
WAIST = 1.05  # metres: what is above this goes down whole until he has sunk by EASE of the way,
EASE = 0.62
SAT = 0.56  # and by then the waist is so much of its height lower
SPREAD = np.array([0.0, 0.01, 0.04, 0.10, 0.25, 0.32])  # how far out his skirts lie by then
POOL = ((0.13, 0.28), (0.33, 0.26), (0.47, 0.215), (0.57, 0.165), (0.80, 0.10), (0.985, 0.04))  # let down altogether: how far out, how high
FOLD_OUT = np.array([0.02, 0.05, 0.06, 0.05, 0.07, 0.07])  # a few big folds in it: metres out and in,
FOLD_UP = np.array([0.015, 0.03, 0.035, 0.03, 0.02, 0.0])  # and up and down
FLAT = 0.48  # how much of the silk's own relief is left where it lies flat
SLID = ((0.49, 0.66), (0.73, 0.62), (0.69, 0.55))  # slipped down round the haunches: the three upper joints, how far out, how high behind (lower before)


def _folds(seed):
    """Where a few big folds stand in and out round the ring, joint by joint: about -1..1, (6, 12)."""
    v = np.random.default_rng(seed).normal(size=(6, N))
    v = 0.5 * v + 0.25 * (np.roll(v, 1, 1) + np.roll(v, -1, 1))
    v[1:] = 0.7 * v[1:] + 0.3 * v[:-1]
    v -= v.mean(1, keepdims=True)
    return v / np.abs(v).max(1, keepdims=True)


_out, _up = _folds(11), _folds(5)


def let_down(sink):
    """How far his skirts have gone, and how far the rest: both nought to one."""
    return float(np.sin(np.pi / 2 * min(sink / EASE, 1.0))), float(smooth(0.5, 1.0, sink))


def lowered(y, sink, low):
    """How high what stands at `y` comes to be as he goes down; `low`: where it lies in the heap."""
    if sink <= 0.0:
        return y
    skirts, rest = let_down(sink)
    waist = WAIST * (1.0 - SAT * skirts)
    sat = np.where(np.asarray(y) < WAIST, np.asarray(y) * waist / WAIST, waist + np.asarray(y) - WAIST)
    return sat + (low - sat) * rest


def carried(at, holds, trunk):
    """Points as the trunk's bones carry them: `trunk` {bone: (turn (3, 3), place, where it is with nothing turned)}."""
    out = np.zeros_like(at)
    for bone, share in holds:
        turn, place, still = trunk[bone]
        out += share * ((at - still) @ turn.T + place)
    return out


def _bulge(spot, wide_angle=0.62, wide_height=0.24):
    """How much each joint feels a thing under the silk at (angle in degrees, height)."""
    away = (TURN - np.radians(spot[0]) + np.pi) % (2 * np.pi) - np.pi
    height = np.array(body.HEIGHTS)[:, None] - spot[1]
    return np.exp(-(away[None] / wide_angle) ** 2 - (height / wide_height) ** 2)


def laid(ch, trunk, pads):
    """Where the ring's joints and the hem lie: (6, 12, 3). `pads`: the places of what treads under it."""
    sink = float(ch.v('sink', 0.0))
    skirts, rest = let_down(sink)
    at = np.array(REST)
    for row, (_, low) in enumerate(POOL):
        at[row, :, 1] = lowered(REST[row, :, 1], sink, low)
    j = np.stack([carried(at[row], CARRY[row], trunk) for row in range(6)])
    out = np.zeros((6, N))
    out += BREATH[:, None] * float(ch.v('breath', 0.0)) * (1.0 - 0.75 * rest)
    for name in ('bulA', 'bulB'):
        spot = ch.v(name)
        if spot[2]:
            out += _bulge(spot) * spot[2]
    size, phase = ch.v('ripple', (0.0, 0.0))[:2]
    behind = np.abs((TURN + np.pi) % (2 * np.pi) - np.pi)
    out += RIPPLE[:, None] * size * np.sin(np.radians(phase) - 2.2 * behind)[None]
    j = j + (out * (1.0 - rest))[..., None] * OUT[None]
    j[..., 1] += out * rest  # (what lies flat is pushed up)
    flare = float(ch.v('flare', 0.0))
    j = j + (FLARE * flare)[:, None, None] * OUT[None]
    j[..., 1] += LIFT[:, None] * abs(flare)
    drag = ch.v('drag', (0.0, 0.0))
    j[..., 0] += DRAG[:, None] * drag[0]
    j[..., 2] += DRAG[:, None] * drag[1]
    turn = np.radians(float(ch.v('swirl', 0.0))) * SWIRL
    c, s = np.cos(turn)[:, None], np.sin(turn)[:, None]
    x, z = j[..., 0] - AXIS[0], j[..., 2] - AXIS[2]
    j[..., 0], j[..., 2] = AXIS[0] + c * x + s * z, AXIS[2] - s * x + c * z
    j = _pushed(j, pads)
    if sink > 0.0:
        j = _heaped(j, sink, ch.v('pool_at', (0.0, 0.0)))
    slide = float(ch.v('slide', 0.0))
    if slide > 0.0:
        j = _slid(j, slide)
    return _kept(j, smooth(0.35, 0.9, sink))


def _pushed(j, pads):
    """The hem thrust out where a pad stands under it."""
    for at in pads:
        way = at - AXIS
        far = np.hypot(way[0], way[2]) + 0.17
        a = np.arctan2(way[0], way[2])
        near = np.exp(-(((TURN - a + np.pi) % (2 * np.pi) - np.pi) / 0.42) ** 2)
        for row, share in ((5, 1.0), (4, 0.8), (3, 0.3)):
            here = np.hypot(j[row, :, 0] - AXIS[0], j[row, :, 2] - AXIS[2])
            j[row] += (np.maximum(far - here, 0.0) * near * share)[:, None] * OUT
    return j


def _heaped(j, sink, at):
    """The silk let down: its skirts out over the floor, then all of it a heap; the air in it puffs it out at the half."""
    skirts, rest = let_down(sink)
    for row, (far, _) in enumerate(POOL):
        x, z = j[row, :, 0] - AXIS[0], j[row, :, 2] - AXIS[2]
        r = np.maximum(np.hypot(x, z), 1e-6)
        to = r + SPREAD[row] * skirts + 0.05 * np.sin(np.pi * sink) * RIPPLE[row]
        to = to + (far * (0.6 + 0.4 * FAR[5] / FAR[5].mean()) - to) * rest  # (the heap keeps something of the hem's own outline)
        to = to + FOLD_OUT[row] * _out[row] * (0.45 * skirts + 0.55 * rest)
        j[row, :, 0], j[row, :, 2] = AXIS[0] + x * to / r + at[0] * sink, AXIS[2] + z * to / r + at[1] * sink
        j[row, :, 1] += FOLD_UP[row] * _up[row] * (0.4 * skirts + 0.6 * rest)
    return j


def drawn(ch):
    """How the ring's silk is flattened where it lies: along the rest pose's axes."""
    rest = let_down(float(ch.v('sink', 0.0)))[1]
    thin = 1.0 - (1.0 - FLAT) * rest
    return np.array([thin, 1.0, thin])


def _slid(j, slide):
    """The upper half slipped down round the haunches, the lowest of it first."""
    for row, (far, high) in enumerate(SLID):
        t = smooth(0.0, 1.0, np.clip(slide * 1.35 - 0.12 * row, 0.0, 1.0))
        low = (1.0 + np.cos(TURN)) * 0.05  # (lower before)
        place = AXIS + OUT * (far * FAR[3] / FAR[3].mean())[:, None]
        place[:, 1] = high - low
        belly = 0.16 * np.sin(np.pi * t)  # out over what is wider than the neck it was tied at
        j[row] = j[row] + (place - j[row]) * t + OUT * belly
    return j


def _kept(j, loose=0.0):
    """The skirt's two lengths kept: the hem where it lies, the knee thrown out where the column is let down (`loose`: where the fold
    has been laid, for silk with nothing in it)."""
    top, hem, fold = j[3], j[5], j[4]
    a, b = LONG[3], LONG[4]
    d = hem - top
    far = np.linalg.norm(d, axis=1)
    reach = np.clip(far, np.abs(a - b) + 1e-3, (a + b) * 0.9995)
    way = d / np.maximum(far, 1e-6)[:, None]
    along = (a * a - b * b + reach * reach) / (2.0 * reach)
    off = np.sqrt(np.maximum(a * a - along * along, 0.0))
    pole = OUT + np.array([0.0, 0.35, 0.0])
    pole = pole - (pole * way).sum(1, keepdims=True) * way
    pole /= np.maximum(np.linalg.norm(pole, axis=1, keepdims=True), 1e-6)
    j = np.array(j)
    knee = top + way * along[:, None] + pole * off[:, None]
    knee = knee + (fold - knee) * loose
    knee[:, 1] = np.maximum(knee[:, 1], 0.02)
    j[4] = top + (knee - top) / np.maximum(np.linalg.norm(knee - top, axis=1, keepdims=True), 1e-6) * a[:, None]
    j[4, :, 1] = np.maximum(j[4, :, 1], 0.02)
    lower = top + way * reach[:, None] - j[4]
    lower[:, 1] = np.maximum(lower[:, 1], 0.012 - j[4, :, 1])
    j[5] = j[4] + lower / np.maximum(np.linalg.norm(lower, axis=1, keepdims=True), 1e-6) * b[:, None]
    j[5, :, 1] = np.maximum(j[5, :, 1], 0.012)
    return j


def _frames(j):
    """Each joint's own axes as columns (along the ring, down the silk, out of it): (5, 12, 3, 3)."""
    seg = np.diff(j, axis=0)
    seg = seg / np.maximum(np.linalg.norm(seg, axis=2, keepdims=True), 1e-9)
    down = np.array(seg)
    for row in (1, 2):
        down[row] = seg[row - 1] + seg[row]
    down /= np.maximum(np.linalg.norm(down, axis=2, keepdims=True), 1e-9)
    along = np.roll(j[:5], -1, axis=1) - np.roll(j[:5], 1, axis=1)
    out = np.cross(along, down)
    size = np.linalg.norm(out, axis=2, keepdims=True)
    out = np.where(size > 1e-6, out / np.maximum(size, 1e-6), OUT[None])
    along = np.cross(down, out)
    return np.stack([along, down, out], -1)


_rest = _frames(REST)


def turned(j):
    """Each joint's turn from its rest: (5, 12, 3, 3)."""
    return np.einsum('rkij,rklj->rkil', _frames(j), _rest)


def spot(at, j, turns, size):
    """Where a rest point of the robe is carried, and the turn of the silk there (`size`: `drawn`)."""
    place, turn = np.zeros(3), np.zeros((3, 3))
    for bone, share in body.ring_shares(np.asarray(at)[None]).items():
        row, k = body.ROWS.index(bone[:-2]), int(bone[-2:])
        place += share[0] * (j[row, k] + turns[row, k] @ ((np.asarray(at) - REST[row, k]) * size))
        turn += share[0] * turns[row, k]
    u, _, v = np.linalg.svd(turn)
    return place, u @ np.diag([1.0, 1.0, np.linalg.det(u @ v)]) @ v
