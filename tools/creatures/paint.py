"""
Painting a creature's texture pages (docs/CREATURE_MODELS.md §6): each texel is found on the body (its place, its normal, its
bone), and painted there from three things: the author's painted frames projected on from the sides they were drawn from, CC0
surface scans laid by the body's own axes (fetch.py), and detail made in code. This file is what every creature shares; a
creature's own layers are its `creatures/<id>_paint.py` (`paint(surf, kit, skin) -> rgb, glow`). The page is then padded past
its islands' edges, brought to a palette of at most 256 colours whose alpha says how far a texel is lit of itself, and packed.
"""

from __future__ import annotations

import importlib
import json
import os

import numpy as np
from PIL import Image

import preview

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SOURCES = os.path.join(HERE, 'build', 'sources')


class Surface:
    """The page's texels on the body: for each, whether it is used, where it is, how it faces, which bone owns it."""

    def __init__(self, lod, size):
        self.size = size
        pos, nrm, uv, tris = lod['pos'], lod['nrm'], lod['uv'], lod['tris']
        self.lod = lod
        self.mask = np.zeros((size, size), bool)
        self.pos = np.zeros((size, size, 3))
        self.nrm = np.zeros((size, size, 3))
        self.tri = np.full((size, size), -1, np.int64)
        owner = lod['bi'][np.arange(len(pos)), lod['bw'].argmax(1)]
        self.bone = np.zeros((size, size), np.int64)
        self.ao = np.ones((size, size))
        sx, sy = uv[:, 0] * size, (1 - uv[:, 1]) * size
        for t, (a, b, c) in enumerate(tris):
            x0, x1 = int(max(np.floor(min(sx[a], sx[b], sx[c])) - 1, 0)), int(min(np.ceil(max(sx[a], sx[b], sx[c])) + 1, size - 1))
            y0, y1 = int(max(np.floor(min(sy[a], sy[b], sy[c])) - 1, 0)), int(min(np.ceil(max(sy[a], sy[b], sy[c])) + 1, size - 1))
            area = (sx[b] - sx[a]) * (sy[c] - sy[a]) - (sx[c] - sx[a]) * (sy[b] - sy[a])
            if abs(area) < 1e-9 or x1 < x0 or y1 < y0:
                continue
            px, py = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
            w0 = ((sx[b] - px) * (sy[c] - py) - (sx[c] - px) * (sy[b] - py)) / area
            w1 = ((sx[c] - px) * (sy[a] - py) - (sx[a] - px) * (sy[c] - py)) / area
            w2 = 1 - w0 - w1
            edge = 0.75 / max(np.sqrt(abs(area)), 1.0)  # a texel whose centre is just off the triangle is still its own (no gaps along seams)
            inside = (w0 >= -edge) & (w1 >= -edge) & (w2 >= -edge)
            true = (w0 >= 0) & (w1 >= 0) & (w2 >= 0)
            box = (slice(y0, y1 + 1), slice(x0, x1 + 1))
            take = inside & (true | ~self.mask[box])
            w = np.clip(np.stack([w0, w1, w2], -1), 0, 1)
            w /= w.sum(-1, keepdims=True)
            self.mask[box] |= take
            self.pos[box][take] = (w @ pos[[a, b, c]])[take]
            n = w @ nrm[[a, b, c]]
            self.nrm[box][take] = (n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9))[take]
            self.tri[box][take] = t
            self.bone[box][take] = owner[[a, b, c]][w.argmax(-1)][take]
            self.ao[box][take] = (w @ lod['ao'][[a, b, c]])[take]

    def stretch(self):
        """How many times more (or fewer) texels a triangle has to the metre than the page's median: the brief allows no texel stretched past double."""
        pos, uv, tris = self.lod['pos'], self.lod['uv'], self.lod['tris']
        a3 = 0.5 * np.linalg.norm(np.cross(pos[tris[:, 1]] - pos[tris[:, 0]], pos[tris[:, 2]] - pos[tris[:, 0]]), axis=1)
        e1, e2 = uv[tris[:, 1]] - uv[tris[:, 0]], uv[tris[:, 2]] - uv[tris[:, 0]]
        a2 = 0.5 * np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]) * self.size * self.size
        ok = (a3 > 1e-8) & (a2 > 1e-8)
        density = np.sqrt(a2[ok] / a3[ok])
        order = np.argsort(density)
        cum = np.cumsum(a3[ok][order])
        median = density[order][np.searchsorted(cum, cum[-1] / 2)]
        ratio = density / median
        # a single triangle's worst pull along one edge against another
        l3 = np.stack([np.linalg.norm(pos[tris[:, i]] - pos[tris[:, (i + 1) % 3]], axis=1) for i in range(3)], 1)[ok]
        l2 = np.stack([np.linalg.norm(uv[tris[:, i]] - uv[tris[:, (i + 1) % 3]], axis=1) for i in range(3)], 1)[ok] * self.size
        per = l2 / np.maximum(l3, 1e-9)
        aniso = per.max(1) / np.maximum(per.min(1), 1e-9)
        return {'texels_per_metre': float(median), 'least': float(ratio.min()), 'most': float(ratio.max()), 'worst_pull': float(np.percentile(aniso, 99)), 'used': float(self.mask.mean())}


