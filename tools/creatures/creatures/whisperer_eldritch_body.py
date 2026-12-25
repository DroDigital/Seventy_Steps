"""
The Whisperer's second body as generated, and its skin's weights (the sheet: docs/creature_models/whisperer.md, "Rework 3"). Tripo AI
made it whole from the reference synthesis (2026-12-19; the sheet has the prompt and the task ids): a Mi-Go hung upright in the air, a
convoluted brain-like ellipsoid with ropy feelers hanging before it where a head would be, a plated thorax, a long ringed abdomen
tapering to a spike, two bat-like wings and one pair of long jointed limbs ending in saw-toothed nippers. tripo_body.py brought the
download to build/whisperer_eldritch/body.npz unrigged (`--ahead x`). Here it is grown so that the crown stands 2.1 m over the spike's
point, and two things are done to it by hand so that it meets the references (`made`):

- its wings, small on the body as made, are grown half as large again about their roots ("vast pairs of ... membraneous wings");
- its one pair of limbs is set on twice more down the abdomen, smaller each time and turned out and back ("several sets of
  articulated limbs"): the same limb, so the three pairs are of one hide and one make.

Its skeleton is its own (whisperer_eldritch.py); each point is weighted to the bones of the region it lies in (a wing, a limb, the
abdomen, the head and the feelers before it, the thorax), by how near it lies to each.
"""

from __future__ import annotations

import numpy as np

import tripo

GROWN = 2.1  # the crown over the spike's point, metres
WING_ROOT = np.array([0.14, 1.42, -0.1])  # where a wing leaves the back (the left's), as made
WING_GROW = 1.5
SHOULDER = np.array([0.2, 1.07, 0.09])  # where the limb as made leaves the thorax (the left's): what a copy is set on by
# each further pair: (where its shoulder is set in the abdomen's side, its size, degrees it is turned out and back about the upright)
PAIRS = {'B': ((0.08, 0.86, -0.03), 0.74, 38.0), 'C': ((0.07, 0.68, -0.17), 0.58, 72.0)}
_BODY = []


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def carried(pair, p, s=1.0):
    """A point of the limb as made (the left's), where pair `pair`'s copy on side `s` (1 left, -1 right) has it."""
    p = np.asarray(p, float)
    if pair != 'A':
        at, size, turn = PAIRS[pair]
        a = np.radians(turn)
        q = p - SHOULDER
        q = np.stack([q[..., 0] * np.cos(a) + q[..., 2] * np.sin(a), q[..., 1], -q[..., 0] * np.sin(a) + q[..., 2] * np.cos(a)], -1)
        p = np.asarray(at) + size * q
    return p * [s, 1.0, 1.0]


def grown(p, s=1.0):
    """A point of the left wing as made, where the grown wing of side `s` has it."""
    return (WING_ROOT + (np.asarray(p, float) - WING_ROOT) * WING_GROW) * [s, 1.0, 1.0]


def _wing_share(P):
    """How much of each point is a wing's (0 the body, 1 the wing): past the back's side, above the limbs."""
    x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]
    near = _smooth(0.17, 0.34, x) * _smooth(1.08, 1.14, y) * (1.0 - _smooth(0.1, 0.2, z) * (1.0 - _smooth(0.3, 0.36, x)))
    limb = (y < 1.2) & (z > -0.08)  # (the great limb's arch, before the web's lower corner)
    return np.where(limb, 0.0, np.where((x > 0.36) & (y > 1.11), 1.0, near))


def made():
    """The body as made, grown and centred, its wings grown and its limbs set on twice more. `wing`: how much of each point is a wing's,
    signed by its side; `limb`: which limb a point is of ('' none, else pair and side: 'AL', 'CR'); `thumb`: how much of it is a nipper's
    lesser finger. Built once."""
    if not _BODY:
        b = tripo.Body('whisperer_eldritch', GROWN)
        P, T, UV = b.P.copy(), b.T, b.UV
        side = np.where(P[:, 0] >= 0, 1.0, -1.0)
        share = _wing_share(P)
        root = WING_ROOT * np.stack([side, np.ones(len(P)), np.ones(len(P))], 1)
        P = P + (P - root) * ((WING_GROW - 1.0) * share)[:, None]
        limb = np.full(len(P), '', dtype='<U2')
        own = (np.abs(b.P[:, 0]) > 0.2) & (b.P[:, 1] < 1.145) & (b.P[:, 2] > -0.02) & (share < 0.5)
        limb[own & (b.P[:, 0] > 0)] = 'AL'
        limb[own & (b.P[:, 0] < 0)] = 'AR'
        ax = np.abs(b.P[:, 0])  # the nipper's lesser finger: inward of the gap between it and the great claw's toothed edge, below its knuckle
        thumb = own * _smooth(0.0, 0.012, 0.554 + 0.129 * (b.P[:, 1] - 0.2) - ax) * _smooth(0.53, 0.49, b.P[:, 1]) * _smooth(0.17, 0.2, b.P[:, 1])
        left = (b.P[:, 0] > 0.2) & own
        tri = left[T].all(1)
        used, inv = np.unique(T[tri], return_inverse=True)
        inv = inv.reshape(-1, 3)
        allP, allT, allUV, allL, allW, allF = [P], [T], [UV], [limb], [share * side], [thumb]
        at = len(P)
        for pair in PAIRS:
            for s, name in ((1.0, 'L'), (-1.0, 'R')):
                allP.append(carried(pair, b.P[used], s))
                allT.append((inv if s > 0 else inv[:, ::-1]) + at)
                allUV.append(UV[tri] if s > 0 else UV[tri][:, ::-1])
                allL.append(np.full(len(used), pair + name, dtype='<U2'))
                allW.append(np.zeros(len(used)))
                allF.append(thumb[used])
                at += len(used)
        b.P, b.T, b.UV = np.concatenate(allP), np.concatenate(allT), np.concatenate(allUV)
        b.limb, b.wing, b.thumb = np.concatenate(allL), np.concatenate(allW), np.concatenate(allF)
        b._tree = b._tris = None
        _BODY.append(b)
    return _BODY[0]


