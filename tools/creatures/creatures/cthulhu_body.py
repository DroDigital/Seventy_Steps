"""
Cthulhu's skin on its bones (docs/creature_models/cthulhu.md): which bone holds each point of the flesh cthulhu_flesh.py makes. "A mountain
walked or stumbled": a spine bent under a hump, a head hung low before it, arms that reach the ground and legs that are too short for him;
and over them flesh that has no bones and comes after them, a bone to each heap of it: the mantle's two, the belly, what hangs between his
thighs, the flanks and the rump. Places are in the download's own size (cthulhu_source.py): (aside,
up, ahead). What is made by hand is held where its own module says.
"""

from __future__ import annotations

import numpy as np

import cthulhu_source as source
from region_skin import segment, smooth

SOFT = {  # each heap of flesh: its middle, how far from it it is felt and how far whole, and how much of the skin it holds there
    'mantle1': ((0.0, 0.850, 0.165), (0.125, 0.030), 0.62), 'mantle2': ((0.0, 0.930, 0.050), (0.130, 0.030), 0.62),
    'belly': ((0.0, 0.520, 0.070), (0.165, 0.040), 0.60), 'sag': ((0.0, 0.385, -0.060), (0.120, 0.030), 0.62),
    'flankL': ((0.150, 0.570, -0.060), (0.130, 0.030), 0.55), 'rump': ((0.0, 0.430, -0.265), (0.140, 0.040), 0.55),
}
UPON = {'mantle1': 'head', 'mantle2': 'neck', 'belly': 'spine1', 'sag': 'hips', 'flankL': 'spine2', 'flankR': 'spine2', 'rump': 'hips'}
ARMPIT = ((0.25, 0.222), (0.33, 0.240), (0.40, 0.250), (0.50, 0.215), (0.60, 0.195), (0.69, 0.170), (0.74, 0.150), (0.80, 0.135), (0.88, 0.165), (0.92, 0.260))  # height: how far aside what is his arm begins
GROIN = ((0.33, 0.045), (0.37, 0.052), (0.40, 0.066), (0.43, 0.088), (0.46, 0.112), (0.50, 0.150))  # and what is his leg

CREASE = 0.32  # how much of the skin in the fold of an armpit or a groin goes with the limb: a crease is both sides' own


def heaps():
    """{name: (middle, (felt, whole), share)}, both flanks."""
    out = dict(SOFT)
    (x, y, z), reach, share = SOFT['flankL']
    out['flankR'] = ((-x, y, z), reach, share)
    return out


def _soft(d, fall):
    """Shares by distance (N, K) to each of some bones, blended about the nearest."""
    k = np.exp(-((d - d.min(1, keepdims=True)) / fall) ** 2)
    return k / k.sum(1, keepdims=True)


def _trunk(u):
    """{bone: share}: the spine, the neck and the head."""
    line = [(0.0, 0.340, -0.170), *(source.SPINE[b] for b in ('spine1', 'spine2', 'chest')), (0.0, 0.860, 0.020)]
    w = _soft(np.stack([segment(u, a, b) for a, b in zip(line[:-1], line[1:])], 1), 0.055)
    out = {b: w[:, k] for k, b in enumerate(('hips', 'spine1', 'spine2', 'chest'))}
    fore = smooth(0.020, 0.150, u[:, 2] + 0.30 * (u[:, 1] - 0.76)) * smooth(0.672, 0.706, u[:, 1] + 0.12 * np.clip(u[:, 2] - 0.13, 0.0, 0.05))  # (over the fold of the throat)
    head, neck = fore ** 2, 2.0 * fore * (1.0 - fore)
    out = {b: v * (1.0 - fore) ** 2 for b, v in out.items()}
    out['neck'], out['head'] = neck, head
    return out


def _folded(hold, out, bone, fold):
    """A limb's hold where the skin folds at its root: `bone` has at least `fold` of it."""
    more = np.maximum(fold - hold, 0.0)
    all_ = np.maximum(hold + more, 1e-9)
    out = {b: w * hold / all_ for b, w in out.items()}
    out[bone] = out[bone] + more / all_
    return hold + more, out


