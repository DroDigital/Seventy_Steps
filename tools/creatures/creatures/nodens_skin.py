"""
What carries each point of the god himself (docs/creature_models/nodens.md, Phase 21a), by where it is on the body as measured (nodens_plan.py): the
trunk by its height with a soft joint at each bone's root, an arm from the shoulder out along its own line (it was made held out low, so an
upright plane would cut the flank), the fingers by the nearest, the jaw below the line of the lips, and his two legs in their one cloth as one limb.
His left is +x, he faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import region_skin as rs
from nodens_plan import FINGERS, HANDS, J

MOUTH = 2.152  # the line his lips meet on, at the front of the face


def _unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


def _seg(p, a, b):
    """How far each point is from the line between two joints, and how far along it."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip((p - a) @ d / (d @ d), 0.0, 1.0)
    return np.linalg.norm(p - a - t[:, None] * d, axis=1), t


def _column(p):
    """The trunk's shares, from the feet up."""
    y, z = p[:, 1], p[:, 2]
    joints = (('legs1', 0.0, 0.0), ('legs1', J['knee'][1], 0.10), ('hips', J['hips'][1] - 0.02, 0.09), ('spine', J['spine'][1] + 0.01, 0.075),
              ('chest', J['chest'][1], 0.085), ('neck', J['neck'][1], 0.045), ('head', J['head'][1], 0.035))
    out = {'legs2': np.ones(len(p))}
    below = 'legs2'
    for name, at, soft in joints[1:]:
        t = y
        if name == 'head':  # (its plane leans: the chin is the skull's, the nape the neck's)
            t = y + 0.62 * (z - 0.02)
        elif name == 'neck':
            t = y - 0.35 * z
        share = rs.smooth(at - soft, at + soft, t)
        out[name] = out[below] * share
        out[below] = out[below] - out[name]
        below = name
    return out


def _arm(p, s):
    """How far each point is the `s` arm's (0..1), how far the shoulder's, and the arm's own shares."""
    m = 1.0 if s == 'L' else -1.0
    side = lambda n: np.array(J[n]) * [m, 1.0, 1.0]  # noqa: E731
    sh, el, wr = side('shoulder'), side('elbow'), side('wrist')
    x, y = p[:, 0] * m, p[:, 1]
    t = (p - sh) @ _unit(el - sh)
    edge = np.interp(y, [1.30, 1.55, 1.70, 1.80, 1.88, 1.96, 2.04], [0.40, 0.315, 0.300, 0.290, 0.235, 0.175, 0.150])  # (the flank's own side)
    out = rs.smooth(edge, edge + 0.085, x) * rs.smooth(-0.115, 0.065, t)
    out = np.where((x > 0.43) & (y > 0.9), 1.0, out)
    clav = rs.smooth(0.05, 0.16, x) * rs.smooth(1.78, 1.92, y) * rs.smooth(2.10, 2.03, y) * (1.0 - out)
    bend = _unit(_unit(el - sh) + _unit(wr - el))
    fore = rs.smooth(-0.062, 0.062, (p - el) @ bend) * (x > 0.38)
    hand_way = _unit(np.mean([HANDS[s][f][0] for f in FINGERS], 0) - wr)
    fold = _unit(_unit(wr - el) + hand_way)
    hand = rs.smooth(-0.030, 0.040, (p - wr) @ fold) * (x > 0.75)
    w = {'arm' + s: 1.0 - fore, 'fore' + s: fore * (1.0 - hand), 'hand' + s: hand}

    line = {f: np.minimum(_seg(p, a, b)[0], _seg(p, b, c)[0]) for f, (a, b, c) in HANDS[s].items()}
    names = list(HANDS[s])
    near = np.stack([line[f] for f in names], 1)
    which = near.argmin(1)
    for k, f in enumerate(names):
        a, b, c = (np.array(v) for v in HANDS[s][f])
        way = _unit(b - a)
        root = -0.026 if f == 'th' else -0.014
        out_of = rs.smooth(root, root + 0.034, (p - a) @ way) * (which == k) * hand * (near[:, k] < 0.050)
        tip = rs.smooth(-0.013, 0.013, (p - b) @ _unit(_unit(b - a) + _unit(c - b)))
        w[f'{f}a{s}'], w[f'{f}b{s}'] = out_of * (1.0 - tip), out_of * tip
        w['hand' + s] = w['hand' + s] - out_of
    return out, 0.82 * clav, w


def shares(p):
    """{bone: each point's share}, for points of the god as measured."""
    p = np.asarray(p, float)
    out = _column(p)
    # the jaw: below the lips in front of the ears; between them the skin stretches, dark inside (nodens_paint.py)
    lips = MOUTH + 0.32 * np.maximum(0.0, 0.165 - p[:, 2])
    front = rs.smooth(0.030, 0.095, p[:, 2]) * rs.smooth(0.125, 0.085, np.abs(p[:, 0]))
    jaw = rs.smooth(lips + 0.006, lips - 0.008, p[:, 1]) * front * rs.smooth(1.94, 2.00, p[:, 1])
    taken = np.clip(out['head'] + out['neck'], 0.0, 1.0) * jaw
    whole = np.maximum(out['head'] + out['neck'], 1e-9)
    for n in ('head', 'neck'):
        out[n] = out[n] * (1.0 - taken / whole * (whole > 1e-6))
    out['jaw'] = taken
    for s in 'LR':
        arm, clav, w = _arm(p, s)
        for n in out:
            out[n] = out[n] * (1.0 - arm - clav)
        out['clav' + s] = clav
        for n, v in w.items():
            out[n] = v * arm
    return out