class Kit:
    """What a creature's painting draws on: the painted frames, the scans, noise."""

    def __init__(self, creature, surf):
        self.creature, self.surf = creature, surf
        self._scans = {}
        index = json.load(open(os.path.join(ROOT, 'public', 'creatures', 'reviewed', 'index.json')))
        self.index = index
        self._pages = {}

    def frame(self, key, direction, action='idle', n=0):
        """A painted frame as an RGBA array (H, W, 4), as the game shows it (mirrored where its registration says)."""
        e = self.index['entities'][key]['directions'][direction]
        f = self.index['frames'][e['actions'][action][n]]
        if f['page'] not in self._pages:
            self._pages[f['page']] = Image.open(os.path.join(ROOT, 'public', 'creatures', 'reviewed', self.index['pages'][f['page']]['file'])).convert('RGBA')
        im = np.array(self._pages[f['page']].crop((f['x'], f['y'], f['x'] + f['width'], f['y'] + f['height'])))
        return im[:, ::-1] if e['mirror'] else im

    def scan(self, name):
        if name not in self._scans:
            self._scans[name] = np.asarray(Image.open(os.path.join(SOURCES, f'{name}_Color.jpg')).convert('RGB').resize((512, 512), Image.LANCZOS), float) / 255
        return self._scans[name]

    def triplanar(self, name, per_metre, sharp=4.0):
        """A scan laid over the body by its own axes, `per_metre` repeats to the metre: (S, S, 3), 0..1."""
        tex, p, n = self.scan(name), self.surf.pos, np.abs(self.surf.nrm) ** sharp
        n = n / np.maximum(n.sum(-1, keepdims=True), 1e-9)
        out = np.zeros(p.shape)
        for axis, (u, v) in enumerate(((2, 1), (0, 2), (0, 1))):
            iu = (np.floor(p[..., u] * per_metre * 512).astype(int)) % 512
            iv = (np.floor(-p[..., v] * per_metre * 512).astype(int)) % 512
            out += n[..., axis:axis + 1] * tex[iv, iu]
        return out

    def project(self, frames, points=None, scale=2.2, outline=1, crisp=0.6, texels=None):
        """The painted frames ({view: RGBA}) on the body, each view where it faces and is unhidden, fitted to its outline there (`points`,
        `texels`: posed as it was painted, paint_pose.py). Returns (rgb (S, S, 3) 0..1, weight (S, S) 0..1)."""
        surf = self.surf
        lod = surf.lod
        pos = lod['pos'] if points is None else points
        acc = np.zeros(surf.pos.shape)
        weight = np.zeros(surf.mask.shape)
        res = 220
        span = scale * 1.15
        centre = (0.0, scale * 0.42, 0.0)
        texel_p, texel_n = texels if texels is not None else (surf.pos, surf.nrm)
        for view, frame in frames.items():
            look, right, up = preview.frame(view)
            _, depth, tri_at, _ = preview.raster(pos, lod['tris'], view, res, span, centre)
            hit = tri_at >= 0
            if not hit.any():
                continue
            ys, xs = np.nonzero(hit)
            # the body's box in this view, in metres along the picture's right and up
            to_m = lambda qx, qy: (((qx + 0.5) / res - 0.5) * span, (0.5 - (qy + 0.5) / res) * span)
            bx0, by1 = to_m(xs.min(), ys.min())
            bx1, by0 = to_m(xs.max(), ys.max())
            a = frame[..., 3] > 128
            fy, fx = np.nonzero(a)
            rgb = _fill_out(frame, outline)
            rel = texel_p - np.asarray(centre)
            mx, my, mz = rel @ right, rel @ up, rel @ look
            u = (mx - bx0) / max(bx1 - bx0, 1e-6)
            v = (my - by0) / max(by1 - by0, 1e-6)
            sx = fx.min() + u * (fx.max() + 1 - fx.min())
            sy = fy.max() + 1 - v * (fy.max() + 1 - fy.min())
            soft = _bilinear(rgb, sx - 0.5, sy - 0.5)
            hard = rgb[np.clip(np.floor(sy).astype(int), 0, rgb.shape[0] - 1), np.clip(np.floor(sx).astype(int), 0, rgb.shape[1] - 1)]
            col = soft + (hard - soft) * crisp  # the painter's own pixels kept as blocks, most of the way: a texture of its time
            # seen from this side: facing it, and nothing of the body in front
            px = np.clip(((mx / span + 0.5) * res).astype(int), 0, res - 1)
            py = np.clip(((0.5 - my / span) * res).astype(int), 0, res - 1)
            front = depth[py, px]
            seen = mz <= front + 0.035
            facing = np.clip(-(texel_n @ look), 0, 1)
            w = facing ** 1.5 * seen * surf.mask
            acc += col * w[..., None]
            weight += w
        return acc / np.maximum(weight[..., None], 1e-6), np.clip(weight, 0, 1)

    def noise(self, per_metre, seed=0, octaves=3):
        """Smooth noise over the body's own space, 0..1."""
        p = self.surf.pos * per_metre
        out, amp, total = np.zeros(p.shape[:2]), 1.0, 0.0
        for o in range(octaves):
            out += amp * _value_noise(p * (2 ** o), seed + o * 17)
            total += amp
            amp *= 0.5
        return out / total

    def cells(self, per_metre, seed=0):
        """Scattered points over the body's space: for each texel, how far the nearest is (in cells, 0 at it) and a number of that point's own (0..1)."""
        p = self.surf.pos * per_metre
        base = np.floor(p).astype(np.int64)
        best = np.full(p.shape[:2], 9.0)
        ident = np.zeros(p.shape[:2])
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for dz in (-1, 0, 1):
                    c = base + [dx, dy, dz]
                    h = _hash3(c, seed)
                    pt = c + np.stack([h, _hash3(c, seed + 1), _hash3(c, seed + 2)], -1)
                    d = np.linalg.norm(p - pt, axis=-1)
                    near = d < best
                    best[near] = d[near]
                    ident[near] = _hash3(c, seed + 3)[near]
        return best, ident


