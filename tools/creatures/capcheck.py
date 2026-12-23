"""
The self-hit pass foreseen in seconds (2026-12-11): every frame of a creature's clips with each bone a capsule (capfit.py: the parts'
capsules, and the chains' bones fitted to their skin), each two capsules the self-hit pass would measure against each other (bones more
than selfhit.REACH joints apart, kin counted as one) measured for how far they overlap. It is advisory: it never writes the record and
never stands for selfhit.py, which alone decides; build.py runs it after the seams and before the self-hit pass, and `--stop` there ends
the build on a deep fault before the long pass begins.

    python3 -I tools/creatures/capcheck.py <id> [--clip name ...] [--frames a,b|a-b] [--work <dir>]

A capsule is coarser than the skin: two capsules may overlap where the skin is clear (a capsule is a bone's longest piece of clay,
round, where the skin is flat), so each pair's overlap at rest, where the skin is clear, is taken off what it overlaps in a pose. What
is left is its depth, held to the self-hit pass's own limit (selfhit.DEPTH, CLOTH_DEPTH for cloth) times TRIGGER, which is below one so
that what it flags is more than the pass fails (docs/DECISIONS.md, 2026-12-11: its calibration). A touch on no more than hitsay.BRIEF
frames and no deeper than BRIEF_DEPTH times its limit is a note, as the pass's is.
"""

from __future__ import annotations

import argparse
import importlib
import os
import sys
import time
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, 'creatures')]

import numpy as np  # noqa: E402

import capfit  # noqa: E402
import capgeo  # noqa: E402
from hitsay import BRIEF, BRIEF_DEPTH, GRAZE_DEPTH  # noqa: E402
from selfhit import OWN, REACH, _apart, limit, own_measure  # noqa: E402

TRIGGER = 0.5  # a pair is flagged past this share of its limit (calibrated: docs/DECISIONS.md, 2026-12-11)
DEEP = 3.0  # past this many times its limit, on more than BRIEF frames, a fault is deep (build.py --stop)


class Pairs:
    """The capsules and the pairs of them measured: the bones' indices, their ends and radii, which pairs, their parts, their limits
    and what each pair overlaps at rest. With the skin (`lod`), each capsule is cut, for each pair, to the stretch of its bone's skin the
    self-hit pass measures against the other bone (`seen`): the pass does not measure a point against skin that a bone jointed to it
    weighs on, so the root of a wing that its shoulder weighs on is not measured against a feeler on the head two joints from it."""

    def __init__(self, sk, caps, parts, cloth=(), lod=None, own=1.0):
        self.sk, self.cloth, self.own = sk, tuple(cloth), own
        self.bone = np.array([c[0] for c in caps], int)
        self.a = np.array([c[1] for c in caps], float).reshape(-1, 3)
        self.b = np.array([c[2] for c in caps], float).reshape(-1, 3)
        self.r = np.array([c[3] for c in caps], float)
        part_of = np.zeros(len(sk.names), int)  # (as build.py: a bone in no part is the first part's)
        for k, bones in enumerate(parts.values()):
            part_of[[sk.index(b) for b in bones]] = k
        names = list(parts)
        far = _apart(sk)
        i, j = np.triu_indices(len(caps), 1)
        keep = far[self.bone[i], self.bone[j]] > REACH
        self.i, self.j = i[keep], j[keep]
        self.key = [tuple(sorted((names[part_of[self.bone[x]]], names[part_of[self.bone[y]]]))) for x, y in zip(self.i, self.j)]
        self.limit = np.array([limit(k, self.cloth) for k in self.key])
        self.cut = seen(sk, far, self, lod) if lod is not None else None
        self.groups = {k: np.array([x for x, kk in enumerate(self.key) if kk == k], int) for k in sorted(set(self.key))}
        self.rest = np.maximum(0.0, self.overlap(self.a[None], self.b[None])[0])

    def overlap(self, A, B):
        """How far each pair's capsules overlap on each frame (F, P), their ends A, B (F, C, 3): with the skin, the deeper of each
        whole capsule against the stretch of the other measured from it."""
        r = self.r[self.i] + self.r[self.j]
        if self.cut is None:
            return r - capgeo.closest(A[:, self.i], B[:, self.i], A[:, self.j], B[:, self.j])[4]
        out = np.full(A.shape[:1] + self.i.shape, -np.inf)
        for whole, part, (lo, hi, has) in ((self.i, self.j, self.cut[0]), (self.j, self.i, self.cut[1])):
            a, b = A[:, part], B[:, part]
            pa, pb = a + (b - a) * lo[None, :, None], a + (b - a) * hi[None, :, None]
            d = capgeo.closest(A[:, whole], B[:, whole], pa, pb)[4]
            out = np.maximum(out, np.where(has[None], r - d, -np.inf))
        return out

    def depth(self, rot, pos, chunk=64):
        """Each pair's depth on each frame (F, P): its overlap past what it overlaps at rest (`chunk` frames at a time)."""
        wq, wp = capgeo.world_frames(self.sk, rot, pos)
        A, B = capgeo.carry(self.sk, self.bone, self.a, self.b, wq, wp)
        return (np.concatenate([self.overlap(A[k:k + chunk], B[k:k + chunk]) for k in range(0, len(A), chunk)]) - self.rest) / self.own  # (in the gate's metres: selfhit.own_measure)


