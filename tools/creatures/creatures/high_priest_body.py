"""
The robed High Priest's body (docs/creature_models/high_priest.md; Phase 16c, 2026-12-22): his bones, the skin they carry, and what is
laid beside it. Everything seen of him is silk (high_priest_robed_silk.py), and every garment has bones of its own, so that each moves
as cloth over something that is not a man:

- the trunk (`root`, `hips`, `spine`, `chest`, `neck`, `head`) lies inside the lump and holds no skin: what it carries is worked out in
  high_priest_robed_ring.py and high_priest.py;
- the robe, and the robe under it, hang from a ring of twelve columns, a joint to each at five heights (ROWS); the two lowest of each
  column are the skirt the game swings (high_priest.py DRAPE);
- four bones lie under the robe where what wears it pushes it out (SWELLS);
- the mask is high_priest_mask.py's; the cape has a root at the neck, a corner before, at and behind each shoulder and two down its point;
- each sleeve has its shoulder's root (`slv`), upper arm, forearm, paw and the paw's outer half, and a chain of two for what hangs of it;
- the flute, the bare paw (high_priest_robed_paw.py) and the two unseen pads on the floor stand on bones of their own.

His left is +x; he faces +z; metres.
"""

from __future__ import annotations

import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..'))
import high_priest_change as change  # noqa: E402
import high_priest_mask as mask  # noqa: E402
import high_priest_props as props  # noqa: E402
import high_priest_robed_paw as paw  # noqa: E402
import high_priest_robed_silk as silk  # noqa: E402
from region_skin import segment, smooth  # noqa: E402
from rig import Skeleton  # noqa: E402

TRUNK = (
    ('root', None, (0.0, 0.0, 0.0), (0.0, 0.1, 0.0)),
    ('hips', 'root', (0.0, 0.42, -0.06), (0.0, 0.80, -0.03)),
    ('spine', 'hips', (0.0, 0.80, -0.03), (0.0, 1.18, 0.02)),
    ('chest', 'spine', (0.0, 1.18, 0.02), (0.0, 1.62, 0.10)),
    ('neck', 'chest', (0.0, 1.62, 0.10), (0.02, 1.86, 0.13)),
    ('head', 'neck', (0.02, 1.86, 0.13), (0.02, 2.12, 0.18)),
)
COLUMNS = 12
ROWS = ('robeA', 'robeB', 'robeC', 'hemA', 'hemB')  # a joint of every column at each of these heights, the first highest
HEIGHTS = (1.45, 1.10, 0.75, 0.50, 0.25, 0.03)  # and the hem's own points under the last
RADII = (  # how far from the lump's middle the silk lies at each height, column by column, from straight ahead round by his left
    (0.42, 0.44, 0.46, 0.46, 0.35, 0.30, 0.27, 0.27, 0.33, 0.45, 0.43, 0.40),
    (0.48, 0.50, 0.51, 0.49, 0.42, 0.30, 0.28, 0.32, 0.42, 0.45, 0.42, 0.45),
    (0.50, 0.55, 0.57, 0.60, 0.52, 0.43, 0.43, 0.43, 0.50, 0.56, 0.51, 0.49),
    (0.50, 0.59, 0.60, 0.65, 0.60, 0.51, 0.53, 0.49, 0.53, 0.57, 0.55, 0.52),
    (0.555, 0.607, 0.65, 0.68, 0.68, 0.62, 0.607, 0.592, 0.60, 0.62, 0.62, 0.596),  # (a knee: every column bends outward there, high_priest_robed_ring.py)
    (0.58, 0.60, 0.67, 0.68, 0.68, 0.67, 0.65, 0.66, 0.63, 0.64, 0.66, 0.64),
)
SWELLS = (  # name, where in the silk it stands, how wide it pushes, how much of the silk there is its own
    ('swF', (0.02, 0.84, 0.46), 0.17, 0.8),
    ('swL', (0.57, 0.66, -0.10), 0.17, 0.8),
    ('swR', (-0.58, 0.50, 0.06), 0.18, 0.8),
    ('swB', (0.0, 1.24, -0.33), 0.17, 0.75),
)
CAPE = (
    ('cape', 'neck', (0.0, 1.62, 0.04), (0.0, 1.45, -0.20)),
    ('capeFL', 'cape', (0.27, 1.62, 0.28), (0.36, 1.42, 0.31)),
    ('capeFR', 'cape', (-0.24, 1.62, 0.28), (-0.30, 1.39, 0.31)),
    ('capeSL', 'cape', (0.38, 1.58, 0.04), (0.61, 1.50, -0.02)),
    ('capeSR', 'cape', (-0.34, 1.58, 0.02), (-0.53, 1.50, -0.04)),
    ('capeBL', 'cape', (0.28, 1.50, -0.19), (0.46, 1.29, -0.21)),
    ('capeBR', 'cape', (-0.24, 1.50, -0.20), (-0.40, 1.29, -0.24)),
    ('capeB1', 'cape', (0.0, 1.45, -0.27), (0.0, 1.22, -0.33)),
    ('capeB2', 'capeB1', (0.0, 1.22, -0.33), (0.0, 0.97, -0.38)),
)
ARM = {  # each arm's joints in the rest pose: shoulder, elbow, wrist, the paw's middle, its tip
    'L': ((0.50, 1.42, 0.04), (0.615, 1.10, 0.06), (0.62, 0.98, 0.28), (0.63, 0.83, 0.345), (0.64, 0.66, 0.39)),
    'R': ((-0.48, 1.42, 0.03), (-0.60, 1.10, 0.05), (-0.585, 0.98, 0.28), (-0.59, 0.83, 0.345), (-0.60, 0.67, 0.39)),
}
BACK = {'L': (1.0, 0.05, 0.0), 'R': (-1.0, 0.05, 0.0)}  # which way the back of each covered paw faces at rest: outward
HANG = {'L': ((0.62, 1.00, 0.02), (0.625, 0.88, 0.02), (0.61, 0.76, 0.05)),
        'R': ((-0.60, 1.00, 0.02), (-0.60, 0.88, 0.02), (-0.585, 0.75, 0.05))}  # the sleeve's hanging fold
