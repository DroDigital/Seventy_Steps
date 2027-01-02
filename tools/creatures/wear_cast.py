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


NEAR = 0.03  # how much of its weight a corner's point may have on other bones than the corner had (a cut's points are written anew, each weight to a 255th)...
OFF = 0.001  # ...and how far off a morph may take it, of the body's height


def _points(meta, blob, k):
    """A level's points as a shadow knows them: where each lies (n, 3, as it is written), how much of it goes with each bone (n, bones), its part, and where each
    morph takes it, in shares of the body's height (n, morphs, 3)."""
    l, b = meta['lods'][k], bytes(blob)
    n = l['verts']
    pos = np.frombuffer(b, '<i2', n * 3, l['pos']).reshape(n, 3)
    bi, bw = (np.frombuffer(b, np.uint8, n * 4, l[key]).reshape(n, 4) for key in ('bi', 'bw'))
    goes = np.zeros((n, len(meta['bones'])), np.float32)
    np.add.at(goes, (np.arange(n)[:, None], np.where(bw > 0, bi, 0)), bw / np.float32(255.0))
    morphs = np.zeros((n, len(meta.get('morphs', [])), 3), np.float32)
    for m, morph in enumerate(meta.get('morphs', [])):
        at = morph['lods'][k]
        if at['n']:
            idx = np.frombuffer(b, s7m.named(n), at['n'], at['idx']).astype(int)
            morphs[idx, m] = np.frombuffer(b, '<i2', at['n'] * 3, at['d']).reshape(-1, 3) * (at['scale'] / 32767.0 / meta['height'])
    return pos, goes, np.frombuffer(b, np.uint8, n, l['part']), morphs


def _places(was, now):
    """A number for every place, the same for the same, for the points before and after."""
    _, of = np.unique(np.concatenate([was, now]), axis=0, return_inverse=True)
    return of.ravel()[:len(was)], of.ravel()[len(was):]


def outline(before, blob, after, made, k):
    """The triangles (T, 3) a level had `before` it was cut, by the points it has `after`: for each corner, of those that lie where it lay, the one that moves as
    it moved. (Two sheets can lie in one place and part as the body breathes: a shadow that took either would be torn between them.)"""
    l = before['lods'][k]
    tris = np.frombuffer(bytes(blob), s7m.named(l['verts']), l['tris'] * 3, l['idx']).astype(np.int64)
    was, now = _points(before, blob, k), _points(after, made, k)
    old, new = _places(was[0], now[0])
    order = np.argsort(new, kind='stable')
    start, end = (np.searchsorted(new[order], old, side) for side in ('left', 'right'))
    used = np.unique(tris)
    assert (end > start)[used].all(), f'level {k}: {int((end <= start)[used].sum())} points of the uncut body are not on the cut one'
    many = (end - start)[used]
    of = np.repeat(used, many)  # each of them beside each that lies in its place
    at = order[np.repeat(start[used] - np.cumsum(many) + many, many) + np.arange(many.sum())]
    weigh = np.abs(was[1][of] - now[1][at]).sum(1) / 2
    drift = np.linalg.norm(was[3][of] - now[3][at], axis=2).max(1, initial=0.0)
    wrong = np.round(weigh / NEAR + drift / OFF, 1) + 0.5 * (was[2][of] != now[2][at])
    best = np.lexsort((at, wrong, of))  # (the first of each: the least wrong, and of those alike the first there is, so that as many as can be are one)
    first = best[np.r_[True, np.diff(of[best]) > 0]]
    worst = first[np.argmax(weigh[first] / NEAR + drift[first] / OFF)]
    assert weigh[worst] <= NEAR and drift[worst] <= OFF, f'level {k}: a point of the uncut body has none on the cut one that moves as it did ({weigh[worst]:.3f} of its weight, {drift[worst]:.4f} of the height)'
    to = np.full(l['verts'], -1)
    to[of[first]] = at[first]
    out = to[tris].reshape(-1, 3)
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