def seen(sk, far, pairs, lod):
    """For each pair, the stretch (from, to: shares of its line) of the second capsule's skin measured from the first's bone, and of
    the first's from the second's, and whether there is any: [(lo, hi, has) for j seen from i, for i seen from j]."""
    bi, bw = np.asarray(lod['bi'], int), np.asarray(lod['bw'], float)
    pts = np.asarray(lod['pos'], float)
    heavy = bi[np.arange(len(bi)), bw.argmax(1)]
    own = np.zeros((len(pts), len(sk.names)), bool)
    for k in range(bi.shape[1]):
        m = bw[:, k] >= OWN
        own[np.nonzero(m)[0], bi[m, k]] = True
    hidden = (own.astype(np.float32) @ (far <= REACH).astype(np.float32)) > 0  # (points, bones): a point a bone near that bone weighs on
    count = np.bincount(heavy, minlength=len(sk.names))
    out = []
    for whole, part in ((pairs.i, pairs.j), (pairs.j, pairs.i)):
        lo, hi, has = np.zeros(len(whole)), np.ones(len(whole)), np.zeros(len(whole), bool)
        for p, (w, c) in enumerate(zip(whole, part)):
            if min(count[pairs.bone[c]], count[pairs.bone[w]]) < capfit.FEW:  # (a bone with no skin of its own neither passes into nor is passed into: a feeler the head's skin covers)
                continue
            mine = np.nonzero(heavy == pairs.bone[c])[0]
            mine = mine[~hidden[mine, pairs.bone[w]]]
            if not len(mine):
                continue
            a, b = pairs.a[c], pairs.b[c]
            d = b - a
            t = np.clip((pts[mine] - a) @ d / max(float(d @ d), 1e-12), 0.0, 1.0)
            lo[p], hi[p], has[p] = t.min(), t.max(), True
        out.append((lo, hi, has))
    return out


def measure(pairs, clip, frames=None):
    """One clip (name, rot, pos[, ...]): {(part, part): [the deepest, its frame, the frames past TRIGGER of its limit, bone, bone]}."""
    name, rot, pos = clip[:3]
    rot, pos = np.asarray(rot), np.asarray(pos)
    at = np.arange(len(rot)) if frames is None else np.array([f for f in frames if 0 <= f < len(rot)], int)
    if not len(at) or not len(pairs.i):
        return {}
    d = pairs.depth(rot[at], pos[at])
    out = {}
    for key, cols in pairs.groups.items():
        dk = d[:, cols]
        best = dk.argmax(1)
        deep = dk[np.arange(len(at)), best]
        past = at[deep > TRIGGER * pairs.limit[cols[0]]]
        if not len(past):
            continue
        f = int(deep.argmax())
        col = cols[best[f]]
        out[key] = [float(deep[f]), int(at[f]), [int(x) for x in past],
                    pairs.sk.names[pairs.bone[pairs.i[col]]], pairs.sk.names[pairs.bone[pairs.j[col]]]]
    return out


def brief(key, row, cloth=()):
    """A touch too short and shallow to be seen in play, or a graze (hitsay.brief, on the capsules' depth)."""
    d = limit(key, cloth)
    return row[0] <= GRAZE_DEPTH * d or (len(row[2]) <= BRIEF and row[0] <= BRIEF_DEPTH * d)


def deep(key, row, cloth=()):
    """A fault deep enough to stop a build on (`--stop`)."""
    return len(row[2]) > BRIEF and row[0] > DEEP * limit(key, cloth)