WORN = (  # what is worn on what, or held in what, by the beginnings of the bones' names: no fault of a pose (selfhit.py measures the rest: the
    # mask's fall and the paws against the robe, one sleeve against the other, the cape against them)
    ('cape', 'robeA'), ('cape', 'robeB'), ('cape', 'maskB'), ('cape', 'maskL'), ('cape', 'maskR'), ('cape', 'slv'), ('cape', 'arm'),
    ('maskB', 'robeA'), ('maskB', 'robeB'), ('maskL', 'robeA'), ('maskR', 'robeA'),  # the veil on the cape and the neck
    ('cape', 'swB'), ('maskB', 'swB'),  # and the lump between his shoulders, which lifts the robe under them both, and them with it
    ('slv', 'robe'), ('arm', 'robe'),  # the sleeves on his flanks
    ('maskF', 'fore'), ('maskF', 'paw'), ('maskF', 'tip'),  # the veil's fall laid over the sleeves
    ('paw', 'flute'), ('tip', 'flute'), ('bare', 'pawL'), ('bare', 'tipL'),  # what the sleeves' ends are closed about
)
PADS = {'L': (0.25, 0.0, 0.16), 'R': (-0.25, 0.0, 0.16)}  # where the paws tread, under the hem
FLUTE_TRIS = 430
PAW_TRIS = 380
EXTRA_TRIS = FLUTE_TRIS + PAW_TRIS + 40
_veil = {}


def angle(k):
    return 2.0 * np.pi * k / COLUMNS


def ring(row, k):
    """Where the silk of column `k` lies at the height of `row` (the last is the hem itself), at rest."""
    r, a = RADII[row][k % COLUMNS], angle(k)
    return np.array([silk.AXIS[0] + r * np.sin(a), HEIGHTS[row], silk.AXIS[1] + r * np.cos(a)])


def column(row, k):
    return f'{ROWS[row]}{k:02d}'


class Priest(Skeleton):
    """His skeleton; each garment's points are weighted by what garment they are (build.py `MESHED`)."""

    MESHED = True

    def weights(self, points, clay=None, sigma=None, limit=4, faces=None):
        w = np.zeros((len(points), len(self.names)))
        of = sheets_of(points, faces)
        for i, name in enumerate(silk.SHEETS):
            here = of == i
            if here.any():
                for bone, share in _shares(name, points[here]).items():
                    w[here, self.index(bone)] += share
        order = np.argsort(-w, axis=1)[:, :limit]
        top = np.take_along_axis(w, order, 1)
        w[:, [self.index(s[0]) for s in SWELLS]] = 0.0  # (a point is of the garment it is on, whatever pushes it)
        return order.astype(np.uint8), top / np.maximum(top.sum(1, keepdims=True), 1e-9), w.argmax(1)

    def __reduce__(self):  # (the self-hit pass's workers read a plain skeleton)
        return (Skeleton, (), {'names': self.names, 'parent': self.parent, 'head': self.head, 'tail': self.tail, 'kin': self.kin})


