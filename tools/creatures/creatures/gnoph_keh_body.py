"""
The Gnoph-keh's body: all of it the generator's own, and its skin's weights (docs/creature_models/gnoph_keh.md). Tripo AI made the shaggy polar beast from the
sheet's prompt (task 01a28011-9718-77b1-984a-7b9fdb82013b, gen a2, HD v3.5-20261108, unrigged): hunched, in matted hoar fur, with long clawed arms and legs
that bend back at the hock. tripo_body.py brought it to build/gnoph_keh/body.npz (`--ahead x`). Here it is grown to 1.85 m, squared by 7.5 degrees and centred.

Since 2026-12-28 nothing of it is modelled in code any more. "The sharp horn of Gnoph-keh" (The Horror in the Museum) is the one that grew on its brow: it
leaned to one side, and is drawn along a line of ours that goes ahead and then up (`_swept`; it was pressed back into the skull before, and the mane about
it with it, and a horn of code stood on the snout). The middle pair of limbs, for it "walked sometimes on two legs, sometimes on four, and sometimes on six",
is its own long arms once more, smaller, each its own side's (`_middle`; they were tubes of code). Both keep their places on the generator's picture.

Its two sides were not made alike: an arm hangs back and the other ahead, a foot stands a pace before the other. The joints lie where each limb's own are
(`ARM`, `LEG` ...), so that it bends at its elbows and knees; the clips bring both sides to the same places. Its left +x, ahead +z; metres.
"""

from __future__ import annotations

import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

import tripo
import tube_dress

GROWN = 1.85  # the height of its mane inside the 1.955 m capsule
YAW = 7.5  # degrees turning the left side slightly forward
DX, DZ = 0.0, -0.04  # centres the hunched trunk over (0, 0)
JAW_SLIT_Y = 1.38  # lower mandible hinge line on the cannibal snout
BEARD = 0.24, 0.32  # what hangs farther ahead than this under the jaw is its beard, and no longer the breast
TRUNK = 80  # how often the weights of head, mane and trunk are evened over the skin before the limbs are set to them: they pass into each other over a hand's length
SIDES = {'L': 1.0, 'R': -1.0}

ARM = {  # each long arm as it was made: shoulder, elbow, wrist, knuckles, the claws' points (the middles of its slices)
    'L': ((0.40, 1.45, -0.03), (0.60, 1.10, -0.33), (0.745, 0.58, -0.02), (0.745, 0.46, -0.01), (0.67, 0.27, -0.02)),
    'R': ((-0.40, 1.45, -0.03), (-0.63, 1.10, 0.01), (-0.69, 0.57, 0.345), (-0.66, 0.46, 0.365), (-0.60, 0.25, 0.31)),
}
THUMB = {'L': ((0.67, 0.57, 0.08), (0.64, 0.42, 0.115)), 'R': ((-0.60, 0.57, 0.42), (-0.54, 0.40, 0.44))}
LEG = {  # each hind leg: hip, knee, ankle, ball, the claws' points; and the hock, where the shin turns (no joint of ours: the foot is set flat under it)
    'L': ((0.18, 0.88, -0.26), (0.25, 0.54, -0.07), (0.16, 0.14, -0.335), (0.24, 0.05, -0.19), (0.34, 0.01, -0.06)),
    'R': ((-0.20, 0.88, -0.20), (-0.25, 0.55, 0.14), (-0.26, 0.14, -0.115), (-0.27, 0.05, 0.03), (-0.29, 0.01, 0.19)),
}
HOCK = {'L': (0.11, 0.36, -0.385), 'R': (-0.24, 0.30, -0.23)}
HEEL = {'L': ((0.15, 0.10, -0.38), (0.14, 0.02, -0.42)), 'R': ((-0.26, 0.10, -0.14), (-0.26, 0.02, -0.19))}

