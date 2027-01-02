"""
The hair of those a film's lens comes near to, hair by hair: Peaslee's here, and Dr. Armitage's beard in beard.py (2027-01-02).

Peaslee's (2027-01-01, asked for: "every texture should have way more detail and sharpness", "the new models skins look plasticky"). His page has two or three millimetres to a
texel, and a strand of grey hair is a tenth of that: what is painted there is its locks, and no more (src/render/film/redress.ts `combed` gives them their colour). The strands are laid on his finer
page (public/film/people/peaslee.jpg, tools/film/people.py), whose light and dark also say how a thing lies: each goes the way the locks painted under it go, no two are as light, and at the nape,
before the ears and at the temples they thin out over the skin instead of ending in a line.

    python3 tools/film/combed.py [--who peaslee|willett] [--from <page>] [--sheet <picture>]        (numpy, scipy, Pillow; once, after people.py has made his page anew; a beard takes two minutes)

`--from`: his finer page as people.py left it, if it is not the one that is there; `--sheet`: also his head as a shader puts it together, before and after, to be looked at.
"""

import argparse
import importlib.util
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', '..')
SIZE = 2048
MM = 0.66  # millimetres to a texel of it, about

# as redress.ts has them: where on a brow there is no hair, metres; what is hair by its colour and its light; and what that becomes
BROW = {'aside': 0.066, 'before': 0.055, 'from': 0.088, 'to': 0.048}
UNDER = 0.095  # metres under the crown from which there is a face before the ears, and no hair of the head
PLAIN, DARK = (0.18, 0.3), (0.13, 0.2)
GREY, TINT = 0.6, np.array([1.18, 1.0, 0.78])

THIN = 13 / MM  # texels over which it thins out past where it is painted
LONG = 24 / MM  # ...a strand is seen for about so many of them
STRANDS = [(0.55, 0.62), (1.15, 0.6), (2.6, 0.45)]  # how wide (the spread of it, texels), and its share in the light and dark
LIGHT = 0.055  # that light and dark, of white: the spread of it


def module(name, path):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, path))
    its = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(its)
    return its


def body(who):
    """What their file says of itself, its bytes, and their page (0..1): with the colours it had before it was brought down to a few, where those were found again (tones.py), for a film lays them on first."""
    meta, blob = module('s7m', 'tools/creatures/s7m.py').unpack(open(os.path.join(ROOT, 'public/people', f'{who}.s7m'), 'rb').read())
    b, p = bytes(blob), meta['pages'][0]
    size = p['size']
    tones = os.path.join(ROOT, 'public/film/people', f'{who}.tones.bin')
    if os.path.exists(tones):
        return meta, b, module('tones', 'tools/film/tones.py').read(tones).astype(np.float64)
    palette = np.frombuffer(b, np.uint8, p['colours'] * 4, p['palette']).reshape(-1, 4)
    return meta, b, palette[np.frombuffer(b, np.uint8, size * size, p['texels']).reshape(size, size)[::-1]][..., :3].astype(np.float64) / 255


def head():
    """Peaslee's page, and where on him each texel of the finer one lies: metres, and not a number where it is not of his head."""
    meta, b, page = body('peaslee')
    l = meta['lods'][0]
    lo, hi = np.array(meta['box'][:3]), np.array(meta['box'][3:])
    pos = lo + (np.frombuffer(b, '<i2', l['verts'] * 3, l['pos']).reshape(-1, 3).astype(np.float64) + 32768) / 65535 * (hi - lo)
    uv = np.frombuffer(b, '<u2', l['verts'] * 2, l['uv']).reshape(-1, 2) / 65535 * SIZE
    bones, shares = (np.frombuffer(b, np.uint8, l['verts'] * 4, l[k]).reshape(-1, 4) for k in ('bi', 'bw'))
    of = np.zeros(256, bool)  # (an arm has joints more than are named)
    of[[i for i, bone in enumerate(meta['bones']) if bone['name'] in ('head', 'hat', 'jaw')]] = True
    mine = (of[bones] * (shares / 255)).sum(1)
    at = np.full((SIZE, SIZE, 3), np.nan)
    for t in np.frombuffer(b, '<u2', l['tris'] * 3, l['idx']).reshape(-1, 3):
        if (mine[t] < 0.5).any():
            continue
        (x0, y0), (x1, y1), (x2, y2) = uv[t]
        area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        if abs(area) < 1e-9:
            continue
        xs = np.arange(max(0, int(min(x0, x1, x2)) - 2), min(SIZE, int(max(x0, x1, x2)) + 3))
        ys = np.arange(max(0, int(min(y0, y1, y2)) - 2), min(SIZE, int(max(y0, y1, y2)) + 3))
        px, py = np.meshgrid(xs + 0.5, ys + 0.5)
        u = ((x1 - px) * (y2 - py) - (x2 - px) * (y1 - py)) / area
        v = ((x2 - px) * (y0 - py) - (x0 - px) * (y2 - py)) / area
        past = 1.5 * np.hypot(xs.size, ys.size) / abs(area)
        inside = (u > -past) & (v > -past) & (u + v < 1 + past)
        field = at[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1]
        new = inside & (np.isnan(field[..., 0]) | ((u >= 0) & (v >= 0) & (u + v <= 1)))
        field[new] = (u[..., None] * pos[t[0]] + v[..., None] * pos[t[1]] + (1 - u - v)[..., None] * pos[t[2]])[new]
    return page, at, pos[:, 1].max()


