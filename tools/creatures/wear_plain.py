"""
A creature that was never a generator's (tools/creatures/wear.py): its body was built in code, a brood of rattlers, a slime, a swarm of rats, and there is
no picture of it. It keeps its mesh and its unwrap; its own painter (creatures/<id>_paint.py) paints its page again as fine as the originals the others
wear, in full colour, and that is its picture (public/creatures/textures/<id>_painted.jpg): no palette, and no grain that shows beside theirs.
"""

from __future__ import annotations

import importlib
import os

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt

import paint
import wear_sheet
from paint_surface import Surface
from wear_file import morphs_of
from wear_sheet import WIDEST, Sheet

BUILT = ('being_from_beyond', 'brown_jenkin', 'child_of_yig', 'formless_spawn', 'haunter_of_the_dark', 'rat_swarm', 'shunned_house_entity', 'the_unnamable')
GRAIN = 1800  # texels to a creature's height, as an original has them on one body
SEEN, DENSEST = 300, 1100  # but so many to the metre at the least and at the most (wear.py)


def side_of(page, old, height):
    """The side of the picture for a body whose `page` had `old` texels to the metre: doubled till it is as fine as an original would be."""
    enough, side = min(max(GRAIN / height, SEEN), DENSEST), page
    while side < WIDEST and old * side / page < 0.8 * enough and (side < WIDEST // 2 or old * side / page < SEEN / 2):
        side *= 2
    return side


def drawn(mod, sk, lod, side, skin):
    """The painter's page of a skin at `side` texels: its colours and how far each texel is lit, bytes, what is on an island carried out to where the next begins."""
    surf = Surface(lod, side)
    painter = mod if hasattr(mod, 'paint') else importlib.import_module(f'{mod.ID}_paint')
    rgb, glow = painter.paint(surf, paint.Kit(mod.ID, surf), skin, mod, sk)
    near = tuple(distance_transform_edt(~surf.mask, return_distances=False, return_indices=True))
    return (np.clip(np.round(np.asarray(v)[near] * 255), 0, 255).astype(np.uint8) for v in (rgb, glow))


def plain(name, meta, blob, mod, sk, skins, lods, old):
    """(Its sheet, its levels as they were, what it has to the metre). `old`: the texels its page had to the metre."""
    page = meta['pages'][0]['size']
    side = side_of(page, old, meta['height'])
    pieces, lights = [], {}
    for skin in skins:
        rgb, lights[skin] = drawn(mod, sk, lods[0], side, skin)
        texture = f'{name}_painted' + ('' if skin == skins[0] else f'_{skin}')
        Image.fromarray(rgb).save(os.path.join(wear_sheet.TEXTURES, f'{texture}.jpg'), quality=95, subsampling=0, optimize=True)
        pieces.append({'texture': texture, 'at': [0, 0], 'size': [side, side], **({} if skin == skins[0] else {'skins': [skin]})})
    sheet = Sheet((side, side), pieces)
    for skin, lit in lights.items():
        if lit.any():
            sheet.glow(lit, {} if len(skins) == 1 else {'skins': [skin]})
    return sheet, [(lod, morphs_of(meta, blob, k)) for k, lod in enumerate(lods)], old * side / page