BENDS = 0.09, 0.035, 0.03  # how far from an arm's elbow, its wrist and its knuckles its skin still goes with both, metres
STEPS = 0.08, 0.04, 0.045, 0.03  # and from a leg's knee, its hock, its ankle and the ball of its foot
ARM_ENDS, LEG_ENDS = (1.15, 1.42), (0.98, 1.36)  # over the skin from its claws: up to where all of it is limb, and from where on all of it is trunk
SHOULDER = (0.99, -0.11, 0.0), (-0.08, 0.10), (1.85, 1.66)  # an arm is limb also past a plane through its shoulder (its way out, on the left; from where to where along it), as far over the skin as the shoulder's top: that lies a foot farther from the claws than the armpit

SMALLER = 0.66  # the middle limbs, beside the long arms they are made after
TAKEN = 1.62  # how far over its skin from its claws a long arm is taken for one: to the top of its shoulder, mane and all
ROOT, UNDER = 0.09, 0.03  # over how much of its beginning it grows out of the ribs, and how deep under their skin it begins, metres
RIBS = 0.26  # and how far from its first joint the ribs are that it grows out of
MID = ((0.18, 1.18, 0.02), (0.355, 0.985, 0.175), (0.40, 0.625, 0.36), (0.385, 0.53, 0.395), (0.36, 0.40, 0.425))  # their joints, as ARM's: on the left, the first inside the ribs

PIT = (0.546, 1.256, -0.179), (0.843, 0.0, 0.537)  # a hole the generator left in its left arm: where, and which way it opens

HORN = 0.36  # the horn's length over its skin, from its point to where it leaves the brow
SWEEP = (0.25, 38.0), (0.6, 58.0), (1.0, 86.0)  # how steeply its line rises (degrees) along it, from as it grew at its root to its point: ahead, and then up
AHEAD = 0.35  # and by where along it, it goes straight ahead (it leans to its right as it leaves the brow)
HORN_ROOT, HORN_TIP = (0.039, 1.632, 0.539), (0.028, 1.895, 0.726)  # where that brings it (`_swept` holds them to it)
_BODY = []


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _turn(p, deg):
    a = np.radians(deg)
    c, s = np.cos(a), np.sin(a)
    out = p.copy()
    out[:, 0] = p[:, 0] * c + p[:, 2] * s
    out[:, 2] = -p[:, 0] * s + p[:, 2] * c
    return out


def raw():
    """The body as generated: grown, squared, centred, standing on the ground."""
    b = tripo.Body('gnoph_keh', GROWN)
    b.P = _turn(b.P, YAW) - [DX, 0.0, DZ]
    b.P[:, 1] -= b.P[:, 1].min()
    b.P = _whole(b.P)
    return b


def _whole(p):
    """The pit in the bare skin of its left upper arm, a finger deep, closed: raised to the level its rim gives."""
    middle, out = np.asarray(PIT[0]), np.asarray(PIT[1]) / np.linalg.norm(PIT[1])
    near = np.flatnonzero(np.linalg.norm(p - middle, axis=1) < 0.06)
    off = p[near] - middle
    deep = off @ out
    side = np.cross((0.0, 1.0, 0.0), out)
    across, up = off @ side, off @ np.cross(out, side)
    r = np.hypot(across, up)
    rim = (r > 0.027) & (r < 0.037) & (deep > -0.025)
    plane = np.linalg.lstsq(np.stack([across, up, np.ones(len(r))], 1)[rim], deep[rim], rcond=None)[0]
    lack = across * plane[0] + up * plane[1] + plane[2] - deep
    p = p.copy()
    p[near] += np.outer(np.maximum(lack, 0.0) * _smooth(0.032, 0.024, r) * _smooth(0.045, 0.036, lack), out)
    return p


def made():
    """The body worn: its horn swept ahead, its middle limbs grown on (built once). `mids`: of each middle limb the side, its points' places among the
    body's, their weights over its five bones, and how much each goes with the skin beside it instead; `horn`: how much each point of the body as generated
    goes with the horn."""
    if not _BODY:
        b = raw()
        P, T, UV = b.P, b.T, b.UV
        b.mids = []
        for s in SIDES:
            points, tris, w, held = _middle(P, T, s)
            b.mids.append((s, np.arange(len(b.P), len(b.P) + len(points)), w, held))
            b.P, b.T, b.UV = np.concatenate([b.P, points]), np.concatenate([b.T, tris[0] + len(b.P)]), np.concatenate([b.UV, UV[tris[1]]])
        b.P[:len(P)], b.horn = _swept(P, T)
        _BODY.append(b)
    return _BODY[0]