def smooth(x, a, b):
    k = np.clip((x - a) / (b - a), 0, 1)
    return k * k * (3 - 2 * k)


def read(field, y, x):
    return ndimage.map_coordinates(field, [y, x], order=1, mode='nearest')


def finer(page):
    times = SIZE // page.shape[0]
    y, x = (np.mgrid[0:SIZE, 0:SIZE] + 0.5) / times - 0.5
    return np.stack([read(page[..., k], y, x) for k in range(3)], 2)


def ways(light, held):
    """Which way the locks painted there go, at every texel: as the cosine and sine of twice its angle (a strand has no end that is its first)."""
    full = light[tuple(ndimage.distance_transform_edt(~held, return_distances=False, return_indices=True))]
    gy, gx = (ndimage.gaussian_filter(full, 3.0, order=o) for o in ((1, 0), (0, 1)))
    w = ndimage.binary_erosion(held, iterations=6).astype(float) + 1e-4  # (an edge of a piece is no lock)
    xx, yy, xy = (ndimage.gaussian_filter(f * w, 9) for f in (gx * gx, gy * gy, gx * gy))
    c, s = yy - xx, -2 * xy  # (across the steepest way)
    long = np.hypot(c, s) + 1e-12
    return c / long, s / long


def along(noise, c, s, y, x, steps):
    """The mean of what lies along the strand through each place: a strand."""
    sum_ = read(noise, y, x)
    weight = np.ones_like(sum_)
    for way in (1, -1):
        py, px = y.copy(), x.copy()
        dy = dx = None
        for i in range(1, steps + 1):
            a = 0.5 * np.arctan2(read(s, py, px), read(c, py, px))
            ny, nx = np.sin(a), np.cos(a)
            if dy is None:
                ny, nx = ny * way, nx * way
            else:
                turn = np.where(ny * dy + nx * dx < 0, -1, 1)  # (on, and not back)
                ny, nx = ny * turn, nx * turn
            dy, dx = ny, nx
            py, px = py + dy, px + dx
            w = 0.5 + 0.5 * np.cos(np.pi * i / (steps + 1))
            sum_ += w * read(noise, py, px)
            weight += w
    return sum_ / weight


