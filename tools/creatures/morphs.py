"""
A soft body's morphs (docs/CREATURE_MODELS.md, "The formats": `morphs`): offsets of its skin from the rest pose, weighted by a clip's
`morph_<name>` channels (keykit.py: tracks of kind `morph`, their `bone` the morph's index) and added before the skinning in the game
(shaders/skin.ts). A creature's module gives `MORPHS`, a name to a function of the rest pose's points, their normals, the names of
the four bones on each and their weights (N, 4) (and the level's triangles, if it sets `MORPH_FACES`), in its order (sixteen at most: the shader takes sixteen at once, four until 2026-12-12). The offsets are made again for each level of detail
from the same function, so a seam's two vertices (one point, one normal) move as one.

A morph its module names in `SHADES` ({morph: share}) also darkens the skin it moves, by how far it moves it: `share` at its largest
offset (its `reach`, metres, of the first level), so a skin goes dark as it slackens (shaders/skin.ts SKIN_SHADE). Only the first four
morphs can.

A morph its module names in `BENDS` turns the skin it moves as well, so the light shows the shape it presses (a face under a cloth); the
others only move it, which is all a quiver or a swelling needs. One a body, of the first four: the game makes the turned normals from
the mesh itself (modelMorphs.ts morphBend, shaders/skin.ts SKIN_BEND).

In the file each morph is, for each level, the vertices it moves and their offsets as 16-bit numbers of a scale: sparse, a vertex the
morph leaves where it is not stored. The game's reader is src/render/models/modelMorphs.ts; keep the two in step.
"""

from __future__ import annotations

import numpy as np

import motion

MOST = 16  # morphs at once in the shader (four texels of weights a row; four, one texel, until 2026-12-12: the first four ride the vertex, the rest a texture)
LEAST = 1e-4  # metres: an offset under this is no offset


def dense(mod, sk, lod):
    """Each morph's offset of every vertex of a level, (N, 3), in `MORPHS`' order."""
    table = getattr(mod, 'MORPHS', {})
    assert len(table) <= MOST, f'at most {MOST} morphs'
    if not table:
        return []
    bones, w = np.array(sk.names)[np.asarray(lod['bi'], int)], np.asarray(lod['bw'], float)
    p, n = np.asarray(lod['pos'], float), np.asarray(lod['nrm'], float)
    more = (np.asarray(lod['tris'], int),) if getattr(mod, 'MORPH_FACES', False) else ()  # (its triangles too, when it asks: a body of pieces)
    return [np.asarray(fn(p, n, bones, w, *more), float).reshape(len(p), 3) for fn in table.values()]


def hides(mod):
    """The indices of the morphs that put points away (a creature's `HIDES`, {morph: (the parts it hides, the part they are drawn into)}):
    the self-hit pass leaves those points out where the morph weighs half or more (selfhit.py), and the hurt bake draws those parts'
    capsules into the part named (the meta's `hides`, tools/creatures/hurt_bake.mjs)."""
    names = list(getattr(mod, 'MORPHS', {}))
    return [names.index(m) for m in getattr(mod, 'HIDES', {})]


def block(blob, mod, sk, lods):
    """The meta's `morphs`: [{name, lods: [{n, idx, d, scale}], shade?, reach?}], the arrays into the blob."""
    import s7m
    out = []
    per_lod = [dense(mod, sk, l) for l in lods]
    for i, name in enumerate(getattr(mod, 'MORPHS', {})):
        levels = []
        for offsets in per_lod:
            d = offsets[i]
            idx = np.nonzero(np.abs(d).max(1) > LEAST)[0]
            scale = float(max(np.abs(d[idx]).max() if len(idx) else 0.0, 1e-6))
            levels.append({'n': int(len(idx)), 'scale': scale, 'idx': blob.add(idx.astype('<u2')),
                           'd': blob.add(np.round(d[idx] / scale * 32767.0).astype('<i2'))})
        out.append({'name': name, 'lods': levels})
        shade = float(getattr(mod, 'SHADES', {}).get(name, 0.0))
        if shade > 0.0:
            assert i < 4, f'{name}: only the first four morphs can darken the skin'
            out[-1]['shade'] = shade
            out[-1]['reach'] = float(np.linalg.norm(per_lod[0][i], axis=1).max())
        if name in getattr(mod, 'BENDS', ()):
            assert i < 4 and len(mod.BENDS) == 1, f'{name}: one morph a body turns the skin, of its first four'
            out[-1]['bends'] = True
    return out


def weights(mod, clip, frames):
    """A clip's morph weights on each frame, (F, M): its `morph_<name>` channels (0 where it keys none)."""
    names = list(getattr(mod, 'MORPHS', {}))
    w = np.zeros((frames, len(names)))
    for f in range(frames):
        ch = motion.channels(mod, clip, f)
        for i, name in enumerate(names):
            w[f, i] = float(np.asarray(ch.get('morph_' + name, 0.0)).ravel()[0])
    return w
