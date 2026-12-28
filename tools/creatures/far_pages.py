"""
A shipped model's farther levels of detail laid on its page again, and nothing else of it touched (2026-12-25, when eighteen models were found to
wear striped plates from 14 m off):

    python3 -I tools/creatures/far_pages.py [<id> ...] [--dry]      (no id: every model whose farther levels leave the islands)

A far triangle is large, and one that lies across a cut of the unwrap had each corner read from the island that corner lay on: it was drawn with all
that is between them on the page. Here each is read from one island, the one most of it lies on (mesh_ops.uvs_by_chart, as a build now does it), from
what the file itself holds: the first level, its places on the page, and the farther meshes. The points, their bones, weights and shade, the pages and the
clips stay the shipped file's own; a point is only split where two triangles read it from two islands, and joined again where they no longer do, and
the morphs that move it follow. The self-hit record's digest and the hurt shape's hash are taken anew (repaint.py `rehashed`): both are measured on the
first level, which is as it was.
"""

from __future__ import annotations

import argparse
import glob
import hashlib
import os
import sys
from concurrent.futures import ProcessPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, 'creatures')]

import numpy as np  # noqa: E402
from scipy.sparse import coo_matrix  # noqa: E402
from scipy.sparse.csgraph import connected_components  # noqa: E402
from scipy.spatial import cKDTree  # noqa: E402

import mesh_ops  # noqa: E402
import s7m  # noqa: E402
from repaint import MODELS, rehashed, unmeasured  # noqa: E402

MOST = 1.1  # a farther level takes no more of the page than this many times the first (tests/modelFarPages.test.ts)
OWN = 0.8  # so much of a far shell's points nearest one shell of the first level: it is that shell, and read from no other
EACH = 400  # triangles a worker is handed at once
WIDTH = {'pos': ('<i2', 3), 'nrm': (np.int8, 4), 'uv': ('<u2', 2), 'ao': (np.uint8, 1), 'bi': (np.uint8, 4), 'bw': (np.uint8, 4), 'part': (np.uint8, 1)}


def raw(blob, at):
    """A level's arrays, the file's own numbers."""
    n = at['verts']
    out = {k: np.frombuffer(blob, t, n * w, at[k]).reshape(n, w) for k, (t, w) in WIDTH.items()}
    out['tris'] = np.frombuffer(blob, s7m.named(n), at['tris'] * 3, at['idx']).reshape(-1, 3).astype(int)
    return out


def taken(lod):
    """How much of the page a level's triangles take, one laid over another counted twice."""
    a, b, c = (lod['uv'][lod['tris'][:, i]] / 65535.0 for i in range(3))
    u, v = b - a, c - a
    return float(np.abs(u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]).sum() / 2)


def shells(pos, tris):
    """Each triangle's connected shell, its points welded."""
    _, at = np.unique(pos, axis=0, return_inverse=True)
    t = at.ravel()[tris]
    a, b = np.concatenate([t[:, 0], t[:, 1]]), np.concatenate([t[:, 1], t[:, 2]])
    return connected_components(coo_matrix((np.ones(len(a), np.int8), (a, b)), shape=(t.max() + 1,) * 2), directed=False)[1][t[:, 0]]


def _read(job):
    return mesh_ops.uvs_by_chart(*job)


def placed(near, far, pool):
    """Each corner of a farther level's triangles: its place on the page, in the page's own 65,536ths."""
    P, Q, uv = near['pos'].astype(float), far['pos'].astype(float), near['uv'].astype(float) / 65535.0
    of, mine = shells(near['pos'], near['tris']), shells(far['pos'], far['tris'])
    out = far['uv'][far['tris']].astype(float) / 65535.0
    whole = {tuple(sorted(map(tuple, np.concatenate([near['pos'][t], near['uv'][t]], 1).tolist()))) for t in near['tris']}
    moved = np.array([tuple(sorted(map(tuple, np.concatenate([far['pos'][t], far['uv'][t]], 1).tolist()))) not in whole for t in far['tris']])  # (an eye or a tooth kept as it is at every level is right already)
    shell_of = np.zeros(len(P), int)
    shell_of[near['tris']] = of[:, None]
    nearest = shell_of[cKDTree(P[np.unique(near['tris'])]).query(Q)[1]] if len(np.unique(near['tris'])) == len(P) else None
    assert nearest is not None, 'a point of the first level is on no triangle'
    jobs, at = [], []
    for s in np.unique(mine[moved]):
        on = np.flatnonzero((mine == s) & moved)
        votes = np.bincount(nearest[np.unique(far['tris'][on])], minlength=of.max() + 1)
        among = [int(votes.argmax())] if votes.max() >= OWN * votes.sum() else np.flatnonzero(votes)
        t = near['tris'][np.isin(of, among)]
        for k in range(0, len(on), EACH):
            jobs.append((P, t, uv[t], Q, far['tris'][on[k:k + EACH]]))
            at.append(on[k:k + EACH])
    for on, got in zip(at, pool.map(_read, jobs)):
        out[on] = got
    return np.clip(np.round(out * 65535.0), 0, 65535).astype('<u2')


