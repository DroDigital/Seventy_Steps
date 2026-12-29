"""
What a recipe for a person's body (tools/people/bodies/<id>.py; body.py makes it) is written with: takes of the generator's cut, moved and put together, each with its
own picture still on it; an outstretched body laid into the game's rest pose, its arms down; and the shares its points have of the joints. Lengths are metres of the figure's own
frame (a person 1.9 high, +z ahead, its left at +x) from the moment a take is read.
"""
import hashlib
import json
import re
from pathlib import Path
import sys

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from source import BUILD, HERE, Source  # noqa: E402

TALL = 1.9  # metres a person of the common skeleton is high at rest, hat and all


def ramp(a, b, x):
    """0 at `a`, 1 at `b`, eased between; `a` may be the larger."""
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def middle(points):
    """The middle between a cloud's sides, a straggler left out."""
    return np.percentile(points, [2, 98], axis=0).mean(0)


def bare(P, T):
    """Points and triangles with what a seam of the picture doubled made one again."""
    _, first, one = np.unique(np.round(P / 1e-5).astype(np.int64), axis=0, return_index=True, return_inverse=True)
    t = one.reshape(-1)[T]
    return P[first], t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])], one.reshape(-1)


def pieces(T, n, P=None):
    """Which connected piece each triangle is of, the largest first (0). `P`: by place, not by the picture's seams."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    t = T
    if P is not None:
        one = np.unique(np.round(P / 1e-5).astype(np.int64), axis=0, return_inverse=True)[1].reshape(-1)
        t, n = one[T], len(P)
    e = np.r_[t[:, :2], t[:, 1:]]
    label = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), False)[1][t[:, 0]]
    count = np.bincount(label)
    order = np.empty(len(count), int)
    order[np.argsort(-count, kind='stable')] = np.arange(len(count))
    return order[label]


class Take:
    """A download, or some of one: points `P`, triangles `T`, each corner's place on its picture `UV` (v up), and the picture, as an array `tex` and as the bytes it
    came in. `name`: what the picture is called among the game's (the person's id, or `<id>_<what>` for a second). `whole`: the points of the take before anything was
    cut from it, by which a body without head or legs is still laid out as one with them."""

    def __init__(self, P, T, UV, tex, picture, name, whole=None):
        self.P, self.T, self.UV, self.tex, self.picture, self.name = P, T, UV, tex, picture, name
        self.whole = P if whole is None else whole

    def only(self, mask):
        """Of its triangles, those of `mask`."""
        used, t = np.unique(self.T[mask], return_inverse=True)
        return Take(self.P[used], t.reshape(-1, 3), self.UV[mask], self.tex, self.picture, self.name, self.whole)

    def moved(self, points):
        return Take(np.asarray(points, float), self.T, self.UV, self.tex, self.picture, self.name)

    @property
    def mid(self):
        """The middle of each triangle."""
        return self.P[self.T].mean(1)

    def colours(self, uv):
        h, w = self.tex.shape[:2]
        return self.tex[np.clip(((1 - uv[..., 1]) * h).astype(int), 0, h - 1), np.clip((uv[..., 0] * w).astype(int), 0, w - 1)] / 255

    def darkest(self, mask=None):
        """A place on its picture, within a triangle of `mask`, where it is as dark as anywhere: for what closes a hole."""
        some = np.flatnonzero(np.ones(len(self.T), bool) if mask is None else mask)
        lum = self.colours(self.UV[some]).mean(-1).max(1)
        return self.UV[some[np.argmin(lum)]].mean(0)

    def closed(self, ink=None, sunk=0.03, least=6):
        """Every open rim filled in, its middle `sunk` metres inward: what is cut shows no hole. The fill has the picture's darkest place on it, or `ink` (a place on it)."""
        P, T, one = bare(self.P, self.T)
        t = one[self.T]
        e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])
        there = set(map(tuple, e))
        rim = {}  # (a corner where two holes meet has two edges that go on from it)
        for a, b in e:
            if (b, a) not in there:
                rim.setdefault(a, []).append(b)
        if not rim:
            return self
        uv = np.asarray(ink) if ink is not None else self.darkest()
        points, tris = [self.P], [self.T]
        n = len(self.P)
        added = 0
        while rim:
            loop = [next(iter(rim))]
            while loop[-1] in rim and (len(loop) == 1 or loop[-1] != loop[0]):
                on = rim[loop[-1]].pop()
                if not rim[loop[-1]]:
                    del rim[loop[-1]]
                loop.append(on)
            if loop[-1] == loop[0]:
                loop.pop()
            if len(loop) < 3:
                continue
            ring = P[loop]
            centre = ring.mean(0)
            axis = np.cross(ring - centre, np.roll(ring, -1, 0) - centre).sum(0)
            axis /= max(np.linalg.norm(axis), 1e-12)
            points += [ring, centre[None] + axis * (sunk if len(loop) >= least else 0)]
            k = np.arange(len(loop))
            tris.append(np.stack([np.roll(k, -1), k, np.full(len(loop), len(loop))], 1) + n)
            n += len(loop) + 1
            added += len(loop)
        spot = uv + np.random.default_rng(3).uniform(-1, 1, (added, 3, 2)) * 1e-4
        return Take(np.concatenate(points), np.concatenate(tris), np.concatenate([self.UV, spot]), self.tex, self.picture, self.name, self.whole)


