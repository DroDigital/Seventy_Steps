"""
Pickman's body as generated and as built on, and its skin's weights (docs/creature_models/pickman.md, Phase 21b). Tripo AI made him from the tale's
words (the fourth take: the sheet has its task): a broad grey-green ghoul stood straight on hocked legs, a brooding short-muzzled dog's face with
upright pointed ears, blooms of mould on his shoulders and thighs, his jaw and breast stained; tripo_body.py brought him unrigged to
build/pickman/body.npz (`--ahead x`). Here he is grown to 1.95 m at the ears' tips as he stands straight (he goes slumped, which brings them to the
1.87 m of data/bodies.ts), and two things the generator left closed are opened: his fingers, which it ran together, are parted along the grooves it cut
between them, and his lower jaw is cut free of the lips that hang over it, so that he can bite.

His left is +x, he faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import region_skin as rs
import soft_skin
import tripo

HIGH = 1.95
VOXEL = 0.005
SHAPE = 'v2'

# the grooves between his fingers, each as made: how far ahead (z) it lies at a height (y), the little finger's first
GROOVES = {
    'L': (((0.640, 0.012), (0.660, 0.043), (0.680, 0.049), (0.700, 0.050), (0.740, 0.050), (0.800, 0.0505)),
          ((0.620, 0.058), (0.640, 0.068), (0.660, 0.079), (0.680, 0.088), (0.720, 0.087), (0.740, 0.086), (0.760, 0.082), (0.800, 0.082)),
          ((0.672, 0.136), (0.680, 0.140), (0.700, 0.134), (0.740, 0.1275), (0.800, 0.126))),
    'R': (((0.655, 0.000), (0.680, 0.015), (0.700, 0.030), (0.720, 0.0365), (0.800, 0.0365)),
          ((0.640, 0.030), (0.660, 0.0365), (0.680, 0.0605), (0.700, 0.065), (0.720, 0.0645), (0.800, 0.0645)),
          ((0.660, 0.087), (0.680, 0.0995), (0.700, 0.111), (0.720, 0.108), (0.740, 0.106), (0.800, 0.112))),
}
WEB = (0.775, 0.600)  # metres up: the fingers are parted from the web between their roots to under their claws
PART = 0.0036  # half as wide as they are parted
JAW = (0.006, 0.0525, 0.133, 1.5940)  # the lower jaw between the hanging lips: its middle across, half its breadth in front, where its hinge lies, its top
MOUTH_DEEP, JAW_FREE = 0.135, 0.165  # how far back the mouth is cut, and the slits beside the jaw
LIPS = 0.0060  # half as high as the mouth is cut
JAW_FROM = 1.530  # the jaw's sides are upright below this, and round over above it

_BODY, _SHAPED = [], []


def made():
    """The body as made, grown (its texture read for the page; read once)."""
    if not _BODY:
        _BODY.append(tripo.Body('pickman', HIGH))
    return _BODY[0]


def _broad(z):
    """Half the lower jaw's breadth at a place ahead: narrower in front."""
    return JAW[1] + 0.012 * rs.smooth(0.25, 0.16, z)


def _arch(x, y, z):
    """The line between his lower jaw and the lips that hang over it: 1 on it, less within the jaw."""
    return ((np.abs(x - JAW[0]) / _broad(z)) ** 3 + (np.maximum(y - JAW_FROM, 0.0) / (JAW[3] - JAW_FROM)) ** 3) ** (1.0 / 3.0)


def _edit(f, g):
    """The fingers parted and the jaw cut free."""
    x, y, z = g[:, 0], g[:, 1], g[:, 2]
    near = np.abs(f) < 0.05
    for s, sx in (('L', 1.0), ('R', -1.0)):
        hand = np.flatnonzero(near & (x * sx > 0.38) & (y < WEB[0] + 0.01) & (y > WEB[1]))
        for groove in GROOVES[s]:
            up, ahead = np.array(groove).T
            hy = y[hand]
            cut = np.maximum(np.abs(z[hand] - np.interp(hy, up, ahead)) - PART, np.maximum(hy - WEB[0], up[0] - 0.012 - hy))
            f[hand] = np.maximum(f[hand], -cut)
    face = np.flatnonzero(near & (np.abs(x) < 0.12) & (y > 1.46) & (y < 1.66) & (z > 0.10))
    fy, fz = y[face], z[face]
    arch = _arch(x[face], fy, fz)
    over = rs.smooth(1.565, 1.590, fy)
    thick = 0.0038 + (LIPS - 0.0038) * over
    deep = JAW_FREE + (MOUTH_DEEP - JAW_FREE) * over
    f[face] = np.maximum(f[face], -np.maximum(np.abs(arch - 1.0) * JAW[1] - thick, deep - fz))
    return f