def skeleton():
    sk = Priest()
    for name, up, head, tail in TRUNK:
        sk.bone(name, up, head, tail)
    for name, up, head, tail in mask.bones():
        sk.bone(name, up, head, tail)
    for name, up, head, tail in CAPE:
        sk.bone(name, up, head, tail)
    for s in 'LR':
        a = ARM[s]
        sk.bone('slv' + s, 'chest', a[0], (a[0][0], 1.0, -0.10))
        sk.bone('arm' + s, 'chest', a[0], a[1], kin={'slv' + s})
        sk.bone('fore' + s, 'arm' + s, a[1], a[2], kin={'slv' + s})
        sk.bone('paw' + s, 'fore' + s, a[2], a[3])
        sk.bone('tip' + s, 'paw' + s, a[3], a[4])
        h = HANG[s]
        sk.bone('hangA' + s, 'fore' + s, h[0], h[1], kin={'arm' + s, 'slv' + s})
        sk.bone('hangB' + s, 'hangA' + s, h[1], h[2], kin={'fore' + s, 'slv' + s, 'arm' + s})
    for k in range(COLUMNS):
        for row in range(len(ROWS)):
            up = column(row - 1, k) if ROWS[row] == 'hemB' else 'root'
            sk.bone(column(row, k), up, ring(row, k), ring(row + 1, k))
    lower = [column(row, k) for row in (3, 4) for k in range(COLUMNS)]
    for name in lower:  # (the skirt's own folds lie on one another: what a heap is)
        sk.kin[name] |= set(lower) - {name}
    for name, at, wide, _ in SWELLS:
        sk.bone(name, 'root', at)
    for s in 'LR':
        sk.bone('pad' + s, 'root', PADS[s], np.add(PADS[s], (0.0, 0.0, 0.14)))
    at, way = change.FLUTE
    sk.bone('flute', 'root', at, np.add(at, np.asarray(way) / np.linalg.norm(way) * props.FLUTE_LONG / 2))
    wrist, middle, tip = paw.ends()
    sk.bone('bare', 'root', wrist, middle)
    sk.bone('bareTip', 'bare', middle, tip)
    for a, b in WORN:  # what is worn on what lies on it: no fault of a pose
        for one in (n for n in sk.names if n.startswith(a)):
            sk.kin[one] |= {n for n in sk.names if n.startswith(b)}
    return sk


def sheets_of(points, faces):
    """The garment each point is of (an index of silk.SHEETS): that of most of the points joined to it."""
    from scipy.spatial import cKDTree
    d = silk.made()
    if faces is None:
        return np.asarray(d['of'])[cKDTree(d['P']).query(points)[1]]
    faces = np.asarray(faces)
    way = 0.05  # (two sheets a finger apart that face each other are told by how they face)
    fine = np.concatenate([d['P'], way * silk._normals(d['P'], d['T'])], 1)
    near = np.asarray(d['of'])[cKDTree(fine).query(np.concatenate([points, way * silk._normals(points, faces[:, :3])], 1))[1]]
    part = silk._parts(points, faces[:, :3])
    votes = np.zeros((part.max() + 1, len(silk.SHEETS)))
    np.add.at(votes, (part, near), 1.0)
    return votes.argmax(1)[part]


def _shares(sheet, p):
    """How much each bone holds of each point of a garment: {bone: (N,)}."""
    if sheet == 'mask':
        return dict(zip(mask.NAMES, _mask_shares(p).T))
    if sheet in ('cape', 'lining', 'yoke'):
        return _near(p, CAPE, 0.075)
    if sheet in ('sleeveL', 'wallL'):
        return _sleeve(p, 'L')
    if sheet in ('sleeveR', 'wallR'):
        return _sleeve(p, 'R')
    return _swollen(ring_shares(p), p)


def _mask_shares(p):
    """The mask's own (high_priest_mask.shares), the hold of its fall and that of its sides let into one another where the silk turns from
    the one into the other: a fall that lifts then draws the turn after it, and does not tear from it."""
    from scipy.spatial import cKDTree
    if not _veil:
        dense = mask.made()[0]
        _veil.update(tree=cKDTree(dense), w=mask.shares(dense), p=dense)
    w = mask.shares(p)
    off = np.abs(p[:, 0] - 0.02)
    turn = smooth(0.05, 0.10, off) * smooth(0.30, 0.24, off) * smooth(0.16, 0.26, p[:, 2]) * smooth(1.98, 1.90, p[:, 1])
    for i in np.flatnonzero(turn > 0.0):
        near = _veil['tree'].query_ball_point(p[i], 0.11)
        if near:
            k = np.exp(-((_veil['p'][near] - p[i]) ** 2).sum(1) / (2 * 0.045 ** 2))
            w[i] += turn[i] * (k @ _veil['w'][near] / k.sum() - w[i])
    return w