def take(key, sha256=None, name=None, tall=TALL):
    """A download of tools/people/build/ (`<key>.glb`), `tall` metres high, the soles at 0. It must be the very file `sources.json` names."""
    path = BUILD / f'{key}.glb'
    if sha256 and hashlib.sha256(path.read_bytes()).hexdigest() != sha256:
        raise SystemExit(f'{path} is not the download sources.json names')
    s = Source(path)
    return Take(s.P * tall, s.T, s.UV, s.tex, s.picture, name or key)


def ledger(person):
    """What sources.json says of somebody's body."""
    return json.loads((HERE / 'sources.json').read_text())['cast'][person]


class Shares:
    """The shares points have of a rig's joints, put together by name; what is put on one joint is not taken from another."""

    def __init__(self, rig, n):
        self.names = [b['name'] for b in rig['joints']]
        for side in 'RL':
            self.names += [f'arm{side}~{i + 1}' for i in range(rig['steps'])]
        self.w = np.zeros((n, len(self.names)))

    def put(self, name, share):
        self.w[:, self.names.index(name)] += share

    def over(self, share):
        """Room for `share` (0 to 1) of something put over all that is there."""
        self.w *= (1 - share)[:, None]

    def four(self):
        """The four largest of each point, as the file keeps them: joints, shares."""
        idx = np.argsort(-self.w, 1)[:, :4]
        w = np.take_along_axis(self.w, idx, 1)
        if not (np.isfinite(w).all() and w.min() > -1e-7 and (w[:, 0] > 0).all()):
            raise SystemExit('some points hang on no joint')
        return idx, np.clip(w, 0, None) / np.clip(w, 0, None).sum(1, keepdims=True)


class Rig:
    """The figure's joints at rest, as export_bind.mjs measured them."""

    def __init__(self, bound):
        self.bound = bound
        self.at = {b['name']: np.array(b['at']) for b in bound['joints']}


def arm_axis(P, side, start, end, low, high, steps=12):
    """The middle line of an outstretched sleeve: (distances from the body's middle, (steps, 2) heights and depths)."""
    sign = 1 if side == 'L' else -1
    d = P[:, 0] * sign
    far = np.linspace(start, end, steps)
    half = 0.7 * (far[1] - far[0])
    return far, np.array([middle(P[(np.abs(d - q) < half) & (P[:, 1] > low) & (P[:, 1] < high), 1:]) for q in far])


def lowered(P, rig, side, is_arm, axis, start, mouth, girth=(1.0, 1.0), wrist=None):
    """One outstretched arm of the points `P` laid down along the figure's side: (places, how far each lies below the shoulder). `is_arm`: 0 to 1 a point; `start`: how far
    from the body's middle the arm hangs on; `mouth`: how far below the shoulder its end comes. With `wrist` (a distance out, a depth below the shoulder) what is past the
    wrist keeps its size, as a hand must."""
    sign = 1 if side == 'L' else -1
    shoulder = rig.at['arm' + side]
    d = P[:, 0] * sign
    far, line = axis
    ay, az = np.interp(d, far, line[:, 0]), np.interp(d, far, line[:, 1])
    if wrist:
        along = np.interp(d, [start, wrist[0]], [0, wrist[1]]) + np.maximum(d - wrist[0], 0)
    else:
        along = (d - start) / (far[-1] - start) * mouth
    out = np.stack([sign * (abs(shoulder[0]) + (P[:, 1] - ay) * girth[0]), shoulder[1] - along, shoulder[2] + (P[:, 2] - az) * girth[1]], 1)
    k = np.asarray(is_arm)[:, None]
    return P + k * (out - P), along


