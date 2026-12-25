"""
The Dunwich Horror's trunks kept out of each other, and out of the egg, the half face, the legs and the ground (docs/creature_models/dunwich_horror.md,
the remodel of 2026-12-24). A clip poses each trunk alone (dunwich_horror_limbs.py); here all twelve, posed, are laid beside each other at once: where two
would meet, both give way, each bent along its whole length and not only turned at its root, and what cannot give way (the egg, a leg, a cheek) is lain
along. A trunk that leads (`leads`, 0..1: one that strikes) gives way to no other trunk; the egg's loose ropes, thin and slack, are laid after them and
give way to everything. It is all worked out anew from each frame's own pose, by the same number of
small steps, so what moves smoothly before moves smoothly after, and a loop closes.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

from capgeo import closest
from rig import IDENT, between, qinv, qmul, qnorm, qrot

from dunwich_horror_morphs import outline
from dunwich_horror_rig import CORE_AT, LEGS, NTRUNKS, ROPES, TAPER, TRUNK_BONES, TRUNKS, leg_bones, trunk_bones, trunk_joints

ROUNDS = 48  # small steps a frame
EASE = 0.55  # of what two want apart, how much is given in one step
BEND = 0.30  # how much of its neighbours' way each joint takes up in a step, so a trunk bows and does not kink
BETWEEN, OFF_EGG, OFF_LIMB = 0.07, 0.13, 0.07  # metres kept between two trunks, off the egg's profile (its eyes and knots stand out past it), off legs and face
LIP, LIPS = 1.62, 0.9  # a mouth's half breadth, open, and how far its lips stand out past its joint: shares of the trunk's girth
CHEEKS = (('face', (0.0, 6.35, 1.15), (0.0, 7.75, 1.05), 1.40), ('jaw', (0.0, 6.55, 1.50), (0.0, 5.85, 1.95), 0.72))  # the half face as the trunks lie along it
NEAR = 1.6  # metres further than touching that a pair is still watched

_G = np.array([t['girth'] for t in TRUNKS])
_T = np.linspace(0.5 / TRUNK_BONES, 1.0 - 0.5 / TRUNK_BONES, TRUNK_BONES)
THICK = np.concatenate([_G[:, None] * (1.0 + (TAPER - 1.0) * _T) * 1.03, _G[:, None] * LIP], 1)  # (trunk, its six bones and its mouth): half through
THICK[:, TRUNK_BONES - 1] *= 1.12  # (where it widens to its mouth)
SEGS = TRUNK_BONES + 1


def _nodes(thick):
    """How thick a chain is at its joints, from its lengths'."""
    return np.concatenate([thick[:, :1], (thick[:, 1:] + thick[:, :-1]) / 2, thick[:, -1:]], 1)


AT_NODE = _nodes(THICK)
AT_NODE[:, TRUNK_BONES] = AT_NODE[:, TRUNK_BONES + 1]
ROPE_JOINTS = np.array([rope['joints'] for rope in ROPES])
ROPE_THICK = np.array([rope['girth'] for rope in ROPES])[:, None] * np.linspace(1.05, 0.6, ROPE_JOINTS.shape[1] - 1)[None]


def _capsules(sk, wq, wp):
    """The legs and the half face as they are posed: (from, to, half through)."""
    a, b, r = [], [], []
    for i, leg in enumerate(LEGS):
        idx = [sk.index(n) for n in leg_bones(i)]
        joints = [wp[k] for k in idx] + [wp[idx[3]] + qrot(wq[idx[3]], leg['ground'] - leg['sole'])]
        for s, g in enumerate((leg['girth'] * 1.1, leg['girth'], (leg['girth'] + leg['fan']) / 2, leg['fan'] * 0.9)):
            a.append(joints[s])
            b.append(joints[s + 1])
            r.append(g)
    for bone, low, high, thick in CHEEKS:
        c = sk.index(bone)
        for end, out in ((low, a), (high, b)):
            out.append(wp[c] + qrot(wq[c], np.asarray(end) - sk.head[c]))
        r.append(thick)
    return np.array(a), np.array(b), np.array(r)


def _matrix(q):
    return np.array([qrot(q, e) for e in np.eye(3)]).T


def _core(sk, wq, wp):
    """The egg's five lengths as they are posed: each its turn, its joint at rest and in the pose, and the heights it holds."""
    ends = list(CORE_AT)
    out = []
    for n in ends:
        c = sk.index(n)
        low, high = CORE_AT[n][0][1], CORE_AT[n][1][1]
        out.append((_matrix(wq[c]), np.asarray(sk.head[c], float), wp[c], low - (9.0 if n == ends[0] else 0.2), high + (9.0 if n == ends[-1] else 0.2)))
    return out