def ring_shares(p):
    """The robe's: each point between the two columns and the two heights it lies between."""
    p = np.asarray(p, float).reshape(-1, 3)
    c = (np.arctan2(p[:, 0] - silk.AXIS[0], p[:, 2] - silk.AXIS[1]) / (2.0 * np.pi) * COLUMNS) % COLUMNS
    k = np.floor(c).astype(int) % COLUMNS
    f = c - np.floor(c)
    f = 0.65 * f + 0.35 * smooth(0.0, 1.0, f)
    out = {}
    for row in range(len(ROWS)):
        y, over = HEIGHTS[row], HEIGHTS[row - 1] if row else None
        under = HEIGHTS[row + 1] if row + 1 < len(ROWS) else None
        down = np.ones(len(p)) if over is None else np.clip((over - p[:, 1]) / (over - y), 0.0, 1.0)
        up = np.ones(len(p)) if under is None else np.clip((p[:, 1] - under) / (y - under), 0.0, 1.0)
        hold = np.minimum(down, up)
        for j in range(COLUMNS):
            share = hold * np.where(k == j, 1.0 - f, np.where((k + 1) % COLUMNS == j, f, 0.0))
            if share.any():
                out[column(row, j)] = share
    return out


def _swollen(shares, p):
    """The shares with the swells' own taken out of them."""
    left = np.ones(len(p))
    more = {}
    for name, at, wide, most in SWELLS:
        more[name] = most * np.exp(-(np.linalg.norm(p - np.asarray(at), axis=1) / wide) ** 2)
        left = left - more[name]
    left = np.clip(left, 0.0, 1.0)
    return {**{b: s * left for b, s in shares.items()}, **more}


def _near(p, bones, soft):
    """Shares by how near each of `bones` (name, parent, head, tail) lies."""
    d = np.stack([segment(p, head, tail) for _, _, head, tail in bones], 1)
    w = np.exp(-((d - d.min(1, keepdims=True)) / soft) ** 2)
    w /= w.sum(1, keepdims=True)
    return {b[0]: w[:, i] for i, b in enumerate(bones)}


def _sleeve(p, s):
    """A sleeve's: along the arm inside it, its hinder side and its top held by its root at the shoulder, its lowest fold hanging free."""
    a = ARM[s]
    names = ['arm' + s, 'fore' + s, 'paw' + s, 'tip' + s]
    d = np.stack([segment(p, a[i], a[i + 1]) for i in range(4)], 1)
    w = np.exp(-((d - d.min(1, keepdims=True)) / np.array([0.075, 0.075, 0.05, 0.05])) ** 2)
    ahead = smooth(0.19, 0.25, p[:, 2]) * smooth(1.03, 0.95, p[:, 1])
    w[:, 2:] *= ahead[:, None]
    w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
    low = smooth(1.02, 0.88, p[:, 1]) * (1.0 - ahead) * smooth(0.24, 0.14, p[:, 2])
    behind = np.maximum(0.9 * smooth(0.02, -0.14, p[:, 2]), 0.75 * smooth(1.34, 1.50, p[:, 1])) * (1.0 - low)
    end = low * smooth(0.95, 0.80, p[:, 1])
    out = {n: w[:, i] * (1.0 - low) * (1.0 - behind) for i, n in enumerate(names)}
    out['slv' + s] = behind
    out['hangA' + s] = low - end
    out['hangB' + s] = end
    return out


def body():
    d = silk.made()
    return np.array(d['P']), np.array(d['T'])


def extras(sk, points, tris):
    """What he holds and what the silk slips from, each on its own bones: the flute, and the bare left paw."""
    p, t = props.made(props.FLUTE, FLUTE_TRIS)
    at, way = change.FLUTE
    out = [{'points': props.placed(p, at, way), 'tris': np.asarray(t), 'bones': ['flute'] * len(p)}]
    q, f = paw.made(PAW_TRIS)
    placed = paw.placed(q)
    wrist, middle, tip = paw.ends()
    way = (tip - wrist) / np.linalg.norm(tip - wrist)
    share = smooth(-0.05, 0.05, (placed - middle) @ way)
    out.append({'points': placed, 'tris': np.asarray(f), 'bones': ['bare'] * len(q), 'blend': [(('bare', 1.0 - v), ('bareTip', v)) for v in share]})
    return out


def spare(sk, points, owner):
    """Where the eye goes when the skin is collapsed: the mask before, and the covered paws."""
    names = np.array(sk.names)[owner]
    front = np.isin(names, ['mask', 'maskF1', 'maskF2', 'maskF3', 'maskF4', 'stir1', 'stir2', 'stir3']) & (points[:, 2] > 0.1)
    paws = np.isin(names, ['pawL', 'tipL', 'pawR', 'tipR'])
    return 0.7 * front + 0.5 * paws
