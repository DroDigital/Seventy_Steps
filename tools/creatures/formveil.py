"""
build.py for a body with veils over it (docs/CREATURE_MODELS.md "The formats": a `soft` or `rig` model whose module has `ribbons`):
the mesh is built as any model's, and beside it the ribbons of a form (formkit.py), on a page of their own painted by the creature's
`<id>_paint.py` `veils(ribs, page)`, written in the meta's `form` as formbuild.py writes a form's, with the index of that page
(`page`). The game draws them over the body from the same row of bones (render/models/modelBatch.ts) and gives them a form's
light and matter (render/models/formViews.ts). What a blade passes through is the veils' capsules beside the clay's; what they are
held to is formhit.py's (no ribbon through another, every frame of every clip, swung), recorded beside the self-hit gate as `formHit`.
The Shunned House entity is the first: its vapour over the elbow of jelly (creatures/shunned_house_entity.py).
"""

from __future__ import annotations

import importlib
import os

import numpy as np

import formhit
import formkit
import paint
import s7m


def has(mod) -> bool:
    return mod.PLAN != 'form' and hasattr(mod, 'ribbons')


def capsules(mod, sk, caps):
    """The veils' capsules beside the clay's (build.py's flat form: two ends and a radius), the clay's kept where a bone has both."""
    for bone, (a, b, r) in mod.veil_capsules(sk).items():
        caps.setdefault(bone, [round(float(v), 4) for v in (*a, *b, r)])
    return caps


def block(mod, sk, blob, meta, grey, work, log):
    """The veils' page appended to the meta's pages, and the meta's `form`: the ribbons, their layers, and which page is theirs."""
    ribs = mod.ribbons(sk)
    page = getattr(mod, 'VEIL_PAGE', 256)
    scale, _ = formkit.layout(ribs, page)
    if grey:
        palette, texels = np.array([[150, 150, 146, 0]], np.uint8), np.zeros((16, 16), np.uint8)
        for r in ribs:
            r.uv = (0.0, 0.0, 1.0, 1.0)
        meta['pages'].append(s7m.page_block(blob, 'veils', palette, texels))
    else:
        painter = importlib.import_module(f'{mod.ID}_paint')
        rgb, glow, mask = painter.veils(ribs, page)
        rgb, glow = paint.pad_islands(rgb, glow, mask)
        palette, texels = paint.to_palette(rgb, glow)
        meta['pages'].append(s7m.page_block(blob, 'veils', palette, texels))
        from PIL import Image
        Image.fromarray(np.clip(rgb * 255, 0, 255).astype(np.uint8)).save(os.path.join(work, 'page_veils.png'))
    meta['form'] = {**formkit.form_block(blob, sk, ribs, list(mod.PARTS), dict(getattr(mod, 'FORM', {}))), 'page': len(meta['pages']) - 1}
    log(f'  veils: {len(ribs)} ribbons, {sum(len(r.rows) for r in ribs)} rows, {sum(2 * (len(r.rows) - 1) for r in ribs)} triangles; {scale:.0f} texels to the metre')
    pts = np.concatenate([formkit.extrude(r)[0] for r in ribs])
    return ribs, pts


def hit(mod, sk, ribs, clips, meta, work):
    """formhit.py over the veils, recorded in the meta; what crossed, to be said once the file is written."""
    crossed = formhit.measure_kept(work, mod, sk, ribs, clips)
    meta['formHit'] = formhit.record(crossed)
    return crossed


def refuse(mod, crossed):
    if not any(crossed.values()):
        return
    for name, pairs in crossed.items():
        if pairs:
            print('\n'.join('  FAIL ' + line for line in formhit.say(name, pairs)), flush=True)
    raise SystemExit(f'{mod.ID}: its veils pass through each other (above): the file is written to be looked at, and tests/creatureModels.test.ts refuses it')
