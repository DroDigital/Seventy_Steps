"""
What a hand's breadth of each stuff looks like (2026-12-26, asked for: "every texture should have way more detail and sharpness"; src/render/film/fine.ts): laid many times over the
films' materials and the clothes and skin of its people, as fine as a lens at arm's length sees. One picture each, `public/film/<name>.grain.jpg`: the slope of its surface along
u and v, and how much lighter or darker it is than the mean (a half: neither).

    python3 tools/film/grain.py [name ...]      about a second each
    python3 tools/film/grain.py --sheet out.png
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

from noise import Field, step

OUT = Path(__file__).resolve().parents[2] / 'public' / 'film'
SLOPE = 0.8  # what 1 of a slope's channel means (data/filmMatter.ts GRAIN_SLOPE)
SIZE = 1024
MADE = {}


def grain(metres, seed):
    def keep(f):
        MADE[f.__name__] = (f, metres, seed)
        return f
    return keep


@grain(0.12, 41)
def timber(f):  # sawn along v: its fibres, and the pores that lie open among them
    fibre = f.cloud(24, 420, 0.35, (1.0, 26.0))
    band = f.cloud(3, 26, 0.9, (1.0, 14.0))
    pore = step(1.5, 2.6, f.cloud(50, 330, 0.15, (1.0, 11.0)))
    ray = step(2.0, 3.0, f.cloud(40, 200, 0.2, (4.0, 1.0)))
    return 0.000016 * fibre - 0.00009 * f.blur(pore, 0.8), 0.10 * band + 0.085 * fibre - 0.42 * pore + 0.10 * ray


@grain(0.05, 42)
def thread(f):  # linen, plain woven: each thread round and none of them even
    n = 72
    wu, wv = 0.17 * f.cloud(2, 30, 0.9) / n, 0.17 * f.cloud(2, 30, 0.9) / n
    x, y = (f.u + wu) * n, (f.v + wv) * n
    ix, iy = np.floor(x).astype(int), np.floor(y).astype(int)
    tx, ty = x - ix, y - iy
    over = (ix + iy) % 2 == 0
    thick = np.random.default_rng(3).normal(1, 0.16, (2, n))
    warp = np.sin(np.pi * tx) ** 0.7 * thick[0][ix % n]
    weft = np.sin(np.pi * ty) ** 0.7 * thick[1][iy % n]
    h = np.where(over, warp * (0.62 + 0.38 * np.sin(np.pi * ty)), weft * (0.62 + 0.38 * np.sin(np.pi * tx)))
    fuzz = f.cloud(120, 512, 0.2)
    return 0.00011 * h + 0.000006 * fuzz, 0.62 * (h - h.mean()) + 0.05 * fuzz


@grain(0.055, 43)
def twill(f):  # a coat's wool: its ribs aslant, each a yarn of many hairs, under a thin nap
    n = 40
    wob = f.cloud(2, 24, 1.0)
    d = (f.u + f.v) * n + 0.16 * wob
    along = (f.u - f.v) * n * 1.0
    rib = np.abs(np.sin(np.pi * d)) ** 0.75
    lay = np.floor(d).astype(int)
    twist = np.sin(2 * np.pi * (along * 1.0 + 0.5 * (lay % 2)) + 2.2 * (d - lay))
    hair = f.cloud(70, 512, 0.25)
    nap = f.scratches(2600, 0.035, 0.55, bend=2.0)
    fleck = step(2.2, 3.1, f.cloud(20, 160, 0.4))
    h = rib * (0.82 + 0.18 * twist)
    return 0.00016 * h + 0.000012 * hair + 0.00004 * nap, 0.46 * (h - h.mean()) + 0.08 * hair + 0.22 * (nap - nap.mean()) + 0.3 * fleck


@grain(0.064, 51)
def tweed(f):  # a herringbone: ribs aslant one way and then the other, a light yarn over a dark one, hairy, with a coloured one here and there
    columns, n = 8, 44
    wob = f.cloud(2, 30, 1.0)
    u, v = f.u + 0.0016 * f.cloud(3, 24, 1.0), f.v
    col = np.floor(u * columns).astype(int) % columns
    within = u * columns - np.floor(u * columns)
    d = v * n + np.where(col % 2 == 0, within, 1 - within) * n / columns + 0.5 * (col % 2) + 0.10 * wob
    lay = np.floor(d).astype(int)
    rib = np.abs(np.sin(np.pi * d)) ** 0.8
    along = u * 96  # each rib goes over two threads and under two
    bead = 0.5 + 0.5 * np.cos(2 * np.pi * (along + 0.25 * lay))
    yarn = np.random.default_rng(8).normal(0, 1, (columns, n * 2))[col, lay % (n * 2)]
    hair = f.cloud(80, 512, 0.25)
    nap = f.scratches(3200, 0.05, 0.6, bend=2.4)
    fleck = step(2.0, 2.9, f.cloud(16, 130, 0.5))
    seam = np.exp(-((np.minimum(within, 1 - within)) / 0.045) ** 2)
    h = rib * (0.72 + 0.28 * bead) * (1 - 0.3 * seam)
    warp = (lay % 2 == 0) * 1.0
    return 0.00019 * h + 0.000014 * hair + 0.00005 * nap, 0.40 * (h - h.mean()) + 0.16 * (warp - 0.5) + 0.05 * yarn + 0.08 * hair + 0.30 * (nap - nap.mean()) + 0.34 * fleck


@grain(0.07, 44)
def felted(f):  # baize, blanket, felt: hairs lying every way, matted
    a, b, c = f.scratches(5200, 0.05, 0.6, bend=2.6), f.scratches(3400, 0.035, 0.5, bend=3.0), f.cloud(24, 420, 0.35)
    h = np.maximum(a, 0.8 * b)
    return 0.00007 * h + 0.000018 * c, 0.55 * (h - h.mean()) + 0.07 * c


@grain(0.09, 45)
def pebble(f):  # leather: its cells and the finer cells in them, the creases between, a few scars
    near, nxt, who = f.cells(74)
    n2, x2, _ = f.cells(150)
    wall = 1 - step(0.0, 0.22, nxt - near)
    fine = 1 - step(0.0, 0.3, x2 - n2)
    tone = np.random.default_rng(5).normal(0, 1, 74 * 74)[who]
    scar = f.scratches(16, 0.35, 0.7)
    h = -0.00011 * wall - 0.000022 * fine - 0.00004 * scar
    return h, -0.26 * wall - 0.07 * fine + 0.035 * tone + 0.25 * scar + 0.05 * f.cloud(40, 400, 0.3)


@grain(0.16, 46)
def grit(f):  # plaster, stone, brick, slate: sand in it, pits, a brush's drag
    sand = f.cloud(60, 500, 0.1)
    pit = step(1.9, 2.9, f.cloud(30, 240, 0.3))
    grain_ = step(1.7, 2.7, f.cloud(60, 300, 0.2))
    drag = f.cloud(30, 300, 0.4, (9.0, 1.0))
    crack = step(0.0, 1.0, f.scratches(9, 0.4, 0.55, bend=2.4))
    h = 0.000032 * sand - 0.00022 * f.blur(pit, 1.0) + 0.0001 * grain_ + 0.00002 * drag - 0.0002 * crack
    return h, 0.075 * sand - 0.3 * pit + 0.2 * grain_ + 0.05 * drag - 0.45 * crack


@grain(0.12, 47)
def rubbed(f):  # metal and glaze: the hair lines of many cloths, a pit here and there
    fine = f.scratches(900, 0.16, 0.5, bend=0.05)
    deep = f.scratches(40, 0.3, 0.7, bend=0.1)
    pit = step(2.4, 3.2, f.cloud(40, 260, 0.2))
    stain = f.cloud(3, 40, 1.0)
    return -0.000022 * fine - 0.00006 * deep - 0.0001 * pit, -0.16 * fine - 0.2 * deep - 0.4 * pit + 0.05 * stain


@grain(0.06, 48)
def fibre(f):  # paper: its fibres, pressed, and what has settled among them
    a = f.scratches(2400, 0.06, 0.55, bend=2.2)
    cloud = f.cloud(10, 90, 0.7)
    tooth = f.cloud(80, 480, 0.15)
    speck = step(2.9, 3.6, f.cloud(50, 300, 0.2))
    return 0.00002 * a + 0.000011 * tooth, 0.10 * (a - a.mean()) + 0.035 * cloud + 0.03 * tooth - 0.35 * speck


@grain(0.045, 49)
def skin(f):  # a face: pores, the net of fine creases between them, blood close under it in places
    near, nxt, _ = f.cells(56)
    pore = 1 - step(0.05, 0.27, near)
    n2, x2, _ = f.cells(84)
    net = 1 - step(0.0, 0.2, x2 - n2)
    mottle = f.cloud(3, 26, 0.9)
    fine = f.cloud(60, 420, 0.25)
    return -0.000075 * f.blur(pore, 1.2) - 0.00003 * net + 0.000008 * fine, -0.2 * pore - 0.07 * net + 0.055 * mottle + 0.03 * fine


def write(name):
    make, metres, seed = MADE[name]
    f = Field(SIZE, seed)
    h, tone = make(f)
    texel = metres / SIZE
    su = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * texel)
    sv = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * texel)
    tone = tone - tone.mean()
    im = np.stack([0.5 + 0.5 * np.clip(su / SLOPE, -1, 1), 0.5 + 0.5 * np.clip(sv / SLOPE, -1, 1), np.clip(0.5 + 0.5 * tone, 0, 1)], -1)
    Image.fromarray(np.round(im * 255).astype(np.uint8)).save(OUT / f'{name}.grain.jpg', quality=84, subsampling=0)
    print(name, f'slope {np.sqrt((su ** 2 + sv ** 2).mean()):.2f}', f'tone {tone.std():.2f}', (OUT / f'{name}.grain.jpg').stat().st_size // 1024, 'KB', flush=True)


def sheet(path):
    side, out = 420, []
    for name, (_, metres, _) in MADE.items():
        g = np.asarray(Image.open(OUT / f'{name}.grain.jpg'), float) / 255
        n = np.dstack([-(g[..., 0] * 2 - 1) * SLOPE, -(g[..., 1] * 2 - 1) * SLOPE, np.ones(g.shape[:2])])
        n /= np.linalg.norm(n, axis=2, keepdims=True)
        lit = 0.25 + 0.95 * np.clip(n @ np.array([-0.62, 0.45, 0.64]), 0, 1)
        img = np.clip(0.55 * (1 + (g[..., 2] * 2 - 1)) * lit, 0, 1)
        im = Image.fromarray((img[:side, :side] * 255).astype(np.uint8)).convert('RGB')
        ImageDraw.Draw(im).text((6, 4), f'{name} {metres * side / SIZE * 1000:.0f} mm', fill=(255, 240, 120))
        out.append(im)
    whole = Image.new('RGB', (5 * side, -(-len(out) // 5) * side))
    for i, im in enumerate(out):
        whole.paste(im, (i % 5 * side, i // 5 * side))
    whole.save(path)


if __name__ == '__main__':
    args = sys.argv[1:]
    if args and args[0] == '--sheet':
        sheet(args[1])
    else:
        for name in args or MADE:
            write(name)
