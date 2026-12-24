"""
The old general of Ulthar's body as generated, stood square, and its skin's weights (docs/creature_models/cats_of_ulthar.md, Phase 21b).
Tripo AI made a thickset brown tabby tom, grizzled at the muzzle, a plain dark collar on him (the second take: the sheet has its task);
tripo_body.py brought it unrigged to build/cats_of_ulthar/body.npz (`--ahead x`). Here he is grown to 0.55 m at the ears' tips (H of
data/bodies.ts), and what the generator posed is undone: he stood 28 degrees askew with his head turned 41 degrees to his left, at the
camera; his paws are set square; and his tail, made short, is grown by a half along its own line, so that it goes round his feet.

His left is +x, he faces +z; metres.
"""

from __future__ import annotations

import os

import numpy as np

import region_skin as rs
import soft_skin
import tripo

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(os.path.dirname(HERE), 'build', 'cats_of_ulthar')
HIGH = 0.55
SHAPE = 'v3'

ASKEW = 28.0  # degrees: how he stood to his left of ahead
SET = (0.041, 0.0, -0.04)  # and off the middle
TURN = -41.0  # degrees: his head brought back to the front...
SKULL = (0.086, 0.31)  # ...about the skull's upright axis (x, z), as it lies once he is stood straight
ONTO = (-0.086, 0.0, 0.0)  # and brought over the line of his trunk
NECK = ((0.006, 0.36, 0.18), (0.075, 0.45, 0.29))  # the neck's root and the skull's middle: the turn eased in along this line
EASE = (0.15, 0.80)
PAWS = {  # each paw's middle (x, z) as he stood, and where it is set: square, the legs above taking less of it the higher
    'foreR': ((-0.047, 0.221), (-0.072, 0.205)), 'foreL': ((0.103, 0.179), (0.072, 0.205)),
    'hindR': ((-0.096, -0.181), (-0.080, -0.194)), 'hindL': ((0.072, -0.207), (0.080, -0.194)),
}
LEG = (0.30, 0.10)  # metres up: a leg has none of it above the first, all of it below the second
TAIL = np.array([(0.012, 0.375, -0.285), (0.022, 0.330, -0.330), (0.030, 0.295, -0.375), (0.040, 0.282, -0.420), (0.062, 0.290, -0.455),
                 (0.075, 0.330, -0.478), (0.080, 0.385, -0.485)])  # its line as he stood, root to tip
LONGER = 0.5

_BODY, _SHAPED = [], []


def _about(p, axis, degrees, share=1.0):
    """Points turned about an upright axis (x, z), each by its share."""
    a = np.radians(degrees) * share
    x, z = p[:, 0] - axis[0], p[:, 2] - axis[1]
    out = p.copy()
    out[:, 0] = axis[0] + x * np.cos(a) + z * np.sin(a)
    out[:, 2] = axis[1] - x * np.sin(a) + z * np.cos(a)
    return out


def _along(p, line):
    """Each point's place on a line of joints: (how far from it, the nearest point on it)."""
    best, at = np.full(len(p), np.inf), np.zeros_like(p)
    for a, b in zip(line, line[1:]):
        d = b - a
        t = np.clip(((p - a) @ d) / (d @ d), 0.0, 1.0)
        c = a + t[:, None] * d
        off = np.linalg.norm(p - c, axis=1)
        near = off < best
        best[near], at[near] = off[near], c[near]
    return best, at


def straight(p):
    """Points of the body as made carried to where they are once he stands square and looks ahead."""
    p = _about(np.asarray(p, float), (0.0, 0.0), ASKEW) + SET
    a, b = (np.asarray(v, float) for v in NECK)
    w = rs.smooth(EASE[0], EASE[1], ((p - a) @ (b - a)) / ((b - a) @ (b - a))) * rs.smooth(0.10, 0.17, p[:, 2])
    p = _about(p, SKULL, TURN, w) + np.outer(w, ONTO)
    low = rs.smooth(LEG[0], LEG[1], p[:, 1])
    for name, (was, to) in PAWS.items():
        fore, left = name.startswith('fore'), name.endswith('L')
        mine = low * ((p[:, 2] > 0.0) == fore) * ((p[:, 0] > 0.0) == left)
        p[:, 0] += mine * (to[0] - was[0])
        p[:, 2] += mine * (to[1] - was[1])
    off, at = _along(p, TAIL)
    mine = rs.smooth(-0.262, -0.30, p[:, 2]) * (off < 0.075)
    p += LONGER * (at - TAIL[0]) * mine[:, None]
    return p


