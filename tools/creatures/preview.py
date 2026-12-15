"""
A quick look at a creature's mesh without the game (docs/CREATURE_MODELS.md): a small depth-buffered rasteriser in numpy, lit from
above and ahead, for the views a sheet needs. It is for building only: a look is judged in the running game
(tools/creature_shots.mjs), never here.
"""

from __future__ import annotations

import numpy as np
from PIL import Image

VIEWS = {  # the direction the eye looks along, and the picture's right, in the model's axes (+z ahead, its left is +x)
    'front': ((0, 0, -1), (1, 0, 0)),
    'back': ((0, 0, 1), (-1, 0, 0)),
    'left': ((-1, 0, 0), (0, 0, -1)),  # its left side, seen from its left
    'right': ((1, 0, 0), (0, 0, 1)),
    'q34': ((-0.64, -0.2, -0.74), (0.76, 0, -0.65)),
    'top': ((0, -1, 0), (-1, 0, 0)),
}


def frame(view):
    look, right = (np.asarray(v, float) for v in VIEWS[view])
    look /= np.linalg.norm(look)
    right = right - look * (right @ look)
    right /= np.linalg.norm(right)
    up = np.cross(right, look)
    return look, right, up


def raster(points, tris, view='front', size=256, span=2.2, centre=(0.0, 0.95, 0.0), shade=None, texture=None, uv=None, background=(40, 44, 48)):
    """An orthographic picture `span` metres across. `shade`: a colour for each vertex (N, 3) in 0..1; `texture` with `uv` (N, 2) instead paints it.
    Returns (image, depth buffer, the triangle drawn at each pixel or -1, its barycentric weights)."""
    look, right, up = frame(view)
    rel = points - np.asarray(centre, float)
    sx = (rel @ right / span + 0.5) * size
    sy = (0.5 - rel @ up / span) * size
    sz = rel @ look
    depth = np.full((size, size), np.inf)
    tri_at = np.full((size, size), -1, np.int64)
    bary = np.zeros((size, size, 3))
    for t, (a, b, c) in enumerate(tris):
        x0, x1 = int(max(np.floor(min(sx[a], sx[b], sx[c])), 0)), int(min(np.ceil(max(sx[a], sx[b], sx[c])), size - 1))
        y0, y1 = int(max(np.floor(min(sy[a], sy[b], sy[c])), 0)), int(min(np.ceil(max(sy[a], sy[b], sy[c])), size - 1))
        if x1 < x0 or y1 < y0:
            continue
        area = (sx[b] - sx[a]) * (sy[c] - sy[a]) - (sx[c] - sx[a]) * (sy[b] - sy[a])
        if area >= -1e-9:  # faces the other way (the picture's y runs down)
            continue
        px, py = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
        w0 = ((sx[b] - px) * (sy[c] - py) - (sx[c] - px) * (sy[b] - py)) / area
        w1 = ((sx[c] - px) * (sy[a] - py) - (sx[a] - px) * (sy[c] - py)) / area
        w2 = 1.0 - w0 - w1
        z = w0 * sz[a] + w1 * sz[b] + w2 * sz[c]
        box = depth[y0:y1 + 1, x0:x1 + 1]
        ok = (w0 >= -1e-6) & (w1 >= -1e-6) & (w2 >= -1e-6) & (z < box)
        box[ok] = z[ok]
        tri_at[y0:y1 + 1, x0:x1 + 1][ok] = t
        bary[y0:y1 + 1, x0:x1 + 1][ok] = np.stack([w0, w1, w2], -1)[ok]
    img = np.zeros((size, size, 3)) + np.asarray(background, float) / 255
    hit = tri_at >= 0
    if hit.any():
        corners = tris[tri_at[hit]]
        w = bary[hit]
        if texture is not None and uv is not None:
            at = (uv[corners] * w[:, :, None]).sum(1)
            th, tw = texture.shape[:2]
            col = texture[np.clip(((1 - at[:, 1]) * th).astype(int), 0, th - 1), np.clip((at[:, 0] * tw).astype(int), 0, tw - 1), :3] / 255
            if shade is not None:
                col = col * (shade[corners] * w[:, :, None]).sum(1)
        else:
            col = (shade[corners] * w[:, :, None]).sum(1) if shade is not None else np.full((len(w), 3), 0.6)
        img[hit] = col
    return Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)), depth, tri_at, bary


def lambert(nrm, sun=(-0.35, 0.8, 0.5), floor=0.35):
    sun = np.asarray(sun, float)
    sun /= np.linalg.norm(sun)
    return np.repeat((floor + (1 - floor) * np.clip(nrm @ sun, 0, 1))[:, None], 3, 1)


def sheet(points, tris, nrm, views=('front', 'left', 'back', 'q34'), size=256, span=2.2, centre=(0.0, 0.95, 0.0), tint=None, texture=None, uv=None):
    """The views side by side."""
    shade = lambert(nrm) * (1.0 if tint is None else tint)
    out = Image.new('RGB', (size * len(views), size))
    for i, v in enumerate(views):
        out.paste(raster(points, tris, v, size, span, centre, shade, texture, uv)[0], (i * size, 0))
    return out


def dots(img, points, view='front', size=256, span=2.2, centre=(0.0, 0.95, 0.0), colour=(255, 40, 0), r=2):
    """Points drawn over a picture raster() made with the same view, wherever they are (the gate's faults: what lies inside the body)."""
    from PIL import ImageDraw
    look, right, up = frame(view)
    rel = np.asarray(points, float).reshape(-1, 3) - np.asarray(centre, float)
    sx, sy = (rel @ right / span + 0.5) * size, (0.5 - rel @ up / span) * size
    pen = ImageDraw.Draw(img)
    for x, y in zip(sx, sy):
        pen.ellipse([x - r, y - r, x + r, y + r], fill=colour)
    return img