def runs(frames):
    """Frames as runs: 3-9, 14, 20-22."""
    out, start = [], None
    for k, f in enumerate(frames):
        if start is None:
            start = f
        if k + 1 == len(frames) or frames[k + 1] != f + 1:
            out.append(f'{start}' if start == f else f'{start}-{f}')
            start = None
    return ', '.join(out)


def say(name, pairs, cloth=()):
    """A clip's line, then a line for each likely fault: the parts, the bones at the deepest, how deep, on which frames."""
    bad = sorted(((k, r) for k, r in pairs.items() if not brief(k, r, cloth)), key=lambda kr: -kr[1][0])
    notes = [f'the {a} and the {b} {r[0] * 100:.1f} cm on {runs(r[2])}' for (a, b), r in sorted(pairs.items()) if brief((a, b), r, cloth)]
    head = f'{name}: ' + (f'{len(bad)} likely faults' if bad else 'clear by the capsules')
    head += f'; brief: {"; ".join(notes)}' if notes else ''
    return [head] + [f'  the {a} and the {b} ({r[3]} / {r[4]}): {r[0] * 100:.1f} cm at frame {r[1]}{" DEEP" if deep((a, b), r, cloth) else ""};'
                     f' frames {runs(r[2])}' for (a, b), r in bad]


def check(mod, sk, caps, lod, clips, cloth=(), frames=None, log=print):
    """Every clip measured and said: ({clip: pairs}, the clips with a deep fault). `caps`: the parts' capsules {bone: [a, b, r]}."""
    t = time.time()
    got, said = capfit.gather(mod, sk, caps, lod)
    pairs = Pairs(sk, got, mod.PARTS, cloth, lod, own_measure(mod))
    with ThreadPoolExecutor(os.cpu_count() or 1) as pool:  # (a clip to a core: what takes the time is numpy's, which lets the others run)
        result = dict(zip([c[0] for c in clips], pool.map(lambda c: measure(pairs, c, frames), clips)))
    log(f'  capsules: {len(got)} ({", ".join(f"{n} {w}" for w, n in said.items() if n)}), {len(pairs.i)} pairs, '
        f'{sum(len(c[1]) for c in clips)} frames, {time.time() - t:.1f} s')
    for name, p in result.items():
        lines = say(name, p, cloth)
        if len(lines) > 1 or p:
            log('\n'.join('  ' + ('LIKELY ' if k else '') + line for k, line in enumerate(lines)))
    worst = [n for n, p in result.items() if any(deep(k, r, cloth) for k, r in p.items())]
    return result, worst


def frames_of(text):
    """--frames: 0,9,18 or 10-40 or both."""
    out = []
    for part in text.split(','):
        if '-' in part:
            lo, hi = part.split('-')
            out += range(int(lo), int(hi) + 1)
        elif part:
            out.append(int(part))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('creature')
    ap.add_argument('--clip', nargs='*', default=[], help='these clips only')
    ap.add_argument('--frames', default='', help='these frames only: 0,9,18 or 10-40')
    ap.add_argument('--work', help="the folder under build/ its last build is kept in (the creature's id)")
    a = ap.parse_args()
    t = time.time()
    mod = importlib.import_module(a.creature)
    if getattr(mod, 'PLAN', '') == 'form':
        raise SystemExit(f'{mod.ID}: a form has no skin to pass through itself; formhit.py measures its ribbons')
    sk = mod.skeleton()
    work = os.path.join(HERE, 'build', a.work or a.creature)
    caps, where = capfit.hurt(mod, sk, work)
    lod = capfit.skin(mod, work)
    wanted = [c for c in mod.clips(sk) if not a.clip or c.name in a.clip]
    if a.clip and len(wanted) < len(set(a.clip)):
        raise SystemExit(f'{mod.ID}: no clip {sorted(set(a.clip) - {c.name for c in wanted})}')
    import solvepool  # (across the cores: the solving is most of the time)
    clips = [(c.name, rot, pos) for c, (rot, pos, _) in zip(wanted, solvepool.solve(mod, sk, wanted))]
    print(f'{mod.ID}: {len(clips)} clips solved in {time.time() - t:.1f} s; the parts\' capsules from {where}', flush=True)
    check(mod, sk, caps, lod, clips, tuple(getattr(mod, 'CLOTH', ())), frames_of(a.frames) or None, lambda s: print(s, flush=True))
    print(f'{mod.ID}: {time.time() - t:.1f} s in all (advisory: selfhit.py decides)', flush=True)


if __name__ == '__main__':
    main()
