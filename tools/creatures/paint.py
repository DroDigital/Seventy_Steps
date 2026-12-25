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
from scipy.ndimage import distance_transform_edt

import preview
from paint_surface import Surface  # (the page's texels on the body)

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SOURCES = os.path.join(HERE, 'build', 'sources')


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
            side = max(512, self.surf.size)  # (a horror's page of 1024 reads its scans at 1024: docs/CREATURE_MODELS.md, Textures)
            self._scans[name] = np.asarray(Image.open(os.path.join(SOURCES, f'{name}_Color.jpg')).convert('RGB').resize((side, side), Image.LANCZOS), float) / 255
        return self._scans[name]

    def triplanar(self, name, per_metre, sharp=4.0):
        """A scan laid over the body by its own axes, `per_metre` repeats to the metre: (S, S, 3), 0..1."""
        tex, p, n = self.scan(name), self.surf.pos, np.abs(self.surf.nrm) ** sharp
        n = n / np.maximum(n.sum(-1, keepdims=True), 1e-9)
        out = np.zeros(p.shape)
        for axis, (u, v) in enumerate(((2, 1), (0, 2), (0, 1))):
            side = len(tex)
            iu = (np.floor(p[..., u] * per_metre * side).astype(int)) % side
            iv = (np.floor(-p[..., v] * per_metre * side).astype(int)) % side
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


APART = 16  # entries of the palette that the parts set apart have to themselves


def to_palette(rgb, glow, colours=128, apart=None, faint=None):
    """The page as a palette and indices: the lit texels keep entries of their own (their alpha: how far they are lit of themselves), and
    so do those set `apart`. Where the module says how strong its fainter lights are at most (`FAINT`), those and the stronger are cut by
    themselves: Hastur's pale face and the light in his mantle, which cut as one went grey with it."""
    img = np.clip(rgb * 255, 0, 255).astype(np.uint8)
    lit = glow > 0.02
    q = Image.fromarray(img).quantize(colours - 16, method=Image.MEDIANCUT, dither=Image.NONE)
    pal = np.array(q.getpalette()[:(colours - 16) * 3], np.uint8).reshape(-1, 3)
    idx = np.array(q)
    palette = [(*c, 0) for c in pal]
    for some in ([lit] if faint is None else [lit & (glow <= faint), lit & (glow > faint)]):
        if not some.any():
            continue
        lq = Image.fromarray(img[some].reshape(1, -1, 3)).quantize(8, method=Image.MEDIANCUT, dither=Image.NONE)
        lpal = np.array(lq.getpalette(), np.uint8).reshape(-1, 3)
        lidx = np.array(lq).ravel()
        base = len(palette)
        palette += [(*lpal[k], int(np.clip(glow[some][lidx == k].mean() * 255, 0, 255)) if (lidx == k).any() else 0) for k in range(int(lidx.max()) + 1)]  # (an entry the cut left empty: unlit)
        idx[some] = base + lidx
    if apart is not None and (apart & ~lit).any():
        here = apart & ~lit
        aq = Image.fromarray(img[here].reshape(1, -1, 3)).quantize(APART, method=Image.MEDIANCUT, dither=Image.NONE)
        apal, aidx = np.array(aq.getpalette(), np.uint8).reshape(-1, 3), np.array(aq).ravel()
        idx[here] = len(palette) + aidx.astype(int)
        palette += [(*c, 0) for c in apal[:int(aidx.max()) + 1]]
    return np.array(palette, np.uint8), idx.astype(np.uint8)


def set_apart(surf, mod, sk):
    """The texels of the parts a module sets apart (`APART`, their names), and the margin grown about them: a small part of another colour
    than all the rest, for which the cut of a whole page leaves no entry (2026-12-22: the High Priest's bared paw, three parts in a hundred
    of a page of yellow silk, went yellow with it). None where it names none."""
    names = getattr(mod, 'APART', ())
    if not names:
        return None
    of = np.isin(surf.bone, [sk.index(b) for name in names for b in mod.PARTS[name]]) & surf.mask
    near = distance_transform_edt(~surf.mask, return_distances=False, return_indices=True)
    return of[tuple(near)]


def matter(lod, pal, idx):
    """The colour the body is made of as its page has it (the meta's `matter`: a model that has one is drawn as painted, not toned by
    its sprite's colour, render/models/modelViews.ts):
    the page under each triangle's middle, weighed by the triangle's area, the middle half by brightness averaged, as the sprites'
    REVIEWED_MATTER is measured (data/reviewedLook.ts)."""
    p, t, uv = lod['pos'], lod['tris'], lod['uv']
    area = np.linalg.norm(np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]), axis=1)
    at = uv[t].mean(1)
    h, w = idx.shape
    rgb = pal[idx[np.clip(((1 - at[:, 1]) * h).astype(int), 0, h - 1), np.clip((at[:, 0] * w).astype(int), 0, w - 1)], :3] / 255.0
    order = np.argsort(rgb @ [0.299, 0.587, 0.114])
    mid = order[len(order) // 4: len(order) * 3 // 4]
    return [round(float(v), 3) for v in (rgb[mid] * area[mid, None]).sum(0) / area[mid].sum()]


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
    apart = set_apart(surf, mod, sk)
    for skin in skins:
        rgb, glow = painter.paint(surf, kit, skin, mod, sk)
        rgb, glow = pad_islands(rgb, glow, surf.mask)
        pal, idx = to_palette(rgb, glow, apart=apart, faint=getattr(mod, 'FAINT', None))
        Image.fromarray(np.clip(rgb * 255, 0, 255).astype(np.uint8)).save(os.path.join(work, f'page_{skin}.png'))
        out.append((skin, pal, idx))
        keep[f'{skin}_pal'], keep[f'{skin}_idx'] = pal, idx
    np.savez(cache, **keep)
    json.dump(st, open(os.path.join(work, 'page.json'), 'w'))
    return out
