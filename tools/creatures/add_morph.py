"""
A morph added to, or made again in, a model that is already shipped (2026-12-29), where its body cannot be built here (reclip.py does the same for its clips):

    python3 -I tools/creatures/add_morph.py <id> <morph> [--dry]

The creature's module names it in `MORPHS`, after the ones the model has; it is worked out on each shipped level's own points. Everything else in the file is its own
bytes. Clips that weigh the new morph are written afterwards with reclip.py.
"""

from __future__ import annotations

import argparse
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, 'creatures')]

import numpy as np  # noqa: E402

import morphs  # noqa: E402
import reclip  # noqa: E402
import s7m  # noqa: E402


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('creature')
    ap.add_argument('morph')
    ap.add_argument('--dry', action='store_true')
    a = ap.parse_args()
    mod, sk, meta, blob, _ = reclip.load(a.creature)
    names, has = list(mod.MORPHS), [m['name'] for m in meta.get('morphs', [])]
    i = names.index(a.morph)
    if has[:i] != names[:i] or i > len(has):
        raise SystemExit(f'{a.creature}: the model has {has}, the module {names}: add them in their order')
    out, clips = reclip.carried_over(meta, blob, {c['name'] for c in meta['clips']})  # what lies before its clips
    shift = np.asarray(getattr(mod, 'SHIFT', (0.0, 0.0, 0.0)), float)
    lods = []
    for level in range(len(meta['lods'])):
        lod = s7m.lod(meta, blob, level)
        n = meta['lods'][level]['verts']
        lod['nrm'] = np.frombuffer(bytes(blob), 'i1', n * 4, meta['lods'][level]['nrm']).reshape(n, 4)[:, :3] / 127.0
        lod['pos'] = lod['pos'] - shift
        lods.append(lod)
    row = morphs.block(out, mod, sk, lods)[i]
    print(f'{a.creature}: {a.morph} moves', ', '.join(f'{r["n"]} points by up to {r["scale"] * 100:.1f} cm' for r in row['lods']))
    full = bytes(blob)
    laid = []
    for c in clips:  # and its clips after it, as they were
        tracks = [{**t, 'times': out.add(np.frombuffer(full, '<u2', t['keys'], t['times'])), 'values': out.add(np.frombuffer(full, '<i2', t['keys'] * reclip.WIDE[t['kind']], t['values']))}
                  for t in next(k for k in meta['clips'] if k['name'] == c['name'])['tracks']]
        laid.append({**c, 'tracks': tracks})
    meta = {**meta, 'morphs': meta['morphs'][:i] + [row] + meta['morphs'][i + 1:], 'clips': laid}
    if a.dry:
        return
    path = reclip.path_of(mod)
    data = s7m.pack(meta, out)
    open(path, 'wb').write(data)
    print(f'{path}: {len(data)} bytes')


if __name__ == '__main__':
    main()