def arm_shares(shares, rig, side, is_arm, along, bend=0.07, soft=0.03):
    """Puts an arm's points on its joints: the armhole given to the shoulder by steps (render/figureSwing.ts), the elbow bent over `bend` metres to either side, the wrist over `soft`."""
    j = rig.at
    steps = rig.bound['steps']
    elbow = ramp(-bend, bend, along - (j['arm' + side][1] - j['elbow' + side][1]))
    hand = ramp(-soft, soft, along - (j['arm' + side][1] - j['hand' + side][1]))
    swing = np.clip(is_arm * 1.35, 0, 1) * steps
    whole = ramp(0.74, 1, is_arm)
    shares.w[is_arm > 0] = 0
    shares.put('torso', np.maximum(1 - swing, 0) * (is_arm > 0))
    for i in range(1, steps + 1):
        shares.put(f'arm{side}~{i}', np.maximum(1 - np.abs(swing - i), 0) * (1 - whole))
    shares.put('arm' + side, whole * (1 - elbow))
    shares.put('elbow' + side, is_arm * (elbow - elbow * hand))
    shares.put('hand' + side, is_arm * elbow * hand)


def leg_shares(shares, rig, side, share, y, cuff=0.05):
    """Puts a leg's points on its joints by their height."""
    j = rig.at
    hip = ramp(j['body'][1] - 0.15, j['body'][1] + 0.005, y)
    knee = 1 - ramp(-0.075, 0.075, y - j['knee' + side][1])
    boot = 1 - ramp(-0.005, cuff + 0.01, y - j['foot' + side][1])
    shares.put('body', share * hip)
    shares.put('leg' + side, share * (1 - hip) * (1 - knee))
    shares.put('knee' + side, share * (1 - hip) * (knee - boot))
    shares.put('foot' + side, share * (1 - hip) * boot)


def cloth_shares(shares, rig, P, share, belt=0.1):
    """Puts points of a long coat or skirt on the bones of its cloth (src/data/bodyJoints.ts), by the way they lie from the middle and by their height; `belt`: metres over which
    it goes over from the hips. Never on a leg: a knee would come through it."""
    joints = {n: at for n, at in rig.at.items() if n.startswith('cloth')}
    columns = 1 + max(int(re.match(r'cloth(\d+)_', n)[1]) for n in joints)
    rows = 1 + max(int(n.split('_')[1]) for n in joints)
    at = np.array([[joints[f'cloth{c}_{k}'] for k in range(rows)] for c in range(columns)])  # (columns, rows, 3): the upper end of each bone
    y = at[0, :, 1]
    half = np.abs(at[:, :, [0, 2]] - at[:, :, [0, 2]].mean(0)).max(0)  # (rows, 2): each ring's own measures
    mid = at[:, :, 2].mean(0)
    order = np.argsort(y)
    wide, deep, ahead = (np.interp(P[:, 1], y[order], v[order]) for v in (half[:, 0], half[:, 1], mid))
    angle = np.arctan2(P[:, 0] / wide, (P[:, 2] - ahead) / deep) / (2 * np.pi) * columns - 0.5
    c = np.floor(angle).astype(int)
    beside = angle - c
    # A bone holds the cloth from its own point to the next one down; about each point the one above and the one below share it
    t = np.interp(-P[:, 1], -y, np.arange(rows)) + np.maximum(0, y[-1] - P[:, 1]) / (y[-2] - y[-1])
    bone = np.clip(np.floor(t - 0.5).astype(int), -1, rows - 1)
    below = np.clip(t - 0.5 - bone, 0, 1)
    below = below * below * (3 - 2 * below)
    on = share * ramp(y[0] + belt * 0.3, y[0] - belt * 0.7, P[:, 1])
    shares.put('body', share - on)
    for dc, a in ((0, 1 - beside), (1, beside)):
        for dk, b in ((0, 1 - below), (1, below)):
            k = np.clip(bone + dk, 0, rows - 1)
            names = np.array([[shares.names.index(f'cloth{i}_{r}') for r in range(rows)] for i in range(columns)])
            np.add.at(shares.w, (np.arange(len(P)), names[(c + dc) % columns, k]), on * a * b)
