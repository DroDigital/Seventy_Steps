"""
What a dressed body casts its shadow by (tools/creatures/wear.py). To lie on the generator's picture its skin is cut along the picture's islands: it has
twice the triangles and two and a half times the points it was shipped with, in the very same shape. A shadow has no picture, and a body is drawn into every
map a light makes of the place. So each level names, beside its skin, the triangles it had before it was cut (`cast`), each corner one of the skin's own
points, and points that lie in one place and move as one are one: a third fewer than its shadow was made of before it was dressed, and a quarter of what the
skin has. Every point of the uncut body is still a point of the cut one, in the same place, with the same bones. Read by src/render/models/modelFormat.ts,
drawn by modelBatch.ts.
"""

from __future__ import annotations

import numpy as np

import s7m


def _points(meta, blob, k):
    """What tells one point of a level from another for a shadow: where it lies, its bones and their weights, its part, and where each morph takes it. (n, bytes)."""
    l, b = meta['lods'][k], bytes(blob)
    n = l['verts']
    own = [np.frombuffer(b, np.uint8, n * wide, l[key]).reshape(n, wide) for key, wide in (('pos', 6), ('bi', 4), ('bw', 4), ('part', 1))]
    for m in meta.get('morphs', []):
        at, d = m['lods'][k], np.zeros((n, 3), '<i2')
        if at['n']:
            d[np.frombuffer(b, s7m.named(n), at['n'], at['idx']).astype(int)] = np.frombuffer(b, '<i2', at['n'] * 3, at['d']).reshape(-1, 3)
        own.append(d.view(np.uint8).reshape(n, 6))
    return own


def _names(*rows):
    """A number for every row of bytes, the same for the same bytes, for each of the arrays given."""
    at = np.cumsum([0] + [len(r) for r in rows])
    _, of = np.unique(np.concatenate(rows), axis=0, return_inverse=True)
    return [of.ravel()[i:j] for i, j in zip(at, at[1:])]


def outline(before, blob, after, made, k):
    """The triangles (T, 3) a level had `before` it was cut, by the points it has `after`."""
    l = before['lods'][k]
    tris = np.frombuffer(bytes(blob), s7m.named(l['verts']), l['tris'] * 3, l['idx']).astype(np.int64)
    was, now = _points(before, blob, k), _points(after, made, k)
    for alike in (len(was), 4, 1):  # (with its morphs; without them, should they be rounded otherwise; by its place alone)
        old, new = _names(np.concatenate(was[:alike], 1), np.concatenate(now[:alike], 1))
        first = np.full(max(old.max(), new.max()) + 1, -1)
        first[new[::-1]] = np.arange(len(new))[::-1]
        out = first[old[tris]]
        if (out >= 0).all():
            break
    assert (out >= 0).all(), f'level {k}: {int((out < 0).sum())} corners of the uncut body are not on the cut one'
    out = out.reshape(-1, 3)
    return out[(out[:, 0] != out[:, 1]) & (out[:, 1] != out[:, 2]) & (out[:, 2] != out[:, 0])]


def _moved(meta, by):
    """A model's meta with everything in its blob `by` bytes further on."""
    on = lambda row, keys: {**row, **{k: row[k] + by for k in keys if k in row}}  # noqa: E731
    out = {**meta, 'lods': [on(l, ('pos', 'nrm', 'uv', 'ao', 'bi', 'bw', 'part', 'idx', 'was')) for l in meta['lods']],
           'pages': [on(p, ('palette', 'texels')) for p in meta['pages']],
           'clips': [{**c, 'tracks': [on(t, ('times', 'values')) for t in c['tracks']]} for c in meta['clips']]}
    if 'morphs' in meta:
        out['morphs'] = [{**m, 'lods': [on(l, ('idx', 'd')) for l in m['lods']]} for m in meta['morphs']]
    if 'sheet' in meta:
        sheet = {**meta['sheet'], 'patches': [on(p, ('palette', 'texels')) for p in meta['sheet']['patches']]}
        out['sheet'] = {**sheet, **({'glows': [on(g, ('texels',)) for g in sheet['glows']]} if 'glows' in sheet else {})}
    if 'maps' in meta:
        out['maps'] = {k: on(m, ('at',)) for k, m in meta['maps'].items()}
    if 'form' in meta:
        out['form'] = {**meta['form'], 'ribbons': [on(r, ('verts', 'skin')) for r in meta['form']['ribbons']]}
    return out


def outlined(before, blob, after, made):
    """A dressed model (`after`, its blob `made`) with the outline of each of its levels before all else in it; `before`, `blob`: the model it was cut from."""
    made = made.bytes() if isinstance(made, s7m.Blob) else bytes(made)
    out, casts = s7m.Blob(), []
    for k, l in enumerate(after['lods']):
        tris = outline(before, blob, after, made, k)
        casts.append({'tris': int(len(tris)), 'idx': out.add(tris.astype(s7m.named(l['verts'])))})
    by = out.add(np.frombuffer(made, np.uint8))
    moved = _moved(after, by)
    moved['lods'] = [{**l, 'cast': c} for l, c in zip(moved['lods'], casts)]
    return moved, out