def made():
    """The body as made, stood square (its texture read for the page; read once)."""
    if not _BODY:
        b = tripo.Body('cats_of_ulthar', HIGH)
        b.P = straight(b.P)
        _BODY.append(b)
    return _BODY[0]


VOXEL = 0.003
THIN = 0.0036  # metres: what is thinner than twice this about the face is a whisker, and is taken off (laid back finer: `whiskers`)
MOUTH = (0.3705, 0.38, 0.25, 0.352)  # the line between his lips: its height in the middle, how it falls to the sides and backward, and where it is met
GAPE = 0.0030  # half as high as the mouth is cut (the jaw is carried shut on it: `base`)
SLEEK = (2.0, 0.0010)  # how far about (voxels) the coat is laid flat, and how far out of the fur (metres) it is taken from
CORNER, DEEP = 0.036, 0.288  # the mouth's corners across, and how far back it goes


def lip(x, z):
    """How high the line between his lips is at a place across and ahead."""
    return MOUTH[0] - MOUTH[1] * np.abs(x) - MOUTH[2] * (MOUTH[3] - z)


def _face(p):
    """Where the whiskers are looked for: the muzzle's sides and over the eyes, not the ears."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    return (z > 0.258) & (((y > 0.29) & (y < 0.44) & (np.abs(x) > 0.012)) | ((y > 0.445) & (y < 0.505) & (z > 0.285)))


def _edit(f, g):
    """The whiskers opened away (a ball of THIN rolled inside the face reaches everything but them), the tufts Tripo cut into the fur laid flat (they
    are on his page too, and a body of five thousand triangles kept of them only creases), and the mouth cut."""
    from scipy.ndimage import distance_transform_edt, gaussian_filter
    axes = [np.unique(g[:, a]) for a in range(3)]
    shape = tuple(len(a) for a in axes)
    core = (f < -THIN).reshape(shape)
    rolled = (distance_transform_edt(~core) * VOXEL - THIN).reshape(-1)
    more = np.maximum(rolled - f, 0.0) * _face(g)
    f = f + more * rs.smooth(0.0012, 0.003, more)  # (only where a whisker stood: the fur beside it keeps Tripo's own surface)
    x, y, z = g[:, 0], g[:, 1], g[:, 2]
    box = np.clip(f, -4 * VOXEL, 4 * VOXEL).reshape(shape)
    sleek = gaussian_filter(box - SLEEK[1], SLEEK[0]).reshape(-1) + SLEEK[1]  # (from a little outside, so that two tufts that touch are one)
    t = past_collar(g)
    coat = rs.smooth(-0.008, -0.030, t) * (0.35 + 0.65 * rs.smooth(0.045, 0.085, y))
    light = gaussian_filter(box, 0.9).reshape(-1)  # (his face, his ears and his toes: only the grain)
    near = np.abs(f) < 3 * VOXEL
    f = np.where(near, light + (sleek - light) * coat, f)
    side = np.clip((CORNER - np.abs(x)) / 0.010, 0.0, 1.0)
    slot = np.maximum(np.abs(y - lip(x, z)) - GAPE * np.sqrt(side), np.maximum(DEEP - z, np.abs(x) - CORNER))
    return np.maximum(f, -slot)


def shaped():
    """The body to build on: squared, closed and drawn again without its whiskers, the mouth cut (points, quads; cached in its work folder)."""
    if not _SHAPED:
        import tripo_shaped
        key = (SHAPE, ASKEW, SET, TURN, SKULL, ONTO, NECK, EASE, tuple(PAWS.items()), LEG, TAIL.tolist(), LONGER, THIN, MOUTH, GAPE, CORNER, DEEP, SLEEK, 'sleek')
        _SHAPED.append(tripo_shaped.shaped('cats_of_ulthar', made(), VOXEL, _edit, key, far=0.03))
    return _SHAPED[0]


COLLAR = ((0.405, 0.245), (0.774, 0.633))  # the collar's plane: a point on it (y, z), and the way out of it toward the head


def past_collar(p):
    """How far past the collar toward the head each point is, metres."""
    (y, z), (up, on) = COLLAR
    return (p[:, 1] - y) * up + (p[:, 2] - z) * on


def _regions(p, seg):
    """Each region and the bones that share it, first come first served: the ears, the tail clear of the rump, each paw and each leg by its
    side, the shoulders and the haunches in the trunk's skin, the head past his collar, the collar whole on the neck, the rest the trunk's."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    near = lambda *bones: np.min([seg[b] for b in bones], axis=0)  # noqa: E731
    out = []
    for s, sx in (('L', 1.0), ('R', -1.0)):
        out.append(((x * sx > 0.03) & (y > 0.498) & (near('ear' + s, 'earb' + s) < 0.034), ['ear' + s, 'earb' + s, 'head'], 0.013))
    out.append(((z < -0.305) & (near(*TAIL_BONES) < 0.06), TAIL_BONES, 0.018))
    for s, sx in (('L', 1.0), ('R', -1.0)):
        mine = x * sx > 0.0
        out.append((mine & (z > 0.10) & (y < 0.05), ['fore' + s, 'paw' + s, 'toe' + s], 0.013))
        out.append((mine & (z > 0.08) & (z < 0.27) & (y < 0.15), ['arm' + s, 'fore' + s, 'paw' + s], 0.018))
        out.append(((x * sx > 0.035) & (z > 0.06) & (z < 0.29) & (y < 0.34) & (near('arm' + s, 'fore' + s, 'scap' + s) < 0.075), ['chest', 'scap' + s, 'arm' + s, 'fore' + s], 0.030))
        out.append((mine & (z < -0.05) & (y < 0.05), ['meta' + s, 'foot' + s, 'htoe' + s], 0.013))
        out.append((mine & (z < -0.19) & (y < 0.125), ['shin' + s, 'meta' + s, 'foot' + s], 0.016))
        out.append(((x * sx > 0.022) & (z < -0.03) & (y < 0.30) & (near('thigh' + s, 'shin' + s) < 0.085), ['hips', 'thigh' + s, 'shin' + s], 0.032))
    t = past_collar(p)
    fore = (z > 0.12) & (y > 0.29)
    out.append((fore & (t > 0.030), ['head'], 0.02))
    out.append((fore & (np.abs(t) <= 0.030) & (z > 0.17), ['neck'], 0.02))
    out.append(((z > 0.03) & (y > 0.24), ['chest', 'neck'], 0.05))
    out.append(((z < -0.24) & (y > 0.25) & (near('tail1') < 0.065), ['hips', 'tail1'], 0.025))  # the tail's root, not the whole rump
    out.append((y > -1.0, ['hips', 'loin', 'spine', 'chest'], 0.045))
    return out


