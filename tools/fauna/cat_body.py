"""
The cat of the streets (docs/FAUNA_MODELS.md): the sculpt as Tripo made it, stood square, mended, and hung on the bones of the old general of Ulthar's
cats (tools/creatures/creatures/cats_of_ulthar.py), whose size it is built at so that it can move as he does.

What Tripo made is a lean brown tabby in a dark collar, standing 43 degrees askew with its face to the camera, its hind paws staggered, whiskers as
thick as straws, and its tail broken off short, the end of it hanging in the air. Here it stands straight, looks ahead, has its tail to the full length
(the stub drawn out along its own line; the loose end is left away), and the whiskers are laid down into the skin. The surface, its unwrap and its
picture are Tripo's own: only where its points stand is changed. Its left is +x, it faces +z; metres, at the general's size.
"""

from __future__ import annotations

import importlib.util
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
TOOLS = HERE.parent
for p in (TOOLS / 'mounts', TOOLS / 'creatures' / 'creatures', TOOLS / 'creatures'):
    sys.path.insert(0, str(p))
import region_skin as rs  # noqa: E402
import soft_skin  # noqa: E402

HIGH = 0.55  # metres to the tips of its ears, as built: the general's own height (it is drawn at a street cat's: src/data/fauna.ts)
TIMES = 0.55  # ...which is this many times the sculpt (its ears are a metre up, as the Studio has it)
ASKEW = -43.0  # degrees: how it is turned to stand straight...
SET = (-0.0745, 0.0, 0.008)  # ...and brought over the middle
TURN = 45.0  # degrees: its head turned back to the front...
SKULL = (-0.040, 0.250)  # ...about the skull's upright axis (x, z), as it lies once the body is straight
ONTO = (0.047, 0.0, 0.004)  # and brought over the line of its trunk
NECK = ((-0.004, 0.36, 0.150), (-0.036, 0.46, 0.250))  # the neck's root and the skull's middle: the turn is eased in along this line
EASE = (0.05, 0.62)
PAWS = {  # each paw's middle (x, z) as it stood, and where it is set: the leg above takes less of it the higher
    'foreR': ((-0.0505, 0.190), (-0.046, 0.194)), 'foreL': ((0.0355, 0.190), (0.046, 0.194)),
    'hindR': ((-0.0705, -0.129), (-0.064, -0.138)), 'hindL': ((0.0665, -0.093), (0.064, -0.138)),
}
LEG = (0.30, 0.10)  # metres up: a leg has none of it above the first, all of it below the second
TAIL = np.array([(-0.004, 0.376, -0.160), (-0.012, 0.366, -0.180), (-0.029, 0.349, -0.212), (-0.046, 0.325, -0.242), (-0.060, 0.297, -0.270), (-0.071, 0.268, -0.292),
                 (-0.077, 0.250, -0.303)])  # the line of the stub, root to tip...
LONGER = 1.75  # ...and how much longer it is made
FALL = np.array([(0.0, 0.376, -0.160), (0.0, 0.366, -0.180), (0.0, 0.344, -0.222), (0.0, 0.312, -0.262), (0.0, 0.274, -0.298), (0.0, 0.234, -0.330), (0.0, 0.196, -0.364),
                 (0.0, 0.166, -0.404), (0.0, 0.150, -0.450)])  # the line the whole tail lies on, as it stands