def shaped():
    """The body to build on (points, quads; cached in its work folder)."""
    if not _SHAPED:
        import tripo_shaped
        key = (SHAPE, HIGH, repr(GROOVES), WEB, PART, JAW, MOUTH_DEEP, JAW_FREE, LIPS, JAW_FROM)
        _SHAPED.append(tripo_shaped.shaped('pickman', made(), VOXEL, _edit, key, far=0.03))
    return _SHAPED[0]


def finger(p, s):
    """Which finger of side `s` each point of a hand lies on, by the grooves between them: 4 the little one, 1 the first."""
    k = np.full(len(p), 4)
    for n, groove in zip((3, 2, 1), GROOVES[s]):
        up, ahead = np.array(groove).T
        k[p[:, 2] > np.interp(p[:, 1], up, ahead)] = n
    return k


def past_neck(p):
    """How far past his throat and nape toward the head each point is, metres."""
    return (p[:, 1] - 1.545) * 0.66 + (p[:, 2] - 0.060) * 0.75


def _regions(p, seg):
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    near = lambda *bones: np.min([seg[b] for b in bones], axis=0)  # noqa: E731
    out = []
    for s, sx in (('L', 1.0), ('R', -1.0)):
        ax = x * sx
        out.append(((ax > 0.045) & (y > 1.735) & (near('ear' + s, 'earb' + s) < 0.062), ['ear' + s, 'earb' + s, 'head'], 0.022))
        hand = (ax > 0.34) & (y < 0.86) & (y > 0.50)
        thumb = hand & (near('th1' + s, 'th2' + s) < 0.034) & (ax < 0.452)
        out.append((thumb, ['th1' + s, 'th2' + s, 'hand' + s], 0.016))
        k = finger(p, s)
        for n in (1, 2, 3, 4):
            mine = hand & (k == n) & (y < 0.815)
            out.append((mine, [f'f{n}1{s}', f'f{n}2{s}', 'hand' + s], 0.016))
        out.append(((ax > 0.32) & (y < 1.0) & (y > 0.50), ['fore' + s, 'hand' + s], 0.035))
        out.append(((ax > 0.30) & (y < 1.22) & (y > 0.50), ['arm' + s, 'fore' + s], 0.040))
        out.append(((ax > 0.17) & (y > 1.20) & (y < 1.60), ['chest', 'neck', 'clav' + s, 'arm' + s], 0.060))
        out.append(((ax > 0.0) & (y < 0.125), ['foot' + s, 'toe' + s, 'meta' + s], 0.026))
        out.append(((ax > 0.0) & (y < 0.36), ['shin' + s, 'meta' + s], 0.035))
        out.append(((ax > 0.015) & (y < 0.90), ['hips', 'thigh' + s, 'shin' + s], 0.055))
    out.append((past_neck(p) > 0.09, ['head'], 0.03))
    out.append(((y > 1.36), ['chest', 'neck', 'clavL', 'clavR'], 0.060))
    out.append((y > 0.0, ['hips', 'belly', 'spine', 'chest'], 0.070))
    return out


ROUNDS = 80


def _jaw(p):
    """The lower jaw's share: the block cut free between the hanging lips, let into the throat below and behind."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    return rs.smooth(0.125, 0.175, z) * (_arch(x, y, z) < 1.0) * rs.smooth(1.500, 1.532, y)


def _moved(w, names, share, to, froms):
    """`share` of each point's weight on the bones `froms` moved to the bone `to`."""
    for f in froms:
        moved = w[:, names.index(f)] * share
        w[:, names.index(f)] -= moved
        w[:, names.index(to)] += moved
    return w


def weights(names, sk, points):
    p, names = np.asarray(points, float), list(names)
    y = p[:, 1]
    w = rs.weights(p, sk, names, _regions)
    t = past_neck(p)
    w = _moved(w, names, rs.smooth(-0.035, 0.085, t) * (y > 1.36) * (np.abs(p[:, 0]) < 0.24), 'head', ('neck', 'chest', 'clavL', 'clavR'))
    if len(p) == len(shaped()[0]):
        free = 1.0 - 0.9 * rs.smooth(0.03, 0.08, t)
        free = np.where((np.abs(p[:, 0]) > 0.34) & (p[:, 1] < 0.83) & (p[:, 1] > 0.50), 0.10, free)
        w = soft_skin.softened(w, shaped()[1], ROUNDS, free)
    w = _moved(w, names, _jaw(p), 'jaw', ('head', 'neck', 'chest'))
    return w / np.maximum(w.sum(1, keepdims=True), 1e-9)