def _hash3(c, seed):
    n = (c[..., 0] * 73856093) ^ (c[..., 1] * 19349663) ^ (c[..., 2] * 83492791) ^ (seed * 2654435761)
    n = (n ^ (n >> 13)) * 1274126177
    return ((n ^ (n >> 16)) & 0xFFFFFF) / float(0xFFFFFF)


def _value_noise(p, seed):
    i = np.floor(p).astype(np.int64)
    f = p - i
    f = f * f * (3 - 2 * f)
    out = 0.0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (f[..., 0] if dx else 1 - f[..., 0]) * (f[..., 1] if dy else 1 - f[..., 1]) * (f[..., 2] if dz else 1 - f[..., 2])
                out = out + w * _hash3(i + [dx, dy, dz], seed)
    return out


def _fill_out(frame, grow):
    """A frame's colours with its dark outline taken off and its inside grown out past its edge, so a point at the body's rim finds flesh, not ink or nothing."""
    rgb = frame[..., :3].astype(float) / 255
    alpha = frame[..., 3] > 128
    inner = alpha.copy()
    for _ in range(grow):  # the outline: body texels beside nothing
        pad = np.pad(inner, 1)
        inner = inner & pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:]
    out, have = rgb.copy(), inner.copy()
    for _ in range(12):
        if have.all():
            break
        pad_c, pad_h = np.pad(out * have[..., None], ((1, 1), (1, 1), (0, 0))), np.pad(have, 1).astype(float)
        total = pad_c[:-2, 1:-1] + pad_c[2:, 1:-1] + pad_c[1:-1, :-2] + pad_c[1:-1, 2:]
        count = pad_h[:-2, 1:-1] + pad_h[2:, 1:-1] + pad_h[1:-1, :-2] + pad_h[1:-1, 2:]
        new = ~have & (count > 0)
        out[new] = (total / np.maximum(count, 1)[..., None])[new]
        have |= new
    return out