def _swept(p, tris, n=41):
    """The horn drawn along a line that goes ahead and then up, from where it leaves the brow: every point keeps its place along its own line and about it, and
    the two lines begin alike, so the root stays as it grew: (the points, how much each goes with the horn)."""
    near = np.flatnonzero((p[:, 1] > 1.5) & (p[:, 2] > 0.1) & (np.abs(p[:, 0]) < 0.35))
    here = np.full(len(p), -1)
    here[near] = np.arange(len(near))
    t = here[tris]
    q, t = tube_dress._weld(p[near], t[(t >= 0).all(1)])
    high = np.flatnonzero((q[:, 2] > 0.35) & (q[:, 1] > 1.75))
    away = tube_dress._far(q, t, high[np.argmin(q[high, 0])])  # over its skin from its point, which lies farthest to its right up there
    horn = (away >= 0) & (away < HORN)
    q, along = q[horn], 1.0 - away[horn] / HORN  # 0 at its root, 1 at its point
    at = np.linspace(0.0, 1.0, n)
    line = tube_dress._smooth(np.stack([q[np.abs(along - a) < 0.045].mean(0) for a in at]), 6)
    way, u, v = tube_dress._frames(line)
    lean, rise = np.arctan2(way[0, 0], way[0, 2]), np.degrees(np.arcsin(way[0, 1]))
    rise = np.radians(np.interp(at, [0.0, *(k for k, _ in SWEEP)], [rise, *(d for _, d in SWEEP)]))
    lean = lean * (1.0 - _smooth(0.0, AHEAD, at))
    ways = np.stack([np.cos(rise) * np.sin(lean), np.sin(rise), np.cos(rise) * np.cos(lean)], 1)
    step = np.linalg.norm(np.diff(line, axis=0), axis=1)
    new = line[0] + np.concatenate([np.zeros((1, 3)), np.cumsum((ways[1:] + ways[:-1]) / 2 * step[:, None], axis=0)])
    assert np.allclose(new[[0, -1]], [HORN_ROOT, HORN_TIP], atol=0.005), f'its horn runs from {new[0].round(3)} to {new[-1].round(3)}: HORN_ROOT and HORN_TIP say otherwise'
    now = tube_dress._frames(new)
    run = np.concatenate([[0.0], np.cumsum(step)])
    s = tube_dress._project(line, p[near])
    off = p[near] - tube_dress._along(line, s)
    moved = tube_dress._along(new, s)
    for was, turned in zip((way, u, v), now):
        a, b = (np.stack([np.interp(s, run, f[:, k]) for k in range(3)], 1) for f in (was, turned))
        moved += (off * a).sum(1, keepdims=True) * b
    welded = tube_dress._weld(p[near], t[:1])[0]  # (each point's own distance, its doubles' at a seam of the picture the same)
    share = np.where(away >= 0, _smooth(HORN, HORN - 0.04, away), 0.0)[cKDTree(welded).query(p[near])[1]]
    out, goes = p.copy(), np.zeros(len(p))
    out[near] += (moved - p[near]) * share[:, None]
    goes[near] = share
    return out, goes


def _along(p, chain, falls):
    """How much each point goes with each piece of a chain of joints: from one to the next over its joint's `falls` metres to both sides of the plane that halves
    the bend there: (n, pieces). A plane is asked only of what is past the one before it: on a folded leg the ones farther down cut through its knee."""
    way = np.diff(np.asarray(chain, float), axis=0)
    way /= np.linalg.norm(way, axis=1, keepdims=True)
    w = np.zeros((len(p), len(way)))
    past = np.ones(len(p))
    for j, fall in zip(range(1, len(way)), falls):
        half = way[j - 1] + way[j]
        on = past * _smooth(-fall, fall, (p - chain[j]) @ (half / np.linalg.norm(half)))
        w[:, j - 1] = past - on
        past = on
    w[:, -1] = past
    return w


