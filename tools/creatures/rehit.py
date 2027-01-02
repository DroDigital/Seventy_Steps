"""
Whether a finished body passes through itself, measured again on the skin it has now (2027-01-02): build.py measures the body it builds, and what changes the
skin's weights afterwards (wear_ease.py) changes how it lies when it moves. Every clip is read back from the file and every frame of it gone through by the same
gate (selfhit.py, its numbers and its exceptions as they are), and the record in the file's meta is written anew. A fault is said as build.py says it, and the
model is then left as it was.

    python3 -I tools/creatures/rehit.py <id> [more ids] [--dry] [--in dir]        finished models, where the game has them or in another directory
"""

from __future__ import annotations

import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, 'creatures')]

import capfit  # noqa: E402
import hitsay  # noqa: E402
import reclip  # noqa: E402
import s7m  # noqa: E402
import selfhit  # noqa: E402


def measured(name):
    """A model's clips held to the gate on its own skin: its meta and bytes with the record of it, what is said of it, and whether it fails."""
    mod, sk, meta, blob, lod = reclip.load(name)
    cloth, soft, loose = tuple(getattr(mod, 'CLOTH', ())), tuple(getattr(mod, 'SOFT_PARTS', ())), set(getattr(mod, 'LOOSE_PARTS', ()))
    clips = []
    for clip in meta['clips']:
        rot, pos, morph, scale = reclip.tracks(meta, blob, sk, clip)
        clips.append({'name': clip['name'], 'rot': rot, 'pos': pos, **({'morph': morph} if morph.shape[1] else {}), **({'scale': scale} if scale is not None else {})})
    work = os.path.join(HERE, 'build', f'{name}_rehit')
    os.makedirs(work, exist_ok=True)
    hit = selfhit.measure_kept(work, sk, selfhit.firm(mod, lod), list(mod.PARTS), [(c['name'], c['rot'], c['pos'], *selfhit.more_of(c)) for c in clips],
                               cloth=cloth, soft=soft, own=selfhit.own_measure(mod))
    hit = {n: {k: r for k, r in pairs.items() if not set(k) & loose} for n, pairs in hit.items()}
    record = hitsay.record(hit, bytes(blob), cloth, soft)
    record.update({k: meta['selfHit'][k] for k in ('loose', 'own') if k in meta['selfHit']})
    lines = [line for n, pairs in hit.items() if hitsay.fails(n, pairs, cloth, soft) for line in hitsay.say(n, pairs, cloth, soft)]
    was = meta['selfHit']
    meta['selfHit'] = record
    return meta, blob, was, lines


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
        meta, blob, was, lines = measured(name)
        path = os.path.join(capfit.MODELS, f'{name}.s7m')
        if lines:
            failed.append(name)
            print('\n'.join('  FAIL ' + line for line in lines), flush=True)
        elif not dry:
            with open(path + '.new', 'wb') as f:
                f.write(s7m.pack(meta, blob))
            os.replace(path + '.new', path)
        print(f'{name}: {len(meta["clips"])} clips, {"parts pass into each other (above): left as it was" if lines else "clear"}; the deepest touch '
              f'{100 * was["worst"]:.1f} -> {100 * meta["selfHit"]["worst"]:.1f} cm; {time.time() - began:.0f} s', flush=True)
    if failed:
        raise SystemExit(f'parts pass into each other: {", ".join(failed)}')


if __name__ == '__main__':
    main()
