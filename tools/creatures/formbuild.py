"""
build.py for the bodiless (`PLAN = 'form'`, docs/CREATURE_MODELS.md "The formats"): a skeleton, its clips and markers as any model's,
and in place of a mesh its layers: ribbons (formkit.py, rows of two skinned points the game lays out as strips), and the light, matter
and distortion the creature's `FORM` names. No level of detail (the game's strips are already few), one page painted by the creature's
`<id>_paint.py` over each ribbon's rectangle. The self-hit gate is run as for any model and finds no skin; what a form is held to is
formhit.py (no ribbon through another, every frame of every clip, swung), recorded beside it as `formHit`.
"""

from __future__ import annotations

import importlib
import json
import os

import numpy as np

import formhit
import formkit
import hitsay
import keykit
import paint
import s7m
import selfhit

NO_SKIN = {'pos': np.zeros((0, 3)), 'bi': np.zeros((0, 4), np.uint8), 'bw': np.zeros((0, 4)), 'tris': np.zeros((0, 3), int), 'part': np.zeros(0, np.uint8)}


def build(mod, a, work, out_dir, borrows, log):
    sk = mod.skeleton()
    ribs = mod.ribbons(sk)
    scale, _ = formkit.layout(ribs, mod.PAGE)
    pts = np.concatenate([formkit.extrude(r)[0] for r in ribs])
    box = [round(float(v), 5) for v in (*(pts.min(0) - 0.002), *(pts.max(0) + 0.002))]
    caps = mod.capsules(sk)
    meta = {
        'id': mod.ID, 'plan': mod.PLAN, 'height': mod.HEIGHT, 'radius': mod.RADIUS, 'box': box,
        'bones': [{'name': n, 'parent': sk.parent[i], 'at': [round(float(v), 5) for v in sk.head[i]]} for i, n in enumerate(sk.names)],
        'anchors': [{'name': n, 'bone': sk.index(b), 'at': list(at)} for n, (b, at) in mod.ANCHORS.items()],
        'chains': [{**c, 'bones': [sk.index(b) for b in c['bones']]} for c in getattr(mod, 'CHAINS', [])],
        'sever': dict(getattr(mod, 'SEVER', {})),
        'parts': [{'name': n, 'bones': [sk.index(b) for b in bones],
                   'capsules': [[sk.index(b), *[round(float(v), 4) for v in (*caps[b][0], *caps[b][1], caps[b][2])]] for b in bones if b in caps]}
                  for n, bones in mod.PARTS.items()],
        'lods': [],
    }
    blob = s7m.Blob()
    if a.grey:
        palette, texels = np.array([[150, 150, 146, 0]], np.uint8), np.zeros((16, 16), np.uint8)
        for r in ribs:
            r.uv = (0.0, 0.0, 1.0, 1.0)
        meta['pages'] = [s7m.page_block(blob, 'grey', palette, texels)]
    else:
        painter = importlib.import_module(f'{mod.ID}_paint')
        rgb, glow, mask = painter.paint(ribs, mod.PAGE)
        rgb, glow = paint.pad_islands(rgb, glow, mask)
        palette, texels = paint.to_palette(rgb, glow)
        meta['pages'] = [s7m.page_block(blob, 'base', palette, texels)]
        from PIL import Image
        Image.fromarray(np.clip(rgb * 255, 0, 255).astype(np.uint8)).save(os.path.join(work, 'page_base.png'))
    meta['skins'] = {'base': [0]}
    meta['form'] = formkit.form_block(blob, sk, ribs, list(mod.PARTS), dict(getattr(mod, 'FORM', {})))
    log(f'  ribbons: {len(ribs)}, {sum(len(r.rows) for r in ribs)} rows, {sum(2 * (len(r.rows) - 1) for r in ribs)} triangles; {scale:.0f} texels to the metre')

    clips = keykit.bake(mod, sk, work, redo='clips' in a.redo_set)
    meta['clips'] = [keykit.clip_block(blob, sk, c) for c in clips]
    meta['borrows'] = borrows(mod, [c['name'] for c in clips])
    crossed = formhit.measure_kept(work, mod, sk, ribs, clips)
    meta['formHit'] = formhit.record(crossed)
    hit = selfhit.measure_kept(work, sk, NO_SKIN, list(mod.PARTS), [(c['name'], c['rot'], c['pos']) for c in clips])
    meta['selfHit'] = hitsay.record(hit, blob.bytes())  # the gate's own record: a form has no skin for it to find a point inside

    data = s7m.pack(meta, blob)
    os.makedirs(out_dir, exist_ok=True)
    path = os.path.join(out_dir, f'{mod.ID}.s7m')
    open(path, 'wb').write(data)
    log(f'{path}: {len(data)} bytes ({len(ribs)} ribbons, {len(sk.names)} bones, {len(clips)} clips)')
    if a.module:
        open(os.path.join(work, 'model.ts'), 'w').write(s7m.as_module(data, 'MODEL'))
    json.dump({k: v for k, v in meta.items() if k not in ('pages', 'clips')}, open(os.path.join(work, 'meta.json'), 'w'), indent=1)
    if meta['formHit']['faults']:
        for name, pairs in crossed.items():
            if pairs:
                print('\n'.join('  FAIL ' + line for line in formhit.say(name, pairs)), flush=True)
        raise SystemExit(f'{mod.ID}: ribbons pass through each other (above): the file is written to be looked at, and tests/modelSelfHit.test.ts refuses it')
