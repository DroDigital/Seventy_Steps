"""His gloves: a hand of clay (tools/creatures/sdf.py) drawn flat, fingers along -y from the wrist, the palm toward his middle (+x for the right), the thumb
ahead (+z), as his wrist's frame has it (src/render/playerHands.ts bends it). Leather: a seam round the thumb, three lines on the back, a strap at the wrist."""
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'creatures'))
import sdf

# the joints, right hand, metres from the wrist: each digit's knuckles and its tip
DIGITS = {
    'index': [(-0.003, -0.093, 0.0335), (0.000, -0.139, 0.0385), (0.003, -0.167, 0.0405), (0.006, -0.191, 0.0415)],
    'middle': [(-0.006, -0.098, 0.0110), (-0.003, -0.148, 0.0120), (0.000, -0.179, 0.0125), (0.003, -0.204, 0.0125)],
    'ring': [(-0.004, -0.093, -0.0115), (-0.001, -0.139, -0.0145), (0.002, -0.169, -0.0160), (0.005, -0.193, -0.0165)],
    'little': [(0.001, -0.084, -0.0325), (0.003, -0.120, -0.0385), (0.005, -0.143, -0.0410), (0.007, -0.164, -0.0425)],
    'thumb': [(0.012, -0.026, 0.0270), (0.024, -0.063, 0.0520), (0.028, -0.093, 0.0670), (0.029, -0.119, 0.0760)],
}
THICK = {'index': (0.0128, 0.0116, 0.0106, 0.0088), 'middle': (0.0132, 0.0119, 0.0108, 0.0090), 'ring': (0.0126, 0.0114, 0.0104, 0.0086),
         'little': (0.0115, 0.0103, 0.0094, 0.0078), 'thumb': (0.0180, 0.0150, 0.0130, 0.0100)}
ORDER = ['index', 'middle', 'ring', 'little']


def joints(side):
    """[(name, parent's name or None for the wrist, place)] in the order the file holds them."""
    m = np.array([1 if side == 'R' else -1, 1, 1])
    out = [('palm' + side, None, np.array([0.0, -0.004, 0.0]) * m), ('thumbBase' + side, 'palm' + side, np.array(DIGITS['thumb'][0]) * m)]
    for d in ORDER:
        for k in range(3):
            out.append((f'{d}{side}{k}', f'{d}{side}{k - 1}' if k else 'palm' + side, np.array(DIGITS[d][k]) * m))
    for k in range(2):
        out.append((f'thumb{side}{k}', f'thumb{side}{k - 1}' if k else 'thumbBase' + side, np.array(DIGITS['thumb'][k + 1]) * m))
    return out


def clay():
    """The right hand."""
    c = sdf.Clay()
    # the wrist and the cuff of the glove, going up into the sleeve
    c.cone('palm', (0.001, 0.062, 0.000), (0.000, 0.012, 0.000), 0.0300, 0.0262, squash=(1.0, 0.86), across=(0, 0, 1), k=0.0)
    c.cone('palm', (0.000, 0.014, 0.000), (-0.001, -0.022, 0.001), 0.0270, 0.0300, squash=(1.0, 0.72), across=(0, 0, 1), k=0.018)
    # the palm: four rays, the pads of the thumb and of the little finger's side
    for d in ORDER:
        a = np.array(DIGITS[d][0])
        c.cone('palm', (a[0] * 0.3, -0.018, a[2] * 0.52), a, 0.0165, THICK[d][0] + 0.0010, k=0.012)
    c.ball('palm', (0.012, -0.046, 0.0245), (0.0125, 0.0300, 0.0165), k=0.014)
    c.ball('palm', (0.010, -0.050, -0.0200), (0.0105, 0.0300, 0.0140), k=0.012)
    for d in ORDER:
        p, r = [np.array(q) for q in DIGITS[d]], THICK[d]
        for k in range(3):
            end = p[k + 1] if k < 2 else p[3] + np.array([0, 0.007, 0])
            c.cone(f'{d}{k}', p[k], end, r[k], r[k + 1], k=0.0045 if k else 0.0070)
        for k in (0, 1, 2):  # the knuckles stand on the back
            c.ball(f'{d}{k}', p[k] + np.array([-0.0030 if k == 0 else -0.0012, 0, 0]), r[k] * (1.0 if k == 0 else 0.99), k=0.007)
    p, r = [np.array(q) for q in DIGITS['thumb']], THICK['thumb']
    c.cone('thumbBase', p[0], p[1], r[0], r[1], k=0.016)
    c.cone('thumb0', p[1], p[2], r[1], r[2], k=0.005)
    c.cone('thumb1', p[2], p[3] - (p[3] - p[2]) * 0.2, r[2], r[3], k=0.004)
    return c


def hand(side, h=0.0022):
    """(points, triangles) of the glove, closed, in the wrist's frame."""
    f, origin = sdf.field_of(clay(), h)
    P, Q = sdf.surface_nets(f, origin, h)
    T = np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]])
    if side == 'L':
        P = P * [-1, 1, 1]
        T = T[:, ::-1]
    return P, T


def _along(q, a, b):
    ab = b - a
    t = np.clip(((q - a) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(q - a - t[:, None] * ab, axis=1), t


def weights(q, side):
    """The glove's points on its joints: (points, len(joints)) shares. A digit's own by which capsule it is nearest, eased over each knuckle and into the web."""
    m = np.array([1 if side == 'R' else -1, 1, 1])
    q = q * m
    names = [j[0] for j in joints('R')]
    col = {n: i for i, n in enumerate(names)}
    W = np.zeros((len(q), len(names)))
    own = np.full(len(q), 1e9)
    best = np.zeros(len(q), int)
    digits = ORDER + ['thumb']
    along = np.zeros((len(q), 5))
    for i, d in enumerate(digits):
        p = [np.array(v) for v in DIGITS[d]]
        for k in range(3):
            r, t = _along(q, p[k], p[k + 1])
            r = r - THICK[d][k]
            take = r < own
            own[take], best[take] = r[take], i
            s = np.where(take, k + t, along[:, i])
            along[:, i] = s
    # along the rays of the palm nothing is a finger's: it begins a little before its knuckle
    out = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
    for i, d in enumerate(digits):
        of = best == i
        if not of.any():
            continue
        p = [np.array(v) for v in DIGITS[d]]
        x = q[of]
        # how far past each joint a point lies, over the bone's own direction, metres
        share = np.ones(of.sum())
        ks = ['thumbBaseR', 'thumbR0', 'thumbR1'] if d == 'thumb' else [f'{d}R{k}' for k in range(3)]
        reach = (0.012, 0.0075, 0.0065) if d != 'thumb' else (0.016, 0.0100, 0.0080)
        prev = np.ones(of.sum())
        parts = []
        for k in range(3):
            u = p[k + 1] - p[k]
            before = p[k] - (p[k - 1] if k else np.array([p[k][0] * 0.4, -0.015, p[k][2] * 0.5]))
            way = u / np.linalg.norm(u) + before / np.linalg.norm(before)
            past = (x - p[k]) @ (way / np.linalg.norm(way))
            parts.append(out(-reach[k], reach[k], past))
        w0 = parts[0] * (1 - parts[1])
        w1 = parts[0] * parts[1] * (1 - parts[2])
        w2 = parts[0] * parts[1] * parts[2]
        rows = np.flatnonzero(of)
        W[rows, col['palmR']] = 1 - parts[0]
        for kk, w in zip(ks, (w0, w1, w2)):
            W[rows, col[kk]] = w
    return W