TAIL_BONES = [f'tail{i}' for i in range(1, 8)]
ROUNDS = 70  # how often the weights are mixed along the skin (soft_skin.py): about two and a half centimetres of it


def weights(names, sk, points):
    """Per-point skin weights over the skeleton's bones: by region, then the neck's fur eased into the head and the chest across the collar,
    and the lower jaw under the line between his lips."""
    p = np.asarray(points, float)
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    t = past_collar(p)
    fore = (z > 0.12) & (y > 0.29)
    throat = fore * rs.smooth(-0.022, -0.100, t)
    ruff = fore * rs.smooth(0.040, 0.016, t)
    jaw = rs.smooth(0.279, 0.293, z) * (y < lip(x, z)) * rs.smooth(0.052, 0.040, np.abs(x)) * rs.smooth(0.338, 0.346, y) * (t > 0.0)
    shares = [(ruff, 'neck', ('head',)), (throat, 'chest', ('neck',)), (jaw, 'jaw', ('head', 'neck'))]
    seg = rs.segments(sk, names, p)
    inner = rs.smooth(0.042, 0.024, np.abs(x))
    for s in 'LR':  # the trunk's own skin beside a limb left to the trunk: a paw raised to be washed does not drag his flank up with it, nor a
        off = np.minimum(seg['arm' + s], seg['fore' + s])  # knee drawn up as he sits push his belly before it
        away = np.maximum(rs.smooth(0.044, 0.066, off) * (z < 0.16), inner * rs.smooth(0.13, 0.165, y))
        shares.append((away * (y > 0.12), 'chest', ('scap' + s, 'arm' + s, 'fore' + s)))
        off = np.minimum(seg['thigh' + s], seg['shin' + s])
        away = np.maximum(rs.smooth(0.052, 0.080, off), inner * rs.smooth(0.125, 0.155, y) * rs.smooth(-0.20, -0.14, z))
        shares.append((away * (y > 0.12), 'hips', ('thigh' + s, 'shin' + s)))
    w = rs.weights(p, sk, names, _regions, shares)
    if len(p) != len(shaped()[0]):
        return w
    free = 1.0 - rs.smooth(0.030, 0.012, np.abs(t)) * fore  # (the collar stays whole on the neck; his face, his ears and his toes keep their joints)
    free *= 1.0 - 0.85 * (fore * (t > 0.0))
    free *= rs.smooth(0.03, 0.07, y)
    return soft_skin.softened(w, shaped()[1], ROUNDS, np.clip(free, 0.0, 1.0))
