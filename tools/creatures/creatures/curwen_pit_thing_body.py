"""
The Thing in Curwen's Pits: its body as generated and as changed by hand, and its skin's weights (the sheet:
docs/creature_models/curwen_pit_thing.md). Tripo AI made it from the sheet's words (2026-12-08, the sheet has the prompt and the task):
tripo_body.py brought the download to build/curwen_pit_thing/body.npz unrigged, its face turned to +z. Tripo made a crouched, lumpy,
two-armed thing with a face; the hand changes make it the sheet's: its two round eyes pressed back into the hide (their balls are flat
there, and the picture's two eyes lie on them since 2026-12-28; the three smaller ones once painted where eyes should not be are let go),
its left shoulder raised and its left forearm drawn out to the long limb, its right shoulder sunk and its right hand shrunk to the half-made
one; then the whole tipped back so its mouth gapes upward, moved so its trunk stands over the well's middle and sunk so that it shows from
the well's mouth to its chest. Its third limb is its own right leg once more, dwarfed (curwen_pit_thing_stump.py). Its skeleton is ours
(curwen_pit_thing.py): a short spine, the lower jaw, the two arms' chains; each point is weighted where it lies as made, before the changes,
so the weights follow the body's own parts.
"""

from __future__ import annotations

import numpy as np

import tripo

MADE = 0.911  # the body's height as downloaded
GROWN = 2.3  # its height as made, crouched (the capsule 1.68 m high and 0.86 m round; the trunk about 1.4 m through)
K = GROWN / MADE
TILT = 38.0  # degrees it is tipped back, the face turned up: the mouth gapes up out of the well
PIVOT = np.array([0.0, 0.3, 0.0]) * K  # what it is tipped about (as made)
DZ = 0.32  # metres it is then moved forward, so that its trunk stands over the well's middle
SINK = 0.68  # and down, so it shows from the well's mouth to its chest (as carried)
RISE = 0.72  # but its rest pose, never drawn, stands that much higher, all of it above the floor (check.py): the carried pose lets it
# down into the well (curwen_pit_thing.SUNK), and its entity's `model.over` allows the rest pose's height

EYES = ((-0.08, 0.71), (0.11, 0.72))  # Tripo's two eyes (x, y as made), on the face's front
EYE_R = 0.048  # their size, as made
LONG = {'shoulder': (0.27, 0.56, -0.14), 'elbow': (0.36, 0.38, -0.16), 'wrist': (0.44, 0.26, -0.05), 'tip': (0.45, 0.11, -0.02)}  # its left arm, as made
HAND = {'shoulder': (-0.29, 0.56, -0.10), 'elbow': (-0.37, 0.42, -0.14), 'wrist': (-0.42, 0.24, 0.0), 'tip': (-0.43, 0.03, 0.03)}  # its right
STRETCH = 1.9  # the long limb's forearm and hand drawn out so far
SHRINK = 0.55  # the half-made hand shrunk so far toward its wrist
RAISE = 0.06  # the left shoulder raised (as made)
SNUG = 0.3  # how much its haunches are drawn in
_BODY = []


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def arm(p, side):
    """How much each point (as made) is of the arm on `side` (+1 its left, -1 its right): 0 or 1, eased at the armpit."""
    ax = p[:, 0] * side
    foot = _smooth(0.07, 0.1, p[:, 1]) if side > 0 else 1.0  # (its left foot's toes reach out under the hand)
    return np.maximum(_smooth(0.32, 0.35, ax), _smooth(0.24, 0.27, ax) * _smooth(0.28, 0.32, p[:, 1])) * (p[:, 1] < 0.6) * foot


def _press_eyes(p):
    for ex, ey in EYES:
        dxy = np.hypot(p[:, 0] - ex, p[:, 1] - ey)
        front = p[:, 2] > 0.12
        ring = front & (dxy > EYE_R) & (dxy < EYE_R * 1.4)
        cheek = float(np.median(p[ring, 2]))
        t = _smooth(EYE_R * 1.15, EYE_R * 0.6, dxy) * front
        p[:, 2] -= t * np.maximum(p[:, 2] - cheek + 0.004, 0.0)
    return p


def _draw_out(p, j, s, k):
    """The arm `j` past its elbow drawn out (s > 1) or in (s < 1) along its own line, by share `k` of each point."""
    e, tip = np.asarray(j['elbow'], float), np.asarray(j['tip'], float)
    u = (tip - e) / np.linalg.norm(tip - e)
    t = (p - e) @ u
    go = _smooth(0.0, 0.06, t) * np.maximum(t, 0.0) * (s - 1.0) * k
    return p + u * go[:, None]


def _shrink_hand(p, k):
    w = np.asarray(HAND['wrist'], float)
    share = k * _smooth(0.27, 0.22, p[:, 1])
    return p + (w - p) * (share * (1.0 - SHRINK))[:, None]


