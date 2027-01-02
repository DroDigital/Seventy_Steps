"""
A shipped model's page painted again, and nothing else of it touched (2026-12-24, when every model was given its original texture back):

    python3 -I tools/creatures/repaint.py <id> [<id> ...] [--out <dir>] [--page out.png] [--dry]

Its mesh, its unwrap, its bones, its weights, its clips and its self-hit record stay the shipped file's own bytes: the first level is read back, the
creature's `<id>_paint.py` paints its texels (paint.Surface) as in a build, and the new pages take the old ones' place, at the size and in the order they
were, with up to COLOURS colours for the hundred and twenty a build kept (what the generator painted has more in it than a palette of code). The record's
digest is taken anew, and so is the hash its hurt shape is held to (src/data/hurt/shapes/<id>.ts), if that was the shipped model's: a blow meets the same
body. `--out`: written there and not over the shipped model, whose hurt shape is then left as it is. Needs the pieces the creature is made of
(tools/creatures/build/<piece>/body.npz), as a build does.
"""

from __future__ import annotations

import argparse
import hashlib
import importlib
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, 'creatures')]

import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402

import paint  # noqa: E402
import s7m  # noqa: E402
from paint_surface import Surface  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(HERE))
MODELS = os.path.join(ROOT, 'public', 'creatures', 'models')
SHAPES = os.path.join(ROOT, 'src', 'data', 'hurt', 'shapes')
COLOURS = 232  # of a page's palette, its lights' and its set-apart parts' included: 256 is the most a texel's byte can name


def level(meta, blob, shift):
    """The first level of detail as a painter needs it: as built, off its capsule's `SHIFT`, its normals, its page's places and its shade with it."""
    b, at = bytes(blob), meta['lods'][0]
    n = at['verts']
    lod = s7m.lod(meta, blob, 0)
    lod['pos'] = lod['pos'] - shift
    nrm = np.frombuffer(b, np.int8, n * 4, at['nrm']).reshape(n, 4)[:, :3].astype(float)
    lod['nrm'] = nrm / np.maximum(np.linalg.norm(nrm, axis=1, keepdims=True), 1e-9)
    lod['uv'] = np.frombuffer(b, '<u2', n * 2, at['uv']).reshape(n, 2).astype(float) / 65535.0
    lod['ao'] = np.frombuffer(b, np.uint8, n, at['ao']).astype(float) / 255.0
    return lod


def painted(mod, sk, meta, lod):
    """The creature's pages as its painter now has them: {name: (palette, texels)}. A page that is not a skin of the body's (a veil's) is not among them."""
    painter = importlib.import_module(f'{mod.ID}_paint')
    out, surf = {}, None
    skins = getattr(mod, 'SKINS', ['base'])
    for page in meta['pages']:
        if page['name'] not in skins:
            continue
        if surf is None:
            surf = Surface(lod, page['size'])
            kit = paint.Kit(mod.ID, surf)
            apart = paint.set_apart(surf, mod, sk)
        rgb, glow = painter.paint(surf, kit, page['name'], mod, sk)
        rgb, glow = paint.pad_islands(rgb, glow, surf.mask)
        out[page['name']] = (*paint.to_palette(rgb, glow, colours=COLOURS, apart=apart, faint=getattr(mod, 'FAINT', None)), rgb)
    return out


