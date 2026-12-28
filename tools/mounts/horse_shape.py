"""
The draft horse's body from its sculpt (docs/MOUNTS.md): stood square, closed, brought down to the game's triangles, with its joints
read off it and each point's bones. Numbers are metres in the horse's own frame: +y up, +z ahead, +x its left, the ground at 0.
"""
import numpy as np
from scipy.sparse import coo_matrix
from scipy.spatial import cKDTree

HEIGHT = 2.36  # to the tips of its ears; the withers stand at 1.72, seventeen hands
VOXEL = 0.007


def ramp(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# How much further ahead the sculpt's left hind stands than its right, by height: both are set at the mean, so its rest is square.
_STAGGER = np.array([[0.0, .067], [.15, .073], [.25, .075], [.35, .063], [.45, .058], [.55, .046], [.65, .039], [.75, .033], [.85, .02], [1.0, .01], [1.2, 0]])


def _square(p):
    d = np.interp(p[:, 1], _STAGGER[:, 0], _STAGGER[:, 1])
    return .5 * d * np.clip(p[:, 0] / .08, -1, 1) * ramp(-.35, -.55, p[:, 2])


# The sculpt looks 17 degrees to its right: the head is turned back about an upright through the neck, which gives as far up as it bends.
_LOOK, _UPRIGHT = np.radians(17.0), .814


def _straight(p):
    x, y, z = p.T
    along = (y - 1.52) * .743 + (z - .50) * .669
    f = np.maximum(ramp(.30, .82, along) * ramp(.45, .6, z), ramp(.86, 1.04, z) * ramp(1.42, 1.6, y))
    c, s = np.cos(_LOOK * f), np.sin(_LOOK * f)
    return np.stack([x * c + (z - _UPRIGHT) * s, y, _UPRIGHT + (z - _UPRIGHT) * c - x * s], 1)


def stood(p):
    p = _straight(np.asarray(p, float))
    p[:, 2] -= _square(p)
    return p


def in_sculpt(p):
    """Where a point of the horse as it stands was in the sculpt (its colours are looked up there)."""
    q = np.array(p, float)
    for _ in range(40):
        q -= .8 * (stood(q) - p)
    return q


# joints: (name, parent, left side's place). A name ending in 'L' is made again on the right.
JOINTS = [
    ('trunk', None, (0, 1.42, -.12)),
    ('chest', 'trunk', (0, 1.42, .12)),
    ('pelvis', 'trunk', (0, 1.48, -.42)),
    ('neck1', 'chest', (0, 1.52, .50)),
    ('neck2', 'neck1', (0, 1.77, .70)),
    ('neck3', 'neck2', (0, 1.98, .88)),
    ('head', 'neck3', (0, 2.12, 1.04)),
    ('jaw', 'head', (0, 1.92, 1.10)),
    ('forelock', 'head', (0, 2.27, 1.12)),
    ('earL', 'head', (.075, 2.235, 1.075)),
    ('mane1', 'neck1', (-.02, 2.00, .52)),
    ('mane2', 'neck2', (-.02, 2.17, .72)),
    ('mane3', 'neck3', (-.02, 2.26, .92)),
    ('tail1', 'pelvis', (0, 1.64, -1.00)),
    ('tail2', 'tail1', (0, 1.50, -1.19)),
    ('tail3', 'tail2', (0, 1.16, -1.22)),
    ('tail4', 'tail3', (0, .78, -1.26)),
    ('ribL', 'trunk', (.30, 1.30, -.05)),
    ('scapL', 'chest', (.10, 1.60, .32)),
    ('humL', 'scapL', (.20, 1.18, .72)),
    ('radL', 'humL', (.19, .98, .47)),
    ('canL', 'radL', (.185, .57, .515)),
    ('pastFL', 'canL', (.185, .205, .490)),
    ('hoofFL', 'pastFL', (.195, .085, .565)),
    ('femL', 'pelvis', (.14, 1.38, -.78)),
    ('tibL', 'femL', (.215, 1.06, -.58)),
    ('metL', 'tibL', (.200, .67, -.935)),
    ('pastHL', 'metL', (.205, .215, -.855)),
    ('hoofHL', 'pastHL', (.210, .085, -.765)),
    ('traceL', 'trunk', (.40, .66, -1.45)),
]
TAIL_END = np.array([0, .34, -1.33])
# what a bone's flesh is about: segments (from, to) and how thick it is there; a joint's name, or a place
FLESH = {
    'trunk': [((0, 1.38, -.42), (0, 1.36, .10), .40)], 'chest': [((0, 1.38, .15), (0, 1.36, .62), .37)], 'pelvis': [((0, 1.44, -.48), (0, 1.40, -.92), .36)],
    'neck1': [('neck1', 'neck2', .25)], 'neck2': [('neck2', 'neck3', .19)], 'neck3': [('neck3', 'head', .16)], 'head': [((0, 2.10, 1.08), (0, 1.76, 1.36), .13)],
    'scapL': [((.17, 1.52, .38), 'humL', .17)], 'humL': [('humL', 'radL', .15)], 'radL': [('radL', 'canL', .085)], 'canL': [('canL', 'pastFL', .055)],
    'pastFL': [('pastFL', 'hoofFL', .065)], 'hoofFL': [('hoofFL', (.2, .02, .59), .085)],
    'femL': [((.18, 1.34, -.76), 'tibL', .19)], 'tibL': [('tibL', 'metL', .11)], 'metL': [('metL', 'pastHL', .065)],
    'pastHL': [('pastHL', 'hoofHL', .07)], 'hoofHL': [('hoofHL', (.215, .02, -.74), .085)],
}


def skeleton():
    """names, parents (indices), places."""
    names, parents, at = [], [], []
    for name, parent, p in JOINTS:
        for s in ((1, -1) if name.endswith('L') else (1,)):
            n = name if s > 0 else name[:-1] + 'R'
            up = parent if parent is None or s > 0 or not parent.endswith('L') else parent[:-1] + 'R'
            names.append(n)
            parents.append(-1 if up is None else names.index(up))
            at.append((p[0] * s, p[1], p[2]))
    return names, parents, np.array(at, float)


def flaxen(rgb):
    """How much a colour (0..1) is the mane's and the tail's: pale and yellow, neither the chestnut nor the blaze's white."""
    r, g, b = rgb.T
    return ramp(.60, .72, g / np.maximum(r, 1e-3)) * ramp(.90, .80, b / np.maximum(r, 1e-3)) * ramp(.22, .34, r)


def smooth(points, tris, values, rounds, keep=None):
    a, b = tris.ravel(), np.roll(tris, 1, axis=1).ravel()
    g = coo_matrix((np.ones(len(a)), (a, b)), shape=(len(points),) * 2).tocsr()
    g = g + g.T
    g.data[:] = 1
    n = np.maximum(1, np.asarray(g.sum(1)).ravel())[:, None]
    flat = values.ndim == 1
    v = values[:, None].copy() if flat else values.copy()
    k = None if keep is None else np.asarray(keep, float)[:, None]
    for _ in range(rounds):
        w = .5 * v + .5 * (g @ v) / n
        v = w if k is None else v * k + w * (1 - k)
    return v[:, 0] if flat else v


def segment(p, a, b):
    d = b - a
    t = np.clip((p - a) @ d / max(d @ d, 1e-9), 0, 1)
    return np.linalg.norm(p - (a + t[:, None] * d), axis=1), t


def weights(p, tris, hair, names, at):
    """Each point's share in every bone, (N, B)."""
    ix = {n: i for i, n in enumerate(names)}
    place = lambda k, s: (at[ix[k if s > 0 or not k.endswith('L') else k[:-1] + 'R']] if isinstance(k, str) else np.array(k, float) * [s, 1, 1])  # noqa: E731
    d = np.full((len(p), len(names)), 9.0)
    x, y, z = p.T
    for bone, flesh in FLESH.items():
        for s in ((1, -1) if bone.endswith('L') else (1,)):
            i = ix[bone if s > 0 else bone[:-1] + 'R']
            for a, b, r in flesh:
                far, _ = segment(p, place(a, s), place(b, s))
                d[:, i] = np.minimum(d[:, i], far / r)
            if bone.endswith('L'):
                d[x * s < -.01, i] = 9
    legs = [i for n, i in ix.items() if n[:3] in ('rad', 'can', 'pas', 'hoo', 'tib', 'met')]
    trunk = [ix[n] for n in ('trunk', 'chest', 'pelvis')]
    d[np.ix_(y < .86, trunk)] = 9  # below the belly there is nothing but legs
    d[np.ix_(y > 1.30, legs)] = 9
    for n in ('neck1', 'neck2', 'neck3', 'head'):
        d[z < .34, ix[n]] = 9
    near = d.min(1, keepdims=True)
    w = np.exp(-((d - near) / .20) ** 2)
    w[:, ix['scapL']] *= .8  # the blade slides under the skin
    w[:, ix['scapR']] *= .8
    w /= w.sum(1, keepdims=True)
    big = ramp(.70, 1.05, y)
    w = big[:, None] * smooth(p, tris, w, 24) + (1 - big[:, None]) * smooth(p, tris, w, 5)

    def give(name, share, own=None):
        """`share` of what each point has goes to the bone `name`."""
        nonlocal w
        share = np.clip(share, 0, 1)
        w = w * (1 - share[:, None])
        w[:, ix[name]] += share
    for s, k in ((1, 'L'), (-1, 'R')):
        for foot, zz in (('F', .50), ('H', -.82)):
            here = (x * s > 0) & (np.abs(z - zz) < .30)
            give(f'hoof{foot}{k}', ramp(.125, .095, y - .35 * np.clip(z - zz - .02, -.08, .1)) * here)
        ear = ramp(2.215, 2.275, y) * (np.hypot(x - s * .085, z - 1.095) < .085) * (1 - hair)
        give(f'ear{k}', smooth(p, tris, ear, 1))
        rib = ramp(.10, .26, x * s) * ramp(-.52, -.28, z) * ramp(.42, .20, z) * ramp(1.02, 1.2, y) * ramp(1.66, 1.45, y)
        give(f'rib{k}', .9 * rib)
    give('jaw', ramp(.012, -.02, y - 1.655 - .25 * (1.41 - z)) * ramp(1.12, 1.22, z) * ramp(.40, .60, w[:, ix['head']]))
    tail = smooth(p, tris, ((hair > .5) & (z < -.95) & (np.abs(x) < .125) & (y > .28)).astype(float), 2)  # (not the pale feathers of its hind feet)
    tail = np.maximum(tail, ramp(-1.055, -1.09, z) * ramp(1.62, 1.5, y) * ramp(.150, .125, np.abs(x)))  # behind the quarters, between the hocks, there is nothing else
    line = np.array([at[ix['tail1']], at[ix['tail2']], at[ix['tail3']], at[ix['tail4']], TAIL_END])
    far = np.stack([segment(p, a, b)[0] for a, b in zip(line[:-1], line[1:])], 1)
    own = np.exp(-((far - far.min(1, keepdims=True)) / .10) ** 2)
    own = smooth(p, tris, own / own.sum(1, keepdims=True), 10)
    w *= (1 - tail)[:, None]
    for k in range(4):
        w[:, ix[f'tail{k + 1}']] += tail * own[:, k]
    crest = np.interp(z, [.36, .45, .55, .65, .75, .85, .95, 1.05], [1.83, 1.95, 2.04, 2.12, 2.18, 2.23, 2.27, 2.29])
    hang = smooth(p, tris, hair, 1) * ramp(.05, .42, crest - y) * ramp(.30, .40, z) * ramp(1.10, 1.04, z) * ramp(.03, -.03, x) * ramp(1.38, 1.5, y)  # (not the feathers of the fore feet under it)
    parts = np.stack([ramp(.72, .60, z), ramp(.58, .70, z) * ramp(.94, .82, z), ramp(.80, .92, z)], 1)
    parts /= parts.sum(1, keepdims=True)
    w *= (1 - .92 * hang)[:, None]
    for k in range(3):
        w[:, ix[f'mane{k + 1}']] += .92 * hang * parts[:, k]
    lock = smooth(p, tris, hair, 1) * ramp(2.20, 2.06, y) * ramp(1.08, 1.13, z) * ramp(1.9, 1.97, y)
    give('forelock', .85 * lock)
    return w / w.sum(1, keepdims=True)


def four(w):
    """The four that matter most to each point: indices and shares."""
    bi = np.argsort(-w, axis=1)[:, :4]
    bw = np.take_along_axis(w, bi, 1)
    bw[bw < .012] = 0
    return bi, bw / bw.sum(1, keepdims=True)


def shape(sculpt, limit):
    """The body closed and collapsed to `limit` triangles: points, triangles, how much each is hair."""
    import mesh_ops as mo
    from mesh_close import largest_closed
    p, t = sculpt.welded()
    p, t = largest_closed(stood(p), t, VOXEL)
    p = smooth(p, t, p, 70, keep=1 - whiskers(p))
    x, y, z = p.T
    spare = np.maximum.reduce([.9 * (z > 1.02), .55 * (y < .78) * (z > -1.08), .35 * (y < .24) * (z > -1.08), .3 * (np.abs(z - .8) < .3), np.full(len(p), .14)]).astype(float)
    p, t = mo.decimate(p, t, limit, spare=spare, first=2.0, factor=.4)
    hair = flaxen(sculpt.colour(in_sculpt(p)))
    return p, t, hair


def skin(sculpt, limit):
    """The sculpt's own surface as the horse stands, collapsed to `limit` triangles along the cuts of its own unwrap, so that it wears the Studio's picture as
    it came: points, triangles, each corner's place on the picture."""
    import mesh_ops as mo
    p, t = sculpt.welded()
    return mo.lighter(smooth(p := stood(p), t, p, 90, keep=1 - whiskers(p)), t, sculpt.UV, limit)


def whiskers(p):
    """Where the sculpt's stray whiskers are, at one corner of its mouth."""
    x, y, z = p.T
    return ramp(1.10, 1.17, z) * ramp(1.32, 1.27, z) * ramp(1.80, 1.76, y) * ramp(.045, .07, np.abs(x))


def carried(points, p, t, *values):
    """What lies on a surface, at the places of it nearest some points."""
    import bpy  # noqa: F401 (it brings mathutils)
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    from tripo import _closest
    tree = BVHTree.FromPolygons([Vector(q) for q in p], [tuple(int(i) for i in f) for f in t])
    at = t[[tree.find_nearest(Vector(q))[2] for q in points]]
    share = _closest(points, p[at])
    return [np.einsum('nk,nk...->n...', share, np.asarray(v)[at]) for v in values]


def nearest(points, of):
    return cKDTree(of).query(points)[1]