def _turned(a, b):
    """The least turn that brings the way `a` to the way `b`."""
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
    v, c = np.cross(a, b), float(a @ b)
    k = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + k + k @ k / (1.0 + c)


def _middle(p, tris, s):
    """A middle limb: the long arm of its side with the mane of its shoulder, smaller, laid along `MID`: (points, (its triangles, which of the body's they are),
    each point's weights over the limb's five bones, how much it goes with the skin of the ribs instead). Its cut edge lies under that skin, and the limb grows
    out of it: so it opens nowhere, whichever way the limb swings."""
    side = SIDES[s]
    q, t = tube_dress._weld(p, tris)
    back = cKDTree(q).query(p)[1]
    away = tube_dress._far(q, t, int(np.linalg.norm(q - np.asarray(ARM[s][-1]), axis=1).argmin()))
    ok = (away[back] >= 0) & (away[back] < TAKEN) & (p[:, 0] * side > 0.30)
    which = np.flatnonzero(ok[tris].all(1))
    w = back[tris[which]]
    e = np.concatenate([w[:, [0, 1]], w[:, [1, 2]]])
    label = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(q), len(q))), directed=False)[1]
    which = which[label[w[:, 0]] == np.bincount(label[w[:, 0]]).argmax()]
    at, own = np.unique(tris[which], return_inverse=True)
    own = own.reshape(-1, 3)
    a, b = np.asarray(ARM[s], float), np.asarray(MID, float) * [side, 1.0, 1.0]
    share = _along(p[at], a, BENDS)
    out = np.zeros((len(at), 3))
    for j in range(len(a) - 1):
        d = a[j + 1] - a[j]
        long = np.linalg.norm(d)
        d = d / long
        off = p[at] - a[j]
        down = off @ d
        r = _turned(d, b[j + 1] - b[j])
        to = b[j] + (np.outer(down * np.linalg.norm(b[j + 1] - b[j]) / long, d) + SMALLER * (off - np.outer(down, d))) @ r.T
        out += share[:, j:j + 1] * to
    claw = _smooth(0.35, 0.75, (p[at] - a[3]) @ (a[4] - a[3]) / ((a[4] - a[3]) @ (a[4] - a[3])))
    bones = np.concatenate([share[:, :3], (share[:, 3] * (1 - claw))[:, None], (share[:, 3] * claw)[:, None]], 1)
    # its root: at its cut edge drawn toward its first joint till it lies under the skin of the ribs, less and less over its first `ROOT` metres
    from_edge = SMALLER * cKDTree(q[_edge(back[tris[which]])]).query(p[at])[0]
    root = np.flatnonzero(from_edge < ROOT)
    ribs = q[(np.linalg.norm(q - b[0], axis=1) < RIBS) & (q[:, 0] * side > 0.04) & (away > ARM_ENDS[1])]
    off = out[root] - b[0]
    far = np.linalg.norm(off, axis=1)
    within = np.minimum(far, np.maximum(_skin_about(ribs - b[0], off / far[:, None]) - UNDER, 0.01))
    out[root] = b[0] + off * ((within + (far - within) * _smooth(0.0, ROOT, from_edge[root])) / far)[:, None]
    return out, (own, which), bones / bones.sum(1, keepdims=True), 1.0 - _smooth(0.3 * ROOT, 1.8 * ROOT, from_edge)