def split(far, corners):
    """The level with its corners' new places: (the point each of its vertices was, the level)."""
    keys = np.concatenate([far['tris'].reshape(-1, 1), corners.reshape(-1, 2).astype(int)], 1)
    same = np.unique(np.concatenate([far[k].astype(int) for k in WIDTH if k != 'uv'], 1), axis=0, return_inverse=True)[1].ravel()  # (points that differed only in their place on the page are one)
    first = np.full(same.max() + 1, len(same))
    np.minimum.at(first, same, np.arange(len(same)))
    keys[:, 0] = first[same[keys[:, 0]]]
    rows, tris = np.unique(keys, axis=0, return_inverse=True)
    assert len(rows) < 65536
    out = {k: far[k][rows[:, 0]] for k in WIDTH if k != 'uv'}
    return rows[:, 0], {**out, 'uv': rows[:, 1:].astype('<u2'), 'tris': tris.reshape(-1, 3)}


def morphed(blob, row, verts, source):
    """A morph's offsets of a level whose vertices are now those of `source`."""
    if not row['n']:
        return np.zeros(0, '<u2'), np.zeros((0, 3), '<i2')
    d = np.zeros((verts, 3), '<i2')
    moves = np.zeros(verts, bool)
    idx = np.frombuffer(blob, '<u2', row['n'], row['idx'])
    d[idx], moves[idx] = np.frombuffer(blob, '<i2', row['n'] * 3, row['d']).reshape(-1, 3), True
    now = np.flatnonzero(moves[source])
    return now.astype('<u2'), d[source][now]


def relaid(name, pool, force=False):
    """The model's file with its farther levels on their islands: (bytes before, bytes after, what each level took of the page, and takes)."""
    was = open(os.path.join(MODELS, f'{name}.s7m'), 'rb').read()
    meta, view = s7m.unpack(was)
    b = bytes(view)
    if not meta['lods'] or 'sheet' in meta:  # (one that wears its generator's pictures has every level cut to them: wear.py)
        return was, was, [], []
    levels = [raw(b, l) for l in meta['lods']]
    before = [taken(l) for l in levels]
    sources = [None] * len(levels)
    for i in range(1, len(levels)):
        if force or before[i] > MOST * before[0]:
            sources[i], levels[i] = split(levels[i], placed(levels[0], levels[i], pool))
    if not any(s is not None for s in sources):
        return was, was, before, before
    blob, lods = s7m.Blob(), []
    for l in levels:
        lods.append({'verts': len(l['pos']), 'tris': len(l['tris']), **{k: blob.add(l[k]) for k in WIDTH}, 'idx': blob.add(l['tris'].astype(s7m.named(len(l['pos']))))})
    now = {**meta, 'lods': lods}
    if 'morphs' in meta:
        now['morphs'] = []
        for m in meta['morphs']:
            rows = []
            for i, row in enumerate(m['lods']):
                verts = meta['lods'][i]['verts']
                idx, d = morphed(b, row, verts, np.arange(verts) if sources[i] is None else sources[i])
                rows.append({**row, 'n': len(idx), 'idx': blob.add(idx), 'd': blob.add(d)})
            now['morphs'].append({**m, 'lods': rows})
    rest = min(min(p['palette'], p['texels']) for p in meta['pages'])  # (the pages, then the clips, then a form's ribbons: as they lie, moved by one length)
    by = blob.add(np.frombuffer(b[rest:], np.uint8)) - rest

    def moved(row, keys):
        assert all(row[k] >= rest for k in keys), 'something the pages lie before lies before them'
        return {**row, **{k: row[k] + by for k in keys}}
    now['pages'] = [moved(p, ('palette', 'texels')) for p in meta['pages']]
    now['clips'] = [{**c, 'tracks': [moved(t, ('times', 'values')) for t in c['tracks']]} for c in meta['clips']]
    if 'form' in meta:
        now['form'] = {**meta['form'], 'ribbons': [moved(r, ('verts', 'skin')) for r in meta['form']['ribbons']]}
    now['selfHit'] = {**meta['selfHit'], 'digest': hashlib.sha256(blob.bytes()).hexdigest()[:16]}
    return was, s7m.pack(now, blob), before, [taken(l) for l in levels]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('creatures', nargs='*')
    ap.add_argument('--dry', action='store_true', help='say what would change, and write nothing')
    a = ap.parse_args()
    names = a.creatures or sorted(os.path.basename(p)[:-4] for p in glob.glob(os.path.join(MODELS, '*.s7m')))
    with ProcessPoolExecutor() as pool:
        for name in names:
            was, now, before, after = relaid(name, pool)
            if was == now:
                continue
            print(f'{name}: of the page {" ".join(f"{v:.2f}" for v in before)} -> {" ".join(f"{v:.2f}" for v in after)}; {len(was)} -> {len(now)} bytes', flush=True)
            if not a.dry:
                open(os.path.join(MODELS, f'{name}.s7m'), 'wb').write(now)
                if not rehashed(name, was, now):
                    raise SystemExit(unmeasured(name))


if __name__ == '__main__':
    main()
