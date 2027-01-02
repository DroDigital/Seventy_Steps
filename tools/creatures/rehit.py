"""
Whether a finished body passes through itself on the skin it has now (2027-01-02). build.py measures the body it builds; what changes the skin's weights
afterwards (wear_ease.py) changes how it lies when it moves. Here every clip is read back from the finished model and every frame of it gone through by the same
gate (selfhit.py, its numbers and its exceptions as they are), and what the skin did before the change is left out: weigh.py has drawn some clips out since they
were measured, and a graze that was brief then is a few frames longer now. wear_ease.py asks it of each skin it has eased, and where the faults lie.

    python3 -I tools/creatures/rehit.py <id> [more ids] [--in dir] [--than dir]     what finished models do; with `--than`, what those in the other directory do not
"""

from __future__ import annotations

import os
import sys
import tempfile
import time

import bpy  # noqa: F401  (a creature's module may ask for mathutils, which comes with it)
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, 'creatures')]

import capfit  # noqa: E402
import hitsay  # noqa: E402
import reclip  # noqa: E402
import selfhit  # noqa: E402

LOOKS = 5  # frames of a clip gone through for where two parts pass into each other, about the one they do so deepest on


class Gate:
    """A model's clips (`only` those named, if any are) held to the self-hit gate on its own skin. `hit`: what each found; `bad`: the pairs of parts that fail
    it, by clip, but for those that failed it in `than` (another Gate, of the skin as it was) too, if they are no deeper now than they were, or than
    a brief touch may be and hardly longer."""

    def __init__(self, name, raw=None, than=None, only=()):
        self.mod, self.sk, self.meta, self.blob, lod = reclip.load(name) if raw is None else _load(name, raw)
        mod = self.mod
        self.lod = selfhit.firm(mod, lod)
        self.cloth, self.soft = tuple(getattr(mod, 'CLOTH', ())), tuple(getattr(mod, 'SOFT_PARTS', ()))
        loose = set(getattr(mod, 'LOOSE_PARTS', ()))
        self.clips = []
        for clip in (c for c in self.meta['clips'] if not only or c['name'] in only):
            rot, pos, morph, scale = reclip.tracks(self.meta, self.blob, self.sk, clip)
            row = {'rot': rot, 'pos': pos, **({'morph': morph} if morph.shape[1] else {}), **({'scale': scale} if scale is not None else {})}
            self.clips.append((clip['name'], rot, pos, *selfhit.more_of(row)))
        work = os.path.join(HERE, 'build', f'{name}_rehit')
        os.makedirs(work, exist_ok=True)
        hit = selfhit.measure_kept(work, self.sk, self.lod, list(mod.PARTS), self.clips, cloth=self.cloth, others=bool(only), soft=self.soft, own=selfhit.own_measure(mod))
        self.hit = {n: {k: r for k, r in pairs.items() if not set(k) & loose} for n, pairs in hit.items()}
        self.bad = {}
        for n, pairs in self.hit.items():
            for pair, r in hitsay.past(pairs, self.cloth, self.soft):
                before = than.hit[n].get(pair) or (0.0, 0, 0) if than else (0.0, 0, 0)
                least = selfhit.limit(pair, self.cloth, self.soft)
                worse = r[0] > before[0] and (r[0] > hitsay.BRIEF_DEPTH * least or r[2] > before[2] + hitsay.BRIEF)
                if not hitsay.said(n) and (before[0] <= least or worse):
                    self.bad.setdefault(n, {})[pair] = r

    def record(self, was):
        """What the meta keeps of it: what the build found (`was`), with the deepest touches that there are now."""
        now = hitsay.record(self.hit, bytes(self.blob), self.cloth, self.soft)
        out = {**was, 'digest': now['digest'], 'worst': max(was['worst'], now['worst'])}
        for k in ('cloth', 'soft'):
            if k in was and k in now:
                out[k] = {**was[k], 'worst': max(was[k]['worst'], now[k]['worst'])}
        return out

    def said(self):
        """A line for each pair that fails."""
        return [f'{n}: the {a} and the {b}, {100 * r[0]:.1f} cm deep on frame {r[1]}, {r[2]} frames past {100 * selfhit.limit((a, b), self.cloth, self.soft):.1f} cm'
                for n, pairs in self.bad.items() for (a, b), r in pairs.items()]

    def places(self):
        """Where on the rest pose the parts that fail the gate pass into each other: the points of the one, and of the other's skin about them."""
        sk, lod, clips, own = self.sk, self.lod, {c[0]: c for c in self.clips}, selfhit.own_measure(self.mod)
        if own != 1.0:
            sk, lod, brought = selfhit.brought_down(sk, lod, self.clips, own)
            clips = {c[0]: c for c in brought}
        body = selfhit.Body(sk, lod, list(self.mod.PARTS))
        out = []
        for n, pairs in self.bad.items():
            _, rot, pos, *more = clips[n]
            for pair, (_, worst, past) in pairs.items():
                least = selfhit.limit(pair, self.cloth, self.soft)
                for f in np.unique(np.clip(np.linspace(worst - past / 2, worst + past / 2, LOOKS).round().astype(int), 0, len(rot) - 1)):
                    morph, scale = (more[k][f] if len(more) > k else None for k in (0, 1))
                    body.gone = selfhit.hidden(body, morph)
                    p = selfhit.skin(body, *selfhit.dual_quats(sk, rot[f], pos[f]), morph, scale)
                    deep, into = selfhit.depths(body, p)
                    these = np.flatnonzero(deep > 0.6 * least)
                    these = these[[tuple(sorted((body.parts[body.part[i]], body.parts[into[i]]))) == pair for i in these]]
                    if len(these):
                        other = np.flatnonzero(np.isin(body.part, into[these]))
                        near = np.linalg.norm(p[other][:, None] - p[these][None], axis=2).min(1) < deep[these].max() + selfhit.DEPTH
                        out.append(body.rest[np.r_[these, other[near]]] * own)
        shift = np.asarray(getattr(self.mod, 'SHIFT', (0.0, 0.0, 0.0)), float)
        return np.unique(np.concatenate(out), axis=0) + shift if out else np.zeros((0, 3))


def _load(name, raw):
    """reclip.load of a model that is not in a file yet."""
    was = capfit.MODELS
    with tempfile.TemporaryDirectory() as at:
        with open(os.path.join(at, f'{name}.s7m'), 'wb') as f:
            f.write(raw)
        capfit.MODELS = at
        try:
            return reclip.load(name)
        finally:
            capfit.MODELS = was


def main():
    args, places = sys.argv[1:], {}
    for flag in ('--in', '--than'):
        if flag in args:
            i = args.index(flag)
            places[flag] = args[i + 1]
            del args[i:i + 2]
    failed = []
    for name in args:
        began = time.time()
        raw, than = (open(os.path.join(at, f'{name}.s7m'), 'rb').read() if at else None for at in (places.get('--in', capfit.MODELS), places.get('--than')))
        gate = Gate(name, raw, Gate(name, than) if than else None)
        if gate.bad:
            failed.append(name)
            print('\n'.join('  FAIL ' + line for line in gate.said()), flush=True)
        print(f'{name}: {len(gate.clips)} clips, {"parts pass into each other (above)" if gate.bad else "clear"}; {time.time() - began:.0f} s', flush=True)
    if failed:
        raise SystemExit(f'parts pass into each other: {", ".join(failed)}')


if __name__ == '__main__':
    main()