def _off_egg(core, x, thick, egg):
    """How far each of the places `x` (N, 3) is within the egg's reach (`egg`: its outline, heights and radii), and which way is out of it."""
    deep, way = np.full(len(x), -9.0), np.zeros((len(x), 3))
    for m, rest, at, low, high in core:
        v = (x - at) @ m + rest
        out = np.maximum(np.hypot(v[:, 0], v[:, 2]), 1e-6)
        r = np.interp(v[:, 1], *egg)
        slope = (np.interp(v[:, 1] + 0.15, *egg) - np.interp(v[:, 1] - 0.15, *egg)) / 0.30
        steep = 1.0 / np.sqrt(1.0 + slope * slope)
        d = (r + OFF_EGG - out) * steep + thick
        d = np.where((v[:, 1] >= low) & (v[:, 1] <= high), d, -9.0)
        n = np.stack([v[:, 0] / out * steep, -slope * steep, v[:, 2] / out * steep], 1) @ m.T
        more = d > deep
        deep, way = np.where(more, d, deep), np.where(more[:, None], n, way)
    return deep, way


def _laid(points, long):
    """The joints (T, N, 3) brought back to the lengths between them (T, N-1), from the root out."""
    for k in range(1, points.shape[1]):
        v = points[:, k] - points[:, k - 1]
        points[:, k] = points[:, k - 1] + v * (long[:, k - 1] / np.maximum(np.linalg.norm(v, axis=1), 1e-9))[:, None]
    return points


def _shared(s, push):
    """A push at the share `s` along a length, told as its two ends' own."""
    w = (1.0 - s) ** 2 + s ** 2
    return push * ((1.0 - s) / w)[:, None], push * (s / w)[:, None]


@lru_cache(maxsize=2)
def _pairs(chains=NTRUNKS, segs=SEGS):
    """Every two lengths that may meet: of two chains, or of one, three lengths apart or more."""
    t, k = np.divmod(np.arange(chains * segs), segs)
    i, j = np.triu_indices(len(t), 1)
    ok = (t[i] != t[j]) | (np.abs(k[i] - k[j]) >= 3)
    return i[ok], j[ok]


def eased(p, thick, at_node, core, caps, egg, leads, allow, rounds=ROUNDS):
    """The chains' joints `p` (T, N, 3), laid clear of each other, of the egg, and of the capsules `caps`."""
    n = p.shape[1]
    segs = n - 1
    long = np.linalg.norm(np.diff(p, axis=1), axis=2)
    x = p.copy()
    node = lambda seg, end: seg // segs * n + seg % segs + end
    ends = lambda: (x[:, :-1].reshape(-1, 3), x[:, 1:].reshape(-1, 3))
    a, b = ends()
    r = thick.reshape(-1)
    i, j = _pairs(len(p), segs)
    need = r[i] + r[j] + BETWEEN
    d = closest(a[i], b[i], a[j], b[j])[4]
    watch = d < need + NEAR
    i, j, need = i[watch], j[watch], need[watch]
    lead = np.repeat(leads, segs)
    mine = 0.5 + 0.5 * (lead[j] - lead[i])
    ca, cb, cr = caps
    li, lj = np.nonzero(closest(a[:, None], b[:, None], ca[None], cb[None])[4] < r[:, None] + cr[None] + NEAR)
    keep = li % segs > 0  # (its first length comes out of the egg among the hips)
    li, lj = li[keep], lj[keep]
    limb = r[li] + cr[lj] + OFF_LIMB
    for _ in range(rounds):
        a, b = ends()
        push = np.zeros((len(p) * n, 3))
        s, t, c1, c2, d = closest(a[i], b[i], a[j], b[j])
        deep = np.maximum(need - d, 0.0) * EASE
        way = (c1 - c2) / np.maximum(d, 1e-6)[:, None] * deep[:, None]
        for seg, share, v in ((i, s, way * mine[:, None]), (j, t, -way * (1.0 - mine)[:, None])):
            for end, w in enumerate(_shared(share, v)):
                np.add.at(push, node(seg, end), w)
        s, t, c1, c2, d = closest(a[li], b[li], ca[lj], cb[lj])
        way = (c1 - c2) / np.maximum(d, 1e-6)[:, None] * (np.maximum(limb - d, 0.0) * EASE)[:, None]
        for end, w in enumerate(_shared(s, way)):
            np.add.at(push, node(li, end), w)
        flat = x.reshape(-1, 3)
        deep, way = _off_egg(core, flat, at_node.reshape(-1), egg)
        push += way * (np.maximum(deep - allow, 0.0) * EASE)[:, None]
        push[:, 1] += np.maximum(at_node.reshape(-1) - flat[:, 1], 0.0) * EASE
        moved = (flat + push).reshape(p.shape) - p
        moved[:, 0] = 0.0
        bowed = moved.copy()
        bowed[:, 1:-1] += BEND * ((moved[:, :-2] + moved[:, 2:]) / 2 - moved[:, 1:-1])
        bowed[:, -1] += BEND * (moved[:, -2] - moved[:, -1])
        x = _laid(p + bowed, long)
    return x


