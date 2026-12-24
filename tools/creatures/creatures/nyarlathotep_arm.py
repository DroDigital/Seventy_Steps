"""
The arm both of Nyarlathotep's bodies are given (docs/creature_models/nyarlathotep.md, Phase 20e): one man's left forearm and open hand, generated
once with Tripo AI, one high from the cut of its upper arm to its longest finger, its palm to +z and its thumb to -x. Where its joints are in it, and
what each of its joints carries. The Pharaoh has it twice, at his sleeves' ends; the Crawling Chaos has it ten times over, and never with five fingers.
"""

from __future__ import annotations

import numpy as np

from shells import smooth

ELBOW, WRIST = np.array([0.036, 0.190, 0.003]), np.array([0.029, 0.645, 0.023])
JOINTS = {  # each digit from its knuckle: three joints and its tip
    'th': np.array([(-0.022, 0.690, 0.030), (-0.082, 0.768, 0.038), (-0.108, 0.804, 0.038), (-0.127, 0.830, 0.034)]),
    'in': np.array([(-0.020, 0.788, -0.002), (-0.034, 0.878, -0.022), (-0.045, 0.930, -0.030), (-0.053, 0.978, -0.038)]),
    'mi': np.array([(0.016, 0.795, -0.008), (0.013, 0.891, -0.033), (0.011, 0.946, -0.041), (0.011, 1.002, -0.049)]),
    'ri': np.array([(0.048, 0.784, -0.008), (0.057, 0.882, -0.030), (0.063, 0.931, -0.038), (0.067, 0.979, -0.046)]),
    'pi': np.array([(0.078, 0.766, 0.000), (0.104, 0.862, -0.010), (0.114, 0.898, -0.014), (0.119, 0.930, -0.019)]),
}
THICK = {'th': 0.020, 'in': 0.015, 'mi': 0.015, 'ri': 0.014, 'pi': 0.013}
WEB = {'th': 0.760, 'in': 0.833, 'mi': 0.836, 'ri': 0.836, 'pi': 0.826}  # the height each comes free of the hand at


def along(p, line):
    """How far each point is from a line of joints, and how far along it it lies (0 at the first, one a joint, going on past the last)."""
    p = np.asarray(p, float)
    best, at = np.full(len(p), np.inf), np.zeros(len(p))
    for k in range(len(line) - 1):
        a, b = line[k], line[k + 1]
        d = b - a
        t = (p - a) @ d / (d @ d)
        t = np.clip(t, -0.6 if k == 0 else 0.0, 1.6 if k == len(line) - 2 else 1.0)
        far = np.linalg.norm(p - a - np.clip(t, 0.0, 1.0)[:, None] * d, axis=1)
        on = far < best
        best[on], at[on] = far[on], (k + t)[on]
    return best, at


def digits(p):
    """Which digit each point is of (its name's place in JOINTS), how far along it it lies, and how far it is that digit's and not the hand's."""
    names = list(JOINTS)
    d, at = zip(*(along(p, JOINTS[n]) for n in names))
    d = np.stack([v / THICK[n] for v, n in zip(d, names)], 1)
    k = d.argmin(1)
    at = np.stack(at, 1)[np.arange(len(k)), k]
    y = np.asarray(p, float)[:, 1]
    free = np.zeros(len(k))
    for i, n in enumerate(names):
        on = k == i
        if n == 'th':  # (the thumb's ball is the hand's; it comes free by how far out it stands)
            free[on] = smooth(0.35, 1.05, at[on]) * smooth(4.5, 1.8, d[on, i]) + 0.45 * smooth(-0.1, 0.35, at[on]) * smooth(3.0, 1.2, d[on, i]) * smooth(1.05, 0.35, at[on])
        else:
            free[on] = smooth(WEB[n] - 0.045, WEB[n] + 0.006, y[on]) * smooth(4.0, 2.4, d[on, i])
    return names, k, at, np.clip(free, 0.0, 1.0)


def shares(p, up, fore, hand, finger, elbow=0.040):
    """What carries each point: `up` the upper arm, `fore`, `hand`, and finger(digit, joint 1..3)'s bones (None: that digit it has not)."""
    p = np.asarray(p, float)
    y = p[:, 1]
    e, w = smooth(ELBOW[1] - elbow, ELBOW[1] + elbow, y), smooth(WRIST[1] - 0.045, WRIST[1] + 0.035, y)
    out = {up: 1.0 - e, fore: e * (1.0 - w)}
    held = e * w
    names, k, at, free = digits(p)
    for i, n in enumerate(names):
        on = (k == i) & (free > 0.0)
        bones = [finger(n, j) for j in (1, 2, 3)]
        if not on.any() or bones[0] is None:
            continue
        j2, j3 = smooth(0.72, 1.28, at), smooth(1.72, 2.28, at)
        for b, v in zip(bones, (1.0 - j2, j2 * (1.0 - j3), j2 * j3)):
            out[b] = out.get(b, np.zeros(len(p))) + np.where(on, held * free * v, 0.0)
        held = np.where(on, held * (1.0 - free), held)
    out[hand] = held
    return out