def _bilinear(img, x, y):
    h, w = img.shape[:2]
    x, y = np.clip(x, 0, w - 1.001), np.clip(y, 0, h - 1.001)
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = (x - x0)[..., None], (y - y0)[..., None]
    return img[y0, x0] * (1 - fx) * (1 - fy) + img[y0, x0 + 1] * fx * (1 - fy) + img[y0 + 1, x0] * (1 - fx) * fy + img[y0 + 1, x0 + 1] * fx * fy


def pad_islands(rgb, glow, mask, rounds=6):
    """The islands' colours grown past their edges, so a texel fetched just off an island (a lighter mip, a seam) is the island's own."""
    rgb, glow, have = rgb.copy(), glow.copy(), mask.copy()
    for _ in range(rounds):
        pc = np.pad(rgb * have[..., None], ((1, 1), (1, 1), (0, 0)))
        pg = np.pad(glow * have, 1)
        ph = np.pad(have, 1).astype(float)
        total = sum(pc[1 + dy:pc.shape[0] - 1 + dy, 1 + dx:pc.shape[1] - 1 + dx] for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)))
        gsum = sum(pg[1 + dy:pg.shape[0] - 1 + dy, 1 + dx:pg.shape[1] - 1 + dx] for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)))
        count = sum(ph[1 + dy:ph.shape[0] - 1 + dy, 1 + dx:ph.shape[1] - 1 + dx] for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)))
        new = ~have & (count > 0)
        rgb[new] = (total / np.maximum(count, 1)[..., None])[new]
        glow[new] = (gsum / np.maximum(count, 1))[new]
        have |= new
    return rgb, glow


def to_palette(rgb, glow, colours=128):
    """The page as a palette and indices: the lit texels keep entries of their own (their alpha: how far they are lit of themselves)."""
    img = np.clip(rgb * 255, 0, 255).astype(np.uint8)
    lit = glow > 0.02
    q = Image.fromarray(img).quantize(colours - 16, method=Image.MEDIANCUT, dither=Image.NONE)
    pal = np.array(q.getpalette()[:(colours - 16) * 3], np.uint8).reshape(-1, 3)
    idx = np.array(q)
    palette = [(*c, 0) for c in pal]
    if lit.any():
        lq = Image.fromarray(img[lit].reshape(1, -1, 3)).quantize(8, method=Image.MEDIANCUT, dither=Image.NONE)
        lpal = np.array(lq.getpalette(), np.uint8).reshape(-1, 3)
        lidx = np.array(lq).ravel()
        base = len(palette)
        palette += [(*lpal[k], int(np.clip(glow[lit][lidx == k].mean() * 255, 0, 255))) for k in range(int(lidx.max()) + 1)]
        idx[lit] = base + lidx
    return np.array(palette, np.uint8), idx.astype(np.uint8)


def pages(mod, sk, lods, work, redo=False):
    """The creature's pages: [(skin name, palette, indices)]. Kept in the work folder until asked for again."""
    cache = os.path.join(work, 'pages.npz')
    skins = getattr(mod, 'SKINS', ['base'])
    if not redo and os.path.exists(cache):
        d = np.load(cache)
        return [(s, d[f'{s}_pal'], d[f'{s}_idx']) for s in skins]
    painter = importlib.import_module(f'{mod.ID}_paint')
    surf = Surface(lods[0], mod.PAGE)
    st = surf.stretch()
    print(f"  page: {st['texels_per_metre']:.0f} texels to the metre, {st['used'] * 100:.0f}% used, a triangle's density {st['least']:.2f} to {st['most']:.2f} of the median, the worst pull {st['worst_pull']:.2f}", flush=True)
    kit = Kit(mod.ID, surf)
    out, keep = [], {}
    for skin in skins:
        rgb, glow = painter.paint(surf, kit, skin, mod, sk)
        rgb, glow = pad_islands(rgb, glow, surf.mask)
        pal, idx = to_palette(rgb, glow)
        Image.fromarray(np.clip(rgb * 255, 0, 255).astype(np.uint8)).save(os.path.join(work, f'page_{skin}.png'))
        out.append((skin, pal, idx))
        keep[f'{skin}_pal'], keep[f'{skin}_idx'] = pal, idx
    np.savez(cache, **keep)
    json.dump(st, open(os.path.join(work, 'page.json'), 'w'))
    return out
