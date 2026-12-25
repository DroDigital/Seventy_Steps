"""
Nothing of a form passes through another of its layers (§12's rule for the bodiless; selfhit.py, the gate for a skinned body, finds no
skin in a form and records nothing). A form's ribbons are thin sheets, so "inside" means nothing: what is measured is a crossing, an edge
of one ribbon's triangles passing through a triangle of another (or of its own, rows apart), on every frame of every clip, with what
never rests let swing as the game swings it (modelPose.ts `swing`, ported below: the chain's tip a weight on a spring, its idle sway,
and the ground a gait covers carried under it). Two ribbons a creature declares joined (`JOINED`: a sleeve sewn along its arm) meet
along their seam by design and are not measured against each other.

    measure(mod, sk, ribs, clips) -> {clip: {(ribbon, ribbon): [frames crossed, the first, crossings at the worst frame]}}
"""

from __future__ import annotations

import hashlib
import multiprocessing
import os

import numpy as np

import formkit
import selfhit
import solvepool
from rig import IDENT, qinv, qmul, qnorm, qrot

VERSION = 1
LENGTH, GRAVITY, RATE = 0.16, 9.8, 60
WARM = 60  # frames of the clip's first pose held before it is measured, so the chains have settled
PHASES = (0.2, 0.7)  # each body's own phase of its chains' idle sway (the game draws one for each): measured at two


def _rest_dir(mod, sk, b):
    kids = sk.children(b)
    if kids:
        d = sk.head[kids[0]] - sk.head[b]
    else:
        caps = mod.capsules(sk) if hasattr(mod, 'capsules') else {}  # (a body of flesh or cloth with veils over it: its own chains hang, and hold no ribbon)
        d = np.asarray(caps[sk.names[b]][1]) - sk.head[b] if sk.names[b] in caps else np.array([0.0, -1.0, 0.0])
    return d / (np.linalg.norm(d) or 1.0)


class Swing:
    """The game's chains, frame by frame: world rotations and joints with every chain bone turned toward its swinging tip."""

    def __init__(self, mod, sk, phase=PHASES[0]):
        self.sk, self.spec, self.dir, self.phase = sk, {}, {}, phase
        for c in getattr(mod, 'CHAINS', []):
            for name in c['bones']:
                self.spec[sk.index(name)] = c
        for k, b in enumerate(sorted(self.spec)):  # the game counts a body's chain bones in the skeleton's order
            self.spec[b] = (self.spec[b], k)
            self.dir[b] = _rest_dir(mod, sk, b)
        self.tip, self.vel = {}, {}

    def pose(self, rot, pos, place, t, dt):
        sk = self.sk
        wq, wp = {}, {}
        for i in range(len(sk.names)):
            p = sk.parent[i]
            pq = wq[p] if p >= 0 else qnorm(np.array([0.0, np.sin(place[3] / 2), 0.0, np.cos(place[3] / 2)]))
            off = sk.head[i] - (sk.head[p] if p >= 0 else 0.0) + pos[i]
            wp[i] = (wp[p] if p >= 0 else np.asarray(place[:3], float)) + qrot(pq, off)
            q = qmul(pq, rot[i])
            if i in self.spec:
                q = self._swing(i, q, wp[i], t, dt)
            wq[i] = q
        return wq, wp

    def _swing(self, i, q, joint, t, dt):
        c, j = self.spec[i]
        d = qrot(q, self.dir[i])
        amount = np.radians(c['sway'][0])
        beat = (t * c['sway'][1] + self.phase + j * 0.37) * 2 * np.pi
        flat = np.hypot(d[0], d[2]) or 1.0
        sx, sz = (1.0, 0.0) if abs(d[1]) > 0.9 else (-d[2] / flat, d[0] / flat)
        nod_dir = np.array([-d[1] * sz, d[2] * sx - d[0] * sz, d[1] * sx])
        nod, lean = amount * np.sin(beat), 0.4 * amount * np.sin(beat * 0.61 + 1.3)
        d = d + nod_dir * nod + np.array([sx, 0.0, sz]) * lean
        goal = joint + d * LENGTH
        if i not in self.tip or dt <= 0:
            self.tip[i], self.vel[i] = goal.copy(), np.zeros(3)
        else:
            steps = max(1, round(dt * 120))
            h = dt / steps
            for _ in range(steps):
                self.vel[i] += (c['stiff'] * (goal - self.tip[i]) - c['damp'] * self.vel[i] - np.array([0.0, GRAVITY * c['weight'] * 0.2, 0.0])) * h
                self.tip[i] += self.vel[i] * h
            e = self.tip[i] - joint
            self.tip[i] = joint + e * (LENGTH / (np.linalg.norm(e) or 1.0))
        n = self.tip[i] - joint
        n /= np.linalg.norm(n) or 1.0
        d /= np.linalg.norm(d) or 1.0
        dot = float(d @ n)
        if dot > 0.99999 or dot < -0.99:
            return q
        r = qnorm(np.array([*np.cross(d, n), 1.0 + dot]))
        return qmul(r, q)


