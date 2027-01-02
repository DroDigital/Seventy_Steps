"""
Whether a finished body passes through itself, measured again on the skin it has now (2027-01-02): build.py measures the body it builds, and what changes the
skin's weights afterwards (wear_ease.py) changes how it lies when it moves. Every clip is read back from the model and every frame of it gone through by the same
gate (selfhit.py, its numbers and its exceptions as they are), and the record in the model's meta is written anew. A fault is said as build.py says it, and the
file is then left as it was. wear_ease.py asks the same of each skin it has eased (`Gate`), and where the faults lie.

    python3 -I tools/creatures/rehit.py <id> [more ids] [--dry] [--in dir]        finished models, where the game has them or in another directory
"""

from __future__ import annotations

import os
import sys
import tempfile
import time

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, 'creatures')]

import capfit  # noqa: E402
import hitsay  # noqa: E402
import reclip  # noqa: E402
import s7m  # noqa: E402
import selfhit  # noqa: E402

LOOKS = 5  # frames of a clip gone through for where two parts pass into each other, about the one they do so deepest on


class Gate:
    """A model's clips held to the self-hit gate on its own skin. `hit`: what each found; `record`: what the meta keeps of it; `bad`: the clips that fail."""

    def __init__(self, name, raw=None):
        self.mod, self.sk, self.meta, self.blob, lod = reclip.load(name) if raw is None else _load(name, raw)
        mod = self.mod
        self.lod = selfhit.firm(mod, lod)
        self.cloth, self.soft = tuple(getattr(mod, 'CLOTH', ())), tuple(getattr(mod, 'SOFT_PARTS', ()))
        loose = set(getattr(mod, 'LOOSE_PARTS', ()))
        self.clips = []
        for clip in self.meta['clips']:
            rot, pos, morph, scale = reclip.tracks(self.meta, self.blob, self.sk, clip)
            row = {'rot': rot, 'pos': pos, **({'morph': morph} if morph.shape[1] else {}), **({'scale': scale} if scale is not None else {})}
            self.clips.append((clip['name'], rot, pos, *selfhit.more_of(row)))
        work = os.path.join(HERE, 'build', f'{name}_rehit')
        os.makedirs(work, exist_ok=True)
        hit = selfhit.measure_kept(work, self.sk, self.lod, list(mod.PARTS), self.clips, cloth=self.cloth, soft=self.soft, own=selfhit.own_measure(mod))
        self.hit = {n: {k: r for k, r in pairs.items() if not set(k) & loose} for n, pairs in hit.items()}
        self.record = hitsay.record(self.hit, bytes(self.blob), self.cloth, self.soft)
        self.record.update({k: self.meta['selfHit'][k] for k in ('loose', 'own') if k in self.meta['selfHit']})
        self.bad = [n for n, pairs in self.hit.items() if hitsay.fails(n, pairs, self.cloth, self.soft)]

    def said(self):
        """What is to be said of the clips that fail, as build.py says it."""
        return [line for n in self.bad for line in hitsay.say(n, self.hit[n], self.cloth, self.soft)]

    def places(self):
        """Where on the rest pose the parts that fail the gate pass into each other: the points of the one, and of the other's skin about them."""
        sk, lod, clips, own = self.sk, self.lod, {c[0]: c for c in self.clips}, selfhit.own_measure(self.mod)
        if own != 1.0:
            sk, lod, brought = selfhit.brought_down(sk, lod, self.clips, own)
            clips = {c[0]: c for c in brought}
        body = selfhit.Body(sk, lod, list(self.mod.PARTS))
        out = []
        for n in self.bad:
            _, rot, pos, *more = clips[n]
            for pair, (_, worst, past) in hitsay.past(self.hit[n], self.cloth, self.soft):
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
    args = sys.argv[1:]
    if '--in' in args:
        i = args.index('--in')
        capfit.MODELS = os.path.abspath(args[i + 1])
        del args[i:i + 2]
    dry, names = '--dry' in args, [a for a in args if a != '--dry']
    failed = []
    for name in names:
        began = time.time()
        gate = Gate(name)
        was = gate.meta['selfHit']
        path = os.path.join(capfit.MODELS, f'{name}.s7m')
        if gate.bad:
            failed.append(name)
            print('\n'.join('  FAIL ' + line for line in gate.said()), flush=True)
        elif not dry:
            with open(path + '.new', 'wb') as f:
                f.write(s7m.pack({**gate.meta, 'selfHit': gate.record}, gate.blob))
            os.replace(path + '.new', path)
        print(f'{name}: {len(gate.clips)} clips, {"parts pass into each other (above): left as it was" if gate.bad else "clear"}; the deepest touch '
              f'{100 * was["worst"]:.1f} -> {100 * gate.record["worst"]:.1f} cm; {time.time() - began:.0f} s', flush=True)
    if failed:
        raise SystemExit(f'parts pass into each other: {", ".join(failed)}')


if __name__ == '__main__':
    main()