@lru_cache(maxsize=1)
def _at_rest():
    """How far each joint lies in the egg's reach as the trunks, and the ropes, lie at rest (their roots come out of it): that much is let be."""
    sk = _rest_skeleton()
    core = _core(sk, *sk.world({}, {}))
    trunks = np.array([_joints(trunk_joints(j), j) for j in range(NTRUNKS)])
    return tuple(np.maximum(_off_egg(core, p.reshape(-1, 3), _nodes(t).reshape(-1), outline((0.0,) * 4))[0], 0.0) for p, t in ((trunks, THICK), (ROPE_JOINTS, ROPE_THICK)))


def _rest_skeleton():
    import dunwich_horror
    return dunwich_horror.skeleton()


def _joints(pts, j):
    """A trunk's joints and, past the last, where its lips end."""
    end = pts[-1] - pts[-2]
    return np.concatenate([pts, [pts[-1] + end / np.linalg.norm(end) * LIPS * _G[j]]])


def posed(sk, rot, pos, wq, wp):
    """The trunks' joints as they are turned (T, N, 3)."""
    points = []
    for j in range(NTRUNKS):
        names, rest = trunk_bones(j), trunk_joints(j)
        c, first = sk.parent[sk.index(names[0])], sk.index(names[0])
        q, at = wq[c], wp[c] + qrot(wq[c], sk.head[first] - sk.head[c] + pos.get(sk.names[first], 0.0))
        pts = [at]
        for k, n in enumerate(names):
            q = qmul(q, rot[n]) if n in rot else q
            if k < TRUNK_BONES:
                at = at + qrot(q, (rest[k + 1] - rest[k]) + np.asarray(pos.get(names[k + 1], np.zeros(3))))
                pts.append(at)
        way = qrot(q, (rest[-1] - rest[-2]) / np.linalg.norm(rest[-1] - rest[-2]))
        points.append(pts + [at + way * LIPS * _G[j]])
    return np.array(points)


def _hung(sk, rot, pos, wq, wp):
    """The loose ropes' joints as they are turned."""
    points = []
    for rope in ROPES:
        first = sk.index(rope['bones'][0])
        c = sk.parent[first]
        q, at = wq[c], wp[c] + qrot(wq[c], sk.head[first] - sk.head[c] + pos.get(sk.names[first], 0.0))
        pts = [at]
        for n, along in zip(rope['bones'], np.diff(rope['joints'], axis=0)):
            q = qmul(q, rot[n]) if n in rot else q
            pts.append(pts[-1] + qrot(q, along))
        points.append(pts)
    return np.array(points)


def _turned(sk, rot, wq, names, along, laid):
    """The bones' turns in `rot` changed so their joints come to `laid`: each turned with the one before it, so a twist is handed down and never flips."""
    last = wq[sk.parent[sk.index(names[0])]]
    for n, rest, to in zip(names, along, np.diff(laid, axis=0)):
        q = qmul(last, rot.get(n, IDENT))
        q = qmul(between(qrot(q, rest), to), q)
        rot[n] = qnorm(qmul(qinv(last), q))
        last = q


def clear(sk, rot, pos, wq, wp, much, leads):
    """Each trunk's bones' turns in `rot` changed so the trunks lie clear, and then the loose ropes' (`wq`, `wp`: the body as it is posed; `much`: the egg's
    bulk as it is moved, dunwich_horror_morphs.bulk)."""
    egg = outline(much)
    core, caps = _core(sk, wq, wp), _capsules(sk, wq, wp)
    let, slack = _at_rest()
    x = eased(posed(sk, rot, pos, wq, wp), THICK, AT_NODE, core, caps, egg, np.asarray(leads, float), let)
    for j in range(NTRUNKS):
        along = np.diff(trunk_joints(j), axis=0)
        _turned(sk, rot, wq, trunk_bones(j), [*along, along[-1]], x[j])
    trunks = (x[:, :-1].reshape(-1, 3), x[:, 1:].reshape(-1, 3), THICK.reshape(-1))
    caps = tuple(np.concatenate(both) for both in zip(caps, trunks))
    x = eased(_hung(sk, rot, pos, wq, wp), ROPE_THICK, _nodes(ROPE_THICK), core, caps, egg, np.zeros(len(ROPES)), slack, ROUNDS // 2)
    for rope, laid in zip(ROPES, x):
        _turned(sk, rot, wq, rope['bones'], np.diff(rope['joints'], axis=0), laid)