J = {  # the joints, on it as it stands square; the limbs' are the left's
    'hips': (0.0, 0.342, -0.130), 'loin': (0.0, 0.350, -0.060), 'spine': (0.0, 0.352, 0.012), 'chest': (0.0, 0.350, 0.082), 'neck': (0.0, 0.378, 0.150),
    'head': (0.0, 0.432, 0.206), 'snout': (0.0, 0.420, 0.328), 'jaw': (0.0, 0.402, 0.252), 'chin': (0.0, 0.390, 0.316),
    'ear': (0.044, 0.494, 0.266), 'earb': (0.056, 0.521, 0.275), 'ear_tip': (0.065, 0.548, 0.284),
    'whisk': (0.030, 0.412, 0.310), 'whisk_tip': (0.080, 0.400, 0.290),
    'scap': (0.040, 0.396, 0.098), 'shoulder': (0.050, 0.292, 0.180), 'elbow': (0.047, 0.188, 0.140), 'wrist': (0.045, 0.054, 0.172),
    'fball': (0.047, 0.020, 0.200), 'ftoe': (0.048, 0.008, 0.224),
    'thigh': (0.044, 0.306, -0.112), 'knee': (0.056, 0.192, -0.056), 'hock': (0.056, 0.118, -0.206), 'fetlock': (0.061, 0.036, -0.166),
    'hball': (0.064, 0.014, -0.138), 'htoe': (0.066, 0.007, -0.112),
    'tail': [],
}


def _spaced(line, n):
    """`n` points as far apart along a line of points."""
    line = np.asarray(line, float)
    along = np.r_[0.0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]
    at = np.linspace(0.0, along[-1], n)
    return np.stack([np.interp(at, along, line[:, k]) for k in range(3)], 1)


J['tail'] = [tuple(p) for p in _spaced(FALL[1:], 8)]


