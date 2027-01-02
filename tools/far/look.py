"""
A far body looked at without the game: a small rasteriser that draws it from a few sides by one low light and its baked hollows, so that a form is
judged in seconds while it is made (`build.py <id> --look out.png`). The game's own light is tools/far_studio.mjs.
"""

from __future__ import annotations

import numpy as np
from numba import njit
from PIL import Image

from mesh import MAT

TONE = np.array([[.42, .42, .45], [.95, .97, 1], [.2, .27, .18], [.13, .2, .13], [.9, .88, .84], [.17, .17, .21], [.9, .7, .3], [.3, .33, .34], [.25, .22, .24], [.55, .5, .45], [1, .85, .4], [.75, .6, .42], [.22, .3, .28], [.1, .2, .3], [.86, .85, .84], [.36, .4, .36]])


@njit(cache=True)
def _draw(s, tri, shade, w, h):
    z = np.full((h, w), -1e18)
    img = np.zeros((h, w, 3))
    for t in range(len(tri)):
        a, b, c = tri[t]
        x0, y0, x1, y1, x2, y2 = s[a, 0], s[a, 1], s[b, 0], s[b, 1], s[c, 0], s[c, 1]
        area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        if area == 0:
            continue
        for y in range(max(0, int(min(y0, y1, y2))), min(h - 1, int(max(y0, y1, y2)) + 1) + 1):
            for x in range(max(0, int(min(x0, x1, x2))), min(w - 1, int(max(x0, x1, x2)) + 1) + 1):
                px, py = x + 0.5, y + 0.5
                u = ((px - x0) * (y2 - y0) - (x2 - x0) * (py - y0)) / area
                v = ((x1 - x0) * (py - y0) - (px - x0) * (y1 - y0)) / area
                if u < 0 or v < 0 or u + v > 1:
                    continue
                d = s[a, 2] * (1 - u - v) + s[b, 2] * u + s[c, 2] * v
                if d > z[y, x]:
                    z[y, x] = d
                    img[y, x] = shade[a] * (1 - u - v) + shade[b] * u + shade[c] * v
    return img, z


def views(m, out: str, sides=(0, -40, 40, 180), light=(-0.75, 0.42, 0.5), size=(420, 340), tilt=0.0, page=None) -> None:
    """Draws `m` from each of `sides` (degrees round it from its face) into one picture; `page`: the picture it wears."""
    worn = None
    if page is not None:
        t = np.asarray(page) / 255.0
        worn = t[np.clip((m.uv[:, 1] * t.shape[0]).astype(int), 0, t.shape[0] - 1), np.clip((m.uv[:, 0] * t.shape[1]).astype(int), 0, t.shape[1] - 1)]
    w, h = size
    L = np.array(light) / np.linalg.norm(light)
    lo, hi = m.pos.min(0), m.pos.max(0)
    mid = (lo + hi) / 2
    k = min(w / max(hi[0] - lo[0], hi[2] - lo[2]), h / (hi[1] - lo[1])) * 0.94
    if hi[0] - lo[0] > (hi[1] - lo[1]) * 2.2:  # a long thing: one side to a row
        w, h = 1500, 420
        k = min(w / max(hi[0] - lo[0], hi[2] - lo[2]), h / (hi[1] - lo[1])) * 0.94
        sides = sides[:3]
    rows = w > 1000
    sheet = []
    for deg in sides:
        a = np.radians(deg)
        c, s = np.cos(a), np.sin(a)
        r = np.array([[c, 0, -s], [0, 1, 0], [s, 0, c]])
        p = (m.pos - mid) @ r.T
        n = m.nrm @ r.T
        base = TONE[m.mat[:, 0].astype(int)] * (0.75 + 0.5 * m.mat[:, 1:2] / 255)
        if worn is not None:
            base = np.where(m.mat[:, :1] == MAT['glow'], base, worn)
        base = base * (1 - m.cover[:, None]) + np.array([.95, .97, 1]) * m.cover[:, None]
        lit = np.maximum(n @ L, 0)[:, None]
        rim = (np.clip(1 - np.abs(n[:, 2]), 0, 1) ** 3)[:, None] * 0.15
        shade = base * (0.3 * m.ao[:, None] * (0.65 + 0.35 * n[:, 1:2]) + 0.95 * lit * (0.35 + 0.65 * m.ao[:, None])) + rim * 0.3
        scr = np.stack([w / 2 + p[:, 0] * k, h / 2 - p[:, 1] * k, p[:, 2]], 1)
        img, z = _draw(scr, m.tri, shade, w, h)
        back = np.linspace(0.10, 0.34, h)[:, None, None] * np.array([0.8, 0.9, 1.2])
        img = np.where((z < -1e17)[..., None], back, img)
        sheet.append(img)
    a = np.concatenate(sheet, 0 if rows else 1)
    Image.fromarray((np.clip(a, 0, 1) ** 0.8 * 255).astype(np.uint8)).save(out)