def _arm(u, s):
    """What an arm holds of each point, and its bones' shares of that."""
    x = u[:, 0] * (1.0 if s == 'L' else -1.0)
    m = np.column_stack([x, u[:, 1:]])
    at = np.interp(u[:, 1], [h for h, _ in ARMPIT], [a for _, a in ARMPIT])
    wide = 0.006 + 0.050 * smooth(0.665, 0.760, u[:, 1])
    hold = smooth(-1.0, 1.0, (x - at) / wide)
    fold = CREASE * np.maximum(smooth(-0.065, -0.005, x - at) * smooth(0.580, 0.622, u[:, 1]), smooth(-0.022, -0.002, x - at) * smooth(0.545, 0.590, u[:, 1]))  # (the skin of his side just under it goes with it)
    low = u[:, 1] < 0.36  # (beside his knees and his feet: the hands are before them and off the ground)
    over = 0.066 + 0.5 * np.clip(0.085 - u[:, 2], 0.0, 1.0)  # (clear of his instep)
    hold = np.where(low, ((u[:, 2] > 0.030) & (u[:, 1] > over) & (x > 0.215)).astype(float), hold)
    J, D = source.ARM, source.DIGITS
    names = ['clav', 'arm', 'fore', 'hand']
    d = [segment(m, J['clav'], J['arm']), segment(m, J['arm'], J['fore']), segment(m, J['fore'], J['hand']), segment(m, J['hand'], np.mean([q[0] for q in D], 0))]
    w = _soft(np.stack(d, 1), 0.040)
    out = {b + s: w[:, k] for k, b in enumerate(names)}
    e = np.stack([np.minimum(segment(m, a, b), segment(m, b, c)) for a, b, c in D], 1)  # its digits, each its own
    near = _soft(e, 0.010)
    each = np.array(D)
    going = each[:, 1] - each[:, 0]
    t = ((m[:, None] - each[None, :, 0]) * going[None]).sum(2) / (going ** 2).sum(1)[None]  # how far along its first link each point is
    past = np.einsum('ij,ij->i', near, smooth(-0.32, 0.30, t)) * (u[:, 1] < 0.36)
    for b in names:
        out[b + s] = out[b + s] * (1.0 - past)
    for i in range(len(D)):
        far = smooth(0.74, 1.24, t[:, i])
        out[f'dig{i}{s}'] = past * near[:, i] * (1.0 - far)
        out[f'tip{i}{s}'] = past * near[:, i] * far
    return _folded(hold, out, 'arm' + s, fold)


def _leg(u, s):
    """What a leg holds of each point, and its bones' shares of that."""
    x = u[:, 0] * (1.0 if s == 'L' else -1.0)
    m = np.column_stack([x, u[:, 1:]])
    at = np.interp(u[:, 1], [h for h, _ in GROIN], [a for _, a in GROIN])
    wide = 0.010 + 0.034 * smooth(0.345, 0.420, u[:, 1])
    hold = smooth(-1.0, 1.0, (x - at) / wide) * smooth(0.500, 0.395, u[:, 1])
    fold = CREASE * smooth(0.060, 0.110, x) * smooth(0.595, 0.540, u[:, 1]) * smooth(0.020, -0.040, u[:, 2]) * smooth(0.40, 0.46, u[:, 1])  # (and what lies in the fold over it)
    hold = np.where(u[:, 1] < 0.32, (x > 0.0).astype(float), hold)
    J = source.LEG
    d = np.stack([segment(m, J['thigh'], J['shin']), segment(m, J['shin'], J['foot']), segment(m, J['foot'], J['ball'])], 1)
    w = _soft(d, 0.042)
    toes = np.array(source.TOES)
    e = np.stack([segment(m, a, b) for a, b in toes], 1)
    near = _soft(e, 0.012)
    going = toes[:, 1] - toes[:, 0]
    t = ((m[:, None] - toes[None, :, 0]) * going[None]).sum(2) / (going ** 2).sum(1)[None]
    past = np.einsum('ij,ij->i', near, smooth(-0.05, 0.50, t)) * smooth(0.115, 0.080, u[:, 1])
    out = {b + s: w[:, k] * (1.0 - past) for k, b in enumerate(('thigh', 'shin', 'foot'))}
    for i in range(len(toes)):
        out[f'toe{i}{s}'] = past * near[:, i]
    return _folded(hold, out, 'thigh' + s, fold)


def flesh_shares(p):
    """His body's own bones' hold on each point: {bone: share}, summing to 1."""
    u = np.asarray(p, float) / source.S - [0.0, 0.0, source.AHEAD]
    out = {}
    left = np.ones(len(u))
    for limb in (_arm, _leg):
        for s in 'LR':
            hold, held = limb(u, s)
            hold = np.minimum(hold, left)
            left = left - hold
            for b, w in held.items():
                out[b] = hold * w
    trunk = _trunk(u)
    heaps_ = {b: share * smooth(*reach, np.linalg.norm(u - np.array(c), axis=1)) for b, (c, reach, share) in heaps().items()}
    under = smooth(0.660, 0.700, u[:, 1])  # (the mantle's hold stops at the throat)
    heaps_['mantle1'] *= under
    over = np.maximum(sum(heaps_.values()), 1.0)
    rest = 1.0 - sum(heaps_.values()) / over
    for b, w in trunk.items():
        out[b] = left * rest * w
    for b, w in heaps_.items():
        out[b] = left * w / over
    return out


def weights(names, points):
    """Per-point weights over the skeleton's bones (N, B)."""
    p = np.asarray(points, float)
    w = np.zeros((len(p), len(names)))
    for b, v in flesh_shares(p).items():
        w[:, names.index(b)] = v
    return w / np.maximum(w.sum(1, keepdims=True), 1e-9)