def _general(name):
    """A module of the old general's, a copy of its own: this cat's joints are put in it, and his are left as they are."""
    path = TOOLS / 'creatures' / 'creatures' / f'{name}.py'
    spec = importlib.util.spec_from_file_location('street_' + name, path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


cat = _general('cats_of_ulthar')
cat.J = J
cat.ID = 'cat'
cat.ELBOW, cat.KNEE = cat._pole(J['shoulder'], J['elbow'], J['wrist'], 0.2), cat._pole(J['thigh'], J['knee'], J['hock'], 0.2)
cat.TAIL_UP, cat.TAIL_TO = cat._lies(J['tail'])
cat.SHUT = 0.0  # (its mouth is not cut)
_mx = cat.mx
cat.ANCHORS = {
    'nose': ('head', (0.0, 0.421, 0.330)), 'mouth': ('head', (0.0, 0.404, 0.318)), 'fangs': ('jaw', (0.0, 0.404, 0.318)), 'crown': ('head', (0.0, 0.522, 0.225)),
    'eyeL': ('head', (0.034, 0.458, 0.300)), 'eyeR': ('head', (-0.034, 0.458, 0.300)), 'chest': ('chest', (0.0, 0.30, 0.215)), 'belly': ('spine', (0.0, 0.20, 0.0)),
    'back': ('spine', (0.0, 0.405, 0.0)), 'rump': ('hips', (0.0, 0.35, -0.175)), 'tailTip': (cat.TAIL[-1], J['tail'][7]),
}
for _s in 'LR':
    _f = cat.side(_s)
    cat.ANCHORS.update({
        'hand' + _s: ('paw' + _s, _f((0.046, 0.0, 0.194))), 'foot' + _s: ('foot' + _s, _f((0.063, 0.0, -0.148))),
        'claw' + _s: ('toe' + _s, _f(J['ftoe'])), 'hclaw' + _s: ('htoe' + _s, _f(J['htoe'])), 'elbow' + _s: ('fore' + _s, _f(J['elbow'])),
    })


def _about(p, axis, degrees, share=1.0):
    """Points turned about an upright axis (x, z), each by its share."""
    a = np.radians(degrees) * share
    x, z = p[:, 0] - axis[0], p[:, 2] - axis[1]
    out = p.copy()
    out[:, 0] = axis[0] + x * np.cos(a) + z * np.sin(a)
    out[:, 2] = axis[1] - x * np.sin(a) + z * np.cos(a)
    return out


def _on(p, line):
    """Each point's place on a line of joints: how far from it, the nearest point on it, how far along it that is."""
    best, at, along = np.full(len(p), np.inf), np.zeros_like(p), np.zeros(len(p))
    gone = 0.0
    for a, b in zip(line, line[1:]):
        d = b - a
        long = float(np.linalg.norm(d))
        t = np.clip(((p - a) @ d) / (d @ d), 0.0, 1.0)
        c = a + t[:, None] * d
        off = np.linalg.norm(p - c, axis=1)
        near = off < best
        best[near], at[near], along[near] = off[near], c[near], gone + t[near] * long
        gone += long
    return best, at, along


def stood(p):
    """Points of the sculpt (at HIGH) carried to where they are once it stands square, looks ahead and has its whole tail."""
    p = _about(np.asarray(p, float), (0.0, 0.0), ASKEW) + SET
    a, b = (np.asarray(v, float) for v in NECK)
    w = rs.smooth(EASE[0], EASE[1], ((p - a) @ (b - a)) / ((b - a) @ (b - a))) * rs.smooth(0.08, 0.15, p[:, 2])
    tail, at, along = _on(p, TAIL)
    low = rs.smooth(LEG[0], LEG[1], p[:, 1])
    fore, left = p[:, 2] > 0.02, p[:, 0] > 0.0
    behind = rs.smooth(-0.166, -0.196, p[:, 2]) * rs.smooth(0.046, 0.032, tail) * (p[:, 1] > 0.20)
    p = _about(p, SKULL, TURN, w) + np.outer(w, ONTO)
    for name, (was, to) in PAWS.items():
        mine = low * (fore == name.startswith('fore')) * (left == name.endswith('L')) * (1 - behind)
        p[:, 0] += mine * (to[0] - was[0])
        p[:, 2] += mine * (to[1] - was[1])
    far = np.r_[0.0, np.cumsum(np.linalg.norm(np.diff(FALL, axis=0), axis=1))]
    whole = np.stack([np.interp(along * LONGER, far, FALL[:, k]) for k in range(3)], 1)
    return p + (whole - at) * behind[:, None]


def whiskers(p, t):
    """0..1: how much of a whisker each point is: what of the face is thinner than a whisker's root (the ears apart)."""
    import bpy  # noqa: F401  (mathutils comes with it)
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    import mesh_ops as mo
    face = (p[:, 2] > 0.235) & (p[:, 1] > 0.35) & (p[:, 1] < 0.505)
    n = mo.normals(p, t)
    keep = face[t].any(1)
    tree = BVHTree.FromPolygons([Vector(v) for v in p], [tuple(int(i) for i in f) for f in t[keep]])
    out = np.zeros(len(p))
    for i in np.flatnonzero(face):
        hit = tree.ray_cast(Vector(p[i] - n[i] * 1e-5), Vector(-n[i]), 0.02)
        if hit[0] is None or hit[3] < 0.0055:
            out[i] = 1.0
    return out * face


COLLAR = ((0.392, 0.200), (0.80, 0.60))  # the collar's plane: a point on it (y, z), and the way out of it toward the head


def past_collar(p):
    (y, z), (up, on) = COLLAR
    return (p[:, 1] - y) * up + (p[:, 2] - z) * on


def _regions(p, seg):
    """Each region and the bones that share it, first come first served (as cats_of_ulthar_body.py has them, on this cat's joints)."""
    x, y, z = p.T
    tails = cat.TAIL
    near = lambda *bones: np.min([seg[b] for b in bones], axis=0)  # noqa: E731
    out = []
    for s, sx in (('L', 1.0), ('R', -1.0)):
        out.append(((x * sx > 0.018) & (y > 0.494) & (near('ear' + s, 'earb' + s) < 0.036), ['ear' + s, 'earb' + s, 'head'], 0.013))
    out.append(((z < -0.190) & (y > 0.10) & (near(*tails) < 0.055), tails, 0.018))
    for s, sx in (('L', 1.0), ('R', -1.0)):
        mine = x * sx > 0.0
        out.append((mine & (z > 0.10) & (y < 0.055), ['fore' + s, 'paw' + s, 'toe' + s], 0.013))
        out.append((mine & (z > 0.07) & (z < 0.26) & (y < 0.165), ['arm' + s, 'fore' + s, 'paw' + s], 0.018))
        out.append(((x * sx > 0.022) & (z > 0.06) & (z < 0.27) & (y < 0.33) & (near('arm' + s, 'fore' + s, 'scap' + s) < 0.066), ['chest', 'scap' + s, 'arm' + s, 'fore' + s], 0.028))
        out.append((mine & (z < -0.05) & (y < 0.05), ['meta' + s, 'foot' + s, 'htoe' + s], 0.013))
        out.append((mine & (z < -0.13) & (y < 0.140), ['shin' + s, 'meta' + s, 'foot' + s], 0.016))
        out.append(((x * sx > 0.016) & (z < 0.0) & (y < 0.31) & (near('thigh' + s, 'shin' + s) < 0.078), ['hips', 'thigh' + s, 'shin' + s], 0.030))
    t = past_collar(p)
    fore = (z > 0.10) & (y > 0.30)
    out.append((fore & (t > 0.026), ['head'], 0.02))
    out.append((fore & (np.abs(t) <= 0.026) & (z > 0.14), ['neck'], 0.02))
    out.append(((z > 0.03) & (y > 0.23), ['chest', 'neck'], 0.05))
    out.append(((z < -0.150) & (y > 0.29) & (near('tail1') < 0.05), ['hips', 'tail1'], 0.022))
    out.append((y > -1.0, ['hips', 'loin', 'spine', 'chest'], 0.040))
    return out


def weights(p, t, sk):
    """Each point's share of each bone, eased along the skin."""
    x, y, z = p.T
    names = sk.names
    c = past_collar(p)
    fore = (z > 0.10) & (y > 0.30)
    shares = [(fore * rs.smooth(0.036, 0.014, c), 'neck', ('head',)), (fore * rs.smooth(-0.020, -0.085, c), 'chest', ('neck',))]
    seg = rs.segments(sk, names, p)
    inner = rs.smooth(0.036, 0.020, np.abs(x))
    for s in 'LR':  # the trunk's own skin beside a limb is left to the trunk
        off = np.minimum(seg['arm' + s], seg['fore' + s])
        away = np.maximum(rs.smooth(0.040, 0.060, off) * (z < 0.15), inner * rs.smooth(0.16, 0.20, y))
        shares.append((away * (y > 0.15), 'chest', ('scap' + s, 'arm' + s, 'fore' + s)))
        off = np.minimum(seg['thigh' + s], seg['shin' + s])
        away = np.maximum(rs.smooth(0.048, 0.074, off), inner * rs.smooth(0.16, 0.20, y) * rs.smooth(-0.17, -0.11, z))
        shares.append((away * (y > 0.15), 'hips', ('thigh' + s, 'shin' + s)))
    w = rs.weights(p, sk, names, _regions, shares)
    free = 1.0 - rs.smooth(0.026, 0.012, np.abs(c)) * fore  # (the collar whole on the neck; the face, the ears and the toes keep their joints)
    free *= 1.0 - 0.85 * (fore * (c > 0.0))
    free *= rs.smooth(0.03, 0.07, y)
    return soft_skin.softened(w, t, ROUNDS, np.clip(free, 0.0, 1.0))


ROUNDS = 26  # how often the weights are mixed along the skin of the collapsed body they are laid on
CHAINS = [  # what never rests: the end of the tail, late behind every turn, and the ears a little
    {'bones': ['tail5', 'tail6', 'tail7'], 'stiff': 90.0, 'damp': 9.0, 'weight': 0.03, 'sway': [2.0, 0.6]},
]