def _skin_about(skin, ways, wide=0.22, near=0.06, many=3000):
    """How far the skin round a place is from it by each of `ways`: the mean of what lies within about `wide` radians, the nearer skin first. A smooth
    answer, so that what is drawn along by it stays whole."""
    some = skin[:: max(1, len(skin) // many)]
    far = np.linalg.norm(some, axis=1)
    aim = (some / far[:, None]).astype(np.float32)
    weight = np.exp(-(far - far.min()) / near).astype(np.float32)
    reach = np.empty(len(ways))
    for k in range(0, len(ways), 4000):
        turn = np.arccos(np.clip(ways[k:k + 4000].astype(np.float32) @ aim.T, -1, 1))
        w = np.exp(-(turn / wide) ** 2) * weight
        reach[k:k + 4000] = (w @ far.astype(np.float32) + 0.02 * RIBS) / (w.sum(1) + 0.02)
    return reach


def _edge(tris):
    """The points of a cut piece's open edge."""
    e = np.sort(np.concatenate([tris[:, [0, 1]], tris[:, [1, 2]], tris[:, [2, 0]]]), axis=1)
    e, count = np.unique(e, axis=0, return_counts=True)
    return np.unique(e[count == 1])


def _segment(p, a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((p - a) @ d) / max(d @ d, 1e-12), 0.0, 1.0)
    return np.linalg.norm(p - (a + t[:, None] * d), axis=1)


def _limbs(p, tris):
    """How far each point of the generated body goes with each of its four limbs' bones: {bone: share}. A limb is told by the way over the skin from its claws,
    which no trunk that hangs beside it is on, and its bones by where along it a point lies."""
    q, t = tube_dress._weld(p, tris)
    back = cKDTree(q).query(p)[1]
    out = {}
    for s in SIDES:
        arm, leg = np.asarray(ARM[s], float), np.insert(np.asarray(LEG[s], float), 2, HOCK[s], axis=0)
        for joints, falls, ends, bones in ((arm, BENDS, ARM_ENDS, ('upperArm', 'foreArm', 'hand', 'claw')), (leg, STEPS, LEG_ENDS, ('thigh', 'shin', 'shin', 'foot', 'toe'))):
            far = tube_dress._far(q, t, int(np.linalg.norm(q - joints[-1], axis=1).argmin()))[back]
            of = _smooth(ends[1], ends[0], far)
            if joints is arm:
                way, past, top = SHOULDER
                of = 1.0 - (1.0 - of) * (1.0 - _smooth(*past, (p - arm[0]) @ (np.asarray(way) * [SIDES[s], 1.0, 1.0])) * _smooth(*top, far))
            some = np.flatnonzero(of > 0)
            share = _along(p[some], joints, falls) * of[some, None]
            for j, bone in enumerate(bones):
                out.setdefault(bone + s, np.zeros(len(p)))[some] += share[:, j]
        for end, bone, of in ((THUMB[s], 'thumb', ('hand', 'claw')), (HEEL[s], 'heel', ('foot',))):  # what stands off to a side of the hand, and behind the foot
            chain = arm[2:] if bone == 'thumb' else leg[3:]
            beside = np.min([_segment(p, a, b) for a, b in zip(chain[:-1], chain[1:])], axis=0) - _segment(p, *end)
            went = _smooth(-0.01, 0.03, beside)
            out[bone + s] = sum(out[o + s] * went for o in of)
            for o in of:
                out[o + s] = out[o + s] * (1.0 - went)
    return out


def _trunk(p):
    """Which bones each part of the trunk may go with, the first that has it: (its points, the bones, over how far they pass into each other)."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    yield ((y > 1.20) & (z > 0.10) | (y > 0.95) & (z > BEARD[0])) & (np.abs(x - 0.07) < 0.31), ['head', 'neck'], 0.07  # head, snout and beard (its middle lies a hand to its left of the body's)
    yield (y > 1.32) & (z < -0.22) & (np.abs(x) < 0.34), ['shag0', 'shag1', 'shag2', 'shag3', 'chest'], 0.09  # the shag along its upper back and hump
    yield y > -1.0, ['hips', 'belly', 'chest', 'neck', 'clavicleL', 'clavicleR'], 0.12


def weights(names, sk, J):
    """Per-vertex skin weights over the 44 bones (with the cannibal lower jaw hinged under the snout)."""
    b = made()
    n = b.mids[0][1][0]  # (the generated body's points come first, the middle limbs' after them)
    tris = b.T[(b.T < n).all(1)]
    p = b.P[:n]
    grew = raw().P  # (its limbs are told on the body as it grew, its trunk on it as it is worn: they differ at the horn alone)
    seg = {}
    for name in names:
        i = sk.index(name)
        kids = sk.children(i)
        seg[name] = _segment(p, sk.head[i], sk.tail.get(name, sk.head[kids[0]] if kids else sk.head[i]))
    col = {name: k for k, name in enumerate(names)}
    own = np.zeros((n, len(names)))
    taken = np.zeros(n, bool)
    for mask, bones, fall in _trunk(p):
        mask = mask & ~taken
        d = np.stack([seg[bone][mask] for bone in bones], 1)
        k = np.exp(-((d - d.min(1, keepdims=True)) / fall) ** 2)
        for j, bone in enumerate(bones):
            own[mask, col[bone]] += k[:, j]
        taken |= mask
    own = _softened(own / np.maximum(own.sum(1, keepdims=True), 1e-9), p, tris, rounds=TRUNK)
    limbs = _limbs(grew, tris)
    own *= np.clip(1.0 - sum(limbs.values()), 0.0, 1.0)[:, None]
    for bone, share in limbs.items():
        own[:, col[bone]] += share
    own = _softened(own, p, tris)
    jaw = _jaw(p, J)
    for f in ('head', 'neck', 'chest'):
        moved = own[:, col[f]] * jaw
        own[:, col[f]] -= moved
        own[:, col['jaw']] += moved
    own *= (1.0 - b.horn)[:, None]
    own[:, col['horn']] += b.horn
    w = np.zeros((len(b.P), len(names)))
    w[:n] = own
    trunk = np.flatnonzero((own[:, [col[o] for o in ('hips', 'belly', 'chest')]].sum(1) > 0.9) & (p[:, 1] > 0.8) & (p[:, 1] < 1.5))
    beside = cKDTree(p[trunk])
    for s, at, share, held in b.mids:
        w[at] = own[trunk[beside.query(b.P[at])[1]]] * held[:, None]  # (its root goes with the skin it grows out of)
        for j, bone in enumerate(f'mid{k}{s}' for k in ('Shoulder', 'Upper', 'Fore', 'Hand', 'Claw')):
            w[at, col[bone]] += share[:, j] * (1.0 - held)
    return w / np.maximum(w.sum(1, keepdims=True), 1e-9)


def _softened(w, p, tris, cell=0.014, rounds=10):
    """The weights evened over the skin, so that no edge between two of the regions shows as a crease: over a coarse net of the body's own surface."""
    _, node = np.unique(np.floor(p / cell).astype(np.int64), axis=0, return_inverse=True)
    node = node.reshape(-1)
    n = node.max() + 1
    count = np.bincount(node, minlength=n).astype(float)
    v = np.stack([np.bincount(node, w[:, j], minlength=n) / count for j in range(w.shape[1])], 1)
    e = node[np.concatenate([tris[:, [0, 1]], tris[:, [1, 2]], tris[:, [2, 0]]])]
    e = np.unique(e[e[:, 0] != e[:, 1]], axis=0)
    g = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(n, n)).tocsr()
    g = ((g + g.T) > 0).astype(float)
    deg = np.maximum(np.asarray(g.sum(1)).ravel(), 1.0)[:, None]
    for _ in range(rounds):
        v = 0.5 * v + 0.5 * (g @ v) / deg
    return v[node]


def _jaw(p, J):
    """Lower cannibal jaw below the open mouth line, forward of the jaw hinge, and the beard that hangs from it before the breast."""
    hinge = np.asarray(J['jaw'])
    return (
        _smooth(hinge[2] + 0.01, hinge[2] + 0.08, p[:, 2])
        * _smooth(JAW_SLIT_Y + 0.01, JAW_SLIT_Y - 0.02, p[:, 1])
        * np.maximum(_smooth(1.16, 1.24, p[:, 1]), _smooth(*BEARD, p[:, 2]))
        * _smooth(0.14, 0.08, np.abs(p[:, 0] - 0.10))
    )