def _segment(p, a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((p - a) @ d) / max(d @ d, 1e-12), 0.0, 1.0)
    return np.linalg.norm(p - (a + t[:, None] * d), axis=1)


LEGS = ('A', 'B', 'C')  # the great nipper-limbs, and the two lesser pairs down the abdomen
WING = ('Arm', 'F1', 'F2', 'F3')
FEELERS = [f'feel{c}{k}' for c in 'LMR' for k in (0, 1)]
TAIL = ['abd1', 'abd2', 'abd3', 'abd4']


def _spread(w, col, mask, bones, seg, fall):
    """The points `mask` weighted over `bones`, each eased by how much nearer the nearest is."""
    d = np.stack([seg[n][mask] for n in bones], 1)
    k = np.exp(-((d - d.min(1, keepdims=True)) / fall) ** 2)
    for j, n in enumerate(bones):
        w[mask, col[n]] += k[:, j]


def weights(names, sk):
    """Each point of the body's weights over `names` (N, B)."""
    b = made()
    p = b.P
    seg = {}
    for n in names:
        i = sk.index(n)
        kids = sk.children(i)
        seg[n] = _segment(p, sk.head[i], sk.tail.get(n, sk.head[kids[0]] if kids else sk.head[i]))
    col = {n: k for k, n in enumerate(names)}
    w = np.zeros((len(p), len(names)))
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    done = np.zeros(len(p), bool)
    for g in LEGS:  # a limb: its own three bones and its nipper's lesser finger, and where it roots, the bone it is set in
        for s in 'LR':
            mask = b.limb == g + s
            chain = [f'leg{g}{s}{k}' for k in (1, 2, 3)]
            thumb = f'nip{g}{s}'
            host = 'thorax' if g == 'A' else ('abd1' if g == 'B' else 'abd2')
            _spread(w, col, mask, chain + [host], seg, 0.035 * (1.0 if g == 'A' else PAIRS[g][1]))
            give = np.where(mask, b.thumb, 0.0)  # the lesser finger's own
            w[mask] *= ((1.0 - give[mask]) / w[mask].sum(1))[:, None]
            w[:, col[thumb]] += give
            done |= mask
    for s, sx in (('L', 1.0), ('R', -1.0)):  # a wing: its arm and three ribs, eased into the thorax at its root
        mask = (b.wing * sx > 0.02) & ~done
        bones = [f'wing{n}{s}' for n in WING]
        part = np.zeros((len(p), len(names)))
        _spread(part, col, mask, bones, seg, 0.11)
        part /= np.maximum(part.sum(1, keepdims=True), 1e-9)
        share = np.clip(b.wing * sx, 0.0, 1.0)
        w[mask] += part[mask] * share[mask, None]
        w[mask, col['thorax']] += 1.0 - share[mask]
        done |= mask
    rest = ~done
    feel = rest & (y > 1.16) & (y < 1.78) & (z > 0.27) & (np.abs(x) < 0.3)  # the ropes hanging before the thorax
    hang = np.zeros(len(p))
    hang[feel] = _smooth(0.27, 0.36, z[feel]) * _smooth(1.78, 1.66, y[feel])
    part = np.zeros((len(p), len(names)))
    _spread(part, col, feel, FEELERS, seg, 0.06)
    part /= np.maximum(part.sum(1, keepdims=True), 1e-9)
    w += part * hang[:, None]
    body = np.zeros((len(p), len(names)))
    up = _smooth(1.44, 1.58, y)  # the ellipsoid over the thorax
    down = (1.0 - _smooth(0.93, 1.06, y)) * (np.abs(x) < 0.3)  # the abdomen under it
    tail = np.zeros((len(p), len(names)))
    _spread(tail, col, rest, TAIL, seg, 0.09)
    tail /= np.maximum(tail.sum(1, keepdims=True), 1e-9)
    body[:, col['head']] = up
    body[:, col['thorax']] = (1.0 - up) * (1.0 - down)
    body += tail * down[:, None]
    w[rest] += body[rest] * (1.0 - hang[rest])[:, None]
    return w / w.sum(1, keepdims=True)