def peaslee(source, path, sheet):
    page, at, top = head()
    was = finer(page)
    told = np.asarray(Image.open(source)).astype(np.float64) - 128
    held = ~np.isnan(at[..., 0])
    x, y, z = (np.where(held, at[..., k], 0) for k in range(3))
    most, least = was.max(2), was.min(2)
    light = was @ [0.2126, 0.7152, 0.0722]
    plain = (1 - smooth((most - least) / np.maximum(0.01, most), *PLAIN)) * smooth(most, *DARK) * held
    plain[(z > BROW['before']) & (np.abs(x) < BROW['aside']) & (y > top - BROW['from']) & (y < top - BROW['to'])] = 0
    plain[(z > 0.06) & (y < top - UNDER)] = 0  # (spectacles, a moustache)
    hair = ndimage.binary_opening(ndimage.binary_closing(plain > 0.5, iterations=5), iterations=4) & held
    far, near = ndimage.distance_transform_edt(~hair, return_indices=True)
    some = held & (far < THIN) & ((z < 0.06) | (y > top - UNDER)) & (y > top - 0.235)
    c, s = ways(light, hair | some)
    yy, xx = (p.astype(np.float64) for p in np.nonzero(some))
    rng = np.random.default_rng(122)
    steps = int(LONG / 2)
    strands = np.zeros(len(yy))
    for wide, share in STRANDS:
        noise = ndimage.gaussian_filter(rng.standard_normal((SIZE, SIZE)), wide)
        line = along(noise, c, s, yy, xx, steps)
        strands += share * line / line.std()
    strands = np.tanh(strands / strands.std() * 0.8) / 0.6
    its = np.zeros((SIZE, SIZE))
    its[some] = strands
    deep = ndimage.distance_transform_edt(hair)
    cover = np.where(hair, 1 - 0.55 * np.exp(-deep / (4 / MM)) * (its < -0.35), smooth(its - 0.2 - 2.2 * (far / THIN) ** 0.8, -0.25, 0.25))  # (and before its edge the skin comes through it)
    cover *= some
    grey = (light[tuple(near)] * GREY)[..., None] * TINT
    skin = was[tuple(ndimage.distance_transform_edt(ndimage.binary_dilation(hair, iterations=3) | ~held, return_distances=False, return_indices=True))]
    base = np.where(plain[..., None] > 0, was + (light[..., None] * GREY * TINT - was) * plain[..., None], was)  # as `combed` leaves it
    wanted = (grey * (1 + its[..., None] * LIGHT / 0.33)) * cover[..., None] + np.where(hair[..., None], skin * 0.72, base + told / 255) * (1 - cover[..., None])
    off = np.where((some & (hair | (cover > 0.02)))[..., None], (wanted - base) * 255, told)
    broad = [ndimage.gaussian_filter(np.where(some, off[..., k], 0), 14) / np.maximum(ndimage.gaussian_filter(some.astype(float), 14), 1e-3) for k in range(3)]
    off = np.where((hair & (deep > THIN))[..., None], off - np.stack(broad, 2), off)  # (what lies broad on it is the page's own)
    out = np.clip(np.round(off) + 128, 0, 255).astype(np.uint8)
    Image.fromarray(out).save(path, quality=92, subsampling=0, optimize=True)
    print(f'peaslee: {hair.sum()} texels of hair, {((~hair) & (cover > 0.02)).sum()} past its edge, {os.path.getsize(path) / 1024:.0f} KB')
    if sheet:
        first = (slice(300, 1040), slice(1080, 2048))
        then = base + (out.astype(np.float64) - 128) / 255
        before = was + told / 255
        Image.fromarray((np.clip(np.concatenate([before[first], then[first]], 1), 0, 1) * 255).astype(np.uint8)).save(sheet)


def willett(source, path, sheet):
    """Dr. Armitage, who has the body of the world's Willett. A texel of his page is half as wide again as one of Peaslee's: his finer one is twice as fine."""
    beard = module('beard', 'tools/film/beard.py')
    meta, b, page = body('willett')
    his = beard.Body(meta, b, beard.worn(os.path.join(ROOT, 'public/film/laid/nets.bin'), 'willett', meta['lods'][0]['verts']))
    told = np.array(Image.open(source).resize((SIZE * 2, SIZE * 2), Image.BICUBIC))
    at, looks, before, then, hair = beard.combed(page, told, his)
    Image.fromarray(told).save(path, quality=92, subsampling=0, optimize=True)
    print(f'willett: {hair.sum()} texels of beard, {os.path.getsize(path) / 1024:.0f} KB; its colour was {before[hair].mean(0).round(3)}, and is {then[hair].mean(0).round(3)}')
    if sheet:
        rows = [np.concatenate([beard.seen(at, looks, tone, side) for side in (-1, 1)], 1) for tone in (before, then)]
        Image.fromarray((np.clip(np.concatenate(rows, 0), 0, 1) * 255).astype(np.uint8)).save(sheet)


WHO = {'peaslee': peaslee, 'willett': willett}


def main():
    ask = argparse.ArgumentParser()
    ask.add_argument('--who', default='peaslee', choices=WHO)
    ask.add_argument('--from', dest='source')
    ask.add_argument('--sheet')
    a = ask.parse_args()
    path = os.path.join(ROOT, 'public/film/people', f'{a.who}.jpg')
    WHO[a.who](a.source or path, path, a.sheet)


if __name__ == '__main__':
    sys.exit(main())