def _locals(sk, wq, wp, place):
    """World rotations and joints back to the clip's terms (local rotations and offsets about the origin), for the shader's skinning."""
    rot = np.tile(IDENT, (len(sk.names), 1))
    pos = np.zeros((len(sk.names), 3))
    for i in range(len(sk.names)):
        p = sk.parent[i]
        pq = wq[p] if p >= 0 else IDENT
        rot[i] = qmul(qinv(pq), wq[i])
        here = wp[i] - (wp[p] if p >= 0 else np.zeros(3))
        pos[i] = qrot(qinv(pq), here) - (sk.head[i] - (sk.head[p] if p >= 0 else 0.0))
    return rot, pos


def _crossings(pa, ta, pb, tb, same=False, rows_apart=2):
    """How many edges of A's triangles pass through B's triangles (Möller–Trumbore, both ways counted once a pair)."""
    edges = np.unique(np.sort(np.concatenate([ta[:, [0, 1]], ta[:, [1, 2]], ta[:, [0, 2]]]), 1), axis=0)
    e0, e1 = pa[edges[:, 0]], pa[edges[:, 1]]
    lo, hi = pb[tb].min(1), pb[tb].max(1)
    elo, ehi = np.minimum(e0, e1), np.maximum(e0, e1)
    near = np.all((elo[:, None] <= hi[None] + 1e-6) & (ehi[:, None] >= lo[None] - 1e-6), axis=2)
    ei, fi = np.nonzero(near)
    if same:  # its own rows: an edge and a triangle rows apart (two points a row)
        keep = np.abs(edges[ei, 0] // 2 - tb[fi, 0] // 2) > rows_apart
        ei, fi = ei[keep], fi[keep]
    if not len(ei):
        return 0
    o, d = e0[ei], e1[ei] - e0[ei]
    a, b, c = pb[tb[fi, 0]], pb[tb[fi, 1]], pb[tb[fi, 2]]
    u_, v_ = b - a, c - a
    pv = np.cross(d, v_)
    det = np.einsum('ij,ij->i', u_, pv)
    ok = np.abs(det) > 1e-12
    inv = np.where(ok, 1.0 / np.where(ok, det, 1.0), 0.0)
    tv = o - a
    u = np.einsum('ij,ij->i', tv, pv) * inv
    qv = np.cross(tv, u_)
    v = np.einsum('ij,ij->i', d, qv) * inv
    t = np.einsum('ij,ij->i', v_, qv) * inv
    hit = ok & (u > 1e-4) & (v > 1e-4) & (u + v < 1 - 1e-4) & (t > 1e-4) & (t < 1 - 1e-4)
    return int(hit.sum())


def frame_pairs(ribs, posed, joined):
    out = {}
    for i in range(len(ribs)):
        for j in range(i, len(ribs)):
            key = (ribs[i].name, ribs[j].name)
            if i != j and (tuple(sorted(key)) in joined):
                continue
            (pa, ta), (pb, tb) = posed[i], posed[j]
            n = _crossings(pa, ta, pb, tb, same=i == j) + (0 if i == j else _crossings(pb, tb, pa, ta))
            if n:
                out[key] = n
    return out


def _hung(mod, sk, ribs):
    """Whether any ribbon rides a bone of a chain, or one that hangs from such a bone: only then does the game's swing move it."""
    chained = {sk.index(n) for c in getattr(mod, 'CHAINS', []) for n in c['bones']}
    for b in {sk.index(n) for r in ribs for row in formkit.extrude(r)[2] for n in row}:
        while b >= 0:
            if b in chained:
                return True
            b = sk.parent[b]
    return False


def _drawn(sk, ribs, scale):
    """Which ribbons are drawn at a size to be seen on a frame (its bones' `scale`s, or None: all): what is next to nothing crosses nothing (selfhit.py `UNSEEN`)."""
    if scale is None:
        return ribs
    size = np.asarray(scale, float).max(1)
    return [r for r in ribs if max(size[sk.index(b)] for row in formkit.extrude(r)[2] for b in row) >= selfhit.UNSEEN]


def _measure_clip(mod, sk, ribs, c, joined, hung):
    """One clip's crossings. Where nothing the ribbons ride swings, one phase, once round, and nothing to settle first: the same poses."""
    pairs = {}
    for phase in PHASES if hung else PHASES[:1]:
        sw = Swing(mod, sk, phase)
        n = c['frames']
        run = n * 2 if c['loop'] and hung else n  # a loop twice round, so it is measured swung as it is carried
        for f in range(-WARM if hung else 0, run + 1):
            fr = (f % n if c['loop'] else min(max(f, 0), n))
            walked = c['stride'] * max(f, 0) / n if c['name'] in ('walk', 'run') else 0.0
            turned = c['stride'] * max(f, 0) / n if c['name'] == 'turn' else 0.0
            wq, wp = sw.pose(c['rot'][fr], c['pos'][fr], (0.0, 0.0, walked, turned), (f + WARM) / RATE, 1.0 / RATE if f > -WARM else 0.0)
            if f < (n if c['loop'] and hung else 0):
                continue
            rot, pos = _locals(sk, wq, wp, None)
            there = ribs if c.get('scale') is None else _drawn(sk, ribs, c['scale'][fr])
            posed = formkit.posed_points(sk, there, rot, pos)
            for key, k in frame_pairs(there, posed, joined).items():
                r = pairs.setdefault(key, [0, fr, 0])
                r[0] += 1
                if k > r[2]:
                    r[1], r[2] = fr, k
    return pairs


_WORK = None  # what a forked worker measures (measure, below)


def _worker(i):
    mod, sk, ribs, clips, joined, hung = _WORK
    return _measure_clip(mod, sk, ribs, clips[i], joined, hung)


def measure(mod, sk, ribs, clips, log=None):
    """clips: [{name, frames, loop, stride, rot, pos}] as keykit.bake gives them. Across the cores where a fork is to be had (as solvepool.py)."""
    global _WORK
    joined = {tuple(sorted(p)) for p in getattr(mod, 'JOINED', [])}
    _WORK = (mod, sk, ribs, clips, joined, _hung(mod, sk, ribs))
    jobs = solvepool._jobs(len(clips), None)
    if jobs > 1 and 'fork' in multiprocessing.get_all_start_methods():
        with multiprocessing.get_context('fork').Pool(jobs) as pool:
            found = pool.map(_worker, range(len(clips)), chunksize=1)
    else:
        found = [_worker(i) for i in range(len(clips))]
    out = {c['name']: pairs for c, pairs in zip(clips, found)}
    if log:
        for name, pairs in out.items():
            log(name, pairs)
    return out


def measure_kept(work, mod, sk, ribs, clips, log=None):
    """measure(), kept per clip (clipcache.py) under a digest of the ribbons and the measure's numbers, and each clip's own frames."""
    import clipcache
    h = hashlib.sha256(repr((VERSION, WARM, PHASES, sk.names, getattr(mod, 'CHAINS', []), getattr(mod, 'JOINED', []))).encode())
    for r in ribs:
        h.update(r.name.encode() + np.ascontiguousarray(formkit.extrude(r)[0]).tobytes())
    own = lambda c: c['name'].encode() + np.ascontiguousarray(c['rot']).tobytes() + np.ascontiguousarray(c['pos']).tobytes() + (b'' if c.get('scale') is None else np.ascontiguousarray(c['scale']).tobytes())
    return clipcache.kept(os.path.join(work, 'formhit.json'), h, clips, lambda c: c['name'], own, lambda todo: measure(mod, sk, ribs, todo, log))


def record(result):
    """What build.py writes in the meta beside selfHit: every crossing [clip, ribbon, ribbon, frames crossed, the worst frame, crossings then]."""
    faults = [[n, *k, *r] for n, pairs in result.items() for k, r in sorted(pairs.items())]
    return {'version': VERSION, 'swung': list(PHASES), 'faults': faults}


def say(name, pairs):
    if not pairs:
        return [f'{name}: no ribbon crosses another or itself']
    return [f'{name}: {len(pairs)} pairs cross'] + [f'  {a} x {b}: {r[0]} frames, the worst frame {r[1]} ({r[2]} crossings)' for (a, b), r in sorted(pairs.items())]
