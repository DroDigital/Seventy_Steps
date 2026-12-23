"""
A solved clip looked at without the game, on the skin of the model already shipped (reclip.py --sheet): so many of its frames side by
side, a row for each view, with nothing drawn that is under the ground. For keying only: a clip is judged in the running game
(tools/creature_shots.mjs), never here.
"""

from __future__ import annotations

import numpy as np
from PIL import Image, ImageDraw

import preview
import selfhit


def save(mod, sk, lod, c, frames, views, out, size=300, view=None):
    """Pictures of a solved clip's frames on the shipped skin, a row for each view."""
    body = type('Skin', (), {'rest': np.asarray(lod['pos'], float), 'bi': np.asarray(lod['bi']).astype(int), 'bw': np.asarray(lod['bw'], float), 'head': np.asarray(sk.head, float), 'morphs': lod.get('morphs', [])})()
    span, centre = view or getattr(mod, 'VIEW', (2.6, (0.0, 0.85, 0.15)))
    tris = np.asarray(lod['tris'], int)
    picture = Image.new('RGB', (size * len(frames), size * len(views)))
    pen = ImageDraw.Draw(picture)
    for i, f in enumerate(frames):
        p = selfhit.skin(body, *selfhit.dual_quats(sk, c['rot'][f], c['pos'][f]), c['morph'][f] if 'morph' in c else None, c['scale'][f] if 'scale' in c else None)
        n = np.zeros_like(p)
        face = np.cross(p[tris[:, 1]] - p[tris[:, 0]], p[tris[:, 2]] - p[tris[:, 0]])
        for k in range(3):
            np.add.at(n, tris[:, k], face)
        shade = preview.lambert(n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9), floor=0.25)
        up = p[:, 1] >= 0.0  # (what is under the ground is not seen)
        seen = tris[up[tris].any(1)]
        for j, v in enumerate(views):
            picture.paste(preview.raster(p, seen, v, size, span, centre, shade)[0], (i * size, j * size))
        pen.text((i * size + 6, 4), str(f), fill=(255, 220, 120))
    if len(frames) > 8 and len(views) == 1:  # (two rows, to be read)
        half = (len(frames) + 1) // 2 * size
        two = Image.new('RGB', (half, size * 2))
        two.paste(picture.crop((0, 0, half, size)), (0, 0))
        two.paste(picture.crop((half, 0, picture.width, size)), (0, size))
        picture = two
    picture.save(out)