def relaid(meta, blob, pages):
    """The model's bytes with `pages` in the place of its own of those names, and the meta that points into them: the pages lie together between the
    meshes and the clips, so what lies before them stays where it is and what lies after them moves by one length."""
    b = bytes(blob)
    first = min(p['palette'] for p in meta['pages'])
    last = max(p['texels'] + p['size'] ** 2 for p in meta['pages'])
    last += -last % 4
    blob = s7m.Blob()
    blob.add(np.frombuffer(b[:first], np.uint8))
    rows = []
    for p in meta['pages']:
        if p['name'] in pages:
            rows.append(s7m.page_block(blob, p['name'], *pages[p['name']][:2]))
        else:
            pal = np.frombuffer(b, np.uint8, p['colours'] * 4, p['palette']).reshape(-1, 4)
            rows.append(s7m.page_block(blob, p['name'], pal, np.frombuffer(b, np.uint8, p['size'] ** 2, p['texels']).reshape(p['size'], -1)))
    by = blob.add(np.frombuffer(b[last:], np.uint8)) - last

    def moved(row, keys):
        assert all(row[k] >= last for k in keys), 'something the pages lie before lies before them'
        return {**row, **{k: row[k] + by for k in keys}}
    for l in meta['lods'] + [r for m in meta.get('morphs', []) for r in m['lods'] if r['n']]:
        assert all(v < first for k, v in l.items() if k in ('pos', 'nrm', 'uv', 'ao', 'bi', 'bw', 'part', 'idx', 'd')), 'a mesh lies after the pages'
    meta = {**meta, 'pages': rows, 'clips': [{**c, 'tracks': [moved(t, ('times', 'values')) for t in c['tracks']]} for c in meta['clips']]}
    if 'form' in meta:
        meta['form'] = {**meta['form'], 'ribbons': [moved(r, ('verts', 'skin')) for r in meta['form']['ribbons']]}
    return meta, blob


def rehashed(name, was, now):
    """The hurt shape of `name` held to the model's new bytes, if it was held to the ones before them (returns whether it was): a page is no part of what a
    blow meets. A new creature has none yet."""
    path = os.path.join(SHAPES, f'{name}.ts')
    if not os.path.exists(path):
        return False
    text = open(path, encoding='utf-8').read()
    old, new = (hashlib.sha256(d).hexdigest()[:16] for d in (was, now))
    if old not in text:
        return False
    open(path, 'w', encoding='utf-8').write(text.replace(old, new))
    return True


def unmeasured(name):
    return f'{name}: its hurt shape was not baked from the model that was here: bake it (hurt_bake.mjs {name})'


def repaint(name, out=None, dry=False, page=None):
    mod = importlib.import_module(name)
    path = os.path.join(MODELS, f'{name}.s7m')
    was = open(path, 'rb').read()
    meta, blob = s7m.unpack(was)
    if 'sheet' in meta:
        raise SystemExit(f'{name}: it wears its generator\'s pictures: dress it again instead (wear.py, from the model build.py wrote)')
    sk = mod.skeleton()
    if [b['name'] for b in meta['bones']] != list(sk.names):
        raise SystemExit(f'{name}: the module\'s bones are not the shipped model\'s')
    lod = level(meta, blob, np.asarray(getattr(mod, 'SHIFT', (0.0, 0.0, 0.0)), float))
    pages = painted(mod, sk, meta, lod)
    if page:
        Image.fromarray(np.clip(np.concatenate([p[2] for p in pages.values()], 1) * 255, 0, 255).astype(np.uint8)).save(page)
    meta, blob = relaid(meta, blob, pages)
    own = getattr(mod, 'OWN_MATTER', False)
    if own is True:
        first = pages[meta['pages'][0]['name']]
        meta['matter'] = paint.matter(lod, first[0], first[1])
    meta['selfHit'] = {**meta['selfHit'], 'digest': hashlib.sha256(blob.bytes()).hexdigest()[:16]}
    now = s7m.pack(meta, blob)
    if dry:
        return
    os.makedirs(out or MODELS, exist_ok=True)
    open(os.path.join(out or MODELS, f'{name}.s7m'), 'wb').write(now)
    if not out:
        if not rehashed(name, was, now):
            raise SystemExit(unmeasured(name))
    print(f'{name}: {", ".join(f"{k} {len(p[0])} colours" for k, p in pages.items())}; {len(was)} -> {len(now)} bytes; matter {meta.get("matter")}', flush=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('creatures', nargs='+')
    ap.add_argument('--out')
    ap.add_argument('--page')
    ap.add_argument('--dry', action='store_true')
    a = ap.parse_args()
    for name in a.creatures:
        repaint(name, a.out, a.dry, a.page)


if __name__ == '__main__':
    main()
