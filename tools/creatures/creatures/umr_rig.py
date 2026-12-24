"""
The bones of 'Umr at-Tawil (docs/creature_models/umr_at_tawil.md, Phase 19c), and where all of him stands (metres; his left +x, his face, if he has
one, +z, the floor nought). One cloth hangs from a crown at three metres to a hem that never touches the floor. A spine carries the
head and what is under it, twelve chains the skirts; six bones push the cloth out from within, for whatever is a shoulder that minute;
two long folds go out from it, and there is a sphere in them. `light` and `aura` carry nothing: their swell is how far the sphere is lit, and the
nimbus (render/models/modelGleam.ts).
"""

from __future__ import annotations

import numpy as np

TALL, FOOT = 2.70, 0.30  # metres of cloth, and how far off the floor it hangs
CROWN = FOOT + TALL
WIDE = ((0.0, 1.78), (0.20, 1.62), (0.45, 1.40), (0.70, 1.20), (0.82, 1.12), (0.90, 1.10), (1.0, 1.10))  # how much wider it is laid than it was made, by its height
DEEP = ((0.0, 2.20), (0.20, 1.98), (0.45, 1.68), (0.70, 1.38), (0.82, 1.26), (0.90, 1.22), (1.0, 1.22))

SPINE = (0.95, 1.25, 1.52, 1.78, 2.02, 2.25, 2.48, 2.70)  # the joints' heights; the last is the head's
SPINES = [f'sp{k}' for k in range(len(SPINE))]
HEAD = SPINES[-1]

CHAINS, LINKS = 12, 5
TOP, LINK = 1.50, 0.24  # where the skirts' chains begin, and the length of a bone
ANGLES = np.radians(15.0 + 30.0 * np.arange(CHAINS))  # round him: 0 ahead, a quarter turn his left
SKIRT_AT = 'sp2'  # what they hang from

SHAPES = {  # whatever they are that minute: where the cloth is pushed, how far round, and the way out
    'sh0': ((0.36, 2.36, 0.02), 0.21, (0.80, 0.55, 0.10)),
    'sh1': ((-0.35, 2.32, 0.00), 0.21, (-0.85, 0.40, 0.05)),
    'sh2': ((0.46, 1.86, 0.16), 0.20, (0.80, 0.05, 0.60)),
    'sh3': ((-0.50, 1.66, 0.02), 0.22, (-1.0, 0.0, 0.15)),
    'sh4': ((0.06, 2.14, -0.32), 0.24, (0.10, 0.25, -1.0)),
    'sh5': ((0.0, 2.98, -0.02), 0.15, (0.10, 1.0, -0.15)),
}
SHAPED = {'sh0': 'sp5', 'sh1': 'sp5', 'sh2': 'sp4', 'sh3': 'sp3', 'sh4': 'sp5', 'sh5': 'sp7'}  # and what carries each

SIDES = {'L': 1.0, 'R': -1.0}
FOLDS = 8  # bones in a fold
FOLD = 1.76  # metres of it
MOUTH = 1.36  # how much wider a fold is laid than it was made
OUT = np.array([0.235, 2.33, 0.150])  # where the left one leaves the cloth: under it, at the shoulder
LAID = np.array([0.42, -0.42, 0.80])  # and the way it is laid at rest, straight
SPHERE = np.array([0.0, 1.72, 0.66])  # where the sphere is carried
ROUND = 0.25  # metres from its middle to its rim

RAYS = 14  # the tongues of the nimbus
BLAZE = np.array([0.0, 2.80, -0.05])  # where they come from: behind the head


def _by(table, h):
    x, y = np.asarray(table, float).T
    return np.interp(h, x, y)


def shroud_place(q, n=None):
    """Points of the cloth as generated, one high, where they hang on him (and their normals)."""
    q = np.asarray(q, float)
    w, d = _by(WIDE, q[:, 1]), _by(DEEP, q[:, 1])
    out = np.stack([q[:, 0] * w * TALL, FOOT + q[:, 1] * TALL, q[:, 2] * d * TALL], 1)
    if n is None:
        return out
    m = np.asarray(n, float) / np.stack([w, np.ones(len(w)), d], 1)
    return out, m / np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-9)


def unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


def fold_root(s):
    return OUT * [SIDES[s], 1.0, 1.0]


def fold_frame(s):
    """How a fold lies at rest: its columns across it, along it, and off it."""
    along = unit(LAID * [SIDES[s], 1.0, 1.0])
    off = np.array([0.0, 1.0, 0.0])
    off = unit(off - along * (off @ along))
    return np.stack([np.cross(along, off), along, off], 1)


def fold_at(s, t):
    """A place down the middle of a fold at rest, `t` of its bones along."""
    return fold_root(s) + fold_frame(s)[:, 1] * (FOLD * t / FOLDS)


def fold_place(q, s, n=None):
    """Points of the fold as generated (one high, gathered at its top) where they lie at rest; the right one is the left turned over."""
    q = np.asarray(q, float)
    f, x = fold_frame(s), SIDES[s]
    wide = MOUTH * FOLD * (1.0 + 0.16 * np.clip(1.0 - q[:, 1] / 0.16, 0.0, 1.0))  # (its mouth opened, for what sits in it)
    local = np.stack([q[:, 0] * x * wide, (0.985 - q[:, 1]) * FOLD, q[:, 2] * wide], 1)
    out = fold_root(s) + local @ f.T
    if n is None:
        return out
    m = np.stack([n[:, 0] * x / MOUTH, -n[:, 1], n[:, 2] / MOUTH], 1) @ f.T
    return out, m / np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-9)


def fold(s):
    return [f'fold{s}{k}' for k in range(FOLDS)]


def ray(k):
    """A tongue of the nimbus: the way it goes, how long it is, and the way it lies flat."""
    a = 2.399963 * k + 0.4  # (each a golden turn round from the last)
    up = 0.30 + 0.70 * ((k + 0.5) / RAYS) ** 0.8
    level = np.sqrt(max(1.0 - up * up, 0.0))
    way = unit([level * np.sin(a), up, 0.75 * level * np.cos(a) - 0.12])
    long = 0.44 + 0.40 * up ** 2 + 0.09 * np.sin(2.7 * k)
    return way, long, unit(np.cross(way, [np.cos(a), 0.2, np.sin(1.7 * a)]))


def skirt(i):
    return [f'k{i:02d}{j}' for j in range(LINKS)]


SKIRTS = [n for i in range(CHAINS) for n in skirt(i)]
NIMBUS = [f'ray{k:02d}{e}' for k in range(RAYS) for e in 'ab']


def bones(sk, radii):
    """`radii[i][j]`: how far out the cloth hangs at the joint `j` of the chain `i` (umr_whole.hung)."""
    sk.bone('root', None, (0, 0, 0))
    for k, y in enumerate(SPINE):
        sk.bone(SPINES[k], SPINES[k - 1] if k else 'root', (0.0, y, 0.0))
    for n, (at, _, _) in SHAPES.items():
        sk.bone(n, SHAPED[n], at)
    for i, a in enumerate(ANGLES):
        for j, n in enumerate(skirt(i)):
            r = radii[i][j]
            beside = [skirt((i + d) % CHAINS)[j] for d in (-1, 1) if (i + d) % CHAINS < i]
            sk.bone(n, skirt(i)[j - 1] if j else SKIRT_AT, (r * np.sin(a), TOP - LINK * j, r * np.cos(a)), kin=tuple(beside))
    for s in SIDES:
        for k, n in enumerate(fold(s)):
            sk.bone(n, fold(s)[k - 1] if k else 'sp5', fold_at(s, k))
    sk.bone('sphere', 'root', SPHERE)
    sk.bone('light', 'sphere', SPHERE)
    sk.bone('aura', HEAD, BLAZE)
    for k in range(RAYS):
        way, long, _ = ray(k)
        sk.bone(f'ray{k:02d}a', 'aura', BLAZE + way * 0.10)
        sk.bone(f'ray{k:02d}b', f'ray{k:02d}a', BLAZE + way * (0.10 + 0.45 * long))
    return sk
