"""
A worn model's bytes (tools/creatures/wear.py): the shipped file's own, its meshes, morphs and pages written anew and its sheet beside them, and all that
lies after its pages (its clips, its veils) as it was, moved by one length. The game's reader is src/render/models/modelFormat.ts; keep the two in step.
"""

from __future__ import annotations

import numpy as np

import paint
import s7m


def morphs_of(meta, blob, k):
    """Each morph's offset of every vertex of a level, dense."""
    b, out, n = bytes(blob), [], meta['lods'][k]['verts']
    for m in meta.get('morphs', []):
        l, d = m['lods'][k], np.zeros((n, 3))
        if l['n']:
            idx = np.frombuffer(b, s7m.named(n), l['n'], l['idx']).astype(int)
            d[idx] = np.frombuffer(b, '<i2', l['n'] * 3, l['d']).reshape(-1, 3) * (l['scale'] / 32767.0)
        out.append(d)
    return out


def _patch(blob, patch):
    """A patch as the file keeps it: a palette of what is on it, cut to two hundred and fifty-six where there is more, and a byte to a texel."""
    ink = patch['rgba']
    h, w = ink.shape[:2]
    colours, texels = np.unique(ink.reshape(-1, 4), axis=0, return_inverse=True)
    if len(colours) > 256:
        colours, texels = paint.to_palette(ink[..., :3] / 255.0, ink[..., 3] / 255.0, colours=240)
    colours, texels = s7m.unspelt(colours, np.asarray(texels).reshape(h, w))
    return {'at': [int(v) for v in patch['at']], 'size': [int(w), int(h)], **({'skins': patch['skins']} if 'skins' in patch else {}),
            'colours': int(len(colours)), 'palette': blob.add(np.asarray(colours, np.uint8)), 'texels': blob.add(np.asarray(texels, np.uint8))}


def written(meta, blob, made, shift, sheet, pages, besides):
    """The model anew: `made` its levels (arrays, their morphs' offsets), `shift` given back to them; `pages` {name: (palette, texels)} in the place of its
    own of those names; `besides` {name: which of its own pages it keeps under that name, in no skin}."""
    b = bytes(blob)
    had = {p['name']: (np.frombuffer(b, np.uint8, p['colours'] * 4, p['palette']).reshape(-1, 4),
                       np.frombuffer(b, np.uint8, p['size'] ** 2, p['texels']).reshape(p['size'], -1)) for p in meta['pages']}
    last = max(p['texels'] + p['size'] ** 2 for p in meta['pages'])
    last += -last % 4
    out = s7m.Blob()
    lods = [s7m.mesh_block(out, {**arrays, 'pos': arrays['pos'] + shift}, meta['box']) for arrays, _ in made]
    morphs = []
    for i, m in enumerate(meta.get('morphs', [])):
        levels = []
        for k, (_, offsets) in enumerate(made):
            d, scale = offsets[i], m['lods'][k]['scale']
            idx = np.nonzero(np.abs(d).max(1) > 1e-4)[0]
            levels.append({'n': int(len(idx)), 'scale': scale, 'idx': out.add(idx.astype(s7m.named(len(d)))),
                           'd': out.add(np.clip(np.round(d[idx] / scale * 32767.0), -32767, 32767).astype('<i2'))})
        morphs.append({**m, 'lods': levels})
    rows = [s7m.page_block(out, name, *(pages.get(name) or had[name])) for name in had] + [s7m.page_block(out, name, *had[of]) for name, of in besides.items()]
    patches = [_patch(out, p) for p in sheet.patches]
    glows = [{**{k: g[k] for k in ('at', 'size', 'skins') if k in g}, 'cells': [g['lit'].shape[1], g['lit'].shape[0]], 'texels': out.add(g['lit'])} for g in sheet.glows]
    by = out.add(np.frombuffer(b[last:], np.uint8)) - last

    def moved(row, keys):
        assert all(row[k] >= last for k in keys), 'something the pages lie before lies before them'
        return {**row, **{k: row[k] + by for k in keys}}
    new = {**meta, 'lods': lods, 'pages': rows, 'sheet': {'size': [int(v) for v in sheet.size], 'pieces': sheet.pieces, 'patches': patches, **({'glows': glows} if glows else {})},
           'clips': [{**c, 'tracks': [moved(t, ('times', 'values')) for t in c['tracks']]} for c in meta['clips']]}
    if morphs:
        new['morphs'] = morphs
    if 'maps' in meta:  # (the investigator's pages of his forms and his sheen: tools/player/body/packed.py)
        new['maps'] = {k: moved(m, ('at',)) for k, m in meta['maps'].items()}
    if 'form' in meta:
        new['form'] = {**meta['form'], 'ribbons': [moved(r, ('verts', 'skin')) for r in meta['form']['ribbons']]}
    return new, out