def hand(p, eyes=True):
    """The hand changes on points as made (metres as made, not grown): returns them changed (`eyes`: the body's, not a joint)."""
    p = _press_eyes(p.copy()) if eyes else p.copy()
    left, right = arm(p, 1.0), arm(p, -1.0)
    draw = SNUG * _smooth(0.34, 0.16, p[:, 1]) * (1.0 - np.maximum(left, right))  # its haunches, always down in the well, drawn in to fit it
    p[:, [0, 2]] -= (p[:, [0, 2]] - [0.0, -0.06]) * draw[:, None]
    p = _draw_out(p, LONG, STRETCH, left)
    p = _shrink_hand(p, right)
    up = _smooth(0.12, 0.27, p[:, 0]) * np.maximum(left, _smooth(0.3, 0.46, p[:, 1]) * _smooth(0.92, 0.7, p[:, 1]))
    p[:, 1] += RAISE * up
    sunk = _smooth(-0.16, -0.27, p[:, 0]) * _smooth(0.42, 0.5, p[:, 1]) * (1.0 - right)
    p[:, 0] += 0.035 * sunk
    p[:, 1] -= 0.025 * sunk
    return p


def place(p, eyes=False):
    """Points as made, changed by hand, grown, tipped back, moved forward and sunk: where they are in the model."""
    q = hand(np.asarray(p, float).reshape(-1, 3), eyes) * K - PIVOT
    a = np.radians(TILT)
    y = q[:, 1] * np.cos(a) + q[:, 2] * np.sin(a)
    z = -q[:, 1] * np.sin(a) + q[:, 2] * np.cos(a)
    return np.stack([q[:, 0], y, z], 1) + PIVOT + [0.0, RISE - SINK, DZ]


def made():
    """The body as made and placed (built once). `raw` keeps its points as downloaded, for the weights."""
    if not _BODY:
        b = tripo.Body('curwen_pit_thing', MADE)  # (as downloaded: its own height)
        b.raw = b.P.copy()
        b.P = place(b.P, eyes=True)
        b.k = K
        _BODY.append(b)
    return _BODY[0]


def mesh():
    """The mesh build.py collapses: the body's, its texture seams welded."""
    return made().welded()


def _segment(p, a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((p - a) @ d) / max(d @ d, 1e-12), 0.0, 1.0)
    return np.linalg.norm(p - (a + t[:, None] * d), axis=1)


def weights(names, segs):
    """Each point's weights over `names` (N, B): the trunk's by its height as it stands, the limbs' and the jaw's read where each point
    lies as made. `segs`: bone -> (head, tail) as made."""
    p = made().raw
    col = {n: i for i, n in enumerate(names)}
    w = np.zeros((len(p), len(names)))
    trunk = {'pith': (-1.0, 0.02, 0.15), 'hulk': (0.02, 0.6, 0.12), 'crown': (0.6, 9.0, 0.12)}  # by height as it stands (placed: level
    # bands, so the crown's skin is all above the well's lip, tipped back as the body is): from, to, ease
    y = made().P[:, 1] - RISE
    for n, (lo, hi, ease) in trunk.items():
        w[:, col[n]] = _smooth(lo - ease, lo + ease, y) * _smooth(hi + ease, hi - ease, y) if lo > -1 else _smooth(hi + ease, hi - ease, y)
    w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
    for side, bones in ((1.0, [n for n in names if n.startswith('long')]), (-1.0, [n for n in names if n.startswith('hand')])):
        a = arm(p, side)
        on = a > 0
        d = np.stack([_segment(p[on], *segs[b]) for b in bones + ['hulk']], 1)
        k = np.exp(-((d - d.min(1, keepdims=True)) / 0.035) ** 2)
        k /= k.sum(1, keepdims=True)
        w[on] *= (1.0 - a[on])[:, None]
        for j, b in enumerate(bones + ['hulk']):
            w[on, col[b]] += a[on] * k[:, j]
    jaw = _jaw(p)
    for f in ('crown', 'hulk'):
        moved = w[:, col[f]] * jaw
        w[:, col[f]] -= moved
        w[:, col['maw']] += moved
    return w / w.sum(1, keepdims=True)


MOUTH = (0.0, 0.585, 0.3)  # the mouth's middle, as made: between the upper teeth (y 0.635) and the lower (0.53)
HINGE = (0.0, 0.58, 0.12)  # where the lower jaw turns, as made


def _jaw(p):
    """The lower jaw and its teeth: under the gape's line, forward of the hinge, within the cheeks."""
    line = np.interp(p[:, 2], [0.12, 0.34], [0.585, 0.575])
    return (_smooth(0.12, 0.18, p[:, 2]) * _smooth(line + 0.012, line - 0.012, p[:, 1]) * _smooth(0.44, 0.48, p[:, 1])
            * _smooth(0.16, 0.12, np.abs(p[:, 0])))
